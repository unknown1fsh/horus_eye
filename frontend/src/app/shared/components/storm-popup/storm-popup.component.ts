import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { StormItem } from '../../models/storm.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-storm-popup',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './storm-popup.component.html',
  styleUrl: './storm-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StormPopupComponent {
  readonly event = input<StormItem | null>(null);
  readonly close = output<void>();
}
