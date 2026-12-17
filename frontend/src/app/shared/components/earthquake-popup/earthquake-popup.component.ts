import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { EarthquakeItem } from '../../models/earthquake.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { DialogTrapDirective } from '../../directives/dialog-trap.directive';

@Component({
  selector: 'app-earthquake-popup',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslatePipe, DialogTrapDirective],
  templateUrl: './earthquake-popup.component.html',
  styleUrl: './earthquake-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EarthquakePopupComponent {
  readonly event = input<EarthquakeItem | null>(null);
  readonly close = output<void>();

  protected magnitudeTone(mag: number): 'critical' | 'high' | 'medium' {
    if (mag >= 6) return 'critical';
    if (mag >= 4.5) return 'high';
    return 'medium';
  }
}
