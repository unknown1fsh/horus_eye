package com.scinar.horuseye.controller;

import com.scinar.horuseye.service.LiveMarketService;
import com.scinar.horuseye.service.LiveSecurityService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

/**
 * Controller providing enterprise dashboard data mixing REAL live API data
 * with clearly-marked static reference data for Finance, Commodity, and Tech dashboards.
 *
 * Live sources:
 *   Finance: CoinGecko (crypto), ExchangeRate API (forex)
 *   Tech:    NIST NVD (CVEs), GitHub/Cloudflare Statuspage (cloud status)
 *
 * Static reference (no free real-time API available):
 *   Central bank rates, Polymarket predictions, Macro indicators,
 *   Commodity prices, Shipping bottlenecks, Supply chain alerts,
 *   AI model benchmarks, Carbon allowances
 */
@RestController
@RequestMapping("/api/v1/enterprise")
public class EnterpriseDashboardController {

    private final LiveMarketService marketService;
    private final LiveSecurityService securityService;

    public EnterpriseDashboardController(LiveMarketService marketService,
                                         LiveSecurityService securityService) {
        this.marketService = marketService;
        this.securityService = securityService;
    }

    @GetMapping("/finance")
    public ResponseEntity<Map<String, Object>> getFinanceData() {
        Map<String, Object> response = new HashMap<>();

        // 1. LIVE Forex Pairs (from ExchangeRate API)
        List<Map<String, Object>> forex = marketService.buildForexItems();
        response.put("forex", forex);

        // 2. LIVE Crypto Assets (from CoinGecko API)
        List<Map<String, Object>> crypto = marketService.fetchCryptoMarkets();
        response.put("crypto", crypto);

        // 3. Central Banks (static reference — no free real-time API)
        List<Map<String, Object>> centralBanks = new ArrayList<>();
        centralBanks.add(Map.of("bank", "FED (USA)", "rate", 5.25, "currency", "USD", "nextMeeting", "2026-07-30", "source", "static"));
        centralBanks.add(Map.of("bank", "ECB (Eurozone)", "rate", 4.25, "currency", "EUR", "nextMeeting", "2026-07-16", "source", "static"));
        centralBanks.add(Map.of("bank", "CBRT (Turkey)", "rate", 50.00, "currency", "TRY", "nextMeeting", "2026-07-23", "source", "static"));
        centralBanks.add(Map.of("bank", "BOE (UK)", "rate", 5.00, "currency", "GBP", "nextMeeting", "2026-08-01", "source", "static"));
        centralBanks.add(Map.of("bank", "BOJ (Japan)", "rate", 0.25, "currency", "JPY", "nextMeeting", "2026-07-31", "source", "static"));
        response.put("centralBanks", centralBanks);

        // 4. Polymarket Predictions (static reference — no public API)
        List<Map<String, Object>> polymarket = new ArrayList<>();
        polymarket.add(Map.of("title", "Fed cuts rate in next meeting?", "probabilityYes", 68, "volume", "$12.4M", "source", "static"));
        polymarket.add(Map.of("title", "Bitcoin hits $100k in 2026?", "probabilityYes", 44, "volume", "$24.1M", "source", "static"));
        polymarket.add(Map.of("title", "CBRT lowers rates in Q3?", "probabilityYes", 15, "volume", "$8.9M", "source", "static"));
        polymarket.add(Map.of("title", "AI Chip supply lead times drop below 20 weeks?", "probabilityYes", 72, "volume", "$4.2M", "source", "static"));
        response.put("polymarket", polymarket);

        // 5. Global Macro Indicators (static reference)
        List<Map<String, Object>> macro = new ArrayList<>();
        macro.add(Map.of("name", "GDP Growth (US)", "value", "1.6%", "trend", "down", "period", "Q1 2026", "source", "static"));
        macro.add(Map.of("name", "Inflation CPI (US)", "value", "3.3%", "trend", "down", "period", "May 2026", "source", "static"));
        macro.add(Map.of("name", "Unemployment (US)", "value", "4.0%", "trend", "up", "period", "May 2026", "source", "static"));
        macro.add(Map.of("name", "GDP Growth (TR)", "value", "5.7%", "trend", "up", "period", "Q1 2026", "source", "static"));
        macro.add(Map.of("name", "Inflation CPI (TR)", "value", "75.45%", "trend", "down", "period", "May 2026", "source", "static"));
        macro.add(Map.of("name", "Unemployment (TR)", "value", "8.4%", "trend", "down", "period", "Apr 2026", "source", "static"));
        response.put("macroIndicators", macro);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/commodity")
    public ResponseEntity<Map<String, Object>> getCommodityData() {
        Map<String, Object> response = new HashMap<>();

        // Commodity prices (static reference — no free real-time commodity API)
        List<Map<String, Object>> prices = new ArrayList<>();
        prices.add(createStaticCommodityItem("Brent Crude", 82.40, "$/bbl", 1.25));
        prices.add(createStaticCommodityItem("WTI Crude", 78.15, "$/bbl", 1.10));
        prices.add(createStaticCommodityItem("Natural Gas", 2.68, "$/MMBtu", -2.45));
        prices.add(createStaticCommodityItem("Coal (API2)", 112.50, "$/t", 0.65));
        prices.add(createStaticCommodityItem("Gold", 2320.50, "$/t.oz", -0.55));
        prices.add(createStaticCommodityItem("Silver", 29.15, "$/t.oz", -1.15));
        prices.add(createStaticCommodityItem("Copper", 4.45, "$/lb", 0.85));
        prices.add(createStaticCommodityItem("Platinum", 982.00, "$/t.oz", 1.35));
        prices.add(createStaticCommodityItem("Palladium", 915.00, "$/t.oz", -0.95));
        prices.add(createStaticCommodityItem("Lithium Carbonate", 12800.0, "$/t", -3.20));
        prices.add(createStaticCommodityItem("Wheat", 612.0, "$/bu", 0.45));
        prices.add(createStaticCommodityItem("Soybeans", 1180.0, "$/bu", -0.75));
        prices.add(createStaticCommodityItem("Corn", 450.0, "$/bu", 0.20));
        prices.add(createStaticCommodityItem("Coffee (Arabica)", 224.50, "c/lb", 1.80));
        response.put("prices", prices);

        // Shipping Bottlenecks (static reference)
        List<Map<String, Object>> shipping = new ArrayList<>();
        shipping.add(Map.of("lane", "Panama Canal Congestion", "delayDays", 11, "risk", "High", "vesselsWaiting", 34, "source", "static"));
        shipping.add(Map.of("lane", "Red Sea Transit Lane", "delayDays", 9, "risk", "Critical", "vesselsWaiting", 18, "source", "static"));
        shipping.add(Map.of("lane", "Port of Shanghai Outflow", "delayDays", 3, "risk", "Low", "vesselsWaiting", 65, "source", "static"));
        shipping.add(Map.of("lane", "Port of LA & Long Beach", "delayDays", 4, "risk", "Medium", "vesselsWaiting", 22, "source", "static"));
        response.put("shippingBottlenecks", shipping);

        // Supply Chain Alerts (static reference)
        List<Map<String, Object>> alerts = new ArrayList<>();
        alerts.add(Map.of("title", "Suez diversions push container freight rates up by 12%", "status", "warning", "time", "2h ago", "source", "static"));
        alerts.add(Map.of("title", "China expands copper refining capacity amid local shortages", "status", "info", "time", "4h ago", "source", "static"));
        alerts.add(Map.of("title", "Strike threatened at major Australian LNG facility", "status", "danger", "time", "7h ago", "source", "static"));
        alerts.add(Map.of("title", "US steel tariffs on industrial metals expanded", "status", "info", "time", "1d ago", "source", "static"));
        response.put("supplyChainAlerts", alerts);

        // Carbon Allowances (static reference)
        List<Map<String, Object>> carbon = new ArrayList<>();
        carbon.add(Map.of("market", "EU ETS (Europe)", "price", 74.20, "currency", "EUR", "change24h", 1.85, "source", "static"));
        carbon.add(Map.of("market", "CCA (California)", "price", 38.65, "currency", "USD", "change24h", -0.42, "source", "static"));
        response.put("carbonAllowances", carbon);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/tech")
    public ResponseEntity<Map<String, Object>> getTechData() {
        Map<String, Object> response = new HashMap<>();

        // 1. LIVE Cloud & Core Service Status (from GitHub/Cloudflare APIs)
        List<Map<String, Object>> outages = securityService.fetchCloudStatus();
        response.put("outages", outages);

        // 2. Cyber Threat Attacks (static reference — no free real-time threat feed API)
        Random random = new Random();
        List<Map<String, Object>> threats = new ArrayList<>();
        String[] types = {"DDoS Flood", "Brute Force Auth", "SQL Injection", "XSS Payload", "Ransomware Drop", "API Scraping Spill"};
        String[] countries = {"USA", "China", "Germany", "Russia", "Brazil", "India", "UK", "Netherlands", "Japan"};
        String[] codes = {"US", "CN", "DE", "RU", "BR", "IN", "GB", "NL", "JP"};
        String[] severities = {"critical", "warning", "info"};

        for (int i = 0; i < 6; i++) {
            int srcIdx = random.nextInt(countries.length);
            int dstIdx = random.nextInt(countries.length);
            while (srcIdx == dstIdx) dstIdx = random.nextInt(countries.length);

            Map<String, Object> attack = new HashMap<>();
            attack.put("id", "atk-" + (1000 + i));
            attack.put("srcCountry", countries[srcIdx]);
            attack.put("srcCode", codes[srcIdx]);
            attack.put("targetCountry", countries[dstIdx]);
            attack.put("targetCode", codes[dstIdx]);
            attack.put("type", types[random.nextInt(types.length)]);
            attack.put("severity", severities[random.nextInt(severities.length)]);
            attack.put("loadKbps", 50 + random.nextInt(500));
            attack.put("source", "simulated");
            threats.add(attack);
        }
        response.put("threats", threats);

        // 3. AI Model Benchmarks (static reference — benchmarks change rarely)
        List<Map<String, Object>> aiModels = new ArrayList<>();
        aiModels.add(Map.of("name", "Claude 3.5 Sonnet", "mmlu", 88.7, "gsm8k", 96.4, "humanEval", 92.0, "latency", 1.8, "source", "static"));
        aiModels.add(Map.of("name", "GPT-4o", "mmlu", 88.7, "gsm8k", 95.8, "humanEval", 90.2, "latency", 1.4, "source", "static"));
        aiModels.add(Map.of("name", "Gemini 1.5 Pro", "mmlu", 85.9, "gsm8k", 91.7, "humanEval", 84.1, "latency", 2.1, "source", "static"));
        aiModels.add(Map.of("name", "Llama 3.1 405B", "mmlu", 88.6, "gsm8k", 96.8, "humanEval", 89.0, "latency", 3.2, "source", "static"));
        response.put("aiModels", aiModels);

        // 4. LIVE Critical Vulnerabilities from NIST NVD
        List<Map<String, Object>> vulns = securityService.fetchRecentCVEs();
        response.put("vulnerabilities", vulns);

        return ResponseEntity.ok(response);
    }

    /**
     * Creates a static commodity item with a flat sparkline (no random jitter).
     * Clearly marked as "static" source.
     */
    private Map<String, Object> createStaticCommodityItem(String name, double price, String unit, double change) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("name", name);
        item.put("price", price);
        item.put("unit", unit);
        item.put("change24h", change);
        item.put("source", "static");

        // Flat history at the reference price
        List<Double> history = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            history.add(price);
        }
        item.put("history", history);

        return item;
    }
}
