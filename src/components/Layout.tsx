import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ElektronLogo } from './Logo';
import { CornerFlourish, FlourishDivider, LacePattern } from './Ornaments';
import { getSettings, subscribeLive } from '../lib/api';
import { isDemoMode } from '../lib/supabase';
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
      className={`inline-flex items-center gap-2 border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] backdrop-blur-sm ${
        open ? 'border-gold/60 bg-[#001B16]/90 text-goldlight' : 'border-white/25 bg-black/50 text-white/70'
      } ${className}`}
      aria-label={open ? 'Voting is open' : 'Voting is closed'}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-gold animate-pulse-dot' : 'bg-white/40'}`}
      />
      {open ? 'Voting Open' : 'Voting Closed'}
    </span>
  );
}

function DemoBanner() {
  if (!isDemoMode) return null;
  return (
    <div className="bg-gold px-4 py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-midnight">
      Rehearsal mode — connect Supabase to go live · Admin: admin@elektron.example
    </div>
  );
}

export function Layout() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const location = useLocation();

  useEffect(() => {
    let alive = true;
    const load = () => getSettings().then((s) => alive && setSettings(s)).catch(() => {});
    load();
    const unsub = subscribeLive(load);
    return () => {
      alive = false;
      unsub();
    };
  }, [location.pathname]);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `px-1 py-2 text-[11px] font-semibold uppercase tracking-[0.28em] transition-colors ${
      isActive ? 'text-black' : 'text-black/55 hover:text-black'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFAF6]">
      <DemoBanner />
      <header className="sticky top-0 z-40 border-b border-black/10 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3" aria-label="The Grand Affair — home">
            <ElektronLogo variant="dark" />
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

      <footer className="relative overflow-hidden border-t border-gold/25 bg-forest">
        {/* gold damask rising from the bottom corners, like the invite */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-80 w-[28rem] max-w-[72vw]"
          style={{
            WebkitMaskImage: 'radial-gradient(ellipse 95% 100% at 0% 100%, black 30%, transparent 75%)',
            maskImage: 'radial-gradient(ellipse 95% 100% at 0% 100%, black 30%, transparent 75%)',
          }}
        >
          <LacePattern className="h-full w-full text-gold/[0.11]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-80 w-[28rem] max-w-[72vw]"
          style={{
            WebkitMaskImage: 'radial-gradient(ellipse 95% 100% at 100% 100%, black 30%, transparent 75%)',
            maskImage: 'radial-gradient(ellipse 95% 100% at 100% 100%, black 30%, transparent 75%)',
          }}
        >
          <LacePattern className="h-full w-full text-gold/[0.11]" />
        </div>
        {/* diagonal gold bands sweeping up from the corners */}
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-80 w-[30rem] max-w-[78vw]">
          <span className="absolute bottom-12 left-[-3rem] h-px w-[36rem] origin-bottom-left rotate-[-30deg] bg-gradient-to-r from-gold/60 via-gold/30 to-transparent" />
          <span className="absolute bottom-7 left-[-3rem] h-px w-[36rem] origin-bottom-left rotate-[-30deg] bg-gradient-to-r from-gold/40 via-gold/20 to-transparent" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-80 w-[30rem] max-w-[78vw]">
          <span className="absolute bottom-12 right-[-3rem] h-px w-[36rem] origin-bottom-right rotate-[30deg] bg-gradient-to-l from-gold/60 via-gold/30 to-transparent" />
          <span className="absolute bottom-7 right-[-3rem] h-px w-[36rem] origin-bottom-right rotate-[30deg] bg-gradient-to-l from-gold/40 via-gold/20 to-transparent" />
        </div>
        <CornerFlourish flipY className="absolute bottom-2 left-2 h-28 w-28 text-gold/55" />
        <CornerFlourish flipX flipY className="absolute bottom-2 right-2 h-28 w-28 text-gold/55" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 text-center sm:px-6">
          <ElektronLogo variant="light" tone="white" heightClass="h-12 md:h-14" />
          <FlourishDivider className="mx-auto mt-7 h-6 w-72 max-w-[80vw] text-gold/80" />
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
