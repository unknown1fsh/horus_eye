import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { EnterpriseDataService } from '../../shared/services/enterprise-data.service';
import { LocaleService } from '../../shared/services/locale.service';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { UiPanelComponent } from '../../shared/ui/ui-panel/ui-panel.component';
import { UiButtonComponent } from '../../shared/ui/ui-button/ui-button.component';
import { PlanGateComponent } from '../../shared/ui/plan-gate/plan-gate.component';
import { DataQualityBadgeComponent } from '../../shared/ui/data-quality-badge/data-quality-badge.component';
import { SparklineComponent } from '../../shared/ui/sparkline/sparkline.component';
import { StaleBannerComponent } from '../../shared/ui/stale-banner/stale-banner.component';
import { ChangeDisplay, formatChangePercent, isPastDate } from '../../shared/utils/dashboard-format.util';

@Component({
  selector: 'app-finance-page',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    TranslatePipe,
    LoadingStateComponent,
    ErrorStateComponent,
    EmptyStateComponent,
    UiPanelComponent,
    UiButtonComponent,
    PlanGateComponent,
    DataQualityBadgeComponent,
    SparklineComponent,
    StaleBannerComponent
  ],
  templateUrl: './finance-page.component.html',
  styleUrl: './finance-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FinancePageComponent implements OnInit, OnDestroy {
  protected readonly dataService = inject(EnterpriseDataService);
  private readonly localeService = inject(LocaleService);

  protected readonly locale = this.localeService.locale;
  protected readonly numberLocale = computed(() => (this.locale() === 'tr' ? 'tr' : 'en-US'));
  protected readonly data = this.dataService.financeData;
  protected readonly isLoading = computed(() => this.dataService.loading().finance);
  protected readonly errorKey = computed(() => this.dataService.error().finance);
  protected readonly lastUpdated = computed(() => this.dataService.lastUpdated().finance);

  // Preserved Equibles yield curve calculation logic
  protected readonly yieldChart = computed(() => {
    const curve = this.data()?.yieldCurve ?? [];
    if (curve.length < 2) return null;

    const [left, right, top, bottom] = [40, 280, 24, 104];
    const values = curve.map(p => p.value);
    const min = Math.floor(Math.min(...values) * 2) / 2;
    const max = Math.ceil(Math.max(...values) * 2) / 2;
    const range = max - min || 1;
    const toY = (value: number) => bottom - ((value - min) / range) * (bottom - top);

    const points = curve.map((p, i) => ({
      ...p,
      x: left + (i / (curve.length - 1)) * (right - left),
      y: toY(p.value)
    }));
    const ticks = [min, (min + max) / 2, max].map(v => ({ y: toY(v), label: `${v.toFixed(1)}%` }));
    const twoYear = curve.find(p => p.label === '2Y')?.value;
    const tenYear = curve.find(p => p.label === '10Y')?.value;
    const inverted = twoYear !== undefined && tenYear !== undefined && tenYear < twoYear;
    const spread = twoYear !== undefined && tenYear !== undefined ? tenYear - twoYear : null;

    return {
      points,
      ticks,
      path: points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' '),
      date: curve[curve.length - 1].date,
      inverted,
      spread,
      shapeKey: inverted ? 'finance.yield.inverted' : 'finance.yield.normal',
      summary: curve.map(p => `${p.label} ${p.value.toFixed(2)}%`).join(', ')
    };
  });

  protected readonly currencyOptions = computed(() => {
    const set = new Set<string>(['USD', 'EUR', 'TRY', 'JPY', 'BTC', 'ETH', 'SOL']);
    const d = this.data();
    if (d?.forex) {
      for (const fx of d.forex) {
        if (fx.symbol.startsWith('USD/')) {
          const target = fx.symbol.split('/')[1];
          if (target) set.add(target);
        }
      }
    }
    if (d?.crypto) {
      for (const coin of d.crypto) {
        if (coin.symbol) set.add(coin.symbol);
      }
    }
    return Array.from(set);
  });

  protected readonly kpis = computed(() => {
    const d = this.data();
    const chart = this.yieldChart();
    const btc = d?.crypto?.find(c => c.symbol === 'BTC') ?? d?.crypto?.[0] ?? null;
    const usdTry = d?.forex?.find(f => f.symbol === 'USD/TRY') ?? d?.forex?.[0] ?? null;
    const fed = d?.centralBanks?.find(c => c.bank.toUpperCase().includes('FED')) ?? d?.centralBanks?.[0] ?? null;
    return {
      btc,
      usdTry,
      fed,
      equitiesCount: d?.equities?.length ?? 0,
      equitiesDate: d?.equities?.[0]?.date ?? null,
      spread: chart?.spread ?? null,
      spreadShapeKey: chart?.shapeKey ?? null
    };
  });

  protected calcAmount = 1;
  protected calcFrom = 'BTC';
  protected calcTo = 'USD';
  protected readonly calcResult = signal<number | null>(null);

  private pollSub: Subscription | null = null;

  ngOnInit(): void {
    this.pollSub = this.dataService.startPolling('finance', 30000, () => this.calculate());
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }

  async refreshData(): Promise<void> {
    const ok = await this.dataService.fetchFinance();
    if (ok) this.calculate();
  }

  protected swapCurrencies(): void {
    const prevFrom = this.calcFrom;
    this.calcFrom = this.calcTo;
    this.calcTo = prevFrom;
    this.calculate();
  }

  protected sourceLabel(source?: string): string {
    return source === 'fred'
      ? this.localeService.t('finance.source.fred')
      : this.localeService.t('finance.source.ref');
  }

  protected visibleNextMeeting(nextMeeting: string | null | undefined): string | null {
    if (!nextMeeting || !nextMeeting.trim()) return null;
    if (isPastDate(nextMeeting)) return null;
    return nextMeeting;
  }

  protected trendDirection(trend?: string): 'up' | 'down' | 'flat' {
    if (trend === 'up') return 'up';
    if (trend === 'down') return 'down';
    return 'flat';
  }

  protected trendTextKey(trend?: string): string {
    if (trend === 'up') return 'trend.up';
    if (trend === 'down') return 'trend.down';
    return 'trend.flat';
  }

  protected formatChange(val: number | null | undefined): ChangeDisplay {
    return formatChangePercent(val, this.locale());
  }

  protected exportCsv(): void {
    const d = this.data();
    if (!d) return;
    const rows: string[] = ['section,symbol,price,change'];
    for (const fx of d.forex ?? []) {
      rows.push(`forex,${fx.symbol},${fx.price},${fx.change24h ?? ''}`);
    }
    for (const coin of d.crypto ?? []) {
      rows.push(`crypto,${coin.symbol},${coin.price},${coin.change24h ?? ''}`);
    }
    for (const eq of d.equities ?? []) {
      rows.push(`equity,${eq.symbol},${eq.close},${eq.changePercent ?? ''}`);
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'horus-eye-finance.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  // Preserved converter calculation logic
  protected calculate(): void {
    const data = this.dataService.financeData();
    if (!data) {
      this.calcResult.set(null);
      return;
    }

    const rates: Record<string, number> = { USD: 1.0 };

    if (data.forex) {
      for (const fx of data.forex) {
        if (fx.symbol.startsWith('USD/') && fx.price > 0) {
          const target = fx.symbol.split('/')[1];
          rates[target] = fx.price;
        }
      }
    }

    if (data.crypto) {
      for (const coin of data.crypto) {
        if (coin.price > 0) {
          rates[coin.symbol] = 1.0 / coin.price;
        }
      }
    }

    const fromRate = rates[this.calcFrom];
    const toRate = rates[this.calcTo];

    if (fromRate && toRate && Number.isFinite(this.calcAmount)) {
      const usdAmount = this.calcAmount / fromRate;
      this.calcResult.set(usdAmount * toRate);
    } else {
      this.calcResult.set(null);
    }
  }
}
