import { Menu, Search } from 'lucide-react';
import { ME_LABEL } from '../lib/labels';
import { buildHash } from '../lib/route';
import type { Settings } from '../lib/settings';
import { LEVELS, type Level } from '../types/swim';
import { ThemePicker } from './ThemePicker';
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
  return (
    <header className="topbar">
      <button className="btn icon-btn menu-btn" onClick={props.onMenu} aria-label="Open menu">
        <Menu size={18} />
      </button>
      <a className="topbar-brand" href={buildHash('/')} aria-label="SwimCoach home">
        <BrandMark size={24} />
        <span>SwimCoach</span>
      </a>
      <div className="crumbs">
        <strong>{props.page}</strong>
      </div>
      <button className="btn search-trigger" onClick={props.onSearch} aria-label="Search strokes and drills">
        <span className="search-label"><Search size={15} /><span className="label-long">Search</span></span>
        <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
      </button>
      <label className="me" title="Reorders the library and opens 'Go deeper' sections for you. Nothing is hidden.">
        <span>I'm</span>
        <select
          className="select"
          value={settings.level}
          onChange={(e) => onSettings({ level: e.target.value as Level })}
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>{ME_LABEL[l]}</option>
          ))}
        </select>
      </label>
      <ThemePicker palette={settings.palette} mode={settings.theme} onChange={onSettings} />
    </header>
  );
}
