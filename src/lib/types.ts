export type VotingStatus = 'open' | 'closed';

export type BallotCategory = 'male' | 'female';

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

/**
 * One row of the public tally: a written-in name and how many guest
 * ballots picked it in that category. The most-mentions name per
 * category is the winner.
 */
export interface ResultRow {
  category: BallotCategory;
  pick_name: string;
  votes: number;
}

/** Admin-only view of a single ballot entry (never shown publicly). */
export interface BallotRecord {
  id: string;
  voter_name: string;
  category: BallotCategory;
  pick_name: string;
  created_at: string;
}

export type CastBallotError =
  | 'VOTING_CLOSED'
  | 'INVALID_NAME'
  | 'INVALID_PICK'
  | 'NAME_ALREADY_USED'
  | 'NETWORK_ERROR';

export interface CastBallotResult {
  ok: boolean;
  error?: CastBallotError;
}
