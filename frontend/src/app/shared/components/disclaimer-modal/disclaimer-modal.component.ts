import { ChangeDetectionStrategy, Component, OnInit, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../i18n/t.pipe';
import { UiModalComponent } from '../../ui/ui-modal/ui-modal.component';
import { UiButtonComponent } from '../../ui/ui-button/ui-button.component';

const STORAGE_KEY = 'horus-eye.disclaimer-accepted.v1';

interface FeedSourceEntry {
  readonly name: string;
  readonly url: string;
  readonly license: string;
}

const FEED_SOURCES: readonly FeedSourceEntry[] = [
  { name: 'USGS Earthquakes', url: 'https://earthquake.usgs.gov/earthquakes/feed/', license: 'Public Domain (US Gov)' },
  { name: 'NASA EONET — Natural Events', url: 'https://eonet.gsfc.nasa.gov/', license: 'Public Domain (NASA)' },
  { name: 'OpenSky Network — ADS-B', url: 'https://opensky-network.org/', license: 'Non-Commercial Only' },
  { name: 'wheretheiss.at — ISS', url: 'https://wheretheiss.at/', license: 'Public API' },
  { name: 'GDELT Project DOC 2.0', url: 'https://www.gdeltproject.org/', license: 'Open Data' },
  { name: 'Natural Earth — Borders', url: 'https://www.naturalearthdata.com/', license: 'Public Domain' },
  { name: 'open.er-api.com — FX', url: 'https://www.exchangerate-api.com/', license: 'Attribution (Daily)' },
  { name: 'Equibles — US Markets & FRED', url: 'https://equibles.com/', license: 'Provider API Terms' }
];

@Component({
  selector: 'app-disclaimer-modal',
  standalone: true,
  imports: [RouterLink, TranslatePipe, UiModalComponent, UiButtonComponent],
  templateUrl: './disclaimer-modal.component.html',
  styleUrl: './disclaimer-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DisclaimerModalComponent implements OnInit {
  readonly accepted = output<void>();

  protected readonly visible = signal(false);
  protected readonly remember = signal(true);
  protected readonly sources = FEED_SOURCES;

  ngOnInit(): void {
    if (typeof localStorage === 'undefined') {
      this.visible.set(true);
      return;
    }
    const seen = localStorage.getItem(STORAGE_KEY);
    if (!seen) this.visible.set(true);
  }

  protected onRememberChange(event: Event): void {
    this.remember.set((event.target as HTMLInputElement).checked);
  }

  protected onModalClosed(): void {
    this.accept();
  }

  protected accept(): void {
    if (this.remember() && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, new Date().toISOString());
      } catch {
        /* ignore */
      }
    }
    this.visible.set(false);
    this.accepted.emit();
  }
}
