import { describe, expect, it } from 'vitest';
import { calcSwolf, convertPace, formatDuration, parseTrialTime } from './toolsMath';

describe('ToolsPage calculators', () => {
  it('parses trial times in m:ss format and rejects invalid inputs', () => {
    expect(parseTrialTime('7:00')).toBe(420);
    expect(parseTrialTime('3:15')).toBe(195);
    expect(parseTrialTime('0:00')).toBeUndefined();
    expect(parseTrialTime('3:75')).toBeUndefined();
    expect(parseTrialTime('abc')).toBeUndefined();
  });

  it('converts paces accurately between 100 m and 100 yd', () => {
    expect(convertPace(110, 'm')).toBe(101);
    expect(convertPace(100, 'yd')).toBe(109);
  });

  it('formats durations with and without hours', () => {
    expect(formatDuration(440)).toBe('7:20');
    expect(formatDuration(3665)).toBe('1:01:05');
  });

  it('computes SWOLF, stroke rate and distance per stroke', () => {
    const res = calcSwolf(25, 25, 20);
    expect(res.swolf).toBe(45);
    expect(res.spm).toBeCloseTo(48, 5);
    expect(res.dps).toBeCloseTo(1.25, 5);
  });
});
