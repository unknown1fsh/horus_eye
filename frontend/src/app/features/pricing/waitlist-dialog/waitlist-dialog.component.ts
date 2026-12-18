import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PlansService } from '../../../shared/services/plans.service';
import { LocaleService } from '../../../shared/services/locale.service';
import { PlanId, WaitlistSubmitOutcome } from '../../../shared/models/plans.model';
import { TranslatePipe } from '../../../shared/i18n/t.pipe';
import { UiModalComponent } from '../../../shared/ui/ui-modal/ui-modal.component';
import { UiButtonComponent } from '../../../shared/ui/ui-button/ui-button.component';

export type WaitlistPlanId = Extract<PlanId, 'PRO' | 'TEAM'>;

@Component({
  selector: 'app-waitlist-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, UiModalComponent, UiButtonComponent],
  templateUrl: './waitlist-dialog.component.html',
  styleUrl: './waitlist-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WaitlistDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly plansService = inject(PlansService);
  private readonly locale = inject(LocaleService);

  readonly open = input<boolean>(false);
  readonly plan = input<WaitlistPlanId>('PRO');
  readonly closed = output<void>();

  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly outcome = signal<WaitlistSubmitOutcome | null>(null);
  private readonly successTitle = viewChild<ElementRef<HTMLElement>>('successTitle');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    consent: [false, [Validators.requiredTrue]]
  });

  protected readonly modalTitle = computed(() => {
    this.locale.locale();
    return this.locale.t(`waitlist.title.${this.plan()}`);
  });

  protected readonly serverErrorMessage = computed(() => {
    this.locale.locale();
    const res = this.outcome();
    if (!res || res.kind === 'accepted') return null;

    switch (res.kind) {
      case 'validation_error':
        return this.locale.t('waitlist.errorValidation');
      case 'rate_limited':
        if (res.retryAfterSeconds != null) {
          return this.locale
            .t('waitlist.errorRateLimitSeconds')
            .replace('{seconds}', String(res.retryAfterSeconds));
        }
        return this.locale.t('waitlist.errorRateLimit');
      default:
        return this.locale.t('waitlist.errorUnavailable');
    }
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        this.resetState();
      }
    });
  }

  protected get emailControl() {
    return this.form.controls.email;
  }

  protected get consentControl() {
    return this.form.controls.consent;
  }

  protected emailErrorKey(): string | null {
    const ctrl = this.emailControl;
    if (!ctrl.invalid || (!ctrl.touched && !this.submitted())) return null;
    if (ctrl.hasError('required')) return 'waitlist.emailErrorRequired';
    if (ctrl.hasError('maxlength')) return 'waitlist.emailErrorMax';
    if (ctrl.hasError('email')) return 'waitlist.emailErrorInvalid';
    return 'waitlist.emailErrorInvalid';
  }

  protected showConsentError(): boolean {
    const ctrl = this.consentControl;
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }

  protected async onSubmit(): Promise<void> {
    this.submitted.set(true);
    this.outcome.set(null);

    const trimmed = this.emailControl.value.trim();
    if (trimmed !== this.emailControl.value) {
      this.emailControl.setValue(trimmed);
    }

    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    try {
      const result = await this.plansService.joinWaitlist({
        email: trimmed.toLowerCase(),
        plan: this.plan(),
        locale: this.locale.locale(),
        consent: true
      });
      this.outcome.set(result);
      if (result.kind === 'accepted') {
        queueMicrotask(() => this.successTitle()?.nativeElement.focus());
      }
    } finally {
      this.submitting.set(false);
    }
  }

  protected handleClose(): void {
    this.closed.emit();
  }

  private resetState(): void {
    this.form.reset({ email: '', consent: false });
    this.submitted.set(false);
    this.submitting.set(false);
    this.outcome.set(null);
  }
}
