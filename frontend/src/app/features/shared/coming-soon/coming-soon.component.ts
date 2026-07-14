import { Component, computed, inject, input } from '@angular/core';
import { Dashboard } from '../../../core/dashboard/dashboard.model';
import { LocaleService } from '../../../shared/services/locale.service';
import { TranslatePipe } from '../../../shared/i18n/t.pipe';

@Component({
  selector: 'app-coming-soon',
  imports: [TranslatePipe],
  template: `
    <section class="hero" [style.--accent]="dashboard().accentColor">
      <div class="ring" aria-hidden="true">
        <div class="ring-inner">
          <span class="ring-icon">{{ dashboard().icon }}</span>
        </div>
      </div>

      <div class="hero-text">
        <span class="eyebrow">{{ 'nav.dashboard.comingSoonEyebrow' | t }}</span>
        <h1 class="title">{{ nameKey() | t }}</h1>
        <p class="tagline">{{ taglineKey() | t }}</p>
      </div>

      <ul class="features">
        @for (f of features(); track f) {
          <li class="feature">
            <span class="bullet" aria-hidden="true">▸</span>
            <span class="feature-text">{{ f }}</span>
          </li>
        }
      </ul>

      <div class="footer">
        <span class="status-dot" aria-hidden="true"></span>
        <span class="status-text">{{ 'nav.dashboard.comingSoonStatus' | t }}</span>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
    .hero {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 28px;
      padding: 32px;
      background:
        radial-gradient(ellipse at top, color-mix(in srgb, var(--accent, #0ea5e9) 12%, transparent), transparent 55%),
        radial-gradient(ellipse at bottom, color-mix(in srgb, var(--accent, #0ea5e9) 6%, transparent), transparent 60%),
        var(--bg-base, #070a13);
      color: var(--fg-base, #cbd5e1);
      transition: background 0.28s ease;
    }
    .ring {
      width: 160px;
      height: 160px;
      border-radius: 50%;
      border: 1px dashed color-mix(in srgb, var(--accent, #0ea5e9) 50%, transparent);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: spin 28s linear infinite;
      position: relative;
    }
    .ring::before, .ring::after {
      content: '';
      position: absolute;
      inset: -14px;
      border-radius: 50%;
      border: 1px solid color-mix(in srgb, var(--accent, #0ea5e9) 18%, transparent);
    }
    .ring::after {
      inset: -28px;
      border-color: color-mix(in srgb, var(--accent, #0ea5e9) 10%, transparent);
    }
    .ring-inner {
      width: 110px;
      height: 110px;
      border-radius: 50%;
      background: color-mix(in srgb, var(--accent, #0ea5e9) 14%, var(--bg-elev-2, rgba(30, 41, 59, 0.95)));
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 28px color-mix(in srgb, var(--accent, #0ea5e9) 30%, transparent),
                  inset 0 0 28px color-mix(in srgb, var(--accent, #0ea5e9) 18%, transparent);
      animation: spin 28s linear infinite reverse;
    }
    .ring-icon { font-size: 50px; line-height: 1; }
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .hero-text {
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-width: 560px;
    }
    .eyebrow {
      font-size: 11px;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: var(--accent, #0ea5e9);
      font-weight: 600;
    }
    .title {
      font-size: 38px;
      font-weight: 700;
      color: var(--fg-strong, #fff);
      letter-spacing: -0.02em;
      margin: 0;
    }
    .tagline {
      font-size: 15px;
      color: var(--fg-muted, #64748b);
      margin: 0;
      line-height: 1.5;
    }

    .features {
      list-style: none;
      padding: 16px 22px;
      margin: 0;
      max-width: 480px;
      background: var(--panel-bg, rgba(10, 15, 30, 0.78));
      backdrop-filter: blur(18px);
      border: 1px solid var(--panel-border, rgba(255, 255, 255, 0.09));
      border-radius: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .feature {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      font-size: 13px;
      line-height: 1.4;
    }
    .bullet {
      color: var(--accent, #0ea5e9);
      font-weight: 700;
      flex-shrink: 0;
    }
    .feature-text { color: var(--fg-base, #cbd5e1); }

    .footer {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--fg-muted, #64748b);
    }
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--accent, #0ea5e9);
      box-shadow: 0 0 8px var(--accent, #0ea5e9);
      animation: pulse 1.6s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 0.4; transform: scale(0.85); }
      50%      { opacity: 1;   transform: scale(1.15); }
    }

    @media (max-width: 720px) {
      .title { font-size: 28px; }
      .ring { width: 120px; height: 120px; }
      .ring-inner { width: 84px; height: 84px; }
      .ring-icon { font-size: 36px; }
    }
  `]
})
export class ComingSoonComponent {
  private readonly localeService = inject(LocaleService);

  readonly dashboard = input.required<Dashboard>();
  readonly featuresTr = input<readonly string[]>([]);
  readonly featuresEn = input<readonly string[]>([]);

  readonly nameKey = computed(() => `nav.dashboard.${this.dashboard().id}.name`);
  readonly taglineKey = computed(() => `nav.dashboard.${this.dashboard().id}.tagline`);
  readonly features = computed(() =>
    this.localeService.locale() === 'en' ? this.featuresEn() : this.featuresTr()
  );
}
