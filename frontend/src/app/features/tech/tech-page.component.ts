import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { EnterpriseDataService } from '../../shared/services/enterprise-data.service';
import { LocaleService } from '../../shared/services/locale.service';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { VulnerabilityItem } from '../../shared/models/enterprise-dashboard.model';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { UiPanelComponent } from '../../shared/ui/ui-panel/ui-panel.component';
import { UiButtonComponent } from '../../shared/ui/ui-button/ui-button.component';
import { PlanGateComponent } from '../../shared/ui/plan-gate/plan-gate.component';
import { DataQualityBadgeComponent } from '../../shared/ui/data-quality-badge/data-quality-badge.component';
import { StaleBannerComponent } from '../../shared/ui/stale-banner/stale-banner.component';
import { formatRelativeTimestamp } from '../../shared/utils/dashboard-format.util';

@Component({
  selector: 'app-tech-page',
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
    StaleBannerComponent
  ],
  templateUrl: './tech-page.component.html',
  styleUrl: './tech-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TechPageComponent implements OnInit, OnDestroy {
  protected readonly dataService = inject(EnterpriseDataService);
  private readonly localeService = inject(LocaleService);

  protected readonly locale = this.localeService.locale;
  protected readonly numberLocale = computed(() => (this.locale() === 'tr' ? 'tr' : 'en-US'));
  protected readonly data = this.dataService.techData;
  protected readonly isLoading = computed(() => this.dataService.loading().tech);
  protected readonly errorKey = computed(() => this.dataService.error().tech);
  protected readonly lastUpdated = computed(() => this.dataService.lastUpdated().tech);

  protected readonly kpis = computed(() => {
    const d = this.data();
    const outages = d?.outages ?? [];
    const operational = outages.filter(o => this.statusTone(o.status) === 'operational').length;
    const vulns = d?.vulnerabilities ?? [];
    const criticalCves = vulns.filter(v => this.severityTone(v.severity) === 'critical').length;
    const models = d?.aiModels ?? [];
    const topModel = models.reduce<(typeof models)[number] | null>(
      (best, cur) => (!best || cur.mmlu > best.mmlu ? cur : best),
      null
    );

    return {
      operational,
      totalServices: outages.length,
      cveCount: vulns.length,
      criticalCves,
      modelsCount: models.length,
      topModel
    };
  });

  private pollSub: Subscription | null = null;

  ngOnInit(): void {
    this.pollSub = this.dataService.startPolling('tech', 60000);
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }

  async refreshData(): Promise<void> {
    await this.dataService.fetchTech();
  }

  protected statusTone(status: string): 'operational' | 'degraded' | 'outage' {
    const s = status.toLowerCase();
    if (s.includes('major') || s.includes('outage')) return 'outage';
    if (s.includes('degraded') || s.includes('partial') || s.includes('maintenance')) {
      return 'degraded';
    }
    return 'operational';
  }

  protected statusLabelKey(status: string): string {
    return `tech.status.${this.statusTone(status)}`;
  }

  protected severityTone(severity: string): 'critical' | 'high' | 'medium' | 'low' {
    const s = (severity || '').toLowerCase();
    if (s.includes('crit')) return 'critical';
    if (s.includes('high')) return 'high';
    if (s.includes('med')) return 'medium';
    return 'low';
  }

  protected severityLabelKey(severity: string): string {
    return `tech.cve.severity.${this.severityTone(severity)}`;
  }

  protected cveRelativeTime(v: VulnerabilityItem): string | null {
    return formatRelativeTimestamp(v.publishedAt ?? v.timestamp, this.locale());
  }

  protected exportCsv(): void {
    const d = this.data();
    if (!d) return;
    const rows: string[] = ['section,name,metric,status'];
    for (const o of d.outages ?? []) {
      rows.push(`cloud,"${o.service}",,"${o.status}"`);
    }
    for (const v of d.vulnerabilities ?? []) {
      rows.push(`cve,"${v.id}",${v.score ?? ''},"${v.severity}"`);
    }
    for (const m of d.aiModels ?? []) {
      rows.push(`ai,"${m.name}",${m.mmlu},latency:${m.latency}s`);
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'horus-eye-tech.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
}
