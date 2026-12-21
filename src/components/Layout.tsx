import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ElektronLogo } from './Logo';
import { getSettings, subscribeLive } from '../lib/api';
import type { EventSettings } from '../lib/types';

export function StatusPill({
  status,
  className = '',
}: {
  status: 'open' | 'closed';
  className?: string;
}) {
  const open = status === 'open';
  return (
    <span
      className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] shadow-sm backdrop-blur-md ${
        open ? 'border-white/30 bg-black/[0.35] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_10px_rgba(0,27,22,0.20)]' : 'border-white/25 bg-black/[0.25] text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
      } ${className}`}
      aria-label={open ? 'Voting is open' : 'Voting is closed'}
    >
      <span className="relative flex h-1.5 w-1.5">
        {open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${open ? 'bg-gold' : 'bg-white/40'}`} />
      </span>
      {open ? 'Voting Open' : 'Voting Closed'}
    </span>
  );
}

/* ── Footer artwork: tonal mandala, paisley sprigs, gold filigree corners ── */

function FooterMandala({ className = '' }: { className?: string }) {
  const petals = Array.from({ length: 24 }, (_, i) => i * 15);
  const dots = Array.from({ length: 48 }, (_, i) => i * 7.5);
  return (
    <svg viewBox="0 0 400 400" fill="none" aria-hidden="true" className={className}>
      <circle cx="200" cy="200" r="56" stroke="#0F5C46" strokeWidth="1.1" opacity="0.7" />
      <circle cx="200" cy="200" r="64" stroke="#0F5C46" strokeWidth="0.8" strokeDasharray="2 5" opacity="0.7" />
      {petals.map((a) => (
        <path
          key={a}
          d="M200 118 C212 138 212 160 200 176 C188 160 188 138 200 118 Z"
          stroke="#10634A"
          strokeWidth="1"
          opacity="0.75"
          transform={`rotate(${a} 200 200)`}
        />
      ))}
      <circle cx="200" cy="200" r="92" stroke="#0C4A38" strokeWidth="0.9" opacity="0.6" />
      {petals.map((a) => (
        <path
          key={`o${a}`}
          d="M200 60 C216 88 216 118 200 136 C184 118 184 88 200 60 Z"
          stroke="#0E5842"
          strokeWidth="1"
          opacity="0.55"
          transform={`rotate(${a + 7.5} 200 200)`}
        />
      ))}
      <circle cx="200" cy="200" r="152" stroke="#0C4A38" strokeWidth="0.9" opacity="0.5" />
      <circle cx="200" cy="200" r="160" stroke="#0C4A38" strokeWidth="0.7" strokeDasharray="1.5 6" opacity="0.6" />
      {dots.map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <circle
            key={a}
            cx={200 + 186 * Math.cos(rad)}
            cy={200 + 186 * Math.sin(rad)}
            r="1.7"
            fill="#126450"
            opacity="0.65"
          />
        );
      })}
      {petals.map((a) => (
        <path
          key={`t${a}`}
          d="M200 16 C206 29 206 40 200 47 C194 40 194 29 200 16 Z"
          stroke="#0C4A38"
          strokeWidth="0.9"
          opacity="0.5"
          transform={`rotate(${a} 200 200)`}
        />
      ))}
    </svg>
  );
}

function PaisleySprig({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <path
        d="M40 6 C40 6 66 28 66 46 C66 62 54 74 40 74 C26 74 15 63 15 50 C15 38 24 30 33 28 C29 34 30 41 36 43 C42 45 47 41 47 35 C47 29 42 26 38 27"
        stroke="#126450"
        strokeWidth="1.4"
        opacity="0.8"
      />
      <path
        d="M40 22 C40 22 54 35 54 46 C54 55 48 62 40 62 C32 62 26 56 26 49 C26 42 31 38 36 37"
        stroke="#126450"
        strokeWidth="1.1"
        opacity="0.7"
      />
      <circle cx="40" cy="50" r="2.4" fill="#146650" opacity="0.8" />
    </svg>
  );
}

function GoldCorner({ className = '' }: { className?: string }) {
  const knots = [64, 140, 216, 292];
  return (
    <svg viewBox="0 0 400 240" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="footer-gold-band" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C9A961" stopOpacity="0" />
          <stop offset="14%" stopColor="#D8BE82" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#B99A55" stopOpacity="0.95" />
          <stop offset="88%" stopColor="#A5853F" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#A5853F" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <g transform="translate(2 206) rotate(-26)">
        <line x1="0" y1="-6" x2="372" y2="-6" stroke="url(#footer-gold-band)" strokeWidth="1.4" />
        <line x1="0" y1="6" x2="372" y2="6" stroke="url(#footer-gold-band)" strokeWidth="1.4" />
        {knots.map((x) => (
          <rect
            key={x}
            x={x - 6}
            y="-6"
            width="12"
            height="12"
            transform={`rotate(45 ${x} 0)`}
            stroke="url(#footer-gold-band)"
            strokeWidth="1.2"
            fill="none"
          />
        ))}
        <g transform="translate(178 0)">
          <rect x="-15" y="-15" width="30" height="30" transform="rotate(45)" stroke="url(#footer-gold-band)" strokeWidth="1.3" fill="none" />
          <rect x="-9" y="-9" width="18" height="18" transform="rotate(45)" stroke="url(#footer-gold-band)" strokeWidth="1" fill="none" />
          <circle r="2.6" fill="#D8BE82" />
          <circle cx="-25" cy="0" r="1.8" fill="#C9A961" />
          <circle cx="25" cy="0" r="1.8" fill="#C9A961" />
          <circle cx="0" cy="-25" r="1.8" fill="#C9A961" />
          <circle cx="0" cy="25" r="1.8" fill="#C9A961" />
        </g>
        <path d="M372 0 C384 -8 392 2 386 10 C381 16 374 12 376 6" stroke="url(#footer-gold-band)" strokeWidth="1.3" fill="none" />
        <circle cx="354" cy="0" r="2.2" fill="#D8BE82" />
      </g>
    </svg>
  );
}

export function Layout() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const location = useLocation();

  useEffect(() => {
    let alive = true;
    const load = () => {
      getSettings().then((s) => alive && setSettings(s)).catch(() => {});
    };
    load();
    const unsub = subscribeLive(load);
    return () => {
      alive = false;
      unsub();
    };
  }, [location.pathname]);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `px-1 py-2 text-[11px] font-semibold uppercase tracking-[0.28em] transition-colors ${
      isActive ? 'text-goldlight' : 'text-ivory/70 hover:text-ivory'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFAF6]">
      <header className="sticky top-0 z-40 border-b border-gold/30 bg-forest/95 shadow-[0_4px_20px_rgba(0,27,22,0.15)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3" aria-label="The Grand Affair">
            <ElektronLogo tone="white" />
          </Link>
          <nav className="flex items-center gap-3 sm:gap-7" aria-label="Primary">
            <NavLink to="/vote" className={linkCls}>
              Vote
            </NavLink>
            <NavLink to="/results" className={linkCls}>
              Results
            </NavLink>
            <NavLink to="/admin" className={linkCls}>
              Admin
            </NavLink>
            {settings && <StatusPill status={settings.voting_status} className="hidden md:inline-flex" />}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer
        className="relative overflow-hidden border-t border-gold/20"
        style={{
          backgroundColor: '#010806',
          backgroundImage:
            'radial-gradient(ellipse 72% 62% at 50% 36%, #07382A 0%, #04231A 44%, #02120D 74%, #010806 100%), linear-gradient(180deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 68%, rgba(0,0,0,0.38) 100%)',
        }}
      >
        <FooterMandala className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.65]" />
        <PaisleySprig className="pointer-events-none absolute left-[5%] top-[14%] h-20 w-20 -rotate-12 opacity-40" />
        <PaisleySprig className="pointer-events-none absolute right-[6%] top-[8%] h-24 w-24 rotate-[118deg] opacity-35" />
        <PaisleySprig className="pointer-events-none absolute bottom-[4%] left-[13%] h-16 w-16 rotate-[38deg] opacity-30" />
        <GoldCorner className="pointer-events-none absolute -bottom-4 left-0 h-[240px] w-[400px] max-w-none opacity-90" />
        <GoldCorner className="pointer-events-none absolute -bottom-4 right-0 h-[240px] w-[400px] max-w-none -scale-x-100 opacity-90" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-12 text-center sm:px-6">
          <div className="relative flex justify-center">
            <span className="relative px-6 pb-1">
              <ElektronLogo variant="light" tone="white" heightClass="h-14 md:h-16" />
            </span>
          </div>
          <p
            className="mt-6 font-display text-2xl tracking-[0.22em]"
            style={{
              backgroundImage: 'linear-gradient(180deg, #E8D5A4 0%, #C9A85E 45%, #A5853F 78%, #CBB276 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            THE GRAND AFFAIR
          </p>
          <p className="mt-2 text-[10px] uppercase tracking-[0.34em] text-ivory/60">
            {settings?.event_tagline ?? 'An Evening of Excellence'}
          </p>
        </div>
      </footer>
    </div>
  );
}
