import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DisclaimerModalComponent } from '../../shared/components/disclaimer-modal/disclaimer-modal.component';
import { LocaleSwitcherComponent } from '../../shared/components/locale-switcher/locale-switcher.component';
import { StreamStatusComponent } from '../../shared/components/stream-status/stream-status.component';
import { ThemeSwitcherComponent } from '../../shared/components/theme-switcher/theme-switcher.component';
import { DashboardSwitcherComponent } from './dashboard-switcher.component';

@Component({
  selector: 'app-dashboard-shell',
  imports: [
    RouterOutlet,
    DisclaimerModalComponent,
    LocaleSwitcherComponent,
    StreamStatusComponent,
    ThemeSwitcherComponent,
    DashboardSwitcherComponent
  ],
  template: `
    <div class="shell">
      <app-disclaimer-modal />

      <header class="top-dock">
        <div class="brand" aria-label="Horus Eye">
          <span class="brand-eye">𓂀</span>
          <span class="brand-text">
            <span class="brand-name">HORUS<span class="brand-accent">EYE</span></span>
            <span class="brand-sub">GLOBAL SITUATIONAL AWARENESS</span>
          </span>
        </div>
        <div class="dock-divider" aria-hidden="true"></div>
        <app-dashboard-switcher />
        <div class="dock-divider" aria-hidden="true"></div>
        <div class="utility-dock">
          <app-stream-status />
          <app-theme-switcher />
          <app-locale-switcher />
        </div>
      </header>

      <main class="shell-main">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .shell {
      width: 100%;
      height: 100vh;
      position: relative;
      background: var(--bg-base, #050510);
      overflow: hidden;
      transition: background 0.28s ease;
    }
    .top-dock {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 14;
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      gap: 14px;
      padding: 12px 18px;
      background: linear-gradient(180deg, rgba(3, 6, 14, 0.82) 0%, rgba(3, 6, 14, 0.32) 70%, transparent 100%);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      flex-shrink: 0;
    }
    .brand-eye {
      font-size: 26px;
      line-height: 1;
      color: var(--accent-cyan);
      text-shadow: 0 0 14px color-mix(in srgb, var(--accent-cyan) 60%, transparent);
    }
    .brand-text { display: flex; flex-direction: column; gap: 1px; }
    .brand-name {
      font-size: 15px; font-weight: 800; letter-spacing: 2px;
      color: var(--fg-strong); line-height: 1;
    }
    .brand-accent { color: var(--accent-cyan); }
    .brand-sub {
      font-size: 8px; font-weight: 600; letter-spacing: 1.6px;
      color: var(--fg-muted); text-transform: uppercase;
    }
    .dock-divider {
      width: 1px;
      height: 22px;
      background: var(--panel-border, rgba(255, 255, 255, 0.12));
      align-self: center;
    }
    .utility-dock {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-left: auto;
    }
    .shell-main {
      width: 100%;
      height: 100%;
      position: relative;
    }
    @media (max-width: 1100px) {
      .brand-sub { display: none; }
      .dock-divider { display: none; }
      .top-dock { gap: 10px; padding: 10px 14px; }
    }
    @media (max-width: 720px) {
      .top-dock { gap: 8px; padding: 8px 10px; }
      .brand-sub { display: none; }
      .dock-divider { display: none; }
      .utility-dock { gap: 6px; }
    }
  `]
})
export class DashboardShellComponent {}
