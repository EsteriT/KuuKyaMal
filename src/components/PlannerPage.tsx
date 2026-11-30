import { useMemo, useState } from 'react';
import { Check, Link2, Printer, Repeat2, RotateCcw } from 'lucide-react';
import {
  DAYS, LEVEL_START, MINUTES, START_LEVEL, WEEK_OPTIONS, buildPlan, cssFromTrials, formatPace, inputFromParams, inputToParams,
  parsePace, swapOptions, type PlanInput, type PlanSession, type PlanStroke,
} from '../lib/planner';
import type { Route } from '../lib/route';
import type { AppData, Level, Source, StrokeKey } from '../types/swim';

type SetParams = (patch: Record<string, string | undefined>, opts?: { push?: boolean }) => void;
type Open = (kind: 'stroke' | 'drill', slug: string) => void;

/** Storage key excludes `swaps` so swapping a drill never clears ticks. */
function planProgressKey(input: PlanInput): string {
  return `swimcoach:plan-done:${input.start}|${input.goal}|${input.days}|${input.minutes}|${input.stroke}|${input.pool}|${input.weeks}|${input.repeat ? 1 : 0}|${input.css ?? ''}`;
}

function loadDone(key: string): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(raw) ? new Set(raw.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveDone(key: string, done: Set<string>) {
  try {
    if (done.size === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify([...done]));
  } catch {
    /* ignore storage quota / privacy mode errors */
  }
}

function Pills<T extends string | number>(props: {
  label: string; hint?: string; value: T; options: [T, string][]; onChange: (v: T) => void;
}) {
  const onKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (idx + (e.key === 'ArrowRight' ? 1 : -1) + props.options.length) % props.options.length;
    props.onChange(props.options[next][0]);
  };
  return (
    <fieldset className="q">
      <legend>{props.label}</legend>
      {props.hint && <p className="q-hint">{props.hint}</p>}
      <div className="chips" role="radiogroup" aria-label={props.label}>
        {props.options.map(([v, l], idx) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={props.value === v}
            className="pill"
            onClick={() => props.onChange(v)}
            onKeyDown={(e) => onKeyDown(e, idx)}
          >
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function CssInput({ input, update }: { input: PlanInput; update: (p: Partial<PlanInput>) => void }) {
  const [pace, setPace] = useState(input.css ? formatPace(input.css) : '');
  const [t400, setT400] = useState('');
  const [t200, setT200] = useState('');
  const [err, setErr] = useState('');
  const applyPace = (v: string) => {
    setPace(v);
    if (!v.trim()) { setErr(''); update({ css: undefined }); return; }
    const sec = parsePace(v);
    if (sec) { setErr(''); update({ css: sec }); } else setErr('Use minutes:seconds per 100, e.g. 1:45');
  };
  const applyTrials = () => {
    const a = toSec(t400);
    const b = toSec(t200);
    const css = a && b ? cssFromTrials(a, b) : undefined;
    if (!css) { setErr('Enter both times as m:ss, with the 400 slower than the 200.'); return; }
    setErr(''); setPace(formatPace(css)); update({ css });
  };
  return (
    <fieldset className="q">
      <legend>Your Critical Swim Speed (optional)</legend>
      <p className="q-hint">Adds target times to main sets. Enter your pace per 100, or work it out from a 400 and a 200 time trial.</p>
      <div className="css-row">
        <label className="field"><span>Pace per 100</span>
          <input
            className="text-input"
            inputMode="numeric"
            placeholder="1:45"
            value={pace}
            onChange={(e) => applyPace(e.target.value)}
            aria-invalid={!!err}
            aria-describedby={err ? 'css-err' : undefined}
          />
        </label>
        <span className="muted css-or">or</span>
        <label className="field"><span>400 time</span>
          <input className="text-input" placeholder="7:10" value={t400} onChange={(e) => setT400(e.target.value)} />
        </label>
        <label className="field"><span>200 time</span>
          <input className="text-input" placeholder="3:20" value={t200} onChange={(e) => setT200(e.target.value)} />
        </label>
        <button type="button" className="btn" onClick={applyTrials}>Work it out</button>
      </div>
      {err && <p id="css-err" className="field-error" role="alert">{err}</p>}
    </fieldset>
  );
}

/** "7:10" → 430 (any m:ss, not limited to pace range). */
function toSec(s: string): number | undefined {
  const m = s.trim().match(/^(\d{1,2}):([0-5]\d)$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined;
}

function SessionCard(props: {
  s: PlanSession;
  data: AppData;
  input: PlanInput;
  done: boolean;
  onToggleDone: (id: string) => void;
  onSwap: (id: string, slug: string) => void;
  onOpen: Open;
}) {
  const { s, data, input, done } = props;
  const [swapOpen, setSwapOpen] = useState(false);
  const skill = s.parts.find((p) => p.kind === 'skill');
  const strokeOfDrill = skill?.drill ? (data.drills.find((d) => d.slug === skill.drill!.slug)?.stroke ?? 'freestyle') : 'freestyle';
  const options = skill?.drill ? swapOptions(data, skill.drill.slug, strokeOfDrill as StrokeKey, START_LEVEL[input.start]) : [];
  return (
    <article className={`session${done ? ' is-done' : ''}`}>
      <header className="session-head">
        <div className="session-title-row">
          <h3>{s.title}</h3>
          <label className="session-done">
            <input
              type="checkbox"
              checked={done}
              onChange={() => props.onToggleDone(s.id)}
              aria-label={`Done: ${s.title}`}
            />
            <span>Done</span>
          </label>
        </div>
        <span className="muted">
          {s.lengths > 0 ? <>{s.lengths} lengths · {s.distance}</> : s.distance}
          {s.step && <> · step {s.step.n}{s.step.extrapolated && <span className="chip warn" title="Beyond Swim England's published sessions">estimated</span>}</>}
        </span>
      </header>
      <ol className="parts">
        {s.parts.map((p) => (
          <li key={p.kind} className={`part part-${p.kind}`}>
            <div className="part-top">
              <strong>{p.label}</strong>
              <span className="mono">{p.lengths > 0 ? `${p.lengths} ${p.lengths === 1 ? 'length' : 'lengths'} · ${p.distance}` : p.distance}</span>
            </div>
            <p>
              {p.drill ? (
                <>
                  <a href={`#/planner?d=${p.drill.slug}`} onClick={(e) => { e.preventDefault(); props.onOpen('drill', p.drill!.slug); }}>{p.drill.name}</a>
                  {p.detail.slice(p.drill.name.length)}
                </>
              ) : p.detail}
            </p>
            {p.swapKey && options.length > 0 && (
              <div className="swap no-print">
                <button type="button" className="btn ghost small" aria-expanded={swapOpen} onClick={() => setSwapOpen((o) => !o)}>
                  <Repeat2 size={14} /> Swap drill
                </button>
                {swapOpen && (
                  <div className="swap-list" role="menu" onKeyDown={(e) => e.key === 'Escape' && setSwapOpen(false)}>
                    {options.map((o) => (
                      <button key={o.slug} type="button" role="menuitem" className="btn ghost small" onClick={() => { props.onSwap(s.id, o.slug); setSwapOpen(false); }}>
                        {o.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </article>
  );
}

export function PlannerPage(props: { data: AppData; route: Route; setParams: SetParams; onOpen: Open; level: Level }) {
  const { data, route, setParams } = props;
  const input = useMemo(() => inputFromParams(route.params, LEVEL_START[props.level]), [route.params, props.level]);
  const plan = useMemo(() => buildPlan(data, input), [data, input]);
  const [copied, setCopied] = useState(false);
  const progressKey = planProgressKey(input);
  const [progress, setProgress] = useState<{ key: string; ids: Set<string> }>(() => ({
    key: progressKey,
    ids: loadDone(progressKey),
  }));
  const [confirmResetKey, setConfirmResetKey] = useState<string | null>(null);
  const sources = new Map<string, Source>(data.sources.map((s) => [s.id, s]));

  // Derive ticks for the active plan settings without calling setState in an effect.
  const doneIds = useMemo(
    () => (progress.key === progressKey ? progress.ids : loadDone(progressKey)),
    [progress, progressKey],
  );
  const confirmReset = confirmResetKey === progressKey;
  const setConfirmReset = (on: boolean) => setConfirmResetKey(on ? progressKey : null);

  const toggleDone = (id: string) => {
    const next = new Set(doneIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    saveDone(progressKey, next);
    setProgress({ key: progressKey, ids: next });
    setConfirmResetKey(null);
  };

  const resetProgress = () => {
    const empty = new Set<string>();
    saveDone(progressKey, empty);
    setProgress({ key: progressKey, ids: empty });
    setConfirmResetKey(null);
  };

  const validSessionIds = new Set(plan.sessions.map((s) => s.id));
  const doneCount = [...doneIds].filter((id) => validSessionIds.has(id)).length;
  const totalSessions = plan.sessions.length;
  const donePct = totalSessions > 0 ? Math.round((doneCount / totalSessions) * 100) : 0;

  const update = (patch: Partial<PlanInput>) => {
    const next = { ...input, ...patch };
    // Changing the shape of the plan resets swaps, since session ids would shift meaning.
    if (Object.keys(patch).some((k) => k !== 'swaps' && k !== 'css')) next.swaps = {};
    if (next.stroke === 'butterfly' && next.start !== 'train') next.stroke = 'freestyle';
    if (next.start !== 'train') next.css = undefined;
    setParams(inputToParams(next));
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', window.location.href);
    }
  };

  const strokes: [PlanStroke, string][] = [
    ['freestyle', 'Freestyle'],
    ['breaststroke', 'Breaststroke'],
    ['backstroke', 'Backstroke'],
    ['sidestroke', 'Sidestroke'],
    ['elementary_backstroke', 'Elementary backstroke'],
    ...(input.start === 'train' ? [['butterfly', 'Butterfly'] as [PlanStroke, string]] : []),
    ['mixed', 'Mix it up'],
  ];
  const whoPct = Math.min(100, Math.round((plan.weeklyMinutes / 150) * 100));
  const weeks = [...new Set(plan.sessions.map((s) => s.week))];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Plan builder</h1>
          <p className="muted">Answer a few questions to get a {input.weeks}-week plan. It updates as you go.</p>
        </div>
        <div className="actions no-print">
          <button type="button" className="btn" onClick={copyLink}>{copied ? <><Check size={15} /> Copied</> : <><Link2 size={15} /> Copy link</>}</button>
          <button type="button" className="btn" onClick={() => window.print()}><Printer size={15} /> Print</button>
        </div>
      </div>

      <div className="planner">
        <form className="planner-form no-print" onSubmit={(e) => e.preventDefault()} aria-label="Plan settings">
          <Pills label="Can you swim one length (25 m) yet?" value={input.start}
            options={[['cant', 'Not yet'], ['barely', 'Just about'], ['yes', 'Yes, easily'], ['train', 'I train regularly']]}
            onChange={(start) => update({ start })} />
          {input.start !== 'cant' && (
            <>
              <Pills label="What's your goal?" value={input.goal}
                options={[['fitness', 'Get fitter'], ['technique', 'Better technique'], ['endurance', 'Swim further']]}
                onChange={(goal) => update({ goal })} />
              <Pills label="Main stroke" value={input.stroke} options={strokes} onChange={(stroke) => update({ stroke })} />
              <Pills label="Pool" value={input.pool} options={[['25m', '25 m'], ['25yd', '25 yd'], ['50m', '50 m']]} onChange={(pool) => update({ pool })} />
            </>
          )}
          <Pills label="Days per week" value={input.days} options={DAYS.map((d) => [d, String(d)])} onChange={(days) => update({ days })} />
          <Pills label="Minutes per session" value={input.minutes} options={MINUTES.map((m) => [m, `${m}`])} onChange={(minutes) => update({ minutes })} />
          <Pills label="Plan length" value={input.weeks} options={WEEK_OPTIONS.map((w) => [w, `${w} weeks`])} onChange={(weeks) => update({ weeks })} />
          {input.start !== 'cant' && (
            <fieldset className="q">
              <legend>Progression pace</legend>
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={input.repeat}
                  onChange={(e) => update({ repeat: e.target.checked })}
                />
                <span>Repeat each week once before moving on</span>
              </label>
            </fieldset>
          )}
          {input.start === 'train' && <CssInput key={input.css ?? 'none'} input={input} update={update} />}
        </form>

        <section className="plan" aria-label="Your plan">
          <div className="plan-summary">
            <div className="stat">
              <div className="stat-label">Progress</div>
              <div className="stat-value">{doneCount} / {totalSessions}</div>
              <div
                className="who-bar"
                role="progressbar"
                aria-valuenow={doneCount}
                aria-valuemin={0}
                aria-valuemax={totalSessions}
                aria-label={`${doneCount} of ${totalSessions} sessions done`}
              >
                <i style={{ width: `${donePct}%` }} />
              </div>
              <div className="stat-label">{doneCount} of {totalSessions} sessions done</div>
              {doneCount > 0 && (
                <div className="reset-wrap no-print">
                  {!confirmReset ? (
                    <button type="button" className="btn ghost small" onClick={() => setConfirmReset(true)}>
                      <RotateCcw size={12} /> Reset progress
                    </button>
                  ) : (
                    <div className="reset-confirm" role="group" aria-label="Confirm reset progress">
                      <button type="button" className="btn small" onClick={resetProgress}>Confirm reset</button>
                      <button type="button" className="btn ghost small" onClick={() => setConfirmReset(false)}>Cancel</button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="stat">
              <div className="stat-label">Minutes a week</div>
              <div className="stat-value">{plan.weeklyMinutes}</div>
              <div
                className="who-bar"
                role="progressbar"
                aria-valuenow={plan.weeklyMinutes}
                aria-valuemin={0}
                aria-valuemax={150}
                aria-label={`${whoPct}% of the WHO minimum of 150 minutes`}
              >
                <i style={{ width: `${whoPct}%` }} />
              </div>
              <div className="stat-label">WHO minimum: 150</div>
            </div>
            <div className="stat"><div className="stat-label">Calories / session</div><div className="stat-value">{plan.kcalPerSession ? `≈ ${plan.kcalPerSession}` : '—'}</div><div className="stat-label">{plan.kcalPerSession ? '70 kg estimate' : 'not estimated'}</div></div>
          </div>

          {weeks.map((w) => (
            <section key={w} className="week">
              <h2>Week {w}</h2>
              <div className="sessions">
                {plan.sessions.filter((s) => s.week === w).map((s) => (
                  <SessionCard
                    key={s.id}
                    s={s}
                    data={data}
                    input={input}
                    done={doneIds.has(s.id)}
                    onToggleDone={toggleDone}
                    onOpen={props.onOpen}
                    onSwap={(id, slug) => update({ swaps: { ...input.swaps, [id]: slug } })}
                  />
                ))}
              </div>
            </section>
          ))}

          <section className="plan-notes">
            <h2>How this plan was made</h2>
            <ul className="plain">
              {plan.notes.map((n, i) => (
                <li key={i}>
                  {n.text}
                  {n.sources.length > 0 ? (
                    <span className="claim-src">
                      {[...new Set(n.sources.map((id) => sources.get(id)).filter((s): s is Source => !!s))].map((s) => (
                        <a key={s.id} href={s.url} target="_blank" rel="noreferrer" title={s.title}>{s.short}</a>
                      ))}
                    </span>
                  ) : <span className="chip">our suggestion</span>}
                </li>
              ))}
            </ul>
            <p className="note">This is general guidance, not medical advice. If you have a health condition, check with a doctor before starting.</p>
          </section>
        </section>
      </div>
    </>
  );
}
