package com.scinar.horuseye.controller;

import com.scinar.horuseye.service.LiveMarketService;
import com.scinar.horuseye.service.LiveSecurityService;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class EnterpriseDashboardControllerTest {

    @Test
    public void testFinance() {
        LiveMarketService marketService = mock(LiveMarketService.class);
        LiveSecurityService securityService = mock(LiveSecurityService.class);
        when(marketService.fetchCryptoMarkets()).thenReturn(List.of());
        when(marketService.fetchForexRates()).thenReturn(Map.of());

        EnterpriseDashboardController controller = new EnterpriseDashboardController(marketService, securityService);
        try {
            var res = controller.getFinanceData();
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            String json = mapper.writeValueAsString(res.getBody());
            System.out.println("Finance JSON: " + json);
        } catch (Exception e) {
            e.printStackTrace();
            fail(e.getMessage());
        }
    }

    @Test
    public void testCommodity() {
        LiveMarketService marketService = mock(LiveMarketService.class);
        LiveSecurityService securityService = mock(LiveSecurityService.class);
        EnterpriseDashboardController controller = new EnterpriseDashboardController(marketService, securityService);
        try {
            var res = controller.getCommodityData();
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            String json = mapper.writeValueAsString(res.getBody());
            System.out.println("Commodity JSON: " + json);
        } catch (Exception e) {
            e.printStackTrace();
            fail(e.getMessage());
        }
    }

    @Test
    public void testTech() {
        LiveMarketService marketService = mock(LiveMarketService.class);
        LiveSecurityService securityService = mock(LiveSecurityService.class);
        when(securityService.fetchCloudStatus()).thenReturn(List.of());
        when(securityService.fetchRecentCVEs()).thenReturn(List.of());

        EnterpriseDashboardController controller = new EnterpriseDashboardController(marketService, securityService);
        try {
            var res = controller.getTechData();
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            String json = mapper.writeValueAsString(res.getBody());
            System.out.println("Tech JSON: " + json);
        } catch (Exception e) {
            e.printStackTrace();
            fail(e.getMessage());
        }
    }
}
