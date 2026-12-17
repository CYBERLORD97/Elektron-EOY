/**
 * Voting-code utilities.
 *
 * Raw codes are NEVER stored. Only a SHA-256 hash of the normalised code
 * is persisted (in demo mode in localStorage, in production in Postgres),
 * together with a short hint (the GA- prefix segment) so administrators
 * can recognise a code without ever exposing the full secret.
 *
 * Format: GA-XXXXXX-XXXX  (unambiguous alphabet, no 0/O/1/I/L)
 */

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomSegment(len: number): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export function generateRawCode(): string {
  return `GA-${randomSegment(6)}-${randomSegment(4)}`;
}

export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function codeHint(raw: string): string {
  const n = normalizeCode(raw);
  // Keep "GA-XXXX" — enough to identify, never enough to guess the rest.
  return n.slice(0, 7);
}

export async function hashCode(raw: string): Promise<string> {
  const data = new TextEncoder().encode(normalizeCode(raw));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Synchronous fallback hash for the demo store's seeding path. */
export function fnvHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 31) >>> 0;
  }
  return `demo-${h1.toString(16)}-${h2.toString(16)}`;
}

export function isPlausibleCode(raw: string): boolean {
  return /^GA-[A-Z0-9]{4,8}(-[A-Z0-9]{2,6})?$/.test(normalizeCode(raw));
}
