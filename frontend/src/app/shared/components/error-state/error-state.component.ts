import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../i18n/t.pipe';
import { UiButtonComponent } from '../../ui/ui-button/ui-button.component';

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [TranslatePipe, UiButtonComponent],
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorStateComponent {
  readonly title = input<string | null>(null);
  readonly message = input<string | null>(null);
  readonly retry = output<void>();
}
