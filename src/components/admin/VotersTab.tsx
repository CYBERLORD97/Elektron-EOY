import { useEffect, useMemo, useState } from 'react';
import { listVoters } from '../../lib/api';
import type { VoterRecord } from '../../lib/types';
import {
  AdminIcon,
  SectionTitle,
  StatCard,
  adminGhostBtn,
  adminPanelCls,
  downloadCSV,
  esc,
} from './shared';

/**
 * Admin-only voter register. Guests vote with their full name; this
 * register is the organiser record of who has voted (and for whom).
 * Names are never shown on any public page.
 */
export function VotersTab() {
  const [voters, setVoters] = useState<VoterRecord[] | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listVoters()
      .then(setVoters)
      .catch(() => {
        setVoters([]);
        setError('Could not load the voter register.');
      });
  }, []);

  const stats = useMemo(() => {
    const all = voters ?? [];
    const unique = new Set(all.map((v) => v.voter_name.trim().toLowerCase().replace(/\s+/g, ' '))).size;
    return { total: all.length, unique, latest: all[0]?.created_at ?? null };
  }, [voters]);

  const filtered = useMemo(() => {
    const all = voters ?? [];
    const q = search.trim().toLowerCase();
    return q ? all.filter((v) => v.voter_name.toLowerCase().includes(q)) : all;
  }, [voters, search]);

  function exportRegister() {
    downloadCSV('grand-affair-voter-register.csv', [
      'voter_name,nominee,created_at',
      ...(voters ?? []).map((v) => [esc(v.voter_name), esc(v.nominee_name), esc(v.created_at)].join(',')),
    ]);
  }

  const fmt = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'Not yet';

  return (
    <div>
      <SectionTitle eyebrow="One vote per category" title="Voter Register" />
      <p className="max-w-2xl text-sm leading-relaxed text-black/60">
        Guests cast their vote by entering their full name. A name can vote once in each category,
        and duplicate entries are blocked automatically. This register is visible to administrators
        only. Names never appear on the public leaderboard.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Votes cast" value={stats.total} sub="Total entries recorded" icon="clipboard" />
        <StatCard label="Unique voter names" value={stats.unique} sub="Duplicates blocked automatically" icon="users" />
        <StatCard label="Latest vote" value={fmt(stats.latest)} sub="Most recent submission" icon="clock" />
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-black/35">
            <AdminIcon name="search" className="h-4 w-4" />
          </span>
          <label className="sr-only" htmlFor="voter-search">Search voter names</label>
          <input
            id="voter-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a name…"
            className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-3.5 text-sm text-black shadow-sm placeholder:text-black/35 transition focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/15"
          />
        </div>
        <button
          type="button"
          onClick={exportRegister}
          disabled={!voters || voters.length === 0}
          className={`${adminGhostBtn} shrink-0`}
        >
          <AdminIcon name="download" className="h-4 w-4" />
          Export register CSV
        </button>
      </div>

      <div className={`${adminPanelCls} mt-4 overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="bg-[#FAF8F3] text-[11px] font-semibold uppercase tracking-[0.18em] text-black/45">
                <th className="px-6 py-3.5 font-semibold">Voter name</th>
                <th className="px-6 py-3.5 font-semibold">Voted for</th>
                <th className="px-6 py-3.5 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody>
              {voters === null && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-sm text-black/55">
                    <span className="flex items-center gap-3">
                      <span className="block h-5 w-5 animate-spin rounded-full border-2 border-black/10 border-t-gold" />
                      Loading register…
                    </span>
                  </td>
                </tr>
              )}
              {voters !== null && filtered.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-sm text-black/55">
                    {search ? 'No voter names match your search.' : 'No votes recorded yet. The register will fill as guests vote.'}
                  </td>
                </tr>
              )}
              {filtered.slice(0, 300).map((v) => (
                <tr key={v.id} className="border-t border-black/[0.05] transition hover:bg-black/[0.015]">
                  <td className="px-6 py-3.5 text-sm font-medium text-neutral-900">{v.voter_name}</td>
                  <td className="px-6 py-3.5 text-sm text-black/70">{v.nominee_name ?? 'Not recorded'}</td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-sm tabular-nums text-black/50">{fmt(v.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {filtered.length > 300 && (
        <p className="mt-3 text-xs leading-relaxed text-black/50">
          Showing 300 of {filtered.length} entries. Export the CSV for the full register.
        </p>
      )}
      <p className="mt-3 text-xs leading-relaxed text-black/45">
        Matching ignores capital letters and extra spaces. For example, Adaeze Okafor,
        adaeze okafor and Adaeze Okafor with double spacing all count as the same voter.
      </p>
    </div>
  );
}
