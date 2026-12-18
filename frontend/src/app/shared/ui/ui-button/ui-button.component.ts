import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type UiButtonVariant = 'primary' | 'ghost' | 'gold' | 'danger';
export type UiButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'button[appUiButton], a[appUiButton]',
  standalone: true,
  templateUrl: './ui-button.component.html',
  styleUrl: './ui-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-btn',
    '[class.variant-primary]': 'variant() === "primary"',
    '[class.variant-ghost]': 'variant() === "ghost"',
    '[class.variant-gold]': 'variant() === "gold"',
    '[class.variant-danger]': 'variant() === "danger"',
    '[class.size-sm]': 'size() === "sm"',
    '[class.size-md]': 'size() === "md"',
    '[class.size-lg]': 'size() === "lg"',
    '[class.full-width]': 'fullWidth()'
  }
})
export class UiButtonComponent {
  readonly variant = input<UiButtonVariant>('primary');
  readonly size = input<UiButtonSize>('md');
  readonly fullWidth = input<boolean>(false);
}
