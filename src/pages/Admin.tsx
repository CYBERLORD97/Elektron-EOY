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
import { NomineePhoto } from '../components/NomineePhoto';
import { NomineesTab } from '../components/admin/NomineesTab';
import { VotersTab } from '../components/admin/VotersTab';
import {
  AdminIcon,
  ConfirmModal,
  SectionTitle,
  StatCard,
  adminDangerBtn,
  adminGhostBtn,
  adminInputCls,
  adminLabelCls,
  adminPanelCls,
  adminPrimaryBtn,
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
      setError('Those details do not match an administrator account. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="rounded-[28px] border border-black/[0.06] bg-white px-7 py-9 shadow-[0_24px_60px_rgba(23,32,27,0.12)] sm:px-10 sm:py-11">
        <div className="flex justify-center">
          <ElektronLogo variant="dark" heightClass="h-11" />
        </div>
        <span className="mx-auto mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-gold/15 text-[#8A6D2F]">
          <AdminIcon name="lock" className="h-5 w-5" />
        </span>
        <p className="mt-5 text-center text-[11px] font-semibold uppercase tracking-[0.28em] text-[#9A7B3F]">
          Organiser sign in
        </p>
        <h1 className="mt-2 text-center font-display text-4xl tracking-[0.02em] text-neutral-900">Administrator</h1>
        <p className="mx-auto mt-3 max-w-xs text-center text-sm leading-relaxed text-black/55">
          Sign in to manage nominees, the voter register and results.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4 text-left">
          <div>
            <label htmlFor="admin-email" className={adminLabelCls}>
              Email address
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={adminInputCls}
              placeholder="admin@elektron.example"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className={adminLabelCls}>
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={adminInputCls}
            />
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="w-full rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004c39] active:scale-[0.99] disabled:opacity-50">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {isDemoMode && (
          <div className="mt-6 rounded-2xl border border-amber-200/70 bg-amber-50 px-4 py-3.5" role="status">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800">Rehearsal sign in</p>
            <p className="mt-1.5 font-mono text-xs leading-relaxed text-amber-900">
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

  const tips = [
    'Print at a minimum of 4 cm square. Use a larger size for stage screens and signage.',
    'Keep a clear margin around the code. The margin is already built into the download.',
    'Test the code on Android and iPhone before guests arrive.',
  ];

  return (
    <div>
      <SectionTitle eyebrow="For table cards and signage" title="Event QR Code" />
      <p className="max-w-2xl text-sm leading-relaxed text-black/60">
        Guests scan this code with their phone camera. No account or app is needed. It opens the
        landing page directly and stays valid throughout the evening, including after voting closes.
      </p>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className={`${adminPanelCls} space-y-6 p-6 sm:p-7`}>
          <div>
            <label htmlFor="qr-url" className={adminLabelCls}>
              Public website URL encoded in the QR code
            </label>
            <input
              id="qr-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={`${adminInputCls} font-mono text-[13px]`}
            />
            <p className="mt-2 text-xs leading-relaxed text-black/45">
              Use your permanent published URL, not a temporary preview link, before printing.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {qrDataUrl && (
              <a href={qrDataUrl} download="grand-affair-qr-code.png" className={adminPrimaryBtn}>
                <AdminIcon name="download" className="h-4 w-4" />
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
              className={adminGhostBtn}
            >
              {copied ? 'Copied' : 'Copy URL'}
            </button>
          </div>
          <ul className="space-y-3 border-t border-black/[0.06] pt-5">
            {tips.map((tip) => (
              <li key={tip} className="flex items-start gap-3 text-sm leading-relaxed text-black/60">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[#8A6D2F]">
                  <AdminIcon name="check" className="h-3 w-3" />
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto w-full max-w-[340px] rounded-3xl border border-black/[0.06] bg-ivory px-8 py-8 text-center shadow-[0_20px_45px_rgba(23,32,27,0.12)]">
          <ElektronLogo variant="dark" className="justify-center" heightClass="h-9" />
          <p className="mt-4 font-display text-xl tracking-[0.14em] text-forest">THE GRAND AFFAIR</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-forest/60">
            Best Dressed Voting
          </p>
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR code linking to ${url}`} className="mx-auto mt-5 h-56 w-56 rounded-lg" />
          ) : (
            <div className="mx-auto mt-5 flex h-56 w-56 items-center justify-center rounded-lg bg-black/[0.03] text-sm text-forest/50">
              Enter a valid URL
            </div>
          )}
          <p className="mx-auto mt-4 max-w-[240px] break-all text-[11px] leading-relaxed text-forest/60">{url}</p>
          <p className="mt-2 text-[9px] font-medium uppercase leading-relaxed tracking-[0.28em] text-forest/50">
            <span className="block">21 December 2026</span>
            <span className="block">A Black Tie Event</span>
          </p>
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

  const votingBanner = (description: string, showResultsLink: boolean) => (
    <div className="relative overflow-hidden rounded-[28px] bg-forest p-6 text-white shadow-[0_20px_45px_rgba(0,59,45,0.28)] sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-gold/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center gap-5">
        <div className="min-w-[240px] flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-goldlight/80">Voting status</p>
          <p className="mt-2 font-display text-3xl tracking-[0.02em] sm:text-4xl">{open ? 'Voting is open' : 'Voting is closed'}</p>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/65">{description}</p>
        </div>
        {settings && <StatusPill status={settings.voting_status} />}
        <div className="flex flex-wrap items-center gap-2">
          {open ? (
            <button
              type="button"
              onClick={() => setConfirmClose(true)}
              className="inline-flex items-center justify-center rounded-full border border-red-300/40 bg-red-500/15 px-5 py-2.5 text-[13px] font-semibold text-red-100 transition hover:bg-red-500/25 active:scale-[0.99]"
            >
              Close voting
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => toggleVoting(true)}
              className="inline-flex items-center justify-center rounded-full bg-gold px-5 py-2.5 text-[13px] font-semibold text-forest shadow-sm transition hover:bg-goldlight active:scale-[0.99] disabled:opacity-50"
            >
              Open voting
            </button>
          )}
          {showResultsLink && (
            <button
              type="button"
              onClick={() => setTab('controls')}
              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-white/20 active:scale-[0.99]"
            >
              Results and controls
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const quickActions: { tab: Tab; icon: AdminIconName; title: string; body: string }[] = [
    { tab: 'nominees', icon: 'users', title: 'Manage nominees', body: 'Add photographs, set categories and order the gallery.' },
    { tab: 'voters', icon: 'clipboard', title: 'Voter register', body: 'See who has voted and export the register as CSV.' },
    { tab: 'qr', icon: 'qr', title: 'Event QR code', body: 'Download the code for table cards and signage.' },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#9A7B3F]">The Grand Affair</p>
          <h1 className="mt-2 font-display text-4xl tracking-[0.02em] text-black sm:text-5xl">Organiser Dashboard</h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-black/55">
            Manage nominees, watch the votes arrive, and control the Best Dressed competition on the night.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2.5 rounded-full border border-black/[0.06] bg-white py-1.5 pl-1.5 pr-4 shadow-sm sm:flex">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-white">
              {initials || 'A'}
            </span>
            <span className="leading-tight">
              <span className="block max-w-[180px] truncate text-xs font-semibold text-neutral-900" title={email}>
                {email}
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-black/40">Administrator</span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[13px] font-semibold text-black/75 shadow-sm transition hover:border-black/20 hover:text-black active:scale-[0.99]"
          >
            <AdminIcon name="logout" className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-[#7A5F27]"
        >
          <span className="flex-1">{notice}</span>
          <button type="button" className="text-xs font-semibold underline underline-offset-4" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </p>
      )}

      {/* Section tabs */}
      <nav
        aria-label="Dashboard sections"
        className="sticky top-[68px] z-30 mt-8 overflow-x-auto rounded-full border border-black/[0.06] bg-white/90 p-1.5 shadow-[0_10px_30px_rgba(23,32,27,0.08)] backdrop-blur-md"
      >
        <div className="flex w-max min-w-full gap-1 sm:w-full">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={active}
                className={`flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-[13px] font-medium transition sm:flex-1 ${
                  active ? 'bg-forest text-white shadow-sm' : 'text-black/60 hover:bg-black/[0.04] hover:text-black'
                }`}
              >
                <AdminIcon name={t.icon} className="h-4 w-4 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="pt-9">
        {tab === 'overview' && (
          <div>
            <SectionTitle eyebrow="At a glance" title="Event Overview" />

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Nominees" value={nomineeCount} sub={`${activeCount} active in the gallery`} icon="users" />
              <StatCard label="Votes received" value={totalVotes} sub="Cast by guests during the event" icon="trophy" />
              <StatCard label="Unique voter names" value={totalVotes} sub="One vote per name, per category" icon="clipboard" />
              <StatCard label="Voting status" value={open ? 'Open' : 'Closed'} sub="Change it any time below" icon="sliders" />
            </div>

            <div className="mt-6">
              {votingBanner('Changes take effect immediately for every guest, on every device.', true)}
            </div>

            <h3 className="mt-9 text-base font-semibold tracking-tight text-neutral-900">Quick actions</h3>
            <div className="mt-3.5 grid gap-4 sm:grid-cols-3">
              {quickActions.map((a) => (
                <button
                  key={a.tab}
                  type="button"
                  onClick={() => setTab(a.tab)}
                  className="group rounded-3xl border border-black/[0.06] bg-white p-5 text-left shadow-[0_1px_2px_rgba(23,32,27,0.04),0_10px_30px_rgba(23,32,27,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(23,32,27,0.05),0_16px_40px_rgba(23,32,27,0.10)]"
                >
                  <span className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-[#8A6D2F]">
                      <AdminIcon name={a.icon} className="h-5 w-5" />
                    </span>
                    <AdminIcon name="arrow" className="h-4 w-4 text-black/25 transition group-hover:translate-x-0.5 group-hover:text-[#9A7B3F]" />
                  </span>
                  <span className="mt-4 block text-[15px] font-semibold tracking-tight text-neutral-900">{a.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-black/55">{a.body}</span>
                </button>
              ))}
            </div>

            <h3 className="mt-9 text-base font-semibold tracking-tight text-neutral-900">How the evening runs</h3>
            <div className="mt-3.5 grid gap-4 sm:grid-cols-3">
              {[
                { step: '01', title: 'Prepare the event', body: 'Add nominees and photographs, then print the QR code. Guests vote with their names, so there is nothing to issue.' },
                { step: '02', title: 'Open voting', body: 'Open voting when guests arrive. The change takes effect immediately everywhere.' },
                { step: '03', title: 'Close and celebrate', body: 'Close voting to freeze the final leaderboard, then export the results.' },
              ].map((s) => (
                <div key={s.step} className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(23,32,27,0.04),0_10px_30px_rgba(23,32,27,0.05)]">
                  <p className="font-display text-3xl text-gold">{s.step}</p>
                  <p className="mt-2.5 text-[15px] font-semibold tracking-tight text-neutral-900">{s.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-black/55">{s.body}</p>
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
            <SectionTitle eyebrow="Live operations" title="Controls and Results" />

            {votingBanner(
              open
                ? 'Guests can cast votes right now. Closing voting takes effect immediately and freezes the final leaderboard.'
                : 'Guests can browse nominees but cannot vote. Reopening voting resumes submissions instantly.',
              false,
            )}

            <div className={`${adminPanelCls} mt-6 overflow-hidden rounded-3xl`}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
                <h3 className="text-base font-semibold tracking-tight text-neutral-900">Current standings</h3>
                <span className="rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-[#7A5F27]">
                  {totalVotes} votes cast
                </span>
              </div>
              <div className="overflow-x-auto border-t border-black/[0.06]">
                <table className="w-full min-w-[560px] text-left">
                  <thead>
                    <tr className="bg-[#FAF8F3] text-[11px] font-semibold uppercase tracking-[0.18em] text-black/45">
                      <th className="px-6 py-3.5 font-semibold">Rank</th>
                      <th className="px-6 py-3.5 font-semibold">Nominee</th>
                      <th className="px-6 py-3.5 font-semibold">Status</th>
                      <th className="px-6 py-3.5 text-right font-semibold">Votes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-8 text-sm text-black/55">
                          No nominees yet.
                        </td>
                      </tr>
                    )}
                    {[...results]
                      .sort((a, b) => b.votes - a.votes || a.display_order - b.display_order)
                      .map((r, i) => (
                        <tr key={r.nominee_id} className="border-t border-black/[0.05] transition hover:bg-black/[0.015]">
                          <td className="px-6 py-3.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.04] text-[13px] font-semibold text-black/70">
                              {i + 1}
                            </span>
                          </td>
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="h-12 w-10 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/5">
                                <NomineePhoto nominee={r} />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold text-neutral-900">{r.full_name}</span>
                                <span className="mt-0.5 block text-xs text-black/50">
                                  {r.category === 'male' ? 'Male category' : 'Female category'}
                                  {r.department ? `, ${r.department}` : ''}
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                r.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-black/[0.04] text-black/45'
                              }`}
                            >
                              {r.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right text-[15px] font-semibold tabular-nums text-neutral-900">{r.votes}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={exportResults} className={adminPrimaryBtn}>
                <AdminIcon name="download" className="h-4 w-4" />
                Export results CSV
              </button>
              <a href="/results" target="_blank" rel="noreferrer" className={adminGhostBtn}>
                <AdminIcon name="external" className="h-4 w-4" />
                Open public leaderboard
              </a>
            </div>

            <div className="mt-8 rounded-3xl border border-red-200/80 bg-red-50/70 p-6">
              <h3 className="text-base font-semibold tracking-tight text-red-800">Reset the competition</h3>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-red-700/90">
                This deletes every vote and frees every voter name to vote again, ready for a fresh run.
                It is permanent for all votes cast so far and requires typing RESET to confirm.
              </p>
              <button
                type="button"
                onClick={() => {
                  setResetText('');
                  setConfirmReset(true);
                }}
                className={`${adminDangerBtn} mt-4 rounded-full bg-white`}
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
        body="Voting will close immediately for every guest. The current leaderboard becomes the final result, and no further votes can be cast unless you reopen voting."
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
        <label htmlFor="reset-confirm" className="mt-5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-red-700">
          Type RESET to confirm
        </label>
        <input
          id="reset-confirm"
          value={resetText}
          onChange={(e) => setResetText(e.target.value)}
          className="mt-2 w-full rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-sm font-semibold uppercase tracking-[0.3em] text-black focus:border-red-400 focus:outline-none focus:ring-4 focus:ring-red-100"
          placeholder="RESET"
          autoComplete="off"
        />
      </ConfirmModal>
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
