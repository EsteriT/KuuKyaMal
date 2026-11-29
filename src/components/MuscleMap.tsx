import type { Muscle } from '../types/swim';

type E = [cx: number, cy: number, rx: number, ry: number];
const mirror = ([cx, cy, rx, ry]: E): E[] => [[cx, cy, rx, ry], [100 - cx, cy, rx, ry]];

// Simplified, schematic regions on a 100×220 figure. Not anatomically exact.
const FRONT: Partial<Record<Muscle, E[]>> = {
  deltoids: mirror([31, 37, 7, 6]),
  pectoralis_major: mirror([42, 46, 9, 7]),
  biceps: mirror([22, 54, 5, 10]),
  forearms: mirror([22, 82, 5, 12]),
  rectus_abdominis: [[50, 72, 6, 16]],
  obliques: mirror([37, 75, 4, 11]),
  hip_flexors: mirror([42, 97, 5, 4]),
  adductors: mirror([46, 122, 3, 14]),
  quadriceps: mirror([39, 132, 6, 22]),
};
const BACK: Partial<Record<Muscle, E[]>> = {
  trapezius: [[50, 38, 14, 7]],
  deltoids: mirror([31, 37, 7, 6]),
  rotator_cuff: mirror([39, 46, 5, 4]),
  latissimus_dorsi: mirror([39, 62, 8, 14]),
  triceps: mirror([22, 54, 5, 10]),
  forearms: mirror([22, 82, 5, 12]),
  erector_spinae: [[50, 80, 5, 14]],
  gluteus: mirror([42, 104, 8, 8]),
  hamstrings: mirror([40, 134, 6, 20]),
  calves: mirror([40, 174, 5, 14]),
};

function Figure({ title, regions, primary, secondary }: {
  title: string; regions: Partial<Record<Muscle, E[]>>; primary: Set<Muscle>; secondary: Set<Muscle>;
}) {
  return (
    <svg viewBox="0 0 100 220" width="90" role="img" aria-label={`${title} view`}>
      <g fill="var(--body-fill)" stroke="var(--border)">
        <circle cx="50" cy="16" r="11" />
        <rect x="30" y="29" width="40" height="72" rx="12" />
        <rect x="16" y="33" width="12" height="70" rx="6" />
        <rect x="72" y="33" width="12" height="70" rx="6" />
        <rect x="32" y="98" width="16" height="102" rx="7" />
        <rect x="52" y="98" width="16" height="102" rx="7" />
      </g>
      {(Object.entries(regions) as [Muscle, E[]][]).map(([m, es]) => {
        const on = primary.has(m) ? 0.9 : secondary.has(m) ? 0.4 : 0;
        if (!on) return null;
        return es.map(([cx, cy, rx, ry], i) => (
          <ellipse key={m + i} cx={cx} cy={cy} rx={rx} ry={ry} fill="var(--accent)" fillOpacity={on} />
        ));
      })}
      <text x="50" y="216" textAnchor="middle" fontSize="9" fill="var(--text-muted)">{title}</text>
    </svg>
  );
}

export function MuscleMap({ primary, secondary }: { primary: Muscle[]; secondary: Muscle[] }) {
  const p = new Set(primary);
  const s = new Set(secondary);
  return (
    <div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Figure title="Front" regions={FRONT} primary={p} secondary={s} />
        <Figure title="Back" regions={BACK} primary={p} secondary={s} />
      </div>
      <div className="legend">
        <span><span className="sw" style={{ background: 'var(--accent)' }} />Main</span>
        <span><span className="sw" style={{ background: 'var(--accent)', opacity: 0.4 }} />Also used</span>
      </div>
    </div>
  );
}
