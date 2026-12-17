package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.response.DataSectionMeta;
import com.scinar.horuseye.service.LiveMarketService;
import com.scinar.horuseye.service.LiveSecurityService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.ClientRequest;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class EquiblesMarketServiceImplTest {

    private static final String PRICES = """
            {"data":[{"ticker":"SPY","currency":"USD","date":"2026-11-06","close":735.29,"changePercent":0.3124}]}""";
    private static final String VIX = """
            {"data":[{"date":"2026-11-06","close":25.0},{"date":"2026-11-05","close":20.0}]}""";
    private static final String FRED = """
            {"data":[
              {"seriesId":"A191RL1Q225SBEA","date":"2026-07-01","value":3.4,"previous":2.2},
              {"seriesId":"UNRATE","date":"2026-10-01","value":4.1,"previous":4.2},
              {"seriesId":"T10Y2Y","date":"2026-11-06","value":0.35,"previous":0.35},
              {"seriesId":"DGS2","date":"2026-11-05","value":4.46,"previous":4.58},
              {"seriesId":"DGS10","date":"2026-11-05","value":4.84,"previous":4.9},
              {"seriesId":"DGS30","date":"2026-11-05","value":null,"previous":5.28},
              {"seriesId":"DFF","date":"2026-11-05","value":3.88,"previous":3.88}
            ]}""";
    private static final String CPI = """
            {"data":[
              {"date":"2026-09-01","value":110.0},
              {"date":"2026-08-01","value":108.0},
              {"date":"2025-09-01","value":100.0},
              {"date":"2025-08-01","value":100.0}
            ]}""";

    private final List<ClientRequest> requests = new ArrayList<>();

    private EquiblesMarketServiceImpl service(String apiKey, Function<ClientRequest, ClientResponse> responder) {
        return service(apiKey, responder, 360);
    }

    private EquiblesMarketServiceImpl service(String apiKey, Function<ClientRequest, ClientResponse> responder,
                                              long cacheTtlMinutes) {
        WebClient client = WebClient.builder()
                .exchangeFunction(request -> {
                    requests.add(request);
                    return Mono.just(responder.apply(request));
                })
                .build();
        return new EquiblesMarketServiceImpl(client, apiKey, "https://api.test/v1", "SPY", cacheTtlMinutes);
    }

    private static ClientResponse json(String body) {
        return ClientResponse.create(HttpStatus.OK)
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .body(body)
                .build();
    }

    private static ClientResponse route(ClientRequest request) {
        String path = request.url().getPath();
        if (path.endsWith("/prices/latest")) return json(PRICES);
        if (path.endsWith("/market/vix")) return json(VIX);
        if (path.endsWith("/fred/latest")) return json(FRED);
        return json(CPI);
    }

    @Test
    void makesNoRequestsWithoutApiKey() {
        var snapshot = service("  ", EquiblesMarketServiceImplTest::route).getSnapshot();

        assertTrue(requests.isEmpty());
        assertTrue(snapshot.equities().isEmpty());
    }

    @Test
    void mapsPricesVixMacroAndYieldCurve() {
        var snapshot = service("eq_test", EquiblesMarketServiceImplTest::route).getSnapshot();

        assertEquals(List.of("SPY", "VIX"), snapshot.equities().stream().map(e -> e.symbol()).toList());
        assertEquals(25.0, snapshot.equities().get(1).changePercent(), 0.0001);

        var macro = snapshot.macroIndicators();
        assertEquals("Q3 2026", macro.get(0).period());
        assertEquals("up", macro.get(0).trend());
        assertEquals("10.0%", macro.get(1).value());
        assertEquals("up", macro.get(1).trend());
        assertEquals("Sep 2026", macro.get(1).period());
        assertEquals("down", macro.get(2).trend());
        assertEquals("flat", macro.get(3).trend());

        assertEquals(List.of("2Y", "10Y"), snapshot.yieldCurve().stream().map(y -> y.label()).toList());
        assertEquals(3.88, snapshot.fedFundsRate());
    }

    @Test
    void sendsKeyOnlyAsBearerHeader() {
        service("eq_test", EquiblesMarketServiceImplTest::route).getSnapshot();

        assertEquals(4, requests.size());
        assertTrue(requests.stream().allMatch(r -> "Bearer eq_test".equals(r.headers().getFirst(HttpHeaders.AUTHORIZATION))));
        assertTrue(requests.stream().noneMatch(r -> r.url().toString().contains("eq_test")));
    }

    @Test
    void servesFromCacheWithinTtl() {
        var service = service("eq_test", EquiblesMarketServiceImplTest::route);

        service.getSnapshot();
        service.getSnapshot();

        assertEquals(4, requests.size());
    }

    @Test
    void stopsCallingUntilResetAfterRateLimit() {
        long reset = java.time.Instant.now().plusSeconds(3600).getEpochSecond();
        var service = service("eq_test", request -> ClientResponse.create(HttpStatus.TOO_MANY_REQUESTS)
                .header("X-RateLimit-Reset", String.valueOf(reset))
                .build());

        var snapshot = service.getSnapshot();
        service.getSnapshot();

        assertEquals(1, requests.size());
        assertTrue(snapshot.equities().isEmpty());
    }

    @Test
    void keepsOtherDatasetWhenOneFails() {
        var service = service("eq_test", request -> request.url().getPath().endsWith("/fred/latest")
                ? ClientResponse.create(HttpStatus.INTERNAL_SERVER_ERROR).build()
                : route(request));

        var snapshot = service.getSnapshot();

        assertEquals(2, snapshot.equities().size());
        assertTrue(snapshot.macroIndicators().isEmpty());
        assertFalse(snapshot.equitiesStatus().stale());
        assertTrue(snapshot.yieldCurveStatus().stale());
        assertTrue(snapshot.macroStatus().stale());
    }

    @Test
    void cpiFailureKeepsCachedMacroWithoutMakingEquitiesOrYieldsStale() {
        var failCpi = new AtomicBoolean();
        var service = service("eq_test", request -> failCpi.get() && request.url().getPath().contains("/CPIAUCSL/")
                ? ClientResponse.create(HttpStatus.INTERNAL_SERVER_ERROR).build()
                : route(request), 0);
        var original = service.getSnapshot();
        failCpi.set(true);

        var market = mock(LiveMarketService.class);
        when(market.fetchCryptoMarkets()).thenReturn(new LiveMarketService.CryptoSnapshot(List.of(), Instant.EPOCH, null, true));
        var dashboard = new EnterpriseDashboardServiceImpl(market, mock(LiveSecurityService.class), service);
        var response = dashboard.getFinanceData();
        var retained = service.getSnapshot();
        assertEquals(original.macroIndicators(), retained.macroIndicators());
        assertEquals(original.macroStatus().lastUpdated(), retained.macroStatus().lastUpdated());
        var meta = (Map<?, ?>) response.get("_meta");
        assertEquals("STALE", ((DataSectionMeta) meta.get("macroIndicators")).quality());
        assertEquals("DAILY", ((DataSectionMeta) meta.get("yieldCurve")).quality());
        assertEquals("DAILY", ((DataSectionMeta) meta.get("equities")).quality());
    }
}
