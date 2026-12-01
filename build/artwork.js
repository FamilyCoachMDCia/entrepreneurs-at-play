import { existsSync } from 'node:fs';
import { photoSlug } from './photos.js';

// Artwork uploads are exported as transparent PNGs before Vite runs.
export function artworkUrl(file, fallback = '') {
  if (!file) return fallback;
  const name = photoSlug(file);
  if (!name || !existsSync(new URL(`../public/artwork/${name}.png`, import.meta.url))) {
    throw new Error(`Missing artwork export for "${file}". Run npm run photos.`);
  }
  return `/artwork/${name}.png`;
}
