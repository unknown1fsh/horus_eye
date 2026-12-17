package com.scinar.horuseye.service;

import com.scinar.horuseye.dto.response.EntitlementsResponse;
import com.scinar.horuseye.dto.response.PlanCatalogResponse;

public interface PlanService {

    PlanCatalogResponse getCatalog();

    EntitlementsResponse getEntitlements();
}
