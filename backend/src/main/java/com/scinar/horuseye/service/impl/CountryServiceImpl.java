package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.request.CountryFilterRequest;
import com.scinar.horuseye.dto.response.ApiResponse;
import com.scinar.horuseye.dto.response.CountryDetailResponse;
import com.scinar.horuseye.dto.response.CountryResponse;
import com.scinar.horuseye.dto.response.GlobeDataResponse;
import com.scinar.horuseye.entity.Country;
import com.scinar.horuseye.exception.CountryNotFoundException;
import com.scinar.horuseye.exception.InvalidIsoCodeException;
import com.scinar.horuseye.repository.CountryRepository;
import com.scinar.horuseye.service.CountryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class CountryServiceImpl implements CountryService {

    private static final Pattern ISO_CODE_PATTERN = Pattern.compile("^[A-Za-z]{2}$");

    private final CountryRepository countryRepository;

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<CountryResponse>> getAll(CountryFilterRequest filter) {
        log.info("Ülkeler listeleniyor: search={}, continentCode={}",
                filter.search(), filter.continentCode());

        List<Country> countries;

        if (filter.search() != null && !filter.search().isBlank()) {
            countries = countryRepository.searchByName(filter.search());
        } else {
            countries = countryRepository.findAllActive();
        }

        var response = countries.stream()
                .filter(c -> filter.continentCode() == null || filter.continentCode().isBlank()
                        || c.getContinent().getCode().equalsIgnoreCase(filter.continentCode()))
                .map(this::toCountryResponse)
                .toList();

        return ApiResponse.basarili(response);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<CountryDetailResponse> getById(Long id) {
        log.info("Ülke detayı: id={}", id);
        var country = countryRepository.findActiveById(id)
                .orElseThrow(() -> new CountryNotFoundException(id));
        return ApiResponse.basarili(toCountryDetailResponse(country));
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<CountryDetailResponse> getByIsoCode(String isoCode) {
        log.info("Ülke detayı: isoCode={}", isoCode);
        if (isoCode == null || !ISO_CODE_PATTERN.matcher(isoCode).matches()) {
            throw new InvalidIsoCodeException(isoCode);
        }

        String normalized = isoCode.toUpperCase(Locale.ROOT);
        var country = countryRepository.findActiveByIsoCode(normalized)
                .orElseThrow(() -> new CountryNotFoundException(isoCode));

        return ApiResponse.basarili(toCountryDetailResponse(country));
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<GlobeDataResponse>> getGlobeData() {
        log.info("Küre verisi hazırlanıyor");
        var countries = countryRepository.findAllActive();
        var response = countries.stream()
                .map(c -> new GlobeDataResponse(
                        c.getId(),
                        c.getName(),
                        c.getIsoCode(),
                        c.getLatitude(),
                        c.getLongitude(),
                        c.getPopulation(),
                        c.getCityLightsDensity()))
                .toList();
        return ApiResponse.basarili(response);
    }

    private CountryResponse toCountryResponse(Country c) {
        return new CountryResponse(
                c.getId(),
                c.getName(),
                c.getCapital(),
                c.getIsoCode(),
                c.getContinent().getCode(),
                c.getContinent().getName(),
                c.getPopulation(),
                c.getLatitude(),
                c.getLongitude(),
                c.getFlagUrl());
    }

    private CountryDetailResponse toCountryDetailResponse(Country c) {
        return new CountryDetailResponse(
                c.getId(),
                c.getName(),
                c.getNativeName(),
                c.getCapital(),
                c.getContinent().getCode(),
                c.getContinent().getName(),
                c.getIsoCode(),
                c.getIsoNumeric(),
                c.getPopulation(),
                c.getAreaKm2(),
                c.getCurrencyCode(),
                c.getCurrencyName(),
                c.getPhoneCode(),
                parseJsonArray(c.getLanguages()),
                c.getFlagUrl(),
                c.getLatitude(),
                c.getLongitude(),
                c.getTimezone(),
                parseJsonArray(c.getBorderCountries()),
                c.getCityLightsDensity());
    }

    private List<String> parseJsonArray(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        var trimmed = json.trim();
        if (trimmed.startsWith("[")) {
            trimmed = trimmed.substring(1, trimmed.length() - 1);
        }
        return Arrays.stream(trimmed.split(","))
                .map(s -> s.trim().replaceAll("^\"|\"$", ""))
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
