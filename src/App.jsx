import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getForecast, readSavedForecast } from './api/weather.js';
import { useAsync } from './hooks/useAsync.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { useOnlineStatus } from './hooks/useOnlineStatus.js';
import { useRefreshOnVisible } from './hooks/useRefreshOnVisible.js';
import SearchBox from './components/SearchBox.jsx';
import Current from './components/Current.jsx';
import Favorites from './components/Favorites.jsx';
import UpdatedAgo from './components/UpdatedAgo.jsx';
import { Skeleton, ErrorPanel } from './components/Status.jsx';
import { ago, temp } from './utils/format.js';
import { describeCode } from './utils/weatherCodes.js';
import { summarize } from './utils/summary.js';
import { placeKey, MAX_FAVORITES } from './utils/places.js';

// Below-the-fold sections are separate chunks, so the first paint only needs the header + "Current".
const loadChart = () => import('./components/HourlyChart.jsx');
const loadDaily = () => import('./components/Daily.jsx');
const HourlyChart = lazy(loadChart);
const Daily = lazy(loadDaily);

const DEFAULT_PLACE = { id: 2643743, name: 'London', region: 'England, United Kingdom', latitude: 51.5085, longitude: -0.1257 };
const THEMES = ['auto', 'light', 'dark'];

export default function App() {
  const [place, setPlace] = useLocalStorage('skyline.place', DEFAULT_PLACE);
  const [units, setUnits] = useLocalStorage('skyline.units', 'metric');
  const [theme, setTheme] = useLocalStorage('skyline.theme', 'auto');
  const [favorites, setFavorites] = useLocalStorage('skyline.favorites', []);
  const [geoError, setGeoError] = useState('');
  const online = useOnlineStatus();
  const safeTheme = THEMES.includes(theme) ? theme : 'auto';

  // Fetch the lazy chunks in parallel with the API call instead of after it (avoids a request waterfall).
  useEffect(() => { loadChart(); loadDaily(); }, []);

  // Theme: "auto" follows the OS (no attribute); light/dark force it. index.html applies the stored choice
  // before first paint so there is no flash; this keeps it in sync afterwards.
  useEffect(() => {
    const root = document.documentElement;
    if (safeTheme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', safeTheme);
  }, [safeTheme]);

  const { data, status, error, reload, isRefreshing } = useAsync(
    (signal, isReload) => getForecast(place, { signal, force: isReload }),
    [place.latitude, place.longitude],
    // Show the saved copy of this place immediately; keep what is on screen if it is already this place.
    { seed: (current) => (current?.key === placeKey(place) ? current : readSavedForecast(place)) },
  );

  // Refresh automatically when the connection comes back, and when a stale tab becomes visible again.
  const wasOffline = useRef(false);
  useEffect(() => {
    if (!online) wasOffline.current = true;
    else if (wasOffline.current) { wasOffline.current = false; reload(); }
  }, [online, reload]);
  useRefreshOnVisible(data?.fetchedAt, reload);

  const toggleFavorite = useCallback((p) => setFavorites((list) => {
    const key = placeKey(p);
    return list.some((f) => placeKey(f) === key) ? list.filter((f) => placeKey(f) !== key) : [...list, p].slice(-MAX_FAVORITES);
  }), [setFavorites]);

  const locate = useCallback(() => {
    setGeoError('');
    if (!navigator.geolocation) return setGeoError('Your browser does not support location.');
    navigator.geolocation.getCurrentPosition(
      (pos) => setPlace({ id: 'here', name: 'Your location', region: '', latitude: +pos.coords.latitude.toFixed(4), longitude: +pos.coords.longitude.toFixed(4) }),
      (err) => setGeoError(err.code === 1 ? 'Location permission was denied. Search for a city instead.' : 'Could not determine your location.'),
      { timeout: 8000 },
    );
  }, [setPlace]);

  // Don't show the previous city's data under a new city's name.
  const fresh = data && data.key === placeKey(place);
  const placeName = useMemo(() => (place.region ? `${place.name}, ${place.region.split(', ')[0]}` : place.name), [place]);
  const summary = useMemo(() => (fresh ? summarize(data.days, units) : ''), [fresh, data, units]);

  // WCAG 2.4.2: the tab title reflects the current content.
  useEffect(() => {
    document.title = fresh ? `${temp(data.current.temp, units)} in ${place.name} · Skyline Weather` : 'Skyline Weather';
  }, [fresh, data, units, place.name]);

  // WCAG 4.1.3: announce status changes that happen without moving focus.
  const announcement = !fresh
    ? (status === 'error' ? '' : 'Loading forecast')
    : status === 'success' ? `Forecast for ${placeName} loaded. ${temp(data.current.temp, units)}, ${describeCode(data.current.code, data.current.isDay).label}.` : '';

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to forecast</a>
      <header className="topbar">
        <h1 className="brand">Skyline</h1>
        <SearchBox onSelect={setPlace} />
        <button type="button" className="ghost" onClick={locate}>Use my location</button>
        <div className="seg" role="group" aria-label="Temperature units">
          {['metric', 'imperial'].map((u) => (
            <button key={u} type="button" aria-pressed={units === u} onClick={() => setUnits(u)}>
              <span aria-hidden="true">{u === 'metric' ? '°C' : '°F'}</span>
              <span className="visually-hidden">{u === 'metric' ? 'Celsius' : 'Fahrenheit'}</span>
            </button>
          ))}
        </div>
        <label className="theme">
          <span className="visually-hidden">Colour theme</span>
          <select value={safeTheme} onChange={(e) => setTheme(e.target.value)}>
            <option value="auto">Auto theme</option>
            <option value="light">Light theme</option>
            <option value="dark">Dark theme</option>
          </select>
        </label>
      </header>

      <Favorites place={place} favorites={favorites} onSelect={setPlace} onToggle={toggleFavorite} />

      {!online && <p className="notice" role="status">You’re offline. Showing the last saved forecast; it will refresh when you reconnect.</p>}
      {geoError && <p className="notice" role="alert">{geoError}</p>}
      <div className="visually-hidden" role="status" aria-live="polite">{announcement}</div>

      <main id="main" tabIndex={-1}>
        {!fresh && status !== 'error' && <Skeleton />}
        {status === 'error' && !fresh && <ErrorPanel error={error} onRetry={reload} />}
        {fresh && (
          <>
            {status === 'error' && (
              <p className="notice" role="alert">
                Couldn’t refresh ({error.message}) Showing data from {ago(data.fetchedAt)}. <button type="button" className="link" onClick={reload}>Retry</button>
              </p>
            )}
            <Current data={data.current} today={data.days[0]} units={units} placeName={placeName} summary={summary} />
            <Suspense fallback={<><div className="sk sk-chart" aria-hidden="true" /><div className="sk sk-list" aria-hidden="true" /></>}>
              <HourlyChart hours={data.hours} units={units} />
              <Daily days={data.days} units={units} />
            </Suspense>
          </>
        )}
      </main>

      {fresh && (
        <footer className="foot">
          <UpdatedAgo at={data.fetchedAt} />
          <button type="button" className="link" onClick={reload} disabled={isRefreshing}>
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <span>Data: <a href="https://open-meteo.com/">Open-Meteo</a></span>
        </footer>
      )}
    </div>
  );
}
