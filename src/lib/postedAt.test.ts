import { describe, expect, it } from 'vitest';
import { isRecentlyPosted, normalizePostedAt } from './postedAt';

describe('source publication time', () => {
  const now = new Date('2026-12-08T20:00:00Z');

  it('includes the 24-hour boundary and excludes older, future and unknown dates', () => {
    expect(isRecentlyPosted('2026-12-07T20:00:00Z', now)).toBe(true);
    expect(isRecentlyPosted('2026-12-07T19:59:59.999Z', now)).toBe(false);
    expect(isRecentlyPosted('2026-12-08T20:00:00.001Z', now)).toBe(false);
    expect(isRecentlyPosted(null, now)).toBe(false);
  });

  it('requires an explicit timezone and preserves the instant from the source', () => {
    expect(normalizePostedAt('2026-12-08')).toBeNull();
    expect(normalizePostedAt('2026-12-08T19:00:00')).toBeNull();
    expect(normalizePostedAt('2026-12-08T14:00:00-05:00')).toBe('2026-12-08T19:00:00.000Z');
  });
});
