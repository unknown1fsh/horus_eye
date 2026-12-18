import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChildren } from '@angular/core';

export interface UiTabItem {
  readonly id: string;
  readonly label: string;
  readonly badge?: string;
}

@Component({
  selector: 'app-ui-tabs',
  standalone: true,
  templateUrl: './ui-tabs.component.html',
  styleUrl: './ui-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiTabsComponent {
  readonly tabs = input.required<readonly UiTabItem[]>();
  readonly activeId = input.required<string>();
  readonly ariaLabel = input<string>('Tabs');
  readonly activeIdChange = output<string>();

  private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabBtn');

  protected select(id: string): void {
    if (id !== this.activeId()) {
      this.activeIdChange.emit(id);
    }
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    const items = this.tabs();
    if (!items.length) return;
    let nextIndex = index;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = items.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const target = items[nextIndex];
    this.select(target.id);
    this.tabButtons()[nextIndex]?.nativeElement.focus();
  }
}
