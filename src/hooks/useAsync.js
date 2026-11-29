import { useCallback, useEffect, useState } from 'react';

/**
 * Runs `fn(signal, isReload)` whenever `deps` change and manages the whole
 * request lifecycle:
 *   status: 'idle' | 'loading' | 'success' | 'error'
 * - The previous result is kept while reloading (stale-while-revalidate).
 * - Each run gets an AbortController; the cleanup aborts the in-flight request,
 *   so out-of-order responses can never overwrite newer state (race conditions).
 */
export function useAsync(fn, deps, { enabled = true, seed } = {}) {
  // `seed(currentData)` may return instantly-available data (e.g. a saved copy) to show while the
  // network request runs, so repeat visits never start from an empty screen.
  const [state, setState] = useState(() => ({
    status: enabled ? 'loading' : 'idle',
    data: enabled && seed ? seed(null) ?? null : null,
    error: null,
  }));
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState({ status: 'idle', data: null, error: null });
      return undefined;
    }
    const ctrl = new AbortController();
    setState((s) => ({ status: 'loading', data: seed?.(s.data) ?? s.data, error: null }));
    fn(ctrl.signal, nonce > 0)
      .then((data) => { if (!ctrl.signal.aborted) setState({ status: 'success', data, error: null }); })
      .catch((error) => {
        if (ctrl.signal.aborted || error?.name === 'AbortError') return;
        setState((s) => ({ status: 'error', data: s.data, error }));
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce, enabled]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload, isRefreshing: state.status === 'loading' && state.data !== null };
}
