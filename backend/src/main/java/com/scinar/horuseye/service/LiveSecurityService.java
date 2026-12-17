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
    private volatile CloudStatusSnapshot statusCache;
    private static final Duration STATUS_TTL = Duration.ofMinutes(2);
    private static final int MAX_COMPONENTS_PER_PROVIDER = 6;

    private record CloudComponent(String name, String status) {}

    private volatile boolean cveStale = false;
    public record CloudStatusSnapshot(List<Map<String, Object>> items, Instant updatedAt, boolean stale) {}

    private static final String NVD_BASE = "https://services.nvd.nist.gov/rest/json/cves/2.0";

    private static final Map<String, String> STATUS_APIS = new LinkedHashMap<>() {{
        put("GitHub", "https://www.githubstatus.com/api/v2/summary.json");
        put("Cloudflare", "https://www.cloudflarestatus.com/api/v2/summary.json");
    }};

    public LiveSecurityService(WebClient webClient) {
        this.webClient = webClient;
    }

    public boolean isCveStale() {
        return cveStale;
    }

    public Instant getCveUpdatedAt() {
        return cveCache == null ? null : cveCacheTime;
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

            if (json == null) { cveStale = true; return fallbackCve(); }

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

                if (json == null) { cveStale = true; return fallbackCve(); }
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
                cveStale = false;
                LOG.info("CVE data refreshed from NIST NVD ({} entries)", result.size());
                return result;
            }

            cveStale = true;
            return fallbackCve();

        } catch (Exception e) {
            LOG.warn("Failed to fetch CVEs from NVD: {}", e.getMessage());
            cveStale = true;
            if (cveCache != null) return cveCache;
            return fallbackCve();
        }
    }

    /**
     * Fetches real cloud/infrastructure status from public Statuspage APIs.
     */
    public CloudStatusSnapshot fetchCloudStatus() {
        CloudStatusSnapshot cached = statusCache;
        if (cached != null && Instant.now().isBefore(cached.updatedAt().plus(STATUS_TTL))) {
            return cached;
        }

        List<CloudComponent> selected = new ArrayList<>();
        int providersWithData = 0;
        Comparator<CloudComponent> bySeverity = Comparator.comparingInt(component -> statusPriority(component.status()));

        for (var entry : STATUS_APIS.entrySet()) {
            List<CloudComponent> components = fetchComponents(entry.getKey(), entry.getValue());
            if (!components.isEmpty()) {
                providersWithData++;
                components.stream().sorted(bySeverity).limit(MAX_COMPONENTS_PER_PROVIDER).forEach(selected::add);
            }
        }

        List<Map<String, Object>> result = selected.stream()
                .sorted(bySeverity)
                .map(component -> Map.<String, Object>of(
                        "service", component.name(), "status", mapStatuspageStatus(component.status()), "source", "live"))
                .toList();

        if (result.isEmpty()) {
            return new CloudStatusSnapshot(List.of(), null, true);
        }
        var snapshot = new CloudStatusSnapshot(result, Instant.now(), providersWithData != STATUS_APIS.size());
        statusCache = snapshot;
        LOG.info("Cloud status refreshed ({} components)", result.size());
        return snapshot;
    }

    private List<CloudComponent> fetchComponents(String provider, String url) {
        List<CloudComponent> components = new ArrayList<>();
        try {
            String json = webClient.get()
                    .uri(url)
                    .header("Accept", "application/json")
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
            if (json == null) {
                return List.of();
            }
            JsonNode entries = objectMapper.readTree(json).path("components");
            if (!entries.isArray()) {
                return List.of();
            }
            for (JsonNode entry : entries) {
                String name = entry.path("name").asText("");
                String status = entry.path("status").asText("");
                if (!entry.path("group").asBoolean(false) && !name.isBlank()
                        && !name.contains("Visit") && !status.isBlank()) {
                    components.add(new CloudComponent(provider + " — " + name, status));
                }
            }
        } catch (Exception ex) {
            LOG.warn("Failed to fetch status for {}: {}", provider, ex.getClass().getSimpleName());
            return List.of();
        }
        return components;
    }

    private int statusPriority(String status) {
        return switch (status) {
            case "major_outage" -> 0;
            case "partial_outage" -> 1;
            case "degraded_performance" -> 2;
            case "under_maintenance" -> 3;
            case "operational" -> 5;
            default -> 4;
        };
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
}
