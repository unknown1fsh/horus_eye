package com.scinar.horuseye.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.scinar.horuseye.dto.response.DataSectionMeta;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot;
import com.scinar.horuseye.service.EquiblesMarketService;
import com.scinar.horuseye.service.EnterpriseDashboardService;
import com.scinar.horuseye.service.LiveMarketService;
import com.scinar.horuseye.service.LiveSecurityService;
import com.scinar.horuseye.service.impl.EnterpriseDashboardServiceImpl;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class EnterpriseDashboardControllerTest {

    private static EquiblesMarketService equiblesWith(EquiblesMarketSnapshot snapshot) {
        EquiblesMarketService service = mock(EquiblesMarketService.class);
        when(service.getSnapshot()).thenReturn(snapshot);
        return service;
    }

    private static EnterpriseDashboardController controller(LiveMarketService market,
                                                            LiveSecurityService security,
                                                            EquiblesMarketService equibles) {
        EnterpriseDashboardService service = new EnterpriseDashboardServiceImpl(market, security, equibles);
        return new EnterpriseDashboardController(service);
    }

    private static EquiblesMarketSnapshot.DatasetStatus freshDataset() {
        return new EquiblesMarketSnapshot.DatasetStatus(Instant.parse("2026-12-17T00:02:00Z"), false);
    }

    @Test
    @SuppressWarnings("unchecked")
    public void financeUsesEquiblesDataWhenAvailable() {
        var inflation = new EquiblesMarketSnapshot.MacroIndicator("Inflation CPI (US)", "3.1%", "up", "Sep 2026", "fred");
        var snapshot = new EquiblesMarketSnapshot(
                List.of(new EquiblesMarketSnapshot.EquityPrice("SPY", "USD", "2026-11-06", 735.29, 0.31, "eod")),
                List.of(inflation),
                List.of(new EquiblesMarketSnapshot.YieldPoint("10Y", 4.84, "2026-11-05")),
                3.88, freshDataset(), freshDataset(), freshDataset());

        var market = mock(LiveMarketService.class);
        when(market.fetchCryptoMarkets()).thenReturn(new LiveMarketService.CryptoSnapshot(List.of(), Instant.EPOCH, null, true));
        var body = controller(
                market, mock(LiveSecurityService.class), equiblesWith(snapshot))
                .getFinanceData().getBody();

        assertNotNull(body);
        assertEquals(snapshot.equities(), body.get("equities"));
        assertEquals(snapshot.yieldCurve(), body.get("yieldCurve"));
        var macro = (List<Object>) body.get("macroIndicators");
        assertEquals(inflation, macro.get(0));
        assertTrue(macro.stream().noneMatch(row -> row instanceof Map<?, ?> m && "Inflation CPI (US)".equals(m.get("name"))));
        var fed = ((List<Map<String, Object>>) body.get("centralBanks")).get(0);
        assertEquals(3.88, fed.get("rate"));
        assertEquals("fred", fed.get("source"));
        assertTrue(fed.containsKey("nextMeeting"));
        assertNull(fed.get("nextMeeting"));
    }

    @Test
    @SuppressWarnings("unchecked")
    public void financeResponseHasMetaAndNoPolymarket() throws Exception {
        LiveMarketService market = mock(LiveMarketService.class);
        when(market.buildForexItems()).thenReturn(List.of(Map.of("symbol", "USD/EUR", "price", 0.92, "source", "live")));
        when(market.getForexUpdatedAt()).thenReturn(Instant.parse("2026-12-17T00:00:00Z"));
        Instant now = Instant.now();
        when(market.fetchCryptoMarkets()).thenReturn(new LiveMarketService.CryptoSnapshot(
                List.of(Map.of("symbol", "BTC", "price", 90000)), now, now.minusSeconds(10), false));
        when(market.isForexStale()).thenReturn(false);

        var snapshot = new EquiblesMarketSnapshot(
                List.of(new EquiblesMarketSnapshot.EquityPrice("SPY", "USD", "2026-11-06", 735.29, 0.31, "eod")),
                List.of(new EquiblesMarketSnapshot.MacroIndicator("Inflation CPI (US)", "3.1%", "up", "Sep 2026", "fred")),
                List.of(new EquiblesMarketSnapshot.YieldPoint("10Y", 4.84, "2026-11-05")),
                3.88, freshDataset(), freshDataset(), freshDataset());
        EquiblesMarketService equibles = equiblesWith(snapshot);

        var body = controller(market, mock(LiveSecurityService.class), equibles).getFinanceData().getBody();
        assertNotNull(body);
        assertFalse(body.containsKey("polymarket"));

        Map<String, DataSectionMeta> meta = (Map<String, DataSectionMeta>) body.get("_meta");
        assertNotNull(meta);
        assertEquals(List.of("forex", "crypto", "equities", "yieldCurve", "centralBanks", "macroIndicators"),
                List.copyOf(meta.keySet()));
        assertEquals("open.er-api.com", meta.get("forex").source());
        assertEquals("2026-12-17T00:00:00Z", meta.get("forex").asOf());
        assertEquals("DAILY", meta.get("forex").quality());
        assertEquals("LIVE", meta.get("crypto").quality());
        assertEquals("equibles.com", meta.get("equities").source());
        assertEquals("DAILY", meta.get("equities").quality());
        assertEquals("FRED", meta.get("yieldCurve").source());
        assertEquals("DAILY", meta.get("yieldCurve").quality());
        assertEquals("DAILY", meta.get("macroIndicators").quality());
        assertEquals("Static reference", meta.get("centralBanks").source());
        assertEquals("2026-11-09", meta.get("centralBanks").asOf());
        assertEquals("STATIC", meta.get("centralBanks").quality());

        var centralBanks = (List<Map<String, Object>>) body.get("centralBanks");
        assertTrue(centralBanks.stream().allMatch(row -> row.containsKey("nextMeeting") && row.get("nextMeeting") == null));

        String json = new ObjectMapper().findAndRegisterModules().writeValueAsString(body);
        assertFalse(json.contains("polymarket"));
        assertFalse(json.contains("2026-07-30"));
    }

    @Test
    @SuppressWarnings("unchecked")
    public void financeMetaIsStaleWhenProvidersFailOrReturnEmpty() {
        LiveMarketService market = mock(LiveMarketService.class);
        when(market.isForexStale()).thenReturn(true);
        when(market.buildForexItems()).thenReturn(List.of());
        when(market.fetchCryptoMarkets()).thenReturn(new LiveMarketService.CryptoSnapshot(List.of(), Instant.EPOCH, null, true));
        EquiblesMarketService equibles = equiblesWith(EquiblesMarketSnapshot.empty());

        var body = controller(market, mock(LiveSecurityService.class), equibles).getFinanceData().getBody();
        assertNotNull(body);
        Map<String, DataSectionMeta> meta = (Map<String, DataSectionMeta>) body.get("_meta");
        assertEquals("STALE", meta.get("forex").quality());
        assertNull(meta.get("forex").asOf());
        assertEquals("STALE", meta.get("crypto").quality());
        assertEquals("STALE", meta.get("equities").quality());
        assertEquals("STALE", meta.get("yieldCurve").quality());
        assertEquals("STATIC", meta.get("macroIndicators").quality());
    }

    @Test
    @SuppressWarnings("unchecked")
    public void commodityResponseIsStaticAndHasNoRelativeTime() throws Exception {
        var body = controller(mock(LiveMarketService.class), mock(LiveSecurityService.class),
                equiblesWith(EquiblesMarketSnapshot.empty())).getCommodityData().getBody();

        assertNotNull(body);
        Map<String, DataSectionMeta> meta = (Map<String, DataSectionMeta>) body.get("_meta");
        assertNotNull(meta);
        assertEquals(List.of("prices", "shippingBottlenecks", "supplyChainAlerts", "carbonAllowances"),
                List.copyOf(meta.keySet()));
        for (DataSectionMeta section : meta.values()) {
            assertEquals("Static reference", section.source());
            assertEquals("2026-11-09", section.asOf());
            assertEquals("STATIC", section.quality());
        }

        var prices = (List<Map<String, Object>>) body.get("prices");
        assertFalse(prices.isEmpty());
        assertTrue(prices.stream().allMatch(price -> List.of().equals(price.get("history"))));

        var alerts = (List<Map<String, Object>>) body.get("supplyChainAlerts");
        assertTrue(alerts.stream().noneMatch(a -> a.containsKey("time")));

        String json = new ObjectMapper().findAndRegisterModules().writeValueAsString(body);
        assertFalse(json.contains(" ago"));
    }

    @Test
    @SuppressWarnings("unchecked")
    public void techResponseHasNoRandomThreatStream() throws Exception {
        LiveSecurityService security = mock(LiveSecurityService.class);
        when(security.fetchCloudStatus()).thenReturn(new LiveSecurityService.CloudStatusSnapshot(
                List.of(Map.of("service", "GitHub — API", "status", "Operational", "source", "live"),
                        Map.of("service", "Cloudflare — CDN", "status", "Operational", "source", "live")),
                Instant.parse("2026-12-17T00:03:00Z"), false));
        when(security.fetchRecentCVEs()).thenReturn(List.of(Map.of("id", "CVE-2026-0001", "score", 9.8, "severity", "critical", "source", "live")));
        when(security.getCveUpdatedAt()).thenReturn(Instant.parse("2026-12-17T00:04:00Z"));
        when(security.isCveStale()).thenReturn(false);

        var body = controller(mock(LiveMarketService.class), security,
                equiblesWith(EquiblesMarketSnapshot.empty())).getTechData().getBody();

        assertNotNull(body);
        assertFalse(body.containsKey("threats"));
        Map<String, DataSectionMeta> meta = (Map<String, DataSectionMeta>) body.get("_meta");
        assertNotNull(meta);
        assertEquals(List.of("outages", "aiModels", "vulnerabilities"), List.copyOf(meta.keySet()));
        assertEquals("LIVE", meta.get("outages").quality());
        assertEquals("LIVE", meta.get("vulnerabilities").quality());
        assertEquals("STATIC", meta.get("aiModels").quality());
        assertEquals("2026-11-09", meta.get("aiModels").asOf());

        String json = new ObjectMapper().findAndRegisterModules().writeValueAsString(body);
        assertFalse(json.contains("threats"));
        assertFalse(json.contains("simulated"));
        assertFalse(json.contains("atk-"));
    }

    @Test
    @SuppressWarnings("unchecked")
    public void techMetaIsStaleWhenProvidersFail() {
        LiveSecurityService security = mock(LiveSecurityService.class);
        when(security.fetchCloudStatus()).thenReturn(new LiveSecurityService.CloudStatusSnapshot(List.of(), null, true));
        when(security.fetchRecentCVEs()).thenReturn(List.of());
        when(security.isCveStale()).thenReturn(true);

        var body = controller(mock(LiveMarketService.class), security,
                equiblesWith(EquiblesMarketSnapshot.empty())).getTechData().getBody();
        assertNotNull(body);
        Map<String, DataSectionMeta> meta = (Map<String, DataSectionMeta>) body.get("_meta");
        assertEquals("STALE", meta.get("outages").quality());
        assertEquals("STALE", meta.get("vulnerabilities").quality());
    }

    @Test
    public void dashboardCodeDoesNotUseRandom() throws Exception {
        String impl = Files.readString(Path.of(
                "src/main/java/com/scinar/horuseye/service/impl/EnterpriseDashboardServiceImpl.java"));
        String controller = Files.readString(Path.of(
                "src/main/java/com/scinar/horuseye/controller/EnterpriseDashboardController.java"));
        assertFalse(impl.contains("java.util.Random"));
        assertFalse(impl.contains("new Random"));
        assertFalse(controller.contains("new Random"));
        assertFalse(controller.contains("Random"));
    }
}
