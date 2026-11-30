import { describe, expect, it } from 'vitest';
import { PALETTES, PALETTE_IDS, contrast, cssVars, type Mode, type Tokens } from './palettes';

// WCAG 2.2 AA: 4.5:1 for normal text. Each pair is foreground on background,
// matching where the colours are actually used in the UI.
const PAIRS: [fg: keyof Tokens, bg: keyof Tokens, why: string][] = [
  ['text', 'canvas', 'body text on page'],
  ['text', 'surface', 'body text in drawer/cards'],
  ['text', 'elevated', 'text in stats and hover rows'],
  ['muted', 'canvas', 'secondary text on page'],
  ['muted', 'surface', 'secondary text in drawer'],
  ['muted', 'elevated', 'labels inside stats'],
  ['accent', 'canvas', 'links on page'],
  ['accent', 'surface', 'links in drawer and active nav'],
  ['accent', 'elevated', 'links and marks on elevated rows'],
  ['onAccent', 'accent', 'text on solid accent (logo)'],
  ['good', 'elevated', '"fix" lines in mistakes'],
  ['good', 'surface', 'PASS labels'],
  ['warn', 'surface', 'draft tags'],
  ['warn', 'canvas', 'draft tags on page'],
  ['bad', 'surface', 'FAIL labels'],
];

describe('palettes', () => {
  it('has a light and dark version of every palette', () => {
    expect(PALETTES.map((p) => p.id)).toEqual([...PALETTE_IDS]);
  });

  for (const p of PALETTES) {
    for (const mode of ['light', 'dark'] as Mode[]) {
      it(`${p.name} (${mode}) meets WCAG AA 4.5:1`, () => {
        const t = p[mode];
        const failures = PAIRS.map(([fg, bg, why]) => ({ why, ratio: +contrast(t[fg], t[bg]).toFixed(2) })).filter(
          (r) => r.ratio < 4.5,
        );
        expect(failures).toEqual([]);
      });
    }
  }

  it('produces every CSS variable the stylesheet uses', () => {
    const vars = cssVars('lido', 'light');
    for (const v of ['--bg-canvas', '--bg-surface', '--bg-elevated', '--border', '--text-primary', '--text-muted', '--accent', '--accent-soft', '--on-accent', '--zone-z3', '--zone-z4', '--zone-z5', '--body-fill']) {
      expect(vars[v]).toBeTruthy();
    }
  });

  it('falls back to the first palette for unknown ids', () => {
    expect(cssVars('nope', 'dark')['--bg-canvas']).toBe(PALETTES[0].dark.canvas);
  });
});
