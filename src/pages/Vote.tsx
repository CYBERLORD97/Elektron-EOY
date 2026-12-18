import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { castVote, getActiveNominees, getSettings } from '../lib/api';
import { isDemoMode } from '../lib/supabase';
import { isValidFullName, normalizeName } from '../lib/names';
import type { CastVoteError, EventSettings, Nominee } from '../lib/types';
import { NomineePhoto } from '../components/NomineePhoto';
import { StatusPill } from '../components/Layout';
import { FlourishDivider, FrameCorners } from '../components/Ornaments';
import { BloomField } from '../components/motion';

const ERROR_MESSAGES: Record<CastVoteError, string> = {
  INVALID_NAME:
    'Please enter your full name — first name and surname — exactly as you would sign it.',
  NAME_ALREADY_USED:
    'This name has already voted. Each name can vote once only — please check you entered your name correctly, and ask an organiser if you need assistance.',
  VOTING_CLOSED: 'Voting has now closed. Thank you for being part of The Grand Affair.',
  NOMINEE_UNAVAILABLE: 'This nominee is no longer available for voting. Please choose another nominee.',
  NETWORK_ERROR: 'We couldn\u2019t reach the voting service. Please check your connection and try again — your vote has not been recorded.',
};

function CheckMark() {
  return (
    <svg viewBox="0 0 96 96" className="mx-auto h-24 w-24" aria-hidden="true">
      <circle
        cx="48"
        cy="48"
        r="45"
        fill="none"
        stroke="#B99A55"
        strokeWidth="1.6"
        strokeDasharray="283"
        strokeDashoffset="283"
        style={{ animation: 'drawCheck 0.9s ease forwards' }}
      />
      <path
        d="M32 49l11 11 22-24"
        fill="none"
        stroke="#B99A55"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="48"
        strokeDashoffset="48"
        style={{ animation: 'drawCheck 0.55s ease 0.55s forwards' }}
      />
    </svg>
  );
}

export function Vote() {
  const [nominees, setNominees] = useState<Nominee[] | null>(null);
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [voterName, setVoterName] = useState('');
  const [confirmedName, setConfirmedName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Nominee | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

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
      const t = window.setTimeout(() => nameInputRef.current?.focus(), 120);
      return () => window.clearTimeout(t);
    }
  }, [modalOpen]);

  const selected = useMemo(
    () => nominees?.find((n) => n.id === selectedId) ?? null,
    [nominees, selectedId],
  );
  const votingOpen = settings?.voting_status === 'open';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || submitting) return;
    const name = normalizeName(voterName);
    if (!isValidFullName(name)) {
      setError(ERROR_MESSAGES.INVALID_NAME);
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await castVote(name, selected.id);
    setSubmitting(false);
    if (res.ok) {
      setModalOpen(false);
      setConfirmed(selected);
      setConfirmedName(name);
      setVoterName('');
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
        <div className="animate-fade-up relative border border-gold/45 px-6 py-14 text-center sm:px-12">
          <FrameCorners />
          <CheckMark />
          <h1 className="gold-text mt-8 font-display text-4xl font-medium tracking-[0.12em] sm:text-5xl">
            YOUR VOTE HAS BEEN COUNTED
          </h1>
          <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-ivory/70">
            Thank you for being part of The Grand Affair. Your participation makes this celebration
            even more special.
          </p>
          <div className="mx-auto mt-8 flex max-w-sm items-center gap-4 border border-gold/30 bg-forest/50 px-4 py-3 text-left">
            <div className="h-16 w-12 shrink-0 overflow-hidden">
              <NomineePhoto nominee={confirmed} />
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-gold">You voted for</p>
              <p className="font-display text-xl text-ivory">{confirmed.full_name}</p>
              {confirmed.department && <p className="text-[11px] text-ivory/55">{confirmed.department}</p>}
            </div>
          </div>
          {confirmedName && (
            <p className="mt-6 text-[11px] tracking-[0.14em] text-ivory/45">
              Recorded under the name “{confirmedName}” — this name cannot vote again.
            </p>
          )}
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/results" className="btn-gold w-full sm:w-auto">
              View Live Results
            </Link>
            <button
              type="button"
              className="btn-outline w-full sm:w-auto"
              onClick={() => setConfirmed(null)}
            >
              Back to Nominees
            </button>
          </div>
          <p className="mt-10 text-[10px] uppercase tracking-[0.34em] text-ivory/40">
            The Grand Affair · {settings?.event_date ?? '21 December 2026'}
          </p>
        </div>
      </section>
    );
  }


  /* ── Gallery ── */
  return (
    <div>
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(22,143,130,0.15), transparent 60%), linear-gradient(180deg,#00231B,#001B16)',
          }}
        />
        <BloomField soft />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-12 text-center sm:px-6 sm:pt-16">
          <p className="eyebrow animate-fade-up">Elektron End of Year Celebration</p>
          <h1 className="animate-fade-up delay-100a mt-4 font-display text-5xl tracking-[0.12em] text-ivory sm:text-6xl">
            BEST <span className="gold-text">DRESSED</span>
          </h1>
          <FlourishDivider className="animate-fade-up delay-200a mx-auto mt-5 h-5 w-56 text-gold/80" />
          <p className="animate-fade-up delay-200a mx-auto mt-5 max-w-xl text-[13px] leading-relaxed text-ivory/65">
            Select the nominee whose look you admire most, then cast your vote with your full
            name. One name, one vote.
          </p>
          {settings && (
            <div className="mt-5">
              <StatusPill status={settings.voting_status} />
            </div>
          )}
          {settings && !votingOpen && (
            <div className="mx-auto mt-6 max-w-xl border border-gold/40 bg-forest/60 px-5 py-4" role="status">
              <p className="font-display text-lg tracking-[0.08em] text-goldlight">Voting has closed</p>
              <p className="mt-1 text-[12px] text-ivory/65">
                Thank you to everyone who voted. The final results are on the{' '}
                <Link to="/results" className="text-gold underline underline-offset-4 hover:text-goldlight">
                  live leaderboard
                </Link>
                .
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="bg-ivory text-ink">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          {loadError && (
            <div className="mx-auto max-w-lg border border-red-900/30 bg-red-50 px-6 py-8 text-center" role="alert">
              <p className="font-display text-2xl text-red-900">We couldn’t load the nominees</p>
              <p className="mt-2 text-sm text-red-900/70">Please check your connection and refresh the page.</p>
              <button type="button" className="mt-5 bg-forest px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-ivory" onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}

          {nominees === null && !loadError && (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading nominees">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] bg-forest/15" />
                  <div className="mt-3 h-4 w-2/3 bg-forest/20" />
                  <div className="mt-2 h-3 w-1/2 bg-forest/15" />
                </div>
              ))}
            </div>
          )}

          {nominees && nominees.length === 0 && (
            <div className="mx-auto max-w-lg px-6 py-16 text-center">
              <p className="font-display text-6xl text-gold">✦</p>
              <h2 className="mt-4 font-display text-3xl text-forest">Nominees coming soon</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink/65">
                The Best Dressed nominees will be revealed at the celebration. Please check back
                shortly — voting will open once photographs are published.
              </p>
            </div>
          )}

          {nominees && nominees.length > 0 && (
            <div
              role="radiogroup"
              aria-label="Best Dressed nominees — select one"
              className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
            >
              {nominees.map((n, idx) => {
                const isSel = selectedId === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    role="radio"
                    aria-checked={isSel}
                    onClick={() => setSelectedId(n.id)}
                    className={`group relative bg-[#FBF7EE] text-left shadow-card transition-all duration-300 focus-visible:outline-gold ${
                      isSel ? 'ring-2 ring-gold ring-offset-2 ring-offset-ivory' : 'ring-1 ring-forest/15 hover:ring-gold/60'
                    }`}
                    style={{ animationDelay: `${idx * 60}ms` }}
                  >
                    <span className="relative block aspect-[3/4] overflow-hidden">
                      <NomineePhoto
                        nominee={n}
                        imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                      <span
                        className={`absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold ${
                          isSel
                            ? 'border-gold bg-gold text-midnight'
                            : 'border-ivory/70 bg-midnight/45 text-ivory'
                        }`}
                        aria-hidden="true"
                      >
                        {isSel ? '✓' : String(idx + 1).padStart(2, '0')}
                      </span>
                      {isSel && (
                        <span className="absolute inset-x-0 bottom-0 bg-gold px-3 py-1.5 text-center text-[9px] font-bold uppercase tracking-[0.3em] text-midnight">
                          Selected
                        </span>
                      )}
                    </span>
                    <span className="block px-3.5 py-3.5 sm:px-4">
                      <span className="block truncate font-display text-lg leading-tight text-forest sm:text-[22px]">
                        {n.full_name}
                      </span>
                      {n.department && (
                        <span className="mt-0.5 block truncate text-[10px] uppercase tracking-[0.18em] text-ink/55">
                          {n.department}
                        </span>
                      )}
                      <span
                        className={`mt-3 block border py-2 text-center text-[10px] font-bold uppercase tracking-[0.26em] transition-colors ${
                          isSel
                            ? 'border-gold bg-gold text-midnight'
                            : 'border-forest/35 text-forest group-hover:border-gold group-hover:text-gold'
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

          <p className="mx-auto mt-10 max-w-xl text-center text-[11px] leading-relaxed tracking-[0.06em] text-ink/55">
            You may change your selection as many times as you like before submitting. Once your
            vote is cast under your name, that name cannot vote again.
          </p>
        </div>
      </section>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 z-30 border-t border-gold/30 bg-midnight/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-5 sm:px-6">
          <div className="min-w-0 flex-1">
            {selected ? (
              <p className="truncate text-[12px] text-ivory/85">
                <span className="text-[9px] font-semibold uppercase tracking-[0.28em] text-gold">Selected · </span>
                <span className="font-display text-lg">{selected.full_name}</span>
              </p>
            ) : (
              <p className="text-[11px] uppercase tracking-[0.22em] text-ivory/50">Select a nominee to vote</p>
            )}
          </div>
          <button
            type="button"
            disabled={!selected || !votingOpen}
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className="btn-gold shrink-0 px-5 py-3 sm:px-8"
          >
            {votingOpen ? 'Cast Your Vote' : 'Voting Closed'}
          </button>
        </div>
      </div>

      {/* ── Voting-code modal ── */}
      {modalOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-midnight/85 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vote-modal-title"
          onClick={() => !submitting && setModalOpen(false)}
        >
          <div
            className="animate-fade-up relative max-h-[92vh] w-full max-w-md overflow-y-auto border border-gold/50 bg-midnight px-6 py-8 shadow-luxe sm:px-8"
            onClick={(e) => e.stopPropagation()}
          >
            <FrameCorners inset="inset-2" />
            <button
              type="button"
              aria-label="Close"
              disabled={submitting}
              onClick={() => setModalOpen(false)}
              className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center border border-gold/40 text-ivory/70 transition-colors hover:border-gold hover:text-ivory"
            >
              ✕
            </button>

            <p className="eyebrow text-center">Cast Your Vote</p>
            <h2 id="vote-modal-title" className="mt-3 text-center font-display text-3xl tracking-[0.06em] text-ivory">
              You are voting for
            </h2>

            <div className="mt-5 flex items-center gap-4 border border-gold/30 bg-forest/50 px-4 py-3">
              <div className="h-20 w-14 shrink-0 overflow-hidden">
                <NomineePhoto nominee={selected} />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-2xl leading-tight text-ivory">{selected.full_name}</p>
                {selected.department && <p className="truncate text-[11px] text-ivory/60">{selected.department}</p>}
                <button
                  type="button"
                  className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold underline-offset-4 hover:underline"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                >
                  Change selection
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6" noValidate={false}>
              <label htmlFor="voter-name" className="text-[10px] font-semibold uppercase tracking-[0.3em] text-goldlight">
                Your full name
              </label>
              <input
                id="voter-name"
                ref={nameInputRef}
                value={voterName}
                onChange={(e) => {
                  setVoterName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Adaeze Okafor"
                autoComplete="name"
                autoCapitalize="words"
                spellCheck={false}
                maxLength={80}
                aria-describedby={error ? 'vote-error' : 'name-help'}
                className="mt-2 w-full border border-gold/40 bg-deepbg px-4 py-3.5 text-center text-lg font-semibold tracking-[0.08em] text-ivory placeholder:text-ivory/25 focus:border-gold focus:outline-none"
                required
              />
              <p id="name-help" className="mt-2 text-center text-[11px] leading-relaxed text-ivory/50">
                Enter your full name as you would sign it. One name, one vote — your name is kept
                privately by the organisers and never shown publicly.
              </p>
              {isDemoMode && (
                <p className="mt-2 text-center text-[11px] text-goldlight/80">
                  Rehearsal mode: any full name that hasn’t voted yet will work.
                </p>
              )}

              {error && (
                <p id="vote-error" role="alert" className="mt-4 border border-red-300/40 bg-red-950/60 px-4 py-3 text-center text-[12px] leading-relaxed text-red-100">
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting || !voterName.trim()} className="btn-gold mt-6 w-full">
                {submitting ? 'Recording your vote…' : 'Submit Vote'}
              </button>
              <p className="mt-4 text-center text-[10px] leading-relaxed tracking-[0.08em] text-ivory/40">
                One vote per name. Results are anonymous — names are never published.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
