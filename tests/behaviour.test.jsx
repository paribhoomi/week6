// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';
import SearchBox from '../src/components/SearchBox.jsx';
import { clearCache } from '../src/api/http.js';
import { saveForecast, normalizeForecast } from '../src/api/weather.js';
import { forecastJson, urlRouter, okRes } from './fixtures.js';

beforeEach(() => { clearCache(); localStorage.clear(); });
afterEach(cleanup);

describe('SearchBox keyboard use', () => {
  it('debounces typing into a single request and selects with ↓ + Enter', async () => {
    const f = vi.fn(urlRouter()); vi.stubGlobal('fetch', f);
    const onSelect = vi.fn(); const user = userEvent.setup();
    render(<SearchBox onSelect={onSelect} />);
    const box = screen.getByRole('combobox');
    await user.type(box, 'Paris');
    await screen.findAllByRole('option');
    expect(f).toHaveBeenCalledTimes(1);
    await user.keyboard('{ArrowDown}');
    expect(box.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0].id);
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ name: 'Paris', region: 'Île-de-France, France' }));
  });

  it('Escape closes the list and tells screen readers when nothing matches', async () => {
    vi.stubGlobal('fetch', vi.fn(urlRouter({ geo: () => okRes({}) })));
    const user = userEvent.setup(); render(<SearchBox onSelect={() => {}} />);
    await user.type(screen.getByRole('combobox'), 'zzzz');
    expect((await screen.findAllByText(/No city matches/)).length).toBeGreaterThan(0);
    await user.keyboard('{Escape}');
    expect(screen.queryByText(/No city matches “zzzz”/, { selector: 'p' })).toBeNull();
  });
});

describe('App data flow', () => {
  it('shows the saved forecast instantly while the network request is still pending', async () => {
    saveForecast(normalizeForecast(forecastJson(), '51.5085,-0.1257'));
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {}))); // network never answers
    render(<App />);
    expect(await screen.findByText('7-day forecast')).toBeTruthy(); // visible without any network response
    expect(screen.getByRole('button', { name: /refreshing/i })).toBeTruthy();
  });

  it('recovers from an error with the retry button', async () => {
    let n = 0;
    vi.stubGlobal('fetch', vi.fn(urlRouter({ forecast: () => (++n === 1 ? { ok: false, status: 400, json: async () => ({ reason: 'Oops' }) } : okRes(forecastJson())) })));
    const user = userEvent.setup(); render(<App />);
    await screen.findByText('Oops');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByText('7-day forecast')).toBeTruthy());
  });

  it('toggling units does not trigger another network request', async () => {
    const f = vi.fn(urlRouter()); vi.stubGlobal('fetch', f);
    const user = userEvent.setup(); render(<App />);
    await screen.findByText('7-day forecast'); const calls = f.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Fahrenheit' }));
    expect(screen.getAllByText('49°').length).toBeGreaterThan(0);
    expect(f.mock.calls.length).toBe(calls);
  });
});
