export type VotingStatus = 'open' | 'closed';

export type NomineeCategory = 'male' | 'female';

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
  category: NomineeCategory;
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
  category: NomineeCategory;
  photograph_url: string | null;
  display_order: number;
  is_active: boolean;
  votes: number;
}

export interface VoterRecord {
  id: string;
  voter_name: string;
  nominee_id: string;
  nominee_name: string | null;
  created_at: string;
}

export type CastVoteError =
  | 'VOTING_CLOSED'
  | 'INVALID_NAME'
  | 'NAME_ALREADY_USED'
  | 'NOMINEE_UNAVAILABLE'
  | 'NETWORK_ERROR';

export interface CastVoteResult {
  ok: boolean;
  error?: CastVoteError;
}
