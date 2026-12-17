package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.request.WaitlistRequest;
import com.scinar.horuseye.repository.WaitlistSignupRepository;
import com.scinar.horuseye.service.WaitlistService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Slf4j
public class WaitlistServiceImpl implements WaitlistService {

    private final WaitlistSignupRepository waitlistSignupRepository;

    @Override
    @Transactional
    public void register(WaitlistRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String plan = request.plan().trim().toUpperCase(Locale.ROOT);
        String locale = request.locale().trim().toLowerCase(Locale.ROOT);

        int inserted = waitlistSignupRepository.insertIfAbsent(email, plan, locale, Instant.now());
        if (inserted > 0) {
            log.info("Bekleme listesi kaydı alındı: plan={}, locale={}", plan, locale);
        } else {
            log.info("Bekleme listesi tekrar kaydı (yoksayıldı): plan={}", plan);
        }
    }
}
