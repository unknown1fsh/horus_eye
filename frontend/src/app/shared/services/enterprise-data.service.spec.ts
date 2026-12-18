import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EnterpriseDataService } from './enterprise-data.service';
import { FinanceDashboardData } from '../models/enterprise-dashboard.model';

describe('EnterpriseDataService', () => {
  let service: EnterpriseDataService;
  let httpMock: HttpTestingController;

  const sampleFinance: FinanceDashboardData = {
    forex: [{ symbol: 'USD/TRY', price: 34.12, change24h: 0 }],
    crypto: [{ symbol: 'BTC', price: 92000, change24h: 2.5 }],
    _meta: {
      forex: { source: 'open.er-api.com', asOf: '2026-12-17T00:00:00Z', quality: 'DAILY' },
      crypto: { source: 'CoinGecko', asOf: '2026-12-17T09:00:00Z', quality: 'LIVE' }
    }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), EnterpriseDataService]
    });
    service = TestBed.inject(EnterpriseDataService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('stores typed finance data and records lastUpdated on success', async () => {
    const fetchPromise = service.fetchFinance();

    const req = httpMock.expectOne('/api/v1/enterprise/finance');
    expect(req.request.method).toBe('GET');
    req.flush(sampleFinance);

    const ok = await fetchPromise;
    expect(ok).toBeTrue();
    expect(service.financeData()).toEqual(sampleFinance);
    expect(service.error().finance).toBeNull();
    expect(service.lastUpdated().finance).not.toBeNull();
    expect(service.loading().finance).toBeFalse();
  });

  it('preserves existing data and lastUpdated when a subsequent poll fails (FE-03 / B07)', async () => {
    const first = service.fetchFinance();
    httpMock.expectOne('/api/v1/enterprise/finance').flush(sampleFinance);
    await first;

    const savedTimestamp = service.lastUpdated().finance;
    expect(service.financeData()?.crypto?.[0].price).toBe(92000);

    const second = service.fetchFinance();
    httpMock
      .expectOne('/api/v1/enterprise/finance')
      .flush({ message: 'Upstream unavailable' }, { status: 503, statusText: 'Service Unavailable' });

    const ok = await second;
    expect(ok).toBeFalse();
    // Existing data must NOT be wiped on poll failure
    expect(service.financeData()).toEqual(sampleFinance);
    expect(service.lastUpdated().finance).toBe(savedTimestamp);
    expect(service.error().finance).toBe('dashboard.error.upstream');
    expect(service.loading().finance).toBeFalse();
  });

  it('clears error state once a subsequent retry succeeds', async () => {
    const failed = service.fetchTech();
    httpMock
      .expectOne('/api/v1/enterprise/tech')
      .flush('Server Error', { status: 500, statusText: 'Internal Server Error' });
    await failed;
    expect(service.error().tech).toBe('dashboard.error.server');

    const recovered = service.fetchTech();
    httpMock.expectOne('/api/v1/enterprise/tech').flush({ outages: [], vulnerabilities: [], aiModels: [] });
    await recovered;
    expect(service.error().tech).toBeNull();
    expect(service.techData()).toEqual({ outages: [], vulnerabilities: [], aiModels: [] });
  });

  it('cancels in-flight requests when cancel() is invoked on page leave', () => {
    void service.fetchCommodity();
    const req = httpMock.expectOne('/api/v1/enterprise/commodity');
    expect(req.cancelled).toBeFalse();

    service.cancel('commodity');
    expect(req.cancelled).toBeTrue();
    expect(service.loading().commodity).toBeFalse();
  });
});
