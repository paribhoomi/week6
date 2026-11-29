export const toF = (c) => (c * 9) / 5 + 32;
export const toMph = (kmh) => kmh / 1.609344;

/** Format a Celsius value in the chosen unit, e.g. "21°". */
export function temp(celsius, units) {
  if (celsius == null || Number.isNaN(celsius)) return '–';
  return `${Math.round(units === 'imperial' ? toF(celsius) : celsius)}°`;
}
export function speed(kmh, units) {
  return units === 'imperial' ? `${Math.round(toMph(kmh))} mph` : `${Math.round(kmh)} km/h`;
}

// Open-Meteo returns local ISO strings (no offset) because we pass timezone=auto.
// Parsing "YYYY-MM-DDTHH:mm" as UTC and formatting in UTC avoids shifting to the *viewer's* zone.
const utc = (iso) => new Date(iso.length === 10 ? `${iso}T00:00Z` : `${iso}Z`);
export const hourLabel = (iso) => utc(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
export const dayLabel = (iso, i) =>
  i === 0 ? 'Today' : utc(iso).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
export const timeOnly = hourLabel;

/** "5 min ago", "2 h ago", "3 d ago". */
export function ago(ms) {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
}

/** WHO UV categories, so the number is never the only signal. */
export function uvLabel(uv) {
  const u = Math.round(uv ?? 0);
  return u < 3 ? 'Low' : u < 6 ? 'Moderate' : u < 8 ? 'High' : u < 11 ? 'Very high' : 'Extreme';
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
/** Wind direction in degrees (where the wind blows *from*) -> "SW". Empty string when unknown. */
export function compass(deg) {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return '';
  return POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}
