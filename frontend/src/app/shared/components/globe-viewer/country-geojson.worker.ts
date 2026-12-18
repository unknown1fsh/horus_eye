import type { CountryFeatureCollection } from '../../models/geo-feature.model';

globalThis.addEventListener('message', async ({ data }: MessageEvent<Blob>) => {
  try {
    const collection = JSON.parse(await data.text()) as CountryFeatureCollection;
    // Deliver features separately to avoid cloning the entire collection in one main-thread task.
    for (const feature of collection.features) globalThis.postMessage(feature);
    globalThis.postMessage(null);
  } catch {
    globalThis.postMessage(false);
  }
});
