import { memo } from 'react';
import { placeKey, placeLabel, MAX_FAVORITES } from '../utils/places.js';

/**
 * Saved places: a toggle to save the current city, plus one-tap chips to jump between saved cities.
 * Every button has a name that says which city it acts on (WCAG 2.5.3 label-in-name is respected).
 */
function Favorites({ place, favorites, onSelect, onToggle }) {
  const key = placeKey(place);
  const saved = favorites.some((f) => placeKey(f) === key);
  const full = !saved && favorites.length >= MAX_FAVORITES;
  return (
    <nav className="favs" aria-label="Saved places">
      <button type="button" className="ghost save" aria-pressed={saved} aria-label={`Save ${place.name}`} onClick={() => onToggle(place)}>
        <span aria-hidden="true">{saved ? '★' : '☆'}</span> Save
      </button>
      {favorites.length > 0 && (
        <ul>
          {favorites.map((f) => (
            <li key={placeKey(f)} className="chip">
              <button
                type="button"
                aria-label={placeLabel(f)}
                aria-current={placeKey(f) === key ? 'true' : undefined}
                onClick={() => onSelect(f)}
              >
                {f.name}
              </button>
              <button type="button" className="x" aria-label={`Remove ${placeLabel(f)} from saved places`} onClick={() => onToggle(f)}>
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {full && <p className="muted small">You can keep {MAX_FAVORITES} places; saving another replaces the oldest.</p>}
    </nav>
  );
}

export default memo(Favorites);
