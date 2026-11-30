import type { BodyArea, Gear, Goal, Level, Muscle, StrokeKey } from '../types/swim';

export const LEVEL_LABEL: Record<Level, string> = {
  first_swim: 'First swim',
  beginner: 'Beginner',
  improving: 'Improving',
  experienced: 'Experienced',
};

/** How the reader describes themself in the top bar ("I'm …"). */
export const ME_LABEL: Record<Level, string> = {
  first_swim: 'New to swimming',
  beginner: 'A beginner',
  improving: 'Improving',
  experienced: 'Experienced',
};

export const STROKE_LABEL: Record<StrokeKey, string> = {
  freestyle: 'Freestyle',
  backstroke: 'Backstroke',
  breaststroke: 'Breaststroke',
  butterfly: 'Butterfly',
  sidestroke: 'Sidestroke',
  elementary_backstroke: 'Elementary backstroke',
  treading_water: 'Treading water',
  basics: 'Basics',
};

export const BODY_AREA_LABEL: Record<BodyArea, string> = {
  shoulders: 'Shoulders', back: 'Back', chest: 'Chest', arms: 'Arms', core: 'Core', hips: 'Hips', legs: 'Legs',
};

export const GOAL_LABEL: Record<Goal, string> = {
  learn_to_swim: 'Learn to swim',
  fitness: 'Fitness',
  low_impact: 'Low impact',
  calorie_burn: 'Calorie burn',
  technique: 'Technique',
  endurance: 'Endurance',
  speed: 'Speed',
  relaxation: 'Relaxation',
};

export const GEAR_LABEL: Record<Gear, string> = {
  none: 'No gear', goggles: 'Goggles', kickboard: 'Kickboard', pull_buoy: 'Pull buoy',
  fins: 'Fins', paddles: 'Paddles', snorkel: 'Snorkel',
};

export const MUSCLE_LABEL: Record<Muscle, string> = {
  latissimus_dorsi: 'Lats (latissimus dorsi)',
  deltoids: 'Shoulders (deltoids)',
  rotator_cuff: 'Rotator cuff',
  pectoralis_major: 'Chest (pectoralis major)',
  triceps: 'Triceps',
  biceps: 'Biceps',
  forearms: 'Forearms',
  trapezius: 'Upper back (trapezius)',
  rectus_abdominis: 'Abs (rectus abdominis)',
  obliques: 'Obliques',
  erector_spinae: 'Lower back (erector spinae)',
  gluteus: 'Glutes',
  hip_flexors: 'Hip flexors',
  adductors: 'Inner thighs (adductors)',
  quadriceps: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

export type EffortBand = 'unknown' | 'light' | 'moderate' | 'vigorous';

/**
 * Plain-language effort from METs, using the standard ACSM bands
 * (light < 3, moderate 3–5.9, vigorous ≥ 6). `level` is 0–3 for the bar.
 * Strokes with no Compendium entry (e.g. elementary backstroke) pass
 * undefined and get "Not measured" instead of a guess.
 */
export function effort(met: number | undefined): { band: EffortBand; label: string; level: 0 | 1 | 2 | 3 } {
  if (met === undefined || !Number.isFinite(met)) return { band: 'unknown', label: 'Not measured', level: 0 };
  if (met < 3) return { band: 'light', label: 'Light', level: 1 };
  if (met < 6) return { band: 'moderate', label: 'Moderate', level: 2 };
  return { band: 'vigorous', label: 'Vigorous', level: 3 };
}

/** kcal ≈ MET × 3.5 × kg / 200 × minutes (standard ACSM conversion). */
export function kcal(met: number, kg = 70, minutes = 30): number {
  return Math.round(((met * 3.5 * kg) / 200) * minutes);
}
