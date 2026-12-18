package com.scinar.horuseye.exception;

import com.scinar.horuseye.controller.PlanController;
import com.scinar.horuseye.dto.response.ErrorResponse;
import com.scinar.horuseye.service.impl.PlanServiceImpl;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GlobalExceptionHandlerTest {

    @Test
    void unknownResourceMapsTo404() {
        ResponseEntity<ErrorResponse> res = new GlobalExceptionHandler()
                .noResource(new NoResourceFoundException(HttpMethod.GET, "api/v1/nope"));
        assertEquals(404, res.getStatusCode().value());
        assertEquals(ErrorCode.NOT_FOUND.name(), res.getBody().errorCode());
    }

    @Test
    void unsupportedMethodMapsTo405() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new PlanController(new PlanServiceImpl()))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        mockMvc.perform(post("/api/v1/plans"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.errorCode").value("METHOD_NOT_ALLOWED"));
    }
}
