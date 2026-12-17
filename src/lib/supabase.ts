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
export const supabase: SupabaseClient | null =
  url && anonKey && !url.includes('YOUR-PROJECT') ? createClient(url, anonKey) : null;

export const isDemoMode = supabase === null;

export const DEMO_ADMIN_EMAIL = 'admin@elektron.example';
export const DEMO_ADMIN_PASSWORD = 'GrandAffair2026';
