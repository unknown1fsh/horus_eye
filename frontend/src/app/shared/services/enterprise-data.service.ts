import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class EnterpriseDataService {
  private readonly financeUrl = '/api/v1/enterprise/finance';
  private readonly commodityUrl = '/api/v1/enterprise/commodity';
  private readonly techUrl = '/api/v1/enterprise/tech';

  readonly financeData = signal<any>(null);
  readonly commodityData = signal<any>(null);
  readonly techData = signal<any>(null);

  readonly loading = signal<Record<string, boolean>>({ finance: false, commodity: false, tech: false });
  readonly error = signal<Record<string, string | null>>({ finance: null, commodity: null, tech: null });

  async fetchFinance(): Promise<void> {
    this.setLoading('finance', true);
    try {
      const res = await fetch(this.financeUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Finance fetch failed: ${res.status}`);
      const data = await res.json();
      this.financeData.set(data);
      this.setError('finance', null);
    } catch (err) {
      this.setError('finance', err instanceof Error ? err.message : 'Finance fetch error');
    } finally {
      this.setLoading('finance', false);
    }
  }

  async fetchCommodity(): Promise<void> {
    this.setLoading('commodity', true);
    try {
      const res = await fetch(this.commodityUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Commodity fetch failed: ${res.status}`);
      const data = await res.json();
      this.commodityData.set(data);
      this.setError('commodity', null);
    } catch (err) {
      this.setError('commodity', err instanceof Error ? err.message : 'Commodity fetch error');
    } finally {
      this.setLoading('commodity', false);
    }
  }

  async fetchTech(): Promise<void> {
    this.setLoading('tech', true);
    try {
      const res = await fetch(this.techUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Tech fetch failed: ${res.status}`);
      const data = await res.json();
      this.techData.set(data);
      this.setError('tech', null);
    } catch (err) {
      this.setError('tech', err instanceof Error ? err.message : 'Tech fetch error');
    } finally {
      this.setLoading('tech', false);
    }
  }

  private setLoading(key: string, val: boolean) {
    this.loading.update(prev => ({ ...prev, [key]: val }));
  }

  private setError(key: string, val: string | null) {
    this.error.update(prev => ({ ...prev, [key]: val }));
  }
}
