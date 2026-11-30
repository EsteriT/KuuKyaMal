import { useEffect, useMemo, useRef, useState } from 'react';
import { LEVEL_LABEL } from '../lib/labels';
import { filterItems, sortItems, type LibraryItem } from '../lib/library';

export function SearchModal({ items, onClose, onPick }: { items: LibraryItem[]; onClose: () => void; onPick: (i: LibraryItem) => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => {
    const r = filterItems(items, { q });
    // Name matches first, then everything else that matched.
    const ql = q.toLowerCase();
    return sortItems(r, undefined).sort((a, b) => Number(b.name.toLowerCase().includes(ql)) - Number(a.name.toLowerCase().includes(ql))).slice(0, 12);
  }, [items, q]);

  useEffect(() => {
    inputRef.current?.focus();
    const onWinKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [onClose]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter' && results[sel]) onPick(results[sel]);
  };

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); setSel(0); }}
          placeholder="Search strokes and drills, e.g. breathing"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results[sel] ? `sr-${sel}` : undefined}
        />
        <ul id="search-results" role="listbox">
          {results.length === 0 && <li className="empty">No matches for “{q}”.</li>}
          {results.map((i, n) => (
            <li key={i.kind + i.slug}>
              <button id={`sr-${n}`} role="option" aria-selected={n === sel} onMouseEnter={() => setSel(n)} onClick={() => onPick(i)}>
                <span>{i.name}</span>
                <span className="muted" style={{ fontSize: 12 }}>{i.kind === 'stroke' ? 'Stroke' : 'Drill'} · {LEVEL_LABEL[i.level]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
