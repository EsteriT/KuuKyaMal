import { buildHash } from '../lib/route';
import { NAV } from '../lib/nav';
import { BrandMark } from './BrandMark';

const LIVE_ITEMS = NAV.flatMap((g) => g.items).filter((i) => !i.soon);

export function Sidebar({ current, open }: { current: string; open: boolean }) {
  return (
    <nav className={`sidebar${open ? ' open' : ''}`} aria-label="Main">
      <a className="brand" href={buildHash('/')} style={{ color: 'inherit', textDecoration: 'none' }}>
        <BrandMark />
        KuuKyaMel
      </a>
      <div className="nav-list">
        {LIVE_ITEMS.map((i) => (
          <a key={i.path} className="nav-link" href={buildHash(i.path)} aria-current={i.path === current ? 'page' : undefined}>
            {i.label}
          </a>
        ))}
      </div>
      <div className="sidebar-foot">
        Cited sources · Not medical advice
      </div>
    </nav>
  );
}
