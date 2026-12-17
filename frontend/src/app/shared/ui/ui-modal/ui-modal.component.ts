import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  effect,
  input,
  output,
  viewChild
} from '@angular/core';
import { TranslatePipe } from '../../i18n/t.pipe';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

let modalIdCounter = 0;

@Component({
  selector: 'app-ui-modal',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './ui-modal.component.html',
  styleUrl: './ui-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiModalComponent implements OnDestroy {
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly eyebrow = input<string | null>(null);
  readonly dismissible = input<boolean>(true);
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly closed = output<void>();

  protected readonly titleId = `horus-modal-title-${++modalIdCounter}`;
  private readonly dialogRef = viewChild<ElementRef<HTMLElement>>('dialogPanel');
  private previousFocus: HTMLElement | null = null;
  private previousBodyOverflow: string | null = null;

  constructor() {
    effect(() => {
      if (this.open()) {
        this.onOpen();
      } else {
        this.restoreFocus();
      }
    });
  }

  ngOnDestroy(): void {
    this.restoreFocus();
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (!this.dismissible()) return;
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  protected requestClose(): void {
    if (!this.dismissible()) return;
    this.closed.emit();
  }

  @HostListener('document:keydown', ['$event'])
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.open()) return;

    if (event.key === 'Escape' && this.dismissible()) {
      event.preventDefault();
      this.closed.emit();
      return;
    }

    if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }

  private onOpen(): void {
    if (typeof document === 'undefined') return;
    if (document.activeElement instanceof HTMLElement) {
      this.previousFocus = document.activeElement;
    }
    if (this.previousBodyOverflow === null) {
      this.previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    queueMicrotask(() => {
      const panel = this.dialogRef()?.nativeElement;
      if (!panel) return;
      const focusables = this.getFocusableElements(panel);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        panel.focus();
      }
    });
  }

  private restoreFocus(): void {
    if (this.previousBodyOverflow !== null && typeof document !== 'undefined') {
      document.body.style.overflow = this.previousBodyOverflow;
      this.previousBodyOverflow = null;
    }
    const prev = this.previousFocus;
    this.previousFocus = null;
    if (prev && typeof prev.focus === 'function' && prev.isConnected) {
      prev.focus();
    }
  }

  private trapFocus(event: KeyboardEvent): void {
    const panel = this.dialogRef()?.nativeElement;
    if (!panel) return;
    const focusables = this.getFocusableElements(panel);
    if (focusables.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !panel.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !panel.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  private getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      el => el.offsetParent !== null || el.getClientRects().length > 0
    );
  }
}
