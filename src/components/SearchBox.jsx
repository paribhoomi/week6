import { memo, useEffect, useId, useRef, useState } from 'react';
import { searchPlaces } from '../api/weather.js';
import { useAsync } from '../hooks/useAsync.js';
import { useDebounce } from '../hooks/useDebounce.js';

/**
 * Accessible combobox (ARIA 1.2 pattern): type to search, arrow keys to move,
 * Enter to choose, Escape to close. Requests are debounced and cancelled
 * automatically by useAsync when the query changes.
 */
function SearchBox({ onSelect }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebounce(query, 300);
  const listId = useId();
  const rootRef = useRef(null);

  const enabled = debounced.trim().length >= 2;
  const { data: results, status, error } = useAsync(
    (signal) => searchPlaces(debounced, { signal }),
    [debounced],
    { enabled },
  );

  // Close the list when clicking elsewhere.
  useEffect(() => {
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const choose = (place) => {
    onSelect(place);
    setQuery('');
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e) => {
    const n = results?.length ?? 0;
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % Math.max(n, 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? n - 1 : a - 1)); }
    else if (e.key === 'Enter' && open && results?.[active]) { e.preventDefault(); choose(results[active]); }
    else if (e.key === 'Escape') setOpen(false);
  };

  const showPanel = open && enabled;
  const hasOptions = showPanel && results?.length > 0;
  const note = !showPanel ? '' : status === 'error' ? error.message
    : status === 'loading' && !results ? 'Searching…'
    : status === 'success' && results.length === 0 ? `No city matches “${debounced}”. Try a different spelling.` : '';

  // Spoken summary: a visible list that changes is not announced by itself.
  const announcement = note || (hasOptions ? `${results.length} suggestion${results.length > 1 ? 's' : ''} available. Use up and down arrows.` : '');

  return (
    <div className="search" role="search" ref={rootRef}>
      <label htmlFor="city-search" className="visually-hidden">Search for a city</label>
      <input
        id="city-search"
        type="search"
        role="combobox"
        aria-expanded={hasOptions}
        aria-controls={listId}
        aria-activedescendant={hasOptions && active >= 0 ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Search for a city"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <div className="visually-hidden" role="status" aria-live="polite">{announcement}</div>
      {showPanel && (
        <div className="search-panel">
          {note && <p className={`search-note${status === 'error' ? ' error-text' : ''}`}>{note}</p>}
          {/* listbox only exists when it has options: its children must all be role=option */}
          <ul id={listId} role="listbox" aria-label="City suggestions" hidden={!hasOptions}>
            {hasOptions && results.map((p, i) => (
              <li
                key={p.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : ''}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(p)}
              >
                <strong>{p.name}</strong>
                <span>{p.region}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default memo(SearchBox);
