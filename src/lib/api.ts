import { supabase, isDemoMode, DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from './supabase';
import { getDB, updateDB, subscribeDB, resetDB, demoHelpers } from './demoStore';
import { isValidFullName, nameKey, normalizeName } from './names';
import type {
  CastVoteResult,
  EventSettings,
  Nominee,
  NomineeCategory,
  ResultRow,
  VoterRecord,
} from './types';

/**
 * Unified data layer.
 *
 * Every screen talks to this module only. When Supabase credentials are
 * configured it uses Postgres + Storage + Auth; otherwise it falls back
 * to the browser-local demo store with identical semantics. Raw voting
 * voter names are normalised before they ever reach a store.
 */

const DEMO_SESSION_KEY = 'grand-affair-admin-session';

function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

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

export async function getActiveNominees(): Promise<Nominee[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('nominees')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });
    if (error) throw error;
    return (data ?? []) as Nominee[];
  }
  return getDB()
    .nominees.filter((n) => n.is_active)
    .sort((a, b) => a.display_order - b.display_order);
}

export async function getResults(): Promise<ResultRow[]> {
  if (supabase) {
    const { data, error } = await supabase.rpc('public_results');
    if (error) throw error;
    return (data ?? []) as ResultRow[];
  }
  const db = getDB();
  const counts = new Map<string, number>();
  db.votes.forEach((v) => counts.set(v.nominee_id, (counts.get(v.nominee_id) ?? 0) + 1));
  return db.nominees
    .map((n) => ({
      nominee_id: n.id,
      full_name: n.full_name,
      department: n.department,
      category: n.category,
      photograph_url: n.photograph_url,
      display_order: n.display_order,
      is_active: n.is_active,
      votes: counts.get(n.id) ?? 0,
    }))
    .sort((a, b) => b.votes - a.votes || a.display_order - b.display_order);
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
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'votes' }, cb)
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

export async function castVote(rawName: string, nomineeId: string): Promise<CastVoteResult> {
  const displayName = normalizeName(rawName);
  try {
    if (supabase) {
      const { data, error } = await supabase.rpc('cast_vote', {
        p_voter_name: displayName,
        p_nominee_id: nomineeId,
      });
      if (error) return { ok: false, error: 'NETWORK_ERROR' };
      const res = data as { ok: boolean; error?: CastVoteResult['error'] };
      return res.ok ? { ok: true } : { ok: false, error: res.error ?? 'INVALID_NAME' };
    }

    // Demo mode — mirrors the SQL cast_vote() transaction step for step.
    // All checks + the write happen in one synchronous mutation, and the
    // normalised-name uniqueness check guarantees one vote per name.
    const key = nameKey(displayName);
    let result: CastVoteResult = { ok: false, error: 'INVALID_NAME' };
    updateDB((db) => {
      if (db.settings.voting_status !== 'open') {
        result = { ok: false, error: 'VOTING_CLOSED' };
        return;
      }
      const nominee = db.nominees.find((n) => n.id === nomineeId);
      if (!nominee || !nominee.is_active) {
        result = { ok: false, error: 'NOMINEE_UNAVAILABLE' };
        return;
      }
      if (!isValidFullName(displayName)) {
        result = { ok: false, error: 'INVALID_NAME' };
        return;
      }
      if (db.votes.some((v) => v.voter_key === key && (v.category ?? nominee.category) === nominee.category)) {
        result = { ok: false, error: 'NAME_ALREADY_USED' };
        return;
      }
      db.votes.push({
        id: demoHelpers.uid(),
        nominee_id: nomineeId,
        voter_name: displayName,
        voter_key: key,
        category: nominee.category,
        created_at: demoHelpers.nowISO(),
      });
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

/* ─────────────────────────── Admin: nominees ─────────────────────────── */

export async function getAllNominees(): Promise<Nominee[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('nominees')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) throw error;
    return (data ?? []) as Nominee[];
  }
  return [...getDB().nominees].sort((a, b) => a.display_order - b.display_order);
}

async function uploadPhoto(file: File): Promise<string> {
  if (supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from('nominee-photos')
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from('nominee-photos').getPublicUrl(path);
    return data.publicUrl;
  }
  return fileToDataURL(file);
}

export interface NomineeInput {
  full_name: string;
  department: string | null;
  category: NomineeCategory;
  display_order: number;
  is_active: boolean;
  photoFile?: File | null;
}

export async function createNominee(input: NomineeInput): Promise<Nominee> {
  const photograph_url = input.photoFile ? await uploadPhoto(input.photoFile) : null;
  if (supabase) {
    const { data, error } = await supabase
      .from('nominees')
      .insert({
        full_name: input.full_name,
        department: input.department,
        category: input.category,
        display_order: input.display_order,
        is_active: input.is_active,
        photograph_url,
      })
      .select()
      .single();
    if (error) throw error;
    return data as Nominee;
  }
  let created!: Nominee;
  updateDB((db) => {
    const ts = demoHelpers.nowISO();
    created = {
      id: demoHelpers.uid(),
      full_name: input.full_name,
      department: input.department,
      category: input.category,
      photograph_url,
      is_active: input.is_active,
      display_order: input.display_order,
      created_at: ts,
      updated_at: ts,
    };
    db.nominees.push(created);
  });
  return created;
}

export async function updateNominee(id: string, input: NomineeInput): Promise<Nominee> {
  const photograph_url = input.photoFile ? await uploadPhoto(input.photoFile) : undefined;
  if (supabase) {
    const patch: Record<string, unknown> = {
      full_name: input.full_name,
      department: input.department,
      category: input.category,
      display_order: input.display_order,
      is_active: input.is_active,
      updated_at: new Date().toISOString(),
    };
    if (photograph_url !== undefined) patch.photograph_url = photograph_url;
    const { data, error } = await supabase
      .from('nominees')
      .update(patch)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as Nominee;
  }
  let updated!: Nominee;
  updateDB((db) => {
    const n = db.nominees.find((x) => x.id === id);
    if (!n) return;
    n.full_name = input.full_name;
    n.department = input.department;
    n.category = input.category;
    n.display_order = input.display_order;
    n.is_active = input.is_active;
    if (photograph_url !== undefined) n.photograph_url = photograph_url;
    n.updated_at = demoHelpers.nowISO();
    updated = n;
  });
  return updated;
}

export async function deleteNominee(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('nominees').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  updateDB((db) => {
    db.nominees = db.nominees.filter((n) => n.id !== id);
    db.votes = db.votes.filter((v) => v.nominee_id !== id);
  });
}

/* ─────────────────────────── Admin: voter register ─────────────────────────── */

/** Admin-only list of who has voted (names are never exposed publicly). */
export async function listVoters(): Promise<VoterRecord[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('votes')
      .select('id, voter_name, nominee_id, created_at, nominees(full_name)')
      .order('created_at', { ascending: false })
      .limit(2000);
    if (error) throw error;
    return (data ?? []).map((row: any) => ({
      id: row.id,
      voter_name: row.voter_name,
      nominee_id: row.nominee_id,
      nominee_name: row.nominees?.full_name ?? null,
      created_at: row.created_at,
    }));
  }
  const db = getDB();
  const nameById = new Map(db.nominees.map((n) => [n.id, n.full_name]));
  return [...db.votes]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((v) => ({
      id: v.id,
      voter_name: v.voter_name,
      nominee_id: v.nominee_id,
      nominee_name: nameById.get(v.nominee_id) ?? null,
      created_at: v.created_at,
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

/** Clears all votes, freeing every voter name to vote again (rehearsal-safe). */
export async function resetCompetition(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.rpc('admin_reset_competition');
    if (error) throw error;
    return;
  }
  updateDB((db) => {
    db.votes = [];
  });
}

export function restoreDemoSeed(): void {
  if (isDemoMode) resetDB();
}
