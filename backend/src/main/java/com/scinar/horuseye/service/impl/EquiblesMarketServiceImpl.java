package com.scinar.horuseye.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot.DatasetStatus;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot.EquityPrice;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot.MacroIndicator;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot.YieldPoint;
import com.scinar.horuseye.exception.ExternalApiException;
import com.scinar.horuseye.service.EquiblesMarketService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Function;
import java.util.function.Supplier;

/**
 * Equibles REST API'sinden gün sonu fiyatları ve FRED makro verilerini okur.
 *
 * Free plan günde 100 isteğe izin verir ve MCP kullanımıyla paylaşılır. Bir yenileme 4 istek
 * harcar; önbellek süresi ve hata sonrası bekleme bu bütçeyi korumak içindir. Anahtar yalnızca
 * Authorization başlığında taşınır, tarayıcıya ve loglara ulaşmaz.
 */
@Service
@Slf4j
public class EquiblesMarketServiceImpl implements EquiblesMarketService {

    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(15);
    private static final Duration RETRY_AFTER_FAILURE = Duration.ofMinutes(30);
    private static final String RATE_LIMIT_RESET_HEADER = "X-RateLimit-Reset";
    private static final String SOURCE_EOD = "eod";
    private static final String SOURCE_FRED = "fred";
    private static final int CPI_LOOKBACK_YEARS = 2;
    private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    private record YieldSeries(String id, String label) {}
    private record Dataset<T>(T data, DatasetStatus status) {}
    private record FredLatest(Map<String, JsonNode> series, List<YieldPoint> yieldCurve, Double fedFundsRate) {}

    private static final List<YieldSeries> YIELD_SERIES = List.of(
            new YieldSeries("DGS1MO", "1M"),
            new YieldSeries("DGS2", "2Y"),
            new YieldSeries("DGS5", "5Y"),
            new YieldSeries("DGS10", "10Y"),
            new YieldSeries("DGS30", "30Y"));

    private final WebClient webClient;
    private final String apiKey;
    private final String baseUrl;
    private final String tickers;
    private final Duration cacheTtl;
    private final ReentrantLock refreshLock = new ReentrantLock();

    private volatile EquiblesMarketSnapshot snapshot = EquiblesMarketSnapshot.empty();
    private volatile Instant nextRefreshAt = Instant.EPOCH;
    private boolean rateLimited;

    public EquiblesMarketServiceImpl(WebClient webClient,
                                     @Value("${app.equibles.api-key:}") String apiKey,
                                     @Value("${app.equibles.base-url:https://api.equibles.com/v1}") String baseUrl,
                                     @Value("${app.equibles.tickers:SPY,QQQ,DIA,IWM}") String tickers,
                                     @Value("${app.equibles.cache-ttl-minutes:360}") long cacheTtlMinutes) {
        this.webClient = webClient;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.baseUrl = baseUrl;
        this.tickers = tickers;
        this.cacheTtl = Duration.ofMinutes(cacheTtlMinutes);
    }

    @Override
    public EquiblesMarketSnapshot getSnapshot() {
        if (apiKey.isEmpty() || Instant.now().isBefore(nextRefreshAt) || !refreshLock.tryLock()) {
            return snapshot;
        }
        try {
            if (Instant.now().isBefore(nextRefreshAt)) {
                return snapshot;
            }
            refresh();
            return snapshot;
        } finally {
            refreshLock.unlock();
        }
    }

    private void refresh() {
        rateLimited = false;
        nextRefreshAt = Instant.now().plus(cacheTtl);

        var current = snapshot;
        var equities = refreshDataset("fiyat", current.equities(), current.equitiesStatus(), this::fetchEquities);
        var cachedFred = new FredLatest(Map.of(), current.yieldCurve(), current.fedFundsRate());
        var fred = refreshDataset("FRED", cachedFred, current.yieldCurveStatus(), this::fetchFredLatest);
        var macro = fred.status().stale()
                ? keep(current.macroIndicators(), current.macroStatus())
                : refreshDataset("makro", current.macroIndicators(), current.macroStatus(),
                        () -> fetchMacroIndicators(fred.data().series()));

        snapshot = new EquiblesMarketSnapshot(
                equities.data(), macro.data(), fred.data().yieldCurve(), fred.data().fedFundsRate(),
                equities.status(), macro.status(), fred.status());
    }

    private <T> Dataset<T> refreshDataset(String name, T cached, DatasetStatus status, Supplier<T> fetcher) {
        if (!rateLimited) {
            try {
                return new Dataset<>(fetcher.get(), new DatasetStatus(Instant.now(), false));
            } catch (WebClientResponseException ex) {
                log.warn("Equibles {} isteği başarısız: HTTP {}", name, ex.getStatusCode().value());
                scheduleRetry(ex);
            } catch (RuntimeException ex) {
                log.warn("Equibles {} isteği başarısız: {}", name, ex.getClass().getSimpleName());
                nextRefreshAt = Instant.now().plus(RETRY_AFTER_FAILURE);
            }
        }
        return keep(cached, status);
    }

    private <T> Dataset<T> keep(T data, DatasetStatus status) {
        return new Dataset<>(data, new DatasetStatus(status.lastUpdated(), true));
    }

    private void scheduleRetry(WebClientResponseException ex) {
        if (ex.getStatusCode().isSameCodeAs(HttpStatus.TOO_MANY_REQUESTS)) {
            rateLimited = true;
            nextRefreshAt = rateLimitReset(ex.getHeaders());
        } else {
            nextRefreshAt = Instant.now().plus(RETRY_AFTER_FAILURE);
        }
    }

    private Instant rateLimitReset(HttpHeaders headers) {
        try {
            return Instant.ofEpochSecond(Long.parseLong(String.valueOf(headers.getFirst(RATE_LIMIT_RESET_HEADER))));
        } catch (NumberFormatException ex) {
            return Instant.now().plus(RETRY_AFTER_FAILURE);
        }
    }

    private List<EquityPrice> fetchEquities() {
        var result = new ArrayList<EquityPrice>();
        for (JsonNode row : get("/prices/latest?tickers={tickers}", tickers)) {
            result.add(new EquityPrice(
                    row.path("ticker").asText(),
                    row.path("currency").asText(null),
                    row.path("date").asText(),
                    row.path("close").asDouble(),
                    row.path("changePercent").asDouble(),
                    SOURCE_EOD));
        }

        JsonNode vix = get("/market/vix?limit=2");
        if (vix.size() == 2 && vix.get(1).path("close").asDouble() > 0) {
            double close = vix.get(0).path("close").asDouble();
            double previous = vix.get(1).path("close").asDouble();
            result.add(new EquityPrice("VIX", null, vix.get(0).path("date").asText(), close,
                    (close - previous) / previous * 100, SOURCE_EOD));
        }
        return List.copyOf(result);
    }

    private FredLatest fetchFredLatest() {
        Map<String, JsonNode> series = new HashMap<>();
        for (JsonNode row : get("/fred/latest")) {
            series.put(row.path("seriesId").asText(), row);
        }

        var yieldCurve = new ArrayList<YieldPoint>();
        for (YieldSeries yield : YIELD_SERIES) {
            JsonNode row = series.get(yield.id());
            if (hasValue(row)) {
                yieldCurve.add(new YieldPoint(yield.label(), row.path("value").asDouble(), row.path("date").asText()));
            }
        }

        JsonNode fedFunds = series.get("DFF");
        Double fedFundsRate = hasValue(fedFunds) ? fedFunds.path("value").asDouble() : null;
        return new FredLatest(series, List.copyOf(yieldCurve), fedFundsRate);
    }

    private List<MacroIndicator> fetchMacroIndicators(Map<String, JsonNode> series) {
        var indicators = new ArrayList<MacroIndicator>();
        addIndicator(indicators, series.get("A191RL1Q225SBEA"), "GDP Growth (US)", "%.1f%%", this::quarterOf);
        indicators.addAll(fetchInflationIndicator());
        addIndicator(indicators, series.get("UNRATE"), "Unemployment (US)", "%.1f%%", MONTH_FORMAT::format);
        addIndicator(indicators, series.get("T10Y2Y"), "10Y-2Y Spread (US)", "%.2f pp", LocalDate::toString);
        return List.copyOf(indicators);
    }

    private List<MacroIndicator> fetchInflationIndicator() {
        var observations = new TreeMap<LocalDate, Double>();
        for (JsonNode row : get("/fred/series/CPIAUCSL/observations?startDate={startDate}", LocalDate.now().minusYears(CPI_LOOKBACK_YEARS))) {
            if (hasValue(row)) {
                observations.put(LocalDate.parse(row.path("date").asText()), row.path("value").asDouble());
            }
        }
        if (observations.isEmpty()) {
            return List.of();
        }

        LocalDate latest = observations.lastKey();
        Double inflation = yearOverYear(observations, latest);
        if (inflation == null) {
            return List.of();
        }
        Double previous = yearOverYear(observations, observations.lowerKey(latest));
        return List.of(new MacroIndicator("Inflation CPI (US)", format("%.1f%%", inflation),
                trend(inflation, previous), latest.format(MONTH_FORMAT), SOURCE_FRED));
    }

    /** FRED serilerinde boş aylar olabildiği için yıllık karşılaştırma sıraya değil tarihe göre yapılır. */
    private Double yearOverYear(TreeMap<LocalDate, Double> observations, LocalDate date) {
        Double yearAgo = date == null ? null : observations.get(date.minusYears(1));
        return yearAgo == null || yearAgo == 0 ? null : (observations.get(date) / yearAgo - 1) * 100;
    }

    private void addIndicator(List<MacroIndicator> target, JsonNode row, String name, String pattern,
                              Function<LocalDate, String> periodFormat) {
        if (!hasValue(row)) {
            return;
        }
        double value = row.path("value").asDouble();
        Double previous = row.path("previous").isNumber() ? row.path("previous").asDouble() : null;
        target.add(new MacroIndicator(name, format(pattern, value), trend(value, previous),
                periodFormat.apply(LocalDate.parse(row.path("date").asText())), SOURCE_FRED));
    }

    private String quarterOf(LocalDate date) {
        return "Q" + ((date.getMonthValue() + 2) / 3) + " " + date.getYear();
    }

    private String trend(double value, Double previous) {
        if (previous == null || value == previous) {
            return "flat";
        }
        return value > previous ? "up" : "down";
    }

    private boolean hasValue(JsonNode row) {
        return row != null && row.path("value").isNumber() && row.path("date").isTextual();
    }

    private String format(String pattern, double value) {
        return String.format(Locale.ROOT, pattern, value);
    }

    private JsonNode get(String path, Object... uriVariables) {
        JsonNode body = webClient.get()
                .uri(baseUrl + path, uriVariables)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .bodyToMono(JsonNode.class)
                .block(REQUEST_TIMEOUT);
        if (body == null || !body.path("data").isArray()) {
            throw new ExternalApiException("Equibles geçerli veri döndürmedi");
        }
        return body.path("data");
    }
}
