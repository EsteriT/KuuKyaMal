import type { AppData, AppDataPreview } from '../types/swim';

const base = import.meta.env.BASE_URL;

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${base}data/${path}`);
  if (!res.ok) throw new Error(`Couldn't load ${path} (${res.status})`);
  return res.json() as Promise<T>;
}

/** Small payload for first paint (library table). */
export const loadPreview = () => getJson<AppDataPreview>('app-data-preview.json');

/** Full payload: claims, sources, drills, integrity checks. */
export const loadAppData = () => getJson<AppData>('app-data.json');
