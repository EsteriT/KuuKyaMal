import { useState } from 'react';
import { ChevronDown, LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';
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

const MORE_KEYS = ['level', 'area', 'goal', 'gear'] as const;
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
  const viewParam = route.params.get('view');
  const view = viewParam === 'table' ? 'table' : viewParam === 'cards' ? 'cards' : settings.compact ? 'cards' : 'table';
  const sort = (route.params.get('sort') as SortKey | null) ?? undefined;
  const dir = route.params.get('dir') === 'desc' ? -1 : 1;
  const moreActive = MORE_KEYS.filter((k) => route.params.get(k)).length;
  const [moreOpen, setMoreOpen] = useState(moreActive > 0);

  const strokeCount = items.filter((i) => i.kind === 'stroke').length;
  const drillCount = items.filter((i) => i.kind === 'drill').length;
  const drillCountByStroke = new Map<string, number>();
  for (const item of items) {
    if (item.kind === 'drill') drillCountByStroke.set(item.stroke, (drillCountByStroke.get(item.stroke) ?? 0) + 1);
  }

  // In "Strokes first" mode, default to showing only strokes unless user picked Drills/All or typed a query/filter.
  const anyNonKindFilter = Boolean(f.q || f.stroke || f.level || f.area || f.goal || f.gear);
  const tab: 'stroke' | 'drill' | 'all' =
    f.kind === 'stroke' ? 'stroke'
      : f.kind === 'drill' ? 'drill'
      : route.params.get('tab') === 'all' || anyNonKindFilter || !settings.strokesFirst ? 'all'
      : 'stroke';

  const effectiveFilters = tab === 'all' ? f : { ...f, kind: tab };
  const strokeChips = [...new Set(items.map((i) => i.stroke))];
  const shown = sortItems(filterItems(items, effectiveFilters), sort, dir, settings.level);
  const groups = groupByStroke(shown);
  const anyFilter = FILTER_KEYS.some((k) => route.params.get(k));
  const clearAll = () => setParams({ ...Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])), tab: undefined });

  const sortBy = (k: SortKey) => setParams({ sort: k, dir: sort === k && dir === 1 ? 'desc' : undefined });
  const arrow = (k: SortKey) => (sort === k ? (dir === 1 ? ' ↑' : ' ↓') : '');
  const href = (i: LibraryItem) => `#/?${i.kind === 'stroke' ? 's' : 'd'}=${i.slug}`;
  const open = (e: React.MouseEvent, i: LibraryItem) => { e.preventDefault(); e.stopPropagation(); props.onOpen(i.kind, i.slug); };

  const setTab = (next: 'stroke' | 'drill' | 'all') => {
    if (next === 'stroke') setParams({ kind: undefined, tab: undefined });
    else if (next === 'drill') setParams({ kind: 'drill', tab: undefined });
    else setParams({ kind: undefined, tab: 'all' });
  };

  const row = (i: LibraryItem, child = false) => (
    <tr
      key={i.kind + i.slug}
      className={`${child ? 'child' : 'parent'}${props.activeSlug === i.slug ? ' active' : ''}`}
      onClick={() => props.onOpen(i.kind, i.slug)}
    >
      <td>
        <a className="row-name" href={href(i)} onClick={(e) => open(e, i)}>{i.name}</a>
        {!settings.compact && !i.verified && <span className="chip warn" title="Some details not yet checked against a source">draft</span>}
        {!settings.compact && (child ? <div className="row-sub">Drill · {i.focus}</div> : <div className="row-sub">{i.summary}</div>)}
        {settings.compact && child && <div className="row-sub">{STROKE_LABEL[i.stroke]} · {i.focus}</div>}
      </td>
      <td>{LEVEL_LABEL[i.level]}</td>
      <td className="hide-sm"><EffortMeter met={i.met} /></td>
      <td className="hide-sm muted">{child ? i.gear.map((g) => GEAR_LABEL[g]).join(', ') : i.bodyAreas.slice(0, 3).map((a) => BODY_AREA_LABEL[a]).join(', ')}</td>
    </tr>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{settings.compact ? 'Library' : 'Learn to swim every stroke'}</h1>
          {!settings.compact && (
            <p className="muted">Step-by-step technique, the muscles each stroke works, and drills to practise. Every claim cites its source.</p>
          )}
        </div>
        {settings.strokesFirst && (
          <div className="tab-strip" role="tablist" aria-label="Library sections">
            <button role="tab" aria-selected={tab === 'stroke'} className="tab-btn" onClick={() => setTab('stroke')}>
              Strokes <span className="tab-count">{strokeCount}</span>
            </button>
            <button role="tab" aria-selected={tab === 'drill'} className="tab-btn" onClick={() => setTab('drill')}>
              Drills <span className="tab-count">{drillCount}</span>
            </button>
            <button role="tab" aria-selected={tab === 'all'} className="tab-btn" onClick={() => setTab('all')}>
              All <span className="tab-count">{items.length}</span>
            </button>
          </div>
        )}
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
        {(!settings.compact || tab !== 'stroke') && (
          <div className="chips" role="group" aria-label="Filter by stroke">
            <button className="pill small" aria-pressed={!f.stroke} onClick={() => setParams({ stroke: undefined })}>All</button>
            {strokeChips.map((s) => (
              <button key={s} className="pill small" aria-pressed={f.stroke === s} onClick={() => setParams({ stroke: f.stroke === s ? undefined : s })}>
                {STROKE_LABEL[s]}
              </button>
            ))}
          </div>
        )}
        <div className="toolbar-row">
          <input
            type="search"
            className="text-input grow"
            placeholder="Filter strokes or drills…"
            aria-label="Search the library"
            value={f.q ?? ''}
            onChange={(e) => setParams({ q: e.target.value || undefined })}
          />
          <button className="btn ghost" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>
            <SlidersHorizontal size={14} /> Filters{moreActive > 0 && <span className="count">{moreActive}</span>}
            <ChevronDown size={14} className={moreOpen ? 'flip' : ''} />
          </button>
          <div role="group" aria-label="View" className="seg-inline">
            <button className="btn icon-btn ghost" aria-pressed={view === 'cards'} onClick={() => setParams({ view: 'cards' })} title="Gallery view" aria-label="Gallery view">
              <LayoutGrid size={15} />
            </button>
            <button className="btn icon-btn ghost" aria-pressed={view === 'table'} onClick={() => setParams({ view: 'table' })} title="List view" aria-label="List view">
              <List size={15} />
            </button>
          </div>
        </div>
        {moreOpen && (
          <div className="more-filters">
            <Select label="Difficulty" value={f.level} options={LEVELS.map((l) => [l, LEVEL_LABEL[l]])} onChange={(v) => setParams({ level: v })} />
            <Select label="Body area" value={f.area} options={BODY_AREAS.map((a) => [a, BODY_AREA_LABEL[a]])} onChange={(v) => setParams({ area: v })} />
            <Select label="Goal" value={f.goal} options={GOALS.map((g) => [g, GOAL_LABEL[g]])} onChange={(v) => setParams({ goal: v })} />
            <Select label="Gear" value={f.gear} options={GEAR.map((g) => [g, GEAR_LABEL[g]])} onChange={(v) => setParams({ gear: v })} />
          </div>
        )}
      </div>

      {(anyFilter || !settings.compact) && (
        <div className="results-meta">
          <span>
            {shown.length} {shown.length === 1 ? 'item' : 'items'}
            {!sort && <> · sorted for <strong>{ME_LABEL[settings.level].toLowerCase()}</strong></>}
          </span>
          {anyFilter && <button className="btn ghost small" onClick={clearAll}>Clear filters</button>}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="empty">
          <p>Nothing matches {f.q ? <>“{f.q}”</> : 'those filters'}.</p>
          <div className="empty-actions">
            <button className="btn" onClick={clearAll}>Clear filters</button>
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
                <th className="hide-sm">{tab === 'drill' ? 'Gear' : 'Focus'}</th>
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
      ) : tab === 'drill' ? (
        <div className="drill-grid">
          {shown.map((d) => (
            <article key={d.slug} className="drill-card" onClick={() => props.onOpen('drill', d.slug)}>
              <div className="drill-card-top">
                <span className="muted">{STROKE_LABEL[d.stroke]}</span>
                <span className="chip">{LEVEL_LABEL[d.level]}</span>
              </div>
              <a className="card-title" href={href(d)} onClick={(e) => open(e, d)}>{d.name}</a>
              {!settings.compact && <p className="muted">{d.summary}</p>}
              <div className="drill-card-foot muted">
                <span>{d.focus}</span>
                <span>{d.gear.map((g) => GEAR_LABEL[g]).join(', ')}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={`cards${settings.compact ? ' cards-minimal' : ''}`}>
          {groups.map((g) => {
            const head = g.head;
            const totalDrills = drillCountByStroke.get(g.stroke) ?? 0;
            return (
              <article
                key={g.stroke}
                className={`card${head ? ' clickable' : ''}`}
                onClick={() => head && props.onOpen(head.kind, head.slug)}
              >
                {head ? (
                  <>
                    {head.thumb && (
                      <a className="card-thumb" href={href(head)} onClick={(e) => open(e, head)} tabIndex={-1} aria-hidden="true">
                        <img src={import.meta.env.BASE_URL + head.thumb.src} alt="" loading="lazy" decoding="async" />
                      </a>
                    )}
                    <div className="card-body">
                      <div className="card-top">
                        <a className="card-title" href={href(head)} onClick={(e) => open(e, head)}>{head.name}</a>
                        {!settings.compact && !head.verified && <span className="chip warn">draft</span>}
                      </div>
                      {!settings.compact && <p>{head.summary}</p>}
                      <div className="card-meta">
                        <span className="meta-pill">{LEVEL_LABEL[head.level]}</span>
                        <EffortMeter met={head.met} />
                        {settings.compact && totalDrills > 0 && g.drills.length === 0 && (
                          <button
                            className="meta-link"
                            onClick={(e) => { e.stopPropagation(); setParams({ kind: 'drill', stroke: g.stroke }); }}
                          >
                            {totalDrills} drills
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="card-top"><span className="card-title plain">{STROKE_LABEL[g.stroke]}</span></div>
                )}
                {g.drills.length > 0 && (
                  <div className="card-drills" onClick={(e) => e.stopPropagation()}>
                    <span className="muted">Drills</span>
                    {g.drills.map((d) => (
                      <a key={d.slug} className="drill-link" href={href(d)} onClick={(e) => open(e, d)}>
                        {d.name}
                        {!settings.compact && !d.verified && <span className="dot-warn" title="draft" />}
                      </a>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
