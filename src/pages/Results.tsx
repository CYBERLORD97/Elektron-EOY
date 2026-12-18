import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getResults, getSettings, subscribeLive } from '../lib/api';
import type { EventSettings, ResultRow } from '../lib/types';
import { NomineePhoto } from '../components/NomineePhoto';
import { StatusPill } from '../components/Layout';
import { FlourishDivider } from '../components/Ornaments';
import { BloomField } from '../components/motion';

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
    <div className="relative">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-96"
        style={{
          background:
            'radial-gradient(ellipse 75% 70% at 50% 0%, rgba(185,154,85,0.12), transparent 65%), linear-gradient(180deg,#00231B,#001B16)',
        }}
      />
      <BloomField soft anchorTop />
      <div className="relative mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center">
          <p className="eyebrow animate-fade-up">Elektron End of Year Celebration</p>
          <h1 className="animate-fade-up delay-100a mt-4 font-display text-4xl tracking-[0.12em] text-ivory sm:text-6xl">
            THE GRAND AFFAIR
          </h1>
          <p className="animate-fade-up delay-200a gold-text mt-3 font-display text-2xl italic tracking-[0.2em] sm:text-3xl">
            The People’s Choice
          </p>
          <h2 className="animate-fade-up delay-200a mt-4 text-[12px] font-semibold uppercase tracking-[0.42em] text-ivory/80">
            Live Leaderboard
          </h2>
          <FlourishDivider className="animate-fade-up delay-300a mx-auto mt-6 h-5 w-60 text-gold/80" />
        </div>

        <div className="animate-fade-up delay-300a mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
          {settings && <StatusPill status={settings.voting_status} />}
          <p className="text-[11px] uppercase tracking-[0.22em] text-ivory/55">
            <span className="font-display text-2xl normal-case tracking-normal text-ivory">{total}</span>{' '}
            {total === 1 ? 'vote cast' : 'votes cast'}
          </p>
          <p className="text-[11px] tracking-[0.14em] text-ivory/45">
            {closed ? 'Final results' : 'Updates automatically'}
            {updatedAt && !closed && (
              <> · last updated {updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</>
            )}
          </p>
        </div>

        {closed && (
          <div className="animate-fade-up delay-300a mx-auto mt-8 max-w-xl border border-gold/45 bg-forest/50 px-6 py-5 text-center" role="status">
            <p className="font-display text-2xl tracking-[0.06em] text-goldlight">Voting has closed</p>
            <p className="mt-2 text-[12px] leading-relaxed text-ivory/65">
              {isTieAtTop && topVotes > 0
                ? `The People\u2019s Choice ends in a tie at ${topVotes} votes. Congratulations to all our nominees — and thank you to everyone who voted.`
                : 'Thank you to everyone who voted. These are the final results of the Best Dressed competition.'}
            </p>
          </div>
        )}

        {error && (
          <div className="mt-10 border border-red-300/40 bg-red-950/50 px-6 py-6 text-center" role="alert">
            <p className="text-sm text-red-100">Results couldn’t be loaded. Please refresh in a moment.</p>
          </div>
        )}

        {rows === null && !error && (
          <div className="mt-10 space-y-3" aria-busy="true" aria-label="Loading results">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse border border-gold/15 bg-forest/30 px-4 py-4">
                <div className="h-4 w-1/3 bg-ivory/10" />
                <div className="mt-3 h-2 w-full bg-ivory/10" />
              </div>
            ))}
          </div>
        )}

        {ranked.length === 0 && rows !== null && (
          <div className="mt-12 text-center">
            <p className="gold-text font-display text-6xl">✦</p>
            <h3 className="mt-4 font-display text-3xl text-ivory">Results will appear shortly</h3>
            <p className="mx-auto mt-3 max-w-md text-sm text-ivory/60">
              Nominees haven’t been published yet. Once voting opens, live standings will appear here
              automatically.
            </p>
          </div>
        )}

        <ol className="mt-10 space-y-3" aria-label="Live results ranking">
          {ranked.map((r, i) => (
            <li
              key={r.nominee_id}
              className={`animate-fade-up border px-4 py-4 transition-colors sm:px-5 ${
                r.isLeader
                  ? 'border-gold bg-gradient-to-r from-gold/[0.14] via-forest/70 to-forest/40 shadow-luxe'
                  : 'border-gold/20 bg-forest/35'
              }`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <div className="flex items-center gap-3 sm:gap-4">
                <span
                  className={`w-12 shrink-0 text-center font-display text-3xl sm:text-4xl ${
                    r.isLeader ? 'gold-text font-semibold' : 'text-ivory/60'
                  }`}
                  aria-label={`Rank ${r.rankLabel}`}
                >
                  {r.rankLabel}
                </span>
                <div className="h-16 w-12 shrink-0 overflow-hidden sm:h-20 sm:w-16">
                  <NomineePhoto nominee={r} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xl leading-tight text-ivory sm:text-2xl">
                    {r.full_name}
                    {r.isLeader && (
                      <span className="ml-2 align-middle text-[9px] font-sans font-bold uppercase tracking-[0.24em] text-gold">
                        {isTieAtTop ? 'Joint leader' : 'Leading'}
                      </span>
                    )}
                  </p>
                  {r.department && <p className="truncate text-[10px] uppercase tracking-[0.18em] text-ivory/50">{r.department}</p>}
                  <div
                    className="mt-2.5 h-[5px] w-full bg-midnight/70"
                    role="img"
                    aria-label={`${r.votes} votes, ${r.share.toFixed(1)} percent of the vote`}
                  >
                    <div
                      className={`h-full animate-bar ${r.isLeader ? 'bg-gold' : 'bg-brandteal/80'}`}
                      style={{ width: `${Math.max(r.votes > 0 ? 2 : 0, r.share)}%` }}
                    />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-display text-3xl sm:text-4xl ${r.isLeader ? 'gold-text font-semibold' : 'text-ivory'}`}>
                    {r.votes}
                  </p>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-ivory/45">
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
            <p className="font-display text-xl italic text-ivory/60">An Evening of Excellence</p>
          )}
          <p className="mt-6 text-[10px] uppercase tracking-[0.3em] text-ivory/35">
            {settings?.event_date ?? '21 December 2026'} · {settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'}
          </p>
        </div>
      </div>
    </div>
  );
}
