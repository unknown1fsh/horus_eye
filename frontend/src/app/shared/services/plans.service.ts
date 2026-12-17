import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import {
  PlansCatalogData,
  WaitlistRequest,
  WaitlistResponseData,
  WaitlistSubmitOutcome
} from '../models/plans.model';

const PLANS_ENDPOINT = '/api/v1/plans';
const WAITLIST_ENDPOINT = '/api/v1/waitlist';

@Injectable({ providedIn: 'root' })
export class PlansService {
  private readonly http = inject(HttpClient);

  private readonly _catalog = signal<PlansCatalogData | null>(null);
  private readonly _loading = signal<boolean>(false);
  private readonly _error = signal<boolean>(false);
  private readonly _errorStatus = signal<number | null>(null);

  readonly catalog = this._catalog.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly errorStatus = this._errorStatus.asReadonly();

  async loadPlans(force = false): Promise<PlansCatalogData | null> {
    if (!force && this._catalog()) {
      return this._catalog();
    }

    this._loading.set(true);
    this._error.set(false);
    this._errorStatus.set(null);

    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<PlansCatalogData>>(PLANS_ENDPOINT)
      );
      if (res?.success && res.data && Array.isArray(res.data.plans)) {
        this._catalog.set(res.data);
        return res.data;
      }
      this._catalog.set(null);
      this._error.set(true);
      return null;
    } catch (err) {
      this._catalog.set(null);
      this._error.set(true);
      if (err instanceof HttpErrorResponse) {
        this._errorStatus.set(err.status || null);
      }
      return null;
    } finally {
      this._loading.set(false);
    }
  }

  async joinWaitlist(payload: WaitlistRequest): Promise<WaitlistSubmitOutcome> {
    try {
      const response = await firstValueFrom(
        this.http.post<ApiResponse<WaitlistResponseData>>(WAITLIST_ENDPOINT, payload, {
          observe: 'response'
        })
      );
      if (response.status === 202 || response.body?.success) {
        return { kind: 'accepted' };
      }
      return { kind: 'unavailable', status: response.status };
    } catch (err) {
      if (err instanceof HttpErrorResponse) {
        if (err.status === 400) {
          const msg =
            typeof err.error === 'object' && err.error && 'message' in err.error
              ? String((err.error as { message?: unknown }).message ?? '')
              : undefined;
          return { kind: 'validation_error', message: msg };
        }
        if (err.status === 429) {
          const retryRaw = err.headers?.get('Retry-After');
          const parsed = retryRaw ? Number.parseInt(retryRaw, 10) : Number.NaN;
          return {
            kind: 'rate_limited',
            retryAfterSeconds: Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
          };
        }
        return { kind: 'unavailable', status: err.status || undefined };
      }
      return { kind: 'unavailable' };
    }
  }
}
