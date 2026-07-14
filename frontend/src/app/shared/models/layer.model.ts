import type { Locale } from '../i18n/dictionary';
import type { DashboardId } from '../../core/dashboard/dashboard.model';

export type LayerId =
  | 'cameras'
  | 'earthquakes'
  | 'wildfires'
  | 'storms'
  | 'aircraft'
  | 'iss'
  | 'gdelt'
  | 'cities'
  | 'airQuality';

export type LayerTier = 'free' | 'premium';

export function layerName(def: LayerDefinition, locale: Locale): string {
  return locale === 'en' ? def.nameEn : def.nameTr;
}

export interface LayerDefinition {
  readonly id: LayerId;
  readonly nameTr: string;
  readonly nameEn: string;
  readonly icon: string;
  readonly accentColor: string;
  readonly description: string;
  readonly tier: LayerTier;
  readonly defaultEnabled: boolean;
  readonly defaultOpacity: number;
  readonly dashboards: readonly DashboardId[];
}

export interface LayerRuntimeState {
  enabled: boolean;
  opacity: number;
  count: number | null;
  lastUpdate: number | null;
  loading: boolean;
  error: string | null;
}

export const LAYER_DEFINITIONS: readonly LayerDefinition[] = [
  {
    id: 'cameras',
    nameTr: 'Canlı Kameralar',
    nameEn: 'Live Cameras',
    icon: '◉',
    accentColor: '#ff0055',
    description: 'Halka açık embed izinli canlı kameralar',
    tier: 'free',
    defaultEnabled: false,
    defaultOpacity: 0.9,
    dashboards: ['world']
  },
  {
    id: 'earthquakes',
    nameTr: 'Depremler',
    nameEn: 'Earthquakes',
    icon: '◈',
    accentColor: '#ff5500',
    description: 'USGS son 24 saat global depremler',
    tier: 'free',
    defaultEnabled: true,
    defaultOpacity: 0.85,
    dashboards: ['world']
  },
  {
    id: 'wildfires',
    nameTr: 'Orman Yangınları',
    nameEn: 'Wildfires',
    icon: '▲',
    accentColor: '#ffcc00',
    description: 'NASA FIRMS aktif yangın hotspot',
    tier: 'free',
    defaultEnabled: true,
    defaultOpacity: 0.8,
    dashboards: ['world']
  },
  {
    id: 'storms',
    nameTr: 'Tropikal Fırtınalar',
    nameEn: 'Tropical Storms',
    icon: '✺',
    accentColor: '#9900ff',
    description: 'NHC aktif fırtına izi ve tahminleri',
    tier: 'free',
    defaultEnabled: false,
    defaultOpacity: 0.85,
    dashboards: ['world']
  },
  {
    id: 'aircraft',
    nameTr: 'Uçaklar',
    nameEn: 'Aircraft',
    icon: '✈',
    accentColor: '#00ffcc',
    description: 'OpenSky ADS-B canlı uçak konumları',
    tier: 'free',
    defaultEnabled: false,
    defaultOpacity: 0.9,
    dashboards: ['world']
  },
  {
    id: 'iss',
    nameTr: 'ISS Konumu',
    nameEn: 'ISS Position',
    icon: '◊',
    accentColor: '#00ff41',
    description: 'Uluslararası Uzay İstasyonu canlı konum',
    tier: 'free',
    defaultEnabled: true,
    defaultOpacity: 1,
    dashboards: ['world']
  },
  {
    id: 'gdelt',
    nameTr: 'Jeopolitik Olaylar',
    nameEn: 'Geopolitical Events',
    icon: '◆',
    accentColor: '#39ff14',
    description: 'GDELT küresel haber olayları + tone',
    tier: 'free',
    defaultEnabled: true,
    defaultOpacity: 0.75,
    dashboards: ['world']
  },
  {
    id: 'cities',
    nameTr: 'Şehirler',
    nameEn: 'Cities',
    icon: '○',
    accentColor: '#00ffff',
    description: 'Küresel şehir adları ve konumları',
    tier: 'free',
    defaultEnabled: false,
    defaultOpacity: 0.95,
    dashboards: ['world']
  },
  {
    id: 'airQuality',
    nameTr: 'Hava Kalitesi',
    nameEn: 'Air Quality',
    icon: '◎',
    accentColor: '#22c55e',
    description: 'Open-Meteo gerçek zamanlı AQI verileri',
    tier: 'free',
    defaultEnabled: true,
    defaultOpacity: 0.9,
    dashboards: ['world']
  }
] as const;
