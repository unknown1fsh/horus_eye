import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CityItem } from '../../models/city.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { LocaleService } from '../../services/locale.service';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-city-popup',
  standalone: true,
  imports: [DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './city-popup.component.html',
  styleUrl: './city-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CityPopupComponent implements OnInit, OnDestroy {
  readonly city = input<CityItem | null>(null);
  readonly close = output<void>();

  private readonly localeService = inject(LocaleService);
  protected readonly isEn = computed(() => this.localeService.locale() === 'en');
  protected readonly numberLocale = computed(() => (this.isEn() ? 'en-US' : 'tr'));

  protected readonly localTimeStr = signal<string>('');
  private timeIntervalId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      this.city();
      this.localeService.locale();
      this.updateLocalTime();
    });
  }

  ngOnInit(): void {
    this.updateLocalTime();
    this.timeIntervalId = setInterval(() => this.updateLocalTime(), 1000);
  }

  ngOnDestroy(): void {
    if (this.timeIntervalId) clearInterval(this.timeIntervalId);
  }

  protected updateLocalTime(): void {
    const c = this.city();
    if (!c) {
      this.localTimeStr.set('');
      return;
    }
    const now = new Date();
    const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
    const localDate = new Date(utcTime + 3600000 * c.timezone);

    const timeFormatter = new Intl.DateTimeFormat(this.isEn() ? 'en-US' : 'tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    this.localTimeStr.set(timeFormatter.format(localDate));
  }

  protected formatCoords(lat: number, lng: number): string {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
  }
}
