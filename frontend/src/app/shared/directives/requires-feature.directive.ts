import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { EntitlementService } from '../services/entitlement.service';

/**
 * Structural directive that renders its host template only when the current
 * user's entitlements include the requested feature key.
 *
 * Usage: `<button *appRequires="'export'">Export CSV</button>`
 */
@Directive({
  selector: '[appRequires]',
  standalone: true
})
export class RequiresFeatureDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly entitlements = inject(EntitlementService);

  readonly appRequires = input.required<string>();
  readonly appRequiresElse = input<TemplateRef<unknown> | null>(null);

  private currentState: boolean | null = null;

  constructor() {
    effect(() => {
      const key = this.appRequires();
      const allowed = this.entitlements.hasFeature(key);
      const fallbackTpl = this.appRequiresElse();

      if (this.currentState === allowed) return;
      this.currentState = allowed;
      this.viewContainer.clear();

      if (allowed) {
        this.viewContainer.createEmbeddedView(this.templateRef);
      } else if (fallbackTpl) {
        this.viewContainer.createEmbeddedView(fallbackTpl);
      }
    });
  }
}
