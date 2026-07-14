import type { EarthquakeItem } from './earthquake.model';
import type { WildfireItem } from './wildfire.model';
import type { StormItem } from './storm.model';
import type { GdeltEvent } from './gdelt.model';

export type IntelKind = 'earthquake' | 'wildfire' | 'storm' | 'gdelt';

export type IntelSeverity = 'critical' | 'warning' | 'info';

/** A feed item normalised for the unified live intelligence stream. */
export interface IntelEvent {
  readonly kind: IntelKind;
  readonly id: string;
  readonly title: string;
  readonly meta: string;
  readonly time: number;
  readonly lat: number;
  readonly lng: number;
  readonly severity: IntelSeverity;
  /** Original feed item, handed back on select for the existing detail popups. */
  readonly original: EarthquakeItem | WildfireItem | StormItem | GdeltEvent;
}
