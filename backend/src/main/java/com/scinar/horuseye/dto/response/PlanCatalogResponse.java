package com.scinar.horuseye.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * GET /api/v1/plans yanıtının data sözleşmesi (docs/API_CONTRACT_PLANS.md §1).
 * Görünen ad/açıklama metinleri frontend i18n sözlüğündedir.
 */
public record PlanCatalogResponse(
        String currency,
        List<PlanItem> plans,
        List<FeatureItem> features
) {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record PlanItem(
            String id,
            int priceMonthly,
            int priceYearly,
            boolean purchasable,
            boolean highlighted,
            String status,
            Integer seats
    ) {}

    public record FeatureItem(
            String key,
            String status,
            FeatureTiers tiers
    ) {}

    public record FeatureTiers(
            @JsonProperty("FREE") TierAccess free,
            @JsonProperty("PRO") TierAccess pro,
            @JsonProperty("TEAM") TierAccess team
    ) {}

    public record TierAccess(
            boolean included,
            String limit
    ) {}
}
