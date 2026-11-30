import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { loadAppData, loadPreview } from './data/load';
import { toItems, type LibraryItem } from './lib/library';
import { buildHash, useHashRoute } from './lib/route';
import { useSettings } from './lib/settings';
import type { AppData, AppDataPreview, StrokeKey } from './types/swim';
import { Sidebar } from './components/Sidebar';
import { NAV } from './lib/nav';
import { TopBar } from './components/TopBar';
import { LibraryPage } from './components/LibraryPage';

const SourcesPage = lazy(() => import('./components/SourcesPage').then((m) => ({ default: m.SourcesPage })));
const PlannerPage = lazy(() => import('./components/PlannerPage').then((m) => ({ default: m.PlannerPage })));
const ComparePage = lazy(() => import('./components/ComparePage').then((m) => ({ default: m.ComparePage })));
const ToolsPage = lazy(() => import('./components/ToolsPage').then((m) => ({ default: m.ToolsPage })));
const GuidesPage = lazy(() => import('./components/GuidesPage').then((m) => ({ default: m.GuidesPage })));
const Drawer = lazy(() => import('./components/Drawer').then((m) => ({ default: m.Drawer })));
const SearchModal = lazy(() => import('./components/SearchModal').then((m) => ({ default: m.SearchModal })));

function previewToItems(preview: AppDataPreview): LibraryItem[] {
  const strokeAreas = new Map(preview.strokes.map((s) => [s.slug as StrokeKey, s.bodyAreas]));
  const strokes: LibraryItem[] = preview.strokes.map((s) => ({
    kind: 'stroke',
    slug: s.slug,
    name: s.name,
    stroke: s.slug.replace(/-/g, '_') as StrokeKey,
    level: s.level,
    summary: s.summary,
    bodyAreas: s.bodyAreas,
    goals: [],
    gear: [],
    met: s.met.recreational ?? s.met.vigorous,
    verified: true,
    searchText: [s.name, s.summary].join(' ').toLowerCase(),
  }));
  const drills: LibraryItem[] = preview.drills.map((d) => ({
    kind: 'drill',
    slug: d.slug,
    name: d.name,
    stroke: d.stroke,
    level: d.level,
    summary: '',
    bodyAreas: strokeAreas.get(d.stroke) ?? [],
    goals: ['technique'],
    gear: [],
    focus: d.focus,
    verified: true,
    searchText: [d.name, d.focus].join(' ').toLowerCase(),
  }));
  return [...strokes, ...drills];
}

export default function App() {
  const [preview, setPreview] = useState<AppDataPreview | null>(null);
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [settings, updateSettings] = useSettings();
  const { route, navigate, setParams } = useHashRoute();
  // The mobile menu stays open only on the page where it was opened, so navigating closes it.
  const [menuOpenAt, setMenuOpenAt] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadPreview()
      .then((p) => { if (!cancelled) setPreview(p); })
      .catch(() => { /* Full load error handler covers failures */ });
    loadAppData()
      .then((full) => {
        if (!cancelled) {
          setData(full);
          setError(null);
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message || 'Could not load swimming data.');
      });
    return () => { cancelled = true; };
  }, [attempt]);

  // Ctrl/⌘+K opens search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const menuOpen = menuOpenAt === route.path;
  const setMenuOpen = (o: boolean | ((x: boolean) => boolean)) =>
    setMenuOpenAt((typeof o === 'function' ? o(menuOpen) : o) ? route.path : null);

  const items = useMemo(
    () => (data ? toItems(data) : preview ? previewToItems(preview) : []),
    [data, preview],
  );
  const page = NAV.flatMap((g) => g.items).find((i) => i.path === route.path);
  const strokeSlug = route.params.get('s');
  const drillSlug = route.params.get('d');

  const openItem = (kind: 'stroke' | 'drill', slug: string) =>
    setParams({ s: kind === 'stroke' ? slug : undefined, d: kind === 'drill' ? slug : undefined }, { push: true });
  const closeDrawer = () => setParams({ s: undefined, d: undefined });
  const retryLoad = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };

  let body: React.ReactNode;
  if (!page) {
    body = (
      <div className="empty">
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>Page not found</h1>
        <p>Nothing lives at <code>#{route.path}</code>.</p>
        <div className="empty-actions">
          <a className="btn" href={buildHash('/')}>Library</a>
          <a className="btn ghost" href={buildHash('/guides')}>Guides</a>
          <a className="btn ghost" href={buildHash('/planner')}>Plan builder</a>
        </div>
      </div>
    );
  } else if (error && !(page.path === '/' && preview)) {
    body = (
      <div className="empty" role="alert">
        <h1 style={{ fontSize: 20, marginBottom: 8 }}>Couldn't load the swimming data</h1>
        <p>{error}</p>
        <div className="empty-actions">
          <button type="button" className="btn" onClick={retryLoad}>Try again</button>
        </div>
      </div>
    );
  } else if (page.path === '/') {
    body = !data && !preview ? (
      <div className="placeholder">Loading library…</div>
    ) : (
      <LibraryPage items={items} route={route} setParams={setParams} settings={settings} onOpen={openItem} activeSlug={strokeSlug ?? drillSlug} />
    );
  } else if (!data) {
    body = <div className="placeholder">Loading…</div>;
  } else if (page.path === '/sources') body = <SourcesPage data={data} />;
  else if (page.path === '/compare') body = <ComparePage data={data} onOpen={openItem} />;
  else if (page.path === '/tools') body = <ToolsPage data={data} />;
  else if (page.path === '/guides') body = <GuidesPage data={data} route={route} setParams={setParams} level={settings.level} onOpen={openItem} />;
  else if (page.path === '/planner') body = <PlannerPage data={data} route={route} setParams={setParams} onOpen={openItem} level={settings.level} />;
  else {
    body = (
      <div className="placeholder">
        <h2 style={{ marginBottom: 8 }}>{page.label}</h2>
        <p>{page.soon}</p>
        <a href={buildHash('/')}>Browse the library</a>
      </div>
    );
  }

  return (
    <div className="shell">
      <Sidebar current={page?.path ?? ''} open={menuOpen} />
      {menuOpen && <div className="scrim" style={{ zIndex: 34 }} onClick={() => setMenuOpen(false)} />}
      <div className="main">
        <TopBar
          page={page?.label ?? 'Not found'}
          settings={settings}
          onSettings={updateSettings}
          onSearch={() => setSearchOpen(true)}
          onMenu={() => setMenuOpen((o) => !o)}
        />
        <main className="content" id="main">
          <Suspense fallback={<div className="placeholder">Loading…</div>}>{body}</Suspense>
        </main>
      </div>
      {(strokeSlug || drillSlug) && (
        <Suspense fallback={null}>
          <Drawer
            data={data}
            error={error}
            onRetry={retryLoad}
            strokeSlug={strokeSlug}
            drillSlug={drillSlug}
            level={settings.level}
            onClose={closeDrawer}
            onOpen={openItem}
          />
        </Suspense>
      )}
      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal
            items={items}
            onClose={() => setSearchOpen(false)}
            onPick={(i) => {
              setSearchOpen(false);
              navigate(buildHash('/', { [i.kind === 'stroke' ? 's' : 'd']: i.slug }), { push: true });
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
