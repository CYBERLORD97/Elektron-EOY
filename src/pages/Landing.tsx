import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ElektronLogo } from '../components/Logo';
import { FlourishDivider, FrameCorners, LacePattern } from '../components/Ornaments';
import { StatusPill } from '../components/Layout';
import { getSettings } from '../lib/api';
import { BloomField, PointerBloom, Reveal } from '../components/motion';
import type { EventSettings } from '../lib/types';

const EVENT_INSTANT = new Date('2026-12-21T18:00:00+01:00').getTime(); // Africa/Lagos

function useCountdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const diff = Math.max(0, EVENT_INSTANT - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor(diff / 3600000) % 24,
    mins: Math.floor(diff / 60000) % 60,
    secs: Math.floor(diff / 1000) % 60,
    passed: diff === 0,
  };
}

const STEPS = [
  { n: '01', title: 'Browse the Nominees', body: 'View photographs of this year\u2019s Best Dressed nominees.' },
  { n: '02', title: 'Select Your Favourite', body: 'Choose the look you believe deserves the honour.' },
  { n: '03', title: 'Enter Your Name', body: 'Add your full name so your vote counts once — and only once.' },
  { n: '04', title: 'Submit Your Vote', body: 'Your vote is counted instantly and anonymously.' },
];

export function Landing() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const cd = useCountdown();

  useEffect(() => {
    getSettings().then(setSettings).catch(() => {});
  }, []);

  const open = settings?.voting_status === 'open';

  return (
    <div>
      {/* ── Hero: a digital interpretation of the invitation ── */}
      <section className="film-grain relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(22,143,130,0.16), transparent 60%), radial-gradient(ellipse 70% 50% at 50% 38%, rgba(185,154,85,0.10), transparent 65%), linear-gradient(180deg, #00231B 0%, #001B16 55%, #00150F 100%)',
          }}
        />
        <BloomField />
        <PointerBloom />
        <LacePattern className="pointer-events-none absolute inset-x-0 top-0 h-72 w-full text-gold/[0.045]" />
        <LacePattern className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full text-gold/[0.04]" />

        <div className="relative z-[2] mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14">
          <div className="relative border border-gold/45 px-5 py-14 text-center sm:px-10 sm:py-20">
            <FrameCorners />
            <div className="animate-fade-up">
              <ElektronLogo className="justify-center" />
            </div>

            <p className="eyebrow animate-fade-up delay-100a mt-8">Elektron Presents</p>

            <h1 className="animate-fade-up delay-200a mt-6 font-display leading-none">
              <span className="block text-2xl tracking-[0.5em] text-ivory/85 sm:text-3xl">THE</span>
              <span className="gold-text mt-2 block text-6xl font-medium tracking-[0.14em] sm:text-8xl">
                GRAND
              </span>
              <span className="gold-text block text-6xl font-medium tracking-[0.14em] sm:text-8xl">
                AFFAIR
              </span>
            </h1>

            <div className="animate-fade-up delay-300a mt-7 flex items-center justify-center gap-4">
              <span className="h-px w-12 bg-gold/50 sm:w-24" />
              <p className="text-[10px] font-medium uppercase tracking-[0.42em] text-ivory/85 sm:text-[12px]">
                An Evening of Excellence
              </p>
              <span className="h-px w-12 bg-gold/50 sm:w-24" />
            </div>

            <FlourishDivider className="animate-fade-up delay-300a mx-auto mt-6 h-5 w-60 text-gold/80" />

            <p className="animate-fade-up delay-400a mt-6 font-display text-3xl italic tracking-[0.22em] text-ivory sm:text-4xl">
              BEST DRESSED
            </p>
            <p className="animate-fade-up delay-400a mx-auto mt-4 max-w-xl text-[13px] leading-relaxed text-ivory/65 sm:text-sm">
              An evening of style, elegance and distinction. Celebrate the individuals who brought
              their finest looks to The Grand Affair.
            </p>

            <div className="animate-fade-up delay-400a mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/vote" className="btn-gold w-full sm:w-auto">
                Explore the Nominees
              </Link>
              <Link to="/results" className="btn-outline w-full sm:w-auto">
                View Live Results
              </Link>
            </div>

            <div className="animate-fade-up delay-400a mt-7">
              {settings && <StatusPill status={settings.voting_status} />}
              {!open && settings && (
                <p className="mt-3 text-[11px] tracking-[0.14em] text-ivory/50">
                  Voting opens at the celebration — you may still browse the nominees.
                </p>
              )}
            </div>

            <p className="mt-10 text-[10px] uppercase tracking-[0.38em] text-ivory/45">
              {settings?.event_date ?? '21 December 2026'} &nbsp;·&nbsp;{' '}
              {settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'}
            </p>
          </div>

          {/* Countdown */}
          {!cd.passed && (
            <div className="mt-10 text-center">
              <p className="text-[10px] uppercase tracking-[0.4em] text-gold/80">
                Until the celebration — 21 · 12 · 2026
              </p>
              <div className="mt-4 flex items-start justify-center gap-5 sm:gap-8" role="timer" aria-label="Countdown to the event">
                {[
                  { v: cd.days, l: 'Days' },
                  { v: cd.hours, l: 'Hours' },
                  { v: cd.mins, l: 'Minutes' },
                  { v: cd.secs, l: 'Seconds' },
                ].map((u, i) => (
                  <div key={u.l} className="flex items-start gap-5 sm:gap-8">
                    {i > 0 && <span className="pt-1 font-display text-2xl text-gold/60 sm:text-3xl">·</span>}
                    <div>
                      <span className="font-display text-4xl text-ivory sm:text-5xl">
                        {String(u.v).padStart(2, '0')}
                      </span>
                      <span className="mt-1 block text-[9px] uppercase tracking-[0.3em] text-ivory/45">{u.l}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── How to vote ── */}
      <section className="border-t border-gold/15 bg-forest/40">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal className="text-center">
            <p className="eyebrow">Your Voice, Counted</p>
            <h2 className="mt-3 font-display text-4xl tracking-[0.1em] text-ivory sm:text-5xl">HOW TO VOTE</h2>
            <FlourishDivider className="mx-auto mt-5 h-5 w-56 text-gold/80" />
          </Reveal>

          <ol className="mt-12 grid gap-px border border-gold/25 bg-gold/25 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} as="li" delay={i * 120} className="bg-midnight px-6 py-8 text-center">
                <span className="font-display text-4xl text-gold/90">{s.n}</span>
                <h3 className="mt-3 text-[12px] font-semibold uppercase tracking-[0.22em] text-ivory">{s.title}</h3>
                <p className="mt-2 text-[12px] leading-relaxed text-ivory/60">{s.body}</p>
              </Reveal>
            ))}
          </ol>

          <p className="mx-auto mt-8 max-w-2xl text-center text-[12px] leading-relaxed text-ivory/55">
            Each name may vote <strong className="text-goldlight">once only</strong>. Your name is kept
            privately by the organisers purely to prevent duplicate votes — the public leaderboard is
            fully anonymous.
          </p>
        </div>
      </section>

      {/* ── Event details ── */}
      <section className="relative">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <div>
              <p className="eyebrow">The Occasion</p>
              <h2 className="mt-3 font-display text-4xl tracking-[0.08em] text-ivory">
                Elektron End of Year Celebration
              </h2>
              <dl className="mt-8 divide-y divide-gold/20 border-y border-gold/25">
                {[
                  ['Event', 'The Grand Affair'],
                  ['Date', settings?.event_date ?? '21 December 2026'],
                  ['Venue', settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'],
                  ['Dress Code', 'Black Tie'],
                  ['Competition', 'Best Dressed — People\u2019s Choice'],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-6 py-4">
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">{k}</dt>
                    <dd className="text-right font-display text-lg text-ivory/90">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link to="/vote" className="btn-outline">
                  Meet the Nominees
                </Link>
                <p className="font-display text-lg italic text-ivory/60">“A Black Tie Event”</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
