// Shared fake Open-Meteo payloads for component tests.
export function forecastJson() {
  const times = Array.from({ length: 168 }, (_, i) => `2026-11-${20 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`);
  const days = Array.from({ length: 7 }, (_, i) => `2026-11-${20 + i}`);
  return {
    timezone: 'Europe/London',
    current: { time: '2026-11-20T10:15', temperature_2m: 9.4, apparent_temperature: 7.1, relative_humidity_2m: 78, precipitation: 0, weather_code: 2, wind_speed_10m: 14.2, is_day: 1 },
    hourly: { time: times, temperature_2m: times.map((_, i) => 6 + (i % 24) / 4), precipitation_probability: times.map(() => 20), weather_code: times.map(() => 2) },
    daily: {
      time: days, weather_code: [2, 3, 61, 61, 3, 1, 0], temperature_2m_max: [12, 11, 10, 9, 10, 12, 13], temperature_2m_min: [5, 6, 6, 4, 3, 4, 6],
      precipitation_probability_max: [20, 30, 80, 70, 25, 10, 5], sunrise: days.map((d) => `${d}T07:20`), sunset: days.map((d) => `${d}T16:05`), uv_index_max: days.map(() => 1),
    },
  };
}
export const geoJson = { results: [{ id: 1, name: 'Paris', admin1: 'Île-de-France', country: 'France', latitude: 48.85, longitude: 2.35 }, { id: 2, name: 'Paris', admin1: 'Texas', country: 'United States', latitude: 33.66, longitude: -95.55 }] };
export const okRes = (body) => ({ ok: true, status: 200, json: async () => body });
export const urlRouter = ({ forecast = () => okRes(forecastJson()), geo = () => okRes(geoJson) } = {}) =>
  (url) => Promise.resolve(String(url).includes('geocoding') ? geo(url) : forecast(url));
