import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GdeltFeedService } from '../../services/gdelt-feed.service';
import { EarthquakeFeedService } from '../../services/earthquake-feed.service';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';

interface Headline {
  readonly id: string;
  readonly tag: string;
  readonly text: string;
  readonly tone: 'danger' | 'warning' | 'lapis';
}

@Component({
  selector: 'app-headline-ticker',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './headline-ticker.component.html',
  styleUrl: './headline-ticker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeadlineTickerComponent {
  private readonly gdelt = inject(GdeltFeedService);
  private readonly earthquakes = inject(EarthquakeFeedService);
  private readonly locale = inject(LocaleService);

  protected readonly headlines = computed<Headline[]>(() => {
    this.locale.locale();
    const out: Headline[] = [];
    const quakeTag = this.locale.t('ticker.tag.quake');
    const newsTag = this.locale.t('ticker.tag.news');
    const unknownRegion = this.locale.t('intel.fallback.region');

    for (const q of [...this.earthquakes.items()].sort((a, b) => b.time - a.time).slice(0, 12)) {
      out.push({
        id: `q-${q.time}-${q.place}`,
        tag: quakeTag,
        text: `M${q.magnitude.toFixed(1)} — ${q.place || unknownRegion}`,
        tone: q.magnitude >= 5 ? 'danger' : 'warning'
      });
    }

    for (const g of this.gdelt.items().slice(0, 30)) {
      if (!g.title) continue;
      out.push({
        id: `g-${g.id}`,
        tag: g.source || newsTag,
        text: g.title,
        tone: g.tone <= -5 ? 'danger' : 'lapis'
      });
    }

    return out.slice(0, 36);
  });

  protected readonly doubled = computed(() => {
    const h = this.headlines();
    return [...h, ...h];
  });
}
