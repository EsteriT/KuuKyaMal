import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BODY_AREAS, GEAR, GOALS, GUIDE_KEYS, LEVELS, MUSCLES, STROKE_KEYS,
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

  it('includes the four competitive strokes plus the beginner strokes and skills', () => {
    const keys = app.strokes.map((s) => s.key);
    for (const k of ['freestyle', 'backstroke', 'breaststroke', 'butterfly', 'sidestroke', 'elementary_backstroke', 'treading_water', 'basics']) {
      expect(keys).toContain(k);
    }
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

  it('gives every competitive stroke at least one credited, openly licensed animation', () => {
    for (const s of app.strokes.filter((x) => ['freestyle', 'backstroke', 'breaststroke', 'butterfly'].includes(x.key))) {
      expect(s.media.length).toBeGreaterThan(0);
      for (const m of s.media) {
        expect(m.credit.license).toMatch(/^CC BY-SA/);
        expect(m.alt.length).toBeGreaterThan(20);
      }
    }
  });

  it('has about 30 or more drills, each linked from a stroke or progression', () => {
    expect(app.drills.length).toBeGreaterThanOrEqual(30);
    const linked = new Set(app.strokes.flatMap((s) => s.drillSlugs));
    for (const d of app.drills) {
      expect(linked.has(d.slug) || d.relations.progressionOf.length > 0).toBe(true);
    }
  });

  it('never gives a MET value without a Compendium code', () => {
    for (const s of app.strokes) {
      const has = s.met.recreational !== undefined || s.met.vigorous !== undefined;
      expect(has ? s.met.compendiumCodes.length > 0 : s.met.compendiumCodes.length === 0).toBe(true);
    }
  });

  it('publishes all five guides, each with cited claims', () => {
    expect(app.guides.map((g) => g.slug).sort()).toEqual([...GUIDE_KEYS].sort());
    const ids = new Set(app.sources.map((x) => x.id));
    for (const g of app.guides) {
      expect(g.sections.length).toBeGreaterThanOrEqual(2);
      for (const sec of g.sections) {
        expect(sec.claims.length).toBeGreaterThan(0);
        for (const c of sec.claims) c.sources.forEach((id) => expect(ids.has(id)).toBe(true));
      }
    }
  });

  it('covers fitness, muscles, joints and who it suits on every stroke', () => {
    for (const st of app.strokes) {
      const topics = new Set(st.benefits.map((b) => b.topic));
      for (const t of ['fitness', 'muscles', 'joints', 'suits'] as const) expect(topics.has(t)).toBe(true);
    }
  });

  it('gives every stroke 3–6 ordered, cited phases', () => {
    const ids = new Set(app.sources.map((x) => x.id));
    for (const st of app.strokes) {
      expect(st.phases.length).toBeGreaterThanOrEqual(3);
      expect(st.phases.length).toBeLessThanOrEqual(6);
      for (const p of st.phases) p.claim.sources.forEach((id) => expect(ids.has(id)).toBe(true));
    }
  });
});

