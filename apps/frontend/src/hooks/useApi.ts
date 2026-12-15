'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads `load()` on mount and whenever `key` changes. Responses from a
 * superseded request are dropped, so switching tokens quickly never shows
 * data for the wrong token. Pass `load = null` to skip loading.
 */
export function useApi<T>(load: (() => Promise<T>) | null, key: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(Boolean(load));
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    const fn = loadRef.current;
    if (!fn) return;
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fn();
      if (id === latest.current) setData(result);
    } catch (err) {
      if (id === latest.current) {
        setData(null);
        setError(err instanceof Error ? err.message : 'Request failed.');
      }
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [key, reload]);

  return { data, loading, error, reload };
}
