package com.scinar.horuseye.controller;

import com.scinar.horuseye.dto.request.WaitlistRequest;
import com.scinar.horuseye.dto.response.ApiResponse;
import com.scinar.horuseye.dto.response.WaitlistAcceptedResponse;
import com.scinar.horuseye.service.WaitlistService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/waitlist")
@RequiredArgsConstructor
public class WaitlistController {

    private final WaitlistService waitlistService;

    @PostMapping
    public ResponseEntity<ApiResponse<WaitlistAcceptedResponse>> signup(@Valid @RequestBody WaitlistRequest request) {
        waitlistService.register(request);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.basarili("WAITLIST_ACCEPTED", new WaitlistAcceptedResponse(true)));
    }
}
