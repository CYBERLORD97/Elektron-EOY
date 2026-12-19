import { useEffect, useMemo, useState } from 'react';
import { listVoters } from '../../lib/api';
import type { VoterRecord } from '../../lib/types';
import { AdminIcon, SectionTitle, StatCard, downloadCSV, esc } from './shared';

const CARD =
  'rounded-3xl bg-white shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)]';
const BLACK_PILL =
  'inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50';
const AVATAR_TONES = [
  'bg-[#D9F5E5] text-[#15945B]',
  'bg-[#E4E0FA] text-[#6D5BD0]',
  'bg-[#FFE8D1] text-[#D97B29]',
  'bg-[#F5EACC] text-[#9A7B3F]',
];

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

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
      <p className="max-w-2xl text-sm leading-relaxed text-black/55">
        Guests cast their vote by entering their full name. A name can vote once in each category,
        and duplicate entries are blocked automatically. This register is visible to administrators
        only. Names never appear on the public leaderboard.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Votes cast" value={stats.total} sub="Total entries recorded" icon="clipboard" tone="mint" />
        <StatCard label="Unique voter names" value={stats.unique} sub="Duplicates blocked automatically" icon="users" tone="lavender" />
        <StatCard label="Latest vote" value={fmt(stats.latest)} sub="Most recent submission" icon="clock" tone="peach" />
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className={`${CARD} mt-5 overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 px-5 pb-4 pt-5 sm:px-6">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-black/35">
              <AdminIcon name="search" className="h-4 w-4" />
            </span>
            <label className="sr-only" htmlFor="voter-search">Search voter names</label>
            <input
              id="voter-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a name…"
              className="w-full rounded-xl border border-transparent bg-black/[0.03] py-2.5 pl-10 pr-3.5 text-sm text-black placeholder:text-black/40 transition focus:border-black/10 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={exportRegister}
            disabled={!voters || voters.length === 0}
            className={`${BLACK_PILL} ml-auto`}
          >
            <AdminIcon name="download" className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="bg-[#F7F8F7] text-[11px] font-semibold uppercase tracking-[0.14em] text-black/40">
                <th className="px-6 py-3 font-semibold">Voter name</th>
                <th className="px-6 py-3 font-semibold">Voted for</th>
                <th className="px-6 py-3 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody>
              {voters === null && (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-sm text-black/50">
                    <span className="flex items-center gap-3">
                      <span className="block h-5 w-5 animate-spin rounded-full border-2 border-black/10 border-t-gold" />
                      Loading register…
                    </span>
                  </td>
                </tr>
              )}
              {voters !== null && filtered.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-center text-sm text-black/50">
                    {search ? 'No voter names match your search.' : 'No votes recorded yet. The register fills as guests vote.'}
                  </td>
                </tr>
              )}
              {filtered.slice(0, 300).map((v, i) => (
                <tr key={v.id} className="border-t border-black/[0.04] transition hover:bg-black/[0.015]">
                  <td className="px-6 py-3.5">
                    <span className="flex items-center gap-3">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${AVATAR_TONES[i % AVATAR_TONES.length]}`}>
                        {initialsOf(v.voter_name)}
                      </span>
                      <span className="text-sm font-semibold text-neutral-900">{v.voter_name}</span>
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-sm text-black/60">{v.nominee_name ?? 'Not recorded'}</td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-[13px] tabular-nums text-black/45">{fmt(v.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-black/[0.05] px-6 py-4 text-xs text-black/45">
          {filtered.length > 300
            ? `Showing 300 of ${filtered.length} entries. Export the CSV for the full register.`
            : `Showing ${filtered.length} ${filtered.length === 1 ? 'entry' : 'entries'}`}
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-black/45">
        Matching ignores capital letters and extra spaces. For example, Adaeze Okafor,
        adaeze okafor and Adaeze Okafor with double spacing all count as the same voter.
      </p>
    </div>
  );
}
