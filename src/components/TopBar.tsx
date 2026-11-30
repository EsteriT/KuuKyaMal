import { Menu, Moon, Search, Sun } from 'lucide-react';
import { ME_LABEL } from '../lib/labels';
import { buildHash } from '../lib/route';
import type { Settings } from '../lib/settings';
import { LEVELS, type Level } from '../types/swim';
import { BrandMark } from './BrandMark';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);

export function TopBar(props: {
  page: string;
  settings: Settings;
  onSettings: (p: Partial<Settings>) => void;
  onSearch: () => void;
  onMenu: () => void;
}) {
  const { settings, onSettings } = props;
  const nextTheme = settings.theme === 'light' ? 'dark' : 'light';
  return (
    <header className="topbar">
      <button className="btn icon-btn menu-btn" onClick={props.onMenu} aria-label="Open menu">
        <Menu size={18} />
      </button>
      <a className="topbar-brand" href={buildHash('/')} aria-label="SwimCoach home">
        <BrandMark size={22} />
        <span>SwimCoach</span>
      </a>
      <div className="crumbs">
        <strong>{props.page}</strong>
      </div>
      <div className="topbar-right">
        <button className="btn ghost search-trigger" onClick={props.onSearch} aria-label="Search" title="Search strokes and drills (Ctrl+K)">
          <span className="search-label"><Search size={15} aria-hidden="true" /><span className="label-long">Search</span></span>
          <kbd aria-hidden="true">{isMac ? '⌘' : 'Ctrl'} K</kbd>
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
        <button
          className="btn ghost icon-btn"
          onClick={() => onSettings({ theme: nextTheme })}
          aria-label={`Switch to ${nextTheme} mode`}
          title={`Switch to ${nextTheme} mode`}
        >
          {settings.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
      </div>
    </header>
  );
}
