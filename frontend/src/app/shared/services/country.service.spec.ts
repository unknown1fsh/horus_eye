import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CountryService } from './country.service';
import { CountryDetail } from '../models/country.model';

describe('CountryService', () => {
  let service: CountryService;
  let httpMock: HttpTestingController;

  const mockTurkey: CountryDetail = {
    id: 1,
    name: 'Turkey',
    nativeName: 'Türkiye',
    capital: 'Ankara',
    continentCode: 'AS',
    continentName: 'Asia',
    isoCode: 'TR',
    isoNumeric: '792',
    population: 85000000,
    areaKm2: 783562,
    currencyCode: 'TRY',
    currencyName: 'Turkish Lira',
    phoneCode: '+90',
    languages: ['Turkish'],
    flagUrl: null,
    latitude: 39,
    longitude: 35,
    timezone: 'UTC+03:00',
    borderCountries: ['GR', 'BG'],
    cityLightsDensity: 0.7
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CountryService]
    });
    service = TestBed.inject(CountryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loadAll should store countries from API', async () => {
    const promise = service.loadAll('tur');

    const req = httpMock.expectOne(r =>
      r.url === '/api/v1/countries' && r.params.get('search') === 'tur'
    );
    req.flush({
      success: true,
      data: [{
        id: 1,
        name: 'Turkey',
        capital: 'Ankara',
        isoCode: 'TR',
        continentCode: 'AS',
        continentName: 'Asia',
        population: 85000000,
        latitude: 39,
        longitude: 35,
        flagUrl: null
      }]
    });

    await promise;
    expect(service.countries().length).toBe(1);
    expect(service.countries()[0].isoCode).toBe('TR');
  });

  it('clears previous selectedCountry on detail fetch error (B08)', async () => {
    const first = service.loadByCode('TR');
    httpMock.expectOne('/api/v1/countries/code/TR').flush({ success: true, data: mockTurkey });
    await first;
    expect(service.selectedCountry()?.isoCode).toBe('TR');

    const second = service.loadByCode('ZZ');
    httpMock
      .expectOne('/api/v1/countries/code/ZZ')
      .flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });
    await second;

    expect(service.selectedCountry()).toBeNull();
    expect(service.detailError()).toBe('Not found');
  });

  it('cancels earlier in-flight detail request on rapid consecutive clicks (B08)', async () => {
    const first = service.loadByCode('TR');
    const reqTr = httpMock.expectOne('/api/v1/countries/code/TR');

    const second = service.loadByCode('DE');
    expect(reqTr.cancelled).toBeTrue();

    const reqDe = httpMock.expectOne('/api/v1/countries/code/DE');
    reqDe.flush({
      success: true,
      data: { ...mockTurkey, id: 2, name: 'Germany', isoCode: 'DE' }
    });

    const result = await second;
    await first;
    expect(result?.isoCode).toBe('DE');
    expect(service.selectedCountry()?.isoCode).toBe('DE');
  });
});
