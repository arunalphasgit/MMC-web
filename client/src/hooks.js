import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from './api.js';

// Loads a paginated list from the API with search (debounced), page and extra params.
export function useList(endpoint, params = {}) {
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify(params);

  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setPage(1); }, [key]);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data: r } = await api.get(endpoint, { params: { page, limit: 10, q: dq || undefined, ...JSON.parse(key) } });
      setData(r.data);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, [endpoint, page, dq, key]);
  useEffect(() => { load(); }, [load]);

  return { ...data, loading, error, q, setQ, setPage, reload: load };
}

export function useCountUp(target, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf, start;
    const step = (t) => { start ??= t; const p = Math.min(1, (t - start) / ms); setV(target * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
