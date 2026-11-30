// Swimming-inspired colour palettes, each in light and dark.
// Every value here becomes a CSS variable on <html>. palettes.test.ts checks
// WCAG AA contrast for all of them, so edit with care.

export type Mode = 'light' | 'dark';

export interface Tokens {
  canvas: string;   // page background
  surface: string;  // cards, sidebar, drawer
  elevated: string; // hover rows, stats, inputs
  border: string;
  text: string;
  muted: string;
  accent: string;   // links, active nav, primary highlights
  onAccent: string; // text on a solid accent fill
  good: string;     // pass, "fix" lines
  warn: string;     // draft tags
  bad: string;      // fail, safety
  body: string;     // muscle-diagram silhouette
}

export interface Palette {
  id: PaletteId;
  name: string;
  mood: string;
  story: string;
  light: Tokens;
  dark: Tokens;
}

export const PALETTE_IDS = ['lido', 'pool', 'lane', 'open', 'kick'] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];

export const PALETTES: Palette[] = [
  {
    id: 'lido',
    name: 'Sunlit lido',
    mood: 'Warm, welcoming',
    story: 'An outdoor lido: warm stone, painted tiles and turquoise water.',
    light: {
      canvas: '#FBF7F0', surface: '#FFFFFF', elevated: '#F3EDE3', border: '#E6DCCB',
      text: '#2B2D42', muted: '#5E6172', accent: '#096F78', onAccent: '#FFFFFF',
      good: '#286C46', warn: '#9A6312', bad: '#B23A2B', body: '#EDE6DA',
    },
    dark: {
      canvas: '#090A0C', surface: '#121418', elevated: '#1B1E25', border: '#20242D',
      text: '#F4EFE6', muted: '#A8A49C', accent: '#3CC3CF', onAccent: '#090A0C',
      good: '#6BCB8B', warn: '#F2CC8F', bad: '#E9967F', body: '#262A34',
    },
  },
  {
    id: 'pool',
    name: 'Pool cyan',
    mood: 'Sharp, technical',
    story: 'An indoor pool at night: dark tiles and glowing cyan water.',
    light: {
      canvas: '#F7FAFC', surface: '#FFFFFF', elevated: '#EEF4F8', border: '#D7E3EE',
      text: '#0F172A', muted: '#4B6078', accent: '#0E7490', onAccent: '#FFFFFF',
      good: '#047857', warn: '#A16207', bad: '#BE123C', body: '#DDE7F0',
    },
    dark: {
      canvas: '#070B12', surface: '#0D1420', elevated: '#131D2E', border: '#1E2D42',
      text: '#F1F5F9', muted: '#8CA0B8', accent: '#22D3EE', onAccent: '#070B12',
      good: '#10B981', warn: '#F59E0B', bad: '#FB7185', body: '#1A2638',
    },
  },
  {
    id: 'lane',
    name: 'Lane rope',
    mood: 'Competitive, bold',
    story: 'A race pool: deep navy water and the striped lane ropes of big meets.',
    light: {
      canvas: '#F2F5FA', surface: '#FFFFFF', elevated: '#E6ECF5', border: '#D0DAEA',
      text: '#0A1F44', muted: '#4A5B7A', accent: '#1F4E9C', onAccent: '#FFFFFF',
      good: '#1A6E45', warn: '#8F5B00', bad: '#C53030', body: '#DCE4F0',
    },
    dark: {
      canvas: '#071733', surface: '#0A1F44', elevated: '#102A57', border: '#1C3A6E',
      text: '#F2F5FA', muted: '#A3B3CF', accent: '#FFD23F', onAccent: '#0A1F44',
      good: '#4CD493', warn: '#FFB020', bad: '#FF8080', body: '#163363',
    },
  },
  {
    id: 'open',
    name: 'Open water',
    mood: 'Calm, natural',
    story: 'Sea or lake swimming: green-blue depths, foam and a bright safety buoy.',
    light: {
      canvas: '#F3F8F7', surface: '#FFFFFF', elevated: '#E6F1EF', border: '#CFE2DE',
      text: '#0B2A33', muted: '#4D6B6A', accent: '#117469', onAccent: '#FFFFFF',
      good: '#2F7A50', warn: '#B04A0A', bad: '#C53030', body: '#DCEBE8',
    },
    dark: {
      canvas: '#08222A', surface: '#0B2A33', elevated: '#14404C', border: '#1E4D59',
      text: '#E9F3F1', muted: '#9DBDB8', accent: '#5EC8B8', onAccent: '#08222A',
      good: '#7FD8A4', warn: '#FF9A55', bad: '#FF8A7D', body: '#174551',
    },
  },
  {
    id: 'kick',
    name: 'Kickboard',
    mood: 'Playful, bright',
    story: 'Swimming lessons: foam kickboards, swim caps and blue water.',
    light: {
      canvas: '#F4FAFF', surface: '#FFFFFF', elevated: '#E8F2FC', border: '#D3E4F5',
      text: '#14213D', muted: '#4F5D78', accent: '#1565C0', onAccent: '#FFFFFF',
      good: '#2E7D32', warn: '#9A5B00', bad: '#C62828', body: '#DCEBFA',
    },
    dark: {
      canvas: '#0E1626', surface: '#14213D', elevated: '#1C2C4E', border: '#2A3C62',
      text: '#F4FAFF', muted: '#A9B8D3', accent: '#FFC94A', onAccent: '#14213D',
      good: '#6FD38A', warn: '#FFA25C', bad: '#FF8070', body: '#22355A',
    },
  },
];

export const DEFAULT_PALETTE: PaletteId = 'lido';

export function getPalette(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** Hex "#RRGGBB" + alpha → rgba(). */
function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${a})`;
}

/** CSS custom properties for a palette + mode (names match index.css). */
export function cssVars(id: string, mode: Mode): Record<string, string> {
  const t = getPalette(id)[mode];
  return {
    '--bg-canvas': t.canvas,
    '--bg-surface': t.surface,
    '--bg-elevated': t.elevated,
    '--border': t.border,
    '--text-primary': t.text,
    '--text-muted': t.muted,
    '--accent': t.accent,
    '--accent-soft': alpha(t.accent, mode === 'dark' ? 0.14 : 0.1),
    '--on-accent': t.onAccent,
    '--zone-z3': t.good,
    '--zone-z4': t.warn,
    '--zone-z5': t.bad,
    '--body-fill': t.body,
  };
}

/** Apply to <html> and cache, so index.html can paint the right colours before React loads. */
export function applyPalette(id: string, mode: Mode) {
  const vars = cssVars(id, mode);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', vars['--bg-canvas']);
  try {
    localStorage.setItem('swimcoach:vars', JSON.stringify(vars));
  } catch {
    /* storage may be unavailable; colours still apply */
  }
}

// ---- WCAG contrast (used by tests and available for future checks) ----
function lum(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
