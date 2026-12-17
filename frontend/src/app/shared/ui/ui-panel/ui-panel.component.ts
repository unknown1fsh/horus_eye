import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type UiPanelAccent = 'none' | 'gold' | 'lapis' | 'danger';

@Component({
  selector: 'app-ui-panel',
  standalone: true,
  templateUrl: './ui-panel.component.html',
  styleUrl: './ui-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiPanelComponent {
  readonly accent = input<UiPanelAccent>('none');
  readonly padded = input<boolean>(true);
  readonly elevated = input<boolean>(false);
}
