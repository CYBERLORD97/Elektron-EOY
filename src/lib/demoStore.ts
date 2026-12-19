import type { EventSettings, Nominee, NomineeCategory } from './types';
import { nameKey } from './names';

/**
 * DEMO MODE store.
 *
 * When no Supabase project is configured, the app runs against this
 * browser-local store so organisers can rehearse the entire event flow
 * (browse → vote by name → leaderboard → admin). The data model and
 * one-vote-per-name rule mirror production exactly; only persistence
 * differs. Nothing here is shipped as "real" data — connecting Supabase
 * (see README) swaps this store for Postgres.
 */

export interface DemoVote {
  id: string;
  nominee_id: string;
  voter_name: string; // display form, as entered (trimmed)
  voter_key: string; // normalised lowercase key — uniqueness enforced on this
  category: NomineeCategory; // category the vote was cast in (one vote per category)
  created_at: string;
}

export interface DemoDB {
  settings: EventSettings;
  nominees: Nominee[];
  votes: DemoVote[];
}

const KEY = 'grand-affair-demo-db-v3-names';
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

  const names = ['Nominee One', 'Nominee Two', 'Nominee Three', 'Nominee Four', 'Nominee Five', 'Nominee Six'];
  const nominees: Nominee[] = names.map((n, i) => ({
    id: uid(),
    full_name: n,
    department: '',
    category: (i % 2 === 0 ? 'female' : 'male') as NomineeCategory,
    photograph_url: `/mockups/nominee-${i + 1}.jpg`,
    is_active: true,
    display_order: i + 1,
    created_at: ts,
    updated_at: ts,
  }));

  // Rehearsal seed: a believable spread of demo votes (each under a unique
  // demo voter name) so leaderboard behaviour can be inspected.
  const seedCounts = [42, 31, 27, 18, 12, 8];
  const votes: DemoVote[] = [];
  let counter = 0;
  nominees.forEach((nom, ni) => {
    for (let i = 0; i < seedCounts[ni]; i++) {
      counter++;
      const voter = `Demo Guest ${String(counter).padStart(3, '0')}`;
      votes.push({
        id: uid(),
        nominee_id: nom.id,
        voter_name: voter,
        voter_key: nameKey(voter),
        category: nom.category,
        created_at: nowISO(),
      });
    }
  });

  return { settings, nominees, votes };
}

let cache: DemoDB | null = null;

export function getDB(): DemoDB {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = JSON.parse(raw) as DemoDB;
      // Fill in mock-up portraits for nominees that have none yet (demo rehearsal imagery).
      cache.nominees.forEach((n, i) => {
        if (!n.photograph_url) n.photograph_url = `/mockups/nominee-${(i % 6) + 1}.jpg`;
        if (n.department === 'Department to be confirmed') n.department = '';
        if (!n.category) n.category = i % 2 === 0 ? 'female' : 'male';
      });
      const catByNominee = new Map(cache.nominees.map((n) => [n.id, n.category]));
      cache.votes.forEach((v) => {
        if (!v.category) v.category = catByNominee.get(v.nominee_id) ?? 'female';
      });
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
