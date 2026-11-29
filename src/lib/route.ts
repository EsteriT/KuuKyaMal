import { useCallback, useEffect, useState } from 'react';

export interface Route {
  /** e.g. "/", "/planner" */
  path: string;
  params: URLSearchParams;
}

/** "#/planner?x=1" → { path: "/planner", params: x=1 }. Empty hash → "/". */
export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '');
  const [p, q = ''] = raw.split('?');
  const path = '/' + (p ?? '').replace(/^\/+/, '').replace(/\/+$/, '');
  return { path, params: new URLSearchParams(q) };
}

export function buildHash(path: string, params?: URLSearchParams | Record<string, string | undefined>): string {
  const sp = params instanceof URLSearchParams ? new URLSearchParams(params) : new URLSearchParams();
  if (params && !(params instanceof URLSearchParams)) {
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  }
  // Drop empty values so links stay short.
  for (const [k, v] of [...sp.entries()]) if (!v) sp.delete(k);
  const q = sp.toString();
  return `#${path}${q ? `?${q}` : ''}`;
}

/** Current hash route, re-rendering on change. `navigate` replaces by default (no history spam for filters). */
export function useHashRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((hash: string, opts: { push?: boolean } = {}) => {
    if (hash === window.location.hash) return;
    if (opts.push) window.location.hash = hash;
    else {
      history.replaceState(null, '', hash);
      setRoute(parseHash(hash));
    }
  }, []);

  /** Update some query params on the current path. */
  const setParams = useCallback(
    (patch: Record<string, string | undefined>, opts: { push?: boolean } = {}) => {
      const cur = parseHash(window.location.hash);
      for (const [k, v] of Object.entries(patch)) {
        if (v) cur.params.set(k, v);
        else cur.params.delete(k);
      }
      navigate(buildHash(cur.path, cur.params), opts);
    },
    [navigate],
  );

  return { route, navigate, setParams };
}
