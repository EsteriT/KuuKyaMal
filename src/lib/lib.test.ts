import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AppData } from '../types/swim';
import { buildHash, parseHash } from './route';
import { filterItems, filtersFromParams, groupByStroke, sortItems, toItems } from './library';
import { effort, kcal } from './labels';

const data = JSON.parse(readFileSync(new URL('../../public/data/app-data.json', import.meta.url), 'utf-8')) as AppData;
const items = toItems(data);

describe('hash routes', () => {
  it('parses paths and params', () => {
    const r = parseHash('#/planner?x=1&y=two');
    expect(r.path).toBe('/planner');
    expect(r.params.get('y')).toBe('two');
    expect(parseHash('').path).toBe('/');
    expect(parseHash('#/').path).toBe('/');
  });
  it('builds hashes and drops empty values', () => {
    expect(buildHash('/', { s: 'freestyle', q: '' })).toBe('#/?s=freestyle');
    expect(buildHash('/sources')).toBe('#/sources');
  });
  it('round-trips', () => {
    const h = buildHash('/', { s: 'butterfly', level: 'beginner' });
    const r = parseHash(h);
    expect(buildHash(r.path, r.params)).toBe(h);
  });
});

describe('library filtering', () => {
  it('includes every stroke and drill', () => {
    expect(items).toHaveLength(data.strokes.length + data.drills.length);
  });
  it('filters by type, stroke and level together', () => {
    const r = filterItems(items, { kind: 'drill', stroke: 'freestyle' });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((i) => i.kind === 'drill' && i.stroke === 'freestyle')).toBe(true);
  });
  it('filters by body area and gear', () => {
    expect(filterItems(items, { area: 'chest' }).every((i) => i.bodyAreas.includes('chest'))).toBe(true);
    expect(filterItems(items, { gear: 'kickboard' }).every((i) => i.gear.includes('kickboard'))).toBe(true);
  });
  it('searches text with every word required', () => {
    expect(filterItems(items, { q: 'front crawl' }).map((i) => i.slug)).toContain('freestyle');
    expect(filterItems(items, { q: 'zzz-not-a-word' })).toEqual([]);
  });
  it('reads filters from URL params, ignoring unknown keys', () => {
    const f = filtersFromParams(new URLSearchParams('stroke=backstroke&s=x&level=beginner'));
    expect(f).toEqual({ stroke: 'backstroke', level: 'beginner' });
  });
  it('level reorders but never hides items', () => {
    const sorted = sortItems(items, undefined, 1, 'experienced');
    expect(sorted).toHaveLength(items.length);
    expect(sorted[0].level).toBe('experienced');
  });
  it('sorts by effort', () => {
    const strokes = sortItems(items.filter((i) => i.kind === 'stroke'), 'met', -1);
    expect(strokes[0].slug).toBe('butterfly');
  });
  it('marks strokes with any draft item as not verified', () => {
    expect(items.find((i) => i.slug === 'backstroke')?.verified).toBe(false);
    expect(items.find((i) => i.slug === 'freestyle')?.verified).toBe(true);
  });
});

describe('calorie estimate', () => {
  it('uses MET × 3.5 × kg / 200 per minute', () => {
    expect(kcal(5.8, 70, 30)).toBe(213);
    expect(kcal(13.8)).toBe(507);
  });
});

describe('stroke-first grouping', () => {
  it('puts each drill under its own stroke, strokes first', () => {
    const groups = groupByStroke(sortItems(items, undefined, 1, 'beginner'));
    for (const g of groups) for (const d of g.drills) expect(d.stroke).toBe(g.stroke);
    const firstHeadless = groups.findIndex((g) => !g.head);
    if (firstHeadless >= 0) expect(groups.slice(firstHeadless).every((g) => !g.head)).toBe(true);
    expect(groups.flatMap((g) => [g.head, ...g.drills]).filter(Boolean)).toHaveLength(items.length);
  });
});

describe('effort bands', () => {
  it('uses ACSM light/moderate/vigorous cut-offs', () => {
    expect(effort(2.5).label).toBe('Light');
    expect(effort(4.8).label).toBe('Moderate');
    expect(effort(5.9).label).toBe('Moderate');
    expect(effort(6).label).toBe('Vigorous');
    expect(effort(13.8).level).toBe(3);
  });
});

describe('drill synonyms', () => {
  it('finds drills by their other names', () => {
    expect(filterItems(items, { q: 'flutter kick' }).map((i) => i.slug)).toContain('kick-on-board');
    expect(filterItems(items, { q: 'egg beater' }).map((i) => i.slug)).toContain('eggbeater-kick');
  });
});

