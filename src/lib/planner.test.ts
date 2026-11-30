import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AppData } from '../types/swim';
import {
  DEFAULT_INPUT, SE_LENGTHS, WEEKS, buildPlan, cssFromTrials, formatPace, inputFromParams, inputToParams,
  parsePace, swapOptions, type PlanInput,
} from './planner';

const data = JSON.parse(readFileSync(new URL('../../public/data/app-data.json', import.meta.url), 'utf-8')) as AppData;
const plan = (p: Partial<PlanInput>) => buildPlan(data, { ...DEFAULT_INPUT, ...p });
const sourceIds = new Set(data.sources.map((s) => s.id));

describe('plan builder', () => {
  it('is deterministic', () => {
    expect(plan({})).toEqual(plan({}));
  });

  it('makes days × weeks sessions', () => {
    expect(plan({ days: 3 }).sessions).toHaveLength(3 * WEEKS);
  });

  it("follows Swim England's lengths for beginners when there's enough time", () => {
    const p = plan({ start: 'barely', days: 3, minutes: 60 });
    expect(p.sessions.slice(0, 10).map((s) => s.lengths)).toEqual(SE_LENGTHS);
  });

  it('never fits fewer than 4 parts and parts add up to the total', () => {
    for (const s of plan({ start: 'yes', days: 6, minutes: 45, pool: '50m' }).sessions) {
      expect(s.parts.map((p) => p.kind)).toEqual(['warm', 'skill', 'main', 'down']);
      expect(s.parts.reduce((a, p) => a + p.lengths, 0)).toBe(s.lengths);
    }
  });

  it('caps the session to the time available', () => {
    const short = plan({ start: 'barely', days: 6, minutes: 20 });
    const long = plan({ start: 'barely', days: 6, minutes: 60 });
    expect(Math.max(...short.sessions.map((s) => s.lengths))).toBeLessThan(Math.max(...long.sessions.map((s) => s.lengths)));
  });

  it('halves lengths in a 50 m pool and shows yards for a 25 yd pool', () => {
    const m25 = plan({ start: 'barely', minutes: 60 }).sessions[0];
    const m50 = plan({ start: 'barely', minutes: 60, pool: '50m' }).sessions[0];
    expect(m50.lengths).toBeLessThan(m25.lengths);
    expect(plan({ pool: '25yd' }).sessions[0].distance).toMatch(/yd$/);
  });

  it('flags sessions past step 10 as estimated', () => {
    const p = plan({ start: 'train', days: 6, minutes: 60 });
    expect(p.sessions.some((s) => s.step?.extrapolated)).toBe(true);
    expect(p.notes.some((n) => n.text.includes('estimated'))).toBe(true);
  });

  it('gives non-swimmers water-confidence sessions and points them to lessons', () => {
    const p = plan({ start: 'cant' });
    expect(p.sessions.every((s) => s.lengths === 0)).toBe(true);
    expect(p.notes[0].text).toMatch(/lessons/);
    expect(p.kcalPerSession).toBeUndefined();
  });

  it('only cites sources that exist', () => {
    for (const start of ['cant', 'barely', 'yes', 'train'] as const) {
      for (const n of plan({ start, css: start === 'train' ? 100 : undefined }).notes) {
        for (const id of n.sources) expect(sourceIds.has(id)).toBe(true);
      }
    }
  });

  it('uses CSS pace in the main set for experienced swimmers', () => {
    const p = plan({ start: 'train', css: 100 });
    expect(p.sessions[0].parts[2].detail).toMatch(/CSS pace \(1:40 each\), leave every 1:55/);
  });

  it('applies drill swaps by session id', () => {
    const base = plan({});
    const opts = swapOptions(data, base.sessions[0].parts[1].drill!.slug, 'freestyle', 'beginner');
    expect(opts.length).toBeGreaterThan(0);
    const swapped = plan({ swaps: { w1d1: opts[0].slug } });
    expect(swapped.sessions[0].parts[1].drill?.slug).toBe(opts[0].slug);
  });
});

describe('planner URL state', () => {
  it('round-trips through params', () => {
    const i: PlanInput = { start: 'train', goal: 'endurance', days: 4, minutes: 45, stroke: 'mixed', pool: '50m', css: 95, swaps: { w1d2: 'side-kick' }, weeks: 8, repeat: true };
    expect(inputFromParams(new URLSearchParams(inputToParams(i) as Record<string, string>))).toEqual(i);
  });
  it('rejects junk and keeps butterfly for experienced swimmers only', () => {
    const i = inputFromParams(new URLSearchParams('start=barely&days=99&stroke=butterfly&css=10&swap=bad'));
    expect(i).toMatchObject({ days: DEFAULT_INPUT.days, stroke: 'freestyle', css: undefined, swaps: {} });
  });
});

describe('pace helpers', () => {
  it('parses and formats pace', () => {
    expect(parsePace('1:45')).toBe(105);
    expect(parsePace('95')).toBe(95);
    expect(parsePace('nope')).toBeUndefined();
    expect(formatPace(105)).toBe('1:45');
  });
  it('computes CSS as (T400 − T200) / 2 per 100', () => {
    expect(cssFromTrials(400, 190)).toBe(105);
    expect(cssFromTrials(190, 400)).toBeUndefined();
  });
});

describe('planner drill choice', () => {
  it('never puts a standing drill (bobs) into a lap-swimming skill set', () => {
    for (const stroke of ['freestyle', 'breaststroke', 'backstroke', 'mixed'] as const) {
      for (const s of plan({ stroke, days: 6 }).sessions) {
        const slug = s.parts[1].drill?.slug;
        if (slug) expect(data.drills.find((d) => d.slug === slug)?.stroke).not.toBe('basics');
      }
    }
  });
  it("starts from the reader's level when the link has no start", () => {
    expect(inputFromParams(new URLSearchParams(''), 'train').start).toBe('train');
  });
});

describe('round 3 planner options', () => {
  it('builds 8-week plans', () => {
    expect(plan({ weeks: 8, days: 3 }).sessions).toHaveLength(24);
  });
  it('repeat makes each pair of weeks share the same sessions', () => {
    const p = plan({ weeks: 4, days: 2, minutes: 60, repeat: true });
    const lengths = (w: number) => p.sessions.filter((s) => s.week === w).map((s) => s.lengths);
    expect(lengths(1)).toEqual(lengths(2));
    expect(lengths(3)).toEqual(lengths(4));
    expect(lengths(3)[0]).toBeGreaterThan(lengths(1)[0]);
    expect(p.notes.some((n) => n.text.includes('repeated once'))).toBe(true);
  });
  it('offers sidestroke and elementary backstroke with their own drills', () => {
    for (const stroke of ['sidestroke', 'elementary_backstroke'] as const) {
      const p = plan({ stroke, days: 3 });
      expect(p.sessions[0].parts[2].label).toMatch(stroke === 'sidestroke' ? /Sidestroke/ : /Elementary backstroke/);
      const slug = p.sessions[0].parts[1].drill?.slug;
      expect(data.drills.find((d) => d.slug === slug)?.stroke).toBe(stroke);
    }
  });
  it('leaves calories unestimated for elementary backstroke (no Compendium MET)', () => {
    expect(plan({ stroke: 'elementary_backstroke' }).kcalPerSession).toBeUndefined();
  });
  it('keeps old links working (defaults to 4 weeks, no repeat)', () => {
    expect(inputFromParams(new URLSearchParams('start=barely'))).toMatchObject({ weeks: 4, repeat: false });
  });
});

