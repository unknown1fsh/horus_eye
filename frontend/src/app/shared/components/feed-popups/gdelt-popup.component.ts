import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { GdeltEvent } from '../../models/gdelt.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-gdelt-popup',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './gdelt-popup.component.html',
  styleUrl: './gdelt-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GdeltPopupComponent {
  readonly event = input<GdeltEvent | null>(null);
  readonly close = output<void>();

  protected readonly toneClass = computed<'negative' | 'neutral' | 'positive'>(() => {
    const ev = this.event();
    if (!ev) return 'neutral';
    if (ev.tone <= -3) return 'negative';
    if (ev.tone >= 3) return 'positive';
    return 'neutral';
  });
}
