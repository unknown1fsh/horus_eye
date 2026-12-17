package com.scinar.horuseye.dto.response;

import java.util.Map;

/**
 * GET /api/v1/me/entitlements yanıtının data sözleşmesi (docs/API_CONTRACT_PLANS.md §2).
 * Hesap sistemi gelene kadar herkes anonim FREE kullanıcıdır.
 */
public record EntitlementsResponse(
        String plan,
        boolean anonymous,
        Map<String, Boolean> features,
        Limits limits
) {
    public record Limits(
            int aircraftRefreshSeconds,
            int historyHours,
            int watchlistSymbols
    ) {}
}
