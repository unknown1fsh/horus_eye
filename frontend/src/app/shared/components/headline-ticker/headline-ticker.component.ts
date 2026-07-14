import { Component, computed, inject } from '@angular/core';
import { GdeltFeedService } from '../../services/gdelt-feed.service';
import { EarthquakeFeedService } from '../../services/earthquake-feed.service';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';

interface Headline {
  readonly id: string;
  readonly tag: string;
  readonly text: string;
  readonly color: string;
}

@Component({
  selector: 'app-headline-ticker',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @if (headlines().length) {
      <div class="ticker">
        <span class="ticker-label">
          <span class="live-dot"></span>{{ 'ticker.live' | t }}
        </span>
        <div class="ticker-viewport">
          <div class="ticker-track">
            @for (h of doubled(); track $index) {
              <span class="item" [style.--c]="h.color">
                <span class="tag">{{ h.tag }}</span>
                <span class="text">{{ h.text }}</span>
                <span class="sep">◆</span>
              </span>
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .ticker {
      position: absolute;
      left: 0; right: 0; bottom: 0;
      height: 38px;
      display: flex; align-items: center;
      background: linear-gradient(180deg, transparent, rgba(3, 6, 14, 0.92) 40%);
      border-top: 1px solid var(--panel-border);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 12;
      overflow: hidden;
    }
    .ticker-label {
      display: flex; align-items: center; gap: 7px;
      flex-shrink: 0;
      height: 100%;
      padding: 0 16px;
      font-size: 10.5px; font-weight: 700; letter-spacing: 1.4px;
      text-transform: uppercase; color: var(--accent-danger);
      background: rgba(244, 63, 94, 0.08);
      border-right: 1px solid var(--panel-border);
    }
    .live-dot {
      width: 7px; height: 7px; border-radius: 50%;
      background: var(--accent-danger);
      animation: blink 1.4s infinite;
    }
    @keyframes blink { 50% { opacity: 0.25; } }

    .ticker-viewport { flex: 1; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 2%, #000 98%, transparent); }
    .ticker-track {
      display: inline-flex; align-items: center;
      white-space: nowrap;
      animation: scroll 64s linear infinite;
      will-change: transform;
    }
    .ticker:hover .ticker-track { animation-play-state: paused; }
    @keyframes scroll {
      from { transform: translateX(0); }
      to   { transform: translateX(-50%); }
    }
    .item { display: inline-flex; align-items: center; gap: 9px; padding: 0 4px; }
    .tag {
      font-size: 9.5px; font-weight: 700; letter-spacing: 0.6px;
      text-transform: uppercase; color: var(--c);
      border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      border-radius: 4px; padding: 1px 6px;
    }
    .text { font-size: 12px; color: var(--fg-base); }
    .sep { color: var(--fg-muted); font-size: 8px; padding: 0 10px; }

    @media (prefers-reduced-motion: reduce) {
      .ticker-track { animation: none; }
    }
    @media (max-width: 640px) { .ticker { display: none; } }
  `]
})
export class HeadlineTickerComponent {
  private readonly gdelt = inject(GdeltFeedService);
  private readonly earthquakes = inject(EarthquakeFeedService);
  private readonly locale = inject(LocaleService);

  protected readonly headlines = computed<Headline[]>(() => {
    const en = this.locale.locale() === 'en';
    const out: Headline[] = [];

    for (const q of [...this.earthquakes.items()].sort((a, b) => b.time - a.time).slice(0, 12)) {
      out.push({
        id: 'q' + q.time + q.place,
        tag: en ? 'QUAKE' : 'DEPREM',
        text: `M${q.magnitude.toFixed(1)} — ${q.place || (en ? 'Unknown region' : 'Bilinmeyen bölge')}`,
        color: q.magnitude >= 5 ? '#f43f5e' : '#ff5500'
      });
    }

    for (const g of this.gdelt.items().slice(0, 30)) {
      if (!g.title) continue;
      out.push({
        id: 'g' + g.id,
        tag: g.source || (en ? 'NEWS' : 'HABER'),
        text: g.title,
        color: g.tone <= -5 ? '#f43f5e' : '#a855f7'
      });
    }

    return out.slice(0, 36);
  });

  /** Duplicate the set so the -50% translate loop is seamless. */
  protected readonly doubled = computed(() => {
    const h = this.headlines();
    return [...h, ...h];
  });
}
