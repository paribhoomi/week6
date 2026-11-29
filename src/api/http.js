/**
 * Thin fetch wrapper. Every network concern lives here so components never
 * deal with raw Response objects:
 *   - timeout (AbortController)       - caller-driven cancellation
 *   - classified errors (ApiError)    - retry with backoff for transient faults
 *   - in-memory TTL cache
 */

export class ApiError extends Error {
  /** @param {'network'|'timeout'|'http'|'parse'|'api'} kind */
  constructor(message, { kind, status } = {}) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
  /** Transient failures are worth retrying; client errors (4xx) are not. */
  get retryable() {
    return this.kind === 'network' || this.kind === 'timeout' || (this.kind === 'http' && this.status >= 500);
  }
}

const cache = new Map(); // url -> { expires, data }
export const clearCache = () => cache.clear();

const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(abortError()); }, { once: true });
  });

const abortError = () => new DOMException('Request aborted', 'AbortError');

async function attempt(url, { signal, timeoutMs }) {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const onCallerAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onCallerAbort, { once: true });

  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) {
      // Open-Meteo returns { error: true, reason: "..." } on 400s.
      let reason = '';
      try { reason = (await res.json()).reason ?? ''; } catch { /* body not JSON */ }
      throw new ApiError(reason || `Server responded with ${res.status}`, { kind: 'http', status: res.status });
    }
    try {
      return await res.json();
    } catch {
      throw new ApiError('The server returned data we could not read.', { kind: 'parse' });
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') {
      if (timedOut) throw new ApiError('The request took too long.', { kind: 'timeout' });
      throw err; // caller cancelled: let it propagate untouched
    }
    throw new ApiError('Could not reach the weather service. Check your connection.', { kind: 'network' });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }
}

/**
 * GET JSON with retry + cache.
 * @param {string} url
 * @param {{signal?: AbortSignal, timeoutMs?: number, retries?: number, ttlMs?: number, force?: boolean}} opts
 */
export async function getJson(url, { signal, timeoutMs = 8000, retries = 2, ttlMs = 0, force = false } = {}) {
  if (ttlMs && !force) {
    const hit = cache.get(url);
    if (hit && hit.expires > Date.now()) return hit.data;
  }
  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      const data = await attempt(url, { signal, timeoutMs });
      if (ttlMs) cache.set(url, { expires: Date.now() + ttlMs, data });
      return data;
    } catch (err) {
      lastError = err;
      if (!(err instanceof ApiError) || !err.retryable || i === retries) throw err;
      await sleep(400 * 2 ** i, signal); // 400ms, 800ms, ...
    }
  }
  throw lastError;
}
