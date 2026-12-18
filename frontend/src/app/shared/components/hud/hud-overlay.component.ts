import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Refined celestial frame behind the interactive 3D globe HUD.
 * Replaces the previous matrix-rain/scanline cyberpunk overlay with subtle
 * gold corner reticles and a gentle vignette that never intercepts pointer events.
 */
@Component({
  selector: 'app-hud-overlay',
  standalone: true,
  templateUrl: './hud-overlay.component.html',
  styleUrl: './hud-overlay.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HudOverlayComponent {}
