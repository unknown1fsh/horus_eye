package com.scinar.horuseye.controller;

import com.scinar.horuseye.config.ClientIpResolver;
import com.scinar.horuseye.config.CorsConfig;
import com.scinar.horuseye.config.RateLimitFilter;
import com.scinar.horuseye.service.PlanService;
import com.scinar.horuseye.service.impl.StreamServiceImpl;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {StreamController.class, PlanController.class}, properties = {
        "app.stream.max-connections-per-ip=1",
        "app.rate-limit.default-requests-per-minute=2",
        "app.cors.allowed-origin=https://frontend.test"
})
@Import({ClientIpResolver.class, CorsConfig.class, RateLimitFilter.class, StreamServiceImpl.class})
class StreamControllerTest {

    @MockitoBean
    private PlanService planService;

    @Autowired
    private MockMvc mockMvc;

    @Test
    void eventStreamAcceptStillGetsJsonWhenSseQuotaIsReached() throws Exception {
        mockMvc.perform(get("/api/v1/stream").accept(MediaType.TEXT_EVENT_STREAM))
                .andExpect(status().isOk())
                .andExpect(request().asyncStarted());

        mockMvc.perform(get("/api/v1/stream").accept(MediaType.TEXT_EVENT_STREAM))
                .andExpect(status().isTooManyRequests())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(header().string(HttpHeaders.RETRY_AFTER, "60"))
                .andExpect(jsonPath("$.errorCode").value("RATE_LIMITED"));
    }

    @Test
    void rateLimitResponseExposesRetryAfterToAllowedOrigin() throws Exception {
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(get("/api/v1/plans").with(request -> {
                request.setRemoteAddr("192.0.2.20");
                return request;
            })).andExpect(status().isOk());
        }

        mockMvc.perform(get("/api/v1/plans")
                        .header(HttpHeaders.ORIGIN, "https://frontend.test")
                        .with(request -> {
                            request.setRemoteAddr("192.0.2.20");
                            return request;
                        }))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "https://frontend.test"))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.errorCode").value("RATE_LIMITED"));
    }
}
