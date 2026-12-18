package com.scinar.horuseye.controller;

import com.scinar.horuseye.service.EnterpriseDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Enterprise dashboard endpoints. İş mantığı EnterpriseDashboardService içindedir;
 * controller yalnızca HTTP katmanıdır.
 */
@RestController
@RequestMapping("/api/v1/enterprise")
@RequiredArgsConstructor
public class EnterpriseDashboardController {

    private final EnterpriseDashboardService enterpriseDashboardService;

    @GetMapping("/finance")
    public ResponseEntity<Map<String, Object>> getFinanceData() {
        return ResponseEntity.ok(enterpriseDashboardService.getFinanceData());
    }

    @GetMapping("/commodity")
    public ResponseEntity<Map<String, Object>> getCommodityData() {
        return ResponseEntity.ok(enterpriseDashboardService.getCommodityData());
    }

    @GetMapping("/tech")
    public ResponseEntity<Map<String, Object>> getTechData() {
        return ResponseEntity.ok(enterpriseDashboardService.getTechData());
    }
}
