import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Sliders, Sun } from 'lucide-react';
import { PALETTES, getPalette, type Mode } from '../lib/palettes';
import { LAYOUTS, type LayoutStyle, type Settings } from '../lib/settings';

function LayoutWire({ id }: { id: LayoutStyle }) {
  if (id === 'focus') {
    return (
      <span className="wire wire-focus" aria-hidden="true">
        <i className="w-bar" />
        <i className="w-grid"><b /><b /><b /><b /></i>
      </span>
    );
  }
  if (id === 'framed') {
    return (
      <span className="wire wire-framed" aria-hidden="true">
        <i className="w-side" />
        <i className="w-sheet"><b /><b /></i>
      </span>
    );
  }
  if (id === 'editorial') {
    return (
      <span className="wire wire-editorial" aria-hidden="true">
        <i className="w-head" />
        <i className="w-line" />
        <i className="w-line" />
        <i className="w-line" />
      </span>
    );
  }
  return (
    <span className="wire wire-studio" aria-hidden="true">
      <i className="w-side" />
      <i className="w-grid"><b /><b /></i>
    </span>
  );
}

export function ThemePicker(props: {
  settings: Settings;
  onChange: (p: Partial<Settings>) => void;
}) {
  const { settings, onChange } = props;
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const current = getPalette(settings.palette)[settings.theme];
  const currentLayout = LAYOUTS.find((l) => l.id === settings.layout) ?? LAYOUTS[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="picker" ref={wrap}>
      <button
        className="btn picker-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        title="Switch dashboard style, colours, and density"
      >
        <span className="dots" aria-hidden="true">
          {[current.canvas, current.accent].map((c, i) => (
            <span key={i} style={{ background: c }} />
          ))}
        </span>
        <span className="label-long">{currentLayout.name}</span>
        <Sliders size={14} className="muted" aria-hidden="true" />
      </button>

      {open && (
        <div className="picker-pop style-pop" role="dialog" aria-label="Dashboard style and theme">
          <div className="pop-section">
            <div className="pop-label">Dashboard style</div>
            <div className="layout-grid" role="radiogroup" aria-label="Dashboard style">
              {LAYOUTS.map((l) => {
                const on = l.id === settings.layout;
                return (
                  <button
                    key={l.id}
                    role="radio"
                    aria-checked={on}
                    className={`layout-opt${on ? ' on' : ''}`}
                    onClick={() => onChange({ layout: l.id, ...(l.defaultTheme ? { theme: l.defaultTheme } : {}) })}
                  >
                    <LayoutWire id={l.id} />
                    <span className="layout-meta">
                      <strong>{l.name}</strong>
                      <span className="muted">{l.inspiration}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pop-section">
            <div className="pop-row">
              <span className="pop-label">Appearance</span>
              <div className="seg seg-compact" role="group" aria-label="Light or dark">
                {(['light', 'dark'] as Mode[]).map((m) => (
                  <button
                    key={m}
                    className="btn small"
                    aria-pressed={settings.theme === m}
                    onClick={() => onChange({ theme: m })}
                  >
                    {m === 'light' ? <><Sun size={13} /> Light</> : <><Moon size={13} /> Dark</>}
                  </button>
                ))}
              </div>
            </div>
            <div role="radiogroup" aria-label="Colour palette" className="swatch-row">
              {PALETTES.map((p) => {
                const t = p[settings.theme];
                const on = p.id === settings.palette;
                return (
                  <button
                    key={p.id}
                    role="radio"
                    aria-checked={on}
                    className={`swatch-opt${on ? ' on' : ''}`}
                    onClick={() => onChange({ palette: p.id })}
                    title={`${p.name} — ${p.mood}`}
                  >
                    <span className="swatch-dots" aria-hidden="true">
                      <i style={{ background: t.canvas }} />
                      <i style={{ background: t.accent }} />
                    </span>
                    <span>{p.name.split(' ')[0]}</span>
                    {on && <Check size={12} className="tick" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pop-section">
            <div className="pop-label">De-clutter</div>
            <div className="toggle-list">
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={settings.compact}
                  onChange={(e) => onChange({ compact: e.target.checked })}
                />
                <span>Minimal view <span className="muted">(hide summaries &amp; soon links)</span></span>
              </label>
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={settings.strokesFirst}
                  onChange={(e) => onChange({ strokesFirst: e.target.checked })}
                />
                <span>Strokes first <span className="muted">(drills in a separate tab)</span></span>
              </label>
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={!settings.introDismissed}
                  onChange={(e) => onChange({ introDismissed: !e.target.checked })}
                />
                <span>Show level intro banner</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
