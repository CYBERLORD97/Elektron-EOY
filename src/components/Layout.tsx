import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ElektronLogo } from './Logo';
import { FlourishDivider } from './Ornaments';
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

      <footer className="border-t border-gold/20 bg-forest">
        <div className="mx-auto max-w-6xl px-4 py-10 text-center sm:px-6">
          <ElektronLogo variant="light" className="justify-center" />
          <FlourishDivider className="mx-auto mt-5 h-5 w-56 text-gold/70" />
          <p className="mt-4 font-display text-xl tracking-[0.18em] text-ivory/90">
            THE GRAND AFFAIR
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.34em] text-ivory/50">
            {settings?.event_tagline ?? 'An Evening of Excellence'}
          </p>
          <p className="mt-4 text-[11px] tracking-[0.18em] text-ivory/45">
            {settings?.event_date ?? '21 December 2026'} · {settings?.event_venue ?? 'The Hall of Odin, Ikate, Elegushi'} · A
            Black Tie Event
          </p>
          <p className="mt-6 text-[10px] uppercase tracking-[0.3em] text-ivory/35">
            Elektron End of Year Celebration — Best Dressed Competition
          </p>
        </div>
      </footer>
    </div>
  );
}
