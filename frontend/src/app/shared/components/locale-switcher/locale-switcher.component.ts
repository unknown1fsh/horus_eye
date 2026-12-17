import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { SUPPORTED_LOCALES, Locale } from '../../i18n/dictionary';

@Component({
  selector: 'app-locale-switcher',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './locale-switcher.component.html',
  styleUrl: './locale-switcher.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LocaleSwitcherComponent {
  protected readonly locale = inject(LocaleService);
  protected readonly locales = SUPPORTED_LOCALES;

  protected select(next: Locale): void {
    this.locale.setLocale(next);
  }
}
