import { LEVELS, type AppData, type BodyArea, type Gear, type Goal, type Level, type StrokeKey } from '../types/swim';

/** One row in the library: a stroke or a drill, flattened for filtering. */
export interface LibraryItem {
  kind: 'stroke' | 'drill';
  slug: string;
  name: string;
  stroke: StrokeKey;
  level: Level;
  summary: string;
  bodyAreas: BodyArea[];
  goals: Goal[];
  gear: Gear[];
  /** Recreational MET if known, else vigorous. Drills have none. */
  met?: number;
  focus?: string;
  verified: boolean;
  /** First demonstration, for card thumbnails. */
  thumb?: { src: string; alt: string };
  searchText: string;
}

export function toItems(data: AppData): LibraryItem[] {
  const strokeAreas = new Map(data.strokes.map((s) => [s.key, s.bodyAreas]));
  const strokes: LibraryItem[] = data.strokes.map((s) => {
    const claims = [...s.steps, ...s.benefits, ...s.safety, ...s.mistakes, s.muscles];
    return {
      kind: 'stroke',
      slug: s.slug,
      name: s.name,
      stroke: s.key,
      level: s.level,
      summary: s.summary,
      bodyAreas: s.bodyAreas,
      goals: s.goals,
      gear: s.gear,
      met: s.met.recreational ?? s.met.vigorous,
      thumb: s.media?.[0] ? { src: s.media[0].src, alt: s.media[0].alt } : undefined,
      verified: claims.every((c) => c.status === 'verified'),
      searchText: [s.name, ...s.aka, s.summary, ...s.steps.map((c) => c.text)].join(' ').toLowerCase(),
    };
  });
  const drills: LibraryItem[] = data.drills.map((d) => ({
    kind: 'drill',
    slug: d.slug,
    name: d.name,
    stroke: d.stroke,
    level: d.level,
    summary: d.summary,
    bodyAreas: strokeAreas.get(d.stroke) ?? [],
    goals: ['technique'],
    gear: d.gear,
    focus: d.focus,
    verified: d.status === 'verified',
    searchText: [d.name, ...(d.aka ?? []), d.focus, d.summary, ...d.steps, ...d.cues].join(' ').toLowerCase(),
  }));
  return [...strokes, ...drills];
}

export interface Filters {
  q?: string;
  kind?: 'stroke' | 'drill';
  stroke?: string;
  level?: string;
  area?: string;
  goal?: string;
  gear?: string;
}

export const FILTER_KEYS = ['q', 'kind', 'stroke', 'level', 'area', 'goal', 'gear'] as const;

export function filtersFromParams(p: URLSearchParams): Filters {
  const f: Record<string, string> = {};
  for (const k of FILTER_KEYS) {
    const v = p.get(k);
    if (v) f[k] = v;
  }
  return f as Filters;
}

export function filterItems(items: LibraryItem[], f: Filters): LibraryItem[] {
  const words = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(
    (i) =>
      (!f.kind || i.kind === f.kind) &&
      (!f.stroke || i.stroke === f.stroke) &&
      (!f.level || i.level === f.level) &&
      (!f.area || i.bodyAreas.includes(f.area as BodyArea)) &&
      (!f.goal || i.goals.includes(f.goal as Goal)) &&
      (!f.gear || i.gear.includes(f.gear as Gear)) &&
      words.every((w) => i.searchText.includes(w)),
  );
}

export type SortKey = 'name' | 'level' | 'met' | 'stroke';

/**
 * Sort without hiding anything. With `near`, items closest to the reader's
 * level come first (the Level selector reorders, never filters).
 */
export function sortItems(items: LibraryItem[], key: SortKey | undefined, dir: 1 | -1 = 1, near?: Level): LibraryItem[] {
  const rank = (l: Level) => LEVELS.indexOf(l);
  return [...items].sort((a, b) => {
    if (key) {
      let d = 0;
      if (key === 'name') d = a.name.localeCompare(b.name);
      else if (key === 'level') d = rank(a.level) - rank(b.level);
      else if (key === 'stroke') d = a.stroke.localeCompare(b.stroke);
      else if (key === 'met') d = (a.met ?? -1) - (b.met ?? -1);
      if (d) return d * dir;
    }
    if (near) {
      const d = Math.abs(rank(a.level) - rank(near)) - Math.abs(rank(b.level) - rank(near));
      if (d) return d;
    }
    if (a.kind !== b.kind) return a.kind === 'stroke' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export interface LibraryGroup {
  stroke: StrokeKey;
  /** The stroke itself, if it passed the filters. */
  head?: LibraryItem;
  drills: LibraryItem[];
}

/**
 * Stroke-first view: each stroke followed by its own drills. Groups keep the
 * order in which their first item appears in `sorted`.
 */
export function groupByStroke(sorted: LibraryItem[]): LibraryGroup[] {
  const groups = new Map<StrokeKey, LibraryGroup>();
  for (const i of sorted) {
    const g = groups.get(i.stroke) ?? { stroke: i.stroke, drills: [] };
    if (i.kind === 'stroke') g.head = i;
    else g.drills.push(i);
    groups.set(i.stroke, g);
  }
  // Strokes lead, in the order the strokes themselves were sorted;
  // groups with only drills (e.g. Basics) go last.
  const pos = (g: LibraryGroup) => (g.head ? sorted.indexOf(g.head) : Infinity);
  return [...groups.values()].sort((a, b) => (pos(a) === pos(b) ? 0 : pos(a) < pos(b) ? -1 : 1));
}
