import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SearchItem } from '../../models/search-item.model';
import { TranslatePipe } from '../../i18n/t.pipe';
import { LocaleService } from '../../services/locale.service';
import { SkeletonComponent } from '../skeleton/skeleton.component';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [FormsModule, TranslatePipe, SkeletonComponent],
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SearchBarComponent implements OnDestroy {
  readonly results = input<SearchItem[]>([]);
  readonly loading = input(false);

  readonly searchChange = output<string>();
  readonly itemSelected = output<SearchItem>();

  private readonly localeService = inject(LocaleService);
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  protected readonly isEn = computed(() => this.localeService.locale() === 'en');
  protected readonly placeholder = computed(() => {
    this.localeService.locale();
    return this.localeService.t('search.placeholder');
  });

  protected searchTerm = '';
  protected readonly dropdownOpen = signal(false);
  protected readonly highlightedIndex = signal(0);

  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
  }

  protected onSearch(): void {
    this.dropdownOpen.set(true);
    this.highlightedIndex.set(0);
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.searchChange.emit(this.searchTerm);
    }, 300);
  }

  protected clearSearch(): void {
    this.searchTerm = '';
    this.dropdownOpen.set(false);
    this.highlightedIndex.set(0);
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.searchChange.emit('');
    this.inputRef()?.nativeElement.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const items = this.results();
    if (event.key === 'Escape') {
      this.dropdownOpen.set(false);
      (event.target as HTMLInputElement | null)?.blur();
      return;
    }

    if (!this.dropdownOpen() || items.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.highlightedIndex.update(i => Math.min(i + 1, items.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.highlightedIndex.update(i => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const idx = this.highlightedIndex();
      if (items[idx]) {
        this.selectItem(items[idx]);
      }
    }
  }

  protected selectItem(item: SearchItem): void {
    this.searchTerm = this.localeService.locale() === 'en' ? item.name : item.nameTr;
    this.dropdownOpen.set(false);
    this.itemSelected.emit(item);
  }

  @HostListener('window:keydown', ['$event'])
  handleGlobalKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    if (event.key === '/' || event.key === 'f' || event.key === 'F') {
      event.preventDefault();
      const inputEl = this.inputRef()?.nativeElement;
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      }
    }
  }
}
