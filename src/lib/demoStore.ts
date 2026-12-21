import type { BallotCategory, EventSettings } from './types';
import { nameKey, normalizeName } from './names';

/**
 * DEMO MODE store.
 *
 * When no Supabase project is configured, the app runs against this
 * browser-local store so organisers can rehearse the entire event flow
 * (fill in the ballot → live tally → admin register). The data model and
 * one-ballot-per-person rule mirror production exactly; only persistence
 * differs. Nothing here is shipped as "real" data — connecting Supabase
 * (see README) swaps this store for Postgres.
 *
 * Ballot model: each guest submits ONE ballot with their own full name
 * plus a written-in pick for Best Dressed Female and Best Dressed Male.
 * That is stored as two rows (one per category) sharing the voter name.
 * `pick_count` is a denormalised running total of how many ballots chose
 * that pick (case-insensitive), used by the public leaderboard.
 */

export interface DemoBallot {
  id: string;
  voter_name: string; // display form, as entered (trimmed)
  voter_key: string; // normalised lowercase key — uniqueness enforced on this
  category: BallotCategory;
  pick_name: string; // display form of the written-in name
  pick_key: string; // normalised lowercase key of the pick
  pick_count: number; // running total of ballots for this pick, per category
  created_at: string;
}

export interface DemoDB {
  settings: EventSettings;
  ballots: DemoBallot[];
}

const KEY = 'grand-affair-demo-db-v4-ballots';
const EVENT = 'grand-affair-db-changed';

const uid = () => crypto.randomUUID();
const nowISO = () => new Date().toISOString();

/** Recompute the denormalised pick_count for one (category, pick) group. */
export function recountPick(ballots: DemoBallot[], category: BallotCategory, pickKey: string): void {
  const total = ballots.filter((b) => b.category === category && b.pick_key === pickKey).length;
  ballots.forEach((b) => {
    if (b.category === category && b.pick_key === pickKey) b.pick_count = total;
  });
}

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

  // Rehearsal seed: a believable spread of write-in ballots under unique
  // demo voter names, so the tally behaviour can be inspected. Pools carry
  // weights (repeated entries) so a few names come up most often.
  const femalePool = [
    ...Array(7).fill('Adaeze Okafor'),
    ...Array(5).fill('Blessing Adeyemi'),
    ...Array(4).fill('Chiamaka Nwosu'),
    ...Array(3).fill('Funke Bello'),
    ...Array(2).fill('Halima Yusuf'),
    ...Array(2).fill('Ifeoma Eze'),
    'Kemi Adebayo',
    'Ngozi Obi',
  ];
  const malePool = [
    ...Array(6).fill('Emeka Obi'),
    ...Array(5).fill('Tunde Bakare'),
    ...Array(4).fill('Ibrahim Sule'),
    ...Array(3).fill('Segun Adebayo'),
    ...Array(2).fill('Yemi Alao'),
    ...Array(2).fill('Chidi Okonkwo'),
    'Oluwaseun Peters',
    'Babatunde Yusuf',
  ];

  const ballots: DemoBallot[] = [];
  const BALLOT_COUNT = 72;
  for (let i = 0; i < BALLOT_COUNT; i++) {
    const voter = `Demo Guest ${String(i + 1).padStart(3, '0')}`;
    const voterKey = nameKey(voter);
    const when = new Date(Date.now() - (BALLOT_COUNT - i) * 60_000).toISOString();
    const female = femalePool[(i * 7 + 3) % femalePool.length];
    const male = malePool[(i * 11 + 5) % malePool.length];
    ballots.push({
      id: uid(),
      voter_name: voter,
      voter_key: voterKey,
      category: 'female',
      pick_name: female,
      pick_key: nameKey(female),
      pick_count: 0,
      created_at: when,
    });
    ballots.push({
      id: uid(),
      voter_name: voter,
      voter_key: voterKey,
      category: 'male',
      pick_name: male,
      pick_key: nameKey(male),
      pick_count: 0,
      created_at: when,
    });
  }
  // Fill in the denormalised totals.
  const groups = new Set(ballots.map((b) => `${b.category}|${b.pick_key}`));
  groups.forEach((g) => {
    const [category, pickKey] = g.split('|') as [BallotCategory, string];
    recountPick(ballots, category, pickKey);
  });

  return { settings, ballots };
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
    /* storage full — keep in-memory copy alive */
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

export const demoHelpers = { uid, nowISO, nameKey, normalizeName };
