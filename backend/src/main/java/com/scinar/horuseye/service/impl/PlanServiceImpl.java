package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.response.EntitlementsResponse;
import com.scinar.horuseye.dto.response.PlanCatalogResponse;
import com.scinar.horuseye.dto.response.PlanCatalogResponse.FeatureItem;
import com.scinar.horuseye.dto.response.PlanCatalogResponse.FeatureTiers;
import com.scinar.horuseye.dto.response.PlanCatalogResponse.PlanItem;
import com.scinar.horuseye.dto.response.PlanCatalogResponse.TierAccess;
import com.scinar.horuseye.service.PlanService;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Paket kataloğu — docs/PLANS.md tablosu ve docs/API_CONTRACT_PLANS.md §1-2 ile birebir aynı.
 */
@Service
public class PlanServiceImpl implements PlanService {

    private static final String LIVE = "LIVE";
    private static final String COMING_SOON = "COMING_SOON";
    private static final String WAITLIST = "WAITLIST";

    private static final PlanCatalogResponse CATALOG = buildCatalog();

    @Override
    public PlanCatalogResponse getCatalog() {
        return CATALOG;
    }

    @Override
    public EntitlementsResponse getEntitlements() {
        Map<String, Boolean> freeFeatures = new LinkedHashMap<>();
        for (FeatureItem feature : CATALOG.features()) {
            freeFeatures.put(feature.key(), feature.tiers().free().included());
        }
        return new EntitlementsResponse(
                "FREE",
                true,
                freeFeatures,
                new EntitlementsResponse.Limits(60, 24, 10));
    }

    private static PlanCatalogResponse buildCatalog() {
        List<PlanItem> plans = List.of(
                new PlanItem("FREE", 0, 0, true, false, LIVE, null),
                new PlanItem("PRO", 199, 1990, false, true, WAITLIST, null),
                new PlanItem("TEAM", 1490, 14900, false, false, WAITLIST, 5)
        );

        List<FeatureItem> features = List.of(
                feature("globe.core", LIVE, access(true, null), access(true, null), access(true, null)),
                feature("layer.aircraft", LIVE, access(true, "60s"), access(true, "15s"), access(true, "15s")),
                feature("layer.cameras", LIVE, access(true, null), access(true, null), access(true, null)),
                feature("dashboards.basic", LIVE, access(true, null), access(true, null), access(true, null)),
                feature("country.intel", LIVE, access(true, null), access(true, null), access(true, null)),
                feature("watchlist.local", COMING_SOON, access(true, "10"), access(false, null), access(false, null)),
                feature("watchlist.sync", COMING_SOON, access(false, null), access(true, "20"), access(true, "unlimited")),
                feature("markets.realtime", COMING_SOON, access(false, null), access(true, null), access(true, null)),
                feature("alerts", COMING_SOON, access(false, null), access(true, "20"), access(true, "200")),
                feature("history", COMING_SOON, access(true, "24h"), access(true, "90d"), access(true, "1y")),
                feature("export", COMING_SOON, access(false, null), access(true, null), access(true, null)),
                feature("briefing.ai", COMING_SOON, access(false, null), access(true, null), access(true, null)),
                feature("layouts", COMING_SOON, access(true, "1"), access(true, "20"), access(true, "workspace")),
                feature("api", COMING_SOON, access(false, null), access(true, "1000/day"), access(true, "10000/day")),
                feature("license.commercial", COMING_SOON, access(false, null), access(false, null), access(true, null)),
                feature("support", LIVE, access(true, "community"), access(true, "email-48h"), access(true, "priority-24h"))
        );

        return new PlanCatalogResponse("TRY", plans, features);
    }

    private static FeatureItem feature(String key, String status, TierAccess free, TierAccess pro, TierAccess team) {
        return new FeatureItem(key, status, new FeatureTiers(free, pro, team));
    }

    private static TierAccess access(boolean included, String limit) {
        return new TierAccess(included, limit);
    }
}
