import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

/**
 * The Supabase client is created ONLY when real project credentials are
 * supplied via environment variables. Without them the application runs
 * in a self-contained demo mode (browser-local data) so the full event
 * flow can be rehearsed before go-live. The service-role key is never
 * used — or shipped — in frontend code.
 */
function makeClient(): SupabaseClient | null {
  if (!url || !anonKey || url.includes('YOUR-PROJECT')) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return createClient(url, anonKey);
  } catch {
    console.warn('[Grand Affair] Ignoring invalid VITE_SUPABASE_URL — running in demo mode.');
    return null;
  }
}

export const supabase: SupabaseClient | null = makeClient();

export const isDemoMode = supabase === null;

export const DEMO_ADMIN_EMAIL = 'admin@elektron.example';
export const DEMO_ADMIN_PASSWORD = 'GrandAffair2026';
