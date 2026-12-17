import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { SiteHeaderComponent } from '../../shared/ui/site-header/site-header.component';
import { SiteFooterComponent } from '../../shared/ui/site-footer/site-footer.component';
import { HorusLogoComponent } from '../../shared/ui/horus-logo/horus-logo.component';
import { UiButtonComponent } from '../../shared/ui/ui-button/ui-button.component';
import { UiBadgeComponent } from '../../shared/ui/ui-badge/ui-badge.component';
import { UiPanelComponent } from '../../shared/ui/ui-panel/ui-panel.component';

interface LayerShowcaseItem {
  readonly id: 'seismic' | 'hazards' | 'aviation' | 'geopolitics' | 'markets' | 'country';
  readonly badge: 'LIVE' | 'DAILY' | 'STATIC' | null;
}

interface SourcePill {
  readonly name: string;
  readonly tag: 'LIVE' | 'DAILY' | 'STATIC';
}

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslatePipe,
    SiteHeaderComponent,
    SiteFooterComponent,
    HorusLogoComponent,
    UiButtonComponent,
    UiBadgeComponent,
    UiPanelComponent
  ],
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingPageComponent {
  protected readonly layers: readonly LayerShowcaseItem[] = [
    { id: 'seismic', badge: 'LIVE' },
    { id: 'hazards', badge: 'LIVE' },
    { id: 'aviation', badge: 'LIVE' },
    { id: 'geopolitics', badge: 'LIVE' },
    { id: 'markets', badge: 'DAILY' },
    { id: 'country', badge: null }
  ];

  protected readonly sources: readonly SourcePill[] = [
    { name: 'USGS Earthquakes', tag: 'LIVE' },
    { name: 'NASA EONET', tag: 'LIVE' },
    { name: 'OpenSky Network', tag: 'LIVE' },
    { name: 'GDELT DOC 2.0', tag: 'LIVE' },
    { name: 'wheretheiss.at', tag: 'LIVE' },
    { name: 'Equibles & FRED', tag: 'DAILY' },
    { name: 'open.er-api.com', tag: 'DAILY' },
    { name: 'Natural Earth', tag: 'STATIC' },
    { name: 'NASA Black Marble', tag: 'STATIC' }
  ];

  protected readonly faqIds = ['1', '2', '3', '4'] as const;
}
