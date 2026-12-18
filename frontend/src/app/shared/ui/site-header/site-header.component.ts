import { ChangeDetectionStrategy, Component, HostListener, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '../../i18n/t.pipe';
import { HorusLogoComponent } from '../horus-logo/horus-logo.component';
import { UiButtonComponent } from '../ui-button/ui-button.component';
import { ThemeSwitcherComponent } from '../../components/theme-switcher/theme-switcher.component';
import { LocaleSwitcherComponent } from '../../components/locale-switcher/locale-switcher.component';

@Component({
  selector: 'app-site-header',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    HorusLogoComponent,
    UiButtonComponent,
    ThemeSwitcherComponent,
    LocaleSwitcherComponent
  ],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SiteHeaderComponent {
  protected readonly menuOpen = signal(false);

  protected toggleMenu(): void {
    this.menuOpen.update(v => !v);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.menuOpen()) this.closeMenu();
  }
}
