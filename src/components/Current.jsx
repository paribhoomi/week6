import { memo } from 'react';
import { describeCode } from '../utils/weatherCodes.js';
import { temp, speed, timeOnly, uvLabel, compass } from '../utils/format.js';

function Current({ data, today, units, placeName, summary }) {
  const { label, icon } = describeCode(data.code, data.isDay);
  const dir = compass(data.windDir);
  const facts = [
    ['Feels like', temp(data.feelsLike, units)],
    ['Humidity', `${data.humidity}%`],
    ['Wind', `${speed(data.wind, units)}${dir ? ` from ${dir}` : ''}`],
    ['Rain chance', `${today.rainChance ?? 0}%`],
    ['UV index', `${Math.round(today.uv ?? 0)} · ${uvLabel(today.uv)}`],
    ['Sunrise / sunset', `${timeOnly(today.sunrise)} / ${timeOnly(today.sunset)}`],
  ];
  return (
    <section className="current" aria-labelledby="place-heading">
      <div>
        <h2 id="place-heading">Current weather in {placeName}</h2>
        <p className="temp-big">
          <span className="visually-hidden">{temp(data.temp, units)}, {label}</span>
          <span aria-hidden="true">{temp(data.temp, units)}</span>
        </p>
        <p className="condition"><span aria-hidden="true">{icon}</span> {label}</p>
        {summary && <p className="summary">{summary}</p>}
      </div>
      <dl className="facts">
        {facts.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </section>
  );
}

// memo: skips re-rendering when App re-renders for unrelated reasons (refresh state, geo notice, online status).
export default memo(Current);
