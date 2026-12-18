import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CountryDetail } from '../../models/country.model';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-country-info-panel',
  standalone: true,
  imports: [DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './country-info-panel.component.html',
  styleUrl: './country-info-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CountryInfoPanelComponent {
  private readonly localeService = inject(LocaleService);

  readonly country = input<CountryDetail | null>(null);
  readonly showCities = input(false);
  readonly close = output<void>();
  readonly showCitiesChange = output<boolean>();

  protected readonly numberLocale = computed(() =>
    this.localeService.locale() === 'tr' ? 'tr' : 'en-US'
  );

  protected flagAlt(name: string): string {
    return this.localeService.t('country.flagAlt').replace('{name}', name);
  }

  protected onToggleCities(event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.showCitiesChange.emit(isChecked);
  }
}
