import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AirQualityItem, parseAirQualityResponse } from '../models/air-quality.model';
import { LayerStateService } from './layer-state.service';

const REFRESH_INTERVAL_MS = 10 * 60_000; // 10 minutes
const ENDPOINT = '/api/v1/feeds/air-quality';

@Injectable({ providedIn: 'root' })
export class AirQualityFeedService {
  private readonly layerState = inject(LayerStateService);

  private readonly _items = signal<AirQualityItem[]>([]);
  private timerId: ReturnType<typeof setInterval> | null = null;
  private currentFetchAbort: AbortController | null = null;

  readonly items = this._items.asReadonly();
  readonly count = computed(() => this._items().length);

  private readonly enabled = computed(() => this.layerState.state()['airQuality']?.enabled ?? false);

  constructor() {
    effect(() => {
      const enabled = this.enabled();
      if (enabled) {
        void this.refresh();
        this.startTimer();
      } else {
        this.stopTimer();
        this.currentFetchAbort?.abort();
      }
    });
  }

  async refresh(): Promise<void> {
    this.currentFetchAbort?.abort();
    const controller = new AbortController();
    this.currentFetchAbort = controller;

    this.layerState.setLoading('airQuality', true);
    try {
      const res = await fetch(ENDPOINT, { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) throw new Error(`Air quality fetch failed: ${res.status}`);
      const json = await res.json();
      if (json && json.error) throw new Error(json.error);
      const items = parseAirQualityResponse(json);
      this._items.set(items);
      this.layerState.setCount('airQuality', items.length);
      this.layerState.setError('airQuality', null);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      this.layerState.setError('airQuality', err instanceof Error ? err.message : 'Air quality fetch error');
    }
  }

  private startTimer(): void {
    if (this.timerId !== null) return;
    this.timerId = setInterval(() => void this.refresh(), REFRESH_INTERVAL_MS);
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
