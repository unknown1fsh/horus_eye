import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { SiteHeaderComponent } from '../../shared/ui/site-header/site-header.component';
import { SiteFooterComponent } from '../../shared/ui/site-footer/site-footer.component';
import { UiPanelComponent } from '../../shared/ui/ui-panel/ui-panel.component';
import { UiBadgeComponent } from '../../shared/ui/ui-badge/ui-badge.component';

export type LegalDocType = 'privacy' | 'terms' | 'kvkk' | 'sources';

interface SourceLicenseRow {
  readonly key: string;
  readonly name: string;
  readonly url: string;
  readonly badge: 'LIVE' | 'DAILY' | 'STATIC';
}

@Component({
  selector: 'app-legal-page',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    SiteHeaderComponent,
    SiteFooterComponent,
    UiPanelComponent,
    UiBadgeComponent
  ],
  templateUrl: './legal-page.component.html',
  styleUrl: './legal-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LegalPageComponent {
  private readonly route = inject(ActivatedRoute);

  protected readonly doc = toSignal(
    this.route.data.pipe(map(d => (d['doc'] as LegalDocType) ?? 'privacy')),
    { initialValue: 'privacy' as LegalDocType }
  );

  protected readonly navItems: readonly { id: LegalDocType; path: string }[] = [
    { id: 'privacy', path: '/legal/privacy' },
    { id: 'terms', path: '/legal/terms' },
    { id: 'kvkk', path: '/legal/kvkk' },
    { id: 'sources', path: '/legal/sources' }
  ];

  protected readonly sectionNumbers = ['1', '2', '3', '4'] as const;

  protected readonly sourceRows: readonly SourceLicenseRow[] = [
    { key: 'usgs', name: 'USGS Earthquake Hazards', url: 'https://earthquake.usgs.gov/', badge: 'LIVE' },
    { key: 'eonet', name: 'NASA EONET', url: 'https://eonet.gsfc.nasa.gov/', badge: 'LIVE' },
    { key: 'opensky', name: 'OpenSky Network', url: 'https://opensky-network.org/', badge: 'LIVE' },
    { key: 'gdelt', name: 'GDELT Project DOC 2.0', url: 'https://www.gdeltproject.org/', badge: 'LIVE' },
    { key: 'naturalEarth', name: 'Natural Earth', url: 'https://www.naturalearthdata.com/', badge: 'STATIC' },
    { key: 'blackMarble', name: 'NASA Black Marble', url: 'https://blackmarble.gsfc.nasa.gov/', badge: 'STATIC' },
    { key: 'erApi', name: 'open.er-api.com', url: 'https://www.exchangerate-api.com/', badge: 'DAILY' },
    { key: 'equibles', name: 'Equibles & FRED', url: 'https://equibles.com/', badge: 'DAILY' },
    { key: 'cameras', name: 'Public Camera Providers', url: '', badge: 'LIVE' }
  ];
}
