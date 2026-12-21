import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ElektronLogo } from './Logo';
import { EventBackdrop } from './EventBackdrop';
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
      className={`inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-[0.22em] ${
        open
          ? 'bg-white text-[#003B2D] shadow-[0_2px_12px_rgba(0,27,22,0.20)] ring-1 ring-black/10'
          : 'bg-[#E02334] text-white shadow-[0_2px_12px_rgba(224,35,52,0.40)]'
      } ${className}`}
      aria-label={open ? 'Voting is open' : 'Voting is closed'}
    >
      <span className="relative flex h-1.5 w-1.5">
        {open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-600' : 'bg-white/85'}`} />
      </span>
      {open ? 'Voting Open' : 'Voting Closed'}
    </span>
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
    `px-1 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors sm:text-[11px] sm:tracking-[0.28em] ${
      isActive ? 'text-goldlight' : 'text-ivory/70 hover:text-ivory'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFAF6]">
      <header
        className="sticky top-0 z-40 border-b border-gold/25 shadow-[0_4px_20px_rgba(0,27,22,0.25)] backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(1, 8, 6, 0.94)',
          backgroundImage:
            'radial-gradient(ellipse 90% 240% at 50% -40%, rgba(8, 58, 43, 0.98) 0%, rgba(4, 35, 26, 0.96) 48%, rgba(1, 8, 6, 0.94) 100%)',
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3" aria-label="The Grand Affair">
            <ElektronLogo tone="white" heightClass="h-7 sm:h-9" />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-7" aria-label="Primary">
            <NavLink to="/vote" className={linkCls}>
              Vote
            </NavLink>
            <NavLink to="/results" className={linkCls}>
              Results
            </NavLink>
            <NavLink to="/admin" className={linkCls}>
              Admin
            </NavLink>
            {settings && <StatusPill status={settings.voting_status} className="hidden sm:inline-flex" />}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="relative overflow-hidden border-t border-gold/20 bg-[#010806]">
        <EventBackdrop />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-12 text-center sm:px-6">
          <div className="relative flex justify-center">
            <span className="relative px-6 pb-1">
              <ElektronLogo variant="light" tone="white" heightClass="h-14 md:h-16" />
            </span>
          </div>
          <p
            className="mt-6 font-display text-xl tracking-[0.18em] sm:text-2xl sm:tracking-[0.22em]"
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
