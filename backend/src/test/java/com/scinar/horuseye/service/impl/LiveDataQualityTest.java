package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.response.DataSectionMeta;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot;
import com.scinar.horuseye.service.EquiblesMarketService;
import com.scinar.horuseye.service.LiveMarketService;
import com.scinar.horuseye.service.LiveSecurityService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.ClientRequest;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class LiveDataQualityTest {

    @ParameterizedTest
    @ValueSource(longs = {60, 900})
    void cryptoQualityAndAsOfUseOldestObservation(long observationAgeSeconds) {
        Instant recent = Instant.now().minusSeconds(15);
        Instant oldest = recent.minusSeconds(observationAgeSeconds);
        var market = new LiveMarketService(client(request -> request.url().getHost().equals("api.coingecko.com")
                ? response("""
                        [{"symbol":"btc","last_updated":"%s"},{"symbol":"eth","last_updated":"%s"}]
                        """.formatted(recent, oldest))
                : response("{\"result\":\"success\",\"rates\":{}}")));

        var dashboard = new EnterpriseDashboardServiceImpl(market, mock(LiveSecurityService.class),
                EquiblesMarketSnapshot::empty);
        var crypto = section(dashboard.getFinanceData(), "crypto");
        assertEquals(oldest.toString(), crypto.asOf());
        assertEquals(observationAgeSeconds < 300 ? "LIVE" : "STALE", crypto.quality());
    }

    @Test
    void missingProviderObservationNeverBecomesLive() {
        var service = new LiveMarketService(client(request -> response("[{\"symbol\":\"btc\"}]")));

        var snapshot = service.fetchCryptoMarkets();
        assertFalse(snapshot.items().isEmpty());
        assertTrue(snapshot.stale());
        assertNull(snapshot.observedAt());
    }

    @Test
    void queriesBothCloudProvidersAndShowsProblemsFirstWithinThePerProviderLimit() {
        List<String> providers = new ArrayList<>();
        var service = new LiveSecurityService(client(request -> {
            providers.add(request.url().getHost());
            return response(cloudComponents("major_outage"));
        }));

        var snapshot = service.fetchCloudStatus();
        var result = snapshot.items();
        assertEquals(List.of("www.githubstatus.com", "www.cloudflarestatus.com"), providers);
        assertEquals(12, result.size());
        assertEquals(6, result.stream().filter(item -> item.get("service").toString().startsWith("Cloudflare")).count());
        assertEquals(List.of("Major Outage", "Major Outage"), result.subList(0, 2).stream()
                .map(item -> item.get("status")).toList());
        assertFalse(snapshot.stale());
    }

    @Test
    void partialCloudProviderFailureIsReportedAsStale() {
        var security = new LiveSecurityService(client(request -> request.url().getHost().equals("www.githubstatus.com")
                ? response(cloudComponents("partial_outage"))
                : ClientResponse.create(HttpStatus.SERVICE_UNAVAILABLE).build()));
        var dashboard = new EnterpriseDashboardServiceImpl(mock(LiveMarketService.class), security,
                mock(EquiblesMarketService.class));

        assertFalse(security.fetchCloudStatus().items().isEmpty());
        assertEquals("STALE", section(dashboard.getTechData(), "outages").quality());
    }

    private static DataSectionMeta section(Map<String, Object> dashboard, String section) {
        return (DataSectionMeta) ((Map<?, ?>) dashboard.get("_meta")).get(section);
    }

    private static String cloudComponents(String lastStatus) {
        String healthy = IntStream.range(0, 12)
                .mapToObj(i -> """
                        {"name":"Component %d","status":"operational"}
                        """.formatted(i))
                .collect(Collectors.joining(","));
        return """
                {"components":[%s,{"name":"Problem","status":"%s"}]}
                """.formatted(healthy, lastStatus);
    }

    private static WebClient client(Function<ClientRequest, ClientResponse> responder) {
        return WebClient.builder().exchangeFunction(request -> Mono.just(responder.apply(request))).build();
    }

    private static ClientResponse response(String body) {
        return ClientResponse.create(HttpStatus.OK).header("Content-Type", "application/json").body(body).build();
    }
}
