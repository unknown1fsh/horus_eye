import { Component, input, output, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { AirQualityItem, aqiColor, aqiLabel } from '../../models/air-quality.model';
import { LocaleService } from '../../services/locale.service';

@Component({
  selector: 'app-air-quality-popup',
  imports: [DecimalPipe],
  template: `
    @if (event(); as aqi) {
      <aside class="popup" role="dialog" aria-modal="false">
        <header class="head">
          <span class="icon" [style.color]="color()" aria-hidden="true">●</span>
          <h3 class="title">{{ aqi.city }}</h3>
          <button type="button" class="close" (click)="close.emit()" aria-label="Close">×</button>
        </header>

        <div class="aqi-badge" [style.background]="color() + '22'" [style.border-color]="color() + '44'">
          <span class="aqi-value" [style.color]="color()">{{ aqi.aqi }}</span>
          <span class="aqi-level" [style.color]="color()">{{ levelText() }}</span>
        </div>

        <div class="grid">
          <div class="cell">
            <span class="label">PM2.5</span>
            <span class="value">{{ aqi.pm25 | number:'1.1-1' }} µg/m³</span>
          </div>
          <div class="cell">
            <span class="label">PM10</span>
            <span class="value">{{ aqi.pm10 | number:'1.1-1' }} µg/m³</span>
          </div>
          <div class="cell">
            <span class="label">NO₂</span>
            <span class="value">{{ aqi.no2 | number:'1.1-1' }} µg/m³</span>
          </div>
          <div class="cell">
            <span class="label">O₃</span>
            <span class="value">{{ aqi.ozone | number:'1.1-1' }} µg/m³</span>
          </div>
        </div>

        <div class="coord">
          {{ aqi.lat | number:'1.2-2' }}°, {{ aqi.lng | number:'1.2-2' }}°
        </div>

        <p class="footnote">{{ isEn() ? 'European AQI · Source: Open-Meteo' : 'Avrupa AQI · Kaynak: Open-Meteo' }}</p>
      </aside>
    }
  `,
  styles: [`
    .popup {
      position: absolute;
      top: 80px;
      right: 16px;
      width: 320px;
      padding: 16px;
      background: rgba(6, 18, 14, 0.92);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(34, 197, 94, 0.32);
      border-radius: 14px;
      color: #d1fae5;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
      z-index: 14;
    }
    .head {
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 10px;
      align-items: center;
      margin-bottom: 12px;
    }
    .icon { font-size: 16px; }
    .title {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: #ecfdf5;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .close {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #d1fae5;
      border-radius: 6px;
      width: 28px;
      height: 28px;
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
    }
    .close:hover { background: rgba(34, 197, 94, 0.18); }
    .aqi-badge {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 10px;
      border: 1px solid;
      margin-bottom: 14px;
    }
    .aqi-value {
      font-size: 32px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      line-height: 1;
    }
    .aqi-level {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 12px;
    }
    .cell { display: flex; flex-direction: column; gap: 2px; }
    .label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #6ee7b7;
    }
    .value { font-size: 13px; color: #ecfdf5; font-family: monospace; }
    .coord {
      font-size: 10px;
      color: #6ee7b7;
      margin-bottom: 8px;
      font-family: monospace;
    }
    .footnote {
      margin: 0;
      font-size: 10px;
      color: #4ade80;
      font-style: italic;
      opacity: 0.7;
    }
  `]
})
export class AirQualityPopupComponent {
  readonly event = input<AirQualityItem | null>(null);
  readonly close = output<void>();

  private readonly localeService = inject(LocaleService);
  protected readonly isEn = computed(() => this.localeService.locale() === 'en');

  protected readonly color = computed(() => {
    const item = this.event();
    return item ? aqiColor(item.level) : '#22c55e';
  });

  protected readonly levelText = computed(() => {
    const item = this.event();
    if (!item) return '';
    return aqiLabel(item.level, this.isEn());
  });
}
