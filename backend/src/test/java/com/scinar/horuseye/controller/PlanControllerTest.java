package com.scinar.horuseye.controller;

import com.scinar.horuseye.service.impl.PlanServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PlanControllerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new PlanController(new PlanServiceImpl())).build();
    }

    @Test
    void plansEndpointReturnsCatalog() throws Exception {
        mockMvc.perform(get("/api/v1/plans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").doesNotExist())
                .andExpect(jsonPath("$.data.currency").value("TRY"))
                .andExpect(jsonPath("$.data.plans[0].id").value("FREE"))
                .andExpect(jsonPath("$.data.plans[1].id").value("PRO"))
                .andExpect(jsonPath("$.data.plans[1].priceMonthly").value(199))
                .andExpect(jsonPath("$.data.plans[1].priceYearly").value(1990))
                .andExpect(jsonPath("$.data.plans[1].status").value("WAITLIST"))
                .andExpect(jsonPath("$.data.plans[2].id").value("TEAM"))
                .andExpect(jsonPath("$.data.plans[2].priceMonthly").value(1490))
                .andExpect(jsonPath("$.data.plans[2].priceYearly").value(14900))
                .andExpect(jsonPath("$.data.plans[2].seats").value(5))
                .andExpect(jsonPath("$.data.plans[0].seats").doesNotExist())
                .andExpect(jsonPath("$.data.features.length()").value(16))
                .andExpect(jsonPath("$.data.features[8].key").value("alerts"))
                .andExpect(jsonPath("$.data.features[8].status").value("COMING_SOON"))
                .andExpect(jsonPath("$.data.features[8].tiers.FREE.included").value(false))
                .andExpect(jsonPath("$.data.features[8].tiers.PRO.limit").value("20"))
                .andExpect(jsonPath("$.data.features[8].tiers.TEAM.limit").value("200"));
    }

    @Test
    void entitlementsEndpointReturnsAnonymousFree() throws Exception {
        mockMvc.perform(get("/api/v1/me/entitlements"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.plan").value("FREE"))
                .andExpect(jsonPath("$.data.anonymous").value(true))
                .andExpect(jsonPath("$.data.features['globe.core']").value(true))
                .andExpect(jsonPath("$.data.features.alerts").value(false))
                .andExpect(jsonPath("$.data.limits.aircraftRefreshSeconds").value(60))
                .andExpect(jsonPath("$.data.limits.historyHours").value(24))
                .andExpect(jsonPath("$.data.limits.watchlistSymbols").value(10));
    }
}
