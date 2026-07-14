import { Component, computed, inject, output, signal, OnInit, OnDestroy } from '@angular/core';
import { EarthquakeFeedService } from '../../services/earthquake-feed.service';
import { WildfireFeedService } from '../../services/wildfire-feed.service';
import { StormFeedService } from '../../services/storm-feed.service';
import { GdeltFeedService } from '../../services/gdelt-feed.service';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { IntelEvent, IntelKind } from '../../models/intel-event.model';
import type { EarthquakeItem } from '../../models/earthquake.model';
import type { WildfireItem } from '../../models/wildfire.model';
import type { StormItem } from '../../models/storm.model';
import type { GdeltEvent } from '../../models/gdelt.model';

type IntelFilter = 'all' | IntelKind;

const KIND_META: Record<IntelKind, { icon: string; labelTr: string; labelEn: string; color: string }> = {
  earthquake: { icon: '◈', labelTr: 'Deprem', labelEn: 'Quake', color: '#ff5500' },
  wildfire:   { icon: '◆', labelTr: 'Yangın', labelEn: 'Fire',  color: '#ff8c00' },
  storm:      { icon: '✺', labelTr: 'Fırtına', labelEn: 'Storm', color: '#38bdf8' },
  gdelt:      { icon: '◎', labelTr: 'Olay',   labelEn: 'Event', color: '#a855f7' }
};

@Component({
  selector: 'app-intel-feed-panel',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <section class="intel" [class.collapsed]="collapsed()">
      <header class="intel-head">
        <button class="head-toggle" type="button" (click)="collapsed.set(!collapsed())"
                [attr.aria-label]="'intel.toggle' | t">
          <span class="pulse-dot"></span>
          <span class="head-title">{{ 'intel.title' | t }}</span>
          <span class="head-count">{{ events().length }}</span>
          <span class="chevron">{{ collapsed() ? '▸' : '▾' }}</span>
        </button>
      </header>

      @if (!collapsed()) {
        <div class="intel-filters">
          @for (f of filters; track f.id) {
            <button
              class="filter-chip"
              type="button"
              [class.active]="filter() === f.id"
              [style.--chip]="f.color"
              (click)="filter.set(f.id)">
              {{ f.icon }} {{ (locale.locale() === 'en' ? f.labelEn : f.labelTr) }}
            </button>
          }
        </div>

        <div class="intel-list">
          @for (e of events(); track e.kind + '-' + e.id + '-' + $index) {
            <button class="row" type="button" (click)="select.emit(e)" [style.--accent]="colorOf(e.kind)">
              <span class="row-icon" [class]="'sev-' + e.severity">{{ iconOf(e.kind) }}</span>
              <span class="row-body">
                <span class="row-title">{{ e.title }}</span>
                <span class="row-meta">{{ e.meta }}</span>
              </span>
              <span class="row-time">{{ ago(e.time) }}</span>
            </button>
          } @empty {
            <div class="intel-empty">{{ 'intel.empty' | t }}</div>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    .intel {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      background: var(--panel-bg);
      border: 1px solid var(--panel-border);
      border-radius: 14px;
      box-shadow: var(--panel-shadow);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      overflow: hidden;
    }
    .intel.collapsed { height: auto; }

    .intel-head { border-bottom: 1px solid var(--panel-border); }
    .head-toggle {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 12px 14px;
      background: none;
      border: 0;
      cursor: pointer;
      color: var(--fg-strong);
      font: inherit;
    }
    .pulse-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: var(--accent-danger);
      box-shadow: 0 0 0 0 rgba(244, 63, 94, 0.6);
      animation: pulse 1.8s infinite;
    }
    @keyframes pulse {
      0%   { box-shadow: 0 0 0 0 rgba(244, 63, 94, 0.55); }
      70%  { box-shadow: 0 0 0 7px rgba(244, 63, 94, 0); }
      100% { box-shadow: 0 0 0 0 rgba(244, 63, 94, 0); }
    }
    .head-title {
      font-size: 11px; font-weight: 700; letter-spacing: 1.4px;
      text-transform: uppercase;
    }
    .head-count {
      margin-left: auto;
      font-variant-numeric: tabular-nums;
      font-size: 12px; font-weight: 700;
      color: var(--accent-cyan);
      background: rgba(14, 165, 233, 0.12);
      padding: 1px 8px; border-radius: 999px;
    }
    .chevron { color: var(--fg-muted); font-size: 11px; }

    .intel-filters {
      display: flex; flex-wrap: wrap; gap: 5px;
      padding: 10px 12px;
      border-bottom: 1px solid var(--panel-border);
    }
    .filter-chip {
      font: inherit; font-size: 10.5px; font-weight: 600;
      letter-spacing: 0.3px;
      padding: 3px 9px; border-radius: 999px; cursor: pointer;
      color: var(--fg-muted);
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--panel-border);
      transition: all 0.16s ease;
    }
    .filter-chip:hover { color: var(--fg-base); }
    .filter-chip.active {
      color: #fff;
      border-color: color-mix(in srgb, var(--chip) 70%, transparent);
      background: color-mix(in srgb, var(--chip) 22%, transparent);
      box-shadow: 0 0 12px color-mix(in srgb, var(--chip) 30%, transparent);
    }

    .intel-list { overflow-y: auto; padding: 6px; flex: 1; }
    .row {
      width: 100%;
      display: flex; align-items: center; gap: 10px;
      padding: 9px 10px;
      background: none; border: 0; cursor: pointer;
      border-radius: 10px;
      text-align: left; color: var(--fg-base); font: inherit;
      border-left: 2px solid transparent;
      transition: background 0.14s ease, border-color 0.14s ease;
    }
    .row:hover {
      background: rgba(255, 255, 255, 0.045);
      border-left-color: var(--accent);
    }
    .row-icon {
      font-size: 15px; line-height: 1;
      width: 22px; text-align: center;
      color: var(--accent);
    }
    .row-icon.sev-critical { color: var(--accent-danger); text-shadow: 0 0 8px currentColor; }
    .row-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
    .row-title {
      font-size: 12.5px; font-weight: 600; color: var(--fg-strong);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .row-meta {
      font-size: 10.5px; color: var(--fg-muted);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .row-time {
      font-size: 10px; color: var(--fg-muted);
      font-variant-numeric: tabular-nums; white-space: nowrap;
    }
    .intel-empty {
      padding: 28px 14px; text-align: center;
      color: var(--fg-muted); font-size: 12px;
    }
  `]
})
export class IntelFeedPanelComponent implements OnInit, OnDestroy {
  private readonly earthquakes = inject(EarthquakeFeedService);
  private readonly wildfires = inject(WildfireFeedService);
  private readonly storms = inject(StormFeedService);
  private readonly gdelt = inject(GdeltFeedService);
  protected readonly locale = inject(LocaleService);

  protected readonly nowMs = signal(Date.now());
  private timerId: any = null;

  ngOnInit(): void {
    this.timerId = setInterval(() => this.nowMs.set(Date.now()), 1000);
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
  }

  /** Emits the chosen event so the host can fly-to + open the detail popup. */
  readonly select = output<IntelEvent>();

  protected readonly collapsed = signal(false);
  protected readonly filter = signal<IntelFilter>('all');

  protected readonly filters: readonly { id: IntelFilter; icon: string; labelTr: string; labelEn: string; color: string }[] = [
    { id: 'all',        icon: '✦', labelTr: 'Tümü', labelEn: 'All', color: '#0ea5e9' },
    { id: 'earthquake', ...KIND_META.earthquake },
    { id: 'wildfire',   ...KIND_META.wildfire },
    { id: 'storm',      ...KIND_META.storm },
    { id: 'gdelt',      ...KIND_META.gdelt }
  ];

  private readonly merged = computed<IntelEvent[]>(() => {
    const out: IntelEvent[] = [];
    const en = this.locale.locale() === 'en';

    for (const q of this.earthquakes.items()) {
      out.push(this.fromQuake(q, en));
    }
    for (const f of this.wildfires.items()) {
      out.push({
        kind: 'wildfire', id: f.id, title: f.title || (en ? 'Wildfire' : 'Orman Yangını'),
        meta: this.coord(f.lat, f.lng), time: f.time, lat: f.lat, lng: f.lng,
        severity: 'warning', original: f
      });
    }
    for (const s of this.storms.items()) {
      out.push({
        kind: 'storm', id: s.id, title: s.title || (en ? 'Storm' : 'Fırtına'),
        meta: this.coord(s.lat, s.lng), time: s.time, lat: s.lat, lng: s.lng,
        severity: 'warning', original: s
      });
    }
    for (const g of this.gdelt.items()) {
      out.push({
        kind: 'gdelt', id: g.id, title: g.title || g.source || (en ? 'News event' : 'Haber olayı'),
        meta: g.source, time: g.time, lat: g.lat, lng: g.lng,
        severity: g.tone <= -5 ? 'critical' : 'info', original: g
      });
    }

    return out.sort((a, b) => b.time - a.time);
  });

  protected readonly events = computed<IntelEvent[]>(() => {
    const f = this.filter();
    const list = f === 'all' ? this.merged() : this.merged().filter(e => e.kind === f);
    return list.slice(0, 60);
  });

  private fromQuake(q: EarthquakeItem, en: boolean): IntelEvent {
    const sev = q.magnitude >= 6 ? 'critical' : q.magnitude >= 4.5 ? 'warning' : 'info';
    return {
      kind: 'earthquake',
      id: String(q.time) + q.place,
      title: `M${q.magnitude.toFixed(1)} · ${q.place || (en ? 'Unknown region' : 'Bilinmeyen bölge')}`,
      meta: this.coord(q.lat, q.lng),
      time: q.time, lat: q.lat, lng: q.lng, severity: sev, original: q
    };
  }

  private coord(lat: number, lng: number): string {
    return `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`;
  }

  protected iconOf(kind: IntelKind): string { return KIND_META[kind].icon; }
  protected colorOf(kind: IntelKind): string { return KIND_META[kind].color; }

  protected ago(ts: number): string {
    if (!ts) return '—';
    const d = this.nowMs() - ts;
    const s = Math.floor(d / 1000);
    if (s < 60) return s + 's';
    const m = Math.floor(s / 60);
    if (m < 60) return m + 'm';
    const h = Math.floor(m / 60);
    if (h < 24) return h + 'h';
    return Math.floor(h / 24) + 'd';
  }
}
