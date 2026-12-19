import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getResults, getSettings, subscribeLive } from '../lib/api';
import type { EventSettings, ResultRow } from '../lib/types';
import { NomineePhoto } from '../components/NomineePhoto';
import { StatusPill } from '../components/Layout';
import { FlourishDivider } from '../components/Ornaments';

interface RankedRow extends ResultRow {
  rankLabel: string;
  isLeader: boolean;
  share: number; // 0..100
}

function rankRows(rows: ResultRow[], total: number): RankedRow[] {
  // Standard competition ranking ("1224") with explicit ties.
  const sorted = [...rows].sort((a, b) => b.votes - a.votes || a.display_order - b.display_order);
  const out: RankedRow[] = [];
  let prevVotes: number | null = null;
  let prevRank = 0;
  sorted.forEach((r, i) => {
    const rank = prevVotes !== null && r.votes === prevVotes ? prevRank : i + 1;
    prevVotes = r.votes;
    prevRank = rank;
    const tied = sorted.filter((x) => x.votes === r.votes).length > 1 && total > 0;
    out.push({
      ...r,
      rankLabel: tied ? `=${rank}` : `${rank}`,
      isLeader: rank === 1 && r.votes > 0,
      share: total > 0 ? (r.votes / total) * 100 : 0,
    });
  });
  return out;
}

export function Results() {
  const [rows, setRows] = useState<ResultRow[] | null>(null);
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [error, setError] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [r, s] = await Promise.all([getResults(), getSettings()]);
        if (!alive) return;
        setRows(r.filter((x) => x.is_active));
        setSettings(s);
        setError(false);
        setUpdatedAt(new Date());
      } catch {
        if (alive) setError(true);
      }
    };
    load();
    const unsub = subscribeLive(load);
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const total = useMemo(() => (rows ?? []).reduce((a, r) => a + r.votes, 0), [rows]);
  const ranked = useMemo(() => (rows ? rankRows(rows, total) : []), [rows, total]);
  const closed = settings?.voting_status === 'closed';
  const topVotes = ranked[0]?.votes ?? 0;
  const leaders = ranked.filter((r) => r.votes === topVotes && topVotes > 0);
  const isTieAtTop = leaders.length > 1;

  return (
    <div className="relative overflow-x-clip bg-[#FCFAF6]">
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-64 h-80 w-80 rounded-full bg-[#B99A55]/[0.13] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 top-[36rem] h-80 w-80 rounded-full bg-[#168F82]/[0.10] blur-3xl" />
      <div className="relative mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center">
          <p className="eyebrow animate-fade-up">Elektron End of Year Celebration</p>
          <h1 className="animate-fade-up delay-100a mt-4 font-display text-4xl tracking-[0.12em] text-black sm:text-6xl">
            THE GRAND AFFAIR
          </h1>
          <p className="animate-fade-up delay-200a gold-text mt-3 font-display text-2xl tracking-[0.2em] sm:text-3xl">
            The People’s Choice
          </p>
          <h2 className="animate-fade-up delay-200a mt-4 text-[12px] font-semibold uppercase tracking-[0.42em] text-black/70">
            Live Leaderboard
          </h2>
          <FlourishDivider className="animate-fade-up delay-300a mx-auto mt-6 h-5 w-60 text-gold/80" />
        </div>

        <div className="animate-fade-up delay-300a mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
          {settings && <StatusPill status={settings.voting_status} />}
          <p className="text-[11px] uppercase tracking-[0.22em] text-black/55">
            <span className="font-display text-2xl normal-case tracking-normal text-black">{total}</span>{' '}
            {total === 1 ? 'vote cast' : 'votes cast'}
          </p>
          <p className="text-[11px] tracking-[0.14em] text-black/45">
            {closed ? 'Final results' : 'Updates automatically'}
            {updatedAt && !closed && (
              <> · last updated {updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</>
            )}
          </p>
        </div>

        {closed && (
          <div className="animate-fade-up delay-300a mx-auto mt-8 max-w-xl rounded-2xl border border-[#B99A55]/40 bg-[#B99A55]/[0.06] px-6 py-5 text-center" role="status">
            <p className="font-display text-2xl tracking-[0.06em] text-[#8A6D2F]">Voting's closed — thank you!</p>
            <p className="mt-2 text-[12px] leading-relaxed text-black/60">
              {isTieAtTop && topVotes > 0
                ? `The People\u2019s Choice ends in a tie at ${topVotes} votes. Congratulations to all our nominees — and thank you to everyone who voted.`
                : 'That is a wrap — thank you to everyone who voted. Here are the final standings.'}
            </p>
          </div>
        )}

        {error && (
          <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 px-6 py-6 text-center" role="alert">
            <p className="text-sm text-red-700">Could not load the results — give it a refresh in a moment.</p>
          </div>
        )}

        {rows === null && !error && (
          <div className="mt-10 space-y-3" aria-busy="true" aria-label="Loading results">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-black/10 bg-white/70 px-4 py-4">
                <div className="h-4 w-1/3 bg-black/10" />
                <div className="mt-3 h-2 w-full bg-black/10" />
              </div>
            ))}
          </div>
        )}

        {ranked.length === 0 && rows !== null && (
          <div className="mt-12 text-center">
            <p className="gold-text font-display text-6xl">✦</p>
            <h3 className="mt-4 font-display text-3xl text-black">No votes yet</h3>
            <p className="mx-auto mt-3 max-w-md text-sm text-black/55">
              Nominees haven't been published yet. Once voting opens, the live standings will pop up here on their own.
            </p>
          </div>
        )}

        <ol className="mt-10 space-y-3" aria-label="Live results ranking">
          {ranked.map((r, i) => (
            <li
              key={r.nominee_id}
              className={`animate-fade-up rounded-2xl border px-4 py-4 transition-colors sm:px-5 ${
                r.isLeader
                  ? 'border-[#B99A55]/40 bg-[#B99A55]/[0.10] backdrop-blur-md shadow-[0_16px_40px_rgba(60,50,30,0.10)]'
                  : 'border-black/[0.06] bg-white/55 backdrop-blur-md shadow-[0_8px_30px_rgba(60,50,30,0.06)]'
              }`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <div className="flex items-center gap-3 sm:gap-4">
                <span
                  className={`w-12 shrink-0 text-center font-display text-3xl sm:text-4xl ${
                    r.isLeader ? 'gold-text font-semibold' : 'text-black/35'
                  }`}
                  aria-label={`Rank ${r.rankLabel}`}
                >
                  {r.rankLabel}
                </span>
                <div className="h-16 w-12 shrink-0 overflow-hidden rounded-xl sm:h-20 sm:w-16">
                  <NomineePhoto nominee={r} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xl leading-tight text-black sm:text-2xl">
                    {r.full_name}
                    {r.isLeader && (
                      <span className="ml-2 align-middle text-[9px] font-sans font-bold uppercase tracking-[0.24em] text-[#9A7B3F]">
                        {isTieAtTop ? 'Joint leader' : 'Leading'}
                      </span>
                    )}
                  </p>
                  {r.department && r.department !== 'Department to be confirmed' && (<p className="truncate text-[10px] uppercase tracking-[0.18em] text-black/45">{r.department}</p>)}
                  <div
                    className="mt-2.5 h-[5px] w-full overflow-hidden rounded-full bg-black/[0.06]"
                    role="img"
                    aria-label={`${r.votes} votes, ${r.share.toFixed(1)} percent of the vote`}
                  >
                    <div
                      className={`h-full animate-bar rounded-full ${r.isLeader ? 'bg-gold' : 'bg-brandteal/70'}`}
                      style={{ width: `${Math.max(r.votes > 0 ? 2 : 0, r.share)}%` }}
                    />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-display text-3xl sm:text-4xl ${r.isLeader ? 'gold-text font-semibold' : 'text-black'}`}>
                    {r.votes}
                  </p>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-black/45">
                    {r.votes === 1 ? 'vote' : 'votes'}
                    {total > 0 && ` · ${r.share.toFixed(1)}%`}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 text-center">
          {settings?.voting_status === 'open' ? (
            <Link to="/vote" className="btn-gold">
              Cast Your Vote
            </Link>
          ) : (
            <p className="font-display text-xl text-black/60">Thanks for voting!</p>
          )}
          <p className="mt-6 text-[10px] uppercase tracking-[0.3em] text-black/40">
            {settings?.event_date ?? '21 December 2026'} · {settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'}
          </p>
        </div>
      </div>
    </div>
  );
}
