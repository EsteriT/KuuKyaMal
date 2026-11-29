import { buildHash } from '../lib/route';
import { NAV } from '../lib/nav';
import { BrandMark } from './BrandMark';

export function Sidebar({ current, open }: { current: string; open: boolean }) {
  return (
    <nav className={`sidebar${open ? ' open' : ''}`} aria-label="Main">
      <a className="brand" href={buildHash('/')} style={{ color: 'inherit', textDecoration: 'none' }}>
        <BrandMark />
        SwimCoach
      </a>
      {NAV.map((g) => (
        <div key={g.title}>
          <div className="nav-group-title">{g.title}</div>
          {g.items.map((i) => (
            <a key={i.path} className="nav-link" href={buildHash(i.path)} aria-current={i.path === current ? 'page' : undefined}>
              {i.label}
              {i.soon && <span className="nav-soon">soon</span>}
            </a>
          ))}
        </div>
      ))}
      <div className="sidebar-foot">
        Content cites its sources. Not medical advice.
      </div>
    </nav>
  );
}
