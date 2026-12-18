package com.scinar.horuseye.controller;

import com.scinar.horuseye.dto.response.ApiResponse;
import com.scinar.horuseye.dto.response.EntitlementsResponse;
import com.scinar.horuseye.dto.response.PlanCatalogResponse;
import com.scinar.horuseye.service.PlanService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class PlanController {

    private final PlanService planService;

    @GetMapping("/plans")
    public ResponseEntity<ApiResponse<PlanCatalogResponse>> getPlans() {
        return ResponseEntity.ok(ApiResponse.basarili(planService.getCatalog()));
    }

    @GetMapping("/me/entitlements")
    public ResponseEntity<ApiResponse<EntitlementsResponse>> getEntitlements() {
        return ResponseEntity.ok(ApiResponse.basarili(planService.getEntitlements()));
    }
}
