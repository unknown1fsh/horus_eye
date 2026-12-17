import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Subscription, lastValueFrom } from 'rxjs';
import { ApiResponse, ErrorResponse } from '../models/api-response.model';
import { Country, CountryDetail } from '../models/country.model';
import { LocaleService } from './locale.service';

@Injectable({ providedIn: 'root' })
export class CountryService {
  private readonly apiUrl = '/api/v1/countries';
  private readonly http = inject(HttpClient);
  private readonly locale = inject(LocaleService);

  private readonly _countries = signal<Country[]>([]);
  private readonly _selectedCountry = signal<CountryDetail | null>(null);
  private readonly _loading = signal(false);
  private readonly _detailLoading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _detailError = signal<string | null>(null);

  readonly countries = this._countries.asReadonly();
  readonly selectedCountry = this._selectedCountry.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly detailLoading = this._detailLoading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly detailError = this._detailError.asReadonly();

  private detailSub: Subscription | null = null;
  private detailSeq = 0;

  async loadAll(search?: string, continent?: string): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      let params = new HttpParams();
      if (search) params = params.set('search', search);
      if (continent) params = params.set('continent', continent);
      const response = await lastValueFrom(
        this.http.get<ApiResponse<Country[]>>(this.apiUrl, { params })
      );
      this._countries.set(response.data ?? []);
    } catch (e: unknown) {
      this._error.set(this.extractError(e));
      this._countries.set([]);
    } finally {
      this._loading.set(false);
    }
  }

  loadById(id: number): Promise<CountryDetail | null> {
    return this.loadDetail(`${this.apiUrl}/${id}`);
  }

  loadByCode(isoCode: string): Promise<CountryDetail | null> {
    return this.loadDetail(`${this.apiUrl}/code/${encodeURIComponent(isoCode)}`);
  }

  clearSelection(): void {
    this.detailSeq++;
    this.detailSub?.unsubscribe();
    this.detailSub = null;
    this._selectedCountry.set(null);
    this._detailError.set(null);
    this._detailLoading.set(false);
  }

  /**
   * Race-safe detail loader (B08): cancels any prior in-flight request,
   * ignores stale responses, and clears previous country data on error.
   */
  private loadDetail(url: string): Promise<CountryDetail | null> {
    this.detailSub?.unsubscribe();
    this.detailSub = null;

    const seq = ++this.detailSeq;
    this._detailLoading.set(true);
    this._detailError.set(null);
    this._error.set(null);

    return new Promise<CountryDetail | null>(resolve => {
      let settled = false;
      const finish = (value: CountryDetail | null) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };

      const sub = this.http.get<ApiResponse<CountryDetail>>(url).subscribe({
        next: response => {
          if (seq !== this.detailSeq) {
            finish(null);
            return;
          }
          const detail = response.data ?? null;
          this._selectedCountry.set(detail);
          this._detailError.set(null);
          this._detailLoading.set(false);
          this.detailSub = null;
          finish(detail);
        },
        error: (e: unknown) => {
          if (seq !== this.detailSeq) {
            finish(null);
            return;
          }
          // Clear stale previous country so failed click never shows wrong country (B08)
          this._selectedCountry.set(null);
          const msg = this.extractError(e);
          this._detailError.set(msg);
          this._error.set(msg);
          this._detailLoading.set(false);
          this.detailSub = null;
          finish(null);
        }
      });

      sub.add(() => finish(null));
      this.detailSub = sub;
    });
  }

  private extractError(e: unknown): string {
    if (e instanceof HttpErrorResponse && e.error) {
      const body = e.error as ErrorResponse;
      if (body.message) return body.message;
    }
    if (e instanceof HttpErrorResponse) {
      if (e.status === 0) return this.locale.t('dashboard.error.network');
      if (e.status === 502) return this.locale.t('dashboard.error.upstream');
      if (e.status >= 500) return this.locale.t('dashboard.error.server');
    }
    return this.locale.t('state.errorDefault');
  }
}
