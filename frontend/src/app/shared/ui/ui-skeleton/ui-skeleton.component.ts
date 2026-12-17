import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type UiSkeletonVariant = 'line' | 'card' | 'pill' | 'circle';

@Component({
  selector: 'app-ui-skeleton',
  standalone: true,
  templateUrl: './ui-skeleton.component.html',
  styleUrl: './ui-skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiSkeletonComponent {
  readonly variant = input<UiSkeletonVariant>('line');
  readonly width = input<string | null>(null);
  readonly height = input<string | null>(null);
}
