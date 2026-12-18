import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type HorusLogoSize = 'sm' | 'md' | 'lg' | 'hero';

@Component({
  selector: 'app-horus-logo',
  standalone: true,
  templateUrl: './horus-logo.component.html',
  styleUrl: './horus-logo.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HorusLogoComponent {
  readonly size = input<HorusLogoSize>('md');
  readonly showWordmark = input<boolean>(false);
  readonly subtitle = input<string | null>(null);
  readonly decorative = input<boolean>(false);
}
