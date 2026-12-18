import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  adminSessionEmail,
  adminSignIn,
  adminSignOut,
  getAllNominees,
  getResults,
  getSettings,
  listCodes,
  resetCompetition,
  restoreDemoSeed,
  setVotingStatus,
} from '../lib/api';
import { isDemoMode, DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from '../lib/supabase';
import type { EventSettings, ResultRow } from '../lib/types';
import { ElektronLogo } from '../components/Logo';
import { StatusPill } from '../components/Layout';
import { FlourishDivider, FrameCorners } from '../components/Ornaments';
import { NomineesTab } from '../components/admin/NomineesTab';
import { CodesTab } from '../components/admin/CodesTab';
import { ConfirmModal, downloadCSV, esc, SectionTitle, StatCard } from '../components/admin/shared';

type Tab = 'overview' | 'nominees' | 'codes' | 'controls' | 'qr';
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'nominees', label: 'Nominees' },
  { id: 'codes', label: 'Voting Codes' },
  { id: 'controls', label: 'Controls & Results' },
  { id: 'qr', label: 'QR Code' },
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
      <div className="relative border border-gold/45 px-6 py-10 text-center sm:px-10">
        <FrameCorners />
        <ElektronLogo className="justify-center" />
        <p className="eyebrow mt-7">Private Access</p>
        <h1 className="mt-3 font-display text-4xl tracking-[0.1em] text-ivory">ADMINISTRATOR</h1>
        <FlourishDivider className="mx-auto mt-4 h-4 w-44 text-gold/80" />
        <p className="mt-3 text-[12px] text-ivory/60">Sign in to manage nominees, voting codes and results.</p>

        <form onSubmit={submit} className="mt-7 space-y-4 text-left">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-goldlight">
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
            <label htmlFor="admin-password" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-goldlight">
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
            <p role="alert" className="border border-red-300/40 bg-red-950/60 px-4 py-3 text-center text-[12px] text-red-100">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn-gold w-full">
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {isDemoMode && (
          <div className="mt-6 border border-dashed border-gold/50 px-4 py-3 text-left" role="status">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-goldlight">Rehearsal credentials</p>
            <p className="mt-1 font-mono text-[12px] text-ivory/75">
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
      <p className="max-w-2xl text-[13px] leading-relaxed text-ivory/65">
        Guests scan this code with their phone camera — no account or app needed. It opens the
        landing page directly and stays valid throughout the evening, including after voting closes.
      </p>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <div>
            <label htmlFor="qr-url" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-goldlight">
              Public website URL encoded in the QR code
            </label>
            <input
              id="qr-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="input-luxe font-mono text-[13px]"
            />
            <p className="mt-2 text-[11px] text-ivory/50">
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
          <ul className="list-disc space-y-1.5 pl-5 text-[12px] leading-relaxed text-ivory/60">
            <li>Print at a minimum of 4&nbsp;cm square; larger for stage screens and signage.</li>
            <li>Keep a quiet zone (blank margin) around the code — it is built into the download.</li>
            <li>Test on Android and iPhone before guests arrive.</li>
          </ul>
        </div>

        <div className="mx-auto w-fit border border-gold/50 bg-ivory px-8 py-7 text-center shadow-luxe">
          <ElektronLogo variant="dark" className="justify-center" />
          <p className="mt-3 font-display text-xl tracking-[0.14em] text-forest">THE GRAND AFFAIR</p>
          <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-forest/60">Best Dressed · Vote Here</p>
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR code linking to ${url}`} className="mx-auto mt-4 h-56 w-56" />
          ) : (
            <div className="mt-4 flex h-56 w-56 items-center justify-center text-forest/50">Enter a valid URL</div>
          )}
          <p className="mt-3 max-w-[220px] break-all text-[10px] text-forest/60">{url}</p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.28em] text-forest/50">21 · 12 · 2026 · A Black Tie Event</p>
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
  const [codeStats, setCodeStats] = useState({ total: 0, used: 0, unused: 0 });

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
      const codes = await listCodes();
      setCodeStats({
        total: codes.length,
        used: codes.filter((c) => c.is_used).length,
        unused: codes.filter((c) => !c.is_used).length,
      });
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
      setNotice(nextOpen ? 'Voting is now open — the change is live immediately.' : 'Voting is now closed.');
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
      setNotice('Competition reset — all votes cleared and codes returned to unused.');
      await refresh();
    } catch {
      setNotice('Reset failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function exportResults() {
    const sorted = [...results].sort((a, b) =>
      a.category === b.category ? b.votes - a.votes || a.display_order - b.display_order : a.category === 'male' ? -1 : 1,
    );
    downloadCSV('grand-affair-final-results.csv', [
      'rank,category,full_name,department,status,votes',
      ...sorted.map((r, i) => [i + 1, r.category, esc(r.full_name), esc(r.department), r.is_active ? 'active' : 'inactive', r.votes].join(',')),
      `total_votes,,,,,${totalVotes}`,
    ]);
  }

  const tabCls = (t: Tab) =>
    `shrink-0 border-b-2 px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors ${
      tab === t ? 'border-gold text-gold' : 'border-transparent text-ivory/60 hover:text-ivory'
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">The Grand Affair · Admin</p>
          <h1 className="mt-1.5 font-display text-3xl tracking-[0.08em] text-ivory sm:text-4xl">Organiser Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-[11px] text-ivory/55 sm:block">{email}</span>
          <button
            type="button"
            onClick={async () => {
              await adminSignOut();
              onSignOut();
            }}
            className="border border-ivory/30 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-ivory/80 hover:border-ivory/70"
          >
            Sign out
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="mt-5 border border-gold/50 bg-gold/10 px-4 py-3 text-[12px] text-goldlight">
          {notice}{' '}
          <button type="button" className="ml-2 underline underline-offset-4" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </p>
      )}

      <nav className="mt-7 flex gap-1 overflow-x-auto border-b border-gold/25" aria-label="Dashboard sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={tabCls(t.id)} aria-current={tab === t.id}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="pt-8">
        {tab === 'overview' && (
          <div>
            <SectionTitle eyebrow="At a Glance" title="Event Overview" />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              <StatCard label="Nominees" value={nomineeCount} sub={`${activeCount} active in gallery`} />
              <StatCard label="Votes received" value={totalVotes} />
              <StatCard label="Voting codes" value={codeStats.total} sub={`${codeStats.unused} unused · ${codeStats.used} used`} />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4 border border-gold/30 bg-forest/40 px-5 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-goldlight">Voting status</p>
                <p className="mt-1 font-display text-2xl text-ivory">{open ? 'Voting is open' : 'Voting is closed'}</p>
              </div>
              {settings && <StatusPill status={settings.voting_status} />}
              <div className="ml-auto flex flex-wrap gap-2">
                {open ? (
                  <button type="button" onClick={() => setConfirmClose(true)} className="border border-red-300/50 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-red-200 hover:bg-red-900/40">
                    Close Voting
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => toggleVoting(true)} className="btn-gold px-5 py-2.5">
                    Open Voting
                  </button>
                )}
                <button type="button" onClick={() => setTab('controls')} className="btn-outline px-5 py-2.5">
                  Results & Controls
                </button>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                ['1 · Prepare', 'Add nominees and photographs, generate voting codes, print the QR code.'],
                ['2 · Open voting', 'Open voting when guests arrive — takes effect immediately everywhere.'],
                ['3 · Close & celebrate', 'Close voting to freeze the final leaderboard, then export the results.'],
              ].map(([t, b]) => (
                <div key={t} className="border border-gold/20 bg-forest/30 px-5 py-4">
                  <p className="font-display text-xl text-goldlight">{t}</p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ivory/60">{b}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'nominees' && <NomineesTab />}
        {tab === 'codes' && <CodesTab />}
        {tab === 'qr' && <QrTab />}

        {tab === 'controls' && (
          <div>
            <SectionTitle eyebrow="Live Operations" title="Controls & Results" />

            <div className="border border-gold/30 bg-forest/40 px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1">
                  <h3 className="font-display text-2xl text-ivory">Voting {open ? 'is open' : 'is closed'}</h3>
                  <p className="mt-1 max-w-lg text-[12px] leading-relaxed text-ivory/60">
                    {open
                      ? 'Guests can cast votes right now. Closing voting takes effect immediately and freezes the final leaderboard.'
                      : 'Guests can browse nominees but cannot vote. Re-opening voting resumes submissions instantly.'}
                  </p>
                </div>
                {settings && <StatusPill status={settings.voting_status} />}
                {open ? (
                  <button type="button" onClick={() => setConfirmClose(true)} className="border border-red-300/50 bg-red-900/30 px-6 py-3 text-[11px] font-bold uppercase tracking-[0.22em] text-red-100 hover:bg-red-900/60">
                    Close Voting
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => toggleVoting(true)} className="btn-gold px-6 py-3">
                    Open Voting
                  </button>
                )}
              </div>
            </div>

            <h3 className="mt-9 font-display text-2xl tracking-[0.06em] text-ivory">Current standings</h3>
            <div className="mt-3 overflow-x-auto border border-gold/25">
              <table className="w-full min-w-[480px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-gold/25 bg-forest/60 text-[10px] uppercase tracking-[0.22em] text-goldlight">
                    <th className="px-4 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">Nominee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Votes</th>
                  </tr>
                </thead>
                <tbody>
                  {results.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-6 text-ivory/60">No nominees yet.</td></tr>
                  )}
                  {[...results]
                    .sort((a, b) => b.votes - a.votes || a.display_order - b.display_order)
                    .map((r, i) => (
                      <tr key={r.nominee_id} className="border-b border-gold/10 text-ivory/85">
                        <td className="px-4 py-2.5 font-display text-lg text-goldlight">{i + 1}</td>
                        <td className="px-4 py-2.5 font-display text-lg">{r.full_name}</td>
                        <td className="px-4 py-2.5">{r.is_active ? 'Active' : 'Inactive'}</td>
                        <td className="px-4 py-2.5 text-right font-display text-lg">{r.votes}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[12px] text-ivory/55">
              Total votes cast: <span className="font-semibold text-ivory">{totalVotes}</span>
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={exportResults} className="btn-gold px-6 py-3">
                Export Results CSV
              </button>
              <a href="/results" target="_blank" rel="noreferrer" className="btn-outline px-6 py-3">
                Open Public Leaderboard
              </a>
            </div>

            <div className="mt-10 border border-red-300/35 bg-red-950/30 px-5 py-6 sm:px-6">
              <h3 className="font-display text-2xl text-red-100">Reset the competition</h3>
              <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-red-100/70">
                Deletes every vote and returns all generated codes to unused, ready for a fresh run.
                This is permanent for all votes cast so far — it requires typing RESET to confirm.
              </p>
              <button
                type="button"
                onClick={() => { setResetText(''); setConfirmReset(true); }}
                className="mt-4 border border-red-300/60 px-6 py-3 text-[11px] font-bold uppercase tracking-[0.22em] text-red-100 hover:bg-red-900/50"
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
        body="Every vote will be deleted and every voting code returned to unused. This cannot be undone."
        confirmLabel="Reset Everything"
        danger
        busy={busy || resetText !== 'RESET'}
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      >
        <label htmlFor="reset-confirm" className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.26em] text-red-200">
          Type RESET to confirm
        </label>
        <input
          id="reset-confirm"
          value={resetText}
          onChange={(e) => setResetText(e.target.value)}
          className="mt-2 w-full border border-red-300/40 bg-midnight px-3.5 py-2.5 text-sm uppercase tracking-[0.3em] text-ivory focus:border-red-300 focus:outline-none"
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
      <div className="mx-auto max-w-md px-4 py-24 text-center" aria-busy="true">
        <p className="text-[11px] uppercase tracking-[0.3em] text-ivory/50">Checking session…</p>
      </div>
    );
  }

  return email ? (
    <Dashboard email={email} onSignOut={handleSignOut} />
  ) : (
    <Login
      onSuccess={(e) => setEmail(e)}
    />
  );
}


