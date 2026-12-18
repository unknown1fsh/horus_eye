import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, output, signal } from '@angular/core';
import { EarthquakeFeedService } from '../../services/earthquake-feed.service';
import { WildfireFeedService } from '../../services/wildfire-feed.service';
import { StormFeedService } from '../../services/storm-feed.service';
import { GdeltFeedService } from '../../services/gdelt-feed.service';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { IntelEvent, IntelKind } from '../../models/intel-event.model';
import type { EarthquakeItem } from '../../models/earthquake.model';

type IntelFilter = 'all' | IntelKind;

const KIND_ICON: Readonly<Record<IntelKind, string>> = {
  earthquake: '◈',
  wildfire: '◆',
  storm: '✺',
  gdelt: '◎'
};

@Component({
  selector: 'app-intel-feed-panel',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './intel-feed-panel.component.html',
  styleUrl: './intel-feed-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IntelFeedPanelComponent implements OnInit, OnDestroy {
  private readonly earthquakes = inject(EarthquakeFeedService);
  private readonly wildfires = inject(WildfireFeedService);
  private readonly storms = inject(StormFeedService);
  private readonly gdelt = inject(GdeltFeedService);
  protected readonly locale = inject(LocaleService);

  protected readonly nowMs = signal(Date.now());
  private timerId: ReturnType<typeof setInterval> | null = null;

  readonly select = output<IntelEvent>();

  protected readonly collapsed = signal(false);
  protected readonly filter = signal<IntelFilter>('all');

  protected readonly filters: readonly { id: IntelFilter; icon: string; labelKey: string }[] = [
    { id: 'all', icon: '✦', labelKey: 'intel.filter.all' },
    { id: 'earthquake', icon: KIND_ICON.earthquake, labelKey: 'intel.filter.earthquake' },
    { id: 'wildfire', icon: KIND_ICON.wildfire, labelKey: 'intel.filter.wildfire' },
    { id: 'storm', icon: KIND_ICON.storm, labelKey: 'intel.filter.storm' },
    { id: 'gdelt', icon: KIND_ICON.gdelt, labelKey: 'intel.filter.gdelt' }
  ];

  private readonly merged = computed<IntelEvent[]>(() => {
    this.locale.locale();
    const out: IntelEvent[] = [];

    for (const q of this.earthquakes.items()) {
      out.push(this.fromQuake(q));
    }
    for (const f of this.wildfires.items()) {
      out.push({
        kind: 'wildfire',
        id: f.id,
        title: f.title || this.locale.t('intel.fallback.wildfire'),
        meta: this.coord(f.lat, f.lng),
        time: f.time,
        lat: f.lat,
        lng: f.lng,
        severity: 'warning',
        original: f
      });
    }
    for (const s of this.storms.items()) {
      out.push({
        kind: 'storm',
        id: s.id,
        title: s.title || this.locale.t('intel.fallback.storm'),
        meta: this.coord(s.lat, s.lng),
        time: s.time,
        lat: s.lat,
        lng: s.lng,
        severity: 'warning',
        original: s
      });
    }
    for (const g of this.gdelt.items()) {
      out.push({
        kind: 'gdelt',
        id: g.id,
        title: g.title || g.source || this.locale.t('intel.fallback.news'),
        meta: g.source,
        time: g.time,
        lat: g.lat,
        lng: g.lng,
        severity: g.tone <= -5 ? 'critical' : 'info',
        original: g
      });
    }

    return out.sort((a, b) => b.time - a.time);
  });

  protected readonly events = computed<IntelEvent[]>(() => {
    const f = this.filter();
    const list = f === 'all' ? this.merged() : this.merged().filter(e => e.kind === f);
    return list.slice(0, 60);
  });

  ngOnInit(): void {
    this.timerId = setInterval(() => this.nowMs.set(Date.now()), 5000);
  }

  ngOnDestroy(): void {
    if (this.timerId) clearInterval(this.timerId);
  }

  private fromQuake(q: EarthquakeItem): IntelEvent {
    const sev = q.magnitude >= 6 ? 'critical' : q.magnitude >= 4.5 ? 'warning' : 'info';
    return {
      kind: 'earthquake',
      id: `${q.time}-${q.place}`,
      title: `M${q.magnitude.toFixed(1)} · ${q.place || this.locale.t('intel.fallback.region')}`,
      meta: this.coord(q.lat, q.lng),
      time: q.time,
      lat: q.lat,
      lng: q.lng,
      severity: sev,
      original: q
    };
  }

  private coord(lat: number, lng: number): string {
    return `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`;
  }

  protected iconOf(kind: IntelKind): string {
    return KIND_ICON[kind];
  }

  protected ago(ts: number): string {
    if (!ts) return '—';
    const s = Math.max(0, Math.floor((this.nowMs() - ts) / 1000));
    const t = (k: string) => this.locale.t(k);
    if (s < 60) return `${s}${t('panel.layers.secondsAgo')}`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}${t('panel.layers.minutesAgo')}`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}${t('panel.layers.hoursAgo')}`;
    return `${Math.floor(h / 24)}${t('panel.layers.daysAgo')}`;
  }
}
