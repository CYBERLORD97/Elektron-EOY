export type VotingStatus = 'open' | 'closed';

/** Best Dressed is awarded in two categories. */
export type Category = 'male' | 'female';

export const CATEGORY_LABELS: Record<Category, string> = {
  male: 'Best Dressed — Male',
  female: 'Best Dressed — Female',
};

export const CATEGORY_SHORT: Record<Category, string> = {
  male: 'Male',
  female: 'Female',
};

export interface EventSettings {
  id: string;
  event_name: string;
  event_tagline: string;
  event_date: string; // display string, e.g. "21 December 2026"
  event_venue: string;
  voting_status: VotingStatus;
  voting_open_at: string | null;
  voting_close_at: string | null;
  updated_at: string;
}

export interface Nominee {
  id: string;
  full_name: string;
  department: string | null;
  category: Category;
  photograph_url: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ResultRow {
  nominee_id: string;
  full_name: string;
  department: string | null;
  category: Category;
  photograph_url: string | null;
  display_order: number;
  is_active: boolean;
  votes: number;
}

export interface VotingCodeRecord {
  id: string;
  code_hint: string; // first characters of the raw code, for admin identification only
  is_used: boolean;
  used_at: string | null;
  created_at: string;
}

export type CastVoteError =
  | 'VOTING_CLOSED'
  | 'INVALID_CODE'
  | 'CODE_ALREADY_USED'
  | 'NOMINEE_UNAVAILABLE'
  | 'NETWORK_ERROR';

export interface CastVoteResult {
  ok: boolean;
  error?: CastVoteError;
}
