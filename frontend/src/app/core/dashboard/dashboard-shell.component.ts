import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { DisclaimerModalComponent } from '../../shared/components/disclaimer-modal/disclaimer-modal.component';
import { LocaleSwitcherComponent } from '../../shared/components/locale-switcher/locale-switcher.component';
import { StreamStatusComponent } from '../../shared/components/stream-status/stream-status.component';
import { ThemeSwitcherComponent } from '../../shared/components/theme-switcher/theme-switcher.component';
import { HorusLogoComponent } from '../../shared/ui/horus-logo/horus-logo.component';
import { UiButtonComponent } from '../../shared/ui/ui-button/ui-button.component';
import { PlanGateComponent } from '../../shared/ui/plan-gate/plan-gate.component';
import { DashboardSwitcherComponent } from './dashboard-switcher.component';
import { ActiveDashboardService } from './active-dashboard.service';
import { DashboardId } from './dashboard.model';
import { RealtimeStreamService } from '../../shared/services/realtime-stream.service';
import { EntitlementService } from '../../shared/services/entitlement.service';
import { TranslatePipe } from '../../shared/i18n/t.pipe';

@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [
    RouterLink,
    RouterOutlet,
    DisclaimerModalComponent,
    LocaleSwitcherComponent,
    StreamStatusComponent,
    ThemeSwitcherComponent,
    HorusLogoComponent,
    UiButtonComponent,
    PlanGateComponent,
    DashboardSwitcherComponent,
    TranslatePipe
  ],
  templateUrl: './dashboard-shell.component.html',
  styleUrl: './dashboard-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardShellComponent implements OnInit, OnDestroy {
  private readonly realtimeStream = inject(RealtimeStreamService);
  private readonly entitlements = inject(EntitlementService);
  private readonly activeDashboard = inject(ActiveDashboardService);

  protected readonly dashboards = this.activeDashboard.all;
  protected readonly activeId = this.activeDashboard.activeId;
  protected readonly isPaid = this.entitlements.isPaid;

  protected readonly planBadgeKey = computed(() => {
    switch (this.entitlements.plan()) {
      case 'PRO':
        return 'shell.planBadge.pro';
      case 'TEAM':
        return 'shell.planBadge.team';
      default:
        return 'shell.planBadge.free';
    }
  });

  ngOnInit(): void {
    // Own SSE stream lifecycle at shell level so non-World routes show accurate status (UX-02).
    this.realtimeStream.start();
    void this.entitlements.load();
  }

  ngOnDestroy(): void {
    this.realtimeStream.stop();
  }

  protected selectDashboard(id: DashboardId): void {
    this.activeDashboard.navigateTo(id);
  }

  protected onExport(): void {
    // Export action is unlocked when user entitlements include 'export'.
  }
}
