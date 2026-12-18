import {
  Directive,
  ElementRef,
  HostListener,
  OnDestroy,
  effect,
  inject,
  input,
  output
} from '@angular/core';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

/**
 * Provides WCAG 2.2 AA dialog focus trapping, Escape dismissal, initial focus,
 * and focus restoration for floating popups and side drawers (UX-03).
 */
@Directive({
  selector: '[appDialogTrap]',
  standalone: true
})
export class DialogTrapDirective implements OnDestroy {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly appDialogTrap = input<boolean>(true);
  readonly escapeClose = output<void>();

  private previousFocus: HTMLElement | null = null;
  private trapped = false;

  constructor() {
    effect(() => {
      const active = this.appDialogTrap();
      if (active && !this.trapped) {
        this.activate();
      } else if (!active && this.trapped) {
        this.deactivate();
      }
    });
  }

  ngOnDestroy(): void {
    this.deactivate();
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.trapped) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.escapeClose.emit();
      return;
    }

    if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }

  private activate(): void {
    if (typeof document === 'undefined') return;
    this.trapped = true;
    if (document.activeElement instanceof HTMLElement) {
      this.previousFocus = document.activeElement;
    }
    queueMicrotask(() => {
      const el = this.hostRef.nativeElement;
      if (!el || !this.trapped) return;
      const focusables = this.getFocusables(el);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        el.focus();
      }
    });
  }

  private deactivate(): void {
    if (!this.trapped) return;
    this.trapped = false;
    const prev = this.previousFocus;
    this.previousFocus = null;
    if (prev && typeof prev.focus === 'function' && prev.isConnected) {
      prev.focus();
    }
  }

  private trapFocus(event: KeyboardEvent): void {
    const el = this.hostRef.nativeElement;
    const focusables = this.getFocusables(el);
    if (focusables.length === 0) {
      event.preventDefault();
      el.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !el.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !el.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  private getFocusables(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      el => el.offsetParent !== null || el.getClientRects().length > 0
    );
  }
}
