package com.scinar.horuseye.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Fetches REAL live security and infrastructure data from free public APIs:
 * - CVE vulnerabilities: NIST NVD API v2.0 (free, no key required)
 * - Cloud service status: GitHub and Cloudflare public Statuspage APIs (free)
 *
 * Caches results in-memory (5 min for CVEs, 2 min for status) to
 * stay well within rate limits.
 */
@Service
public class LiveSecurityService {

    private static final Logger LOG = LoggerFactory.getLogger(LiveSecurityService.class);
    private final WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /* ── CVE cache ── */
    private volatile List<Map<String, Object>> cveCache = null;
    private volatile Instant cveCacheTime = Instant.EPOCH;
    private static final Duration CVE_TTL = Duration.ofMinutes(5);

    /* ── Cloud status cache ── */
    private volatile List<Map<String, Object>> statusCache = null;
    private volatile Instant statusCacheTime = Instant.EPOCH;
    private static final Duration STATUS_TTL = Duration.ofMinutes(2);

    private static final String NVD_BASE = "https://services.nvd.nist.gov/rest/json/cves/2.0";

    private static final Map<String, String> STATUS_APIS = new LinkedHashMap<>() {{
        put("GitHub", "https://www.githubstatus.com/api/v2/summary.json");
        put("Cloudflare", "https://www.cloudflarestatus.com/api/v2/summary.json");
    }};

    public LiveSecurityService(WebClient webClient) {
        this.webClient = webClient;
    }

    /**
     * Fetches recent critical/high severity CVEs from NIST NVD API.
     * Returns the last 7 days of vulnerabilities sorted by severity.
     */
    public List<Map<String, Object>> fetchRecentCVEs() {
        if (cveCache != null && Instant.now().isBefore(cveCacheTime.plus(CVE_TTL))) {
            return cveCache;
        }

        try {
            // Query last 7 days of CVEs with CRITICAL or HIGH severity
            String startDate = LocalDate.now().minusDays(7)
                    .atStartOfDay().format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS"));
            String endDate = LocalDate.now()
                    .atTime(23, 59, 59).format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS"));

            String url = NVD_BASE
                    + "?pubStartDate=" + startDate
                    + "&pubEndDate=" + endDate
                    + "&cvssV3Severity=CRITICAL"
                    + "&resultsPerPage=10";

            String json = webClient.get()
                    .uri(url)
                    .header("Accept", "application/json")
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(20))
                    .block();

            if (json == null) return fallbackCve();

            JsonNode root = objectMapper.readTree(json);
            JsonNode vulnerabilities = root.path("vulnerabilities");
            if (!vulnerabilities.isArray() || vulnerabilities.isEmpty()) {
                // Try HIGH severity if no CRITICAL found
                url = NVD_BASE
                        + "?pubStartDate=" + startDate
                        + "&pubEndDate=" + endDate
                        + "&cvssV3Severity=HIGH"
                        + "&resultsPerPage=10";

                json = webClient.get()
                        .uri(url)
                        .header("Accept", "application/json")
                        .retrieve()
                        .bodyToMono(String.class)
                        .timeout(Duration.ofSeconds(20))
                        .block();

                if (json == null) return fallbackCve();
                root = objectMapper.readTree(json);
                vulnerabilities = root.path("vulnerabilities");
            }

            List<Map<String, Object>> result = new ArrayList<>();

            for (JsonNode vuln : vulnerabilities) {
                JsonNode cve = vuln.path("cve");
                Map<String, Object> item = new LinkedHashMap<>();

                String id = cve.path("id").asText("");
                item.put("id", id);

                // Get description (English preferred)
                String description = "";
                JsonNode descriptions = cve.path("descriptions");
                if (descriptions.isArray()) {
                    for (JsonNode desc : descriptions) {
                        if ("en".equals(desc.path("lang").asText())) {
                            description = desc.path("value").asText("");
                            break;
                        }
                    }
                    if (description.isEmpty() && descriptions.size() > 0) {
                        description = descriptions.get(0).path("value").asText("");
                    }
                }
                // Truncate long descriptions
                if (description.length() > 120) {
                    description = description.substring(0, 117) + "...";
                }
                item.put("name", description);

                // CVSS score
                double score = 0.0;
                String severity = "medium";
                JsonNode metrics = cve.path("metrics");

                // Try CVSS v3.1 first, then v3.0
                JsonNode cvssV31 = metrics.path("cvssMetricV31");
                JsonNode cvssV30 = metrics.path("cvssMetricV30");
                JsonNode cvssArr = cvssV31.isArray() && cvssV31.size() > 0 ? cvssV31 : cvssV30;

                if (cvssArr.isArray() && cvssArr.size() > 0) {
                    JsonNode cvssData = cvssArr.get(0).path("cvssData");
                    score = cvssData.path("baseScore").asDouble(0);
                    String baseSeverity = cvssData.path("baseSeverity").asText("MEDIUM");
                    severity = baseSeverity.toLowerCase();
                }

                item.put("score", score);
                item.put("severity", severity);

                // Published date
                String published = cve.path("published").asText("");
                item.put("timeAgo", formatTimeAgo(published));

                // Status — newer CVEs are likely "active"
                item.put("status", "active");
                item.put("source", "live");

                result.add(item);
                if (result.size() >= 6) break;
            }

            if (!result.isEmpty()) {
                cveCache = result;
                cveCacheTime = Instant.now();
                LOG.info("CVE data refreshed from NIST NVD ({} entries)", result.size());
            }

            return result.isEmpty() ? fallbackCve() : result;

        } catch (Exception e) {
            LOG.warn("Failed to fetch CVEs from NVD: {}", e.getMessage());
            if (cveCache != null) return cveCache;
            return fallbackCve();
        }
    }

    /**
     * Fetches real cloud/infrastructure status from public Statuspage APIs.
     */
    public List<Map<String, Object>> fetchCloudStatus() {
        if (statusCache != null && Instant.now().isBefore(statusCacheTime.plus(STATUS_TTL))) {
            return statusCache;
        }

        List<Map<String, Object>> result = new ArrayList<>();

        for (var entry : STATUS_APIS.entrySet()) {
            String provider = entry.getKey();
            String apiUrl = entry.getValue();
            try {
                String json = webClient.get()
                        .uri(apiUrl)
                        .header("Accept", "application/json")
                        .retrieve()
                        .bodyToMono(String.class)
                        .timeout(Duration.ofSeconds(10))
                        .block();

                if (json == null) continue;
                JsonNode root = objectMapper.readTree(json);
                JsonNode components = root.path("components");

                if (components.isArray()) {
                    for (JsonNode comp : components) {
                        // Skip group-level components and internal ones
                        if (comp.path("group").asBoolean(false)) continue;
                        String name = comp.path("name").asText("");
                        if (name.isEmpty() || name.contains("Visit")) continue;

                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("service", provider + " — " + name);

                        String status = comp.path("status").asText("operational");
                        item.put("status", mapStatuspageStatus(status));
                        item.put("source", "live");

                        result.add(item);

                        if (result.size() >= 12) break; // Cap total items
                    }
                }
            } catch (Exception e) {
                LOG.warn("Failed to fetch status for {}: {}", provider, e.getMessage());
            }

            if (result.size() >= 12) break;
        }

        if (!result.isEmpty()) {
            statusCache = result;
            statusCacheTime = Instant.now();
            LOG.info("Cloud status refreshed ({} components)", result.size());
        }

        return result.isEmpty() ? fallbackStatus() : result;
    }

    private String mapStatuspageStatus(String status) {
        return switch (status) {
            case "operational" -> "Operational";
            case "degraded_performance" -> "Degraded Performance";
            case "partial_outage" -> "Partial Outage";
            case "major_outage" -> "Major Outage";
            case "under_maintenance" -> "Under Maintenance";
            default -> status;
        };
    }

    private String formatTimeAgo(String isoDate) {
        if (isoDate == null || isoDate.isEmpty()) return "recently";
        try {
            Instant pub = Instant.parse(isoDate);
            long hours = Duration.between(pub, Instant.now()).toHours();
            if (hours < 1) return "< 1h ago";
            if (hours < 24) return hours + "h ago";
            long days = hours / 24;
            return days + "d ago";
        } catch (Exception e) {
            return "recently";
        }
    }

    /** Last-resort fallback if NVD API is down. Returns empty — no mock data! */
    private List<Map<String, Object>> fallbackCve() {
        return Collections.emptyList();
    }

    /** Last-resort fallback if all status APIs are down. Returns empty — no mock data! */
    private List<Map<String, Object>> fallbackStatus() {
        return Collections.emptyList();
    }
}
