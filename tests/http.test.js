import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getJson, ApiError, clearCache } from '../src/api/http.js';

const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const fail = (status, body = {}) => ({ ok: false, status, json: async () => body });

beforeEach(() => { clearCache(); vi.restoreAllMocks(); });

describe('getJson', () => {
  it('returns parsed JSON on success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ a: 1 })));
    expect(await getJson('https://x.test/a')).toEqual({ a: 1 });
  });

  it('does not retry 4xx errors and surfaces the API reason', async () => {
    const f = vi.fn().mockResolvedValue(fail(400, { reason: 'Latitude must be in range' }));
    vi.stubGlobal('fetch', f);
    await expect(getJson('https://x.test/b')).rejects.toMatchObject({ kind: 'http', status: 400, message: 'Latitude must be in range' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('retries 5xx then succeeds', async () => {
    const f = vi.fn().mockResolvedValueOnce(fail(503)).mockResolvedValueOnce(ok({ fine: true }));
    vi.stubGlobal('fetch', f);
    expect(await getJson('https://x.test/c')).toEqual({ fine: true });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('classifies network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(getJson('https://x.test/d', { retries: 0 })).rejects.toMatchObject({ kind: 'network' });
  });

  it('classifies unreadable bodies as parse errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new SyntaxError(); } }));
    await expect(getJson('https://x.test/e', { retries: 0 })).rejects.toBeInstanceOf(ApiError);
  });

  it('serves repeat requests from cache within the TTL, unless forced', async () => {
    const f = vi.fn().mockResolvedValue(ok({ n: 1 }));
    vi.stubGlobal('fetch', f);
    await getJson('https://x.test/f', { ttlMs: 1000 });
    await getJson('https://x.test/f', { ttlMs: 1000 });
    expect(f).toHaveBeenCalledTimes(1);
    await getJson('https://x.test/f', { ttlMs: 1000, force: true });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('propagates caller aborts as AbortError (not ApiError)', async () => {
    vi.stubGlobal('fetch', vi.fn((_u, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new DOMException('x', 'AbortError'))))));
    const ctrl = new AbortController();
    const p = getJson('https://x.test/g', { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });
});
