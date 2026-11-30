import { useMemo, useState } from 'react';
import { effort, kcal } from '../lib/labels';
import { cssFromTrials, formatPace, parsePace } from '../lib/planner';
import type { AppData, Source } from '../types/swim';
import { calcSwolf, convertPace, formatDuration, parseTrialTime } from './toolsMath';

function findSource(sources: Source[], needle: string): Source | undefined {
  const q = needle.toLowerCase();
  return (
    sources.find((s) => s.id.toLowerCase().includes(q)) ??
    sources.find((s) => s.short.toLowerCase().includes(q)) ??
    sources.find((s) => s.title.toLowerCase().includes(q))
  );
}

function ToolCaption({ source, note }: { source?: Source; note: string }) {
  return (
    <p className="compare-caption">
      {source && (
        <>
          Source: <a href={source.url} target="_blank" rel="noreferrer">{source.short}</a>.{' '}
        </>
      )}
      {note}
    </p>
  );
}

export function ToolsPage({ data }: { data: AppData }) {
  const compendium = useMemo(() => findSource(data.sources, 'compendium'), [data.sources]);
  const cssSource = useMemo(
    () => data.sources.find((s) => s.id === 'scott2024_css') ?? findSource(data.sources, 'scott'),
    [data.sources],
  );

  // 1. Calorie estimator state
  const [strokeSlug, setStrokeSlug] = useState(data.strokes[0]?.slug ?? '');
  const [intensity, setIntensity] = useState<'recreational' | 'vigorous'>('recreational');
  const [kgStr, setKgStr] = useState('70');
  const [minStr, setMinStr] = useState('30');

  const activeStroke = data.strokes.find((s) => s.slug === strokeSlug) ?? data.strokes[0];
  const hasEasy = Boolean(activeStroke?.met.recreational);
  const hasHard = Boolean(activeStroke?.met.vigorous);
  const effectiveIntensity: 'recreational' | 'vigorous' =
    intensity === 'recreational' && hasEasy ? 'recreational'
      : intensity === 'vigorous' && hasHard ? 'vigorous'
      : hasEasy ? 'recreational' : 'vigorous';
  const activeMet = activeStroke?.met[effectiveIntensity];
  const kgVal = Number(kgStr);
  const minVal = Number(minStr);
  const validKcal = Number.isFinite(kgVal) && kgVal >= 20 && kgVal <= 250 && Number.isFinite(minVal) && minVal >= 1 && minVal <= 300;
  const estKcal = activeMet && validKcal ? kcal(activeMet, kgVal, minVal) : undefined;

  // 2. CSS state
  const [t400Str, setT400Str] = useState('7:00');
  const [t200Str, setT200Str] = useState('3:15');
  const t400 = parseTrialTime(t400Str);
  const t200 = parseTrialTime(t200Str);
  const cssSec = t400 && t200 ? cssFromTrials(t400, t200) : undefined;
  const cssSpeed = cssSec ? 100 / cssSec : undefined;

  // 3. SWOLF state
  const [poolLen, setPoolLen] = useState<'25m' | '25yd' | '50m'>('25m');
  const [lapSecStr, setLapSecStr] = useState('25');
  const [lapStrokesStr, setLapStrokesStr] = useState('18');
  const lapSec = Number(lapSecStr);
  const lapStrokes = Number(lapStrokesStr);
  const poolDist = poolLen === '50m' ? 50 : 25;
  const poolUnit = poolLen === '25yd' ? 'yd' : 'm';
  const swolfRes =
    Number.isFinite(lapSec) && lapSec > 0 && lapSec <= 300 && Number.isFinite(lapStrokes) && lapStrokes > 0 && lapStrokes <= 200
      ? calcSwolf(poolDist, lapSec, lapStrokes)
      : undefined;

  // 4. Pace converter state
  const [paceStr, setPaceStr] = useState('1:50');
  const [paceFrom, setPaceFrom] = useState<'m' | 'yd'>('m');
  const paceSec = parsePace(paceStr);
  const convertedSec = paceSec ? convertPace(paceSec, paceFrom) : undefined;
  const pacePer100m = paceSec ? (paceFrom === 'm' ? paceSec : convertPace(paceSec, 'yd')) : undefined;
  const pacePer100yd = paceSec ? (paceFrom === 'yd' ? paceSec : convertPace(paceSec, 'm')) : undefined;

  return (
    <div className="tools">
      <div className="page-head">
        <div>
          <h1>Calculators</h1>
          <p className="muted">Calories, Critical Swim Speed, SWOLF efficiency and metres ↔ yards pace conversion.</p>
        </div>
      </div>

      <div className="tools-grid">
        {/* 1. Calorie estimator */}
        <section className="tool-card" aria-labelledby="tool-kcal">
          <h2 id="tool-kcal">Calorie estimator</h2>
          <div className="tool-fields">
            <label className="field">
              <span>Stroke</span>
              <select
                className="select"
                value={activeStroke?.slug ?? ''}
                onChange={(e) => setStrokeSlug(e.target.value)}
              >
                {data.strokes.map((s) => (
                  <option key={s.slug} value={s.slug}>{s.name}</option>
                ))}
              </select>
            </label>
            <fieldset className="q">
              <legend>Effort</legend>
              <div className="chips" role="radiogroup" aria-label="Effort">
                <button
                  type="button"
                  role="radio"
                  aria-checked={effectiveIntensity === 'recreational'}
                  disabled={!hasEasy}
                  className="pill small"
                  onClick={() => setIntensity('recreational')}
                >
                  Easy
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={effectiveIntensity === 'vigorous'}
                  disabled={!hasHard}
                  className="pill small"
                  onClick={() => setIntensity('vigorous')}
                >
                  Hard
                </button>
              </div>
            </fieldset>
            <div className="tool-row">
              <label className="field">
                <span>Body weight (kg)</span>
                <input
                  type="number"
                  className="text-input mono"
                  min={20}
                  max={250}
                  step={1}
                  value={kgStr}
                  onChange={(e) => setKgStr(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Duration (min)</span>
                <input
                  type="number"
                  className="text-input mono"
                  min={1}
                  max={300}
                  step={5}
                  value={minStr}
                  onChange={(e) => setMinStr(e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="tool-result">
            <div className="stat">
              <div className="stat-label">Estimated burn</div>
              <div className="stat-value">{estKcal !== undefined ? `≈ ${estKcal} kcal` : '—'}</div>
              <div className="stat-label">
                {activeMet
                  ? `${effort(activeMet).label} · ${activeMet.toFixed(1)} MET`
                  : !hasEasy && !hasHard
                    ? 'Not measured in the 2024 Compendium'
                    : 'Enter valid weight and minutes'}
              </div>
            </div>
          </div>

          <ToolCaption
            source={compendium}
            note={`Formula: MET × 3.5 × kg ÷ 200 × min.${activeStroke?.met.compendiumCodes.length ? ` Codes: ${activeStroke.met.compendiumCodes.join(', ')}.` : ''}`}
          />
        </section>

        {/* 2. Critical Swim Speed (CSS) */}
        <section className="tool-card" aria-labelledby="tool-css">
          <h2 id="tool-css">Critical Swim Speed (CSS)</h2>
          <p className="muted tool-desc">Enter recent all-out 400 m and 200 m time trials (m:ss) to estimate your critical swim speed: the pace you can roughly sustain for a long swim.</p>
          <div className="tool-row">
            <label className="field">
              <span>400 m time</span>
              <input
                type="text"
                className="text-input mono"
                inputMode="numeric"
                placeholder="7:00"
                value={t400Str}
                onChange={(e) => setT400Str(e.target.value)}
                aria-invalid={!cssSec}
              />
            </label>
            <label className="field">
              <span>200 m time</span>
              <input
                type="text"
                className="text-input mono"
                inputMode="numeric"
                placeholder="3:15"
                value={t200Str}
                onChange={(e) => setT200Str(e.target.value)}
                aria-invalid={!cssSec}
              />
            </label>
          </div>

          {cssSec && cssSpeed ? (
            <>
              <div className="tool-result tool-result-2">
                <div className="stat">
                  <div className="stat-label">CSS pace / 100 m</div>
                  <div className="stat-value">{formatPace(cssSec)}</div>
                </div>
                <div className="stat">
                  <div className="stat-label">Speed</div>
                  <div className="stat-value">{cssSpeed.toFixed(2)} m/s</div>
                </div>
              </div>
              <table className="lib tool-table">
                <thead>
                  <tr>
                    <th scope="col">Zone <span className="chip">our suggestion</span></th>
                    <th scope="col" style={{ textAlign: 'right' }}>Target / 100 m</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ cursor: 'default' }}>
                    <td>Easy aerobic (CSS + 10s)</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{formatPace(cssSec + 10)}</td>
                  </tr>
                  <tr style={{ cursor: 'default' }}>
                    <td>Threshold / CSS</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{formatPace(cssSec)}</td>
                  </tr>
                  <tr style={{ cursor: 'default' }}>
                    <td>Fast intervals (CSS − 5s)</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{formatPace(Math.max(40, cssSec - 5))}</td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <p className="field-error" role="alert">Enter both times as m:ss, with the 400 m time slower than the 200 m time.</p>
          )}

          <ToolCaption
            source={cssSource}
            note="Formula: (T400 − T200) ÷ 2 = pace per 100 m. The 200 m / 400 m method can slightly overestimate true critical swim speed."
          />
        </section>

        {/* 3. SWOLF */}
        <section className="tool-card" aria-labelledby="tool-swolf">
          <h2 id="tool-swolf">SWOLF efficiency</h2>
          <p className="muted tool-desc">Time plus strokes for one pool length. Lower is more efficient for the same pool and stroke.</p>
          <fieldset className="q">
            <legend>Pool length</legend>
            <div className="chips" role="radiogroup" aria-label="Pool length">
              {(['25m', '25yd', '50m'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={poolLen === p}
                  className="pill small"
                  onClick={() => setPoolLen(p)}
                >
                  {p === '25m' ? '25 m' : p === '25yd' ? '25 yd' : '50 m'}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="tool-row">
            <label className="field">
              <span>Time per length (sec)</span>
              <input
                type="number"
                className="text-input mono"
                min={5}
                max={300}
                step={0.5}
                value={lapSecStr}
                onChange={(e) => setLapSecStr(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Strokes per length</span>
              <input
                type="number"
                className="text-input mono"
                min={1}
                max={200}
                step={1}
                value={lapStrokesStr}
                onChange={(e) => setLapStrokesStr(e.target.value)}
              />
            </label>
          </div>

          <div className="tool-result tool-result-3">
            <div className="stat">
              <div className="stat-label">SWOLF</div>
              <div className="stat-value">{swolfRes ? swolfRes.swolf : '—'}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Stroke rate</div>
              <div className="stat-value">{swolfRes ? `${Math.round(swolfRes.spm)}` : '—'}</div>
              <div className="stat-label">strokes/min</div>
            </div>
            <div className="stat">
              <div className="stat-label">Distance / stroke</div>
              <div className="stat-value">{swolfRes ? swolfRes.dps.toFixed(2) : '—'}</div>
              <div className="stat-label">{poolUnit}/stroke</div>
            </div>
          </div>

          <ToolCaption note="Formula: SWOLF = lap time (s) + stroke count. Only compare scores in the same pool length and stroke." />
        </section>

        {/* 4. Pace converter */}
        <section className="tool-card" aria-labelledby="tool-pace">
          <h2 id="tool-pace">Pace converter (m ↔ yd)</h2>
          <p className="muted tool-desc">Convert between 100 m and 100 yd paces using the exact yard definition (1 yd = 0.9144 m).</p>
          <div className="tool-row">
            <label className="field">
              <span>Pace (m:ss)</span>
              <input
                type="text"
                className="text-input mono"
                inputMode="numeric"
                placeholder="1:50"
                value={paceStr}
                onChange={(e) => setPaceStr(e.target.value)}
                aria-invalid={!paceSec}
              />
            </label>
            <fieldset className="q">
              <legend>Unit</legend>
              <div className="chips" role="radiogroup" aria-label="Input pace unit">
                <button
                  type="button"
                  role="radio"
                  aria-checked={paceFrom === 'm'}
                  className="pill small"
                  onClick={() => setPaceFrom('m')}
                >
                  per 100 m
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={paceFrom === 'yd'}
                  className="pill small"
                  onClick={() => setPaceFrom('yd')}
                >
                  per 100 yd
                </button>
              </div>
            </fieldset>
          </div>

          {paceSec && convertedSec && pacePer100m && pacePer100yd ? (
            <>
              <div className="tool-result tool-result-2">
                <div className="stat">
                  <div className="stat-label">{paceFrom === 'm' ? 'Per 100 yd' : 'Per 100 m'}</div>
                  <div className="stat-value">{formatPace(convertedSec)}</div>
                </div>
                <div className="stat">
                  <div className="stat-label">Speed</div>
                  <div className="stat-value">{(100 / pacePer100m).toFixed(2)} m/s</div>
                </div>
              </div>
              <table className="lib tool-table">
                <thead>
                  <tr>
                    <th scope="col">Distance</th>
                    <th scope="col" style={{ textAlign: 'right' }}>Projected time</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ cursor: 'default' }}>
                    <td>400 m</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{formatDuration(pacePer100m * 4)}</td>
                  </tr>
                  <tr style={{ cursor: 'default' }}>
                    <td>1,000 m</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{formatDuration(pacePer100m * 10)}</td>
                  </tr>
                  <tr style={{ cursor: 'default' }}>
                    <td>1,500 m (Olympic mile)</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{formatDuration(pacePer100m * 15)}</td>
                  </tr>
                  <tr style={{ cursor: 'default' }}>
                    <td>1,650 yd (SCY mile)</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{formatDuration(pacePer100yd * 16.5)}</td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <p className="field-error" role="alert">Enter a pace as m:ss between 0:40 and 5:00 (e.g. 1:50).</p>
          )}

          <ToolCaption note="Pure distance conversion (× 0.9144). Extra turns in a 25 yd pool usually make real SCY times slightly faster." />
        </section>
      </div>
    </div>
  );
}
