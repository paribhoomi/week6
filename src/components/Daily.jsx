import { memo } from 'react';
import { describeCode } from '../utils/weatherCodes.js';
import { temp, dayLabel, toF } from '../utils/format.js';

/**
 * Seven rows; each draws its low–high range as a bar positioned against the whole week's range.
 * The visual row is hidden from assistive tech and replaced by one full sentence, so a screen
 * reader hears "Today: Partly cloudy, high 12°, low 5°, 20% chance of rain" instead of loose numbers.
 */
function Daily({ days, units }) {
  const conv = (c) => (units === 'imperial' ? toF(c) : c);
  const lo = Math.min(...days.map((d) => conv(d.min)));
  const hi = Math.max(...days.map((d) => conv(d.max)));
  const span = hi - lo || 1;
  return (
    <section aria-labelledby="daily-heading">
      <h2 id="daily-heading">7-day forecast</h2>
      <ul className="days">
        {days.map((d, i) => {
          const { label, icon } = describeCode(d.code);
          const left = ((conv(d.min) - lo) / span) * 100;
          const width = ((conv(d.max) - conv(d.min)) / span) * 100;
          const name = dayLabel(d.date, i);
          return (
            <li key={d.date}>
              <span className="visually-hidden">
                {name}: {label}, high {temp(d.max, units)}, low {temp(d.min, units)}, {d.rainChance ?? 0}% chance of rain
              </span>
              <div className="day-row" aria-hidden="true">
                <span className="day-name">{name}</span>
                <span className="day-icon" title={label}>{icon}</span>
                <span className="day-rain">{d.rainChance ?? 0}%</span>
                <span className="day-min">{temp(d.min, units)}</span>
                <span className="range"><span style={{ left: `${left}%`, width: `${Math.max(width, 4)}%` }} /></span>
                <span className="day-max">{temp(d.max, units)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default memo(Daily);
