package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.response.DataSectionMeta;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot.EquityPrice;
import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot.YieldPoint;
import com.scinar.horuseye.service.EnterpriseDashboardService;
import com.scinar.horuseye.service.EquiblesMarketService;
import com.scinar.horuseye.service.LiveMarketService;
import com.scinar.horuseye.service.LiveSecurityService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Enterprise panolarının (Finans / Emtia / Teknoloji) veri derleme servisi.
 *
 * Sahte veri (rastgele siber saldırı akışı, uydurma Polymarket) kaldırılmıştır.
 * Statik referans veriler _meta içinde "STATIC" ve girildiği tarihle işaretlenir.
 */
@Service
@RequiredArgsConstructor
public class EnterpriseDashboardServiceImpl implements EnterpriseDashboardService {

    static final String STATIC_AS_OF = "2026-11-09";
    static final String SOURCE_STATIC = "Static reference";

    private final LiveMarketService marketService;
    private final LiveSecurityService securityService;
    private final EquiblesMarketService equiblesService;

    @Override
    public Map<String, Object> getFinanceData() {
        Map<String, Object> response = new LinkedHashMap<>();
        Map<String, DataSectionMeta> meta = new LinkedHashMap<>();

        // 1. Forex (open.er-api.com) — günlük güncellenir
        List<Map<String, Object>> forex = marketService.buildForexItems();
        response.put("forex", forex);
        boolean forexStale = marketService.isForexStale() || forex.isEmpty();
        meta.put("forex", new DataSectionMeta(
                "open.er-api.com",
                instantOrNull(marketService.getForexUpdatedAt()),
                forexStale ? "STALE" : "DAILY"));

        // 2. Kripto (CoinGecko)
        var crypto = marketService.fetchCryptoMarkets();
        response.put("crypto", crypto.items());
        meta.put("crypto", new DataSectionMeta(
                "api.coingecko.com",
                instantOrNull(crypto.observedAt()),
                crypto.stale() ? "STALE" : "LIVE"));

        // 3. Equibles / FRED — gün sonu hisse, makro seriler, getiri eğrisi
        EquiblesMarketSnapshot equibles = equiblesService.getSnapshot();

        List<EquityPrice> equities = equibles.equities();
        response.put("equities", equities);
        meta.put("equities", new DataSectionMeta(
                "equibles.com",
                latestEquityDate(equities),
                equities.isEmpty() || equibles.equitiesStatus().stale() ? "STALE" : "DAILY"));

        List<YieldPoint> yieldCurve = equibles.yieldCurve();
        response.put("yieldCurve", yieldCurve);
        meta.put("yieldCurve", new DataSectionMeta(
                "FRED",
                latestYieldDate(yieldCurve),
                yieldCurve.isEmpty() || equibles.yieldCurveStatus().stale() ? "STALE" : "DAILY"));

        // 4. Merkez Bankaları (statik referans; FED oranı FRED'den gelirse güncellenir)
        List<Map<String, Object>> centralBanks = new ArrayList<>();
        centralBanks.add(centralBank("FED (USA)",
                equibles.fedFundsRate() != null ? equibles.fedFundsRate() : 5.25,
                "USD",
                equibles.fedFundsRate() != null ? "fred" : "static"));
        centralBanks.add(centralBank("ECB (Eurozone)", 4.25, "EUR", "static"));
        centralBanks.add(centralBank("CBRT (Turkey)", 50.00, "TRY", "static"));
        centralBanks.add(centralBank("BOE (UK)", 5.00, "GBP", "static"));
        centralBanks.add(centralBank("BOJ (Japan)", 0.25, "JPY", "static"));
        response.put("centralBanks", centralBanks);
        meta.put("centralBanks", new DataSectionMeta(SOURCE_STATIC, STATIC_AS_OF, "STATIC"));

        // 5. Küresel Makro Göstergeler
        List<Object> macro = new ArrayList<>();
        boolean macroFromEquibles = !equibles.macroIndicators().isEmpty();
        if (!macroFromEquibles) {
            macro.add(Map.of("name", "GDP Growth (US)", "value", "1.6%", "trend", "down", "period", "Q1 2026", "source", "static"));
            macro.add(Map.of("name", "Inflation CPI (US)", "value", "3.3%", "trend", "down", "period", "May 2026", "source", "static"));
            macro.add(Map.of("name", "Unemployment (US)", "value", "4.0%", "trend", "up", "period", "May 2026", "source", "static"));
        } else {
            macro.addAll(equibles.macroIndicators());
        }
        macro.add(Map.of("name", "GDP Growth (TR)", "value", "5.7%", "trend", "up", "period", "Q1 2026", "source", "static"));
        macro.add(Map.of("name", "Inflation CPI (TR)", "value", "75.45%", "trend", "down", "period", "May 2026", "source", "static"));
        macro.add(Map.of("name", "Unemployment (TR)", "value", "8.4%", "trend", "down", "period", "Apr 2026", "source", "static"));
        response.put("macroIndicators", macro);
        meta.put("macroIndicators", macroFromEquibles
                ? new DataSectionMeta("FRED + Static reference", instantOrNull(equibles.macroStatus().lastUpdated()),
                        equibles.macroStatus().stale() ? "STALE" : "DAILY")
                : new DataSectionMeta(SOURCE_STATIC, STATIC_AS_OF, "STATIC"));

        response.put("_meta", meta);
        return response;
    }

    @Override
    public Map<String, Object> getCommodityData() {
        Map<String, Object> response = new LinkedHashMap<>();
        Map<String, DataSectionMeta> meta = new LinkedHashMap<>();
        DataSectionMeta staticMeta = new DataSectionMeta(SOURCE_STATIC, STATIC_AS_OF, "STATIC");

        // Emtia fiyatları (statik referans — ücretsiz gerçek zamanlı API yok)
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
        meta.put("prices", staticMeta);

        // Deniz taşımacılığı darboğazları (statik referans)
        List<Map<String, Object>> shipping = new ArrayList<>();
        shipping.add(Map.of("lane", "Panama Canal Congestion", "delayDays", 11, "risk", "High", "vesselsWaiting", 34, "source", "static"));
        shipping.add(Map.of("lane", "Red Sea Transit Lane", "delayDays", 9, "risk", "Critical", "vesselsWaiting", 18, "source", "static"));
        shipping.add(Map.of("lane", "Port of Shanghai Outflow", "delayDays", 3, "risk", "Low", "vesselsWaiting", 65, "source", "static"));
        shipping.add(Map.of("lane", "Port of LA & Long Beach", "delayDays", 4, "risk", "Medium", "vesselsWaiting", 22, "source", "static"));
        response.put("shippingBottlenecks", shipping);
        meta.put("shippingBottlenecks", staticMeta);

        // Tedarik zinciri uyarıları (statik referans; göreli zaman metni yok)
        List<Map<String, Object>> alerts = new ArrayList<>();
        alerts.add(Map.of("title", "Suez diversions push container freight rates up by 12%", "status", "warning", "source", "static"));
        alerts.add(Map.of("title", "China expands copper refining capacity amid local shortages", "status", "info", "source", "static"));
        alerts.add(Map.of("title", "Strike threatened at major Australian LNG facility", "status", "danger", "source", "static"));
        alerts.add(Map.of("title", "US steel tariffs on industrial metals expanded", "status", "info", "source", "static"));
        response.put("supplyChainAlerts", alerts);
        meta.put("supplyChainAlerts", staticMeta);

        // Karbon kotaları (statik referans)
        List<Map<String, Object>> carbon = new ArrayList<>();
        carbon.add(Map.of("market", "EU ETS (Europe)", "price", 74.20, "currency", "EUR", "change24h", 1.85, "source", "static"));
        carbon.add(Map.of("market", "CCA (California)", "price", 38.65, "currency", "USD", "change24h", -0.42, "source", "static"));
        response.put("carbonAllowances", carbon);
        meta.put("carbonAllowances", staticMeta);

        response.put("_meta", meta);
        return response;
    }

    @Override
    public Map<String, Object> getTechData() {
        Map<String, Object> response = new LinkedHashMap<>();
        Map<String, DataSectionMeta> meta = new LinkedHashMap<>();

        // 1. Bulut / çekirdek servis durumu (GitHub + Cloudflare Statuspage)
        var outages = securityService.fetchCloudStatus();
        response.put("outages", outages.items());
        meta.put("outages", new DataSectionMeta(
                "GitHub Statuspage / Cloudflare Statuspage",
                instantOrNull(outages.updatedAt()),
                outages.stale() ? "STALE" : "LIVE"));

        // 2. AI model kıyaslamaları (statik referans)
        List<Map<String, Object>> aiModels = new ArrayList<>();
        aiModels.add(Map.of("name", "Claude 3.5 Sonnet", "mmlu", 88.7, "gsm8k", 96.4, "humanEval", 92.0, "latency", 1.8, "source", "static"));
        aiModels.add(Map.of("name", "GPT-4o", "mmlu", 88.7, "gsm8k", 95.8, "humanEval", 90.2, "latency", 1.4, "source", "static"));
        aiModels.add(Map.of("name", "Gemini 1.5 Pro", "mmlu", 85.9, "gsm8k", 91.7, "humanEval", 84.1, "latency", 2.1, "source", "static"));
        aiModels.add(Map.of("name", "Llama 3.1 405B", "mmlu", 88.6, "gsm8k", 96.8, "humanEval", 89.0, "latency", 3.2, "source", "static"));
        response.put("aiModels", aiModels);
        meta.put("aiModels", new DataSectionMeta(SOURCE_STATIC, STATIC_AS_OF, "STATIC"));

        // 3. Kritik zafiyetler (NIST NVD)
        List<Map<String, Object>> vulns = securityService.fetchRecentCVEs();
        response.put("vulnerabilities", vulns);
        boolean vulnsStale = securityService.isCveStale() || vulns.isEmpty();
        meta.put("vulnerabilities", new DataSectionMeta(
                "nvd.nist.gov",
                instantOrNull(securityService.getCveUpdatedAt()),
                vulnsStale ? "STALE" : "LIVE"));

        response.put("_meta", meta);
        return response;
    }

    private Map<String, Object> centralBank(String bank, double rate, String currency, String source) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("bank", bank);
        item.put("rate", rate);
        item.put("currency", currency);
        item.put("nextMeeting", null);
        item.put("source", source);
        return item;
    }

    /**
     * Statik emtia kalemi (rastgele sapma yok, kaynak "static").
     */
    private Map<String, Object> createStaticCommodityItem(String name, double price, String unit, double change) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("name", name);
        item.put("price", price);
        item.put("unit", unit);
        item.put("change24h", change);
        item.put("source", "static");

        item.put("history", List.of());

        return item;
    }

    private static String instantOrNull(Instant instant) {
        return instant == null ? null : instant.toString();
    }

    private static String latestEquityDate(List<EquityPrice> equities) {
        return equities.stream()
                .map(EquityPrice::date)
                .filter(date -> date != null && !date.isBlank())
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    private static String latestYieldDate(List<YieldPoint> yieldCurve) {
        return yieldCurve.stream()
                .map(YieldPoint::date)
                .filter(date -> date != null && !date.isBlank())
                .max(Comparator.naturalOrder())
                .orElse(null);
    }
}
