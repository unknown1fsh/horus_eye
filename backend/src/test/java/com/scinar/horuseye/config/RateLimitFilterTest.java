package com.scinar.horuseye.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitFilterTest {

    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    private RateLimitFilter filter(boolean trustForwarded, int defaultPerMinute, int waitlistPerHour) {
        return new RateLimitFilter(objectMapper, new ClientIpResolver(trustForwarded),
                true, defaultPerMinute, waitlistPerHour);
    }

    private MockHttpServletRequest request(String method, String path, String remoteIp) {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setRequestURI(path);
        request.setRemoteAddr(remoteIp);
        return request;
    }

    private FilterChain countingChain(AtomicInteger counter) {
        return (req, res) -> counter.incrementAndGet();
    }

    @Test
    void defaultApiLimitAllowsConfiguredRequestsThenReturns429() throws Exception {
        RateLimitFilter filter = filter(false, 2, 5);
        AtomicInteger passed = new AtomicInteger();

        for (int i = 0; i < 2; i++) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request("GET", "/api/v1/countries", "10.0.0.1"), response, countingChain(passed));
            assertEquals(200, response.getStatus());
        }
        assertEquals(2, passed.get());

        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(request("GET", "/api/v1/countries", "10.0.0.1"), blocked, countingChain(passed));

        assertEquals(429, blocked.getStatus());
        assertEquals(2, passed.get());
        assertNotNull(blocked.getHeader("Retry-After"));
        assertTrue(Long.parseLong(blocked.getHeader("Retry-After")) >= 1);
        assertTrue(blocked.getContentAsString().contains("RATE_LIMITED"));
    }

    @Test
    void waitlistPostUsesHourlyLimit() throws Exception {
        RateLimitFilter filter = filter(false, 100, 2);
        AtomicInteger passed = new AtomicInteger();

        for (int i = 0; i < 2; i++) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request("POST", "/api/v1/waitlist", "10.0.0.2"), response, countingChain(passed));
            assertEquals(200, response.getStatus());
        }

        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(request("POST", "/api/v1/waitlist", "10.0.0.2"), blocked, countingChain(passed));
        assertEquals(429, blocked.getStatus());
        assertEquals(2, passed.get());
        assertNotNull(blocked.getHeader("Retry-After"));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/api/v1/waitlist/", "/api/v1/waitlist;jsessionid=abc",
            "/API/V1/WaitList", "//api//v1//waitlist", "/api/v1/%77aitlist",
            "/api;version=x/v1//waitlist;jsessionid=abc/"
    })
    void normalizedWaitlistPathsShareTheHourlyBucket(String path) throws Exception {
        RateLimitFilter filter = filter(false, 100, 1);
        AtomicInteger passed = new AtomicInteger();

        filter.doFilter(request("POST", path, "192.0.2.1"), new MockHttpServletResponse(), countingChain(passed));
        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(request("POST", "/api/v1/waitlist", "192.0.2.1"), blocked, countingChain(passed));

        assertEquals(429, blocked.getStatus());
        assertEquals(1, passed.get());
    }

    @Test
    void differentIpsHaveSeparateBuckets() throws Exception {
        RateLimitFilter filter = filter(false, 1, 5);
        AtomicInteger passed = new AtomicInteger();

        filter.doFilter(request("GET", "/api/v1/countries", "10.0.0.1"), new MockHttpServletResponse(), countingChain(passed));
        MockHttpServletResponse secondIp = new MockHttpServletResponse();
        filter.doFilter(request("GET", "/api/v1/countries", "10.0.0.2"), secondIp, countingChain(passed));

        assertEquals(200, secondIp.getStatus());
        assertEquals(2, passed.get());
    }

    @Test
    void trustForwardedUsesRightmostValueAddedByTrustedProxy() throws Exception {
        RateLimitFilter filter = filter(true, 1, 5);
        AtomicInteger passed = new AtomicInteger();

        // nginx appends the real client (203.0.113.5) after any client-supplied values.
        MockHttpServletRequest first = request("GET", "/api/v1/plans", "10.0.0.9");
        first.addHeader("X-Forwarded-For", "198.51.100.1, 203.0.113.5");
        MockHttpServletResponse firstRes = new MockHttpServletResponse();
        filter.doFilter(first, firstRes, countingChain(passed));
        assertEquals(200, firstRes.getStatus());

        // Spoofing a different left-most value must not yield a fresh bucket.
        MockHttpServletRequest spoofed = request("GET", "/api/v1/plans", "10.0.0.9");
        spoofed.addHeader("X-Forwarded-For", "198.51.100.77, 203.0.113.5");
        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(spoofed, blocked, countingChain(passed));
        assertEquals(429, blocked.getStatus());

        MockHttpServletRequest otherClient = request("GET", "/api/v1/plans", "10.0.0.9");
        otherClient.addHeader("X-Forwarded-For", "203.0.113.6");
        MockHttpServletResponse otherRes = new MockHttpServletResponse();
        filter.doFilter(otherClient, otherRes, countingChain(passed));
        assertEquals(200, otherRes.getStatus());
    }

    @Test
    void trustedProxyHopsSelectsClientBehindTwoProxies() {
        ClientIpResolver resolver = new ClientIpResolver(true, 2);
        MockHttpServletRequest req = request("GET", "/api/v1/plans", "10.0.0.9");
        req.addHeader("X-Forwarded-For", "198.51.100.1, 203.0.113.5, 172.18.0.2");
        assertEquals("203.0.113.5", resolver.resolve(req));
    }

    @Test
    void untrustedForwardedIgnoresHeaderAndUsesRemoteAddr() throws Exception {
        RateLimitFilter filter = filter(false, 1, 5);
        AtomicInteger passed = new AtomicInteger();

        MockHttpServletRequest first = request("GET", "/api/v1/plans", "10.0.0.9");
        first.addHeader("X-Forwarded-For", "203.0.113.5");
        filter.doFilter(first, new MockHttpServletResponse(), countingChain(passed));

        MockHttpServletRequest second = request("GET", "/api/v1/plans", "10.0.0.9");
        second.addHeader("X-Forwarded-For", "203.0.113.6");
        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(second, blocked, countingChain(passed));
        assertEquals(429, blocked.getStatus());
    }

    @Test
    void actuatorHealthAndNonApiPathsAreExcluded() throws Exception {
        RateLimitFilter filter = filter(false, 1, 5);
        AtomicInteger passed = new AtomicInteger();

        for (int i = 0; i < 5; i++) {
            MockHttpServletResponse health = new MockHttpServletResponse();
            filter.doFilter(request("GET", "/actuator/health", "10.0.0.3"), health, countingChain(passed));
            assertEquals(200, health.getStatus());
        }
        MockHttpServletResponse root = new MockHttpServletResponse();
        filter.doFilter(request("GET", "/index.html", "10.0.0.3"), root, countingChain(passed));
        assertEquals(200, root.getStatus());
        assertEquals(6, passed.get());
    }
}
