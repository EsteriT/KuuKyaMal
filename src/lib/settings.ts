import { useEffect, useState } from 'react';
import { LEVELS, type Level } from '../types/swim';
import { DEFAULT_PALETTE, PALETTE_IDS, applyPalette, type PaletteId } from './palettes';

export type Theme = 'dark' | 'light';
export type LayoutStyle = 'focus' | 'framed' | 'editorial' | 'studio';
export const LAYOUT_STYLES: readonly LayoutStyle[] = ['focus', 'framed', 'editorial', 'studio'] as const;

export interface LayoutMeta {
  id: LayoutStyle;
  name: string;
  tagline: string;
  inspiration: string;
  defaultTheme?: Theme;
}

export const LAYOUTS: readonly LayoutMeta[] = [
  {
    id: 'focus',
    name: 'Top-Bar Focus',
    tagline: 'No sidebar, slim top bar, centred canvas',
    inspiration: 'Things 3 · Apple Health',
  },
  {
    id: 'framed',
    name: 'Framed Sheet',
    tagline: 'Quiet sidebar + inset sheet, zero shadows',
    inspiration: 'Linear · Raycast',
  },
  {
    id: 'editorial',
    name: 'Open Plane',
    tagline: 'Borderless canvas, big type, generous air',
    inspiration: 'Stripe · Kinfolk',
  },
  {
    id: 'studio',
    name: 'Studio Flat',
    tagline: 'Clean flat ground, elevation by lightness',
    inspiration: 'Vercel · Fitness+',
  },
];

export interface Settings {
  level: Level;
  theme: Theme;
  palette: PaletteId;
  layout: LayoutStyle;
  /** Minimalist mode: hide paragraph summaries, draft chips, and unbuilt nav items. */
  compact: boolean;
  /** Lead with the 4 visual strokes; reveal drills via tab or click. */
  strokesFirst: boolean;
  /** The "Start here" intro on the library has been closed. */
  introDismissed: boolean;
}

const KEY = 'swimcoach:settings:v2';
const DEFAULTS: Settings = {
  level: 'beginner',
  theme: 'light',
  palette: DEFAULT_PALETTE,
  layout: 'studio',
  compact: true,
  strokesFirst: false,
  introDismissed: true,
};

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      level: raw.level && LEVELS.includes(raw.level) ? raw.level : DEFAULTS.level,
      theme: raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : DEFAULTS.theme,
      palette: raw.palette && PALETTE_IDS.includes(raw.palette) ? raw.palette : DEFAULTS.palette,
      layout: raw.layout && LAYOUT_STYLES.includes(raw.layout) ? raw.layout : DEFAULTS.layout,
      compact: typeof raw.compact === 'boolean' ? raw.compact : DEFAULTS.compact,
      strokesFirst: typeof raw.strokesFirst === 'boolean' ? raw.strokesFirst : DEFAULTS.strokesFirst,
      introDismissed: typeof raw.introDismissed === 'boolean' ? raw.introDismissed : DEFAULTS.introDismissed,
    };
  } catch {
    return DEFAULTS;
  }
}

/** Reader preferences, remembered in this browser only. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
    applyPalette(settings.palette, settings.theme);
    document.documentElement.dataset.layout = settings.layout;
  }, [settings]);

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  return [settings, update] as const;
}
