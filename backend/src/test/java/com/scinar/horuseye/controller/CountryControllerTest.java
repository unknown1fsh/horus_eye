package com.scinar.horuseye.controller;

import com.scinar.horuseye.dto.response.ApiResponse;
import com.scinar.horuseye.dto.response.CountryDetailResponse;
import com.scinar.horuseye.exception.CountryNotFoundException;
import com.scinar.horuseye.exception.GlobalExceptionHandler;
import com.scinar.horuseye.exception.InvalidIsoCodeException;
import com.scinar.horuseye.service.CountryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CountryControllerTest {

    private CountryService countryService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        countryService = mock(CountryService.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new CountryController(countryService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void validIsoCodeReturnsDetail() throws Exception {
        when(countryService.getByIsoCode("tr")).thenReturn(ApiResponse.basarili(detail("TR")));

        mockMvc.perform(get("/api/v1/countries/code/tr"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.isoCode").value("TR"));
    }

    @Test
    void invalidIsoCodeReturns400() throws Exception {
        when(countryService.getByIsoCode("1234")).thenThrow(new InvalidIsoCodeException("1234"));

        mockMvc.perform(get("/api/v1/countries/code/1234"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));
    }

    @Test
    void unknownIsoCodeReturns404() throws Exception {
        when(countryService.getByIsoCode("ZZ")).thenThrow(new CountryNotFoundException("ZZ"));

        mockMvc.perform(get("/api/v1/countries/code/ZZ"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("COUNTRY_NOT_FOUND"));
    }

    private CountryDetailResponse detail(String iso) {
        return new CountryDetailResponse(1L, "Turkey", "Turkey", "Ankara", "AS", "Asia", iso, "792",
                85_000_000L, 783_562.0, "TRY", "Turkish lira", "+90", List.of("Turkish"), null,
                39.0, 35.0, null, List.of(), 0.8);
    }
}
