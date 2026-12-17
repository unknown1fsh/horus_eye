import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { WildfireItem } from '../../models/wildfire.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-wildfire-popup',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './wildfire-popup.component.html',
  styleUrl: './wildfire-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WildfirePopupComponent {
  readonly event = input<WildfireItem | null>(null);
  readonly close = output<void>();
}
