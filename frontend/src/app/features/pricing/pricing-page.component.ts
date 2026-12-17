import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlansService } from '../../shared/services/plans.service';
import { LocaleService } from '../../shared/services/locale.service';
import { FeatureMatrixItemDto, PlanDto, PlanId } from '../../shared/models/plans.model';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { SiteHeaderComponent } from '../../shared/ui/site-header/site-header.component';
import { SiteFooterComponent } from '../../shared/ui/site-footer/site-footer.component';
import { UiButtonComponent } from '../../shared/ui/ui-button/ui-button.component';
import { UiBadgeComponent } from '../../shared/ui/ui-badge/ui-badge.component';
import { UiPanelComponent } from '../../shared/ui/ui-panel/ui-panel.component';
import { UiSkeletonComponent } from '../../shared/ui/ui-skeleton/ui-skeleton.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { WaitlistDialogComponent, WaitlistPlanId } from './waitlist-dialog/waitlist-dialog.component';

export type BillingCycle = 'monthly' | 'yearly';

@Component({
  selector: 'app-pricing-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslatePipe,
    SiteHeaderComponent,
    SiteFooterComponent,
    UiButtonComponent,
    UiBadgeComponent,
    UiPanelComponent,
    UiSkeletonComponent,
    ErrorStateComponent,
    WaitlistDialogComponent
  ],
  templateUrl: './pricing-page.component.html',
  styleUrl: './pricing-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PricingPageComponent implements OnInit {
  private readonly plansService = inject(PlansService);
  private readonly locale = inject(LocaleService);

  protected readonly catalog = this.plansService.catalog;
  protected readonly loading = this.plansService.loading;
  protected readonly error = this.plansService.error;
  protected readonly errorStatus = this.plansService.errorStatus;

  protected readonly billing = signal<BillingCycle>('monthly');
  protected readonly waitlistOpen = signal(false);
  protected readonly waitlistPlan = signal<WaitlistPlanId>('PRO');

  protected readonly errorMessage = computed(() => {
    this.locale.locale();
    return this.errorStatus() === 404
      ? this.locale.t('pricing.error.notFound')
      : this.locale.t('pricing.error.unavailable');
  });

  ngOnInit(): void {
    void this.plansService.loadPlans();
  }

  protected setBilling(cycle: BillingCycle): void {
    this.billing.set(cycle);
  }

  protected reload(): void {
    void this.plansService.loadPlans(true);
  }

  protected openWaitlist(planId: PlanId): void {
    if (planId !== 'PRO' && planId !== 'TEAM') return;
    this.waitlistPlan.set(planId);
    this.waitlistOpen.set(true);
  }

  protected closeWaitlist(): void {
    this.waitlistOpen.set(false);
  }

  protected formatPrice(plan: PlanDto, currency: string): string {
    const amount = this.billing() === 'yearly' ? plan.priceYearly : plan.priceMonthly;
    const loc = this.locale.locale() === 'tr' ? 'tr-TR' : 'en-US';
    try {
      return new Intl.NumberFormat(loc, {
        style: 'currency',
        currency: currency || 'TRY',
        maximumFractionDigits: 0
      }).format(amount);
    } catch {
      return `${amount} ${currency}`;
    }
  }

  protected featureLabel(key: string): string {
    const translationKey = `pricing.feature.${key}`;
    const translated = this.locale.t(translationKey);
    return translated === translationKey ? key : translated;
  }

  protected tierFor(item: FeatureMatrixItemDto, planId: PlanId) {
    return item.tiers?.[planId] ?? { included: false, limit: null };
  }
}
