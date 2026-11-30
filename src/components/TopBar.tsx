import { Menu, Search } from 'lucide-react';
import { ME_LABEL } from '../lib/labels';
import { NAV } from '../lib/nav';
import { buildHash } from '../lib/route';
import type { Settings } from '../lib/settings';
import { LEVELS, type Level } from '../types/swim';
import { ThemePicker } from './ThemePicker';
import { BrandMark } from './BrandMark';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);
const LIVE_NAV = NAV.flatMap((g) => g.items).filter((i) => !i.soon);

export function TopBar(props: {
  page: string;
  current: string;
  settings: Settings;
  onSettings: (p: Partial<Settings>) => void;
  onSearch: () => void;
  onMenu: () => void;
}) {
  const { settings, onSettings } = props;
  return (
    <header className="topbar">
      <button className="btn icon-btn menu-btn" onClick={props.onMenu} aria-label="Open menu">
        <Menu size={18} />
      </button>
      <a className="topbar-brand" href={buildHash('/')} aria-label="SwimCoach home">
        <BrandMark size={22} />
        <span>SwimCoach</span>
      </a>
      <nav className="topbar-nav" aria-label="Main">
        {LIVE_NAV.map((item) => (
          <a
            key={item.path}
            className="top-link"
            href={buildHash(item.path)}
            aria-current={item.path === props.current ? 'page' : undefined}
          >
            {item.label}
          </a>
        ))}
      </nav>
      <div className="crumbs">
        <strong>{props.page}</strong>
      </div>
      <div className="topbar-right">
        <button className="btn ghost search-trigger" onClick={props.onSearch} aria-label="Search strokes and drills">
          <span className="search-label"><Search size={15} /><span className="label-long">Search</span></span>
          <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
        <label className="me" title="Reorders the library and opens 'Go deeper' sections for you.">
          <span className="sr-only">My level</span>
          <select
            className="select quiet-select"
            value={settings.level}
            onChange={(e) => onSettings({ level: e.target.value as Level })}
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>{ME_LABEL[l]}</option>
            ))}
          </select>
        </label>
        <ThemePicker settings={settings} onChange={onSettings} />
      </div>
    </header>
  );
}
