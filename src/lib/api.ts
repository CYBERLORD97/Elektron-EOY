import { supabase, isDemoMode, DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from './supabase';
import { getDB, updateDB, subscribeDB, resetDB, recountPick, demoHelpers } from './demoStore';
import { isValidFullName, isValidPickName, nameKey, normalizeName } from './names';
import type {
  BallotCategory,
  BallotRecord,
  CastBallotResult,
  EventSettings,
  ResultRow,
} from './types';

/**
 * Unified data layer.
 *
 * Every screen talks to this module only. When Supabase credentials are
 * configured it uses Postgres + Auth; otherwise it falls back to the
 * browser-local demo store with identical semantics.
 *
 * Ballot model (write-in): a guest submits ONE ballot with their own
 * full name plus their written-in picks for Best Dressed Female and
 * Best Dressed Male. One ballot per normalised own name. Public results
 * are aggregated tallies per written-in name (most mentions wins) and
 * never expose who voted for whom.
 */

const DEMO_SESSION_KEY = 'grand-affair-admin-session';

/* ─────────────────────────── Public reads ─────────────────────────── */

export async function getSettings(): Promise<EventSettings> {
  if (supabase) {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data as EventSettings;
  }
  return getDB().settings;
}

export async function getResults(): Promise<ResultRow[]> {
  if (supabase) {
    const { data, error } = await supabase.rpc('public_results');
    if (error) throw error;
    return (data ?? []) as ResultRow[];
  }
  const db = getDB();
  const groups = new Map<string, { category: BallotCategory; pick_name: string; votes: number; latest: string }>();
  db.ballots.forEach((b) => {
    const key = `${b.category}|${b.pick_key}`;
    const cur = groups.get(key);
    if (!cur) {
      groups.set(key, { category: b.category, pick_name: b.pick_name, votes: 1, latest: b.created_at });
    } else {
      cur.votes += 1;
      if (b.created_at >= cur.latest) {
        cur.latest = b.created_at;
        cur.pick_name = b.pick_name;
      }
    }
  });
  return [...groups.values()]
    .map(({ category, pick_name, votes }) => ({ category, pick_name, votes }))
    .sort((a, b) => b.votes - a.votes || a.pick_name.localeCompare(b.pick_name));
}

let liveChannelSeq = 0;

/** Subscribe to live changes (Supabase Realtime + poll fallback, or demo store). */
export function subscribeLive(cb: () => void): () => void {
  if (supabase) {
    const sb = supabase;
    // A fresh channel name per subscription: reusing a name after
    // subscribe() makes supabase-js throw when adding listeners again.
    const channel = sb
      .channel(`grand-affair-live-${++liveChannelSeq}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ballots' }, cb)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'settings' }, cb)
      .subscribe();
    const poll = window.setInterval(cb, 10000);
    return () => {
      window.clearInterval(poll);
      sb.removeChannel(channel);
    };
  }
  return subscribeDB(cb);
}

/* ─────────────────────────── Voting ─────────────────────────── */

/**
 * Cast one write-in ballot: the guest's own full name, their Best
 * Dressed Female pick and their Best Dressed Male pick.
 */
export async function castBallot(
  rawVoterName: string,
  rawFemalePick: string,
  rawMalePick: string,
): Promise<CastBallotResult> {
  const voterName = normalizeName(rawVoterName);
  const femalePick = normalizeName(rawFemalePick);
  const malePick = normalizeName(rawMalePick);
  try {
    if (supabase) {
      const { data, error } = await supabase.rpc('cast_ballot', {
        p_voter_name: voterName,
        p_female: femalePick,
        p_male: malePick,
      });
      if (error) return { ok: false, error: 'NETWORK_ERROR' };
      const res = data as { ok: boolean; error?: CastBallotResult['error'] };
      return res.ok ? { ok: true } : { ok: false, error: res.error ?? 'INVALID_NAME' };
    }

    // Demo mode — mirrors the SQL cast_ballot() transaction step for step.
    // All checks + the write happen in one synchronous mutation, and the
    // normalised-name uniqueness check guarantees one ballot per person.
    const key = nameKey(voterName);
    let result: CastBallotResult = { ok: false, error: 'INVALID_NAME' };
    updateDB((db) => {
      if (db.settings.voting_status !== 'open') {
        result = { ok: false, error: 'VOTING_CLOSED' };
        return;
      }
      if (!isValidFullName(voterName)) {
        result = { ok: false, error: 'INVALID_NAME' };
        return;
      }
      if (!isValidPickName(femalePick) || !isValidPickName(malePick)) {
        result = { ok: false, error: 'INVALID_PICK' };
        return;
      }
      if (db.ballots.some((b) => b.voter_key === key)) {
        result = { ok: false, error: 'NAME_ALREADY_USED' };
        return;
      }
      const ts = demoHelpers.nowISO();
      db.ballots.push(
        {
          id: demoHelpers.uid(),
          voter_name: voterName,
          voter_key: key,
          category: 'female',
          pick_name: femalePick,
          pick_key: nameKey(femalePick),
          pick_count: 0,
          created_at: ts,
        },
        {
          id: demoHelpers.uid(),
          voter_name: voterName,
          voter_key: key,
          category: 'male',
          pick_name: malePick,
          pick_key: nameKey(malePick),
          pick_count: 0,
          created_at: ts,
        },
      );
      recountPick(db.ballots, 'female', nameKey(femalePick));
      recountPick(db.ballots, 'male', nameKey(malePick));
      result = { ok: true };
    });
    return result;
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

/* ─────────────────────────── Admin auth ─────────────────────────── */

export async function adminSignIn(email: string, password: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return;
  }
  if (email.trim().toLowerCase() === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASSWORD) {
    localStorage.setItem(DEMO_SESSION_KEY, email.trim().toLowerCase());
    return;
  }
  throw new Error('Invalid administrator credentials.');
}

export async function adminSignOut(): Promise<void> {
  if (supabase) {
    await supabase.auth.signOut();
    return;
  }
  localStorage.removeItem(DEMO_SESSION_KEY);
}

export async function adminSessionEmail(): Promise<string | null> {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.email ?? null;
  }
  return localStorage.getItem(DEMO_SESSION_KEY);
}

/* ─────────────────────────── Admin: ballot register ─────────────────────────── */

/** Admin-only list of ballots cast (names are never exposed publicly). */
export async function listBallots(): Promise<BallotRecord[]> {
  if (supabase) {
    const { data, error } = await supabase.rpc('admin_list_ballots');
    if (error) throw error;
    return (data ?? []) as BallotRecord[];
  }
  const db = getDB();
  return [...db.ballots]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((b) => ({
      id: b.id,
      voter_name: b.voter_name,
      category: b.category,
      pick_name: b.pick_name,
      created_at: b.created_at,
    }));
}

/* ─────────────────────────── Admin: controls ─────────────────────────── */

export async function setVotingStatus(open: boolean): Promise<EventSettings> {
  const patch = {
    voting_status: open ? 'open' : 'closed',
    ...(open ? { voting_open_at: new Date().toISOString() } : { voting_close_at: new Date().toISOString() }),
    updated_at: new Date().toISOString(),
  };
  if (supabase) {
    const current = await getSettings();
    const { data, error } = await supabase
      .from('settings')
      .update(patch)
      .eq('id', current.id)
      .select()
      .single();
    if (error) throw error;
    return data as EventSettings;
  }
  let out!: EventSettings;
  updateDB((db) => {
    Object.assign(db.settings, patch);
    out = db.settings;
  });
  return out;
}

/** Clears all ballots, freeing every voter name to vote again (rehearsal-safe). */
export async function resetCompetition(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.rpc('admin_reset_competition');
    if (error) throw error;
    return;
  }
  updateDB((db) => {
    db.ballots = [];
  });
}

export function restoreDemoSeed(): void {
  if (isDemoMode) resetDB();
}
