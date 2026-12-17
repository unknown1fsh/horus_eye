import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { EnterpriseDataService } from '../../shared/services/enterprise-data.service';
import { LocaleService } from '../../shared/services/locale.service';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { CommodityPriceItem, SupplyChainAlertItem } from '../../shared/models/enterprise-dashboard.model';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { UiPanelComponent } from '../../shared/ui/ui-panel/ui-panel.component';
import { UiButtonComponent } from '../../shared/ui/ui-button/ui-button.component';
import { PlanGateComponent } from '../../shared/ui/plan-gate/plan-gate.component';
import { DataQualityBadgeComponent } from '../../shared/ui/data-quality-badge/data-quality-badge.component';
import { SparklineComponent } from '../../shared/ui/sparkline/sparkline.component';
import { StaleBannerComponent } from '../../shared/ui/stale-banner/stale-banner.component';
import {
  ChangeDisplay,
  formatChangePercent,
  formatRelativeTimestamp
} from '../../shared/utils/dashboard-format.util';

@Component({
  selector: 'app-commodity-page',
  standalone: true,
  imports: [
    DecimalPipe,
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
  templateUrl: './commodity-page.component.html',
  styleUrl: './commodity-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommodityPageComponent implements OnInit, OnDestroy {
  protected readonly dataService = inject(EnterpriseDataService);
  private readonly localeService = inject(LocaleService);

  protected readonly locale = this.localeService.locale;
  protected readonly numberLocale = computed(() => (this.locale() === 'tr' ? 'tr' : 'en-US'));
  protected readonly data = this.dataService.commodityData;
  protected readonly isLoading = computed(() => this.dataService.loading().commodity);
  protected readonly errorKey = computed(() => this.dataService.error().commodity);
  protected readonly lastUpdated = computed(() => this.dataService.lastUpdated().commodity);

  protected readonly energyItems = computed<readonly CommodityPriceItem[]>(() => {
    const list = this.data()?.prices ?? [];
    return list.filter(
      item =>
        item.name.includes('Crude') ||
        item.name.includes('Gas') ||
        item.name.includes('Coal')
    );
  });

  protected readonly metalItems = computed<readonly CommodityPriceItem[]>(() => {
    const list = this.data()?.prices ?? [];
    return list.filter(
      item =>
        item.name.includes('Gold') ||
        item.name.includes('Silver') ||
        item.name.includes('Copper') ||
        item.name.includes('Platinum') ||
        item.name.includes('Palladium') ||
        item.name.includes('Lithium')
    );
  });

  protected readonly agricultureItems = computed<readonly CommodityPriceItem[]>(() => {
    const list = this.data()?.prices ?? [];
    return list.filter(
      item =>
        item.name.includes('Wheat') ||
        item.name.includes('Soybeans') ||
        item.name.includes('Corn') ||
        item.name.includes('Coffee')
    );
  });

  protected readonly kpis = computed(() => {
    const d = this.data();
    const prices = d?.prices ?? [];
    const gold = prices.find(p => p.name.toLowerCase().includes('gold')) ?? null;
    const brent = prices.find(p => p.name.toLowerCase().includes('brent')) ?? null;
    const lanes = d?.shippingBottlenecks ?? [];
    const highRiskCount = lanes.filter(l => {
      const r = l.risk.toLowerCase();
      return r === 'critical' || r === 'high';
    }).length;
    return {
      trackedCount: prices.length,
      gold,
      brent,
      highRiskCount,
      totalLanes: lanes.length
    };
  });

  private pollSub: Subscription | null = null;

  ngOnInit(): void {
    this.pollSub = this.dataService.startPolling('commodity', 30000);
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }

  async refreshData(): Promise<void> {
    await this.dataService.fetchCommodity();
  }

  protected formatChange(val: number | null | undefined): ChangeDisplay {
    return formatChangePercent(val, this.locale());
  }

  protected riskTone(risk: string): 'critical' | 'high' | 'medium' | 'low' {
    const r = risk.toLowerCase();
    if (r === 'critical') return 'critical';
    if (r === 'high') return 'high';
    if (r === 'medium') return 'medium';
    return 'low';
  }

  protected riskLabelKey(risk: string): string {
    return `commodity.risk.${this.riskTone(risk)}`;
  }

  protected delayProgress(days: number): number {
    return Math.min(100, Math.max(8, days * 7));
  }

  protected alertRelativeTime(alert: SupplyChainAlertItem): string | null {
    return formatRelativeTimestamp(alert.publishedAt ?? alert.timestamp, this.locale());
  }

  protected exportCsv(): void {
    const d = this.data();
    if (!d) return;
    const rows: string[] = ['name,price,unit,change24h'];
    for (const item of d.prices ?? []) {
      rows.push(`"${item.name}",${item.price},"${item.unit}",${item.change24h ?? ''}`);
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'horus-eye-commodity.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
}
