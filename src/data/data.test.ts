import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BODY_AREAS, GEAR, GOALS, LEVELS, MUSCLES, STROKE_KEYS,
  type AppData, type AppDataPreview,
} from '../types/swim';

// Run `npm run data` first; these tests read the generated files.
const read = <T,>(name: string): T =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), 'utf-8')) as T;

const app = read<AppData>('app-data.json');
const preview = read<AppDataPreview>('app-data-preview.json');

describe('generated app data', () => {
  it('passes every integrity check from build_data.py', () => {
    const failed = app.checks.filter((c) => !c.passed);
    expect(failed).toEqual([]);
    expect(app.checks.length).toBeGreaterThanOrEqual(8);
  });

  it('starts with the four main strokes', () => {
    expect(app.strokes.map((s) => s.key).sort()).toEqual(['backstroke', 'breaststroke', 'butterfly', 'freestyle']);
  });

  it('uses only values the TypeScript types allow', () => {
    for (const s of app.strokes) {
      expect(LEVELS).toContain(s.level);
      expect(STROKE_KEYS).toContain(s.key);
      s.bodyAreas.forEach((v) => expect(BODY_AREAS).toContain(v));
      s.goals.forEach((v) => expect(GOALS).toContain(v));
      s.gear.forEach((v) => expect(GEAR).toContain(v));
      [...s.muscles.primary, ...s.muscles.secondary].forEach((v) => expect(MUSCLES).toContain(v));
    }
    for (const d of app.drills) {
      expect(LEVELS).toContain(d.level);
      expect(STROKE_KEYS).toContain(d.stroke);
    }
  });

  it('keeps MET values exactly as published in the 2024 Compendium', () => {
    const met = Object.fromEntries(app.strokes.map((s) => [s.slug, s.met]));
    expect(met.freestyle).toMatchObject({ recreational: 5.8, vigorous: 9.8 });
    expect(met.backstroke).toMatchObject({ recreational: 4.8, vigorous: 9.5 });
    expect(met.breaststroke).toMatchObject({ recreational: 5.3, vigorous: 10.3 });
    expect(met.butterfly).toMatchObject({ vigorous: 13.8 });
  });

  it('gives every drill some similar drills, never itself', () => {
    for (const d of app.drills) {
      expect(d.similarSlugs.length).toBeGreaterThan(0);
      expect(d.similarSlugs).not.toContain(d.slug);
    }
  });

  it('keeps the preview in step with the full data', () => {
    expect(preview.generatedAt).toBe(app.generatedAt);
    expect(preview.strokes.map((s) => s.slug)).toEqual(app.strokes.map((s) => s.slug));
    expect(preview.drills.map((d) => d.slug)).toEqual(app.drills.map((d) => d.slug));
  });

  it('gives every main stroke at least one credited, openly licensed animation', () => {
    for (const s of app.strokes) {
      expect(s.media.length).toBeGreaterThan(0);
      for (const m of s.media) {
        expect(m.credit.license).toMatch(/^CC BY-SA/);
        expect(m.alt.length).toBeGreaterThan(20);
      }
    }
  });
});
