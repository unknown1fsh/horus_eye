import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EntitlementService } from '../../services/entitlement.service';
import { TranslatePipe } from '../../i18n/t.pipe';

@Component({
  selector: 'app-plan-gate',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './plan-gate.component.html',
  styleUrl: './plan-gate.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlanGateComponent {
  private readonly entitlements = inject(EntitlementService);

  readonly feature = input.required<string>();
  readonly label = input<string | null>(null);
  readonly variant = input<'compact' | 'card'>('compact');

  protected readonly allowed = computed(() => this.entitlements.hasFeature(this.feature()));
}
