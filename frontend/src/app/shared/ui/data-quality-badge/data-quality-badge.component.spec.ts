import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  DataQualityBadgeComponent,
  mapSectionMetaToBadge
} from './data-quality-badge.component';
import { LocaleService } from '../../services/locale.service';
import {
  formatChangePercent,
  formatRelativeTimestamp
} from '../../utils/dashboard-format.util';

describe('DataQualityBadgeComponent & _meta mapping', () => {
  let fixture: ComponentFixture<DataQualityBadgeComponent>;
  let localeService: LocaleService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataQualityBadgeComponent]
    }).compileComponents();

    localeService = TestBed.inject(LocaleService);
    localeService.setLocale('en');
    fixture = TestBed.createComponent(DataQualityBadgeComponent);
  });

  it('renders nothing when _meta section is missing or null', () => {
    fixture.componentRef.setInput('meta', null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-ui-badge')).toBeNull();

    fixture.componentRef.setInput('meta', undefined);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-ui-badge')).toBeNull();
  });

  it('activates LIVE badge only when quality is LIVE', () => {
    const tr = (k: string) => localeService.t(k);

    expect(mapSectionMetaToBadge({ quality: 'LIVE', source: 'CoinGecko' }, 'en', tr)?.variant).toBe('LIVE');
    expect(mapSectionMetaToBadge({ quality: 'DAILY', source: 'open.er-api.com' }, 'en', tr)?.variant).toBe('DAILY');
    expect(mapSectionMetaToBadge({ quality: 'STATIC', source: 'Static reference' }, 'en', tr)?.variant).toBe('STATIC');
    expect(mapSectionMetaToBadge({ quality: 'SIMULATED', source: 'Sim' }, 'en', tr)?.variant).toBe('STATIC');
    expect(mapSectionMetaToBadge({ quality: 'STALE', source: 'Cache' }, 'en', tr)?.variant).toBe('STALE');
  });

  it('includes source and locale-formatted asOf date in tooltip', () => {
    const tr = (k: string) => localeService.t(k);
    const mappedEn = mapSectionMetaToBadge(
      { source: 'open.er-api.com', asOf: '2026-12-17', quality: 'DAILY' },
      'en',
      tr
    );
    expect(mappedEn).not.toBeNull();
    expect(mappedEn!.tooltip).toContain('open.er-api.com');
    expect(mappedEn!.tooltip).toContain('2026');

    fixture.componentRef.setInput('meta', {
      source: 'FRED',
      asOf: '2026-11-09',
      quality: 'STATIC'
    });
    fixture.detectChanges();

    const badgeText = fixture.nativeElement.textContent?.trim();
    expect(badgeText).toContain('STATIC');
  });

  it('formats zero or missing change percentages as em-dash (DATA-04)', () => {
    expect(formatChangePercent(null, 'en').formatted).toBe('—');
    expect(formatChangePercent(undefined, 'en').formatted).toBe('—');
    expect(formatChangePercent(0, 'en').formatted).toBe('—');
    expect(formatChangePercent(0.0, 'tr').formatted).toBe('—');

    const up = formatChangePercent(1.25, 'en');
    expect(up.direction).toBe('up');
    expect(up.symbol).toBe('▲');
    expect(up.formatted).toBe('+1.25%');

    const down = formatChangePercent(-2.5, 'en');
    expect(down.direction).toBe('down');
    expect(down.symbol).toBe('▼');
    expect(down.formatted).toBe('-2.50%');
  });

  it('computes relative time only from real timestamps and ignores static strings', () => {
    const now = Date.parse('2026-12-17T12:00:00Z');
    expect(formatRelativeTimestamp('2h ago', 'en', now)).toBeNull();
    expect(formatRelativeTimestamp('', 'en', now)).toBeNull();
    expect(formatRelativeTimestamp('2026-12-17T10:00:00Z', 'en', now)).toContain('2');
  });
});
