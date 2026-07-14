import { Component } from '@angular/core';
import { MatrixRainComponent } from '../matrix-rain/matrix-rain.component';

/**
 * Purely decorative cinematic frame that sits behind the interactive HUD.
 * Corner brackets, faint engineering grid, scanline sweep and vignette give
 * the "command center" feel. Never intercepts pointer events.
 */
@Component({
  selector: 'app-hud-overlay',
  standalone: true,
  imports: [MatrixRainComponent],
  template: `
    <div class="hud" aria-hidden="true">
      <div class="hud-rain"><app-matrix-rain [opacity]="0.05" /></div>
      <div class="hud-grid"></div>
      <div class="hud-vignette"></div>
      <div class="hud-scanline"></div>

      <span class="bracket tl"></span>
      <span class="bracket tr"></span>
      <span class="bracket bl"></span>
      <span class="bracket br"></span>
    </div>
  `,
  styles: [`
    .hud {
      position: absolute;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      overflow: hidden;
    }
    .hud-rain { position: absolute; inset: 0; opacity: 0.6; }

    .hud-grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(14, 165, 233, 0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(14, 165, 233, 0.05) 1px, transparent 1px);
      background-size: 48px 48px;
      mask-image: radial-gradient(circle at center, transparent 30%, #000 95%);
      -webkit-mask-image: radial-gradient(circle at center, transparent 30%, #000 95%);
    }

    .hud-vignette {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 45%, transparent 40%, rgba(2, 4, 10, 0.55) 100%);
    }

    .hud-scanline {
      position: absolute;
      left: 0;
      right: 0;
      height: 140px;
      background: linear-gradient(180deg, transparent, rgba(14, 165, 233, 0.07), transparent);
      animation: sweep 9s linear infinite;
    }
    @keyframes sweep {
      0%   { transform: translateY(-160px); }
      100% { transform: translateY(100vh); }
    }

    .bracket {
      position: absolute;
      width: 42px;
      height: 42px;
      border: 1px solid rgba(14, 165, 233, 0.35);
    }
    .bracket.tl { top: 64px;    left: 14px;  border-right: 0; border-bottom: 0; }
    .bracket.tr { top: 64px;    right: 14px; border-left: 0;  border-bottom: 0; }
    .bracket.bl { bottom: 50px; left: 14px;  border-right: 0; border-top: 0; }
    .bracket.br { bottom: 50px; right: 14px; border-left: 0;  border-top: 0; }

    @media (prefers-reduced-motion: reduce) {
      .hud-scanline { animation: none; display: none; }
    }
  `]
})
export class HudOverlayComponent {}
