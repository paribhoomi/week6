import { getJson, ApiError } from './http.js';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

/** Search cities by name. Returns [] (not an error) when nothing matches. */
export async function searchPlaces(query, { signal } = {}) {
  const params = new URLSearchParams({ name: query.trim(), count: '6', language: 'en', format: 'json' });
  const json = await getJson(`${GEO_URL}?${params}`, { signal, ttlMs: 60 * 60 * 1000 });
  return (json.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    region: [r.admin1, r.country].filter(Boolean).join(', '),
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

/**
 * Fetch a 7-day forecast. Always requested in metric units; unit conversion is
 * done client-side so toggling °C/°F never costs a network call.
 */
export async function getForecast({ latitude, longitude }, { signal, force = false } = {}) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max',
    timezone: 'auto',
    forecast_days: '7',
  });
  const json = await getJson(`${FORECAST_URL}?${params}`, { signal, ttlMs: 5 * 60 * 1000, force });
  const forecast = normalizeForecast(json, `${latitude},${longitude}`);
  saveForecast(forecast);
  return forecast;
}

// ---- Persisted copy (localStorage) -------------------------------------------------------------
// Lets a returning visitor see the last forecast instantly while a fresh one loads.
const SAVED_PREFIX = 'skyline.forecast.';
const SAVED_MAX_AGE = 6 * 60 * 60 * 1000; // 6 h: older than this is more misleading than helpful

export function saveForecast(forecast) {
  try { localStorage.setItem(SAVED_PREFIX + forecast.key, JSON.stringify(forecast)); } catch { /* quota / private mode */ }
}

export function readSavedForecast({ latitude, longitude }) {
  try {
    const raw = localStorage.getItem(`${SAVED_PREFIX}${latitude},${longitude}`);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return saved?.days && Date.now() - saved.fetchedAt < SAVED_MAX_AGE ? saved : null;
  } catch {
    return null;
  }
}

/** Turn Open-Meteo's column-oriented arrays into row-oriented objects the UI can map over. */
export function normalizeForecast(json, key) {
  if (!json?.current || !json?.hourly?.time || !json?.daily?.time) {
    throw new ApiError('The weather service returned an unexpected response.', { kind: 'parse' });
  }
  const { current, hourly, daily } = json;

  // Hourly rows from the current hour onward, next 24 only.
  const startIdx = Math.max(0, hourly.time.findIndex((t) => t >= current.time.slice(0, 13) + ':00'));
  const hours = hourly.time.slice(startIdx, startIdx + 24).map((time, i) => ({
    time,
    temp: hourly.temperature_2m[startIdx + i],
    rainChance: hourly.precipitation_probability[startIdx + i],
    code: hourly.weather_code[startIdx + i],
  }));

  const days = daily.time.map((date, i) => ({
    date,
    code: daily.weather_code[i],
    max: daily.temperature_2m_max[i],
    min: daily.temperature_2m_min[i],
    rainChance: daily.precipitation_probability_max[i],
    sunrise: daily.sunrise[i],
    sunset: daily.sunset[i],
    uv: daily.uv_index_max[i],
  }));

  return {
    key,
    fetchedAt: Date.now(),
    timezone: json.timezone,
    current: {
      time: current.time,
      temp: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      precipitation: current.precipitation,
      wind: current.wind_speed_10m,
      code: current.weather_code,
      isDay: current.is_day === 1,
    },
    hours,
    days,
  };
}
