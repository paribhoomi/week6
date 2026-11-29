import { describe, it, expect } from 'vitest';
import { normalizeForecast } from '../src/api/weather.js';
import { describeCode } from '../src/utils/weatherCodes.js';
import { temp, toF } from '../src/utils/format.js';

const raw = {
  timezone: 'Europe/London',
  current: { time: '2026-11-20T10:15', temperature_2m: 8.2, apparent_temperature: 6, relative_humidity_2m: 80, precipitation: 0, weather_code: 3, wind_speed_10m: 14, is_day: 1 },
  hourly: {
    time: Array.from({ length: 48 }, (_, i) => `2026-11-${20 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`),
    temperature_2m: Array.from({ length: 48 }, (_, i) => i),
    precipitation_probability: Array(48).fill(10),
    weather_code: Array(48).fill(1),
  },
  daily: { time: ['2026-11-20'], weather_code: [3], temperature_2m_max: [9], temperature_2m_min: [4], precipitation_probability_max: [20], sunrise: ['2026-11-20T07:20'], sunset: ['2026-11-20T16:05'], uv_index_max: [1] },
};

describe('normalizeForecast', () => {
  it('starts hourly data at the current hour and limits it to 24 rows', () => {
    const f = normalizeForecast(raw, 'k');
    expect(f.hours).toHaveLength(24);
    expect(f.hours[0].time).toBe('2026-11-20T10:00');
    expect(f.hours[0].temp).toBe(10);
  });
  it('maps current + daily fields', () => {
    const f = normalizeForecast(raw, 'k');
    expect(f.current).toMatchObject({ temp: 8.2, isDay: true, wind: 14 });
    expect(f.days[0]).toMatchObject({ max: 9, min: 4, rainChance: 20 });
  });
  it('throws a parse ApiError on malformed payloads', () => {
    expect(() => normalizeForecast({}, 'k')).toThrow(/unexpected response/);
  });
});

describe('helpers', () => {
  it('describes weather codes with day/night icons', () => {
    expect(describeCode(0, true).icon).toBe('☀️');
    expect(describeCode(0, false).icon).toBe('🌙');
    expect(describeCode(999).label).toBe('Unknown');
  });
  it('converts temperatures', () => {
    expect(toF(100)).toBe(212);
    expect(temp(21.6, 'metric')).toBe('22°');
    expect(temp(0, 'imperial')).toBe('32°');
    expect(temp(undefined, 'metric')).toBe('–');
  });
});
