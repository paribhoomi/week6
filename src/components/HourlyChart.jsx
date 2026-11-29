import { memo, useMemo } from 'react';
import { temp, hourLabel, toF } from '../utils/format.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';

const BAR_MAX = 34; // px of chart height used by a 100 % rain chance

/**
 * Hand-rolled SVG chart: temperature line + chance-of-rain bars.
 * The drawing area is redefined for narrow screens, so it never needs horizontal scrolling.
 */
function HourlyChart({ hours, units }) {
  const narrow = useMediaQuery('(max-width: 540px)');
  const W = narrow ? 360 : 720;
  const H = narrow ? 170 : 190;
  const step = narrow ? 4 : 3; // label every 4 h on phones, every 3 h elsewhere
  const PAD = { l: narrow ? 20 : 24, r: narrow ? 20 : 24, t: 28, b: 34 };

  const geo = useMemo(() => {
    const vals = hours.map((h) => (units === 'imperial' ? toF(h.temp) : h.temp));
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const span = hi - lo || 1;
    const inner = W - PAD.l - PAD.r;
    const x = (i) => PAD.l + (i / (hours.length - 1)) * inner;
    const y = (v) => PAD.t + (1 - (v - lo) / span) * (H - PAD.t - PAD.b);
    const pts = hours.map((h, i) => [x(i), y(vals[i])]);
    const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
    const area = `${line} L${pts.at(-1)[0]},${H - PAD.b} L${pts[0][0]},${H - PAD.b} Z`;
    const barW = (inner / (hours.length - 1)) * 0.55;
    const bars = hours.map((h, i) => {
      const bh = ((h.rainChance ?? 0) / 100) * BAR_MAX;
      return { x: x(i) - barW / 2, y: H - PAD.b - bh, w: barW, h: bh };
    });
    return { pts, line, area, bars };
  }, [hours, units, W, H, PAD.l, PAD.r, PAD.t, PAD.b]);

  const temps = hours.map((h) => h.temp);
  const maxRain = Math.max(...hours.map((h) => h.rainChance ?? 0));
  const summary = `Temperature over the next 24 hours, from ${temp(Math.min(...temps), units)} to ${temp(Math.max(...temps), units)}. Highest chance of rain ${maxRain}%. A table of the values follows.`;

  return (
    <section aria-labelledby="hourly-heading">
      <h2 id="hourly-heading">Next 24 hours</h2>
      <div className="chart-box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="chart">
          <path d={geo.area} className="chart-area" />
          {geo.bars.map((b, i) => b.h > 0 && (
            <rect key={hours[i].time} x={b.x} y={b.y} width={b.w} height={b.h} rx="1.5" className="chart-bar" />
          ))}
          <path d={geo.line} className="chart-line" />
          {hours.map((h, i) => i % step === 0 && (
            <g key={h.time}>
              <circle cx={geo.pts[i][0]} cy={geo.pts[i][1]} r="3.5" className="chart-dot" />
              <text x={geo.pts[i][0]} y={geo.pts[i][1] - 10} textAnchor="middle" className="chart-val">{temp(h.temp, units)}</text>
              <text x={geo.pts[i][0]} y={H - 10} textAnchor="middle" className="chart-hour">{hourLabel(h.time)}</text>
            </g>
          ))}
        </svg>
      </div>
      <p className="chart-key" aria-hidden="true">
        <span className="key key-line" /> Temperature <span className="key key-bar" /> Chance of rain
      </p>
      {/* Text alternative for the chart (WCAG 1.1.1) that is also handy for everyone else. */}
      <details className="data-table">
        <summary>View hourly data as a table</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Hourly forecast table">
          <table>
            <caption className="visually-hidden">Hourly forecast for the next 24 hours</caption>
            <thead><tr><th scope="col">Time</th><th scope="col">Temperature</th><th scope="col">Rain chance</th></tr></thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h.time}><th scope="row">{hourLabel(h.time)}</th><td>{temp(h.temp, units)}</td><td>{h.rainChance ?? 0}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export default memo(HourlyChart);
