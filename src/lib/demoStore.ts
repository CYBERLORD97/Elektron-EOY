import type { Category, EventSettings, Nominee, VotingCodeRecord } from './types';
import { fnvHash, generateRawCode } from './codes';

/**
 * DEMO MODE store.
 *
 * When no Supabase project is configured, the app runs against this
 * browser-local store so organisers can rehearse the entire event flow
 * (browse → vote → leaderboard → admin) before go-live. The data model,
 * hashing and validation rules mirror production exactly; only the
 * persistence layer differs. Nothing here is shipped as "real" data —
 * connecting Supabase (see README) swaps this store for Postgres.
 */

export interface DemoVote {
  id: string;
  nominee_id: string;
  voting_code_id: string;
  created_at: string;
}

export interface DemoCode extends VotingCodeRecord {
  code_hash: string;
}

export interface DemoDB {
  settings: EventSettings;
  nominees: Nominee[];
  votes: DemoVote[];
  codes: DemoCode[];
  /** Raw seeded demo codes, kept ONLY so demo mode can display test codes. */
  demoRawCodes: string[];
}

const KEY = 'grand-affair-demo-db-v1';
const EVENT = 'grand-affair-db-changed';

const uid = () => crypto.randomUUID();
const nowISO = () => new Date().toISOString();

function seed(): DemoDB {
  const ts = nowISO();
  const settings: EventSettings = {
    id: uid(),
    event_name: 'The Grand Affair',
    event_tagline: 'An Evening of Excellence',
    event_date: '21 December 2026',
    event_venue: 'The Hall of Odin, Ikate, Elegushi',
    voting_status: 'open',
    voting_open_at: ts,
    voting_close_at: null,
    updated_at: ts,
  };

  // Two award categories: Best Dressed Male and Best Dressed Female.
  const byCategory: { category: Category; names: string[]; counts: number[] }[] = [
    {
      category: 'male',
      names: ['Male Nominee One', 'Male Nominee Two', 'Male Nominee Three', 'Male Nominee Four'],
      counts: [38, 29, 21, 14],
    },
    {
      category: 'female',
      names: ['Female Nominee One', 'Female Nominee Two', 'Female Nominee Three', 'Female Nominee Four'],
      counts: [44, 33, 26, 17],
    },
  ];
  const nominees: Nominee[] = byCategory.flatMap((g) =>
    g.names.map((n, i) => ({
      id: uid(),
      full_name: n,
      department: 'Department to be confirmed',
      category: g.category,
      photograph_url: null,
      is_active: true,
      display_order: i + 1,
      created_at: ts,
      updated_at: ts,
    })),
  );

  // Rehearsal seed: a believable spread of demo votes so the leaderboard
  // behaviour (ranking, ties, bars) can be inspected. Clearly demo data.
  const seedCounts = byCategory.flatMap((g) => g.counts);
  const votes: DemoVote[] = [];
  const codes: DemoCode[] = [];
  const demoRawCodes: string[] = [];

  nominees.forEach((nom, ni) => {
    for (let i = 0; i < seedCounts[ni]; i++) {
      const raw = generateRawCode();
      const code: DemoCode = {
        id: uid(),
        code_hash: fnvHash(raw),
        code_hint: raw.slice(0, 7),
        is_used: true,
        used_at: nowISO(),
        created_at: ts,
      };
      codes.push(code);
      votes.push({ id: uid(), nominee_id: nom.id, voting_code_id: code.id, created_at: nowISO() });
    }
  });

  // A handful of unused demo codes attendees/admins can test with.
  for (let i = 0; i < 12; i++) {
    const raw = generateRawCode();
    demoRawCodes.push(raw);
    codes.push({
      id: uid(),
      code_hash: fnvHash(raw),
      code_hint: raw.slice(0, 7),
      is_used: false,
      used_at: null,
      created_at: ts,
    });
  }

  return { settings, nominees, votes, codes, demoRawCodes };
}

let cache: DemoDB | null = null;

export function getDB(): DemoDB {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = JSON.parse(raw) as DemoDB;
      return cache;
    }
  } catch {
    /* corrupted storage — reseed below */
  }
  cache = seed();
  persist(cache);
  return cache;
}

function persist(db: DemoDB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* storage full (large photos) — keep in-memory copy alive */
  }
}

export function updateDB(mutator: (db: DemoDB) => void): DemoDB {
  const db = getDB();
  mutator(db);
  cache = db;
  persist(db);
  window.dispatchEvent(new CustomEvent(EVENT));
  return db;
}

export function subscribeDB(cb: () => void): () => void {
  const onCustom = () => cb();
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener(EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}

export function resetDB(): DemoDB {
  cache = seed();
  persist(cache);
  window.dispatchEvent(new CustomEvent(EVENT));
  return cache;
}

export const demoHelpers = { uid, nowISO };
