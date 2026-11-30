/** Exact international yard in metres (1 yd = 0.9144 m). */
export const METRES_PER_YARD = 0.9144;

/** Parse "m:ss" (or "mm:ss") into total seconds. */
export function parseTrialTime(raw: string): number | undefined {
  const m = raw.trim().match(/^(\d{1,2}):([0-5]\d)$/);
  if (!m) return undefined;
  const total = Number(m[1]) * 60 + Number(m[2]);
  return total > 0 ? total : undefined;
}

/** Convert a 100-unit pace between metres and yards (rounded to nearest second). */
export function convertPace(secPer100: number, from: 'm' | 'yd'): number {
  return Math.round(from === 'm' ? secPer100 * METRES_PER_YARD : secPer100 / METRES_PER_YARD);
}

/** Format total seconds as "m:ss" or "h:mm:ss". */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

/** Compute SWOLF, stroke rate (strokes/min) and distance per stroke. */
export function calcSwolf(lengthDist: number, timeSec: number, strokes: number) {
  const swolf = Math.round(timeSec + strokes);
  const spm = timeSec > 0 ? (strokes / timeSec) * 60 : 0;
  const dps = strokes > 0 ? lengthDist / strokes : 0;
  return { swolf, spm, dps };
}
