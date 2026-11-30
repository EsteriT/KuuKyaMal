import { useMemo } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { LEVEL_LABEL } from '../lib/labels';
import { buildHash, type Route } from '../lib/route';
import type { AppData, Drill, Level, Source, Stroke } from '../types/swim';
import { ClaimList } from './ClaimList';

type SetParams = (patch: Record<string, string | undefined>, opts?: { push?: boolean }) => void;
type Open = (kind: 'stroke' | 'drill', slug: string) => void;

const PAGE_LINK: Record<'planner' | 'compare' | 'library', { path: string; label: string }> = {
  planner: { path: '/planner', label: 'Plan builder' },
  compare: { path: '/compare', label: 'Compare strokes' },
  library: { path: '/', label: 'Library' },
};

export function GuidesPage(props: {
  data: AppData;
  route: Route;
  setParams: SetParams;
  level: Level;
  onOpen: Open;
}) {
  const { data, route, setParams, level, onOpen } = props;
  const guides = data.guides ?? [];
  const slug = route.params.get('g');
  const sources = useMemo(() => new Map<string, Source>(data.sources.map((s) => [s.id, s])), [data.sources]);

  const openGuide = (e: React.MouseEvent, gSlug: string) => {
    e.preventDefault();
    setParams({ g: gSlug }, { push: true });
    window.scrollTo({ top: 0 });
  };

  const backToIndex = (e: React.MouseEvent) => {
    e.preventDefault();
    setParams({ g: undefined }, { push: true });
    window.scrollTo({ top: 0 });
  };

  // Index view (#/guides)
  if (!slug) {
    return (
      <div className="guides">
        <div className="page-head">
          <div>
            <h1>Guides</h1>
            <p className="muted">Practical swimming guides across every stage. Every factual claim cites its source.</p>
          </div>
        </div>
        <div className="guides-grid">
          {guides.map((g) => (
            <article
              key={g.slug}
              className="guide-card clickable"
              onClick={() => { setParams({ g: g.slug }, { push: true }); window.scrollTo({ top: 0 }); }}
            >
              <div className="guide-card-top">
                <span className="chip">{LEVEL_LABEL[g.level]}</span>
                <span className="muted guide-count">{g.sections.length} sections</span>
              </div>
              <h2>
                <a href={buildHash('/guides', { g: g.slug })} onClick={(e) => openGuide(e, g.slug)}>
                  {g.title}
                </a>
              </h2>
              <p className="muted">{g.summary}</p>
              <span className="guide-read" aria-hidden="true">
                Read guide <ArrowRight size={14} />
              </span>
            </article>
          ))}
        </div>
      </div>
    );
  }

  // Unknown ?g= slug
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) {
    return (
      <div className="empty">
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>Guide not found</h1>
        <p>No guide matches “{slug}”.</p>
        <div className="empty-actions">
          <a className="btn" href={buildHash('/guides')} onClick={backToIndex}>
            <ArrowLeft size={15} /> Back to all guides
          </a>
        </div>
      </div>
    );
  }

  // Article view (#/guides?g=<slug>)
  const openDeeper = level === 'improving' || level === 'experienced';
  const relStrokes = guide.related.strokes
    .map((s) => data.strokes.find((x) => x.slug === s))
    .filter((x): x is Stroke => !!x);
  const relDrills = guide.related.drills
    .map((d) => data.drills.find((x) => x.slug === d))
    .filter((x): x is Drill => !!x);
  const relPages = guide.related.pages.map((p) => PAGE_LINK[p]).filter(Boolean);
  const hasRelated = relStrokes.length > 0 || relDrills.length > 0 || relPages.length > 0;

  const usedSourceIds = new Set<string>();
  for (const sec of guide.sections) {
    for (const c of sec.claims) for (const id of c.sources) usedSourceIds.add(id);
  }
  const citedSources = [...usedSourceIds].map((id) => sources.get(id)).filter((s): s is Source => !!s);

  return (
    <article className="guide-article">
      <a className="guide-back" href={buildHash('/guides')} onClick={backToIndex}>
        <ArrowLeft size={15} /> Back to all guides
      </a>

      <header className="guide-header">
        <span className="chip">{LEVEL_LABEL[guide.level]}</span>
        <h1>{guide.title}</h1>
        <p className="muted">{guide.summary}</p>
      </header>

      <div className="guide-sections">
        {guide.sections.map((sec, idx) => {
          const basic = sec.claims.filter((c) => c.depth === 'basic');
          const deep = sec.claims.filter((c) => c.depth === 'deep');
          return (
            <section key={idx} className="guide-section">
              <h2>{sec.heading}</h2>
              {sec.intro && <p className="muted guide-intro">{sec.intro}</p>}
              {basic.length > 0 && <ClaimList claims={basic} sources={sources} />}
              {deep.length > 0 && (
                <details className="deeper" open={openDeeper}>
                  <summary>Go deeper ({deep.length})</summary>
                  <div>
                    <ClaimList claims={deep} sources={sources} />
                  </div>
                </details>
              )}
            </section>
          );
        })}
      </div>

      {hasRelated && (
        <section className="guide-section" aria-labelledby="guide-related">
          <h2 id="guide-related">Related</h2>
          <div className="guide-related-links">
            {relStrokes.map((s) => (
              <a
                key={s.slug}
                className="drill-link"
                href={buildHash('/guides', { g: guide.slug, s: s.slug })}
                onClick={(e) => { e.preventDefault(); onOpen('stroke', s.slug); }}
              >
                {s.name}
              </a>
            ))}
            {relDrills.map((d) => (
              <a
                key={d.slug}
                className="drill-link"
                href={buildHash('/guides', { g: guide.slug, d: d.slug })}
                onClick={(e) => { e.preventDefault(); onOpen('drill', d.slug); }}
              >
                {d.name}
              </a>
            ))}
            {relPages.map((p) => (
              <a key={p.path} className="drill-link" href={buildHash(p.path)}>
                {p.label} →
              </a>
            ))}
          </div>
        </section>
      )}

      {citedSources.length > 0 && (
        <section className="guide-section" aria-labelledby="guide-sources">
          <h2 id="guide-sources">Sources for this guide</h2>
          <ol className="source-list">
            {citedSources.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                <span className="muted"> — {s.publisher}, {s.year}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
