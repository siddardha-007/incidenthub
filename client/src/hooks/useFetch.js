import { useEffect, useEffectEvent, useState } from 'react';
import { getErrorMessage } from '../utils/formatters';

/**
 * Runs `fetcher` on mount and whenever `deps` change.
 * - `ignore` discards responses from outdated requests (stale search results).
 * - Existing data stays visible while reloading, so lists don't flicker.
 */
export default function useFetch(fetcher, deps = []) {
  const [result, setResult] = useState({ requestKey: null, data: null, error: '' });
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = JSON.stringify([deps, reloadKey]);
  const fetchCurrent = useEffectEvent(fetcher);

  useEffect(() => {
    let ignore = false;

    fetchCurrent()
      .then((result) => {
        if (!ignore) setResult({ requestKey, data: result, error: '' });
      })
      .catch((err) => {
        if (!ignore) {
          setResult((current) => ({ requestKey, data: current.data, error: getErrorMessage(err) }));
        }
      });

    return () => {
      ignore = true;
    };
  }, [requestKey]);

  return {
    data: result.data,
    setData: (data) =>
      setResult((current) => ({
        ...current,
        data: typeof data === 'function' ? data(current.data) : data,
      })),
    loading: result.requestKey !== requestKey,
    error: result.requestKey === requestKey ? result.error : '',
    reload: () => setReloadKey((key) => key + 1),
  };
}