import { Injectable, signal } from '@angular/core';
import { CityItem } from '../models/city.model';
import { CountryFeature, CountryFeatureCollection, GeoLod } from '../models/geo-feature.model';

interface LodConfig {
  readonly url: string;
  readonly minDistance: number;
}

@Injectable({ providedIn: 'root' })
export class GeoLoaderService {
  private readonly lodConfig: Record<GeoLod, LodConfig> = {
    '110m': { url: 'geo/countries-110m.geojson', minDistance: 3.0 },
    '50m': { url: 'geo/countries-50m.geojson', minDistance: 1.8 },
    '10m': { url: 'geo/countries-10m.geojson', minDistance: 0 }
  };

  private readonly cache = new Map<GeoLod, CountryFeatureCollection>();
  private readonly inflight = new Map<GeoLod, Promise<CountryFeatureCollection>>();
  private citiesRequest: Promise<readonly CityItem[]> | undefined;

  private readonly _loadedLods = signal<Set<GeoLod>>(new Set());
  readonly loadedLods = this._loadedLods.asReadonly();

  selectLodForDistance(cameraDistance: number): GeoLod {
    if (cameraDistance > this.lodConfig['110m'].minDistance) return '110m';
    if (cameraDistance > this.lodConfig['50m'].minDistance) return '50m';
    return '10m';
  }

  async loadLod(lod: GeoLod): Promise<CountryFeatureCollection> {
    const cached = this.cache.get(lod);
    if (cached) return cached;

    const pending = this.inflight.get(lod);
    if (pending) return pending;

    const config = this.lodConfig[lod];
    const promise = fetch(config.url, { cache: 'force-cache' })
      .then(r => {
        if (!r.ok) throw new Error(`GeoJSON ${lod} fetch failed: ${r.status}`);
        return lod === '10m' ? this.readDetailedLod(r) : r.json() as Promise<CountryFeatureCollection>;
      })
      .then(collection => {
        this.cache.set(lod, collection);
        this.inflight.delete(lod);
        const next = new Set(this._loadedLods());
        next.add(lod);
        this._loadedLods.set(next);
        return collection;
      })
      .catch(err => {
        this.inflight.delete(lod);
        throw err;
      });

    this.inflight.set(lod, promise);
    return promise;
  }

  loadCities(): Promise<readonly CityItem[]> {
    return this.citiesRequest ??= fetch('geo/cities.json', { cache: 'force-cache' })
      .then(response => {
        if (!response.ok) throw new Error(`Cities fetch failed: ${response.status}`);
        return response.json() as Promise<CityItem[]>;
      })
      .catch(error => {
        this.citiesRequest = undefined;
        throw error;
      });
  }

  private async readDetailedLod(response: Response): Promise<CountryFeatureCollection> {
    const geoJson = await response.blob();
    if (typeof Worker !== 'undefined') {
      try {
        const worker = new Worker(new URL('../components/globe-viewer/country-geojson.worker', import.meta.url), { type: 'module' });
        try {
          const features: CountryFeature[] = [];
          return await new Promise<CountryFeatureCollection>((resolve, reject) => {
            worker.onmessage = ({ data }: MessageEvent<CountryFeature | null | false>) => {
              if (data === false) reject(new Error('Could not parse detailed GeoJSON'));
              else if (data === null) resolve({ type: 'FeatureCollection', features });
              else features.push(data);
            };
            worker.onerror = reject;
            worker.onmessageerror = reject;
            worker.postMessage(geoJson);
          });
        } finally {
          worker.terminate();
        }
      } catch {
        // Use idle time when the worker cannot start or complete.
      }
    }

    const json = await geoJson.text();
    await new Promise<void>(resolve => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: 500 });
      else setTimeout(resolve, 0);
    });
    return JSON.parse(json) as CountryFeatureCollection;
  }

  getCached(lod: GeoLod): CountryFeatureCollection | null {
    return this.cache.get(lod) ?? null;
  }

  findByIso(lod: GeoLod, iso: string): CountryFeature | null {
    const collection = this.cache.get(lod);
    if (!collection) return null;
    const upper = iso.toUpperCase();
    return collection.features.find(f => f.properties.iso?.toUpperCase() === upper) ?? null;
  }
}
