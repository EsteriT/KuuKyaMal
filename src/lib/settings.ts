import { useEffect, useState } from 'react';
import { LEVELS, type Level } from '../types/swim';
import { DEFAULT_PALETTE, applyPalette } from './palettes';

export type Theme = 'dark' | 'light';

export interface Settings {
  level: Level;
  theme: Theme;
}

const KEY = 'swimcoach:settings:v2';
const DEFAULTS: Settings = { level: 'beginner', theme: 'light' };

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      level: raw.level && LEVELS.includes(raw.level) ? raw.level : DEFAULTS.level,
      theme: raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : DEFAULTS.theme,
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
    applyPalette(DEFAULT_PALETTE, settings.theme);
    document.documentElement.dataset.layout = 'studio';
  }, [settings]);

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  return [settings, update] as const;
}
