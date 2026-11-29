import { memo, useEffect, useReducer } from 'react';
import { ago } from '../utils/format.js';

/**
 * "Updated 4 min ago" that keeps itself current. It owns its own timer, so the once-a-minute
 * re-render touches only this <span>, never the forecast sections. Skipped while the tab is hidden.
 * (Deliberately not a live region: a ticking clock must not be announced.)
 */
function UpdatedAgo({ at }) {
  const [, tick] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    const id = setInterval(() => { if (document.visibilityState === 'visible') tick(); }, 30000);
    return () => clearInterval(id);
  }, []);
  return <span>Updated {ago(at)}</span>;
}

export default memo(UpdatedAgo);
