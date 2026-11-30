import type { Claim, Source } from '../types/swim';

export function Cite({ ids, sources }: { ids: string[]; sources: Map<string, Source> }) {
  // One link per distinct short label (several Swim England pages read as one).
  const seen = new Set<string>();
  const list = ids
    .map((id) => sources.get(id))
    .filter((s): s is Source => !!s && !seen.has(s.short) && !!seen.add(s.short));
  if (list.length === 0) return null;
  return (
    <span className="claim-src">
      {list.map((s) => (
        <a key={s.id} href={s.url} target="_blank" rel="noreferrer" title={`${s.title}. ${s.publisher}, ${s.year}`}>
          {s.short}
        </a>
      ))}
    </span>
  );
}

export function Draft({ status }: { status: 'draft' | 'verified' }) {
  return status === 'draft' ? (
    <span className="chip warn" title="Not yet checked against its source" style={{ marginLeft: 6 }}>
      not yet verified
    </span>
  ) : null;
}

export function ClaimList({
  claims,
  sources,
  ordered,
}: {
  claims: Claim[];
  sources: Map<string, Source>;
  ordered?: boolean;
}) {
  const Tag = ordered ? 'ol' : 'ul';
  const key = (c?: Claim) => (c ? c.sources.map((id) => sources.get(id)?.short).join('|') : '');
  return (
    <Tag className={ordered ? 'steps' : 'plain'}>
      {claims.map((c, i) => (
        <li key={i}>
          {c.text}
          {/* Cite at the end of each run of claims that share the same sources. */}
          {key(c) !== key(claims[i + 1]) && <Cite ids={c.sources} sources={sources} />}
          <Draft status={c.status} />
        </li>
      ))}
    </Tag>
  );
}
