import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { LayerStateService } from '../../services/layer-state.service';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { LayerId, layerName } from '../../models/layer.model';
import { SkeletonComponent } from '../skeleton/skeleton.component';
import { PlanGateComponent } from '../../ui/plan-gate/plan-gate.component';
import { UiButtonComponent } from '../../ui/ui-button/ui-button.component';
import { ActiveDashboardService } from '../../../core/dashboard/active-dashboard.service';
import type { DashboardId } from '../../../core/dashboard/dashboard.model';

@Component({
  selector: 'app-layer-panel',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslatePipe, SkeletonComponent, PlanGateComponent, UiButtonComponent],
  templateUrl: './layer-panel.component.html',
  styleUrl: './layer-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayerPanelComponent implements OnInit, OnDestroy {
  private readonly layerState = inject(LayerStateService);
  private readonly localeService = inject(LocaleService);
  private readonly activeDashboard = inject(ActiveDashboardService);

  readonly dashboardId = input<DashboardId | null>(null);
  readonly embedded = input<boolean>(false);

  protected readonly currentTime = signal(Date.now());
  private timeIntervalId: ReturnType<typeof setInterval> | null = null;

  private readonly scope = computed<DashboardId>(
    () => this.dashboardId() ?? this.activeDashboard.activeId()
  );

  readonly definitions = computed(() => this.layerState.definitionsFor(this.scope()));
  readonly totalLayers = computed(() => this.definitions().length);
  readonly state = this.layerState.state;
  readonly enabledCount = computed(() => this.layerState.enabledLayersFor(this.scope()).length);

  // Start collapsed on narrow viewports so the 3D globe stays clear (UX-04)
  readonly collapsed = signal(
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );

  ngOnInit(): void {
    if (this.embedded()) {
      this.collapsed.set(false);
    }
    this.timeIntervalId = setInterval(() => {
      this.currentTime.set(Date.now());
    }, 5000);
  }

  ngOnDestroy(): void {
    if (this.timeIntervalId) {
      clearInterval(this.timeIntervalId);
    }
  }

  layerLabel(id: LayerId): string {
    const def = this.definitions().find(d => d.id === id);
    return def ? layerName(def, this.localeService.locale()) : id;
  }

  onToggle(id: LayerId): void {
    this.layerState.toggle(id);
  }

  onOpacity(id: LayerId, event: Event): void {
    const raw = (event.target as HTMLInputElement).valueAsNumber;
    this.layerState.setOpacity(id, raw / 100);
  }

  onReset(): void {
    this.layerState.resetDefaults();
  }

  onExportLayers(): void {
    const state = this.state();
    const rows = ['layer,enabled,opacity,count'];
    for (const def of this.definitions()) {
      const s = state[def.id];
      rows.push(`${def.id},${s.enabled},${s.opacity},${s.count ?? ''}`);
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'horus-eye-world-layers.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  relativeTime(ts: number): string {
    const diffSec = Math.floor((this.currentTime() - ts) / 1000);
    const t = (k: string) => this.localeService.t(k);
    if (diffSec < 5) return t('panel.layers.now');
    if (diffSec < 60) return `${diffSec}${t('panel.layers.secondsAgo')}`;
    const min = Math.floor(diffSec / 60);
    if (min < 60) return `${min}${t('panel.layers.minutesAgo')}`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}${t('panel.layers.hoursAgo')}`;
    return `${Math.floor(hr / 24)}${t('panel.layers.daysAgo')}`;
  }
}
