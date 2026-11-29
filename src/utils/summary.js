import { describeCode } from './weatherCodes.js';
import { temp, dayLabel } from './format.js';

const WET = 60; // % chance of rain we call "likely"

/** One plain-language sentence pair: today's picture + when rain is next likely. */
export function summarize(days, units) {
  if (!days?.length) return '';
  const today = days[0];
  const { label } = describeCode(today.code);
  const head = `Today: ${label}, high ${temp(today.max, units)}, low ${temp(today.min, units)}.`;
  const wet = days.findIndex((d) => (d.rainChance ?? 0) >= WET);
  if (wet === 0) return `${head} Rain is likely today (${today.rainChance}%).`;
  if (wet > 0) return `${head} Next likely rain: ${dayLabel(days[wet].date, wet)} (${days[wet].rainChance}%).`;
  return `${head} No significant rain expected this week.`;
}
