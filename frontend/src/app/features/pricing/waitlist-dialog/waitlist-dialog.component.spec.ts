import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { WaitlistDialogComponent } from './waitlist-dialog.component';

describe('WaitlistDialogComponent', () => {
  let fixture: ComponentFixture<WaitlistDialogComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WaitlistDialogComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(WaitlistDialogComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('plan', 'PRO');
    fixture.detectChanges();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('rejects empty/invalid submission without making an HTTP request', () => {
    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    httpMock.expectNone('/api/v1/waitlist');

    const errors = fixture.nativeElement.querySelectorAll('.field-error');
    expect(errors.length).toBe(2);
  });

  it('submits lowercased email + consent and renders success state on 202', async () => {
    const emailInput = fixture.nativeElement.querySelector('#waitlist-email') as HTMLInputElement;
    const consentInput = fixture.nativeElement.querySelector('#waitlist-consent') as HTMLInputElement;
    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    emailInput.value = 'Analyst@HorusEye.IO';
    emailInput.dispatchEvent(new Event('input'));
    consentInput.checked = true;
    consentInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    formEl.dispatchEvent(new Event('submit'));

    const req = httpMock.expectOne('/api/v1/waitlist');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.email).toBe('analyst@horuseye.io');
    expect(req.request.body.plan).toBe('PRO');
    expect(req.request.body.consent).toBeTrue();

    req.flush(
      { success: true, message: 'WAITLIST_ACCEPTED', data: { accepted: true } },
      { status: 202, statusText: 'Accepted' }
    );

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.success-state')).toBeTruthy();
  });

  it('shows validation alert on HTTP 400 and rate-limit alert on HTTP 429', async () => {
    const emailInput = fixture.nativeElement.querySelector('#waitlist-email') as HTMLInputElement;
    const consentInput = fixture.nativeElement.querySelector('#waitlist-consent') as HTMLInputElement;
    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    emailInput.value = 'test@example.com';
    emailInput.dispatchEvent(new Event('input'));
    consentInput.checked = true;
    consentInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    formEl.dispatchEvent(new Event('submit'));
    const req400 = httpMock.expectOne('/api/v1/waitlist');
    req400.flush({ success: false, message: 'Invalid email' }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    fixture.detectChanges();

    const alert400 = fixture.nativeElement.querySelector('.form-alert') as HTMLElement;
    expect(alert400).toBeTruthy();

    formEl.dispatchEvent(new Event('submit'));
    const req429 = httpMock.expectOne('/api/v1/waitlist');
    req429.flush(
      { success: false, message: 'Rate limited' },
      { status: 429, statusText: 'Too Many Requests', headers: { 'Retry-After': '45' } }
    );
    await fixture.whenStable();
    fixture.detectChanges();

    const alert429 = fixture.nativeElement.querySelector('.form-alert') as HTMLElement;
    expect(alert429.textContent).toContain('45');
  });
});
