// Rule-based swim plan builder. Pure and deterministic: the same inputs always
// give the same plan. Every number is either taken from a cited source or
// marked as our own estimate in `notes`.
import { LEVELS, type AppData, type Drill, type Level, type StrokeKey } from '../types/swim';

export type Start = 'cant' | 'barely' | 'yes' | 'train';
export type PlanGoal = 'fitness' | 'technique' | 'endurance';
export type PoolKey = '25m' | '25yd' | '50m';
export type PlanStroke =
  | 'freestyle' | 'backstroke' | 'breaststroke' | 'butterfly'
  | 'sidestroke' | 'elementary_backstroke' | 'mixed';

export interface PlanInput {
  start: Start;
  goal: PlanGoal;
  days: number;    // 1–6 per week
  minutes: number; // per session
  stroke: PlanStroke;
  pool: PoolKey;
  /** Critical Swim Speed in seconds per 100 (experienced swimmers only). */
  css?: number;
  /** Drill swaps: session id (e.g. "w1d2") → drill slug. */
  swaps: Record<string, string>;
  /** Plan length in weeks (4 or 8). */
  weeks: number;
  /**
   * Repeat each week once before moving on: progress at half speed.
   * Swim England: "start at session 1 and repeat" if a session feels hard.
   */
  repeat: boolean;
}

/** Default plan length; see WEEK_OPTIONS. */
export const WEEKS = 4;
export const WEEK_OPTIONS = [4, 8];
/** Restful strokes for beginners (not offered to non-swimmers). */
export const BEGINNER_STROKES: PlanStroke[] = ['sidestroke', 'elementary_backstroke'];
export const DAYS = [1, 2, 3, 4, 5, 6];
export const MINUTES = [20, 30, 45, 60];

export const DEFAULT_INPUT: PlanInput = {
  start: 'barely', goal: 'fitness', days: 2, minutes: 30, stroke: 'freestyle', pool: '25m', swaps: {}, weeks: 4, repeat: false,
};

export const START_LEVEL: Record<Start, Level> = {
  cant: 'first_swim', barely: 'beginner', yes: 'improving', train: 'experienced',
};

/** The reader's "I'm …" level → where the planner starts if the link doesn't say. */
export const LEVEL_START: Record<Level, Start> = {
  first_swim: 'cant', beginner: 'barely', improving: 'yes', experienced: 'train',
};

/** Swim England 20-session programme, sessions 1–10 (25 m lengths). Source: se_fitness_programme. */
export const SE_LENGTHS = [12, 14, 18, 20, 24, 28, 30, 32, 36, 38];
/**
 * Sessions 11–20 are member-only. Swim England says the programme ends at
 * "more than 70 lengths", so we fill the gap with even steps to 70.
 * This is OUR extrapolation and the UI labels it as such.
 */
export const EXTRAPOLATED = [41, 44, 47, 50, 53, 56, 59, 62, 66, 70];
const STEPS = [...SE_LENGTHS, ...EXTRAPOLATED];

/** Where each level joins the programme. Swim England: "start at session 1 and repeat, or a later session". */
const START_STEP: Record<Exclude<Start, 'cant'>, number> = { barely: 0, yes: 5, train: 9 };

/**
 * Our estimate of time per 100 including rests (seconds), used only to keep a
 * session inside the minutes you have. Not from a source; shown in the notes.
 */
const EST_PACE_PER_100: Record<Exclude<Start, 'cant'>, number> = { barely: 240, yes: 180, train: 150 };

const POOL: Record<PoolKey, { len: number; unit: 'm' | 'yd' }> = {
  '25m': { len: 25, unit: 'm' }, '25yd': { len: 25, unit: 'yd' }, '50m': { len: 50, unit: 'm' },
};

export type PartKind = 'warm' | 'skill' | 'main' | 'down';

export interface PlanPart {
  kind: PartKind;
  label: string;
  lengths: number;
  distance: string;
  detail: string;
  drill?: Pick<Drill, 'slug' | 'name'>;
  /** Present when this part's drill can be swapped. */
  swapKey?: string;
}

export interface PlanSession {
  id: string;
  week: number;
  day: number;
  title: string;
  step?: { n: number; extrapolated: boolean };
  lengths: number;
  distance: string;
  parts: PlanPart[];
}

export interface PlanNote { text: string; sources: string[] }

export interface Plan {
  input: PlanInput;
  level: Level;
  sessions: PlanSession[];
  weeklyMinutes: number;
  kcalPerSession?: number;
  notes: PlanNote[];
}

// ------------------------------------------------------------------ input ---

const START_KEYS: Start[] = ['cant', 'barely', 'yes', 'train'];
const GOAL_KEYS: PlanGoal[] = ['fitness', 'technique', 'endurance'];
const STROKE_KEYS: PlanStroke[] = ['freestyle', 'backstroke', 'breaststroke', 'butterfly', 'sidestroke', 'elementary_backstroke', 'mixed'];
const POOL_KEYS: PoolKey[] = ['25m', '25yd', '50m'];

/** Read and sanitise planner settings from the URL. Unknown values fall back to defaults. */
export function inputFromParams(p: URLSearchParams, fallbackStart: Start = DEFAULT_INPUT.start): PlanInput {
  const pick = <T extends string>(k: string, allowed: T[], d: T) => (allowed.includes(p.get(k) as T) ? (p.get(k) as T) : d);
  const num = (k: string, allowed: number[], d: number) => (allowed.includes(Number(p.get(k))) ? Number(p.get(k)) : d);
  const start = pick('start', START_KEYS, fallbackStart);
  let stroke = pick('stroke', STROKE_KEYS, DEFAULT_INPUT.stroke);
  // Butterfly only makes sense for experienced swimmers.
  if (stroke === 'butterfly' && start !== 'train') stroke = 'freestyle';
  const cssRaw = Number(p.get('css'));
  const swaps: Record<string, string> = {};
  for (const pair of (p.get('swap') ?? '').split(',')) {
    const [k, v] = pair.split(':');
    if (k && v && /^w\dd\d$/.test(k) && /^[a-z0-9-]+$/.test(v)) swaps[k] = v;
  }
  return {
    start,
    goal: pick('goal', GOAL_KEYS, DEFAULT_INPUT.goal),
    days: num('days', DAYS, DEFAULT_INPUT.days),
    minutes: num('min', MINUTES, DEFAULT_INPUT.minutes),
    stroke,
    pool: pick('pool', POOL_KEYS, DEFAULT_INPUT.pool),
    css: start === 'train' && cssRaw >= 50 && cssRaw <= 300 ? Math.round(cssRaw) : undefined,
    swaps,
    weeks: num('weeks', WEEK_OPTIONS, DEFAULT_INPUT.weeks),
    repeat: p.get('repeat') === '1',
  };
}

export function inputToParams(i: PlanInput): Record<string, string | undefined> {
  const swap = Object.entries(i.swaps).map(([k, v]) => `${k}:${v}`).join(',');
  return {
    start: i.start, goal: i.goal, days: String(i.days), min: String(i.minutes),
    stroke: i.stroke, pool: i.pool, css: i.css ? String(i.css) : undefined, swap: swap || undefined,
    weeks: i.weeks !== WEEKS ? String(i.weeks) : undefined, repeat: i.repeat ? '1' : undefined,
  };
}

/** "1:45" or "105" → seconds. Returns undefined if it can't be read. */
export function parsePace(s: string): number | undefined {
  const m = s.trim().match(/^(\d{1,2}):([0-5]\d)$/);
  const sec = m ? Number(m[1]) * 60 + Number(m[2]) : /^\d{2,3}$/.test(s.trim()) ? Number(s) : NaN;
  return sec >= 50 && sec <= 300 ? sec : undefined;
}

export function formatPace(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
}

/** CSS from a 400 and a 200 time trial, in seconds per 100: (T400 − T200) / 2. Source: scott2024_css. */
export function cssFromTrials(t400: number, t200: number): number | undefined {
  if (!(t400 > t200 && t200 > 0)) return undefined;
  return Math.round((t400 - t200) / 2);
}

// ------------------------------------------------------------- generator ---

function distance(lengths: number, pool: PoolKey): string {
  const p = POOL[pool];
  return `${lengths * p.len} ${p.unit}`;
}

/** Convert 25-length equivalents to whole lengths of the chosen pool (min 1). */
function toPool(len25: number, pool: PoolKey): number {
  return Math.max(1, pool === '50m' ? Math.round(len25 / 2) : Math.round(len25));
}

function strokeFor(input: PlanInput, n: number): StrokeKey {
  if (input.stroke !== 'mixed') return input.stroke;
  const rota: StrokeKey[] = input.start === 'train'
    ? ['freestyle', 'backstroke', 'breaststroke', 'butterfly']
    : ['freestyle', 'breaststroke', 'backstroke'];
  return rota[n % rota.length];
}

function drillsFor(data: AppData, stroke: StrokeKey, level: Level): Drill[] {
  const max = LEVELS.indexOf(level) + 1;
  const own = data.strokes.find((s) => s.key === stroke)?.drillSlugs ?? [];
  const list = own
    .map((slug) => data.drills.find((d) => d.slug === slug))
    // Only drills you swim along the pool (not standing drills like bobs).
    .filter((d): d is Drill => !!d && d.stroke === stroke && LEVELS.indexOf(d.level) <= max);
  return list.length ? list : data.drills.filter((d) => d.stroke === stroke);
}

/** Drills you can swap to for a given part: same stroke first, then TF-IDF neighbours. */
export function swapOptions(data: AppData, current: string, stroke: StrokeKey, level: Level): Drill[] {
  const cur = data.drills.find((d) => d.slug === current);
  const pool = [...drillsFor(data, stroke, level), ...(cur?.similarSlugs ?? []).map((s) => data.drills.find((d) => d.slug === s)).filter((d): d is Drill => !!d)];
  const seen = new Set<string>([current]);
  return pool.filter((d) => !seen.has(d.slug) && !!seen.add(d.slug)).slice(0, 5);
}

function mainSet(lengths: number, input: PlanInput, poolLen: number, unit: string): string {
  const repLen = input.start === 'barely' ? 2 : 4; // lengths per rep (25 m-equivalent pools)
  const per = input.pool === '50m' ? Math.max(1, repLen / 2) : repLen;
  const repDist = per * poolLen;
  if (input.goal === 'endurance' && lengths >= per * 2) {
    const reps = Math.max(1, Math.floor(lengths / (per * 2)));
    const rest = lengths - reps * per * 2;
    return `${reps} × ${repDist * 2} ${unit} steady, 30 s rest between${rest ? `, then ${rest * poolLen} ${unit} easy` : ''}`;
  }
  const reps = Math.max(1, Math.floor(lengths / per));
  const rest = lengths - reps * per;
  let pace = input.start === 'barely' ? 'easy, rest 30–45 s between' : 'steady, rest 20–30 s between';
  if (input.start === 'train' && input.css) {
    const target = Math.round((input.css * repDist) / 100);
    pace = `at CSS pace (${formatPace(target)} each), leave every ${formatPace(target + 15)}`;
  }
  const tech = input.goal === 'technique' ? ' Focus on one cue from the stroke page each rep.' : '';
  return `${reps} × ${repDist} ${unit} ${pace}${rest ? `, then ${rest * poolLen} ${unit} easy` : ''}.${tech}`;
}

function waterConfidenceSession(data: AppData, input: PlanInput, n: number, week: number, day: number): PlanSession {
  const id = `w${week}d${day}`;
  const order = ['bobs', 'back-kick', 'kick-on-board'];
  const base = order[n % order.length];
  const slug = input.swaps[id] ?? base;
  const d = data.drills.find((x) => x.slug === slug) ?? data.drills.find((x) => x.slug === base);
  const m = input.minutes;
  return {
    id, week, day, title: `Week ${week} · Session ${day}`, lengths: 0, distance: `${m} min`,
    parts: [
      { kind: 'warm', label: 'Warm up', lengths: 0, distance: `${Math.round(m * 0.2)} min`, detail: 'Walk slowly across the shallow end and get your shoulders wet. Hold the wall whenever you like.' },
      { kind: 'skill', label: 'Skill practice', lengths: 0, distance: `${Math.round(m * 0.45)} min`, detail: 'Short goes with plenty of rest, holding the wall or a float.', drill: d && { slug: d.slug, name: d.name }, swapKey: id },
      { kind: 'main', label: 'Confidence', lengths: 0, distance: `${Math.round(m * 0.25)} min`, detail: 'Practise floating on your front and back for a few seconds at a time, standing up between goes.' },
      { kind: 'down', label: 'Cool down', lengths: 0, distance: `${Math.round(m * 0.1)} min`, detail: 'Relaxed walking in the shallow end.' },
    ],
  };
}

export function buildPlan(data: AppData, input: PlanInput): Plan {
  const level = START_LEVEL[input.start];
  const pool = POOL[input.pool];
  const sessions: PlanSession[] = [];
  let n = 0;
  for (let week = 1; week <= input.weeks; week++) {
    for (let day = 1; day <= input.days; day++, n++) {
      if (input.start === 'cant') {
        sessions.push(waterConfidenceSession(data, input, n, week, day));
        continue;
      }
      const id = `w${week}d${day}`;
      // With "repeat", weeks 1–2 share week 1's sessions, 3–4 share week 2's, and so on.
      const progress = input.repeat ? Math.floor((week - 1) / 2) * input.days + (day - 1) : n;
      const stepIdx = Math.min(START_STEP[input.start] + progress, STEPS.length - 1);
      const pace = input.start === 'train' && input.css ? input.css * 1.25 : EST_PACE_PER_100[input.start];
      const fit25 = Math.floor((input.minutes * 60) / (pace / 4)); // 25 m lengths that fit in the time
      const total25 = Math.max(8, Math.min(STEPS[stepIdx], fit25));
      const stroke = strokeFor(input, n);
      const drills = drillsFor(data, stroke, level);
      const base = drills[n % Math.max(1, drills.length)];
      const chosen = data.drills.find((d) => d.slug === input.swaps[id]) ?? base;

      // Swim England's four-part structure; the percentage split is ours.
      const warm = toPool(total25 * 0.2, input.pool);
      const skill = toPool(total25 * 0.25, input.pool);
      const down = toPool(total25 * 0.1, input.pool);
      const main = Math.max(1, toPool(total25, input.pool) - warm - skill - down);
      const total = warm + skill + main + down;
      const strokeName = data.strokes.find((s) => s.key === stroke)?.name ?? stroke;

      sessions.push({
        id, week, day,
        title: `Week ${week} · Session ${day}`,
        step: { n: stepIdx + 1, extrapolated: stepIdx >= SE_LENGTHS.length },
        lengths: total,
        distance: distance(total, input.pool),
        parts: [
          { kind: 'warm', label: 'Warm up', lengths: warm, distance: distance(warm, input.pool), detail: `Easy ${strokeName.toLowerCase()} or any stroke. Relax and glide, raising your pulse gradually.` },
          { kind: 'skill', label: 'Skill set', lengths: skill, distance: distance(skill, input.pool), detail: chosen ? `${chosen.name}: ${chosen.summary}` : 'Easy technique work.', drill: chosen && { slug: chosen.slug, name: chosen.name }, swapKey: chosen ? id : undefined },
          { kind: 'main', label: `Main set · ${strokeName}`, lengths: main, distance: distance(main, input.pool), detail: mainSet(main, input, pool.len, pool.unit) },
          { kind: 'down', label: 'Swim down', lengths: down, distance: distance(down, input.pool), detail: 'Very easy swimming, then stretch (Swim England suggests holding each stretch 30–40 s after training).' },
        ],
      });
    }
  }

  const met = (() => {
    if (input.start === 'cant') return undefined;
    const keys = input.stroke === 'mixed' ? ['freestyle', 'breaststroke', 'backstroke'] : [input.stroke];
    const vals = keys.map((k) => {
      const s = data.strokes.find((x) => x.key === k);
      return input.start === 'train' ? s?.met.vigorous ?? s?.met.recreational : s?.met.recreational ?? s?.met.vigorous;
    }).filter((v): v is number => !!v);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;
  })();

  const weeklyMinutes = input.days * input.minutes;
  const notes: PlanNote[] = [];
  if (input.start === 'cant') {
    notes.push({ text: "If you can't swim yet, the safest and quickest way to learn is lessons with a qualified teacher. Swim England's adult framework has four stages, from complete beginner upward. Use these sessions alongside lessons, in the shallow end, never alone.", sources: ['swim_england_adult', 'who_drowning'] });
  } else {
    notes.push({ text: "Session distances follow Swim England's 20-session fitness programme: 12 lengths in session 1, up to 38 by session 10. Each session has a warm up, skill set, main set and swim down. If a session feels hard, repeat it before moving on.", sources: ['se_fitness_programme'] });
    if (input.repeat) {
      notes.push({ text: 'Each week is repeated once before moving on, so the plan builds at half speed. Swim England suggests repeating sessions until you feel ready.', sources: ['se_fitness_programme'] });
    }
    if (sessions.some((s) => s.step?.extrapolated)) {
      notes.push({ text: "Sessions marked 'estimated' go beyond the published sessions 1–10. Swim England says the programme reaches more than 70 lengths, and we've filled in even steps to get there.", sources: ['se_fitness_programme'] });
    }
    notes.push({ text: 'Session length is capped to fit your time, using our own estimate of pace including rests. The split between warm up, skill set, main set and swim down, the rest times and the CSS send-off times are also our suggestions, not from a source.', sources: [] });
  }
  if (input.start === 'train' && input.css) {
    notes.push({ text: 'CSS (Critical Swim Speed) comes from a 400 m and a 200 m time trial and is reliable to retest. It can slightly overestimate the pace you can hold for a long time, so treat the target as a ceiling.', sources: ['scott2024_css'] });
  }
  notes.push({ text: `This plan is about ${weeklyMinutes} minutes a week. The WHO recommends 150–300 minutes of moderate activity, or 75–150 minutes of vigorous activity, each week. Swimming counts towards this.`, sources: ['who2020'] });
  notes.push({ text: "Warm up gently and don't jump straight into hard strokes such as butterfly.", sources: ['se_warmup'] });

  return {
    input, level, sessions, weeklyMinutes,
    kcalPerSession: met ? Math.round(((met * 3.5 * 70) / 200) * input.minutes) : undefined,
    notes,
  };
}
