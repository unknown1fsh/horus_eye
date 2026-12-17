import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type UiBadgeVariant = 'LIVE' | 'DAILY' | 'STATIC' | 'STALE' | 'PRO' | 'SOON' | 'NEUTRAL';

@Component({
  selector: 'app-ui-badge',
  standalone: true,
  templateUrl: './ui-badge.component.html',
  styleUrl: './ui-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiBadgeComponent {
  readonly variant = input<UiBadgeVariant>('NEUTRAL');
  readonly label = input<string | null>(null);
  readonly tooltip = input<string | null>(null);
  readonly pulse = input<boolean>(false);
}
