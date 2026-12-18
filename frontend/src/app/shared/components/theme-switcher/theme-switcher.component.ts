import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ThemeService } from '../../services/theme.service';
import { TranslatePipe } from '../../i18n/t.pipe';

@Component({
  selector: 'app-theme-switcher',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './theme-switcher.component.html',
  styleUrl: './theme-switcher.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ThemeSwitcherComponent {
  protected readonly theme = inject(ThemeService);
}
