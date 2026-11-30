import { useMemo, useState } from 'react';
import { BODY_AREA_LABEL, LEVEL_LABEL, MUSCLE_LABEL, effort, kcal } from '../lib/labels';
import { buildHash } from '../lib/route';
import { LEVELS, MUSCLES, type AppData, type Level, type Muscle, type Source, type Stroke } from '../types/swim';

type Open = (kind: 'stroke' | 'drill', slug: string) => void;

const LEVEL_RANK: Record<Level, number> = {
  first_swim: 1,
  beginner: 2,
  improving: 3,
  experienced: 4,
};

function findCompendiumSource(sources: Source[]): Source | undefined {
  return (
    sources.find((s) => s.id.toLowerCase().includes('compendium')) ??
    sources.find((s) => s.short.toLowerCase().includes('compendium')) ??
    sources.find((s) => s.title.toLowerCase().includes('compendium'))
  );
}

function collectSources(ids: Iterable<string>, byId: Map<string, Source>): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const s = byId.get(id);
    if (s) out.push(s);
  }
  return out;
}

function SourceCaption({ sources, note }: { sources: Source[]; note?: string }) {
  return (
    <p className="compare-caption">
      {sources.length > 0 && (
        <>
          Source{sources.length > 1 ? 's' : ''}:{' '}
          {sources.map((s, i) => (
            <span key={s.id}>
              {i > 0 && ' · '}
              <a href={s.url} target="_blank" rel="noreferrer">{s.short}</a>
            </span>
          ))}
          {note ? '. ' : ''}
        </>
      )}
      {note}
    </p>
  );
}

export function ComparePage({ data, onOpen }: { data: AppData; onOpen: Open }) {
  const [kgInput, setKgInput] = useState('70');
  const parsedKg = Number(kgInput);
  const kg = Number.isFinite(parsedKg) && parsedKg >= 20 && parsedKg <= 250 ? parsedKg : 70;
  const minutes = 30;

  const byId = useMemo(() => new Map(data.sources.map((s) => [s.id, s])), [data.sources]);
  const compendium = useMemo(() => findCompendiumSource(data.sources), [data.sources]);

  const strokes = data.strokes;
  const maxMet = useMemo(() => {
    const vals = strokes.flatMap((s) => [s.met.recreational ?? 0, s.met.vigorous ?? 0]);
    return Math.max(1, ...vals);
  }, [strokes]);

  const maxKcal = useMemo(() => {
    const vals = strokes.flatMap((s) => [
      s.met.recreational ? kcal(s.met.recreational, kg, minutes) : 0,
      s.met.vigorous ? kcal(s.met.vigorous, kg, minutes) : 0,
    ]);
    return Math.max(1, ...vals);
  }, [strokes, kg]);

  // Only show muscles referenced by at least one stroke, in canonical order.
  const activeMuscles = useMemo(() => {
    const used = new Set<Muscle>();
    for (const s of strokes) {
      for (const m of s.muscles.primary) used.add(m);
      for (const m of s.muscles.secondary) used.add(m);
    }
    return MUSCLES.filter((m) => used.has(m));
  }, [strokes]);

  const muscleSources = useMemo(
    () => collectSources(strokes.flatMap((s) => s.muscles.sources), byId),
    [strokes, byId],
  );

  const techniqueSources = useMemo(
    () => collectSources(strokes.flatMap((s) => s.steps.flatMap((c) => c.sources)), byId),
    [strokes, byId],
  );

  const openStroke = (e: React.MouseEvent, s: Stroke) => {
    e.preventDefault();
    onOpen('stroke', s.slug);
  };

  return (
    <div className="compare">
      <div className="page-head">
        <div>
          <h1>Compare strokes</h1>
          <p className="muted">Effort, estimated calories, muscles worked and difficulty across all {strokes.length} strokes.</p>
        </div>
      </div>

      {/* 1. Effort per stroke */}
      <section className="compare-section" aria-labelledby="cmp-effort">
        <div className="compare-head">
          <h2 id="cmp-effort">Effort (easy vs hard)</h2>
          <div className="compare-legend" aria-hidden="true">
            <span><i className="swatch-bar easy" /> Easy / recreational</span>
            <span><i className="swatch-bar hard" /> Hard / vigorous</span>
          </div>
        </div>

        <div className="bar-chart" role="list" aria-label="Effort comparison by stroke">
          {strokes.map((s) => {
            const easy = s.met.recreational;
            const hard = s.met.vigorous;
            const hasMet = easy !== undefined || hard !== undefined;
            const easyPct = easy ? (easy / maxMet) * 100 : 0;
            const hardPct = hard ? (hard / maxMet) * 100 : 0;
            return (
              <div key={s.slug} className="bar-group" role="listitem">
                <a className="bar-stroke" href={buildHash('/', { s: s.slug })} onClick={(e) => openStroke(e, s)}>
                  {s.name}
                </a>
                {!hasMet ? (
                  <div className="bar-unmeasured muted">
                    {effort(undefined).label} — no 2024 Compendium entry
                  </div>
                ) : (
                  <div className="bar-rows">
                    <div className="bar-row">
                      <span className="bar-kind">Easy</span>
                      <div className="bar-track" aria-hidden="true">
                        {easy ? <div className="bar-fill easy" style={{ width: `${easyPct}%` }} /> : <div className="bar-empty" />}
                      </div>
                      <span className="bar-val">
                        {easy ? (
                          <>
                            <span>{effort(easy).label}</span>{' '}
                            <span className="mono muted">{easy.toFixed(1)} MET</span>
                          </>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </span>
                    </div>
                    <div className="bar-row">
                      <span className="bar-kind">Hard</span>
                      <div className="bar-track" aria-hidden="true">
                        {hard ? <div className="bar-fill hard" style={{ width: `${hardPct}%` }} /> : <div className="bar-empty" />}
                      </div>
                      <span className="bar-val">
                        {hard ? (
                          <>
                            <span>{effort(hard).label}</span>{' '}
                            <span className="mono muted">{hard.toFixed(1)} MET</span>
                          </>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <SourceCaption
          sources={compendium ? [compendium] : []}
          note="Effort bands use standard ACSM thresholds (Light < 3, Moderate 3–5.9, Vigorous ≥ 6 METs). Dashes mean no separate value is published."
        />
      </section>

      {/* 2. Calories in 30 minutes */}
      <section className="compare-section" aria-labelledby="cmp-kcal">
        <div className="compare-head">
          <h2 id="cmp-kcal">Estimated calories in {minutes} minutes</h2>
          <div className="weight-control">
            <label htmlFor="compare-weight">Body weight (kg)</label>
            <input
              id="compare-weight"
              type="number"
              className="text-input weight-input mono"
              min={20}
              max={250}
              step={1}
              value={kgInput}
              onChange={(e) => setKgInput(e.target.value)}
            />
          </div>
        </div>

        <div className="bar-chart" role="list" aria-label={`Estimated calories burned in ${minutes} minutes for a ${kg} kg swimmer`}>
          {strokes.map((s) => {
            const easyKcal = s.met.recreational ? kcal(s.met.recreational, kg, minutes) : undefined;
            const hardKcal = s.met.vigorous ? kcal(s.met.vigorous, kg, minutes) : undefined;
            const hasKcal = easyKcal !== undefined || hardKcal !== undefined;
            return (
              <div key={s.slug} className="bar-group" role="listitem">
                <a className="bar-stroke" href={buildHash('/', { s: s.slug })} onClick={(e) => openStroke(e, s)}>
                  {s.name}
                </a>
                {!hasKcal ? (
                  <div className="bar-unmeasured muted">
                    {effort(undefined).label} — no 2024 Compendium entry
                  </div>
                ) : (
                  <div className="bar-rows">
                    <div className="bar-row">
                      <span className="bar-kind">Easy</span>
                      <div className="bar-track" aria-hidden="true">
                        {easyKcal ? <div className="bar-fill easy" style={{ width: `${(easyKcal / maxKcal) * 100}%` }} /> : <div className="bar-empty" />}
                      </div>
                      <span className="bar-val mono">
                        {easyKcal ? `${easyKcal} kcal` : <span className="muted">—</span>}
                      </span>
                    </div>
                    <div className="bar-row">
                      <span className="bar-kind">Hard</span>
                      <div className="bar-track" aria-hidden="true">
                        {hardKcal ? <div className="bar-fill hard" style={{ width: `${(hardKcal / maxKcal) * 100}%` }} /> : <div className="bar-empty" />}
                      </div>
                      <span className="bar-val mono">
                        {hardKcal ? `${hardKcal} kcal` : <span className="muted">—</span>}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <SourceCaption
          sources={compendium ? [compendium] : []}
          note={`Computed for ${kg} kg using MET × 3.5 × kg ÷ 200 × ${minutes} min. Rough estimate; real burn depends on technique and rest.`}
        />
      </section>

      {/* 3. Muscle coverage matrix */}
      <section className="compare-section" aria-labelledby="cmp-muscles">
        <div className="compare-head">
          <h2 id="cmp-muscles">Muscle coverage</h2>
          <div className="compare-legend">
            <span><span className="m-mark primary" aria-hidden="true">●</span> Primary</span>
            <span><span className="m-mark secondary" aria-hidden="true">○</span> Secondary</span>
            <span className="muted"><span className="m-mark none" aria-hidden="true">—</span> Not listed</span>
          </div>
        </div>

        <div className="table-wrap matrix-wrap">
          <table className="lib matrix">
            <thead>
              <tr>
                <th scope="col">Muscle</th>
                {strokes.map((s) => (
                  <th key={s.slug} scope="col" className="matrix-col">
                    <a href={buildHash('/', { s: s.slug })} onClick={(e) => openStroke(e, s)}>{s.name}</a>
                    {s.muscles.status === 'draft' && (
                      <span className="chip warn matrix-draft">not yet verified</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeMuscles.map((m) => (
                <tr key={m} style={{ cursor: 'default' }}>
                  <th scope="row" className="matrix-row-head">{MUSCLE_LABEL[m]}</th>
                  {strokes.map((s) => {
                    const isPrimary = s.muscles.primary.includes(m);
                    const isSecondary = !isPrimary && s.muscles.secondary.includes(m);
                    return (
                      <td key={s.slug} className="matrix-cell">
                        {isPrimary ? (
                          <span className="m-mark primary" title="Primary" aria-label="Primary">●</span>
                        ) : isSecondary ? (
                          <span className="m-mark secondary" title="Secondary" aria-label="Secondary">○</span>
                        ) : (
                          <span className="m-mark none" aria-label="Not listed">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <SourceCaption
          sources={muscleSources}
          note="Muscle activation varies between swimmers and speeds, so groups are listed as primary or secondary rather than percentages."
        />
      </section>

      {/* 4. Difficulty & body areas */}
      <section className="compare-section" aria-labelledby="cmp-diff">
        <div className="compare-head">
          <h2 id="cmp-diff">Difficulty and body areas</h2>
        </div>

        <div className="table-wrap">
          <table className="lib">
            <thead>
              <tr>
                <th scope="col">Stroke</th>
                <th scope="col">Difficulty</th>
                <th scope="col">Body areas</th>
                <th scope="col" className="hide-sm">Drills</th>
              </tr>
            </thead>
            <tbody>
              {strokes.map((s) => {
                const rank = LEVEL_RANK[s.level];
                return (
                  <tr key={s.slug} onClick={() => onOpen('stroke', s.slug)}>
                    <td>
                      <a className="row-name" href={buildHash('/', { s: s.slug })} onClick={(e) => openStroke(e, s)}>
                        {s.name}
                      </a>
                    </td>
                    <td>
                      <span className="level-meter">
                        <span className="level-steps" aria-hidden="true">
                          {LEVELS.map((lv, idx) => (
                            <i key={lv} className={idx < rank ? 'on' : ''} />
                          ))}
                        </span>
                        <span>{LEVEL_LABEL[s.level]}</span>
                      </span>
                    </td>
                    <td className="muted">
                      {s.bodyAreas.map((a) => BODY_AREA_LABEL[a]).join(', ')}
                    </td>
                    <td className="hide-sm mono muted">{s.drillSlugs.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <SourceCaption
          sources={techniqueSources}
          note="Difficulty reflects how hard each stroke is to coordinate and learn."
        />
      </section>
    </div>
  );
}
