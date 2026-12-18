package com.scinar.horuseye.dto.response;

/**
 * Veri kalitesi meta alanı (docs/API_CONTRACT_PLANS.md §4).
 * quality: LIVE | DAILY | STATIC | SIMULATED | STALE
 */
public record DataSectionMeta(
        String source,
        String asOf,
        String quality
) {}
