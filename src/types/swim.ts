// Shared data contract for KuuKyaMal. scripts/build_data.py validates content
// against the same enums (keep the two in sync — see ENUMS in that script).

export const LEVELS = ['first_swim', 'beginner', 'improving', 'experienced'] as const;
export type Level = (typeof LEVELS)[number];

export const STROKE_KEYS = [
  'freestyle', 'backstroke', 'breaststroke', 'butterfly',
  'sidestroke', 'elementary_backstroke', 'treading_water', 'basics',
] as const;
export type StrokeKey = (typeof STROKE_KEYS)[number];

export const BODY_AREAS = ['shoulders', 'back', 'chest', 'arms', 'core', 'hips', 'legs'] as const;
export type BodyArea = (typeof BODY_AREAS)[number];

export const MUSCLES = [
  'latissimus_dorsi', 'deltoids', 'rotator_cuff', 'pectoralis_major', 'triceps', 'biceps',
  'forearms', 'trapezius', 'rectus_abdominis', 'obliques', 'erector_spinae', 'gluteus',
  'hip_flexors', 'adductors', 'quadriceps', 'hamstrings', 'calves',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const GOALS = ['learn_to_swim', 'fitness', 'low_impact', 'calorie_burn', 'technique', 'endurance', 'speed', 'relaxation'] as const;
export type Goal = (typeof GOALS)[number];

export const GEAR = ['none', 'goggles', 'kickboard', 'pull_buoy', 'fins', 'paddles', 'snorkel'] as const;
export type Gear = (typeof GEAR)[number];

/** basic = shown by default; deep = inside "Go deeper". */
export type Depth = 'basic' | 'deep';

/**
 * draft    = written from general coaching knowledge, source attached but
 *            not yet checked line-by-line against it.
 * verified = checked against the cited source.
 */
export type ReviewStatus = 'draft' | 'verified';

export interface Source {
  id: string;
  title: string;
  /** Short label for inline citations, e.g. "Swim England". */
  short: string;
  publisher: string;
  year: number;
  url: string;
  kind: 'research' | 'guideline' | 'coaching' | 'reference';
  license?: string;
  /** False when we could not open the page ourselves (e.g. HTTP 403). */
  accessVerified: boolean;
  notes?: string;
  /** Set when a source backs an app-wide feature rather than a single claim. */
  usedFor?: string;
}

/** A sentence-level claim that must point at one or more sources. */
/** What a benefit claim is about. Every stroke covers the first four. */
export const BENEFIT_TOPICS = ['fitness', 'muscles', 'joints', 'suits', 'health', 'technique'] as const;
export type BenefitTopic = (typeof BENEFIT_TOPICS)[number];

export interface Claim {
  text: string;
  sources: string[];
  depth: Depth;
  status: ReviewStatus;
  /** Set on stroke benefits: fitness, muscles, joints, who it suits, plus extras. */
  topic?: BenefitTopic;
}

export interface MetValues {
  recreational?: number;
  vigorous?: number;
  /** 2024 Adult Compendium codes, e.g. "18255". */
  compendiumCodes: string[];
}

export interface MediaCredit {
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  /** The file's page on its original host (e.g. Wikimedia Commons). */
  url: string;
}

export interface Media {
  /** Path under public/, served next to the page. */
  src: string;
  type: 'animation' | 'image';
  angle: 'side' | 'above' | 'front';
  alt: string;
  credit: MediaCredit;
}

export const PHASE_KINDS = ['arms', 'legs', 'breathing', 'body', 'timing'] as const;
export type PhaseKind = (typeof PHASE_KINDS)[number];

/** One step of a stroke cycle, in order, for the phase diagrams. */
export interface StrokePhase {
  /** Unique within the stroke, e.g. "catch". */
  id: string;
  name: string;
  kind: PhaseKind;
  /** Plain-language description with its citation. */
  claim: Claim;
}

export interface Stroke {
  id: string;
  slug: string;
  key: StrokeKey;
  name: string;
  aka: string[];
  level: Level;
  summary: string;
  met: MetValues;
  bodyAreas: BodyArea[];
  goals: Goal[];
  gear: Gear[];
  muscles: { primary: Muscle[]; secondary: Muscle[]; sources: string[]; status: ReviewStatus; note: string };
  steps: Claim[];
  benefits: Claim[];
  mistakes: { fault: string; fix: string; drillSlug?: string; sources: string[]; status: ReviewStatus }[];
  firstSession: string;
  safety: Claim[];
  drillSlugs: string[];
  /** Self-hosted demonstrations, best view first. */
  media: Media[];
  /** The stroke cycle in order (3–6 phases). */
  phases: StrokePhase[];
}

export interface Drill {
  id: string;
  slug: string;
  name: string;
  stroke: StrokeKey;
  level: Level;
  gear: Gear[];
  focus: string;
  summary: string;
  steps: string[];
  cues: string[];
  sources: string[];
  status: ReviewStatus;
  note?: string;
  /** Other names people search for, e.g. "flutter kick". */
  aka?: string[];
  relations: { progressionOf: string[]; fixes: string[] };
  /** Top-N similar drills, precomputed by TF-IDF in build_data.py. */
  similarSlugs: string[];
}

export interface IntegrityCheck {
  id: string;
  passed: boolean;
  detail: string;
}

export const GUIDE_KEYS = ['learn-to-swim', 'water-safety', 'injury-prevention', 'gear', 'pool-etiquette'] as const;
export type GuideKey = (typeof GUIDE_KEYS)[number];

export interface GuideSection {
  heading: string;
  /** Short intro line in plain words (no claims inside, so no citation needed). */
  intro?: string;
  claims: Claim[];
}

/** A Guides page article (#/guides?g=<slug>). Every fact is a cited Claim. */
export interface Guide {
  id: string;
  slug: GuideKey;
  title: string;
  summary: string;
  /** Who it's mainly for; the page can still show every guide to everyone. */
  level: Level;
  sections: GuideSection[];
  related: { strokes: string[]; drills: string[]; pages: ('planner' | 'compare' | 'library')[] };
}

export interface AppData {
  generatedAt: string;
  version: number;
  strokes: Stroke[];
  drills: Drill[];
  guides: Guide[];
  sources: Source[];
  checks: IntegrityCheck[];
}

/** Small first-paint payload: enough for the library table. */
export interface AppDataPreview {
  generatedAt: string;
  strokes: Pick<Stroke, 'slug' | 'name' | 'level' | 'summary' | 'met' | 'bodyAreas'>[];
  drills: Pick<Drill, 'slug' | 'name' | 'stroke' | 'level' | 'focus'>[];
}
