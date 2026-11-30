import { useEffect, useMemo, useState } from 'react';
import { loadAppData } from './data/load';
import { toItems } from './lib/library';
import { buildHash, useHashRoute } from './lib/route';
import { useSettings } from './lib/settings';
import type { AppData } from './types/swim';
import { Sidebar } from './components/Sidebar';
import { NAV } from './lib/nav';
import { TopBar } from './components/TopBar';
import { LibraryPage } from './components/LibraryPage';
import { SourcesPage } from './components/SourcesPage';
import { PlannerPage } from './components/PlannerPage';
import { ComparePage } from './components/ComparePage';
import { ToolsPage } from './components/ToolsPage';
import { GuidesPage } from './components/GuidesPage';
import { Drawer } from './components/Drawer';
import { SearchModal } from './components/SearchModal';

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, updateSettings] = useSettings();
  const { route, navigate, setParams } = useHashRoute();
  // The mobile menu stays open only on the page where it was opened, so navigating closes it.
  const [menuOpenAt, setMenuOpenAt] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    loadAppData().then(setData, (e: Error) => setError(e.message));
  }, []);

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

  const items = useMemo(() => (data ? toItems(data) : []), [data]);
  const page = NAV.flatMap((g) => g.items).find((i) => i.path === route.path) ?? NAV[0].items[0];
  const strokeSlug = route.params.get('s');
  const drillSlug = route.params.get('d');

  const openItem = (kind: 'stroke' | 'drill', slug: string) =>
    setParams({ s: kind === 'stroke' ? slug : undefined, d: kind === 'drill' ? slug : undefined }, { push: true });
  const closeDrawer = () => setParams({ s: undefined, d: undefined });

  let body: React.ReactNode;
  if (error) body = <div className="placeholder">Couldn't load the swimming data. {error}</div>;
  else if (!data) body = <div className="placeholder">Loading…</div>;
  else if (page.path === '/')
    body = <LibraryPage items={items} route={route} setParams={setParams} settings={settings} onOpen={openItem} activeSlug={strokeSlug ?? drillSlug} />;
  else if (page.path === '/sources') body = <SourcesPage data={data} />;
  else if (page.path === '/compare') body = <ComparePage data={data} onOpen={openItem} />;
  else if (page.path === '/tools') body = <ToolsPage data={data} />;
  else if (page.path === '/guides') body = <GuidesPage data={data} route={route} setParams={setParams} level={settings.level} onOpen={openItem} />;
  else if (page.path === '/planner') body = <PlannerPage data={data} route={route} setParams={setParams} onOpen={openItem} level={settings.level} />;
  else
    body = (
      <div className="placeholder">
        <h2 style={{ marginBottom: 8 }}>{page.label}</h2>
        <p>{page.soon}</p>
        <a href={buildHash('/')}>Browse the library</a>
      </div>
    );

  return (
    <div className="shell">
      <Sidebar current={page.path} open={menuOpen} />
      {menuOpen && <div className="scrim" style={{ zIndex: 34 }} onClick={() => setMenuOpen(false)} />}
      <div className="main">
        <TopBar
          page={page.label}
          settings={settings}
          onSettings={updateSettings}
          onSearch={() => setSearchOpen(true)}
          onMenu={() => setMenuOpen((o) => !o)}
        />
        <main className="content" id="main">{body}</main>
      </div>
      {data && (strokeSlug || drillSlug) && (
        <Drawer data={data} strokeSlug={strokeSlug} drillSlug={drillSlug} level={settings.level} onClose={closeDrawer} onOpen={openItem} />
      )}
      {searchOpen && (
        <SearchModal
          items={items}
          onClose={() => setSearchOpen(false)}
          onPick={(i) => {
            setSearchOpen(false);
            navigate(buildHash('/', { [i.kind === 'stroke' ? 's' : 'd']: i.slug }), { push: true });
          }}
        />
      )}
    </div>
  );
}
