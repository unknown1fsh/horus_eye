import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Subscription, firstValueFrom, interval, fromEvent } from 'rxjs';
import {
  CommodityDashboardData,
  EnterpriseSection,
  FinanceDashboardData,
  TechDashboardData
} from '../models/enterprise-dashboard.model';
import { ApiResponse } from '../models/api-response.model';

type EnterpriseDataMap = {
  finance: FinanceDashboardData;
  commodity: CommodityDashboardData;
  tech: TechDashboardData;
};

const ENDPOINTS: Readonly<Record<EnterpriseSection, string>> = {
  finance: '/api/v1/enterprise/finance',
  commodity: '/api/v1/enterprise/commodity',
  tech: '/api/v1/enterprise/tech'
};

@Injectable({ providedIn: 'root' })
export class EnterpriseDataService {
  private readonly http = inject(HttpClient);

  readonly financeData = signal<FinanceDashboardData | null>(null);
  readonly commodityData = signal<CommodityDashboardData | null>(null);
  readonly techData = signal<TechDashboardData | null>(null);

  readonly loading = signal<Record<EnterpriseSection, boolean>>({
    finance: false,
    commodity: false,
    tech: false
  });

  readonly error = signal<Record<EnterpriseSection, string | null>>({
    finance: null,
    commodity: null,
    tech: null
  });

  readonly lastUpdated = signal<Record<EnterpriseSection, number | null>>({
    finance: null,
    commodity: null,
    tech: null
  });

  private readonly activeSubscriptions = new Map<EnterpriseSection, Subscription>();
  private readonly requestSeq: Record<EnterpriseSection, number> = {
    finance: 0,
    commodity: 0,
    tech: 0
  };

  fetchFinance(): Promise<boolean> {
    return this.fetchSection('finance');
  }

  fetchCommodity(): Promise<boolean> {
    return this.fetchSection('commodity');
  }

  fetchTech(): Promise<boolean> {
    return this.fetchSection('tech');
  }

  cancel(section: EnterpriseSection): void {
    this.requestSeq[section]++;
    const sub = this.activeSubscriptions.get(section);
    if (sub) {
      sub.unsubscribe();
      this.activeSubscriptions.delete(section);
    }
    this.setLoading(section, false);
  }

  /**
   * Starts polling a section with visibility-aware pausing and full cleanup.
   * Unsubscribing cancels both the timer and any active HTTP request.
   */
  startPolling(
    section: EnterpriseSection,
    intervalMs: number,
    onSuccess?: () => void
  ): Subscription {
    const composite = new Subscription();

    const trigger = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void this.fetchSection(section).then(ok => {
        if (ok && onSuccess) onSuccess();
      });
    };

    trigger();
    composite.add(interval(intervalMs).subscribe(() => trigger()));

    if (typeof document !== 'undefined') {
      composite.add(
        fromEvent(document, 'visibilitychange').subscribe(() => {
          if (!document.hidden) trigger();
        })
      );
    }

    composite.add(() => this.cancel(section));
    return composite;
  }

  private fetchSection<K extends EnterpriseSection>(section: K): Promise<boolean> {
    const prev = this.activeSubscriptions.get(section);
    if (prev) {
      prev.unsubscribe();
      this.activeSubscriptions.delete(section);
    }

    const seq = ++this.requestSeq[section];
    this.setLoading(section, true);

    return new Promise<boolean>(resolve => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      const sub = this.http
        .get<EnterpriseDataMap[K] | ApiResponse<EnterpriseDataMap[K]>>(ENDPOINTS[section], {
          headers: { 'Cache-Control': 'no-cache' }
        })
        .subscribe({
          next: raw => {
            if (seq !== this.requestSeq[section]) {
              finish(false);
              return;
            }
            const payload = this.unwrapResponse(raw);
            this.storeData(section, payload);
            this.setError(section, null);
            this.setLastUpdated(section, Date.now());
            this.setLoading(section, false);
            this.activeSubscriptions.delete(section);
            finish(true);
          },
          error: (err: unknown) => {
            if (seq !== this.requestSeq[section]) {
              finish(false);
              return;
            }
            // Preserve previously loaded data (FE-03 / B07) and only record the error.
            this.setError(section, this.describeError(err));
            this.setLoading(section, false);
            this.activeSubscriptions.delete(section);
            finish(false);
          }
        });

      sub.add(() => finish(false));
      this.activeSubscriptions.set(section, sub);
    });
  }

  private unwrapResponse<T>(raw: T | ApiResponse<T>): T {
    if (
      raw &&
      typeof raw === 'object' &&
      'success' in raw &&
      'data' in raw &&
      (raw as ApiResponse<T>).data !== undefined
    ) {
      return (raw as ApiResponse<T>).data;
    }
    return raw as T;
  }

  private storeData<K extends EnterpriseSection>(section: K, data: EnterpriseDataMap[K]): void {
    switch (section) {
      case 'finance':
        this.financeData.set(data as FinanceDashboardData);
        break;
      case 'commodity':
        this.commodityData.set(data as CommodityDashboardData);
        break;
      case 'tech':
        this.techData.set(data as TechDashboardData);
        break;
    }
  }

  private describeError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return 'dashboard.error.network';
      if (err.status === 502 || err.status === 503 || err.status === 504) {
        return 'dashboard.error.upstream';
      }
      if (err.status >= 500) return 'dashboard.error.server';
      return 'dashboard.error.generic';
    }
    return 'dashboard.error.generic';
  }

  private setLoading(section: EnterpriseSection, value: boolean): void {
    this.loading.update(prev => (prev[section] === value ? prev : { ...prev, [section]: value }));
  }

  private setError(section: EnterpriseSection, value: string | null): void {
    this.error.update(prev => (prev[section] === value ? prev : { ...prev, [section]: value }));
  }

  private setLastUpdated(section: EnterpriseSection, value: number): void {
    this.lastUpdated.update(prev => ({ ...prev, [section]: value }));
  }

  /** @internal exposed for tests that await a single request */
  fetchOnce<K extends EnterpriseSection>(section: K): Promise<EnterpriseDataMap[K]> {
    return firstValueFrom(this.http.get<EnterpriseDataMap[K]>(ENDPOINTS[section]));
  }
}
