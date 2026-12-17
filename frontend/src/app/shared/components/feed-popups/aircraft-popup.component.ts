import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { AircraftItem } from '../../models/aircraft.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-aircraft-popup',
  standalone: true,
  imports: [DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './aircraft-popup.component.html',
  styleUrl: './aircraft-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AircraftPopupComponent {
  readonly event = input<AircraftItem | null>(null);
  readonly close = output<void>();
}
