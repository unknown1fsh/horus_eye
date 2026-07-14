import { Component, input, output, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CityItem } from '../../models/city.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { LocaleService } from '../../services/locale.service';

@Component({
  selector: 'app-city-popup',
  imports: [DecimalPipe, TranslatePipe],
  template: `
    @if (city(); as c) {
      <aside class="popup animate-fade-in" role="dialog">
        <header>
          <span class="icon">🏙</span>
          <h3>{{ isEn() ? c.name : c.nameTr }}</h3>
          <button class="close" (click)="close.emit()" [attr.aria-label]="'popup.close' | t">×</button>
        </header>

        <div class="grid">
          <div>
            <span class="label">{{ 'popup.city.country' | t }}</span>
            <span class="value">{{ isEn() ? c.country : c.countryTr }}</span>
          </div>
          <div>
            <span class="label">{{ 'popup.location' | t }}</span>
            <span class="value coordinate">{{ formatCoords(c.lat, c.lng) }}</span>
          </div>
          <div>
            <span class="label">{{ 'popup.city.population' | t }}</span>
            <span class="value">{{ c.population | number:'1.0-0' }}</span>
          </div>
          <div>
            <span class="label">{{ 'popup.city.timezone' | t }}</span>
            <span class="value timezone-time">{{ localTimeStr() }}</span>
          </div>
          <div>
            <span class="label">{{ 'popup.city.weather' | t }}</span>
            <span class="value weather-desc">{{ weather().desc }}</span>
          </div>
          <div>
            <span class="label">Sıcaklık / Temp</span>
            <span class="value temperature-reading">{{ weather().temp }}°C</span>
          </div>
        </div>

        <div class="wind-info">
          <span>💨 Wind: {{ weather().wind }} km/h</span>
        </div>

        <p class="footnote">{{ 'popup.city.footnote' | t }}</p>
      </aside>
    }
  `,
  styles: [`
    .popup {
      position: absolute;
      top: 80px;
      right: 16px;
      width: 320px;
      padding: 18px;
      background: rgba(11, 22, 40, 0.88);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(14, 165, 233, 0.3);
      border-radius: 16px;
      color: #e2f1fc;
      z-index: 15;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }
    header {
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 10px;
      align-items: center;
      margin-bottom: 14px;
      border-bottom: 1px solid rgba(14, 165, 233, 0.15);
      padding-bottom: 8px;
    }
    header h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: #f1f8fe;
      letter-spacing: 0.02em;
    }
    .icon {
      color: #0ea5e9;
      font-size: 16px;
    }
    .close {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      border-radius: 8px;
      width: 26px;
      height: 26px;
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }
    .close:hover {
      background: rgba(239, 68, 68, 0.2);
      border-color: rgba(239, 68, 68, 0.4);
      color: #fca5a5;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .grid > div {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .label {
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #0ea5e9;
      font-weight: 500;
    }
    .value {
      font-size: 13px;
      color: #f1f5f9;
      font-weight: 500;
    }
    .coordinate {
      font-family: monospace;
      font-size: 11px;
      color: #94a3b8;
    }
    .wind-info {
      margin-top: 12px;
      background: rgba(14, 165, 233, 0.06);
      border: 1px solid rgba(14, 165, 233, 0.1);
      padding: 6px 10px;
      border-radius: 8px;
      font-size: 11px;
      color: #7dd3fc;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .footnote {
      margin: 14px 0 0;
      font-size: 9px;
      color: #64748b;
      font-style: italic;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      padding-top: 8px;
    }
    .animate-fade-in {
      animation: fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class CityPopupComponent implements OnInit, OnDestroy {
  readonly city = input<CityItem | null>(null);
  readonly close = output<void>();

  private readonly localeService = inject(LocaleService);
  protected readonly isEn = computed(() => this.localeService.locale() === 'en');

  protected readonly localTimeStr = signal<string>('');
  private timeIntervalId: any = null;

  protected readonly weather = computed(() => {
    const c = this.city();
    if (!c) return { temp: 20, desc: '', wind: 10 };
    return this.getSimulatedWeather(c.lat, c.name);
  });

  ngOnInit(): void {
    this.updateLocalTime();
    this.timeIntervalId = setInterval(() => this.updateLocalTime(), 1000);
  }

  ngOnDestroy(): void {
    if (this.timeIntervalId) {
      clearInterval(this.timeIntervalId);
    }
  }

  protected updateLocalTime(): void {
    const c = this.city();
    if (!c) {
      this.localTimeStr.set('');
      return;
    }
    // Calculate current time at timezone offset (UTC + timezone)
    const now = new Date();
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
    const localDate = new Date(utcTime + (3600000 * c.timezone));
    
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

  private getSimulatedWeather(lat: number, name: string): { temp: number; desc: string; wind: number } {
    // Latitude base temperature
    const baseTemp = 28 - Math.abs(lat) * 0.45;
    const month = new Date().getMonth();
    const hem = lat >= 0 ? 1 : -1;
    const seasonalOffset = 8 * Math.sin((month - 5) * Math.PI / 6) * hem;
    
    let temp = baseTemp + seasonalOffset;
    temp = Math.max(-30, Math.min(45, temp));

    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    const conditions = ['Clear', 'Partly Cloudy', 'Mostly Sunny', 'Overcast', 'Light Rain', 'Windy'];
    const conditionsTr = ['Açık', 'Parçalı Bulutlu', 'Çoğunlukla Güneşli', 'Kapalı', 'Hafif Yağmurlu', 'Rüzgarlı'];
    
    const condIndex = hash % conditions.length;
    const desc = this.isEn() ? conditions[condIndex] : conditionsTr[condIndex];
    const wind = Math.round(5 + (hash % 15) + Math.abs(lat) * 0.1);
    
    return { temp: Math.round(temp), desc, wind };
  }
}
