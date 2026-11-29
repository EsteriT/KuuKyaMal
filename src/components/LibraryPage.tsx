import { useState } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { BODY_AREA_LABEL, GEAR_LABEL, GOAL_LABEL, LEVEL_LABEL, ME_LABEL, STROKE_LABEL, effort } from '../lib/labels';
import {
  FILTER_KEYS, filterItems, filtersFromParams, groupByStroke, sortItems,
  type LibraryItem, type SortKey,
} from '../lib/library';
import type { Route } from '../lib/route';
import type { Settings } from '../lib/settings';
import { BODY_AREAS, GEAR, GOALS, LEVELS, type Level } from '../types/swim';

type SetParams = (patch: Record<string, string | undefined>, opts?: { push?: boolean }) => void;
type Open = (kind: 'stroke' | 'drill', slug: string) => void;

const MORE_KEYS = ['kind', 'level', 'area', 'goal', 'gear'] as const;
const INTRO: { level: Level; label: string; hint: string }[] = [
  { level: 'first_swim', label: "I can't swim yet", hint: 'Get comfortable in the water first' },
  { level: 'beginner', label: 'I can swim a bit', hint: 'Learn the main strokes properly' },
  { level: 'improving', label: 'I swim regularly', hint: 'Refine technique and fitness' },
  { level: 'experienced', label: 'I train or compete', hint: 'Advanced strokes and detail' },
];

function Select(props: { label: string; value?: string; options: [string, string][]; onChange: (v?: string) => void }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <select className="select" value={props.value ?? ''} onChange={(e) => props.onChange(e.target.value || undefined)}>
        <option value="">Any</option>
        {props.options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

function EffortMeter({ met }: { met?: number }) {
  if (!met) return <span className="muted">—</span>;
  const e = effort(met);
  return (
    <span className="effort" title={`${met} METs (2024 Compendium)`}>
      <span className="effort-bar" aria-hidden="true">
        {[1, 2, 3].map((n) => <i key={n} className={n <= e.level ? 'on' : ''} />)}
      </span>
      {e.label}
    </span>
  );
}

function StartHere(props: { items: LibraryItem[]; level: Level; onLevel: (l: Level) => void; onHide: () => void; onOpen: Open }) {
  const picks = sortItems(props.items.filter((i) => i.level === props.level), undefined).slice(0, 3);
  return (
    <section className="start" aria-labelledby="start-title">
      <div className="start-head">
        <h2 id="start-title">Where are you starting from?</h2>
        <button className="btn ghost icon-btn" onClick={props.onHide} aria-label="Hide this introduction"><X size={16} /></button>
      </div>
      <div className="start-choices" role="radiogroup" aria-label="Your swimming level">
        {INTRO.map((c) => (
          <button key={c.level} role="radio" aria-checked={props.level === c.level} className="start-choice" onClick={() => props.onLevel(c.level)}>
            <strong>{c.label}</strong>
            <span>{c.hint}</span>
          </button>
        ))}
      </div>
      {picks.length > 0 && (
        <p className="start-picks">
          Good places to start:{' '}
          {picks.map((p, n) => (
            <span key={p.slug}>
              {n > 0 && ' · '}
              <a href={`#/?${p.kind === 'stroke' ? 's' : 'd'}=${p.slug}`} onClick={(e) => { e.preventDefault(); props.onOpen(p.kind, p.slug); }}>{p.name}</a>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}

export function LibraryPage(props: {
  items: LibraryItem[];
  route: Route;
  setParams: SetParams;
  settings: Settings;
  onSettings: (p: Partial<Settings>) => void;
  activeSlug: string | null;
  onOpen: Open;
}) {
  const { items, route, setParams, settings } = props;
  const f = filtersFromParams(route.params);
  const view = route.params.get('view') === 'cards' ? 'cards' : 'table';
  const sort = (route.params.get('sort') as SortKey | null) ?? undefined;
  const dir = route.params.get('dir') === 'desc' ? -1 : 1;
  const moreActive = MORE_KEYS.filter((k) => route.params.get(k)).length;
  const [moreOpen, setMoreOpen] = useState(moreActive > 0);

  const strokeChips = [...new Set(items.map((i) => i.stroke))];
  const shown = sortItems(filterItems(items, f), sort, dir, settings.level);
  const groups = groupByStroke(shown);
  const anyFilter = FILTER_KEYS.some((k) => route.params.get(k));
  const clearAll = () => setParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])));

  const sortBy = (k: SortKey) => setParams({ sort: k, dir: sort === k && dir === 1 ? 'desc' : undefined });
  const arrow = (k: SortKey) => (sort === k ? (dir === 1 ? ' ↑' : ' ↓') : '');
  const href = (i: LibraryItem) => `#/?${i.kind === 'stroke' ? 's' : 'd'}=${i.slug}`;
  const open = (e: React.MouseEvent, i: LibraryItem) => { e.preventDefault(); e.stopPropagation(); props.onOpen(i.kind, i.slug); };

  const row = (i: LibraryItem, child = false) => (
    <tr
      key={i.kind + i.slug}
      className={`${child ? 'child' : 'parent'}${props.activeSlug === i.slug ? ' active' : ''}`}
      onClick={() => props.onOpen(i.kind, i.slug)}
    >
      <td>
        <a className="row-name" href={href(i)} onClick={(e) => open(e, i)}>{i.name}</a>
        {!i.verified && <span className="chip warn" title="Some details not yet checked against a source">draft</span>}
        {child ? <div className="row-sub">Drill · {i.focus}</div> : <div className="row-sub">{i.summary}</div>}
      </td>
      <td>{LEVEL_LABEL[i.level]}</td>
      <td className="hide-sm"><EffortMeter met={i.met} /></td>
      <td className="hide-sm muted">{child ? i.gear.map((g) => GEAR_LABEL[g]).join(', ') : i.bodyAreas.map((a) => BODY_AREA_LABEL[a]).join(', ')}</td>
    </tr>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Learn to swim every stroke</h1>
          <p className="muted">Step-by-step technique, the muscles each stroke works, and drills to practise. Every claim cites its source.</p>
        </div>
      </div>

      {!settings.introDismissed && (
        <StartHere
          items={items}
          level={settings.level}
          onLevel={(level) => props.onSettings({ level })}
          onHide={() => props.onSettings({ introDismissed: true })}
          onOpen={props.onOpen}
        />
      )}

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filter by stroke">
          <button className="pill" aria-pressed={!f.stroke} onClick={() => setParams({ stroke: undefined })}>All</button>
          {strokeChips.map((s) => (
            <button key={s} className="pill" aria-pressed={f.stroke === s} onClick={() => setParams({ stroke: f.stroke === s ? undefined : s })}>
              {STROKE_LABEL[s]}
            </button>
          ))}
        </div>
        <div className="toolbar-row">
          <input
            type="search"
            className="text-input grow"
            placeholder="Search technique, e.g. breathing"
            aria-label="Search the library"
            value={f.q ?? ''}
            onChange={(e) => setParams({ q: e.target.value || undefined })}
          />
          <button className="btn" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>
            <SlidersHorizontal size={15} /> More filters{moreActive > 0 && <span className="count">{moreActive}</span>}
            <ChevronDown size={15} className={moreOpen ? 'flip' : ''} />
          </button>
          <div role="group" aria-label="View" className="seg-inline">
            <button className="btn" aria-pressed={view === 'table'} onClick={() => setParams({ view: undefined })}>Table</button>
            <button className="btn" aria-pressed={view === 'cards'} onClick={() => setParams({ view: 'cards' })}>Cards</button>
          </div>
        </div>
        {moreOpen && (
          <div className="more-filters">
            <Select label="Type" value={f.kind} options={[['stroke', 'Strokes'], ['drill', 'Drills']]} onChange={(v) => setParams({ kind: v })} />
            <Select label="Difficulty" value={f.level} options={LEVELS.map((l) => [l, LEVEL_LABEL[l]])} onChange={(v) => setParams({ level: v })} />
            <Select label="Body area" value={f.area} options={BODY_AREAS.map((a) => [a, BODY_AREA_LABEL[a]])} onChange={(v) => setParams({ area: v })} />
            <Select label="Goal" value={f.goal} options={GOALS.map((g) => [g, GOAL_LABEL[g]])} onChange={(v) => setParams({ goal: v })} />
            <Select label="Gear" value={f.gear} options={GEAR.map((g) => [g, GEAR_LABEL[g]])} onChange={(v) => setParams({ gear: v })} />
          </div>
        )}
      </div>

      <div className="results-meta">
        <span>
          {shown.length} of {items.length}
          {!sort && <> · nearest to <strong>{ME_LABEL[settings.level].toLowerCase()}</strong> first</>}
        </span>
        {anyFilter && <button className="btn ghost" onClick={clearAll}>Clear filters</button>}
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <p>Nothing matches {f.q ? <>“{f.q}”</> : 'those filters'}.</p>
          <div className="empty-actions">
            <button className="btn" onClick={clearAll}>Clear search and filters</button>
            {['breathing', 'kick', 'glide'].map((w) => (
              <button key={w} className="btn ghost" onClick={() => setParams({ ...Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])), q: w })}>
                Try “{w}”
              </button>
            ))}
          </div>
        </div>
      ) : view === 'table' ? (
        <div className="table-wrap">
          <table className="lib">
            <thead>
              <tr>
                <th><button onClick={() => sortBy('name')}>Name{arrow('name')}</button></th>
                <th><button onClick={() => sortBy('level')}>Difficulty{arrow('level')}</button></th>
                <th className="hide-sm"><button onClick={() => sortBy('met')}>Effort{arrow('met')}</button></th>
                <th className="hide-sm">Works / gear</th>
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.stroke} className="group">
                {g.head ? row(g.head) : (
                  <tr className="group-label"><td colSpan={4}>{STROKE_LABEL[g.stroke]}</td></tr>
                )}
                {g.drills.map((d) => row(d, true))}
              </tbody>
            ))}
          </table>
        </div>
      ) : (
        <div className="cards">
          {groups.map((g) => (
            <article key={g.stroke} className="card">
              {g.head ? (
                <>
                  {g.head.thumb && (
                    <a className="card-thumb" href={href(g.head)} onClick={(e) => open(e, g.head!)} tabIndex={-1} aria-hidden="true">
                      <img src={import.meta.env.BASE_URL + g.head.thumb.src} alt="" loading="lazy" decoding="async" />
                    </a>
                  )}
                  <div className="card-top">
                    <a className="card-title" href={href(g.head)} onClick={(e) => open(e, g.head!)}>{g.head.name}</a>
                    {!g.head.verified && <span className="chip warn">draft</span>}
                  </div>
                  <p>{g.head.summary}</p>
                  <div className="card-meta">
                    <span className="chip accent">{LEVEL_LABEL[g.head.level]}</span>
                    <EffortMeter met={g.head.met} />
                  </div>
                </>
              ) : (
                <div className="card-top"><span className="card-title plain">{STROKE_LABEL[g.stroke]}</span></div>
              )}
              {g.drills.length > 0 && (
                <div className="card-drills">
                  <span className="muted">Drills</span>
                  {g.drills.map((d) => (
                    <a key={d.slug} className="drill-link" href={href(d)} onClick={(e) => open(e, d)}>
                      {d.name}
                      {!d.verified && <span className="dot-warn" title="draft" />}
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
