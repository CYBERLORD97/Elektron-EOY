import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import QRCode from 'qrcode';
import {
  adminSessionEmail,
  adminSignIn,
  adminSignOut,
  getAllNominees,
  getResults,
  getSettings,
  resetCompetition,
  restoreDemoSeed,
  setVotingStatus,
} from '../lib/api';
import { isDemoMode, DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from '../lib/supabase';
import type { EventSettings, ResultRow } from '../lib/types';
import { ElektronLogo } from '../components/Logo';
import { StatusPill } from '../components/Layout';
import { NomineePhoto } from '../components/NomineePhoto';
import { NomineesTab } from '../components/admin/NomineesTab';
import { VotersTab } from '../components/admin/VotersTab';
import { FlourishDivider, FrameCorners } from '../components/Ornaments';
import {
  AdminIcon,
  ConfirmModal,
  SectionTitle,
  DotNumber,
  adminGhostBtn,
  downloadCSV,
  esc,
  type AdminIconName,
} from '../components/admin/shared';

type Tab = 'overview' | 'nominees' | 'voters' | 'controls' | 'qr';
const TABS: { id: Tab; label: string; icon: AdminIconName }[] = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'nominees', label: 'Nominees', icon: 'users' },
  { id: 'voters', label: 'Voter Register', icon: 'clipboard' },
  { id: 'controls', label: 'Controls and Results', icon: 'sliders' },
  { id: 'qr', label: 'QR Code', icon: 'qr' },
];

/* ─────────────────────────────── Login ─────────────────────────────── */

function Login({ onSuccess }: { onSuccess: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminSignIn(email, password);
      onSuccess(email.trim().toLowerCase());
    } catch {
      setError('Those details don\u2019t match an administrator account. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-round mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="relative border border-black/10 bg-white shadow-[0_20px_50px_rgba(60,50,30,0.08)] px-6 py-10 text-center sm:px-10">
        <FrameCorners />
        <ElektronLogo variant="dark" className="justify-center" />
        <p className="eyebrow mt-7">Private Access</p>
        <h1 className="mt-3 font-display text-4xl tracking-[0.1em] text-black">ADMINISTRATOR</h1>
        <FlourishDivider className="mx-auto mt-4 h-4 w-44 text-[#9A7B3F]" />
        <p className="mt-3 text-[12px] text-black/60">Sign in to manage nominees, the voter register and results.</p>

        <form onSubmit={submit} className="mt-7 space-y-4 text-left">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]">
              Email address
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-luxe"
              placeholder="admin@elektron.example"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-luxe"
            />
          </div>
          {error && (
            <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-center text-[12px] text-red-700">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn-gold w-full">
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {isDemoMode && (
          <div className="mt-6 border border-dashed border-black/10 px-4 py-3 text-left" role="status">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9A7B3F]">Rehearsal credentials</p>
            <p className="mt-1 font-mono text-[12px] text-black/75">
              {DEMO_ADMIN_EMAIL}
              <br />
              {DEMO_ADMIN_PASSWORD}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────── QR tab ─────────────────────────────── */

function QrTab() {
  const defaultUrl = `${window.location.origin}/`;
  const [url, setUrl] = useState(defaultUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const build = useCallback(async (target: string) => {
    try {
      const data = await QRCode.toDataURL(target, {
        width: 1024,
        margin: 2,
        color: { dark: '#001B16', light: '#F7F1E3' },
        errorCorrectionLevel: 'M',
      });
      setQrDataUrl(data);
    } catch {
      setQrDataUrl(null);
    }
  }, []);

  useEffect(() => {
    build(url);
  }, [url, build]);

  return (
    <div>
      <SectionTitle eyebrow="For Table Cards & Signage" title="Event QR Code" />
      <p className="max-w-2xl text-[13px] leading-relaxed text-black/65">
        Guests scan this code with their phone camera. No account or app is needed. It opens the
        landing page directly and stays valid throughout the evening, including after voting closes.
      </p>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <div>
            <label htmlFor="qr-url" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]">
              Public website URL encoded in the QR code
            </label>
            <input
              id="qr-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="input-luxe font-mono text-[13px]"
            />
            <p className="mt-2 text-[11px] text-black/50">
              Use your permanent published URL (not a temporary preview link) before printing.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {qrDataUrl && (
              <a href={qrDataUrl} download="grand-affair-qr-code.png" className="btn-gold px-5 py-3">
                Download QR PNG
              </a>
            )}
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {}
              }}
              className="btn-outline px-5 py-3"
            >
              {copied ? 'Copied ✓' : 'Copy URL'}
            </button>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-[12px] leading-relaxed text-black/60">
            <li>Print at a minimum of 4&nbsp;cm square; larger for stage screens and signage.</li>
            <li>Keep a quiet zone (blank margin) around the code. It is built into the download.</li>
            <li>Test on Android and iPhone before guests arrive.</li>
          </ul>
        </div>

        <div className="mx-auto w-fit border border-black/10 bg-ivory px-8 py-7 text-center shadow-[0_20px_50px_rgba(60,50,30,0.12)]">
          <ElektronLogo variant="dark" className="justify-center" />
          <p className="mt-3 font-display text-xl tracking-[0.14em] text-forest">THE GRAND AFFAIR</p>
          <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-forest/60">Best Dressed Voting</p>
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR code linking to ${url}`} className="mx-auto mt-4 h-56 w-56" />
          ) : (
            <div className="mt-4 flex h-56 w-56 items-center justify-center text-forest/50">Enter a valid URL</div>
          )}
          <p className="mt-3 max-w-[220px] break-all text-[10px] text-forest/60">{url}</p>
          <p className="mt-1 text-[9px] uppercase leading-relaxed tracking-[0.28em] text-forest/50"><span className="block">21 December 2026</span><span className="block">A Black Tie Event</span></p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────── Dashboard ─────────────────────────────── */

function Dashboard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [nomineeCount, setNomineeCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [totalVotes, setTotalVotes] = useState(0);
  const [results, setResults] = useState<ResultRow[]>([]);

  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetText, setResetText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [s, nominees, res] = await Promise.all([getSettings(), getAllNominees(), getResults()]);
      setSettings(s);
      setNomineeCount(nominees.length);
      setActiveCount(nominees.filter((n) => n.is_active).length);
      setResults(res);
      setTotalVotes(res.reduce((a, r) => a + r.votes, 0));
    } catch {
      /* keep last known values */
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, tab]);

  const open = settings?.voting_status === 'open';
  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0];

  async function toggleVoting(nextOpen: boolean) {
    setBusy(true);
    try {
      const s = await setVotingStatus(nextOpen);
      setSettings(s);
      setNotice(nextOpen ? 'Voting is now open. The change is live immediately.' : 'Voting is now closed.');
    } catch {
      setNotice('Could not update voting status. Please try again.');
    } finally {
      setBusy(false);
      setConfirmClose(false);
    }
  }

  async function handleReset() {
    setBusy(true);
    try {
      await resetCompetition();
      if (isDemoMode) restoreDemoSeed();
      setConfirmReset(false);
      setResetText('');
      setNotice('Competition reset. All votes have been cleared and every name can vote again.');
      await refresh();
    } catch {
      setNotice('Reset failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await adminSignOut();
    onSignOut();
  }

  function exportResults() {
    const sorted = [...results].sort((a, b) => b.votes - a.votes || a.display_order - b.display_order);
    downloadCSV('grand-affair-final-results.csv', [
      'rank,full_name,department,category,status,votes',
      ...sorted.map((r, i) =>
        [i + 1, esc(r.full_name), esc(r.department), r.category, r.is_active ? 'active' : 'inactive', r.votes].join(','),
      ),
      `total_votes,${totalVotes}`,
    ]);
  }

  const initials = email
    .split('@')[0]
    .split(/[._-]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className="admin-round mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-[0_24px_60px_rgba(23,32,27,0.10)] lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className="flex flex-col bg-forest text-white">
          <div className="flex items-center justify-between gap-3 px-6 pb-6 pt-7">
            <ElektronLogo tone="white" heightClass="h-9" />
            <button
              type="button"
              onClick={handleSignOut}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
              aria-label="Sign out"
            >
              <AdminIcon name="logout" className="h-5 w-5" />
            </button>
          </div>
          <div className="hidden px-6 lg:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/40">Organiser console</p>
            <p className="mt-1.5 font-display text-xl leading-snug">The Grand Affair</p>
            <p className="mt-1 text-xs text-white/50">{settings?.event_date ?? '21 December 2026'}</p>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto px-4 py-4 lg:flex-col lg:overflow-visible lg:px-4 lg:py-6" aria-label="Dashboard sections">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  aria-current={active}
                  className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium transition ${
                    active ? 'bg-white text-forest shadow-sm' : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <AdminIcon name={t.icon} className="h-[18px] w-[18px] shrink-0" />
                  {t.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto hidden border-t border-white/10 p-4 lg:block">
            <div className="rounded-2xl bg-white/[0.06] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/40">Public pages</p>
              <div className="mt-3 space-y-1">
                {[
                  ['Voting page', '/vote'],
                  ['Live leaderboard', '/results'],
                ].map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[13px] text-white/75 transition hover:bg-white/10 hover:text-white"
                  >
                    {label}
                    <AdminIcon name="external" className="h-3.5 w-3.5 opacity-60" />
                  </a>
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 px-1">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-bold text-forest">
                {initials || 'A'}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs text-white/70" title={email}>
                {email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white"
                aria-label="Sign out"
                title="Sign out"
              >
                <AdminIcon name="logout" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main column */}
        <section className="min-w-0 bg-[#FAF8F3]">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] bg-white px-5 py-4 sm:px-8">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold tracking-tight text-neutral-900">{activeTab.label}</h1>
              <p className="mt-0.5 truncate text-xs text-black/45">
                Signed in as {email}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {settings && <StatusPill status={settings.voting_status} />}
              <button type="button" onClick={handleSignOut} className={`${adminGhostBtn} hidden !px-3.5 lg:inline-flex`}>
                Sign out
              </button>
            </div>
          </header>

          <div className="px-5 py-6 sm:px-8 sm:py-8">
            {notice && (
              <p
                role="status"
                className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-[#7A5F27]"
              >
                <span className="flex-1">{notice}</span>
                <button type="button" className="text-xs font-semibold underline underline-offset-4" onClick={() => setNotice(null)}>
                  Dismiss
                </button>
              </p>
            )}

                  <div className="pt-8">
{tab === 'overview' && (
          <div>
            <SectionTitle eyebrow="At a Glance" title="Event Overview" />
            <div className="grid gap-4 sm:grid-cols-3">
              <div
                className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] text-white shadow-[0_10px_30px_rgba(0,43,32,0.18),inset_0_1px_0_rgba(255,255,255,.35)] border border-white/25"
                style={{ '--u': 'calc(100cqw / 340)', containerType: 'inline-size', color: '#FFFFFF', backgroundImage: 'radial-gradient(ellipse 60% 40% at 80% 8%, rgba(185,154,85,.30), transparent 70%), radial-gradient(ellipse 55% 45% at 8% 92%, rgba(185,154,85,.16), transparent 70%), linear-gradient(180deg, #06402f 0%, #003B2D 48%, #00241b 100%)' } as CSSProperties}
              >
                <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center px-[10%] pb-[13%] text-center">
                  <p className="font-bold leading-[1.48]" style={{ fontSize: 'max(17px, calc(22.7 * var(--u)))', textShadow: '0 1px 2px rgba(0,0,0,.30)' }}>Nominees</p>
                  <div className="flex w-full items-center justify-center" style={{ marginTop: 'calc(26 * var(--u))', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.35))' }}>
                    <DotNumber value={String(nomineeCount)} style={{ width: '34%' }} />
                  </div>
                  <p className="font-medium leading-[1.45] opacity-90" style={{ marginTop: 'calc(16 * var(--u))', fontSize: 'max(12.5px, calc(19.95 * var(--u)))', textShadow: '0 1px 1px rgba(0,0,0,.25)' }}>{activeCount} active in gallery</p>
                </div>
                <button type="button" onClick={() => setTab('nominees')} className="absolute bottom-[6%] left-1/2 z-[6] -translate-x-1/2 rounded-full border border-black/10 bg-white/95 font-semibold text-[#003B2D] shadow-[0_2px_8px_rgba(0,27,22,0.18)] transition hover:-translate-y-px hover:bg-white focus-visible:outline focus-visible:outline-[#B99A55]" style={{ height: 'max(28px, calc(34 * var(--u)))', paddingLeft: 'max(11px, calc(14 * var(--u)))', paddingRight: 'max(11px, calc(14 * var(--u)))', fontSize: 'max(11px, calc(12 * var(--u)))', whiteSpace: 'nowrap' }}>View nominees</button>
              </div>

              <div
                className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] text-white shadow-[0_10px_30px_rgba(0,43,32,0.18),inset_0_1px_0_rgba(255,255,255,.35)] border border-[#8a6d2f]/40"
                style={{ '--u': 'calc(100cqw / 340)', containerType: 'inline-size', animationDelay: '120ms', color: '#16281e', backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(255,244,214,.65), transparent 70%), radial-gradient(ellipse 60% 50% at 92% 102%, rgba(122,95,39,.35), transparent 70%), linear-gradient(164deg, #e3c98c 0%, #c9a961 38%, #a5853f 72%, #8a6d2f 100%)' } as CSSProperties}
              >
                <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center px-[10%] pb-[13%] text-center">
                  <p className="font-bold leading-[1.48]" style={{ fontSize: 'max(17px, calc(22.7 * var(--u)))' }}>Votes<br />Received</p>
                  <div className="flex w-full items-center justify-center" style={{ marginTop: 'calc(26 * var(--u))', filter: 'drop-shadow(0 1px 1px rgba(122,95,39,.35))' }}>
                    <DotNumber value={String(totalVotes)} style={{ width: '34%' }} />
                  </div>
                  <p className="font-medium leading-[1.45] opacity-90" style={{ marginTop: 'calc(16 * var(--u))', fontSize: 'max(12.5px, calc(19.95 * var(--u)))' }}>Across both<br />categories</p>
                </div>
                <button type="button" onClick={() => setTab('controls')} className="absolute bottom-[6%] left-1/2 z-[6] -translate-x-1/2 rounded-full border border-black/10 bg-white/95 font-semibold text-[#003B2D] shadow-[0_2px_8px_rgba(0,27,22,0.18)] transition hover:-translate-y-px hover:bg-white focus-visible:outline focus-visible:outline-[#B99A55]" style={{ height: 'max(28px, calc(34 * var(--u)))', paddingLeft: 'max(11px, calc(14 * var(--u)))', paddingRight: 'max(11px, calc(14 * var(--u)))', fontSize: 'max(11px, calc(12 * var(--u)))', whiteSpace: 'nowrap' }}>View results</button>
              </div>

              <div
                className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] text-white shadow-[0_10px_30px_rgba(0,43,32,0.18),inset_0_1px_0_rgba(255,255,255,.35)] border border-[#003B2D]/20"
                style={{ '--u': 'calc(100cqw / 340)', containerType: 'inline-size', animationDelay: '240ms', color: '#003B2D', backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(255,255,255,.95), transparent 70%), radial-gradient(ellipse 60% 50% at 92% 102%, rgba(185,154,85,.25), transparent 70%), linear-gradient(180deg, #fbf7ec 0%, #f3ead3 55%, #e9dcbc 100%)' } as CSSProperties}
              >
                <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center px-[10%] pb-[13%] text-center">
                  <p className="font-bold leading-[1.48]" style={{ fontSize: 'max(17px, calc(22.7 * var(--u)))' }}>Unique Voter<br />Names</p>
                  <div className="flex w-full items-center justify-center" style={{ marginTop: 'calc(26 * var(--u))' }}>
                    <DotNumber value={String(totalVotes)} style={{ width: '34%' }} />
                  </div>
                  <p className="font-medium leading-[1.45] opacity-90" style={{ marginTop: 'calc(16 * var(--u))', fontSize: 'max(12.5px, calc(19.95 * var(--u)))' }}>One vote per name,<br />per category</p>
                </div>
                <button type="button" onClick={() => setTab('voters')} className="absolute bottom-[6%] left-1/2 z-[6] -translate-x-1/2 rounded-full border border-black/10 bg-white/95 font-semibold text-[#003B2D] shadow-[0_2px_8px_rgba(0,27,22,0.18)] transition hover:-translate-y-px hover:bg-white focus-visible:outline focus-visible:outline-[#B99A55]" style={{ height: 'max(28px, calc(34 * var(--u)))', paddingLeft: 'max(11px, calc(14 * var(--u)))', paddingRight: 'max(11px, calc(14 * var(--u)))', fontSize: 'max(11px, calc(12 * var(--u)))', whiteSpace: 'nowrap' }}>View register</button>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4 border border-black/10 bg-black/[0.04] px-5 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]">Voting status</p>
                <p className="mt-1 font-display text-2xl text-black">{open ? 'Voting is open' : 'Voting is closed'}</p>
              </div>
              {settings && <StatusPill status={settings.voting_status} />}
              <div className="ml-auto flex flex-wrap gap-2">
                {open ? (
                  <button type="button" onClick={() => setConfirmClose(true)} className="rounded-full border border-red-200 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-red-700 hover:bg-red-50">
                    Close Voting
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => toggleVoting(true)} className="btn-gold px-5 py-2.5">
                    Open Voting
                  </button>
                )}
                <button type="button" onClick={() => setTab('controls')} className="btn-outline px-5 py-2.5">
                  Results and controls
                </button>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                ['1. Prepare', 'Add nominees and photographs, then print the QR code. Guests vote with their names, so there is nothing to issue.'],
                ['2. Open voting', 'Open voting when guests arrive. It takes effect immediately everywhere.'],
                ['3. Close and celebrate', 'Close voting to freeze the final leaderboard, then export the results.'],
              ].map(([t, b]) => (
                <div key={t} className="border border-black/10 bg-black/[0.04] px-5 py-4">
                  <p className="font-display text-xl text-[#9A7B3F]">{t}</p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-black/60">{b}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'nominees' && <NomineesTab />}
        {tab === 'voters' && <VotersTab />}
        {tab === 'qr' && <QrTab />}

        {tab === 'controls' && (
          <div>
            <SectionTitle eyebrow="Live Operations" title="Controls and Results" />

            <div className="border border-black/10 bg-black/[0.04] px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1">
                  <h3 className="font-display text-2xl text-black">Voting {open ? 'is open' : 'is closed'}</h3>
                  <p className="mt-1 max-w-lg text-[12px] leading-relaxed text-black/60">
                    {open
                      ? 'Guests can cast votes right now. Closing voting takes effect immediately and freezes the final leaderboard.'
                      : 'Guests can browse nominees but cannot vote. Re-opening voting resumes submissions instantly.'}
                  </p>
                </div>
                {settings && <StatusPill status={settings.voting_status} />}
                {open ? (
                  <button type="button" onClick={() => setConfirmClose(true)} className="rounded-full border border-red-200 bg-red-50 px-6 py-3 text-[11px] font-bold uppercase tracking-[0.22em] text-red-700 hover:bg-red-100">
                    Close Voting
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => toggleVoting(true)} className="btn-gold px-6 py-3">
                    Open Voting
                  </button>
                )}
              </div>
            </div>

            <h3 className="mt-9 font-display text-2xl tracking-[0.06em] text-black">Current standings</h3>
            <div className="relative mt-4">
              <div aria-hidden="true" className="pointer-events-none absolute -left-10 top-6 h-48 w-48 rounded-full bg-[#B99A55]/20 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -right-8 bottom-0 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
              <div className="relative space-y-3">
                {results.length === 0 && (
                  <div className="rounded-3xl border border-dashed border-black/15 bg-white/40 px-5 py-8 text-center text-sm text-black/55 backdrop-blur-md">
                    No nominees yet.
                  </div>
                )}
                {[...results]
                  .sort((a, b) => b.votes - a.votes || a.display_order - b.display_order)
                  .map((r, i) => {
                    const leader = i === 0 && r.votes > 0;
                    return (
                      <div
                        key={r.nominee_id}
                        className={`flex items-center gap-4 rounded-3xl border px-4 py-3.5 shadow-[0_8px_30px_rgba(60,50,30,0.08)] backdrop-blur-md transition hover:bg-white/70 sm:px-5 ${
                          leader
                            ? 'border-[#B99A55]/45 bg-[#B99A55]/[0.14] shadow-[0_12px_36px_rgba(122,95,39,0.16)]'
                            : 'border-white/60 bg-white/55'
                        }`}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            leader ? 'bg-[#B99A55] text-white' : 'bg-white/70 text-black/60'
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="h-[72px] w-14 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/60">
                          <NomineePhoto nominee={r} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-xl leading-tight text-neutral-900">{r.full_name}</span>
                          <span className="mt-0.5 block truncate text-xs text-black/55">
                            {r.category === 'male' ? 'Male category' : 'Female category'}
                            {r.department ? `, ${r.department}` : ''}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${r.is_active ? 'bg-emerald-500/10 text-emerald-700' : 'bg-red-500/10 text-red-600'}`}>
                              {r.is_active ? 'Active' : 'Inactive'}
                            </span>
                            {leader && (
                              <span className="inline-flex rounded-full bg-[#B99A55]/20 px-2.5 py-1 text-[11px] font-semibold text-[#7A5F27]">
                                Leading
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block font-display text-2xl leading-none text-neutral-900">{r.votes}</span>
                          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-black/45">
                            {r.votes === 1 ? 'vote' : 'votes'}
                          </span>
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
            <p className="mt-3 text-[12px] text-black/55">
              Total votes cast: <span className="font-semibold text-black">{totalVotes}</span>
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={exportResults} className="btn-gold px-6 py-3">
                Export Results CSV
              </button>
              <a href="/results" target="_blank" rel="noreferrer" className="btn-outline px-6 py-3">
                Open Public Leaderboard
              </a>
            </div>

            <div className="mt-10 border border-red-200 bg-red-50 px-5 py-6 sm:px-6">
              <h3 className="font-display text-2xl text-red-700">Reset the competition</h3>
              <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-red-700">
                Deletes every vote and frees every voter name to vote again, ready for a fresh run.
                This is permanent for all votes cast so far, and it requires typing RESET to confirm.
              </p>
              <button
                type="button"
                onClick={() => { setResetText(''); setConfirmReset(true); }}
                className="mt-4 rounded-full border border-red-200 px-6 py-3 text-[11px] font-bold uppercase tracking-[0.22em] text-red-700 hover:bg-red-50"
              >
                Reset Competition…
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmClose}
        title="Close voting?"
        body="Voting will close immediately for every guest. The current leaderboard becomes the final result, and no further votes can be cast unless you re-open voting."
        confirmLabel="Close Voting"
        danger
        busy={busy}
        onConfirm={() => toggleVoting(false)}
        onCancel={() => setConfirmClose(false)}
      />
      <ConfirmModal
        open={confirmReset}
        title="Reset the competition?"
        body="Every vote will be deleted and every voter name freed to vote again. This cannot be undone."
        confirmLabel="Reset Everything"
        danger
        busy={busy || resetText !== 'RESET'}
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      >
        <label htmlFor="reset-confirm" className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.26em] text-red-700">
          Type RESET to confirm
        </label>
        <input
          id="reset-confirm"
          value={resetText}
          onChange={(e) => setResetText(e.target.value)}
          className="mt-2 w-full border border-red-200 bg-white px-3.5 py-2.5 text-sm uppercase tracking-[0.3em] text-black focus:border-red-300 focus:outline-none"
          placeholder="RESET"
          autoComplete="off"
        />
      </ConfirmModal>
        </div>
        </section>
      </div>
    </div>
  );
}

/* ─────────────────────────────── Page ─────────────────────────────── */

export function Admin() {
  const [email, setEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    adminSessionEmail()
      .then((e) => setEmail(e))
      .catch(() => setEmail(null))
      .finally(() => setChecking(false));
  }, []);

  const handleSignOut = useCallback(() => setEmail(null), []);

  if (checking) {
    return (
      <div className="mx-auto max-w-md px-4 py-28 text-center" aria-busy="true">
        <span className="mx-auto block h-10 w-10 animate-spin rounded-full border-2 border-black/10 border-t-gold" />
        <p className="mt-5 text-sm text-black/50">Checking session…</p>
      </div>
    );
  }

  return email ? <Dashboard email={email} onSignOut={handleSignOut} /> : <Login onSuccess={(e) => setEmail(e)} />;
}
