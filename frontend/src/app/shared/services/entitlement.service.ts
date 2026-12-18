import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import { EntitlementLimits, EntitlementsData, PlanId } from '../models/plans.model';

const ENTITLEMENTS_ENDPOINT = '/api/v1/me/entitlements';

export const SAFE_DEFAULT_ENTITLEMENTS: EntitlementsData = {
  plan: 'FREE',
  anonymous: true,
  features: {
    'globe.core': true,
    'layer.aircraft': true,
    'layer.cameras': true,
    'dashboards.basic': true,
    'country.intel': true,
    'watchlist.local': false,
    'watchlist.sync': false,
    'markets.realtime': false,
    alerts: false,
    history: false,
    export: false,
    'briefing.ai': false,
    layouts: false,
    api: false,
    'license.commercial': false,
    support: true
  },
  limits: {
    aircraftRefreshSeconds: 60,
    historyHours: 24,
    watchlistSymbols: 10
  }
};

@Injectable({ providedIn: 'root' })
export class EntitlementService {
  private readonly http = inject(HttpClient);
  private pendingLoad: Promise<EntitlementsData> | null = null;

  private readonly _data = signal<EntitlementsData>(SAFE_DEFAULT_ENTITLEMENTS);
  private readonly _loading = signal<boolean>(false);
  private readonly _loaded = signal<boolean>(false);
  private readonly _error = signal<boolean>(false);

  readonly data = this._data.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly loaded = this._loaded.asReadonly();
  readonly error = this._error.asReadonly();

  readonly plan = computed<PlanId>(() => this._data().plan);
  readonly anonymous = computed<boolean>(() => this._data().anonymous);
  readonly features = computed<Readonly<Record<string, boolean>>>(() => this._data().features);
  readonly limits = computed<EntitlementLimits>(() => this._data().limits);
  readonly isPaid = computed<boolean>(() => this._data().plan !== 'FREE');

  hasFeature(featureKey: string): boolean {
    return this._data().features[featureKey] === true;
  }

  load(force = false): Promise<EntitlementsData> {
    if (!force && this._loaded()) {
      return Promise.resolve(this._data());
    }
    if (this.pendingLoad && !force) {
      return this.pendingLoad;
    }

    this._loading.set(true);
    this._error.set(false);

    const request = firstValueFrom(
      this.http.get<ApiResponse<EntitlementsData>>(ENTITLEMENTS_ENDPOINT)
    )
      .then(res => {
        if (res?.success && res.data && res.data.plan) {
          const merged: EntitlementsData = {
            plan: res.data.plan,
            anonymous: res.data.anonymous ?? true,
            features: {
              ...SAFE_DEFAULT_ENTITLEMENTS.features,
              ...(res.data.features ?? {})
            },
            limits: {
              ...SAFE_DEFAULT_ENTITLEMENTS.limits,
              ...(res.data.limits ?? {})
            }
          };
          this._data.set(merged);
          this._loaded.set(true);
          return merged;
        }
        this.applySafeFallback();
        return SAFE_DEFAULT_ENTITLEMENTS;
      })
      .catch(() => {
        this.applySafeFallback();
        return SAFE_DEFAULT_ENTITLEMENTS;
      })
      .finally(() => {
        this._loading.set(false);
        this.pendingLoad = null;
      });

    this.pendingLoad = request;
    return request;
  }

  private applySafeFallback(): void {
    this._data.set(SAFE_DEFAULT_ENTITLEMENTS);
    this._error.set(true);
    this._loaded.set(true);
  }
}
