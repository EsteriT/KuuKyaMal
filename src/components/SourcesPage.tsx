import type { AppData } from '../types/swim';

/** Live-computed from the data file: counts, integrity checks, every source. */
export function SourcesPage({ data }: { data: AppData }) {
  const items = [
    ...data.strokes.flatMap((s) => [...s.steps, ...s.benefits, ...s.safety, ...s.mistakes, s.muscles]),
    ...data.drills,
  ];
  const verified = items.filter((i) => i.status === 'verified').length;
  const cites = new Map<string, number>();
  for (const i of items) for (const id of i.sources) cites.set(id, (cites.get(id) ?? 0) + 1);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Sources and data checks</h1>
          <p className="muted">Everything on this page is computed from the data file. Generated {new Date(data.generatedAt).toLocaleString()}.</p>
        </div>
      </div>

      <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', marginBottom: 20 }}>
        <div className="stat"><div className="stat-label">Strokes</div><div className="stat-value">{data.strokes.length}</div></div>
        <div className="stat"><div className="stat-label">Drills</div><div className="stat-value">{data.drills.length}</div></div>
        <div className="stat"><div className="stat-label">Sources</div><div className="stat-value">{data.sources.length}</div></div>
        <div className="stat"><div className="stat-label">Verified items</div><div className="stat-value">{verified}/{items.length}</div></div>
      </div>

      <h2 style={{ fontSize: 17, marginBottom: 8 }}>Integrity checks</h2>
      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table className="lib">
          <tbody>
            {data.checks.map((c) => (
              <tr key={c.id} style={{ cursor: 'default' }}>
                <td style={{ width: 60, color: c.passed ? 'var(--zone-z3)' : 'var(--zone-z5)' }}>{c.passed ? 'PASS' : 'FAIL'}</td>
                <td className="mono" style={{ fontSize: 13 }}>{c.id}</td>
                <td className="muted">{c.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: 17, marginBottom: 8 }}>Media credits</h2>
      <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
        Stroke animations are self-hosted copies of openly licensed files. They're unmodified, and each keeps its original licence.
      </p>
      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table className="lib">
          <thead><tr><th>File</th><th className="hide-sm">Stroke</th><th>Author</th><th>Licence</th></tr></thead>
          <tbody>
            {data.strokes.flatMap((st) => (st.media ?? []).map((m) => (
              <tr key={m.src} style={{ cursor: 'default' }}>
                <td><a href={m.credit.url} target="_blank" rel="noreferrer">{m.credit.title}</a></td>
                <td className="hide-sm">{st.name}</td>
                <td>{m.credit.author}</td>
                <td><a href={m.credit.licenseUrl} target="_blank" rel="noreferrer">{m.credit.license}</a></td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: 17, marginBottom: 8 }}>All sources</h2>
      <div className="table-wrap">
        <table className="lib">
          <thead>
            <tr><th>Source</th><th className="hide-sm">Type</th><th>Year</th><th className="hide-sm">Cited</th></tr>
          </thead>
          <tbody>
            {[...data.sources].sort((a, b) => a.publisher.localeCompare(b.publisher)).map((s) => (
              <tr key={s.id} style={{ cursor: 'default' }}>
                <td>
                  <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {s.publisher}{s.license ? ` · ${s.license}` : ''}{s.usedFor ? ` · ${s.usedFor}` : ''}
                  </div>
                  {s.notes && <div className="note" style={{ marginTop: 2 }}>{s.notes}</div>}
                </td>
                <td className="hide-sm muted">{s.kind}</td>
                <td className="mono">{s.year}</td>
                <td className="hide-sm mono">{cites.get(s.id) ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
