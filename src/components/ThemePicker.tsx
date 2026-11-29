import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import { PALETTES, getPalette, type Mode, type PaletteId } from '../lib/palettes';

export function ThemePicker(props: { palette: PaletteId; mode: Mode; onChange: (p: { palette?: PaletteId; theme?: Mode }) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const current = getPalette(props.palette)[props.mode];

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
        title="Change colours"
      >
        <span className="dots" aria-hidden="true">
          {[current.canvas, current.accent, current.good].map((c, i) => (
            <span key={i} style={{ background: c }} />
          ))}
        </span>
        <span className="label-long">Theme</span>
      </button>

      {open && (
        <div className="picker-pop" role="dialog" aria-label="Choose colours">
          <div className="seg" role="group" aria-label="Light or dark">
            {(['light', 'dark'] as Mode[]).map((m) => (
              <button key={m} className="btn" aria-pressed={props.mode === m} onClick={() => props.onChange({ theme: m })}>
                {m === 'light' ? <><Sun size={15} /> Light</> : <><Moon size={15} /> Dark</>}
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label="Colour palette" className="palette-list">
            {PALETTES.map((p) => {
              const t = p[props.mode];
              const on = p.id === props.palette;
              return (
                <button
                  key={p.id}
                  role="radio"
                  aria-checked={on}
                  className={`palette-opt${on ? ' on' : ''}`}
                  onClick={() => props.onChange({ palette: p.id })}
                >
                  {/* Mini preview drawn in the palette's own colours */}
                  <span className="mini" style={{ background: t.canvas, borderColor: t.border }} aria-hidden="true">
                    <span className="mini-side" style={{ background: t.surface }}>
                      <span style={{ background: t.accent }} />
                      <span style={{ background: t.border }} />
                      <span style={{ background: t.border }} />
                    </span>
                    <span className="mini-main">
                      <span style={{ background: t.text, width: '60%' }} />
                      <span style={{ background: t.elevated }}><i style={{ background: t.accent }} /></span>
                      <span style={{ background: t.elevated }}><i style={{ background: t.good }} /></span>
                    </span>
                  </span>
                  <span className="palette-text">
                    <strong>{p.name}</strong>
                    <span className="muted">{p.mood}</span>
                    <span className="palette-story">{p.story}</span>
                  </span>
                  {on && <Check size={18} className="tick" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <p className="note" style={{ margin: '8px 2px 0' }}>Every palette passes WCAG AA contrast in both modes. Your choice is saved in this browser.</p>
        </div>
      )}
    </div>
  );
}
