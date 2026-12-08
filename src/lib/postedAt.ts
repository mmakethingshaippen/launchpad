export const POSTING_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Date-only and timezone-free values cannot establish a rolling 24-hour window. */
export function normalizePostedAt(value: string | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

export function isRecentlyPosted(value: string | null | undefined, now: Date = new Date()): boolean {
  const timestamp = value ? Date.parse(value) : NaN;
  const age = now.getTime() - timestamp;
  return age >= 0 && age <= POSTING_WINDOW_MS;
}
