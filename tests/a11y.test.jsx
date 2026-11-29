// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import axe from 'axe-core';
import App from '../src/App.jsx';
import { clearCache } from '../src/api/http.js';
import { urlRouter } from './fixtures.js';

beforeEach(() => { clearCache(); localStorage.clear(); vi.stubGlobal('fetch', vi.fn(urlRouter())); });
afterEach(cleanup);

// jsdom has no layout engine, so colour contrast is checked in the real-browser audit instead.
const audit = (node) => axe.run(node, { rules: { 'color-contrast': { enabled: false } }, runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });

describe('accessibility', () => {
  it('has no axe violations once the forecast is shown', async () => {
    const { container } = render(<App />);
    await screen.findByText('7-day forecast');
    const { violations } = await audit(container);
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  it('has no axe violations with the search suggestions open', async () => {
    const { container } = render(<App />);
    await screen.findByText('7-day forecast');
    const { default: userEvent } = await import('@testing-library/user-event');
    await userEvent.type(
      screen.getByRole('combobox', { name: /search for a city/i }),
      'Par'
    );
    await screen.findAllByRole('option');
    const { violations } = await audit(container);
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  it('provides landmarks, one h1, a skip link and a descriptive title', async () => {
    render(<App />);
    await screen.findByText('7-day forecast');
    expect(screen.getByRole('banner')).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
    expect(screen.getByRole('search')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: /skip to forecast/i }).getAttribute('href')).toBe('#main');
    expect(document.title).toMatch(/9° in London/);
  });

  it('gives each forecast day one complete spoken sentence', async () => {
    render(<App />);
    await screen.findByText('7-day forecast');
    expect(screen.getByText(/Today: Partly cloudy, high 12°, low 5°, 20% chance of rain/)).toBeTruthy();
  });

  it('offers the chart data as a real table with column and row headers', async () => {
    render(<App />);
    await screen.findByText('View hourly data as a table');
    const table = screen.getByRole('table', { hidden: true });
    expect(within(table).getAllByRole('columnheader', { hidden: true })).toHaveLength(3);
    expect(within(table).getAllByRole('rowheader', { hidden: true })).toHaveLength(24);
  });

  it('announces loading and completion in a polite live region', async () => {
    render(<App />);
    const regions = screen.getAllByRole('status');
    expect(regions.some((r) => r.textContent === 'Loading forecast')).toBe(true);
    await screen.findByText('7-day forecast');
    expect(regions.some((r) => /Forecast for London.*loaded/.test(r.textContent))).toBe(true);
  });

  it('error state is announced as an alert and keeps a heading structure', async () => {
    vi.stubGlobal('fetch', vi.fn(urlRouter({ forecast: () => ({ ok: false, status: 400, json: async () => ({ reason: 'Bad request' }) }) })));
    const { container } = render(<App />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/Bad request/);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const { violations } = await audit(container);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
