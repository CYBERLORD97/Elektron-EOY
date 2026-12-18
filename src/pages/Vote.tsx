import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { castVote, findUnusedDemoCode, getActiveNominees, getSettings } from '../lib/api';
import { isDemoMode } from '../lib/supabase';
import { isPlausibleCode, normalizeCode } from '../lib/codes';
import type { CastVoteError, Category, EventSettings, Nominee } from '../lib/types';
import { CATEGORY_LABELS } from '../lib/types';
import { NomineePhoto } from '../components/NomineePhoto';
import { StatusPill } from '../components/Layout';

const ERROR_MESSAGES: Record<CastVoteError, string> = {
  INVALID_CODE:
    'That code doesn\u2019t look right. Double-check the code on your table card and try again.',
  CODE_ALREADY_USED:
    'This code has already cast its vote. Every code works once only — an organiser can help if you\u2019re stuck.',
  VOTING_CLOSED: 'Voting has now closed. Thank you for being part of The Grand Affair.',
  NOMINEE_UNAVAILABLE: 'This nominee is no longer in the running. Please choose another nominee.',
  NETWORK_ERROR: 'We couldn\u2019t reach the voting service. Check your connection and try again — your code has not been used.',
};

function burst() {
  const colors = ['#B99A55', '#EAD9AE', '#168F82', '#E78B32', '#F1E8D8'];
  confetti({ particleCount: 70, spread: 80, startVelocity: 38, origin: { x: 0.15, y: 0.75 }, colors, disableForReducedMotion: true });
  confetti({ particleCount: 70, spread: 80, startVelocity: 38, origin: { x: 0.85, y: 0.75 }, colors, disableForReducedMotion: true });
  window.setTimeout(
    () => confetti({ particleCount: 90, spread: 110, startVelocity: 32, origin: { y: 0.55 }, colors, disableForReducedMotion: true }),
    220,
  );
}

function CheckMark() {
  return (
    <svg viewBox="0 0 96 96" className="mx-auto h-24 w-24" aria-hidden="true">
      <circle
        cx="48" cy="48" r="45" fill="none" stroke="#B99A55" strokeWidth="1.6"
        strokeDasharray="283" strokeDashoffset="283"
        style={{ animation: 'drawCheck 0.9s ease forwards' }}
      />
      <path
        d="M32 49l11 11 22-24" fill="none" stroke="#B99A55" strokeWidth="3"
        strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray="48" strokeDashoffset="48"
        style={{ animation: 'drawCheck 0.55s ease 0.55s forwards' }}
      />
    </svg>
  );
}

export function Vote() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('cat') === 'female' ? 'female' : 'male';
  const [tab, setTabState] = useState<Category>(initialCat);

  const [nominees, setNominees] = useState<Nominee[] | null>(null);
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Nominee | null>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  function setTab(cat: Category) {
    setTabState(cat);
    setSelectedId(null);
    setSearchParams(cat === 'male' ? {} : { cat }, { replace: true });
  }

  useEffect(() => {
    let alive = true;
    Promise.all([getActiveNominees(), getSettings()])
      .then(([n, s]) => {
        if (!alive) return;
        setNominees(n);
        setSettings(s);
      })
      .catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (modalOpen) {
      const t = window.setTimeout(() => codeInputRef.current?.focus(), 150);
      return () => window.clearTimeout(t);
    }
  }, [modalOpen]);

  useEffect(() => {
    if (confirmed) burst();
  }, [confirmed]);

  const visible = useMemo(
    () => (nominees ?? []).filter((n) => n.category === tab),
    [nominees, tab],
  );
  const counts = useMemo(
    () => ({
      male: (nominees ?? []).filter((n) => n.category === 'male').length,
      female: (nominees ?? []).filter((n) => n.category === 'female').length,
    }),
    [nominees],
  );
  const selected = useMemo(
    () => (nominees ?? []).find((n) => n.id === selectedId) ?? null,
    [nominees, selectedId],
  );
  const votingOpen = settings?.voting_status === 'open';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || submitting) return;
    const normalized = normalizeCode(code);
    if (!isPlausibleCode(normalized)) {
      setError(ERROR_MESSAGES.INVALID_CODE);
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await castVote(normalized, selected.id);
    setSubmitting(false);
    if (res.ok) {
      setModalOpen(false);
      setConfirmed(selected);
      setCode('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setError(ERROR_MESSAGES[res.error ?? 'NETWORK_ERROR']);
      if (res.error === 'VOTING_CLOSED') setSettings((s) => (s ? { ...s, voting_status: 'closed' } : s));
    }
  }

  /* ── Confirmation ── */
  if (confirmed) {
    return (
      <section className="relative mx-auto max-w-3xl px-4 py-16 sm:py-24">
        <div className="animate-pop relative overflow-hidden rounded-[2rem] border border-gold/45 bg-forest/30 px-6 py-14 text-center shadow-luxe sm:px-12">
          <span className="pointer-events-none absolute -top-20 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-gold/20 blur-3xl" aria-hidden="true" />
          <CheckMark />
          <h1 className="gold-text relative mt-8 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Your vote has been counted
          </h1>
          <p className="relative mx-auto mt-5 max-w-md text-sm leading-relaxed text-ivory/70">
            Thank you for being part of The Grand Affair. Your participation makes this celebration
            even more special.
          </p>
          <div className="relative mx-auto mt-8 flex max-w-sm items-center gap-4 rounded-3xl border border-gold/30 bg-midnight/60 px-4 py-3 text-left">
            <div className="h-[72px] w-14 shrink-0 overflow-hidden rounded-2xl">
              <NomineePhoto nominee={confirmed} />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.3em] text-gold">
                {CATEGORY_LABELS[confirmed.category]}
              </p>
              <p className="truncate font-display text-2xl font-bold text-ivory">{confirmed.full_name}</p>
              {confirmed.department && <p className="truncate text-[11px] text-ivory/55">{confirmed.department}</p>}
            </div>
          </div>
          <p className="relative mt-6 text-[11px] tracking-[0.14em] text-ivory/45">
            Your code is now spent — one code, one vote. ✦
          </p>
          <div className="relative mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/results" className="btn-gold w-full sm:w-auto">
              See the leaderboard →
            </Link>
            <button type="button" className="btn-outline w-full sm:w-auto" onClick={() => setConfirmed(null)}>
              Back to nominees
            </button>
          </div>
          <p className="relative mt-10 text-[10px] font-bold uppercase tracking-[0.34em] text-ivory/40">
            The Grand Affair · {settings?.event_date ?? '21 December 2026'}
          </p>
        </div>
      </section>
    );
  }

  const demoHint = isDemoMode ? findUnusedDemoCode() : null;

  const tabBtn = (cat: Category, glyph: string, label: string) => (
    <button
      key={cat}
      type="button"
      role="tab"
      aria-selected={tab === cat}
      onClick={() => setTab(cat)}
      className={`relative flex-1 rounded-full px-4 py-3.5 font-display text-base font-extrabold uppercase tracking-wide transition-all duration-300 active:scale-[0.98] sm:text-lg ${
        tab === cat
          ? cat === 'male'
            ? 'bg-moss text-ivory shadow-card'
            : 'bg-gold text-midnight shadow-card'
          : 'text-forest/60 hover:text-forest'
      }`}
    >
      <span className="mr-1.5" aria-hidden="true">{glyph}</span>
      {label}
      <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${tab === cat ? 'bg-white/20' : 'bg-forest/10 text-forest/70'}`}>
        {counts[cat]}
      </span>
    </button>
  );

  return (
    <div>
      <section className="grain relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 60% at 50% 0%, rgba(22,143,130,0.22), transparent 62%), linear-gradient(180deg,#00271E,#001B16)',
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-12 text-center sm:px-6 sm:pt-16">
          <p className="eyebrow animate-fade-up">Best Dressed · People\u2019s Choice</p>
          <h1 className="animate-fade-up delay-100a mt-4 font-display text-5xl font-extrabold tracking-tight text-ivory sm:text-7xl">
            Who wore it{' '}
            <span className="gold-text font-accent font-medium italic tracking-normal">best?</span>
          </h1>
          <p className="animate-fade-up delay-200a mx-auto mt-5 max-w-xl text-[14px] leading-relaxed text-ivory/65">
            Two titles are up for grabs tonight — Best Dressed <strong className="text-ivory">Male</strong> and{' '}
            <strong className="text-ivory">Female</strong>. Pick the look you love, pop in your code, and
            cast your vote. One code, one vote.
          </p>
          {settings && (
            <div className="animate-fade-up delay-300a mt-5">
              <StatusPill status={settings.voting_status} />
            </div>
          )}
          {settings && !votingOpen && (
            <div className="animate-fade-up delay-300a mx-auto mt-6 max-w-xl rounded-3xl border border-gold/40 bg-forest/60 px-5 py-4" role="status">
              <p className="font-display text-xl font-bold text-goldlight">Voting has closed ✦</p>
              <p className="mt-1 text-[12px] text-ivory/65">
                Thanks to everyone who voted — the final standings are on the{' '}
                <Link to="/results" className="text-gold underline underline-offset-4 hover:text-goldlight">
                  live leaderboard
                </Link>
                .
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="bg-ivory pb-28 text-ink">
        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
          {/* Category switch */}
          <div
            role="tablist"
            aria-label="Award category"
            className="animate-fade-up mx-auto flex max-w-md gap-1.5 rounded-full border border-forest/15 bg-[#FBF7EE] p-1.5 shadow-card"
          >
            {tabBtn('male', '♂', 'Male')}
            {tabBtn('female', '♀', 'Female')}
          </div>
          <p className="mt-3 text-center text-[11px] font-bold uppercase tracking-[0.26em] text-forest/55">
            {CATEGORY_LABELS[tab]} · {visible.length} nominees
          </p>

          <div className="mt-8">
            {loadError && (
              <div className="mx-auto max-w-lg rounded-3xl border border-red-900/30 bg-red-50 px-6 py-8 text-center" role="alert">
                <p className="font-display text-2xl font-bold text-red-900">We couldn’t load the nominees</p>
                <p className="mt-2 text-sm text-red-900/70">Please check your connection and refresh the page.</p>
                <button type="button" className="mt-5 rounded-full bg-forest px-6 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-ivory" onClick={() => window.location.reload()}>
                  Try again
                </button>
              </div>
            )}

            {nominees === null && !loadError && (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading nominees">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-[3/4] rounded-[1.4rem] bg-forest/15" />
                    <div className="mt-3 h-4 w-2/3 rounded bg-forest/20" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-forest/15" />
                  </div>
                ))}
              </div>
            )}

            {nominees && visible.length === 0 && (
              <div className="mx-auto max-w-lg px-6 py-16 text-center">
                <p className="gold-text font-accent text-6xl italic">soon…</p>
                <h2 className="mt-4 font-display text-3xl font-bold text-forest">
                  {CATEGORY_LABELS[tab]} nominees coming soon
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink/65">
                  Photographs will appear here as soon as they\u2019re published. Voting opens the moment
                  they do.
                </p>
              </div>
            )}

            {visible.length > 0 && (
              <div
                role="radiogroup"
                aria-label={`${CATEGORY_LABELS[tab]} nominees — select one`}
                className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
              >
                {visible.map((n, idx) => {
                  const isSel = selectedId === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      role="radio"
                      aria-checked={isSel}
                      onClick={() => setSelectedId(n.id)}
                      className={`group relative overflow-hidden rounded-[1.4rem] bg-[#FBF7EE] text-left shadow-card transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.985] ${
                        isSel ? 'ring-[3px] ring-gold ring-offset-2 ring-offset-ivory' : 'ring-1 ring-forest/10 hover:ring-gold/70 hover:shadow-luxe'
                      }`}
                      style={{ animation: `fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) ${idx * 80}ms both` }}
                    >
                      <span className="relative block aspect-[3/4] overflow-hidden">
                        <NomineePhoto nominee={n} imgClassName="transition-transform duration-700 group-hover:scale-[1.06]" />
                        {/* shine sweep */}
                        <span
                          className="pointer-events-none absolute inset-0 -translate-x-[130%] bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[130%]"
                          aria-hidden="true"
                        />
                        <span
                          key={isSel ? 'sel' : 'unsel'}
                          className={`absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border text-[11px] font-extrabold shadow-card ${
                            isSel
                              ? 'animate-pop-num border-gold bg-gold text-midnight'
                              : 'border-ivory/70 bg-midnight/45 text-ivory backdrop-blur-sm'
                          }`}
                          aria-hidden="true"
                        >
                          {isSel ? '✓' : String(idx + 1).padStart(2, '0')}
                        </span>
                        {isSel && (
                          <span className="animate-pop absolute inset-x-0 bottom-0 bg-gold px-3 py-1.5 text-center text-[9px] font-extrabold uppercase tracking-[0.3em] text-midnight">
                            ✦ Selected
                          </span>
                        )}
                      </span>
                      <span className="block px-3.5 py-3.5 sm:px-4">
                        <span className="block truncate font-display text-lg font-bold leading-tight text-forest sm:text-[22px]">
                          {n.full_name}
                        </span>
                        {n.department && (
                          <span className="mt-0.5 block truncate text-[10px] font-bold uppercase tracking-[0.16em] text-ink/55">
                            {n.department}
                          </span>
                        )}
                        <span
                          className={`mt-3 block rounded-full border py-2 text-center text-[10px] font-extrabold uppercase tracking-[0.24em] transition-all duration-300 ${
                            isSel
                              ? 'border-gold bg-gold text-midnight shadow-card'
                              : 'border-forest/30 text-forest group-hover:border-gold group-hover:bg-gold/15'
                          }`}
                        >
                          {isSel ? '✓ Selected' : 'Select'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="mx-auto mt-10 max-w-xl text-center text-[12px] leading-relaxed text-ink/55">
              Changed your mind? Tap another nominee — switching is free until you submit. Once your
              vote is in, your code is spent.
            </p>
          </div>
        </div>
      </section>

      {/* Floating action pill */}
      <div className="pointer-events-none sticky bottom-0 z-30">
        <div className="mx-auto max-w-6xl px-3 pb-3 sm:px-6 sm:pb-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-gold/35 bg-midnight/92 py-2.5 pl-5 pr-2.5 shadow-luxe backdrop-blur-md">
            <div className="min-w-0 flex-1">
              {selected ? (
                <p className="truncate text-[12px] text-ivory/85">
                  <span className="text-[9px] font-extrabold uppercase tracking-[0.26em] text-gold">
                    {selected.category === 'male' ? '♂ Male · ' : '♀ Female · '}
                  </span>
                  <span className="font-display text-lg font-bold">{selected.full_name}</span>
                </p>
              ) : (
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ivory/50">Pick a nominee to vote ✦</p>
              )}
            </div>
            <button
              type="button"
              disabled={!selected || !votingOpen}
              onClick={() => {
                setError(null);
                setModalOpen(true);
              }}
              className="btn-gold shrink-0 px-5 py-3 sm:px-7"
            >
              {votingOpen ? 'Cast your vote' : 'Voting closed'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Voting-code modal ── */}
      {modalOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-midnight/85 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vote-modal-title"
          onClick={() => !submitting && setModalOpen(false)}
        >
          <div
            className="animate-pop relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[2rem] border border-gold/50 bg-midnight px-6 py-8 shadow-luxe sm:rounded-[2rem] sm:px-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close"
              disabled={submitting}
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 text-ivory/70 transition-colors hover:border-gold hover:text-ivory"
            >
              ✕
            </button>

            <p className="eyebrow text-center">Cast your vote</p>
            <h2 id="vote-modal-title" className="mt-3 text-center font-display text-3xl font-extrabold tracking-tight text-ivory">
              You\u2019re voting for
            </h2>

            <div className="mt-5 flex items-center gap-4 rounded-3xl border border-gold/30 bg-forest/50 px-4 py-3">
              <div className="h-20 w-14 shrink-0 overflow-hidden rounded-2xl">
                <NomineePhoto nominee={selected} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.28em] text-gold">
                  {CATEGORY_LABELS[selected.category]}
                </p>
                <p className="truncate font-display text-2xl font-bold leading-tight text-ivory">{selected.full_name}</p>
                {selected.department && <p className="truncate text-[11px] text-ivory/60">{selected.department}</p>}
                <button
                  type="button"
                  className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.22em] text-gold underline-offset-4 hover:underline"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                >
                  Change selection
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6">
              <label htmlFor="voting-code" className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-goldlight">
                Your unique voting code
              </label>
              <input
                id="voting-code"
                ref={codeInputRef}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (error) setError(null);
                }}
                placeholder="GA-XXXXXX-XXXX"
                autoComplete="off"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                maxLength={16}
                aria-describedby={error ? 'vote-error' : 'code-help'}
                className="mt-2 w-full rounded-2xl border border-gold/40 bg-deepbg px-4 py-3.5 text-center text-lg font-extrabold tracking-[0.3em] text-ivory placeholder:text-ivory/25 focus:border-gold focus:outline-none"
                required
              />
              <p id="code-help" className="mt-2 text-center text-[11px] text-ivory/50">
                Enter the code exactly as issued — for example on your table card.
              </p>
              {demoHint && (
                <p className="mt-2 text-center text-[11px] text-goldlight/80">
                  Rehearsal code: <span className="font-extrabold tracking-[0.15em]">{demoHint}</span>
                </p>
              )}

              {error && (
                <p id="vote-error" role="alert" className="animate-pop mt-4 rounded-2xl border border-red-300/40 bg-red-950/60 px-4 py-3 text-center text-[12px] leading-relaxed text-red-100">
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting || !code.trim()} className="btn-gold mt-6 w-full">
                {submitting ? 'Recording your vote…' : 'Submit vote ✦'}
              </button>
              <p className="mt-4 text-center text-[10px] leading-relaxed tracking-[0.08em] text-ivory/40">
                One vote per code. Your identity is never recorded or displayed.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
