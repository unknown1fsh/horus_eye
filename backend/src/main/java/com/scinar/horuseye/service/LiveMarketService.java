package com.scinar.horuseye.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.*;

/**
 * Fetches REAL live market data from free public APIs:
 * - Forex rates: open.er-api.com (free, no key, 1500 req/month)
 * - Crypto prices + sparkline: api.coingecko.com (free, no key, 30 req/min)
 *
 * Caches results in-memory (30s for crypto, 5min for forex) to stay
 * well within rate limits even under load.
 */
@Service
public class LiveMarketService {

    private static final Logger LOG = LoggerFactory.getLogger(LiveMarketService.class);
    private final WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /* ── Forex cache ── */
    private volatile Map<String, Object> forexCache = null;
    private volatile Instant forexCacheTime = Instant.EPOCH;
    private static final Duration FOREX_TTL = Duration.ofMinutes(5);

    /* ── Crypto cache ── */
    private static final Duration CRYPTO_TTL = Duration.ofSeconds(30);
    private static final Duration CRYPTO_MAX_OBSERVATION_AGE = Duration.ofMinutes(5);
    private volatile CryptoSnapshot cryptoCache;

    public record CryptoSnapshot(List<Map<String, Object>> items, Instant fetchedAt, Instant observedAt,
                                 boolean fetchFailed) {

        public boolean stale() {
            Instant now = Instant.now();
            return fetchFailed || observedAt == null || observedAt.isAfter(now)
                    || observedAt.isBefore(now.minus(CRYPTO_MAX_OBSERVATION_AGE));
        }
    }

    private volatile boolean forexStale = false;

    private static final String FOREX_URL = "https://open.er-api.com/v6/latest/USD";
    private static final String CRYPTO_URL = "https://api.coingecko.com/api/v3/coins/markets"
            + "?vs_currency=usd"
            + "&ids=bitcoin,ethereum,solana,binancecoin,ripple,cardano,dogecoin,chainlink"
            + "&order=market_cap_desc"
            + "&sparkline=true"
            + "&price_change_percentage=24h";

    public LiveMarketService(WebClient webClient) {
        this.webClient = webClient;
    }

    public boolean isForexStale() {
        return forexStale;
    }

    public Instant getForexUpdatedAt() {
        return forexCache == null ? null : forexCacheTime;
    }

    /**
     * Returns live forex rates as a map: { "EUR": 0.92, "TRY": 32.45, ... }
     * Source: open.er-api.com — returns rates relative to 1 USD.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Double> fetchForexRates() {
        if (forexCache != null && Instant.now().isBefore(forexCacheTime.plus(FOREX_TTL))) {
            return extractRates(forexCache);
        }

        try {
            String json = webClient.get()
                    .uri(FOREX_URL)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();

            if (json == null) { forexStale = true; return Collections.emptyMap(); }
            Map<String, Object> parsed = objectMapper.readValue(json, new TypeReference<>() {});
            forexCache = parsed;
            forexCacheTime = Instant.now();
            forexStale = false;
            LOG.info("Forex rates refreshed from ExchangeRate API");
            return extractRates(parsed);
        } catch (Exception e) {
            LOG.warn("Failed to fetch forex rates: {}", e.getMessage());
            forexStale = true;
            // Return stale cache if available
            if (forexCache != null) return extractRates(forexCache);
            return Collections.emptyMap();
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Double> extractRates(Map<String, Object> data) {
        Object ratesObj = data.get("rates");
        if (ratesObj instanceof Map<?, ?> ratesMap) {
            Map<String, Double> result = new LinkedHashMap<>();
            for (var entry : ratesMap.entrySet()) {
                String key = String.valueOf(entry.getKey());
                if (entry.getValue() instanceof Number num) {
                    result.put(key, num.doubleValue());
                }
            }
            return result;
        }
        return Collections.emptyMap();
    }

    /**
     * Returns live crypto market data as a list of maps.
     * Each entry includes: symbol, current_price, price_change_percentage_24h, sparkline_in_7d.price
     * Source: CoinGecko free API.
     */
    @SuppressWarnings("unchecked")
    public CryptoSnapshot fetchCryptoMarkets() {
        CryptoSnapshot cached = cryptoCache;
        if (cached != null && Instant.now().isBefore(cached.fetchedAt().plus(CRYPTO_TTL))) {
            return cached;
        }

        try {
            String json = webClient.get()
                    .uri(CRYPTO_URL)
                    .header("Accept", "application/json")
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(15))
                    .block();

            JsonNode root = json == null ? null : objectMapper.readTree(json);
            if (root == null || !root.isArray() || root.isEmpty()) {
                return failedCryptoRefresh(cached);
            }

            List<Map<String, Object>> result = new ArrayList<>();
            Instant oldestObservation = null;
            boolean allObservationsDated = true;
            Instant fetchedAt = Instant.now();

            for (JsonNode coin : root) {
                Instant observedAt = observationTime(coin);
                if (observedAt == null || observedAt.isAfter(fetchedAt)) {
                    allObservationsDated = false;
                } else if (oldestObservation == null || observedAt.isBefore(oldestObservation)) {
                    oldestObservation = observedAt;
                }
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("symbol", coin.path("symbol").asText("").toUpperCase());
                item.put("price", coin.path("current_price").asDouble(0));
                item.put("change24h", coin.path("price_change_percentage_24h").asDouble(0));
                item.put("marketCap", coin.path("market_cap").asLong(0));
                item.put("volume", coin.path("total_volume").asLong(0));
                item.put("name", coin.path("name").asText(""));

                // 7-day sparkline history (array of doubles)
                JsonNode sparkline = coin.path("sparkline_in_7d").path("price");
                List<Double> history = new ArrayList<>();
                if (sparkline.isArray()) {
                    // Downsample to ~24 points for a clean sparkline
                    int total = sparkline.size();
                    int step = Math.max(1, total / 24);
                    for (int i = 0; i < total; i += step) {
                        history.add(sparkline.get(i).asDouble());
                    }
                    // Always include the last point
                    if (total > 0) {
                        history.add(sparkline.get(total - 1).asDouble());
                    }
                }
                item.put("history", history);

                result.add(item);
            }

            var snapshot = new CryptoSnapshot(List.copyOf(result), fetchedAt,
                    allObservationsDated ? oldestObservation : null, false);
            cryptoCache = snapshot;
            LOG.info("Crypto markets refreshed from CoinGecko ({} coins)", result.size());
            return snapshot;
        } catch (Exception e) {
            LOG.warn("Failed to fetch crypto markets: {}", e.getMessage());
            return failedCryptoRefresh(cached);
        }
    }

    private CryptoSnapshot failedCryptoRefresh(CryptoSnapshot cached) {
        return cached == null
                ? new CryptoSnapshot(List.of(), Instant.EPOCH, null, true)
                : new CryptoSnapshot(cached.items(), cached.fetchedAt(), cached.observedAt(), true);
    }

    private Instant observationTime(JsonNode coin) {
        try {
            return Instant.parse(coin.path("last_updated").asText(""));
        } catch (DateTimeParseException ex) {
            return null;
        }
    }

    /**
     * Build forex response items in the format the frontend expects.
     * Pairs we expose: USD/EUR, USD/TRY, EUR/TRY, GBP/USD, USD/JPY, USD/CNY
     */
    public List<Map<String, Object>> buildForexItems() {
        Map<String, Double> rates = fetchForexRates();
        if (rates.isEmpty()) return Collections.emptyList();

        List<Map<String, Object>> result = new ArrayList<>();

        // USD/XXX pairs
        addForexPair(result, "USD/EUR", rates.getOrDefault("EUR", 0.0), rates);
        addForexPair(result, "USD/TRY", rates.getOrDefault("TRY", 0.0), rates);
        addForexPair(result, "USD/JPY", rates.getOrDefault("JPY", 0.0), rates);
        addForexPair(result, "USD/CNY", rates.getOrDefault("CNY", 0.0), rates);

        // Cross pairs
        double eurUsd = rates.getOrDefault("EUR", 1.0);
        if (eurUsd > 0) {
            double eurTry = rates.getOrDefault("TRY", 0.0) / eurUsd;
            addForexPair(result, "EUR/TRY", eurTry, rates);
        }

        // Inverted: GBP/USD = 1 / (USD/GBP)
        double usdGbp = rates.getOrDefault("GBP", 1.0);
        if (usdGbp > 0) {
            addForexPair(result, "GBP/USD", 1.0 / usdGbp, rates);
        }

        return result;
    }

    private void addForexPair(List<Map<String, Object>> list, String symbol, double price, Map<String, Double> rates) {
        if (price <= 0) return;

        Map<String, Object> item = new LinkedHashMap<>();
        item.put("symbol", symbol);
        item.put("price", Math.round(price * 10000.0) / 10000.0);
        // No 24h change available from this free API — we set 0 and mark source
        item.put("change24h", 0.0);
        item.put("source", "live");

        // Generate a minimal flat history from the spot price (since free API doesn't provide history)
        List<Double> history = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            history.add(price);
        }
        item.put("history", history);

        list.add(item);
    }
}
