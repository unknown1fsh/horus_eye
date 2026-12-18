import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { UiButtonComponent } from '../ui-button/ui-button.component';
import { formatTimeHHMM } from '../../utils/dashboard-format.util';

@Component({
  selector: 'app-stale-banner',
  standalone: true,
  imports: [TranslatePipe, UiButtonComponent],
  templateUrl: './stale-banner.component.html',
  styleUrl: './stale-banner.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StaleBannerComponent {
  private readonly localeService = inject(LocaleService);

  readonly lastUpdatedMs = input<number | null>(null);
  readonly loading = input<boolean>(false);
  readonly retry = output<void>();

  protected readonly message = computed(() => {
    const loc = this.localeService.locale();
    const time = formatTimeHHMM(this.lastUpdatedMs(), loc);
    if (time) {
      return this.localeService.t('dashboard.connectionIssueWithTime').replace('{time}', time);
    }
    return this.localeService.t('dashboard.connectionIssue');
  });
}
