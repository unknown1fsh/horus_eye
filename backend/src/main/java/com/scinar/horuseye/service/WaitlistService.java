package com.scinar.horuseye.service;

import com.scinar.horuseye.dto.request.WaitlistRequest;

public interface WaitlistService {

    /**
     * E-postayı bekleme listesine ekler. Aynı e-posta + plan tekrar gelirse
     * yeni kayıt oluşturmaz (hata da vermez). IP adresi saklanmaz.
     */
    void register(WaitlistRequest request);
}
