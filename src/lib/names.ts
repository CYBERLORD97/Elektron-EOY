/**
 * Voter-name utilities.
 *
 * Guests vote with their full name instead of a code. Identity for the
 * one-vote rule is the normalised name: trimmed, internal whitespace
 * collapsed, case-insensitive — so "Adaeze  Okafor", "adaeze okafor"
 * and " Adaeze Okafor " are all the same voter and can only vote once.
 */

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function nameKey(raw: string): string {
  return normalizeName(raw).toLowerCase();
}

/** A votable name is a full name: first + surname, letters/spaces/`.'-` only. */
export function isValidFullName(raw: string): boolean {
  const n = normalizeName(raw);
  if (n.length < 3 || n.length > 80) return false;
  if (!n.includes(' ')) return false;
  return /^[\p{L}][\p{L}\s.'-]*$/u.test(n);
}

/**
 * A written-in pick (Best Dressed Female / Male) may be a first name,
 * a surname, or a full name: one or more words of letters, 2-80
 * characters after normalisation. Short forms tally separately from
 * full names by design, so a pick only needs to be a plausible name.
 */
export function isValidPickName(raw: string): boolean {
  const n = normalizeName(raw);
  if (n.length < 2 || n.length > 80) return false;
  return /^[\p{L}][\p{L}\s.'-]*$/u.test(n);
}
