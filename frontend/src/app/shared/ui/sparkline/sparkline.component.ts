import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type SparklineTone = 'up' | 'down' | 'gold' | 'lapis';

@Component({
  selector: 'app-sparkline',
  standalone: true,
  templateUrl: './sparkline.component.html',
  styleUrl: './sparkline.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SparklineComponent {
  readonly points = input<readonly number[] | null | undefined>(null);
  readonly tone = input<SparklineTone>('lapis');
  readonly label = input<string>('');
  readonly compact = input<boolean>(false);

  protected readonly pathData = computed(() => {
    const pts = this.points();
    if (!pts || pts.length < 2) return null;
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const range = max - min;
    // Flat constant series (e.g. daily forex spot copied 11x) carries no intraday trend.
    if (range === 0) return null;

    let d = `M 0 ${26 - ((pts[0] - min) / range) * 20}`;
    for (let i = 1; i < pts.length; i++) {
      const x = (i / (pts.length - 1)) * 100;
      const y = 26 - ((pts[i] - min) / range) * 20;
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  });
}
