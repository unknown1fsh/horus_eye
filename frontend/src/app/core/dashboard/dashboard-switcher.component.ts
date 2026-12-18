import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActiveDashboardService } from './active-dashboard.service';
import { LocaleService } from '../../shared/services/locale.service';
import { Dashboard, DashboardId } from './dashboard.model';
import { TranslatePipe } from '../../shared/i18n/t.pipe';

@Component({
  selector: 'app-dashboard-switcher',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './dashboard-switcher.component.html',
  styleUrl: './dashboard-switcher.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardSwitcherComponent {
  private readonly activeDashboard = inject(ActiveDashboardService);
  private readonly localeService = inject(LocaleService);

  protected readonly dashboards = this.activeDashboard.all;
  protected readonly activeId = this.activeDashboard.activeId;

  protected nameKey(d: Dashboard): string {
    return `nav.dashboard.${d.id}.name`;
  }

  protected tooltip(d: Dashboard): string {
    const name = this.localeService.t(`nav.dashboard.${d.id}.name`);
    const tagline = this.localeService.t(`nav.dashboard.${d.id}.tagline`);
    return `${name} — ${tagline}`;
  }

  protected onSelect(id: DashboardId): void {
    this.activeDashboard.navigateTo(id);
  }
}
