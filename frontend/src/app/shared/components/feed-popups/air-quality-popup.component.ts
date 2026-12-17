import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { AirQualityItem, aqiLabel } from '../../models/air-quality.model';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-air-quality-popup',
  standalone: true,
  imports: [DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './air-quality-popup.component.html',
  styleUrl: './air-quality-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AirQualityPopupComponent {
  readonly event = input<AirQualityItem | null>(null);
  readonly close = output<void>();

  private readonly localeService = inject(LocaleService);
  protected readonly isEn = computed(() => this.localeService.locale() === 'en');

  protected readonly levelTone = computed<'good' | 'moderate' | 'poor'>(() => {
    const item = this.event();
    if (!item) return 'good';
    if (item.level === 'good' || item.level === 'fair') return 'good';
    if (item.level === 'moderate') return 'moderate';
    return 'poor';
  });

  protected readonly levelText = computed(() => {
    const item = this.event();
    if (!item) return '';
    return aqiLabel(item.level, this.isEn());
  });
}
