package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.request.WaitlistRequest;
import com.scinar.horuseye.repository.WaitlistSignupRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WaitlistServiceImplTest {

    @Mock
    private WaitlistSignupRepository repository;

    @InjectMocks
    private WaitlistServiceImpl service;

    @Test
    void registerNormalizesEmailPlanLocaleAndStoresConsentTime() {
        when(repository.insertIfAbsent(any(), any(), any(), any())).thenReturn(1);
        Instant before = Instant.now();

        service.register(new WaitlistRequest("  User@Example.COM ", "pro", "TR", true));

        ArgumentCaptor<Instant> consentAt = ArgumentCaptor.forClass(Instant.class);
        verify(repository).insertIfAbsent(eq("user@example.com"), eq("PRO"), eq("tr"), consentAt.capture());
        assertNotNull(consentAt.getValue());
        assertFalse(consentAt.getValue().isBefore(before));
    }

    @Test
    void duplicateRegistrationDoesNotFailAndDoesNotCreateSecondRow() {
        when(repository.insertIfAbsent(any(), any(), any(), any())).thenReturn(0);

        assertDoesNotThrow(() -> service.register(new WaitlistRequest("user@example.com", "PRO", "tr", true)));

        verify(repository, times(1)).insertIfAbsent(eq("user@example.com"), eq("PRO"), eq("tr"), any(Instant.class));
        verifyNoMoreInteractions(repository);
        verify(repository, never()).save(any());
    }
}
