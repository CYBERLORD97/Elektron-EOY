import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ElektronLogo } from './Logo';
import { getActiveNominees, getSettings, subscribeLive } from '../lib/api';
import type { EventSettings, Nominee } from '../lib/types';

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

export function Layout() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [footerNominees, setFooterNominees] = useState<Nominee[]>([]);
  const location = useLocation();

  useEffect(() => {
    let alive = true;
    const load = () => {
      getSettings().then((s) => alive && setSettings(s)).catch(() => {});
      getActiveNominees().then((n) => alive && setFooterNominees(n)).catch(() => {});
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

  const marqueeNominees =
    footerNominees.length > 0
      ? Array.from({ length: Math.max(2, Math.ceil(8 / footerNominees.length)) * 2 }, () => footerNominees).flat()
      : [];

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

      <footer className="overflow-hidden border-t border-gold/25 bg-forest">
        {marqueeNominees.length > 0 && (
          <div className="pt-10">
            <p className="text-center text-[10px] font-semibold uppercase tracking-[0.34em] text-ivory/50">
              This year's nominees
            </p>
            <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
              <div className="flex w-max gap-5 pr-5 animate-footer-marquee hover:[animation-play-state:paused]">
                {marqueeNominees.map((n, i) => {
                  const initials = n.full_name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('');
                  return (
                    <figure key={`${n.id}-${i}`} className="w-28 shrink-0 sm:w-32" aria-hidden={i >= footerNominees.length || undefined}>
                      <div className="rounded-[4px] bg-gradient-to-b from-[#E8D5A4] via-gold to-[#8A6D2F] p-[3px] shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
                        <div className="rounded-[2px] bg-midnight p-1.5">
                          <div className="aspect-[3/4] overflow-hidden bg-[#EFE7D8]">
                            {n.photograph_url ? (
                              <img
                                src={n.photograph_url}
                                alt={i < footerNominees.length ? `Photograph of ${n.full_name}` : ''}
                                loading="lazy"
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center" role="img" aria-label={`Photograph placeholder for ${n.full_name}`}>
                                <span className="font-display text-4xl font-medium text-[#9A7B3F]">{initials || '?'}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <figcaption className="mt-2.5 text-center">
                        <span className="block truncate text-[11px] font-semibold tracking-[0.06em] text-ivory/90">{n.full_name}</span>
                        <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.26em] text-goldlight/70">
                          {n.category === 'male' ? 'Male nominee' : 'Female nominee'}
                        </span>
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 text-center sm:px-6">
          <div className="relative flex justify-center">
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-1/2 h-px w-80 max-w-[80vw] -translate-x-1/2 bg-gradient-to-r from-transparent via-gold/70 to-transparent"
            />
            <span className="relative bg-forest px-6 pb-1">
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
