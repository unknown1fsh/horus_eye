import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { SiteHeaderComponent } from '../../shared/ui/site-header/site-header.component';
import { SiteFooterComponent } from '../../shared/ui/site-footer/site-footer.component';
import { HorusLogoComponent } from '../../shared/ui/horus-logo/horus-logo.component';
import { UiButtonComponent } from '../../shared/ui/ui-button/ui-button.component';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslatePipe,
    SiteHeaderComponent,
    SiteFooterComponent,
    HorusLogoComponent,
    UiButtonComponent
  ],
  templateUrl: './not-found-page.component.html',
  styleUrl: './not-found-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotFoundPageComponent {}
