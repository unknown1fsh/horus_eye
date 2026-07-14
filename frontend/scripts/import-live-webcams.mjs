#!/usr/bin/env node

import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://raw.githubusercontent.com/willytop8/Live-Environment-Streams/main';
const OUTPUT_FILE = fileURLToPath(new URL('../public/feeds/cameras.json', import.meta.url));
const USABLE_URL_TYPES = new Set(['hls', 'youtube', 'http_image']);

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      'user-agent': 'HorusEye/1.0 (+https://github.com/unknown1fsh/horus_eye)'
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

function normalizeLicense(sourceMeta, sourceFamily) {
  return sourceMeta?.license_type ?? sourceFamily ?? 'unknown';
}

function uniqueTags(values) {
  return [...new Set(values.filter(Boolean))];
}

function youtubeThumb(url) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|watch\?v=))([A-Za-z0-9_-]{6,})/);
  if (!match) return undefined;
  return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function shortHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function mapFeature(feature, sources) {
  const props = feature.properties ?? {};
  const geometry = feature.geometry ?? {};
  const coordinates = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
  const [lng, lat] = coordinates;

  const urlType = props.url_type;
  if (!USABLE_URL_TYPES.has(urlType)) return null;
  if (props.coordinates_quality === 'country_centroid') return null;
  if (props.source_url_requires === 'browser') return null;
  if (props.source_url_requires === 'token_refresh') return null;
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) return null;

  const sourceFamily = props.source_family ?? 'unknown';
  const sourceMeta = sources[sourceFamily] ?? null;
  const displayName = props.display_name ?? props.name ?? 'Untitled camera';
  const id = slugify(`${sourceFamily}-${displayName}-${lat}-${lng}-${shortHash(props.url)}`);

  return {
    id,
    name: props.name ?? displayName,
    lat,
    lng,
    streamUrl: props.url,
    type: urlType,
    source: sourceMeta?.full_name ?? sourceFamily,
    tos: normalizeLicense(sourceMeta, sourceFamily),
    countryIso: props.country_code ?? undefined,
    city: props.display_name ?? undefined,
    tags: uniqueTags([props.environment, props.scene_type, sourceFamily]),
    preview: urlType === 'youtube' ? youtubeThumb(props.url) : undefined
  };
}

async function main() {
  const [streams, sources] = await Promise.all([
    fetchJson(`${BASE_URL}/streams.geojson`),
    fetchJson(`${BASE_URL}/sources.json`)
  ]);

  const items = streams.features
    .map(feature => mapFeature(feature, sources))
    .filter(Boolean)
    .sort((a, b) => {
      const country = (a.countryIso ?? '').localeCompare(b.countryIso ?? '');
      if (country !== 0) return country;
      const source = a.source.localeCompare(b.source);
      if (source !== 0) return source;
      return a.name.localeCompare(b.name);
    });

  const manifest = {
    version: 2,
    updated: new Date().toISOString(),
    disclaimer: 'Generated from Live Environment Streams. Only active, directly usable webcam entries (HLS, YouTube, HTTP image) were imported; browser-only pages were excluded.',
    items
  };

  await mkdir(new URL('../public/feeds', import.meta.url), { recursive: true });
  await writeFile(OUTPUT_FILE, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const counts = items.reduce((acc, item) => {
    acc[item.type] = (acc[item.type] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`Wrote ${items.length} webcams to ${OUTPUT_FILE}`);
  console.log(`Type counts: ${JSON.stringify(counts)}`);
}

main().catch(error => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
});
