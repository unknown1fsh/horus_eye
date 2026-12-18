package com.scinar.horuseye.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.scinar.horuseye.dto.response.ErrorResponse;
import com.scinar.horuseye.exception.ErrorCode;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.UrlPathHelper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;

/**
 * IP bazlı, bellek içi hız sınırı (Bucket4j + Caffeine).
 *
 * Varsayılan: /api/** için dakikada 120 istek.
 * POST /api/v1/waitlist: saatte 5 istek.
 * Aşımda 429 + Retry-After + ErrorResponse (errorCode = RATE_LIMITED).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class RateLimitFilter extends OncePerRequestFilter {

    public static final String WAITLIST_PATH = "/api/v1/waitlist";
    public static final String RATE_LIMIT_MESSAGE = "Çok fazla istek. Lütfen daha sonra tekrar deneyin.";

    private final ObjectMapper objectMapper;
    private final ClientIpResolver ipResolver;
    private final boolean enabled;
    private final int defaultRequestsPerMinute;
    private final int waitlistRequestsPerHour;
    private final Cache<String, Bucket> defaultBuckets;
    private final Cache<String, Bucket> waitlistBuckets;

    public RateLimitFilter(ObjectMapper objectMapper,
                           ClientIpResolver ipResolver,
                           @Value("${app.rate-limit.enabled:true}") boolean enabled,
                           @Value("${app.rate-limit.default-requests-per-minute:120}") int defaultRequestsPerMinute,
                           @Value("${app.rate-limit.waitlist-requests-per-hour:5}") int waitlistRequestsPerHour) {
        this.objectMapper = objectMapper;
        this.ipResolver = ipResolver;
        this.enabled = enabled;
        this.defaultRequestsPerMinute = defaultRequestsPerMinute;
        this.waitlistRequestsPerHour = waitlistRequestsPerHour;
        this.defaultBuckets = Caffeine.newBuilder()
                .maximumSize(100_000)
                .expireAfterAccess(Duration.ofHours(1))
                .build();
        this.waitlistBuckets = Caffeine.newBuilder()
                .maximumSize(100_000)
                .expireAfterAccess(Duration.ofHours(2))
                .build();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String path = UrlPathHelper.defaultInstance.getPathWithinApplication(request)
                .replaceAll(";[^/]*", "")
                .replaceAll("/{2,}", "/")
                .toLowerCase(Locale.ROOT);
        if (!enabled || "OPTIONS".equalsIgnoreCase(request.getMethod()) || !path.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }

        String ip = ipResolver.resolve(request);
        boolean waitlist = "POST".equalsIgnoreCase(request.getMethod())
                && (path.equals(WAITLIST_PATH) || path.equals(WAITLIST_PATH + "/"));

        Bucket bucket = waitlist
                ? waitlistBuckets.get(ip, key -> newBucket(waitlistRequestsPerHour, Duration.ofHours(1)))
                : defaultBuckets.get(ip, key -> newBucket(defaultRequestsPerMinute, Duration.ofMinutes(1)));

        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            filterChain.doFilter(request, response);
            return;
        }

        long nanosToWait = probe.getNanosToWaitForRefill();
        long retryAfterSeconds = Math.max(1L, (nanosToWait + 999_999_999L) / 1_000_000_000L);

        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getWriter(),
                ErrorResponse.of(RATE_LIMIT_MESSAGE, ErrorCode.RATE_LIMITED.name()));
    }

    private Bucket newBucket(int capacity, Duration refillPeriod) {
        Bandwidth limit = Bandwidth.builder()
                .capacity(capacity)
                .refillGreedy(capacity, refillPeriod)
                .build();
        return Bucket.builder()
                .addLimit(limit)
                .build();
    }
}
