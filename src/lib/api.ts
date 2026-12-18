import { supabase, isDemoMode, DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from './supabase';
import { getDB, updateDB, subscribeDB, resetDB, demoHelpers } from './demoStore';
import { fnvHash, hashCode, normalizeCode, generateRawCode, codeHint } from './codes';
import type {
  CastVoteResult,
  Category,
  EventSettings,
  Nominee,
  ResultRow,
  VotingCodeRecord,
} from './types';

/**
 * Unified data layer.
 *
 * Every screen talks to this module only. When Supabase credentials are
 * configured it uses Postgres + Storage + Auth; otherwise it falls back
 * to the browser-local demo store with identical semantics. Raw voting
 * codes are hashed before they ever reach a store.
 */

const DEMO_SESSION_KEY = 'grand-affair-admin-session';

async function hashForStore(raw: string): Promise<string> {
  return isDemoMode ? fnvHash(normalizeCode(raw)) : hashCode(normalizeCode(raw));
}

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
    .sort((a, b) =>
      a.category === b.category
        ? a.display_order - b.display_order
        : a.category === 'male'
          ? -1
          : 1,
    );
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

/** Subscribe to live changes (Supabase Realtime + poll fallback, or demo store). */
export function subscribeLive(cb: () => void): () => void {
  if (supabase) {
    const sb = supabase;
    const channel = sb
      .channel('grand-affair-live')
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

export async function castVote(rawCode: string, nomineeId: string): Promise<CastVoteResult> {
  try {
    const hash = await hashForStore(rawCode);

    if (supabase) {
      const { data, error } = await supabase.rpc('cast_vote', {
        p_code_hash: hash,
        p_nominee_id: nomineeId,
      });
      if (error) return { ok: false, error: 'NETWORK_ERROR' };
      const res = data as { ok: boolean; error?: CastVoteResult['error'] };
      return res.ok ? { ok: true } : { ok: false, error: res.error ?? 'INVALID_CODE' };
    }

    // Demo mode — mirrors the SQL cast_vote() transaction step for step.
    // All checks + the write happen in one synchronous mutation, so a
    // code can never be spent twice.
    let result: CastVoteResult = { ok: false, error: 'INVALID_CODE' };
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
      const code = db.codes.find((c) => c.code_hash === hash);
      if (!code) {
        result = { ok: false, error: 'INVALID_CODE' };
        return;
      }
      if (code.is_used || db.votes.some((v) => v.voting_code_id === code.id)) {
        result = { ok: false, error: 'CODE_ALREADY_USED' };
        return;
      }
      db.votes.push({
        id: demoHelpers.uid(),
        nominee_id: nomineeId,
        voting_code_id: code.id,
        created_at: demoHelpers.nowISO(),
      });
      code.is_used = true;
      code.used_at = demoHelpers.nowISO();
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
  category: Category;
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

/* ─────────────────────────── Admin: voting codes ─────────────────────────── */

/**
 * Generates codes and returns the RAW values exactly once — the caller
 * must present/download them for distribution immediately. Only hashes
 * (plus a short hint) are ever persisted.
 */
export async function generateCodes(count: number): Promise<string[]> {
  const n = Math.min(150, Math.max(1, Math.floor(count)));
  const raws: string[] = [];
  const seen = new Set<string>();
  while (raws.length < n) {
    const raw = generateRawCode();
    if (seen.has(raw)) continue;
    seen.add(raw);
    raws.push(raw);
  }

  if (supabase) {
    const rows = await Promise.all(
      raws.map(async (raw) => ({
        code_hash: await hashCode(normalizeCode(raw)),
        code_hint: codeHint(raw),
      })),
    );
    const { error } = await supabase.from('voting_codes').insert(rows);
    if (error) throw error;
    return raws;
  }

  updateDB((db) => {
    const ts = demoHelpers.nowISO();
    raws.forEach((raw) => {
      db.codes.push({
        id: demoHelpers.uid(),
        code_hash: fnvHash(normalizeCode(raw)),
        code_hint: codeHint(raw),
        is_used: false,
        used_at: null,
        created_at: ts,
      });
      db.demoRawCodes.push(raw);
    });
  });
  return raws;
}

export async function listCodes(): Promise<VotingCodeRecord[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('voting_codes')
      .select('id, code_hint, is_used, used_at, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error) throw error;
    return (data ?? []) as VotingCodeRecord[];
  }
  return getDB()
    .codes.map(({ code_hash: _h, ...rest }) => rest)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export interface CodeStats {
  total: number;
  used: number;
  unused: number;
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

/** Clears all votes and returns every generated code to unused (rehearsal-safe). */
export async function resetCompetition(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.rpc('admin_reset_competition');
    if (error) throw error;
    return;
  }
  updateDB((db) => {
    db.votes = [];
    db.codes.forEach((c) => {
      c.is_used = false;
      c.used_at = null;
    });
  });
}

export function getDemoRawCodes(): string[] {
  return isDemoMode ? [...getDB().demoRawCodes] : [];
}

export function restoreDemoSeed(): void {
  if (isDemoMode) resetDB();
}

/** Demo mode only: an unused seeded code, for rehearsal hints. */
export function findUnusedDemoCode(): string | null {
  if (!isDemoMode) return null;
  const db = getDB();
  const usedHashes = new Set(db.codes.filter((c) => c.is_used).map((c) => c.code_hash));
  return db.demoRawCodes.find((raw) => !usedHashes.has(fnvHash(normalizeCode(raw)))) ?? null;
}
