import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getResults, getSettings, subscribeLive } from '../lib/api';
import type { Category, EventSettings, ResultRow } from '../lib/types';
import { NomineePhoto } from '../components/NomineePhoto';
import { StatusPill } from '../components/Layout';
import { Reveal, useCountUp } from '../lib/motion';

interface RankedRow extends ResultRow {
  rankLabel: string;
  isLeader: boolean;
  share: number;
}

function rankRows(rows: ResultRow[], total: number): RankedRow[] {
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

function CountUp({ value, className = '' }: { value: number; className?: string }) {
  const display = useCountUp(value);
  return (
    <span key={value} className={`animate-pop-num ${className}`}>
      {display}
    </span>
  );
}

function CategoryBoard({
  category,
  title,
  glyph,
  rows,
  closed,
}: {
  category: Category;
  title: string;
  glyph: string;
  rows: ResultRow[];
  closed: boolean;
}) {
  const total = rows.reduce((a, r) => a + r.votes, 0);
  const ranked = rankRows(rows, total);
  const topVotes = ranked[0]?.votes ?? 0;
  const leaderCount = ranked.filter((r) => r.votes === topVotes && topVotes > 0).length;
  const isTie = leaderCount > 1;

  return (
    <section aria-label={title}>
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-ivory sm:text-4xl">
            <span className={category === 'male' ? 'text-brandteal' : 'gold-text'} aria-hidden="true">{glyph} </span>
            {title}
            <span className="font-accent font-medium italic tracking-normal text-ivory/60"> — people\u2019s choice</span>
          </h2>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-ivory/50">
            <CountUp value={total} className="font-display text-xl normal-case tracking-normal text-ivory" />{' '}
            {total === 1 ? 'vote' : 'votes'}
          </p>
        </div>
      </Reveal>

      {closed && topVotes > 0 && (
        <Reveal delay={80}>
          <p className="mt-3 text-[12px] text-goldlight/90" role="status">
            {isTie
              ? `✦ It\u2019s a tie at the top — ${leaderCount} nominees share ${topVotes} votes each.`
              : `✦ Winner: ${ranked.find((r) => r.isLeader)?.full_name}`}
          </p>
        </Reveal>
      )}

      {ranked.length === 0 && (
        <Reveal delay={100}>
          <div className="mt-6 rounded-[1.6rem] border border-dashed border-gold/35 px-6 py-10 text-center">
            <p className="font-accent text-3xl italic text-goldlight">coming soon…</p>
            <p className="mt-2 text-[13px] text-ivory/60">
              Nominees for this title haven\u2019t been published yet — standings will appear here live.
            </p>
          </div>
        </Reveal>
      )}

      <ol className="mt-6 space-y-3" aria-label={`${title} ranking`}>
        {ranked.map((r, i) => (
          <Reveal key={r.nominee_id} as="li" delay={i * 90}>
            <div
              className={`group relative overflow-hidden rounded-[1.4rem] border px-4 py-4 transition-all duration-500 hover:-translate-y-0.5 sm:px-5 ${
                r.isLeader
                  ? category === 'male'
                    ? 'border-brandteal/70 bg-brandteal/[0.12] shadow-luxe'
                    : 'border-gold bg-gold/[0.12] shadow-luxe'
                  : 'border-white/10 bg-white/[0.04] hover:border-gold/40'
              }`}
            >
              {r.isLeader && (
                <span className="animate-wiggle absolute right-4 top-3 text-xl text-goldlight" aria-hidden="true">✦</span>
              )}
              <div className="flex items-center gap-3 sm:gap-4">
                <span
                  className={`w-12 shrink-0 text-center font-display text-3xl font-extrabold sm:text-4xl ${
                    r.isLeader ? (category === 'male' ? 'text-brandteal' : 'gold-text') : 'text-ivory/45'
                  }`}
                  aria-label={`Rank ${r.rankLabel}`}
                >
                  {r.rankLabel}
                </span>
                <div className="h-16 w-12 shrink-0 overflow-hidden rounded-2xl sm:h-20 sm:w-16">
                  <NomineePhoto nominee={r} imgClassName="transition-transform duration-700 group-hover:scale-110" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xl font-bold leading-tight text-ivory sm:text-2xl">
                    {r.full_name}
                    {r.isLeader && (
                      <span className={`ml-2 align-middle font-sans text-[9px] font-extrabold uppercase tracking-[0.22em] ${category === 'male' ? 'text-brandteal' : 'text-gold'}`}>
                        {isTie ? 'Joint leader' : 'Leading'}
                      </span>
                    )}
                  </p>
                  {r.department && (
                    <p className="truncate text-[10px] font-bold uppercase tracking-[0.16em] text-ivory/50">{r.department}</p>
                  )}
                  <div
                    className="mt-2.5 h-[6px] w-full overflow-hidden rounded-full bg-midnight/70"
                    role="img"
                    aria-label={`${r.votes} votes, ${r.share.toFixed(1)} percent of this category`}
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-1000 ease-out ${
                        r.isLeader ? 'bar-shimmer' : category === 'male' ? 'bg-brandteal/80' : 'bg-goldlight/70'
                      }`}
                      style={{ width: `${Math.max(r.votes > 0 ? 2 : 0, r.share)}%` }}
                    />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <CountUp
                    value={r.votes}
                    className={`font-display text-3xl font-extrabold sm:text-4xl ${r.isLeader ? (category === 'male' ? 'text-brandteal' : 'gold-text') : 'text-ivory'}`}
                  />
                  <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-ivory/45">
                    {r.votes === 1 ? 'vote' : 'votes'}
                    {total > 0 && ` · ${r.share.toFixed(1)}%`}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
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
  const closed = settings?.voting_status === 'closed';
  const maleRows = useMemo(() => (rows ?? []).filter((r) => r.category === 'male'), [rows]);
  const femaleRows = useMemo(() => (rows ?? []).filter((r) => r.category === 'female'), [rows]);

  return (
    <div className="grain relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[28rem]"
        style={{
          background:
            'radial-gradient(ellipse 60% 70% at 12% 0%, rgba(22,143,130,0.22), transparent 60%), radial-gradient(ellipse 60% 70% at 88% 0%, rgba(185,154,85,0.18), transparent 60%), linear-gradient(180deg,#00271E,#001B16)',
        }}
      />
      <div className="relative mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center">
          <p className="eyebrow animate-fade-up">The Grand Affair · Live Leaderboard</p>
          <h1 className="animate-fade-up delay-100a mt-4 font-display text-5xl font-extrabold tracking-tight text-ivory sm:text-7xl">
            The People\u2019s{' '}
            <span className="gold-text font-accent font-medium italic tracking-normal">Choice</span>
          </h1>
          <p className="animate-fade-up delay-200a mx-auto mt-4 max-w-md text-[13px] leading-relaxed text-ivory/60">
            Live standings for Best Dressed Male and Best Dressed Female — refreshing the moment
            votes land. No refresh needed. ✦
          </p>
        </div>

        <div className="animate-fade-up delay-300a mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
          {settings && <StatusPill status={settings.voting_status} />}
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-ivory/55">
            <CountUp value={total} className="font-display text-2xl normal-case tracking-normal text-ivory" />{' '}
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
          <Reveal delay={100}>
            <div className="mx-auto mt-8 max-w-xl rounded-[1.6rem] border border-gold/45 bg-forest/50 px-6 py-5 text-center" role="status">
              <p className="font-display text-2xl font-bold text-goldlight">Voting has closed ✦</p>
              <p className="mt-2 text-[12px] leading-relaxed text-ivory/65">
                Thank you to everyone who voted. These are the final results of the Best Dressed
                competition — congratulations to our Male and Female winners.
              </p>
            </div>
          </Reveal>
        )}

        {error && (
          <div className="mt-10 rounded-3xl border border-red-300/40 bg-red-950/50 px-6 py-6 text-center" role="alert">
            <p className="text-sm text-red-100">Results couldn’t be loaded. Please refresh in a moment.</p>
          </div>
        )}

        {rows === null && !error && (
          <div className="mt-10 space-y-3" aria-busy="true" aria-label="Loading results">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse rounded-[1.4rem] border border-gold/15 bg-forest/30 px-4 py-4">
                <div className="h-4 w-1/3 rounded bg-ivory/10" />
                <div className="mt-3 h-2 w-full rounded bg-ivory/10" />
              </div>
            ))}
          </div>
        )}

        {rows !== null && (
          <div className="mt-14 space-y-16">
            <CategoryBoard category="male" glyph="♂" title="Best Dressed Male" rows={maleRows} closed={closed} />
            <CategoryBoard category="female" glyph="♀" title="Best Dressed Female" rows={femaleRows} closed={closed} />
          </div>
        )}

        <div className="mt-16 text-center">
          {settings?.voting_status === 'open' ? (
            <Link to="/vote" className="btn-gold">
              Cast your vote →
            </Link>
          ) : (
            <p className="font-accent text-2xl italic text-ivory/60">An Evening of Excellence ✦</p>
          )}
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] text-ivory/35">
            {settings?.event_date ?? '21 December 2026'} · {settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'}
          </p>
        </div>
      </div>
    </div>
  );
}
