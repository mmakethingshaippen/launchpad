// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { createRetryingFetch } from './dbFetchRetry';

const ok = (status = 200) => new Response('[]', { status, headers: { 'content-type': 'application/json' } });

describe('createRetryingFetch', () => {
  it('returns a 2xx response on the first try without retrying', async () => {
    const base = vi.fn(async () => ok(200)) as unknown as typeof fetch;
    const retry = createRetryingFetch({ fetchImpl: base });
    const res = await retry('https://db.test/rest/v1/roles');
    expect(res.status).toBe(200);
    expect(base).toHaveBeenCalledTimes(1);
  });

  it('retries a transient 503 and succeeds', async () => {
    let n = 0;
    const base = vi.fn(async () => (++n < 3 ? ok(503) : ok(201))) as unknown as typeof fetch;
    const retry = createRetryingFetch({ fetchImpl: base, delaysMs: [1, 1, 1] });
    const res = await retry('https://db.test/rest/v1/roles', { method: 'POST' });
    expect(res.status).toBe(201);
    expect(base).toHaveBeenCalledTimes(3);
  });

  it('retries a thrown network error and succeeds', async () => {
    let n = 0;
    const base = vi.fn(async () => {
      if (++n < 2) throw new TypeError('fetch failed');
      return ok(200);
    }) as unknown as typeof fetch;
    const retry = createRetryingFetch({ fetchImpl: base, delaysMs: [1, 1, 1] });
    const res = await retry('https://db.test/rest/v1/roles');
    expect(res.status).toBe(200);
    expect(base).toHaveBeenCalledTimes(2);
  });

  it('does not retry a 4xx real answer', async () => {
    const base = vi.fn(async () => ok(404)) as unknown as typeof fetch;
    const retry = createRetryingFetch({ fetchImpl: base, delaysMs: [1, 1, 1] });
    const res = await retry('https://db.test/rest/v1/roles');
    expect(res.status).toBe(404);
    expect(base).toHaveBeenCalledTimes(1);
  });

  it('does not retry a caller-initiated abort', async () => {
    const base = vi.fn(async () => {
      const e = new Error('aborted');
      e.name = 'AbortError';
      throw e;
    }) as unknown as typeof fetch;
    const retry = createRetryingFetch({ fetchImpl: base, delaysMs: [1, 1, 1] });
    await expect(retry('https://db.test/rest/v1/roles')).rejects.toThrow('aborted');
    expect(base).toHaveBeenCalledTimes(1);
  });

  it('gives up after the last attempt and returns the final transient response', async () => {
    const base = vi.fn(async () => ok(502)) as unknown as typeof fetch;
    const onRetry = vi.fn();
    const retry = createRetryingFetch({ fetchImpl: base, delaysMs: [1, 1], onRetry });
    const res = await retry('https://db.test/rest/v1/roles');
    expect(res.status).toBe(502);
    expect(base).toHaveBeenCalledTimes(3); // initial + 2 retries
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it('propagates the thrown error after exhausting retries', async () => {
    const base = vi.fn(async () => { throw new TypeError('fetch failed'); }) as unknown as typeof fetch;
    const retry = createRetryingFetch({ fetchImpl: base, delaysMs: [1, 1] });
    await expect(retry('https://db.test/rest/v1/roles')).rejects.toThrow('fetch failed');
    expect(base).toHaveBeenCalledTimes(3);
  });
});
