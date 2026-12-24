/**
 * A `fetch` wrapper for the Supabase service client used by the sync job.
 *
 * The scheduled sync (scripts/sync-all-sources.ts) makes thousands of PostgREST
 * calls per run. A single transient blip — a dropped connection, a brief 5xx, or
 * a statement timeout from the database — otherwise throws or returns an error
 * row, which the stage-health logic (correctly) treats as a fatal write/read
 * failure and exits the whole GitHub Actions job with code 1. Those failures are
 * intermittent and recover on a second try within the same run.
 *
 * This retries only cases that are safe to repeat:
 *   - a thrown network/abort-less error (connection reset, DNS, TLS, socket hang-up)
 *   - HTTP 408, 425, 429, and 5xx responses
 * A 4xx (other than 408/425/429) is a real answer from PostgREST and is never
 * retried. The caller's own AbortSignal is honoured: an aborted request is not
 * retried. PostgREST mutations are idempotent here (upserts keyed by a unique
 * constraint, updates filtered by id), so repeating a request cannot double-write.
 *
 * A persistent outage still fails after the final attempt, so a genuine database
 * problem is reported rather than hidden.
 */

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504, 520, 521, 522, 523, 524]);
const DEFAULT_DELAYS_MS = process.env.VITEST ? [5, 5, 5] : [500, 1500, 4000];

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** True when the request was cancelled by the caller, which must not be retried. */
function isAbort(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

export interface DbFetchRetryOptions {
  /** Backoff delays between attempts. One entry per retry; its length is the retry count. */
  delaysMs?: number[];
  /** Called once per retry, for run logs. */
  onRetry?: (info: { attempt: number; reason: string; url: string }) => void;
  fetchImpl?: typeof fetch;
}

/** Short, log-safe description of the target (method + path only, never query values or body). */
function describe(input: RequestInfo | URL, init?: RequestInit): string {
  const method = (init?.method ?? 'GET').toUpperCase();
  let path = '';
  try {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
    path = new URL(raw).pathname;
  } catch {
    path = '';
  }
  return `${method} ${path}`;
}

export function createRetryingFetch(options: DbFetchRetryOptions = {}): typeof fetch {
  const delays = options.delaysMs ?? DEFAULT_DELAYS_MS;
  const base = options.fetchImpl ?? fetch;

  return (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= delays.length; attempt++) {
      try {
        const res = await base(input, init);
        if (!RETRYABLE_STATUS.has(res.status) || attempt === delays.length) return res;
        // Discard the retryable body so the connection can be reused.
        await res.body?.cancel().catch(() => undefined);
        options.onRetry?.({ attempt: attempt + 1, reason: `HTTP ${res.status}`, url: describe(input, init) });
      } catch (error) {
        lastError = error;
        // A caller-initiated cancellation or the final attempt is not retried.
        if (isAbort(error) || attempt === delays.length) throw error;
        options.onRetry?.({ attempt: attempt + 1, reason: error instanceof Error ? error.name : 'network error', url: describe(input, init) });
      }
      await wait(delays[attempt]);
    }
    // Unreachable: the loop returns or throws on the final attempt.
    throw lastError ?? new Error('db fetch retry exhausted');
  }) as typeof fetch;
}
