import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ElektronLogo } from '../components/Logo';
import { FlourishDivider, LacePattern, RotatingBadge } from '../components/Ornaments';
import { StatusPill } from '../components/Layout';
import { Reveal, Tilt } from '../lib/motion';
import { getActiveNominees, getSettings } from '../lib/api';
import type { Category, EventSettings } from '../lib/types';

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
  { n: '01', title: 'Browse the looks', body: 'Meet the Best Dressed Male and Female nominees, up close.' },
  { n: '02', title: 'Pick your favourite', body: 'Tap the look you\u2019d crown — change your mind anytime before you submit.' },
  { n: '03', title: 'Enter your code', body: 'Pop in the unique code from your table card. One code, one vote.' },
  { n: '04', title: 'Watch it climb', body: 'Your vote lands instantly on the live leaderboard. Anonymous, always.' },
];

const PALETTE = [
  {
    name: 'Emerald Green',
    meaning: 'Prestige, growth & distinction.',
    swatch: 'radial-gradient(circle at 32% 30%, #0d5c43, #003B2D 62%, #001B16)',
  },
  {
    name: 'Antique Gold',
    meaning: 'Achievement & celebration.',
    swatch: 'radial-gradient(circle at 32% 30%, #e6cf9a, #B99A55 58%, #8a6f35)',
  },
  {
    name: 'Warm Ivory',
    meaning: 'Elegance & timelessness.',
    swatch: 'radial-gradient(circle at 32% 30%, #fffaf0, #F1E8D8 58%, #d9c9a8)',
  },
];

const MARQUEE = ['Best Dressed Male', 'Best Dressed Female', "People\u2019s Choice", 'Live Voting', 'The Grand Affair', 'Black Tie'];

function Marquee() {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {MARQUEE.map((m) => (
        <span key={m} className="flex items-center whitespace-nowrap">
          <span className="px-5 font-display text-sm font-bold uppercase tracking-[0.3em] text-ivory/90">{m}</span>
          <span className="text-gold">✦</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative overflow-hidden border-y border-gold/30 bg-forest/70 py-3.5">
      <div className="animate-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

function CategoryCard({
  category,
  glyph,
  blurb,
  count,
  accent,
}: {
  category: Category;
  glyph: string;
  blurb: string;
  count: number | null;
  accent: 'teal' | 'gold';
}) {
  const isTeal = accent === 'teal';
  return (
    <Reveal>
      <Tilt max={5}>
        <Link
          to={`/vote?cat=${category}`}
          className="group relative block overflow-hidden rounded-[2rem] border border-white/10 p-7 transition-shadow duration-500 hover:shadow-luxe sm:p-9"
          style={{
            background: isTeal
              ? 'linear-gradient(140deg,#0A4A36 0%,#003B2D 45%,#001B16 100%)'
              : 'linear-gradient(140deg,#3a2d10 0%,#5c4718 30%,#003B2D 75%,#001B16 100%)',
          }}
          aria-label={`Vote for Best Dressed ${isTeal ? 'Male' : 'Female'}`}
        >
          <span
            className="pointer-events-none absolute -right-4 -top-10 select-none font-display text-[11rem] font-extrabold leading-none text-white/[0.07] transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-6 sm:text-[15rem]"
            aria-hidden="true"
          >
            {glyph}
          </span>
          <span
            className={`pointer-events-none absolute -left-16 -bottom-20 h-48 w-48 rounded-full blur-3xl transition-opacity duration-700 ${
              isTeal ? 'bg-brandteal/30 group-hover:bg-brandteal/45' : 'bg-gold/25 group-hover:bg-gold/40'
            }`}
            aria-hidden="true"
          />
          <span className="relative block" style={{ transform: 'translateZ(30px)' }}>
            <span className="eyebrow">People\u2019s Choice</span>
            <span className="mt-3 block font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-ivory sm:text-5xl">
              Best Dressed
              <span className={`block ${isTeal ? 'text-brandteal' : 'gold-text'}`}>
                {isTeal ? 'Male' : 'Female'}
                <span className="font-accent normal-case italic"> ✦</span>
              </span>
            </span>
            <span className="mt-4 block max-w-sm text-[13px] leading-relaxed text-ivory/70">{blurb}</span>
            <span className="mt-7 inline-flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.24em] text-ivory">
              <span className={`flex h-10 w-10 items-center justify-center rounded-full text-midnight transition-transform duration-300 group-hover:translate-x-1.5 ${isTeal ? 'bg-brandteal text-ivory' : 'bg-gold'}`}>
                →
              </span>
              Meet the nominees
              {count !== null && <span className="text-ivory/50 normal-case tracking-normal">· {count} in the running</span>}
            </span>
          </span>
        </Link>
      </Tilt>
    </Reveal>
  );
}

export function Landing() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [counts, setCounts] = useState<Record<Category, number | null>>({ male: null, female: null });
  const cd = useCountdown();

  useEffect(() => {
    getSettings().then(setSettings).catch(() => {});
    getActiveNominees()
      .then((ns) =>
        setCounts({
          male: ns.filter((n) => n.category === 'male').length,
          female: ns.filter((n) => n.category === 'female').length,
        }),
      )
      .catch(() => {});
  }, []);

  const open = settings?.voting_status === 'open';

  return (
    <div>
      {/* ───────────────────────── Hero ───────────────────────── */}
      <section className="grain relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 85% 10%, rgba(22,143,130,0.28), transparent 60%), radial-gradient(ellipse 60% 45% at 5% 85%, rgba(185,154,85,0.18), transparent 60%), linear-gradient(160deg,#00271E 0%,#001B16 52%,#001912 100%)',
          }}
        />
        <span className="animate-orb pointer-events-none absolute -top-24 right-[8%] h-72 w-72 rounded-full bg-brandteal/20 blur-3xl" aria-hidden="true" />
        <span className="animate-orb pointer-events-none absolute bottom-0 left-[-4rem] h-80 w-80 rounded-full bg-gold/15 blur-3xl" style={{ animationDelay: '-6s' }} aria-hidden="true" />
        <LacePattern className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full text-gold/[0.05]" />
        <span
          className="pointer-events-none absolute -bottom-8 right-0 select-none font-display text-[26vw] font-extrabold leading-none text-transparent lg:text-[19rem]"
          style={{ WebkitTextStroke: '1px rgba(241,232,216,0.07)' }}
          aria-hidden="true"
        >
          2026
        </span>

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto] lg:gap-6">
            <div className="relative">
              <span className="animate-floaty pointer-events-none absolute -top-3 right-2 hidden text-3xl text-gold sm:block" style={{ ['--tilt' as string]: '8deg' }} aria-hidden="true">
                ✦
              </span>

              <div className="animate-fade-up inline-flex items-center gap-3 rounded-full border border-gold/40 bg-white/[0.04] py-1.5 pl-2 pr-4 backdrop-blur">
                <ElektronLogo className="h-6" />
                <span className="h-3 w-px bg-gold/40" aria-hidden="true" />
                <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-ivory/80">Presents</span>
              </div>

              <h1 className="mt-8 font-display uppercase leading-[0.88] tracking-tight">
                <span className="line-mask">
                  <span className="line-inner text-[15vw] font-extrabold text-ivory sm:text-8xl lg:text-[7.5rem]">
                    The Grand
                  </span>
                </span>
                <span className="line-mask pb-2">
                  <span
                    className="line-inner gold-text ml-[6%] inline-block -rotate-2 font-accent text-[16vw] font-medium normal-case italic tracking-normal sm:text-9xl lg:text-[8.5rem]"
                    style={{ animationDelay: '0.15s' }}
                  >
                    Affair
                  </span>
                </span>
                <span className="line-mask mt-1">
                  <span className="line-inner text-outline text-[9.5vw] font-extrabold tracking-[0.08em] sm:text-6xl lg:text-7xl" style={{ animationDelay: '0.3s' }}>
                    Best Dressed
                  </span>
                </span>
              </h1>

              <p className="animate-fade-up delay-400a mt-7 max-w-xl text-[15px] leading-relaxed text-ivory/70">
                Two titles, one unforgettable night. Meet the nominees for{' '}
                <strong className="text-ivory">Best Dressed Male</strong> and{' '}
                <strong className="text-ivory">Best Dressed Female</strong> — then cast your vote and
                watch the People\u2019s Choice leaderboard light up live.
              </p>

              <div className="animate-fade-up delay-500a mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link to="/vote" className="btn-gold">
                  Explore the nominees →
                </Link>
                <Link to="/results" className="btn-outline">
                  Live results
                </Link>
                {settings && <StatusPill status={settings.voting_status} className="self-start sm:self-auto" />}
              </div>
              {settings && !open && (
                <p className="animate-fade-up delay-500a mt-3 text-[12px] text-ivory/50">
                  Voting opens at the celebration — feel free to browse the nominees now.
                </p>
              )}

              <div className="animate-fade-up delay-600a mt-9 flex flex-wrap gap-2.5" aria-label="Event details">
                {[
                  ['21 · 12 · 2026', '0deg'],
                  ['The Hall of Odin, Ikate Elegushi', '-1.5deg'],
                  ['Black Tie', '1.5deg'],
                ].map(([label, tilt]) => (
                  <span
                    key={label}
                    className="animate-floaty rounded-full border border-gold/35 bg-midnight/50 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-goldlight backdrop-blur"
                    style={{ ['--tilt' as string]: tilt, animationDelay: `${Math.random() * 2}s` }}
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="animate-fade-up delay-300a relative mx-auto lg:mx-0">
              <RotatingBadge className="hidden sm:block" size={210} />
              <span className="animate-wiggle absolute -left-8 -top-4 rounded-2xl bg-gold px-3.5 py-2 font-display text-[11px] font-extrabold uppercase tracking-[0.18em] text-midnight shadow-luxe" aria-hidden="true">
                Vote live ✦
              </span>
            </div>
          </div>

          {/* Countdown */}
          {!cd.passed && (
            <div className="animate-fade-up delay-600a mt-14 flex flex-wrap items-center gap-3 sm:gap-4">
              <span className="text-[10px] font-bold uppercase tracking-[0.32em] text-ivory/50">
                Doors open in
              </span>
              {[
                { v: cd.days, l: 'Days' },
                { v: cd.hours, l: 'Hours' },
                { v: cd.mins, l: 'Mins' },
                { v: cd.secs, l: 'Secs' },
              ].map((u) => (
                <span key={u.l} className="flex items-baseline gap-1.5 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2 backdrop-blur">
                  <span className="font-display text-2xl font-extrabold tabular-nums text-ivory">
                    {String(u.v).padStart(2, '0')}
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-gold">{u.l}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <Marquee />

      {/* ─────────────────── Categories ─────────────────── */}
      <section className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">The People\u2019s Choice</p>
              <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ivory sm:text-6xl">
                Two crowns.{' '}
                <span className="font-accent font-medium italic text-goldlight">One night.</span>
              </h2>
            </div>
            <p className="max-w-xs text-[13px] leading-relaxed text-ivory/60">
              Best Dressed is awarded to one Male and one Female nominee — chosen entirely by you.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <CategoryCard
            category="male"
            glyph="♂"
            accent="teal"
            count={counts.male}
            blurb="Sharp tailoring, confident colour, effortless polish. Tap through and find your Male frontrunner."
          />
          <CategoryCard
            category="female"
            glyph="♀"
            accent="gold"
            count={counts.female}
            blurb="Glamour, grace and a little drama. Browse the Female nominees and crown your favourite."
          />
        </div>
      </section>

      {/* ─────────────────── How to vote ─────────────────── */}
      <section className="border-t border-gold/15 bg-forest/35">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <Reveal className="text-center">
            <p className="eyebrow">Four quick steps</p>
            <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ivory sm:text-5xl">
              Voting, <span className="font-accent font-medium italic text-goldlight">made easy</span>
            </h2>
            <FlourishDivider className="mx-auto mt-5 h-5 w-52 text-gold/70" />
          </Reveal>

          <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            <span className="pointer-events-none absolute left-0 right-0 top-8 hidden border-t border-dashed border-gold/30 lg:block" aria-hidden="true" />
            {STEPS.map((s, i) => (
              <Reveal key={s.n} as="li" delay={i * 120} className="relative">
                <span className="text-outline-gold font-display text-7xl font-extrabold leading-none">{s.n}</span>
                <h3 className="mt-4 font-display text-xl font-bold text-ivory">{s.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ivory/60">{s.body}</p>
              </Reveal>
            ))}
          </ol>

          <Reveal delay={150}>
            <p className="mx-auto mt-12 max-w-xl rounded-full border border-gold/35 bg-midnight/60 px-6 py-3 text-center text-[12px] text-ivory/70">
              ✦ &nbsp;Each voting code works <strong className="text-goldlight">once only</strong> — keep it safe, and vote with your whole heart.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ─────────────────── Details + palette ─────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <p className="eyebrow">The occasion</p>
            <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ivory sm:text-5xl">
              An evening of{' '}
              <span className="font-accent font-medium italic text-goldlight">excellence</span>
            </h2>
            <dl className="mt-9 divide-y divide-gold/20 border-y border-gold/25">
              {[
                ['Event', 'The Grand Affair'],
                ['Date', settings?.event_date ?? '21 December 2026'],
                ['Venue', settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'],
                ['Dress code', 'Black Tie'],
                ['Titles', 'Best Dressed Male · Female'],
              ].map(([k, v]) => (
                <div key={k} className="group flex items-baseline justify-between gap-6 py-4 transition-colors hover:bg-white/[0.03]">
                  <dt className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-gold">{k}</dt>
                  <dd className="text-right font-display text-lg font-semibold text-ivory/90 transition-transform duration-300 group-hover:-translate-x-1">{v}</dd>
                </div>
              ))}
            </dl>
            <Link to="/vote" className="btn-gold mt-9">
              Meet the nominees →
            </Link>
          </Reveal>

          <Reveal delay={150}>
            <p className="eyebrow">Colour palette</p>
            <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ivory sm:text-5xl">
              Tonight\u2019s <span className="font-accent font-medium italic text-goldlight">colours</span>
            </h2>
            <div className="mt-10 grid grid-cols-3 gap-4 text-center sm:gap-6">
              {PALETTE.map((c, i) => (
                <Reveal key={c.name} delay={i * 140}>
                  <div
                    className="group mx-auto aspect-square w-full max-w-[140px] cursor-default rounded-full border border-gold/50 shadow-luxe transition-transform duration-500 hover:scale-110 hover:-rotate-6"
                    style={{ background: c.swatch }}
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 font-display text-base font-bold uppercase tracking-wide text-goldlight sm:text-lg">
                    {c.name}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-ivory/55">{c.meaning}</p>
                </Reveal>
              ))}
            </div>
            <p className="mt-10 text-center font-accent text-2xl italic text-ivory/70">
              “A Black Tie Event” ✦
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
