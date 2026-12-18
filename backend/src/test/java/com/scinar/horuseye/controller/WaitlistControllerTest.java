package com.scinar.horuseye.controller;

import com.scinar.horuseye.exception.ExternalApiException;
import com.scinar.horuseye.exception.GlobalExceptionHandler;
import com.scinar.horuseye.service.WaitlistService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class WaitlistControllerTest {

    private WaitlistService waitlistService;
    private LocalValidatorFactoryBean validator;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        waitlistService = mock(WaitlistService.class);
        validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mockMvc = MockMvcBuilders.standaloneSetup(new WaitlistController(waitlistService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @AfterEach
    void tearDown() {
        validator.close();
    }

    private static String body(String email, String plan, String locale, boolean consent) {
        return """
                {"email":"%s","plan":"%s","locale":"%s","consent":%s}
                """.formatted(email, plan, locale, consent);
    }

    @Test
    void validSignupReturns202() throws Exception {
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("a@b.com", "PRO", "tr", true)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("WAITLIST_ACCEPTED"))
                .andExpect(jsonPath("$.data.accepted").value(true));

        verify(waitlistService, times(1)).register(any());
    }

    @Test
    void duplicateSignupReturns202Again() throws Exception {
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/api/v1/waitlist")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body("a@b.com", "TEAM", "en", true)))
                    .andExpect(status().isAccepted())
                    .andExpect(jsonPath("$.data.accepted").value(true));
        }
        verify(waitlistService, times(2)).register(any());
    }

    @Test
    void invalidEmailReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("not-an-email", "PRO", "tr", true)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));

        verify(waitlistService, never()).register(any());
    }

    @Test
    void consentFalseReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("a@b.com", "PRO", "tr", false)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));

        verify(waitlistService, never()).register(any());
    }

    @ParameterizedTest
    @ValueSource(strings = { "\"true\"", "1", "null" })
    void nonBooleanConsentReturnsFixedBadRequest(String consent) throws Exception {
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("a@b.com", "PRO", "tr", true).replace("true", consent)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Geçersiz istek gövdesi"));

        verifyNoInteractions(waitlistService);
    }

    @Test
    void malformedJsonUsesTheSameFixedBadRequest() throws Exception {
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": bad_value}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Geçersiz istek gövdesi"));

        verifyNoInteractions(waitlistService);
    }

    @Test
    void externalApiErrorDoesNotExposeProviderDetails() throws Exception {
        doThrow(new ExternalApiException("internal provider details")).when(waitlistService).register(any());

        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("a@b.com", "PRO", "tr", true)))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode").value("EXTERNAL_API_ERROR"))
                .andExpect(jsonPath("$.message").value("Dış veri kaynağına erişilemedi"));
    }

    @Test
    void invalidPlanReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("a@b.com", "FREE", "tr", true)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));

        verify(waitlistService, never()).register(any());
    }

    @Test
    void invalidLocaleReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("a@b.com", "PRO", "de", true)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));

        verify(waitlistService, never()).register(any());
    }

    @Test
    void tooLongEmailReturns400() throws Exception {
        String longEmail = "a".repeat(250) + "@b.com";
        mockMvc.perform(post("/api/v1/waitlist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(longEmail, "PRO", "tr", true)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));
    }
}
