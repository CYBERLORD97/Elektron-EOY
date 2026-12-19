import { useCallback, useEffect, useState } from 'react';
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
import { NomineesTab } from '../components/admin/NomineesTab';
import { VotersTab } from '../components/admin/VotersTab';
import { FlourishDivider, FrameCorners } from '../components/Ornaments';
import {
  AdminIcon,
  ConfirmModal,
  SectionTitle,
  StatCard,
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
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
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

      <div className="mt-2 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)] space-y-5 p-6">
          <div>
            <label htmlFor="qr-url" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]">
              Public website URL encoded in the QR code
            </label>
            <input
              id="qr-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-xl border border-black/[0.08] bg-white px-3.5 py-2.5 font-mono text-[13px] text-black shadow-sm placeholder:text-black/30 focus:border-forest/40 focus:outline-none focus:ring-4 focus:ring-forest/5"
            />
            <p className="mt-2 text-[11px] text-black/50">
              Use your permanent published URL (not a temporary preview link) before printing.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {qrDataUrl && (
              <a href={qrDataUrl} download="grand-affair-qr-code.png" className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50">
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
              className="inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-[13px] font-semibold text-black/70 shadow-sm transition hover:border-black/20 hover:text-black active:scale-[0.99]"
            >
              {copied ? 'Copied' : 'Copy URL'}
            </button>
          </div>
          <ul className="space-y-2.5 border-t border-black/[0.06] pt-5 text-[13px] leading-relaxed text-black/60">
            <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9A7B3F]" />Print at a minimum of 4 cm square. Use a larger size for stage screens and signage.</li>
            <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9A7B3F]" />Keep a clear margin around the code. It is built into the download.</li>
            <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9A7B3F]" />Test on Android and iPhone before guests arrive.</li>
          </ul>
        </div>

        <div className="mx-auto w-full max-w-[340px] rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)] bg-ivory px-8 py-8 text-center">
          <ElektronLogo variant="dark" className="justify-center" />
          <p className="mt-3 font-display text-xl tracking-[0.14em] text-forest">THE GRAND AFFAIR</p>
          <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-forest/60">Best Dressed Voting</p>
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR code linking to ${url}`} className="mx-auto mt-4 h-56 w-56 rounded-xl" />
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
    <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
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
        <section className="min-w-0 bg-[#F1F2F0]">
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
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              <StatCard label="Nominees" value={nomineeCount} sub={`${activeCount} active in gallery`} icon="users" tone="mint" />
              <StatCard label="Votes received" value={totalVotes} sub="Across both categories" icon="trophy" tone="lavender" />
              <StatCard label="Unique voter names" value={totalVotes} sub="One vote per name, per category" icon="clipboard" tone="peach" />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)] p-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A7B3F]">Voting status</p>
                <p className="mt-1 text-xl font-bold tracking-tight text-neutral-900">{open ? 'Voting is open' : 'Voting is closed'}</p>
              </div>
              {settings && <StatusPill status={settings.voting_status} />}
              <div className="ml-auto flex flex-wrap gap-2">
                {open ? (
                  <button type="button" onClick={() => setConfirmClose(true)} className="inline-flex items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-[13px] font-semibold text-red-600 transition hover:bg-red-100 active:scale-[0.99]">
                    Close voting
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => toggleVoting(true)} className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50">
                    Open voting
                  </button>
                )}
                <button type="button" onClick={() => setTab('controls')} className="inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-[13px] font-semibold text-black/70 shadow-sm transition hover:border-black/20 hover:text-black active:scale-[0.99]">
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
                <div key={t} className="rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)] p-5">
                  <p className="text-[13px] font-bold text-[#9A7B3F]">{t}</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-black/55">{b}</p>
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

            <div className="rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)] p-6">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold tracking-tight text-neutral-900">Voting {open ? 'is open' : 'is closed'}</h3>
                  <p className="mt-1 max-w-lg text-[12px] leading-relaxed text-black/60">
                    {open
                      ? 'Guests can cast votes right now. Closing voting takes effect immediately and freezes the final leaderboard.'
                      : 'Guests can browse nominees but cannot vote. Re-opening voting resumes submissions instantly.'}
                  </p>
                </div>
                {settings && <StatusPill status={settings.voting_status} />}
                {open ? (
                  <button type="button" onClick={() => setConfirmClose(true)} className="inline-flex items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-[13px] font-semibold text-red-600 transition hover:bg-red-100 active:scale-[0.99]">
                    Close voting
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => toggleVoting(true)} className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50">
                    Open voting
                  </button>
                )}
              </div>
            </div>

            <h3 className="mt-8 text-base font-bold tracking-tight text-neutral-900">Current standings</h3>
            <div className="mt-4 overflow-hidden rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)]">
              <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[12px]">
                <thead>
                  <tr className="bg-[#F7F8F7] text-[11px] font-semibold uppercase tracking-[0.14em] text-black/40">
                    <th className="px-5 py-3 font-semibold">Rank</th>
                    <th className="px-5 py-3 font-semibold">Nominee</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Votes</th>
                  </tr>
                </thead>
                <tbody>
                  {results.length === 0 && (
                    <tr><td colSpan={4} className="px-5 py-8 text-sm text-black/50">No nominees yet.</td></tr>
                  )}
                  {[...results]
                    .sort((a, b) => b.votes - a.votes || a.display_order - b.display_order)
                    .map((r, i) => {
                      const initials = r.full_name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
                      return (
                      <tr key={r.nominee_id} className="border-t border-black/[0.04] transition hover:bg-black/[0.015]">
                        <td className="px-5 py-3.5 text-sm font-bold text-black/60">{i + 1}</td>
                        <td className="px-5 py-3.5">
                          <span className="flex items-center gap-3">
                            {r.photograph_url ? (
                              <img src={r.photograph_url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover object-top" />
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5EACC] text-[11px] font-bold text-[#9A7B3F]">{initials}</span>
                            )}
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-neutral-900">{r.full_name}</span>
                              <span className="block text-xs text-black/45">{r.category === 'male' ? 'Male category' : 'Female category'}{r.department ? `, ${r.department}` : ''}</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-5 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${r.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>{r.is_active ? 'Active' : 'Inactive'}</span></td>
                        <td className="px-5 py-3.5 text-right text-sm font-bold tabular-nums text-neutral-900">{r.votes}</td>
                      </tr>
                      );
                    })}
                </tbody>
              </table>
              </div>
            </div>
            <p className="mt-3 text-[13px] text-black/50">
              Total votes cast: <span className="font-semibold text-black">{totalVotes}</span>
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={exportResults} className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50">
                Export results CSV
              </button>
              <a href="/results" target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.08] bg-white px-5 py-2.5 text-[13px] font-semibold text-black/70 shadow-sm transition hover:border-black/20 hover:text-black active:scale-[0.99]">
                Open public leaderboard
              </a>
            </div>

            <div className="mt-8 rounded-3xl border border-red-100 bg-red-50/70 p-6">
              <h3 className="text-base font-bold tracking-tight text-red-700">Reset the competition</h3>
              <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-red-700">
                Deletes every vote and frees every voter name to vote again, ready for a fresh run.
                This is permanent for all votes cast so far, and it requires typing RESET to confirm.
              </p>
              <button
                type="button"
                onClick={() => { setResetText(''); setConfirmReset(true); }}
                className="mt-4 inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-5 py-2.5 text-[13px] font-semibold text-red-600 transition hover:bg-red-100 active:scale-[0.99]"
              >
                Reset competition
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmClose}
        title="Close voting?"
        body="Voting will close immediately for every guest. The current leaderboard becomes the final result, and no further votes can be cast unless you re-open voting."
        confirmLabel="Close voting"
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
