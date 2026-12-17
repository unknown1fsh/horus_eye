package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.response.PlanCatalogResponse;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PlanServiceImplTest {

    private final PlanServiceImpl planService = new PlanServiceImpl();

    @Test
    void catalogMatchesContractAndPlansTable() {
        PlanCatalogResponse catalog = planService.getCatalog();

        assertEquals("TRY", catalog.currency());
        assertEquals(3, catalog.plans().size());

        var free = catalog.plans().get(0);
        assertEquals("FREE", free.id());
        assertEquals(0, free.priceMonthly());
        assertEquals(0, free.priceYearly());
        assertTrue(free.purchasable());
        assertFalse(free.highlighted());
        assertEquals("LIVE", free.status());
        assertNull(free.seats());

        var pro = catalog.plans().get(1);
        assertEquals("PRO", pro.id());
        assertEquals(199, pro.priceMonthly());
        assertEquals(1990, pro.priceYearly());
        assertFalse(pro.purchasable());
        assertTrue(pro.highlighted());
        assertEquals("WAITLIST", pro.status());
        assertNull(pro.seats());

        var team = catalog.plans().get(2);
        assertEquals("TEAM", team.id());
        assertEquals(1490, team.priceMonthly());
        assertEquals(14900, team.priceYearly());
        assertFalse(team.purchasable());
        assertFalse(team.highlighted());
        assertEquals("WAITLIST", team.status());
        assertEquals(5, team.seats());

        assertEquals(16, catalog.features().size());
        assertEquals(List.of(
                "globe.core", "layer.aircraft", "layer.cameras", "dashboards.basic", "country.intel",
                "watchlist.local", "watchlist.sync", "markets.realtime", "alerts", "history", "export",
                "briefing.ai", "layouts", "api", "license.commercial", "support"
        ), catalog.features().stream().map(PlanCatalogResponse.FeatureItem::key).toList());

        var alerts = catalog.features().stream().filter(f -> f.key().equals("alerts")).findFirst().orElseThrow();
        assertEquals("COMING_SOON", alerts.status());
        assertFalse(alerts.tiers().free().included());
        assertNull(alerts.tiers().free().limit());
        assertTrue(alerts.tiers().pro().included());
        assertEquals("20", alerts.tiers().pro().limit());
        assertTrue(alerts.tiers().team().included());
        assertEquals("200", alerts.tiers().team().limit());

        var api = catalog.features().stream().filter(f -> f.key().equals("api")).findFirst().orElseThrow();
        assertEquals("1000/day", api.tiers().pro().limit());
        assertEquals("10000/day", api.tiers().team().limit());

        var history = catalog.features().stream().filter(f -> f.key().equals("history")).findFirst().orElseThrow();
        assertEquals("24h", history.tiers().free().limit());
        assertEquals("90d", history.tiers().pro().limit());
        assertEquals("1y", history.tiers().team().limit());

        var aircraft = catalog.features().stream().filter(f -> f.key().equals("layer.aircraft")).findFirst().orElseThrow();
        assertEquals("LIVE", aircraft.status());
        assertEquals("60s", aircraft.tiers().free().limit());
        assertEquals("15s", aircraft.tiers().pro().limit());
    }

    @Test
    void entitlementsReturnAnonymousFreePlan() {
        var entitlements = planService.getEntitlements();

        assertEquals("FREE", entitlements.plan());
        assertTrue(entitlements.anonymous());
        assertEquals(16, entitlements.features().size());
        assertEquals(Boolean.TRUE, entitlements.features().get("globe.core"));
        assertEquals(Boolean.FALSE, entitlements.features().get("alerts"));
        assertEquals(Boolean.FALSE, entitlements.features().get("export"));
        assertEquals(60, entitlements.limits().aircraftRefreshSeconds());
        assertEquals(24, entitlements.limits().historyHours());
        assertEquals(10, entitlements.limits().watchlistSymbols());
    }
}
