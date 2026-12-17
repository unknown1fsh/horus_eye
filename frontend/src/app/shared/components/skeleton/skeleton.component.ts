import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type SkeletonShape = 'bar' | 'chip' | 'block' | 'circle';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  templateUrl: './skeleton.component.html',
  styleUrl: './skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SkeletonComponent {
  readonly shape = input<SkeletonShape>('bar');
  readonly width = input<string | null>(null);
  readonly height = input<string | null>(null);
}
