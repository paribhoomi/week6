import { useEffect } from 'react';

/**
 * When the tab becomes visible again and the data is older than `maxAgeMs`, call `refresh`.
 * Costs nothing while the tab is hidden (no timers), and keeps a forgotten tab from showing yesterday's weather.
 */
export function useRefreshOnVisible(fetchedAt, refresh, maxAgeMs = 10 * 60 * 1000) {
  useEffect(() => {
    if (!fetchedAt) return undefined;
    const onChange = () => {
      if (document.visibilityState === 'visible' && navigator.onLine && Date.now() - fetchedAt > maxAgeMs) refresh();
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [fetchedAt, refresh, maxAgeMs]);
}
