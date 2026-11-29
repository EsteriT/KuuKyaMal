import { useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';
import { GEAR_LABEL, LEVEL_LABEL, MUSCLE_LABEL, STROKE_LABEL, effort, kcal } from '../lib/labels';
import type { AppData, Claim, Drill, Level, Source, Stroke } from '../types/swim';
import { MuscleMap } from './MuscleMap';
import { StrokeMedia } from './StrokeMedia';

type Open = (kind: 'stroke' | 'drill', slug: string) => void;

function Cite({ ids, sources }: { ids: string[]; sources: Map<string, Source> }) {
  // One link per distinct short label (several Swim England pages read as one).
  const seen = new Set<string>();
  const list = ids.map((id) => sources.get(id)).filter((s): s is Source => !!s && !seen.has(s.short) && !!seen.add(s.short));
  return (
    <span className="claim-src">
      {list.map((s) => (
        <a key={s.id} href={s.url} target="_blank" rel="noreferrer" title={`${s.title}. ${s.publisher}, ${s.year}`}>
          {s.short}
        </a>
      ))}
    </span>
  );
}

function Draft({ status }: { status: 'draft' | 'verified' }) {
  return status === 'draft' ? <span className="chip warn" title="Not yet checked against its source" style={{ marginLeft: 6 }}>not yet verified</span> : null;
}

function ClaimList({ claims, sources, ordered }: { claims: Claim[]; sources: Map<string, Source>; ordered?: boolean }) {
  const Tag = ordered ? 'ol' : 'ul';
  const key = (c?: Claim) => (c ? c.sources.map((id) => sources.get(id)?.short).join('|') : '');
  return (
    <Tag className={ordered ? 'steps' : 'plain'}>
      {claims.map((c, i) => (
        <li key={i}>
          {c.text}
          {/* Cite at the end of each run of claims that share the same sources. */}
          {key(c) !== key(claims[i + 1]) && <Cite ids={c.sources} sources={sources} />}
          <Draft status={c.status} />
        </li>
      ))}
    </Tag>
  );
}

function usedSources(ids: string[], sources: Map<string, Source>) {
  return [...new Set(ids)].map((id) => sources.get(id)).filter((s): s is Source => !!s);
}

function StrokeDetail({ s, data, sources, level, onOpen }: { s: Stroke; data: AppData; sources: Map<string, Source>; level: Level; onOpen: Open }) {
  const basic = (cs: Claim[]) => cs.filter((c) => c.depth === 'basic');
  const deep = [...s.steps, ...s.benefits, ...s.safety].filter((c) => c.depth === 'deep');
  const openDeeper = level === 'improving' || level === 'experienced';
  const drills = s.drillSlugs.map((d) => data.drills.find((x) => x.slug === d)).filter((d): d is Drill => !!d);
  const allIds = [
    ...s.steps, ...s.benefits, ...s.safety, ...s.mistakes,
  ].flatMap((c) => c.sources).concat(s.muscles.sources);
  const metForKcal = s.met.recreational ?? s.met.vigorous;

  return (
    <>
      <section>
        <p style={{ marginTop: 0 }}>{s.summary}</p>
        {s.media?.length > 0 && <StrokeMedia media={s.media} name={s.name} />}
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Difficulty</div>
            <div className="stat-text">{LEVEL_LABEL[s.level]}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Effort</div>
            <div className="stat-text">
              {s.met.recreational && s.met.vigorous
                ? `${effort(s.met.recreational).label} to ${effort(s.met.vigorous).label.toLowerCase()}`
                : effort((s.met.recreational ?? s.met.vigorous)!).label}
            </div>
            <div className="stat-label">{s.met.recreational && s.met.vigorous ? 'easy pace → fast' : s.met.recreational ? 'easy pace' : 'any pace'}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Calories, 30 min</div>
            <div className="stat-value">≈ {metForKcal ? kcal(metForKcal) : '—'}</div>
            <div className="stat-label">{s.met.recreational ? 'easy pace' : 'hard pace'}, 70 kg</div>
          </div>
        </div>
        <p className="note">
          From the 2024 Compendium of Physical Activities:{' '}
          {s.met.recreational && <>{s.met.recreational} METs easy</>}
          {s.met.recreational && s.met.vigorous && ', '}
          {s.met.vigorous && <>{s.met.vigorous} METs {s.met.recreational ? 'fast' : 'general'}</>}.
          A MET is how hard an activity is compared with sitting still. Calories are an estimate.
        </p>
      </section>

      <section>
        <h3>How to do it</h3>
        <ClaimList claims={basic(s.steps)} sources={sources} ordered />
      </section>

      <section>
        <h3>Muscles it works <Draft status={s.muscles.status} /></h3>
        <div className="muscle-wrap">
          <MuscleMap primary={s.muscles.primary} secondary={s.muscles.secondary} />
          <div style={{ fontSize: 14 }}>
            <strong>Main</strong>
            <ul className="plain">{s.muscles.primary.map((m) => <li key={m}>{MUSCLE_LABEL[m]}</li>)}</ul>
            <strong style={{ display: 'block', marginTop: 8 }}>Also used</strong>
            <ul className="plain">{s.muscles.secondary.map((m) => <li key={m}>{MUSCLE_LABEL[m]}</li>)}</ul>
          </div>
        </div>
        <p className="note">{s.muscles.note} <Cite ids={s.muscles.sources} sources={sources} /></p>
      </section>

      <section>
        <h3>What it does for you</h3>
        <ClaimList claims={basic(s.benefits)} sources={sources} />
      </section>

      <section>
        <h3>Common mistakes</h3>
        {s.mistakes.map((m, i) => (
          <div className="mistake" key={i}>
            <span className="m-fault"><X size={15} className="ic bad" aria-label="Mistake" />{m.fault}</span>
            <span className="m-fix">
              <Check size={15} className="ic good" aria-label="Fix" />
              <span>
                {m.fix}
                {m.drillSlug && (
                  <> <a href={`#/?d=${m.drillSlug}`} onClick={(e) => { e.preventDefault(); onOpen('drill', m.drillSlug!); }}>Try the drill</a></>
                )}
                <Cite ids={m.sources} sources={sources} />
                <Draft status={m.status} />
              </span>
            </span>
          </div>
        ))}
      </section>

      <section>
        <h3>Your first session</h3>
        <p style={{ margin: 0 }}>{s.firstSession}</p>
        <p className="note">A suggested starting point, not taken from a source. Go at your own pace.</p>
      </section>

      <section>
        <h3>Safety</h3>
        <ClaimList claims={basic(s.safety)} sources={sources} />
      </section>

      {drills.length > 0 && (
        <section>
          <h3>Drills for this stroke</h3>
          <ul className="plain">
            {drills.map((d) => (
              <li key={d.slug}>
                <a href={`#/?d=${d.slug}`} onClick={(e) => { e.preventDefault(); onOpen('drill', d.slug); }}>{d.name}</a>
                <span className="muted"> · {LEVEL_LABEL[d.level]} · {d.focus}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {deep.length > 0 && (
        <details className="deeper" open={openDeeper}>
          <summary>Go deeper ({deep.length})</summary>
          <div><ClaimList claims={deep} sources={sources} /></div>
        </details>
      )}

      <section>
        <h3>Sources for this page</h3>
        <ol className="source-list">
          {usedSources(allIds, sources).map((src) => (
            <li key={src.id}>
              <a href={src.url} target="_blank" rel="noreferrer">{src.title}</a>
              <span className="muted"> · {src.publisher}, {src.year}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function DrillDetail({ d, data, sources, onOpen }: { d: Drill; data: AppData; sources: Map<string, Source>; onOpen: Open }) {
  const stroke = data.strokes.find((s) => s.key === d.stroke);
  const similar = d.similarSlugs.map((x) => data.drills.find((y) => y.slug === x)).filter((x): x is Drill => !!x);
  const progOf = d.relations.progressionOf.map((x) => data.drills.find((y) => y.slug === x)).filter((x): x is Drill => !!x);
  const link = (x: Drill) => (
    <a href={`#/?d=${x.slug}`} onClick={(e) => { e.preventDefault(); onOpen('drill', x.slug); }}>{x.name}</a>
  );
  return (
    <>
      <section>
        <p style={{ marginTop: 0 }}>{d.summary}</p>
        <div className="card-tags">
          <span className="chip accent">{LEVEL_LABEL[d.level]}</span>
          <span className="chip">{d.focus}</span>
          {d.gear.map((g) => <span key={g} className="chip">{GEAR_LABEL[g]}</span>)}
          <Draft status={d.status} />
        </div>
        {stroke && (
          <p className="note">
            Part of{' '}
            <a href={`#/?s=${stroke.slug}`} onClick={(e) => { e.preventDefault(); onOpen('stroke', stroke.slug); }}>{stroke.name}</a>
            {progOf.length > 0 && <> · Next step after {progOf.map((p, i) => <span key={p.slug}>{i > 0 && ', '}{link(p)}</span>)}</>}
          </p>
        )}
      </section>
      <section>
        <h3>How to do it</h3>
        <ol className="steps">{d.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      </section>
      <section>
        <h3>Cues</h3>
        <ul className="plain">{d.cues.map((c, i) => <li key={i}>{c}</li>)}</ul>
      </section>
      {similar.length > 0 && (
        <section>
          <h3>Similar drills</h3>
          <ul className="plain">{similar.map((x) => <li key={x.slug}>{link(x)} <span className="muted">· {STROKE_LABEL[x.stroke]}</span></li>)}</ul>
        </section>
      )}
      <section>
        <h3>Source</h3>
        {d.note && <p className="note" style={{ marginTop: 0 }}>{d.note}</p>}
        <ol className="source-list">
          {usedSources(d.sources, sources).map((src) => (
            <li key={src.id}><a href={src.url} target="_blank" rel="noreferrer">{src.title}</a><span className="muted"> · {src.publisher}, {src.year}</span></li>
          ))}
        </ol>
      </section>
    </>
  );
}

export function Drawer(props: {
  data: AppData;
  strokeSlug: string | null;
  drillSlug: string | null;
  level: Level;
  onClose: () => void;
  onOpen: Open;
}) {
  const { data } = props;
  const panelRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const stroke = props.strokeSlug ? data.strokes.find((s) => s.slug === props.strokeSlug) : undefined;
  const drill = !stroke && props.drillSlug ? data.drills.find((d) => d.slug === props.drillSlug) : undefined;
  const title = stroke?.name ?? drill?.name ?? 'Not found';
  const sub = stroke ? (stroke.aka.length ? `Also called ${stroke.aka.join(', ').toLowerCase()}` : '') : drill ? `${STROKE_LABEL[drill.stroke]} drill` : '';

  useEffect(() => {
    // Focus the panel itself (not the close button) so no focus ring flashes on open.
    panelRef.current?.focus({ preventScroll: true });
    bodyRef.current?.scrollTo(0, 0);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.strokeSlug, props.drillSlug]);

  return (
    <>
      <div className="scrim" onClick={props.onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" ref={panelRef} tabIndex={-1}>
        <div className="drawer-head">
          <div>
            <h2 id="drawer-title">{title}</h2>
            {sub && <div className="muted" style={{ fontSize: 13 }}>{sub}</div>}
          </div>
          <button className="btn icon-btn" onClick={props.onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="drawer-body" ref={bodyRef}>
          {stroke ? (
            <StrokeDetail s={stroke} data={data} sources={sources} level={props.level} onOpen={props.onOpen} />
          ) : drill ? (
            <DrillDetail d={drill} data={data} sources={sources} onOpen={props.onOpen} />
          ) : (
            <p className="muted">That stroke or drill doesn't exist (yet).</p>
          )}
        </div>
      </aside>
    </>
  );
}
