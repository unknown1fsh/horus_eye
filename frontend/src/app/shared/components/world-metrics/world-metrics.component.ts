import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { LayerStateService } from '../../services/layer-state.service';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { layerName } from '../../models/layer.model';

const WORLD = 'world' as const;

@Component({
  selector: 'app-world-metrics',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './world-metrics.component.html',
  styleUrl: './world-metrics.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorldMetricsComponent implements OnInit, OnDestroy {
  private readonly layerState = inject(LayerStateService);
  private readonly locale = inject(LocaleService);

  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly nowMs = signal(Date.now());

  protected readonly tzLabel = signal(
    new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
      .formatToParts(new Date())
      .find(p => p.type === 'timeZoneName')?.value ?? 'LOCAL'
  );

  ngOnInit(): void {
    this.timer = setInterval(() => this.nowMs.set(Date.now()), 1000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  protected readonly utc = computed(() =>
    new Date(this.nowMs()).toISOString().slice(11, 19)
  );

  protected readonly local = computed(() => {
    const bcp47 = this.locale.locale() === 'tr' ? 'tr-TR' : 'en-US';
    return new Date(this.nowMs()).toLocaleTimeString(bcp47, { hour12: false });
  });

  protected readonly utcDate = computed(() => {
    const bcp47 = this.locale.locale() === 'tr' ? 'tr-TR' : 'en-US';
    return new Intl.DateTimeFormat(bcp47, {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC'
    }).format(new Date(this.nowMs()));
  });

  private readonly worldLayers = computed(() => this.layerState.definitionsFor(WORLD));

  protected readonly activeCount = computed(() => {
    const state = this.layerState.state();
    return this.worldLayers().filter(d => state[d.id].enabled).length;
  });

  protected readonly totalCount = computed(() => this.worldLayers().length);

  protected readonly trackedTotal = computed(() => {
    const state = this.layerState.state();
    const bcp47 = this.locale.locale() === 'tr' ? 'tr-TR' : 'en-US';
    return this.worldLayers()
      .reduce((sum, d) => {
        const s = state[d.id];
        return sum + (s.enabled && s.count ? s.count : 0);
      }, 0)
      .toLocaleString(bcp47);
  });

  protected readonly tiles = computed(() => {
    const state = this.layerState.state();
    const loc = this.locale.locale();
    return this.worldLayers()
      .filter(d => state[d.id].enabled)
      .map(d => ({
        id: d.id,
        icon: d.icon,
        color: d.accentColor,
        name: layerName(d, loc),
        count: state[d.id].count,
        loading: state[d.id].loading
      }));
  });
}
