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
