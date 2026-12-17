package com.scinar.horuseye.service;

import java.util.Map;

public interface EnterpriseDashboardService {

    Map<String, Object> getFinanceData();

    Map<String, Object> getCommodityData();

    Map<String, Object> getTechData();
}
