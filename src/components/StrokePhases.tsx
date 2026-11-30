import type { Source, StrokeKey, StrokePhase } from '../types/swim';
import { Cite, Draft } from './ClaimList';

const COMPETITIVE = new Set<StrokeKey>(['freestyle', 'backstroke', 'breaststroke', 'butterfly']);

/**
 * Original, flat schematic swimmer SVG for each phase of the 4 competitive strokes.
 * Uses only current theme CSS variables — no gradients, glows, blur or shadows.
 */
function PhaseSvg({ stroke, phase }: { stroke: StrokeKey; phase: StrokePhase }) {
  const id = `${stroke}:${phase.id}`;
  const waterY = 34;

  // Shared waterline + helper colours
  const body = 'var(--text-primary)';
  const muted = 'var(--text-muted)';
  const accent = 'var(--accent)';
  const water = 'var(--border)';

  const scene = (() => {
    switch (id) {
      // ---- FREESTYLE ----
      case 'freestyle:catch':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Streamlined body facing right */}
            <line x1="22" y1="40" x2="96" y2="38" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="38" r="7" fill={body} />
            {/* Extended front arm tipping down into high-elbow catch */}
            <path d="M92 38 L120 38 L128 54" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {/* Catch downward arrow */}
            <path d="M135 44 L135 58 M131 54 L135 58 L139 54" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'freestyle:pull':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="22" y1="40" x2="96" y2="38" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="38" r="7" fill={body} />
            {/* Arm sweeping back under chest */}
            <path d="M92 38 L86 58 L70 54" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {/* Backward propulsion arrow */}
            <path d="M104 66 L72 66 M78 62 L72 66 L78 70" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'freestyle:roll':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Front-on cross-section showing ~45 deg shoulder rotation */}
            <circle cx="80" cy="36" r="8" fill={body} />
            <line x1="56" y1="54" x2="104" y2="30" stroke={accent} strokeWidth="6" strokeLinecap="round" />
            {/* Rotation arc */}
            <path d="M48 30 A34 34 0 0 1 112 30" fill="none" stroke={muted} strokeWidth="1.8" strokeDasharray="3 3" />
            <path d="M108 25 L113 30 L107 33" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'freestyle:recovery':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="22" y1="42" x2="96" y2="40" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="40" r="7" fill={body} />
            {/* High-elbow over-water recovery */}
            <path d="M84 40 L98 16 L122 28" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M114 16 L128 24 M124 19 L128 24 L122 25" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'freestyle:breathe':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="22" y1="42" x2="96" y2="40" stroke={body} strokeWidth="6" strokeLinecap="round" />
            {/* Head turned to side with one eye in water */}
            <circle cx="106" cy="36" r="7" fill={accent} />
            <circle cx="108" cy="33" r="1.6" fill="var(--bg-elevated)" />
            {/* Extended lead arm */}
            <line x1="94" y1="40" x2="132" y2="40" stroke={muted} strokeWidth="4" strokeLinecap="round" />
            {/* Breath wave lines */}
            <path d="M115 24 Q120 20 125 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'freestyle:kick':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="62" y1="40" x2="112" y2="40" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="122" cy="40" r="7" fill={body} />
            {/* Alternating flutter kick from hips */}
            <line x1="62" y1="40" x2="22" y2="33" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <line x1="62" y1="40" x2="24" y2="52" stroke={muted} strokeWidth="4" strokeLinecap="round" />
            <path d="M16 32 L16 52 M13 36 L16 32 L19 36 M13 48 L16 52 L19 48" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      // ---- BACKSTROKE ----
      case 'backstroke:entry':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Supine body, head left-ish facing up */}
            <line x1="56" y1="42" x2="134" y2="44" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="46" cy="36" r="7" fill={body} />
            {/* Straight arm entering behind head (little finger first) */}
            <line x1="58" y1="42" x2="20" y2="28" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M18 22 L18 36 M14 32 L18 36 L22 32" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'backstroke:pull':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="54" y1="42" x2="134" y2="44" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="44" cy="36" r="7" fill={body} />
            {/* Bent-arm pull pushing toward feet */}
            <path d="M58 42 L74 62 L94 52" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M62 70 L98 70 M92 66 L98 70 L92 74" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'backstroke:exit':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="54" y1="42" x2="134" y2="44" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="44" cy="36" r="7" fill={body} />
            {/* Arm finishing at hip and lifting thumb-first */}
            <line x1="58" y1="42" x2="96" y2="42" stroke={muted} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="92" y1="42" x2="108" y2="24" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M112 34 L112 18 M108 22 L112 18 L116 22" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'backstroke:recovery':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="54" y1="42" x2="134" y2="44" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="44" cy="36" r="7" fill={body} />
            {/* Straight arm vertical over shoulder */}
            <line x1="62" y1="42" x2="62" y2="12" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M84 18 A28 28 0 0 0 42 18" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="3 3" />
            <path d="M46 14 L41 18 L47 21" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'backstroke:kick':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="42" y1="42" x2="96" y2="42" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="32" cy="36" r="7" fill={body} />
            {/* Upward flutter kick toward surface */}
            <line x1="96" y1="42" x2="136" y2="34" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <line x1="96" y1="42" x2="134" y2="54" stroke={muted} strokeWidth="4" strokeLinecap="round" />
            <path d="M142 32 L142 52 M139 36 L142 32 L145 36 M139 48 L142 52 L145 48" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'backstroke:head':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Flat horizontal alignment, ears in water, eyes straight up */}
            <line x1="52" y1="40" x2="136" y2="40" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="40" cy="36" r="7" fill={accent} />
            {/* Gaze line straight up */}
            <line x1="40" y1="26" x2="40" y2="12" stroke={accent} strokeWidth="2" strokeDasharray="3 2" />
            <path d="M36 16 L40 11 L44 16" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      // ---- BREASTSTROKE ----
      case 'breaststroke:glide':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Long streamlined glide */}
            <line x1="18" y1="42" x2="138" y2="42" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <circle cx="102" cy="40" r="7" fill={body} />
            <path d="M122 24 L144 24 M138 20 L144 24 L138 28" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'breaststroke:pull':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Top-down view: both arms sweeping out & in */}
            <line x1="22" y1="46" x2="86" y2="46" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="96" cy="46" r="7" fill={body} />
            <path d="M88 42 Q114 20 124 38" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M88 50 Q114 72 124 54" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case 'breaststroke:breathe':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Head & shoulders lifted slightly to breathe */}
            <line x1="24" y1="48" x2="96" y2="36" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="28" r="7" fill={accent} />
            <path d="M92 38 L108 50" fill="none" stroke={muted} strokeWidth="4" strokeLinecap="round" />
            <path d="M116 20 Q122 16 128 20" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'breaststroke:kick':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Top-down frog/whip kick */}
            <line x1="70" y1="46" x2="128" y2="46" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="114" cy="46" r="7" fill={body} />
            <path d="M70 43 L46 28 L24 38" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M70 49 L46 64 L24 54" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'breaststroke:timing':
        return (
          <>
            {/* 4-beat cycle schematic: Pull -> Breathe -> Kick -> Glide */}
            {[
              { x: 24, label: 'Pull', on: false },
              { x: 60, label: 'Breathe', on: false },
              { x: 96, label: 'Kick', on: false },
              { x: 132, label: 'Glide', on: true },
            ].map((s, i) => (
              <g key={s.label}>
                <circle cx={s.x} cy="34" r="11" fill={s.on ? accent : 'var(--bg-surface)'} stroke={s.on ? accent : muted} strokeWidth="2" />
                <text x={s.x} y="38" textAnchor="middle" fontSize="10" fontWeight="600" fill={s.on ? 'var(--on-accent)' : body}>{i + 1}</text>
                <text x={s.x} y="60" textAnchor="middle" fontSize="9.5" fill={muted}>{s.label}</text>
                {i < 3 && <line x1={s.x + 13} y1="34" x2={s.x + 23} y2="34" stroke={muted} strokeWidth="1.5" />}
              </g>
            ))}
          </>
        );

      // ---- BUTTERFLY ----
      case 'butterfly:entry':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="22" y1="44" x2="96" y2="40" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="40" r="7" fill={body} />
            {/* Both arms entering forward in front of shoulders */}
            <path d="M92 38 L128 36" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M92 42 L126 46" fill="none" stroke={muted} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M134 26 L134 40 M130 36 L134 40 L138 36" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'butterfly:pull':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="24" y1="42" x2="96" y2="38" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="38" r="7" fill={body} />
            {/* Simultaneous keyhole pull under body */}
            <path d="M92 38 L86 58 L64 52" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M100 68 L62 68 M68 64 L62 68 L68 72" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'butterfly:breathe':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="24" y1="48" x2="96" y2="36" stroke={body} strokeWidth="6" strokeLinecap="round" />
            {/* Chin skimming the surface */}
            <circle cx="106" cy="28" r="7" fill={accent} />
            <line x1="90" y1="40" x2="64" y2="50" stroke={muted} strokeWidth="4" strokeLinecap="round" />
            <path d="M116 22 Q122 18 128 22" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'butterfly:recovery':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="24" y1="42" x2="96" y2="40" stroke={body} strokeWidth="6" strokeLinecap="round" />
            <circle cx="106" cy="40" r="7" fill={body} />
            {/* Low wide arms sweeping forward over water */}
            <path d="M84 40 Q104 16 130 28" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M124 22 L131 28 L123 30" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'butterfly:kick':
        return (
          <>
            <line x1="8" y1={waterY} x2="152" y2={waterY} stroke={water} strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Undulating dolphin wave from chest through hips to feet */}
            <path d="M20 50 Q48 26 78 44 T122 38" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <circle cx="128" cy="36" r="7" fill={body} />
            <path d="M22 36 L22 58 M18 53 L22 58 L26 53" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      default:
        return null;
    }
  })();

  if (!scene) return null;

  return (
    <svg
      className="phase-svg"
      viewBox="0 0 160 80"
      role="img"
      aria-label={`${phase.name} diagram: ${phase.claim.text}`}
    >
      {scene}
    </svg>
  );
}

export function StrokePhases({
  stroke,
  phases,
  sources,
}: {
  stroke: StrokeKey;
  phases: StrokePhase[];
  sources: Map<string, Source>;
}) {
  if (!phases || phases.length === 0) return null;
  const hasVisuals = COMPETITIVE.has(stroke);

  return (
    <section aria-labelledby="drawer-phases">
      <h3 id="drawer-phases">Phases</h3>
      <div className="phases-strip" role="list" aria-label="Stroke phases in order">
        {phases.map((p, idx) => (
          <figure key={p.id} className="phase-card" role="listitem">
            {hasVisuals && <PhaseSvg stroke={stroke} phase={p} />}
            <figcaption className="phase-cap">
              <div className="phase-head">
                <strong>{idx + 1}. {p.name}</strong>
                <span className="chip">{p.kind}</span>
              </div>
              <p>
                {p.claim.text}
                <Cite ids={p.claim.sources} sources={sources} />
                <Draft status={p.claim.status} />
              </p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
