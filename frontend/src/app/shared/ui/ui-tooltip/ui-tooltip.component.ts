import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

let tooltipCounter = 0;

@Component({
  selector: 'app-ui-tooltip',
  standalone: true,
  templateUrl: './ui-tooltip.component.html',
  styleUrl: './ui-tooltip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiTooltipComponent {
  readonly text = input.required<string>();
  readonly placement = input<'top' | 'bottom'>('bottom');

  protected readonly tooltipId = `horus-tooltip-${++tooltipCounter}`;
  protected readonly visible = signal(false);

  protected show(): void {
    this.visible.set(true);
  }

  protected hide(): void {
    this.visible.set(false);
  }
}
