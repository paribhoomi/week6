// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { useState } from 'react';
import { render, cleanup, act } from '@testing-library/react';

// Spy on helpers that each component calls once per render, so "calls" == "renders".
vi.mock('../src/utils/weatherCodes.js', async (orig) => { const m = await orig(); return { ...m, describeCode: vi.fn(m.describeCode) }; });
vi.mock('../src/utils/format.js', async (orig) => { const m = await orig(); return { ...m, hourLabel: vi.fn(m.hourLabel) }; });

import { describeCode } from '../src/utils/weatherCodes.js';
import { hourLabel } from '../src/utils/format.js';
import Current from '../src/components/Current.jsx';
import Daily from '../src/components/Daily.jsx';
import HourlyChart from '../src/components/HourlyChart.jsx';
import { normalizeForecast } from '../src/api/weather.js';
import { forecastJson } from './fixtures.js';

afterEach(cleanup);
const data = normalizeForecast(forecastJson(), 'k');

/** Stands in for <App/> re-rendering for a reason unrelated to the forecast (e.g. isRefreshing flips). */
function Parent({ trigger, units = 'metric' }) {
  const [, set] = useState(0);
  trigger.fn = () => set((n) => n + 1);
  return (
    <>
      <Current data={data.current} today={data.days[0]} units={units} placeName="London" />
      <HourlyChart hours={data.hours} units={units} />
      <Daily days={data.days} units={units} />
    </>
  );
}

describe('render performance', () => {
  it('memoised sections skip rendering when the parent re-renders with unchanged props', () => {
    const trigger = {};
    render(<Parent trigger={trigger} />);
    const before = { code: describeCode.mock.calls.length, hour: hourLabel.mock.calls.length };
    expect(before.code).toBe(8);  // mount: Current (1) + Daily (7 days)
    for (let i = 0; i < 5; i++) act(() => trigger.fn());
    expect(describeCode.mock.calls.length - before.code).toBe(0); // no Current/Daily re-render
    expect(hourLabel.mock.calls.length - before.hour).toBe(0);    // no HourlyChart re-render
  });

  it('sections do re-render when their props really change (units)', () => {
    const trigger = {};
    const { rerender } = render(<Parent trigger={trigger} units="metric" />);
    const before = describeCode.mock.calls.length;
    rerender(<Parent trigger={trigger} units="imperial" />);
    expect(describeCode.mock.calls.length - before).toBe(8);
  });
});
