import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { IssPosition } from '../../models/iss.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-iss-popup',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './iss-popup.component.html',
  styleUrl: './iss-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IssPopupComponent {
  readonly event = input<IssPosition | null>(null);
  readonly close = output<void>();
}
