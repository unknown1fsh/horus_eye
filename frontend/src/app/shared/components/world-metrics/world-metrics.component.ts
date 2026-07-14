import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { LayerStateService } from '../../services/layer-state.service';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { layerName } from '../../models/layer.model';

const WORLD = 'world' as const;

@Component({
  selector: 'app-world-metrics',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <aside class="metrics">
      <div class="clock-card">
        <div class="clock-row">
          <span class="clock-label">UTC</span>
          <span class="clock-time">{{ utc() }}</span>
        </div>
        <div class="clock-row local">
          <span class="clock-label">{{ tzLabel() }}</span>
          <span class="clock-time">{{ local() }}</span>
        </div>
        <div class="clock-date">{{ utcDate() }}</div>
      </div>

      <div class="status-card">
        <span class="online-dot"></span>
        <div class="status-text">
          <span class="status-main">{{ 'metrics.online' | t }}</span>
          <span class="status-sub">{{ activeCount() }} / {{ totalCount() }} {{ 'metrics.layers' | t }}</span>
        </div>
        <span class="tracked">{{ trackedTotal() }}</span>
      </div>

      <div class="tiles">
        @for (tile of tiles(); track tile.id) {
          <div class="tile" [style.--accent]="tile.color">
            <div class="tile-top">
              <span class="tile-icon">{{ tile.icon }}</span>
              @if (tile.loading) { <span class="tile-spin"></span> }
            </div>
            <span class="tile-value">{{ tile.count == null ? '—' : tile.count }}</span>
            <span class="tile-name">{{ tile.name }}</span>
          </div>
        } @empty {
          <div class="tiles-empty">{{ 'metrics.empty' | t }}</div>
        }
      </div>
    </aside>
  `,
  styles: [`
    .metrics {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .clock-card, .status-card {
      background: var(--panel-bg);
      border: 1px solid var(--panel-border);
      border-radius: 14px;
      box-shadow: var(--panel-shadow);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
    }

    .clock-card { padding: 13px 16px; }
    .clock-row {
      display: flex; align-items: baseline; justify-content: space-between;
    }
    .clock-row.local { margin-top: 3px; }
    .clock-label {
      font-size: 10px; font-weight: 700; letter-spacing: 1.4px;
      color: var(--fg-muted); text-transform: uppercase;
    }
    .clock-time {
      font-size: 21px; font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--fg-strong);
      letter-spacing: 0.5px;
      font-feature-settings: 'tnum';
    }
    .clock-row.local .clock-time { font-size: 14px; color: var(--accent-cyan); }
    .clock-date {
      margin-top: 7px; padding-top: 7px;
      border-top: 1px solid var(--panel-border);
      font-size: 10.5px; color: var(--fg-muted);
      letter-spacing: 0.4px; text-transform: uppercase;
    }

    .status-card {
      display: flex; align-items: center; gap: 10px;
      padding: 11px 14px;
    }
    .online-dot {
      width: 9px; height: 9px; border-radius: 50%;
      background: #22c55e; box-shadow: 0 0 10px #22c55e;
      animation: blink 2.4s ease-in-out infinite;
    }
    @keyframes blink { 50% { opacity: 0.4; } }
    .status-text { display: flex; flex-direction: column; }
    .status-main {
      font-size: 11px; font-weight: 700; letter-spacing: 1px;
      text-transform: uppercase; color: #22c55e;
    }
    .status-sub { font-size: 10.5px; color: var(--fg-muted); }
    .tracked {
      margin-left: auto;
      font-size: 16px; font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--fg-strong);
    }

    .tiles {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
      overflow-y: auto;
      padding-right: 2px;
    }
    .tile {
      display: flex; flex-direction: column; gap: 2px;
      padding: 11px 12px;
      background: var(--panel-bg);
      border: 1px solid var(--panel-border);
      border-top: 2px solid var(--accent);
      border-radius: 12px;
      box-shadow: var(--panel-shadow);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
    }
    .tile-top { display: flex; align-items: center; justify-content: space-between; height: 16px; }
    .tile-icon { font-size: 13px; color: var(--accent); }
    .tile-spin {
      width: 9px; height: 9px; border-radius: 50%;
      border: 1.5px solid var(--panel-border);
      border-top-color: var(--accent);
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .tile-value {
      font-size: 22px; font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--fg-strong); line-height: 1.1;
    }
    .tile-name {
      font-size: 10px; color: var(--fg-muted);
      text-transform: uppercase; letter-spacing: 0.5px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .tiles-empty {
      grid-column: 1 / -1;
      padding: 18px 12px; text-align: center;
      font-size: 11px; color: var(--fg-muted);
      background: var(--panel-bg);
      border: 1px dashed var(--panel-border);
      border-radius: 12px;
    }
    .tiles { max-height: 46vh; }
  `]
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
  protected readonly local = computed(() =>
    new Date(this.nowMs()).toLocaleTimeString(undefined, { hour12: false })
  );
  protected readonly utcDate = computed(() =>
    new Date(this.nowMs()).toUTCString().slice(0, 16)
  );

  private readonly worldLayers = computed(() => this.layerState.definitionsFor(WORLD));

  protected readonly activeCount = computed(() => {
    const state = this.layerState.state();
    return this.worldLayers().filter(d => state[d.id].enabled).length;
  });
  protected readonly totalCount = computed(() => this.worldLayers().length);

  protected readonly trackedTotal = computed(() => {
    const state = this.layerState.state();
    return this.worldLayers().reduce((sum, d) => {
      const s = state[d.id];
      return sum + (s.enabled && s.count ? s.count : 0);
    }, 0).toLocaleString();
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
