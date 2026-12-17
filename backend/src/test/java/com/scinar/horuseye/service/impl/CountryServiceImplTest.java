package com.scinar.horuseye.service.impl;

import com.scinar.horuseye.dto.request.CountryFilterRequest;
import com.scinar.horuseye.entity.Continent;
import com.scinar.horuseye.entity.Country;
import com.scinar.horuseye.exception.CountryNotFoundException;
import com.scinar.horuseye.exception.InvalidIsoCodeException;
import com.scinar.horuseye.repository.CountryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CountryServiceImplTest {

    @Mock
    private CountryRepository countryRepository;

    @InjectMocks
    private CountryServiceImpl countryService;

    @Test
    void getAll_returnsCountriesWithContinentData() {
        when(countryRepository.findAllActive()).thenReturn(List.of(sampleCountry()));

        var response = countryService.getAll(new CountryFilterRequest(null, null));

        assertThat(response.data()).hasSize(1);
        assertThat(response.data().get(0).continentCode()).isEqualTo("AS");
        assertThat(response.data().get(0).name()).isEqualTo("Turkey");
    }

    @Test
    void getAll_doesNotCallAnyExternalApiWhenDatabaseEmpty() {
        when(countryRepository.findAllActive()).thenReturn(List.of());

        var response = countryService.getAll(new CountryFilterRequest(null, null));

        assertThat(response.data()).isEmpty();
        verify(countryRepository).findAllActive();
        verifyNoMoreInteractions(countryRepository);
    }

    @Test
    void getAll_usesSearchRepository() {
        when(countryRepository.searchByName("TR")).thenReturn(List.of(sampleCountry()));

        var response = countryService.getAll(new CountryFilterRequest("TR", null));

        verify(countryRepository).searchByName("TR");
        verify(countryRepository, never()).findAllActive();
        assertThat(response.data()).hasSize(1);
    }

    @Test
    void getGlobeData_readsOnlyFromDatabase() {
        when(countryRepository.findAllActive()).thenReturn(List.of(sampleCountry()));

        var response = countryService.getGlobeData();

        assertThat(response.data()).hasSize(1);
        assertThat(response.data().get(0).isoCode()).isEqualTo("TR");
        verify(countryRepository).findAllActive();
        verifyNoMoreInteractions(countryRepository);
    }

    @Test
    void getByIsoCode_returnsCountryFromDatabaseCaseInsensitively() {
        when(countryRepository.findActiveByIsoCode("TR")).thenReturn(Optional.of(sampleCountry()));

        var response = countryService.getByIsoCode("tr");

        assertThat(response.data().isoCode()).isEqualTo("TR");
        verify(countryRepository).findActiveByIsoCode("TR");
    }

    @Test
    void getByIsoCode_rejectsInvalidFormatWithBadRequestException() {
        for (String invalid : List.of("T", "TUR", "TUR1", "12", "Turkey", "T ", "a-b")) {
            assertThatThrownBy(() -> countryService.getByIsoCode(invalid))
                    .isInstanceOf(InvalidIsoCodeException.class);
        }
        verify(countryRepository, never()).findActiveByIsoCode(anyString());
        verifyNoMoreInteractions(countryRepository);
    }

    @Test
    void getByIsoCode_throwsNotFoundWhenMissingInDatabase() {
        when(countryRepository.findActiveByIsoCode("ZZ")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> countryService.getByIsoCode("ZZ"))
                .isInstanceOf(CountryNotFoundException.class);
        verify(countryRepository).findActiveByIsoCode("ZZ");
        verifyNoMoreInteractions(countryRepository);
    }

    private Country sampleCountry() {
        var continent = new Continent();
        continent.setId(3L);
        continent.setName("Asia");
        continent.setCode("AS");

        var country = new Country();
        country.setId(1L);
        country.setName("Turkey");
        country.setIsoCode("TR");
        country.setContinent(continent);
        country.setLatitude(39.0);
        country.setLongitude(35.0);
        country.setPopulation(85_000_000L);
        country.setCityLightsDensity(0.8);
        return country;
    }
}
