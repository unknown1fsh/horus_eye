export interface GdeltEvent {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly source: string;
  readonly time: number;
  readonly tone: number;
  readonly lat: number;
  readonly lng: number;
  readonly language: string | null;
}

interface GdeltGeoJsonFeature {
  type: 'Feature';
  geometry?: {
    type: 'Point';
    coordinates?: string | number[] | any;
  };
  properties?: {
    name?: string;
    url?: string;
    domain?: string;
    urltone?: number | string;
    urlpubtimedate?: string;
  };
}

interface GdeltGeoJsonResponse {
  type?: string;
  features?: GdeltGeoJsonFeature[];
}

export function parseGdeltArticles(raw: any): GdeltEvent[] {
  const items: GdeltEvent[] = [];
  const response = raw as GdeltGeoJsonResponse;
  for (const f of response.features ?? []) {
    const geom = f.geometry;
    const props = f.properties;
    if (!geom || !props || !geom.coordinates) continue;

    let lat: number | null = null;
    let lng: number | null = null;

    const coords = geom.coordinates;
    if (Array.isArray(coords)) {
      if (coords.length >= 2) {
        lng = typeof coords[0] === 'string' ? parseFloat(coords[0]) : (coords[0] as number);
        lat = typeof coords[1] === 'string' ? parseFloat(coords[1]) : (coords[1] as number);
      }
    } else if (typeof coords === 'string') {
      const coordsStr = coords.trim();
      const parts = coordsStr.split(/\s+/);
      if (parts.length >= 2) {
        lng = parseFloat(parts[0]);
        lat = parseFloat(parts[1]);
      }
    }

    if (lat == null || lng == null || Number.isNaN(lng) || Number.isNaN(lat)) continue;

    const toneVal = props.urltone;
    const tone = typeof toneVal === 'string' ? parseFloat(toneVal) : (toneVal ?? 0);

    let time = 0;
    if (props.urlpubtimedate) {
      time = Date.parse(props.urlpubtimedate);
      if (Number.isNaN(time)) time = 0;
    }

    items.push({
      id: props.url ?? `${lat},${lng},${props.name}`,
      title: props.name ?? '',
      url: props.url ?? '',
      source: props.domain ?? '',
      time,
      tone: Number.isNaN(tone) ? 0 : tone,
      lat,
      lng,
      language: null
    });
  }
  return items;
}

