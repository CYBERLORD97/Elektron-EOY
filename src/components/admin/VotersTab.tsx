import { useEffect, useMemo, useState } from 'react';
import { listVoters } from '../../lib/api';
import type { VoterRecord } from '../../lib/types';
import { downloadCSV, esc, SectionTitle, StatCard } from './shared';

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
      : '—';

  return (
    <div>
      <SectionTitle eyebrow="One name · One vote" title="Voter Register" />
      <p className="max-w-2xl text-[13px] leading-relaxed text-ivory/65">
        Guests cast their vote by entering their full name. Once a name has voted it cannot vote
        again — the system rejects duplicates automatically. This register is visible to
        administrators only; names never appear on the public leaderboard.
      </p>

      <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="Votes cast" value={stats.total} />
        <StatCard label="Unique voter names" value={stats.unique} sub="duplicates blocked" />
        <StatCard label="Latest vote" value={fmt(stats.latest)} sub="most recent submission" />
      </div>

      {error && (
        <p role="alert" className="mt-5 border border-red-300/40 bg-red-950/60 px-4 py-3 text-[12px] text-red-100">
          {error}
        </p>
      )}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <label className="sr-only" htmlFor="voter-search">Search voter names</label>
          <input
            id="voter-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a name…"
            className="w-full border border-gold/30 bg-midnight/60 px-3.5 py-2 text-sm text-ivory placeholder:text-ivory/30 focus:border-gold focus:outline-none sm:w-64"
          />
        </div>
        <button
          type="button"
          onClick={exportRegister}
          disabled={!voters || voters.length === 0}
          className="shrink-0 border border-gold/50 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-goldlight hover:bg-gold/10 disabled:opacity-40"
        >
          Export register CSV
        </button>
      </div>

      <div className="mt-4 overflow-x-auto border border-gold/25">
        <table className="w-full min-w-[520px] text-left text-[12px]">
          <thead>
            <tr className="border-b border-gold/25 bg-forest/60 text-[10px] uppercase tracking-[0.22em] text-goldlight">
              <th className="px-4 py-3 font-semibold">Voter name</th>
              <th className="px-4 py-3 font-semibold">Voted for</th>
              <th className="px-4 py-3 font-semibold">Time</th>
            </tr>
          </thead>
          <tbody>
            {voters === null && (
              <tr><td colSpan={3} className="px-4 py-6 text-ivory/60">Loading register…</td></tr>
            )}
            {voters !== null && filtered.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-ivory/60">
                  {search ? 'No voter names match your search.' : 'No votes recorded yet — the register fills as guests vote.'}
                </td>
              </tr>
            )}
            {filtered.slice(0, 300).map((v) => (
              <tr key={v.id} className="border-b border-gold/10 text-ivory/80">
                <td className="px-4 py-2.5 font-semibold text-ivory">{v.voter_name}</td>
                <td className="px-4 py-2.5">{v.nominee_name ?? '—'}</td>
                <td className="px-4 py-2.5">{fmt(v.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > 300 && (
        <p className="mt-2 text-[11px] text-ivory/50">
          Showing the 300 most recent of {filtered.length} — export the CSV for the full register.
        </p>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-ivory/45">
        Duplicate protection is case- and spacing-insensitive: “Adaeze Okafor”, “adaeze okafor” and
        “Adaeze  Okafor” are treated as the same voter.
      </p>
    </div>
  );
}
