export interface AirQualityItem {
  id: string;
  city: string;
  lat: number;
  lng: number;
  aqi: number;         // European AQI index
  pm25: number;        // µg/m³
  pm10: number;        // µg/m³
  no2: number;         // µg/m³
  ozone: number;       // µg/m³
  level: AqiLevel;
}

export type AqiLevel = 'good' | 'fair' | 'moderate' | 'poor' | 'very-poor' | 'extremely-poor';

/** Maps for the 15 cities we query from Open-Meteo (order must match backend URL). */
const CITY_NAMES: string[] = [
  'New York', 'London', 'Tokyo', 'Paris', 'Moscow',
  'Beijing', 'Sydney', 'Mexico City', 'New Delhi', 'São Paulo',
  'Seoul', 'Singapore', 'Cairo', 'Shanghai', 'Los Angeles'
];
const CITY_LATS: number[] = [
  40.71, 51.51, 35.69, 48.86, 55.76,
  39.91, -33.87, 19.43, 28.61, -23.55,
  37.57, 1.35, 30.04, 31.23, 34.05
];
const CITY_LNGS: number[] = [
  -74.01, -0.13, 139.69, 2.35, 37.62,
  116.40, 151.21, -99.13, 77.21, -46.63,
  126.98, 103.82, 31.24, 121.47, -118.24
];

export function aqiLevel(aqi: number): AqiLevel {
  if (aqi <= 20) return 'good';
  if (aqi <= 40) return 'fair';
  if (aqi <= 60) return 'moderate';
  if (aqi <= 80) return 'poor';
  if (aqi <= 100) return 'very-poor';
  return 'extremely-poor';
}

export function aqiColor(level: AqiLevel): string {
  switch (level) {
    case 'good': return '#22c55e';
    case 'fair': return '#84cc16';
    case 'moderate': return '#eab308';
    case 'poor': return '#f97316';
    case 'very-poor': return '#ef4444';
    case 'extremely-poor': return '#7c2d12';
  }
}

export function aqiLabel(level: AqiLevel, en: boolean): string {
  if (en) {
    switch (level) {
      case 'good': return 'Good';
      case 'fair': return 'Fair';
      case 'moderate': return 'Moderate';
      case 'poor': return 'Poor';
      case 'very-poor': return 'Very Poor';
      case 'extremely-poor': return 'Extremely Poor';
    }
  } else {
    switch (level) {
      case 'good': return 'İyi';
      case 'fair': return 'Uygun';
      case 'moderate': return 'Orta';
      case 'poor': return 'Kötü';
      case 'very-poor': return 'Çok Kötü';
      case 'extremely-poor': return 'Tehlikeli';
    }
  }
}

/**
 * Parses the Open-Meteo Air Quality API multi-city response into AirQualityItem[].
 * The API returns an array of objects when multiple coordinates are queried.
 */
export function parseAirQualityResponse(json: any): AirQualityItem[] {
  if (!json || !Array.isArray(json)) return [];

  const items: AirQualityItem[] = [];

  for (let i = 0; i < json.length; i++) {
    const entry = json[i];
    if (!entry?.current) continue;

    const current = entry.current;
    const aqi = current.european_aqi ?? 0;
    const level = aqiLevel(aqi);

    items.push({
      id: `aqi-${CITY_NAMES[i]?.replace(/\s/g, '-').toLowerCase() ?? i}`,
      city: CITY_NAMES[i] ?? `City ${i + 1}`,
      lat: CITY_LATS[i] ?? entry.latitude ?? 0,
      lng: CITY_LNGS[i] ?? entry.longitude ?? 0,
      aqi,
      pm25: current.pm2_5 ?? 0,
      pm10: current.pm10 ?? 0,
      no2: current.nitrogen_dioxide ?? 0,
      ozone: current.ozone ?? 0,
      level
    });
  }

  return items;
}
