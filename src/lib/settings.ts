import { useEffect, useState } from 'react';
import { LEVELS, type Level } from '../types/swim';
import { DEFAULT_PALETTE, PALETTE_IDS, applyPalette, type PaletteId } from './palettes';

export type Theme = 'dark' | 'light';

export interface Settings {
  level: Level;
  theme: Theme;
  palette: PaletteId;
  /** The "Start here" intro on the library has been closed. */
  introDismissed: boolean;
}

const KEY = 'swimcoach:settings';
const DEFAULTS: Settings = { level: 'beginner', theme: 'light', palette: DEFAULT_PALETTE, introDismissed: false };

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      level: raw.level && LEVELS.includes(raw.level) ? raw.level : DEFAULTS.level,
      theme: raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : DEFAULTS.theme,
      palette: raw.palette && PALETTE_IDS.includes(raw.palette) ? raw.palette : DEFAULTS.palette,
      introDismissed: raw.introDismissed === true,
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
  }, [settings]);

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  return [settings, update] as const;
}
