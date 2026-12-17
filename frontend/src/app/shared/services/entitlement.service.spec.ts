import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EntitlementService } from './entitlement.service';

describe('EntitlementService', () => {
  let service: EntitlementService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), EntitlementService]
    });
    service = TestBed.inject(EntitlementService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('starts with safe FREE defaults and Pro features disabled', () => {
    expect(service.plan()).toBe('FREE');
    expect(service.isPaid()).toBeFalse();
    expect(service.hasFeature('globe.core')).toBeTrue();
    expect(service.hasFeature('export')).toBeFalse();
    expect(service.hasFeature('alerts')).toBeFalse();
  });

  it('loads entitlements from GET /api/v1/me/entitlements', async () => {
    const loadPromise = service.load();

    const req = httpMock.expectOne('/api/v1/me/entitlements');
    expect(req.request.method).toBe('GET');
    req.flush({
      success: true,
      message: null,
      data: {
        plan: 'PRO',
        anonymous: false,
        features: { 'globe.core': true, export: true, alerts: true },
        limits: { aircraftRefreshSeconds: 15, historyHours: 2160, watchlistSymbols: 200 }
      }
    });

    await loadPromise;
    expect(service.plan()).toBe('PRO');
    expect(service.isPaid()).toBeTrue();
    expect(service.anonymous()).toBeFalse();
    expect(service.hasFeature('export')).toBeTrue();
    expect(service.hasFeature('alerts')).toBeTrue();
    expect(service.limits().aircraftRefreshSeconds).toBe(15);
    expect(service.error()).toBeFalse();
  });

  it('falls back safely to FREE with Pro features disabled on 404/error', async () => {
    const loadPromise = service.load();

    const req = httpMock.expectOne('/api/v1/me/entitlements');
    req.flush({ success: false, message: 'Not Found' }, { status: 404, statusText: 'Not Found' });

    await loadPromise;
    expect(service.plan()).toBe('FREE');
    expect(service.isPaid()).toBeFalse();
    expect(service.hasFeature('export')).toBeFalse();
    expect(service.hasFeature('briefing.ai')).toBeFalse();
    expect(service.error()).toBeTrue();
    expect(service.loaded()).toBeTrue();
  });
});
