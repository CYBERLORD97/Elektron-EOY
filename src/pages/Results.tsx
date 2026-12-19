import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getResults, getSettings, subscribeLive } from '../lib/api';
import type { EventSettings, NomineeCategory, ResultRow } from '../lib/types';
import { NomineePhoto } from '../components/NomineePhoto';
import { StatusPill } from '../components/Layout';

interface RankedRow extends ResultRow {
  rankLabel: string;
  isLeader: boolean;
  share: number; // share of the category vote, 0..100
}

/** Standard competition ranking ("1224") with explicit ties, per category. */
function rankCategory(rows: ResultRow[]): RankedRow[] {
  const sorted = [...rows].sort((a, b) => b.votes - a.votes || a.display_order - b.display_order);
  const total = sorted.reduce((a, r) => a + r.votes, 0);
  let prevVotes: number | null = null;
  let prevRank = 0;
  return sorted.map((r, i) => {
    const rank = prevVotes !== null && r.votes === prevVotes ? prevRank : i + 1;
    prevVotes = r.votes;
    prevRank = rank;
    const tied = sorted.filter((x) => x.votes === r.votes).length > 1 && total > 0;
    return {
      ...r,
      rankLabel: tied ? `=${rank}` : `${rank}`,
      isLeader: rank === 1 && r.votes > 0,
      share: total > 0 ? (r.votes / total) * 100 : 0,
    };
  });
}

const CATEGORIES: { id: NomineeCategory; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
];


function CrownIcon() {
  const gid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 44" className="h-12 w-[4.5rem] sm:h-14 sm:w-24" aria-hidden="true">
      <defs>
        <linearGradient id={`cg-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F6E3A1" />
          <stop offset="38%" stopColor="#E3C98C" />
          <stop offset="72%" stopColor="#C9A961" />
          <stop offset="100%" stopColor="#9C7C3F" />
        </linearGradient>
        <linearGradient id={`cb-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D9B96F" />
          <stop offset="100%" stopColor="#8A6D2F" />
        </linearGradient>
      </defs>
      <circle cx="10" cy="11" r="3.6" fill={`url(#cg-${gid})`} stroke="#7A5F27" strokeWidth="1.2" />
      <circle cx="32" cy="6" r="4" fill={`url(#cg-${gid})`} stroke="#7A5F27" strokeWidth="1.2" />
      <circle cx="54" cy="11" r="3.6" fill={`url(#cg-${gid})`} stroke="#7A5F27" strokeWidth="1.2" />
      <path d="M6 37 L10.5 14 L22 25 L32 10 L42 25 L53.5 14 L58 37 Z" fill={`url(#cg-${gid})`} stroke="#7A5F27" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M6 37 L10.5 14 L22 25 L32 10 L32 37 Z" fill="rgba(255,255,255,0.18)" />
      <path d="M32 37 L32 10 L42 25 L53.5 14 L58 37 Z" fill="rgba(90,65,15,0.14)" />
      <path d="M32 21 L35 25 L32 29 L29 25 Z" fill="#B4232E" stroke="#7A1F26" strokeWidth="0.8" />
      <path d="M15.5 27 L18 30 L15.5 33 L13 30 Z" fill="#12736A" stroke="#0B4F48" strokeWidth="0.8" />
      <path d="M48.5 27 L51 30 L48.5 33 L46 30 Z" fill="#12736A" stroke="#0B4F48" strokeWidth="0.8" />
      <rect x="5" y="37" width="54" height="5.5" rx="2.6" fill={`url(#cb-${gid})`} stroke="#7A5F27" strokeWidth="1.2" />
      <circle cx="32" cy="39.8" r="1.9" fill="#B4232E" />
      <circle cx="18" cy="39.8" r="1.5" fill="#F6E3A1" />
      <circle cx="46" cy="39.8" r="1.5" fill="#F6E3A1" />
      <ellipse cx="17" cy="21" rx="6" ry="3" fill="rgba(255,255,255,0.35)" transform="rotate(-24 17 21)" />
    </svg>
  );
}

function WinnerCard({ r, catLabel, joint, votingOpen }: { r: RankedRow; catLabel: string; joint: boolean; votingOpen: boolean }) {
  return (
    <div className="relative mt-10">
      <div
        className="absolute -top-10 left-1/2 z-20 -translate-x-1/2 -rotate-3"
        style={{ filter: 'drop-shadow(0 7px 10px rgba(60,45,10,0.35))' }}
      >
        <CrownIcon />
      </div>
      <article
        aria-label={`${r.full_name}, ${catLabel} category leader`}
        className="relative overflow-hidden rounded-3xl border border-[#B99A55]/45 px-6 pb-7 pt-9 text-center shadow-[0_20px_50px_rgba(122,95,39,0.16)] backdrop-blur-md animate-fade-up"
        style={{ backgroundImage: 'linear-gradient(165deg, rgba(247,238,211,0.95) 0%, rgba(185,154,85,0.18) 48%, rgba(255,255,255,0.65) 100%)' }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#B99A55]/20 blur-3xl" />
        <div className="relative flex flex-col items-center">
          <div className="h-44 w-36 overflow-hidden rounded-2xl shadow-[0_14px_36px_rgba(60,50,30,0.18)] ring-2 ring-[#B99A55]/50 sm:h-52 sm:w-40">
            <NomineePhoto nominee={r} />
          </div>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.3em] text-[#8A6D2F]">
            {joint ? 'Joint leader' : 'Leading'}
          </p>
          <h3 className="mt-2 font-display text-3xl font-medium leading-tight text-black sm:text-4xl">{r.full_name}</h3>
          <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-black/50">
            {catLabel} category{r.department && r.department !== 'Department to be confirmed' ? `, ${r.department}` : ''}
          </p>
          <p className="mt-4 font-display text-5xl font-semibold leading-none text-[#8A6D2F]">{r.votes}</p>
          <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-black/50">
            {r.votes === 1 ? 'vote' : 'votes'}
          </p>
          {r.share > 0 && (
            <p className="mt-1 text-[11px] text-black/45">{r.share.toFixed(1)}% of the {catLabel.toLowerCase()} vote</p>
          )}
          {votingOpen ? (
            <Link
              to="/vote"
              className="mt-5 inline-block rounded-full bg-black px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-neutral-800"
            >
              Vote for {r.full_name.split(' ')[0]}
            </Link>
          ) : (
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-black/40">Voting is closed</p>
          )}
        </div>
      </article>
    </div>
  );
}

export function Results() {
  const [rows, setRows] = useState<ResultRow[] | null>(null);
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [error, setError] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
  const byCategory = useMemo(() => {
    const map = new Map<NomineeCategory, RankedRow[]>();
    for (const c of CATEGORIES) {
      map.set(c.id, rankCategory((rows ?? []).filter((r) => (r.category ?? 'female') === c.id)));
    }
    return map;
  }, [rows]);
  const closed = settings?.voting_status === 'closed';
  const topVotes = useMemo(() => (rows ?? []).reduce((a, r) => Math.max(a, r.votes), 0), [rows]);
  const isTieAtTop = (rows ?? []).filter((r) => r.votes === topVotes && topVotes > 0).length > 1;

  return (
    <div className="relative overflow-x-clip bg-[#FCFAF6]">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-[#B99A55]/[0.12] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-[34rem] h-72 w-72 rounded-full bg-[#168F82]/[0.10] blur-3xl" />
      <div className="relative mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        {/* Masthead */}
        <div className="text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.35em] text-black/45">
            Elektron End of Year Celebration
          </p>
          <h1 className="mt-4 font-display text-5xl font-medium leading-none text-black sm:text-6xl">
            The Grand Affair
          </h1>
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-black/55">
            Live Leaderboard
          </p>
        </div>

        {/* Status + totals rule */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          {settings ? <StatusPill status={settings.voting_status} /> : <span />}
          <p className="text-[11px] uppercase tracking-[0.2em] text-black/45">
            <span className="font-display text-[22px] normal-case leading-none tracking-normal text-black">{total}</span>{' '}
            {total === 1 ? 'vote cast' : 'votes cast'}
            {closed ? (
              <span className="normal-case tracking-normal"> final results</span>
            ) : (
              updatedAt && (
                <span className="normal-case tracking-normal">
                  {' '}updated {updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )
            )}
          </p>
        </div>

        {closed && (
          <div className="mt-8 rounded-2xl border border-black/[0.06] border-t-2 border-t-[#B99A55] bg-white/70 px-6 py-6 text-center backdrop-blur-md" role="status">
            <p className="font-display text-xl text-black">Voting's closed. Thank you!</p>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-black/60">
              {isTieAtTop && topVotes > 0
                ? `The People's Choice ends in a tie at ${topVotes} votes. Congratulations to all our nominees, and thank you to everyone who voted.`
                : 'That is a wrap. Thank you to everyone who voted. Here are the final standings for the Best Dressed competition.'}
            </p>
          </div>
        )}

        {error && (
          <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 px-6 py-6 text-center" role="alert">
            <p className="text-sm text-red-700">Could not load the results. Give it a refresh in a moment.</p>
          </div>
        )}

        {rows === null && !error && (
          <div className="mt-12 space-y-3" aria-busy="true" aria-label="Loading results">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex animate-pulse items-center gap-4 rounded-2xl border border-black/[0.06] bg-white/60 px-4 py-4 backdrop-blur-md">
                <div className="h-7 w-8 shrink-0 bg-black/[0.07]" />
                <div className="h-16 w-12 shrink-0 bg-black/[0.07]" />
                <div className="min-w-0 flex-1">
                  <div className="h-4 w-1/3 bg-black/[0.07]" />
                </div>
                <div className="h-8 w-12 shrink-0 bg-black/[0.07]" />
              </div>
            ))}
          </div>
        )}

        {rows !== null && rows.length === 0 && (
          <div className="mt-16 text-center">
            <h3 className="font-display text-3xl text-black">No nominees yet</h3>
            <p className="mx-auto mt-3 max-w-md text-sm text-black/55">
              Nominees haven't been published yet. Once voting opens, the live standings will pop up here on their own.
            </p>
          </div>
        )}

        {CATEGORIES.map((cat) => {
          const ranked = byCategory.get(cat.id) ?? [];
          const catTotal = ranked.reduce((a, r) => a + r.votes, 0);
          const leaderCount = ranked.filter((r) => r.isLeader).length;
          const leaders = ranked.filter((r) => r.isLeader);
          const rest = ranked.slice(leaders.length);
          return (
            <section key={cat.id} className="mt-14" aria-label={`${cat.label} leaderboard`}>
              <div className="flex items-baseline gap-4">
                <h2 className="font-display text-[26px] font-medium leading-none text-black">{cat.label}</h2>
                <span className="hidden text-[10px] font-medium uppercase tracking-[0.26em] text-black/40 sm:inline">
                  Best Dressed
                </span>
                <span className="ml-auto shrink-0 text-[11px] uppercase tracking-[0.18em] text-black/40">
                  {catTotal} {catTotal === 1 ? 'vote' : 'votes'}
                </span>
              </div>

              {leaders.length > 0 && (
                <div className={`mt-5 grid gap-4 ${leaders.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                  {leaders.map((r) => (
                    <WinnerCard key={r.nominee_id} r={r} catLabel={cat.label} joint={leaders.length > 1} votingOpen={settings?.voting_status === 'open'} />
                  ))}
                </div>
              )}

              {ranked.length === 0 ? (
                <p className="py-8 text-sm text-black/45">No nominees in this category yet.</p>
              ) : rest.length > 0 ? (
                <ol className="mt-5 space-y-3" aria-label={`${cat.label} ranking`}>
                  {rest.map((r, i) => (
                    <li
                      key={r.nominee_id}
                      className={`animate-fade-up rounded-2xl border backdrop-blur-md transition-all duration-300 hover:border-[#B99A55]/40 hover:shadow-[0_18px_44px_rgba(60,50,30,0.12)] ${
                        r.isLeader
                          ? 'border-[#B99A55]/40 bg-[#B99A55]/[0.10] shadow-[0_16px_40px_rgba(60,50,30,0.10)]'
                          : 'border-black/[0.06] bg-white/55 shadow-[0_8px_30px_rgba(60,50,30,0.06)]'
                      }`}
                      style={{ animationDelay: `${i * 60}ms` }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId((cur) => (cur === r.nominee_id ? null : r.nominee_id))}
                        aria-expanded={expandedId === r.nominee_id}
                        aria-controls={`lb-detail-${r.nominee_id}`}
                        className="flex w-full cursor-pointer items-center gap-4 px-4 py-4 text-left sm:px-5"
                      >
                      <span
                        className={`w-10 shrink-0 text-center font-display text-2xl leading-none ${
                          r.isLeader ? 'font-semibold text-[#8A6D2F]' : 'text-black/30'
                        }`}
                        aria-label={`Rank ${r.rankLabel}`}
                      >
                        {r.rankLabel}
                      </span>
                      <div className="h-16 w-12 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/[0.06] sm:h-[4.5rem] sm:w-14">
                        <NomineePhoto nominee={r} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-xl leading-tight text-black">
                          {r.full_name}
                          {r.isLeader && (
                            <span className="ml-2.5 align-middle font-sans text-[9px] font-bold uppercase tracking-[0.24em] text-[#8A6D2F]">
                              {leaderCount > 1 ? 'Joint leader' : 'Leading'}
                            </span>
                          )}
                        </p>
                        {r.department && r.department !== 'Department to be confirmed' && (
                          <p className="truncate text-[10px] uppercase tracking-[0.18em] text-black/40">{r.department}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`font-display text-3xl leading-none ${r.isLeader ? 'font-semibold text-[#8A6D2F]' : 'text-black'}`}>
                          {r.votes}
                        </p>
                        <p className="mt-1.5 text-[9px] uppercase tracking-[0.22em] text-black/40">
                          {r.votes === 1 ? 'vote' : 'votes'}
                          {catTotal > 0 && ` ${r.share.toFixed(1)}%`}
                        </p>
                      </div>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-black/35 transition-transform duration-300 ${expandedId === r.nominee_id ? 'rotate-180' : ''}`} aria-hidden="true">
                        <polyline points="5 9 12 16 19 9" />
                      </svg>
                      </button>
                      <div
                        id={`lb-detail-${r.nominee_id}`}
                        className={`grid transition-all duration-300 ease-out ${expandedId === r.nominee_id ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                      >
                        <div className="overflow-hidden">
                          <div className="mx-4 mb-4 flex flex-col gap-4 pt-2 sm:mx-5 sm:flex-row sm:items-center">
                            <div className="h-28 w-24 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/[0.06]">
                              <NomineePhoto nominee={r} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-black/40">
                                {r.category === 'male' ? 'Male' : 'Female'} category
                                {r.department && r.department !== 'Department to be confirmed' ? `, ${r.department}` : ''}
                              </p>
                              <p className="mt-1.5 text-sm leading-relaxed text-black/60">
                                One of this year's Best Dressed nominees at The Grand Affair. Tap below to cast your vote: one vote per category, per name.
                              </p>
                              {settings?.voting_status === 'open' ? (
                                <Link
                                  to="/vote"
                                  className="mt-3 inline-block rounded-full bg-black px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-neutral-800"
                                >
                                  Vote for {r.full_name.split(' ')[0]}
                                </Link>
                              ) : (
                                <p className="mt-3 text-[11px] uppercase tracking-[0.18em] text-black/40">Voting is closed</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}
            </section>
          );
        })}

        <div className="mt-16 text-center">
          {settings?.voting_status === 'open' ? (
            <Link
              to="/vote"
              className="inline-block rounded-full bg-black px-8 py-3 text-[12px] font-semibold uppercase tracking-[0.24em] text-white transition-colors hover:bg-neutral-800"
            >
              Cast your vote
            </Link>
          ) : (
            <p className="font-display text-xl text-black/60">Thanks for voting!</p>
          )}
          <p className="mt-8 text-[10px] uppercase leading-relaxed tracking-[0.3em] text-black/35">
            <span className="block">{settings?.event_date ?? '21 December 2026'}</span>
            <span className="block">{settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
