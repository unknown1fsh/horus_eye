import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DataQuality, SectionMeta } from '../../models/enterprise-dashboard.model';
import { LocaleService } from '../../services/locale.service';
import type { Locale } from '../../i18n/dictionary';
import { UiBadgeComponent, UiBadgeVariant } from '../ui-badge/ui-badge.component';
import { UiTooltipComponent } from '../ui-tooltip/ui-tooltip.component';

export interface MappedQualityBadge {
  readonly variant: UiBadgeVariant;
  readonly labelKey: string;
  readonly label: string;
  readonly tooltip: string;
}

const QUALITY_TO_VARIANT: Readonly<Record<DataQuality, UiBadgeVariant>> = {
  LIVE: 'LIVE',
  DAILY: 'DAILY',
  STATIC: 'STATIC',
  SIMULATED: 'STATIC',
  STALE: 'STALE'
};

const QUALITY_TO_LABEL_KEY: Readonly<Record<DataQuality, string>> = {
  LIVE: 'quality.live',
  DAILY: 'quality.daily',
  STATIC: 'quality.static',
  SIMULATED: 'quality.simulated',
  STALE: 'quality.stale'
};

export function formatMetaAsOf(asOf: string | null | undefined, locale: Locale): string | null {
  if (!asOf || typeof asOf !== 'string') return null;
  const trimmed = asOf.trim();
  if (!trimmed) return null;

  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const parsed = isDateOnly ? new Date(`${trimmed}T00:00:00Z`) : new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;

  const bcp47 = locale === 'tr' ? 'tr-TR' : 'en-US';
  if (isDateOnly) {
    return new Intl.DateTimeFormat(bcp47, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    }).format(parsed);
  }
  return new Intl.DateTimeFormat(bcp47, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);
}

export function mapSectionMetaToBadge(
  meta: SectionMeta | null | undefined,
  locale: Locale,
  translate: (key: string) => string
): MappedQualityBadge | null {
  if (!meta || !meta.quality) return null;
  const variant = QUALITY_TO_VARIANT[meta.quality];
  const labelKey = QUALITY_TO_LABEL_KEY[meta.quality];
  if (!variant || !labelKey) return null;

  const parts: string[] = [];
  if (meta.source && meta.source.trim().length > 0) {
    parts.push(`${translate('quality.source')}: ${meta.source.trim()}`);
  }
  const formattedDate = formatMetaAsOf(meta.asOf, locale);
  if (formattedDate) {
    parts.push(`${translate('quality.asOf')}: ${formattedDate}`);
  }

  return {
    variant,
    labelKey,
    label: translate(labelKey),
    tooltip: parts.join(' · ')
  };
}

@Component({
  selector: 'app-data-quality-badge',
  standalone: true,
  imports: [UiBadgeComponent, UiTooltipComponent],
  templateUrl: './data-quality-badge.component.html',
  styleUrl: './data-quality-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataQualityBadgeComponent {
  private readonly localeService = inject(LocaleService);

  readonly meta = input<SectionMeta | null | undefined>(null);
  readonly placement = input<'top' | 'bottom'>('bottom');

  protected readonly mapped = computed(() => {
    const loc = this.localeService.locale();
    return mapSectionMetaToBadge(this.meta(), loc, key => this.localeService.t(key));
  });
}
