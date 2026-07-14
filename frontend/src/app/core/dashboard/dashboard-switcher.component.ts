import { Component, inject } from '@angular/core';
import { ActiveDashboardService } from './active-dashboard.service';
import { LocaleService } from '../../shared/services/locale.service';
import { Dashboard, DashboardId } from './dashboard.model';
import { TranslatePipe } from '../../shared/i18n/t.pipe';

@Component({
  selector: 'app-dashboard-switcher',
  imports: [TranslatePipe],
  template: `
    <nav class="switcher" role="tablist" aria-label="Dashboard selector">
      @for (d of dashboards; track d.id) {
        <button
          type="button"
          role="tab"
          class="pill"
          [class.active]="d.id === activeId()"
          [class.preview]="d.status === 'coming-soon'"
          [style.--accent]="d.accentColor"
          [attr.aria-selected]="d.id === activeId()"
          [title]="tooltip(d)"
          (click)="onSelect(d.id)"
        >
          <span class="icon" aria-hidden="true">{{ d.icon }}</span>
          <span class="label">{{ nameKey(d) | t }}</span>
          @if (d.status === 'coming-soon') {
            <span class="badge">{{ 'nav.dashboard.comingSoonBadge' | t }}</span>
          }
        </button>
      }
    </nav>
  `,
  styles: [`
    .switcher {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px;
      background: var(--panel-bg, rgba(10, 15, 30, 0.78));
      backdrop-filter: blur(18px);
      border: 1px solid var(--panel-border, rgba(255, 255, 255, 0.09));
      border-radius: 12px;
      box-shadow: var(--panel-shadow, 0 8px 32px rgba(0, 0, 0, 0.4));
      transition: background 0.28s, border-color 0.28s;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border: 1px solid transparent;
      border-radius: 8px;
      background: transparent;
      color: var(--fg-base, #cbd5e1);
      font-size: 12.5px;
      font-weight: 500;
      letter-spacing: 0.02em;
      cursor: pointer;
      transition: all 0.18s ease;
      position: relative;
      white-space: nowrap;
    }
    .pill:hover {
      background: rgba(255, 255, 255, 0.04);
      color: var(--fg-strong, #fff);
    }
    .pill.active {
      background: color-mix(in srgb, var(--accent, #0ea5e9) 14%, transparent);
      border-color: color-mix(in srgb, var(--accent, #0ea5e9) 40%, transparent);
      color: var(--fg-strong, #fff);
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent, #0ea5e9) 25%, transparent),
                  inset 0 0 12px color-mix(in srgb, var(--accent, #0ea5e9) 10%, transparent);
    }
    .pill.active .icon { filter: drop-shadow(0 0 6px var(--accent, #0ea5e9)); }
    .pill.preview {
      opacity: 0.72;
    }
    .pill.preview:hover { opacity: 1; }
    .icon {
      font-size: 14px;
      line-height: 1;
    }
    .label {
      font-size: 12.5px;
    }
    .badge {
      margin-left: 4px;
      font-size: 9px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 2px 5px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.08);
      color: var(--fg-muted, #64748b);
    }
    @media (max-width: 1100px) {
      .pill .label { font-size: 11px; }
      .pill { padding: 6px 10px; }
      .badge { display: none; }
    }
    @media (max-width: 720px) {
      .pill .label { display: none; }
      .pill .badge { display: none; }
      .pill { padding: 7px 9px; }
    }
  `]
})
export class DashboardSwitcherComponent {
  private readonly activeDashboard = inject(ActiveDashboardService);
  private readonly localeService = inject(LocaleService);

  readonly dashboards = this.activeDashboard.all;
  readonly activeId = this.activeDashboard.activeId;

  nameKey(d: Dashboard): string {
    return `nav.dashboard.${d.id}.name`;
  }

  tooltip(d: Dashboard): string {
    const name = this.localeService.t(`nav.dashboard.${d.id}.name`);
    const tagline = this.localeService.t(`nav.dashboard.${d.id}.tagline`);
    return `${name} — ${tagline}`;
  }

  onSelect(id: DashboardId): void {
    this.activeDashboard.navigateTo(id);
  }
}
