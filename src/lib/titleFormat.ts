/**
 * Canonical listing-title formatting across Launchpad.
 *
 * Some source titles arrive with a trailing placeholder term in parentheses,
 * e.g. "Quantitative Research Intern (N/A)" or "... Intern (Unknown)". A
 * season/term/year that is unknown, null, undefined, or empty must never be
 * shown as a title suffix.
 *
 * cleanTitle removes a single trailing parenthetical group when its contents
 * are only placeholder/empty tokens (N/A, Unknown, null, undefined, blank, or
 * combinations/separators of those), then collapses the whitespace left behind.
 * A parenthetical with real content (e.g. "(Summer 2026)") is preserved.
 *
 * Display-only: this never changes stored data, the data source, or sync logic.
 */

const PLACEHOLDER_TOKENS = new Set(['n/a', 'na', 'unknown', 'null', 'undefined', 'none', 'tbd', '']);

/** True when a parenthetical's inner text carries no real season/term/year. */
function isPlaceholderGroup(inner: string): boolean {
  // Separate groups (comma, pipe, ampersand, slash, dashes, middle dot) are each
  // checked whole, so "N/A" is matched as one token rather than split into "n"/"a".
  const tokens = inner
    .split(/[,|&\u00b7\u2013\u2014]|\s+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return true; // "()" or "(  )"
  return tokens.every((t) => PLACEHOLDER_TOKENS.has(t));
}

export function cleanTitle(raw: string | null | undefined): string {
  if (!raw) return '';
  let title = String(raw);

  // Repeatedly strip a trailing placeholder parenthetical, e.g. "Intern (N/A) (Unknown)".
  // Only the final group is considered each pass, so interior real text is untouched.
  for (;;) {
    const match = title.match(/\s*\(([^()]*)\)\s*$/);
    if (!match || !isPlaceholderGroup(match[1])) break;
    title = title.slice(0, match.index).trimEnd();
  }

  // Collapse any runs of whitespace introduced by stripping, and trim the ends.
  return title.replace(/\s+/g, ' ').trim();
}
