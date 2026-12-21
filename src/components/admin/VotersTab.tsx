import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { listBallots } from '../../lib/api';
import type { BallotRecord } from '../../lib/types';
import { DotNumber, downloadCSV, esc, SectionTitle } from './shared';

/**
 * Admin-only ballot register. Each guest casts ONE ballot (their own
 * full name plus a written-in Female pick and Male pick); this register
 * is the organiser record of who cast what. Names are never shown on
 * any public page.
 */
export function VotersTab() {
  const [ballots, setBallots] = useState<BallotRecord[] | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listBallots()
      .then(setBallots)
      .catch(() => {
        setBallots([]);
        setError('Could not load the ballot register.');
      });
  }, []);

  const stats = useMemo(() => {
    const all = ballots ?? [];
    const unique = new Set(all.map((v) => v.voter_name.trim().toLowerCase().replace(/\s+/g, ' '))).size;
    return { total: all.length, unique, latest: all[0]?.created_at ?? null };
  }, [ballots]);

  const filtered = useMemo(() => {
    const all = ballots ?? [];
    const q = search.trim().toLowerCase();
    return q
      ? all.filter((v) => v.voter_name.toLowerCase().includes(q) || v.pick_name.toLowerCase().includes(q))
      : all;
  }, [ballots, search]);

  function exportRegister() {
    downloadCSV('grand-affair-ballot-register.csv', [
      'voter_name,category,pick_name,created_at',
      ...(ballots ?? []).map((v) => [esc(v.voter_name), v.category, esc(v.pick_name), esc(v.created_at)].join(',')),
    ]);
  }

  const scrollToId = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const fmt = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'Not yet';

  return (
    <div>
      <SectionTitle eyebrow="One ballot per person" title="Ballot Register" />
      <p className="max-w-2xl text-[13px] leading-relaxed text-black/65">
        Guests cast one ballot each: their own full name, plus the Best Dressed Female and Best
        Dressed Male names they are writing in. Once a name has cast a ballot it cannot cast
        another, and the system rejects duplicates automatically. This register is visible to
        administrators only; voter names never appear on the public leaderboard.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div
          className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] text-white shadow-[0_10px_30px_rgba(0,43,32,0.18),inset_0_1px_0_rgba(255,255,255,.35)]"
          style={{ '--u': 'calc(100cqw / 340)', containerType: 'inline-size', color: '#FFFFFF', backgroundImage: 'radial-gradient(ellipse 60% 40% at 80% 8%, rgba(185,154,85,.30), transparent 70%), radial-gradient(ellipse 55% 45% at 8% 92%, rgba(185,154,85,.16), transparent 70%), linear-gradient(180deg, #06402f 0%, #003B2D 48%, #00241b 100%)' } as CSSProperties}
        >
          <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center px-[10%] pb-[13%] text-center">
            <p className="font-bold leading-[1.48]" style={{ fontSize: 'max(17px, calc(22.7 * var(--u)))', textShadow: '0 1px 2px rgba(0,0,0,.30)' }}>Ballot Entries</p>
            <div className="flex w-full items-center justify-center" style={{ marginTop: 'calc(26 * var(--u))', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.35))' }}>
              <DotNumber value={String(stats.total)} style={{ width: '34%' }} />
            </div>
            <p className="font-medium leading-[1.45] opacity-90" style={{ marginTop: 'calc(16 * var(--u))', fontSize: 'max(12.5px, calc(19.95 * var(--u)))', textShadow: '0 1px 1px rgba(0,0,0,.25)' }}>Total picks<br />recorded</p>
          </div>
          <button type="button" onClick={() => scrollToId('voter-register-table')} className="absolute bottom-[6%] left-1/2 z-[6] -translate-x-1/2 rounded-full border border-black/10 bg-white/95 font-semibold text-[#003B2D] shadow-[0_2px_8px_rgba(0,27,22,0.18)] transition hover:-translate-y-px hover:bg-white focus-visible:outline focus-visible:outline-[#B99A55]" style={{ height: 'max(28px, calc(34 * var(--u)))', paddingLeft: 'max(11px, calc(14 * var(--u)))', paddingRight: 'max(11px, calc(14 * var(--u)))', fontSize: 'max(11px, calc(12 * var(--u)))', whiteSpace: 'nowrap' }}>View entries</button>
        </div>

        <div
          className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] text-white shadow-[0_10px_30px_rgba(0,43,32,0.18),inset_0_1px_0_rgba(255,255,255,.35)]"
          style={{ '--u': 'calc(100cqw / 340)', containerType: 'inline-size', animationDelay: '120ms', color: '#16281e', backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(255,244,214,.65), transparent 70%), radial-gradient(ellipse 60% 50% at 92% 102%, rgba(122,95,39,.35), transparent 70%), linear-gradient(164deg, #e3c98c 0%, #c9a961 38%, #a5853f 72%, #8a6d2f 100%)' } as CSSProperties}
        >
          <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center px-[10%] pb-[13%] text-center">
            <p className="font-bold leading-[1.48]" style={{ fontSize: 'max(17px, calc(22.7 * var(--u)))' }}>Unique Voter<br />Names</p>
            <div className="flex w-full items-center justify-center" style={{ marginTop: 'calc(26 * var(--u))', filter: 'drop-shadow(0 1px 1px rgba(122,95,39,.35))' }}>
              <DotNumber value={String(stats.unique)} style={{ width: '34%' }} />
            </div>
            <p className="font-medium leading-[1.45] opacity-90" style={{ marginTop: 'calc(16 * var(--u))', fontSize: 'max(12.5px, calc(19.95 * var(--u)))' }}>One ballot<br />per name</p>
          </div>
          <button type="button" onClick={() => scrollToId('voter-matching-note')} className="absolute bottom-[6%] left-1/2 z-[6] -translate-x-1/2 rounded-full border border-black/10 bg-white/95 font-semibold text-[#003B2D] shadow-[0_2px_8px_rgba(0,27,22,0.18)] transition hover:-translate-y-px hover:bg-white focus-visible:outline focus-visible:outline-[#B99A55]" style={{ height: 'max(28px, calc(34 * var(--u)))', paddingLeft: 'max(11px, calc(14 * var(--u)))', paddingRight: 'max(11px, calc(14 * var(--u)))', fontSize: 'max(11px, calc(12 * var(--u)))', whiteSpace: 'nowrap' }}>Matching note</button>
        </div>

        <div
          className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] text-white shadow-[0_10px_30px_rgba(0,43,32,0.18),inset_0_1px_0_rgba(255,255,255,.35)]"
          style={{ '--u': 'calc(100cqw / 340)', containerType: 'inline-size', animationDelay: '240ms', color: '#003B2D', backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(255,255,255,.95), transparent 70%), radial-gradient(ellipse 60% 50% at 92% 102%, rgba(185,154,85,.25), transparent 70%), linear-gradient(180deg, #fbf7ec 0%, #f3ead3 55%, #e9dcbc 100%)' } as CSSProperties}
        >
          <div className="absolute inset-0 z-[4] flex flex-col items-center justify-center px-[10%] pb-[13%] text-center">
            <p className="font-bold leading-[1.48]" style={{ fontSize: 'max(17px, calc(22.7 * var(--u)))' }}>Latest Ballot</p>
            <div className="flex w-full items-center justify-center" style={{ marginTop: 'calc(26 * var(--u))' }}>
              <span className="whitespace-nowrap font-bold" style={{ fontSize: 'max(19px, calc(27 * var(--u)))', letterSpacing: '-0.02em' }}>{fmt(stats.latest)}</span>
            </div>
            <p className="font-medium leading-[1.45] opacity-90" style={{ marginTop: 'calc(16 * var(--u))', fontSize: 'max(12.5px, calc(19.95 * var(--u)))' }}>Most recent<br />submission</p>
          </div>
          <button type="button" onClick={exportRegister} disabled={!ballots || ballots.length === 0} className="absolute bottom-[6%] left-1/2 z-[6] -translate-x-1/2 rounded-full border border-black/10 bg-white/95 font-semibold text-[#003B2D] shadow-[0_2px_8px_rgba(0,27,22,0.18)] transition hover:-translate-y-px hover:bg-white focus-visible:outline focus-visible:outline-[#B99A55] disabled:opacity-60" style={{ height: 'max(28px, calc(34 * var(--u)))', paddingLeft: 'max(11px, calc(14 * var(--u)))', paddingRight: 'max(11px, calc(14 * var(--u)))', fontSize: 'max(11px, calc(12 * var(--u)))', whiteSpace: 'nowrap' }}>Export CSV</button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-[12px] text-red-700">
          {error}
        </p>
      )}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <label className="sr-only" htmlFor="voter-search">Search ballot names</label>
          <input
            id="voter-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a name…"
            className="w-full border border-black/10 bg-white px-3.5 py-2 text-sm text-black placeholder:text-black/30 focus:border-gold focus:outline-none sm:w-64"
          />
        </div>
        <button
          type="button"
          onClick={exportRegister}
          disabled={!ballots || ballots.length === 0}
          className="shrink-0 rounded-full border border-black/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7B3F] hover:bg-gold/10 disabled:opacity-40"
        >
          Export register CSV
        </button>
      </div>

      <div id="voter-register-table" className="mt-4 scroll-mt-24 overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[520px] text-left text-[12px]">
          <thead>
            <tr className="border-b border-black/10 bg-black/[0.04] text-[10px] uppercase tracking-[0.22em] text-[#9A7B3F]">
              <th className="px-4 py-3 font-semibold">Voter name</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Written in</th>
              <th className="px-4 py-3 font-semibold">Time</th>
            </tr>
          </thead>
          <tbody>
            {ballots === null && (
              <tr><td colSpan={4} className="px-4 py-6 text-black/60">Loading register…</td></tr>
            )}
            {ballots !== null && filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-black/60">
                  {search ? 'No ballot names match your search.' : 'No ballots recorded yet. The register fills as guests vote.'}
                </td>
              </tr>
            )}
            {filtered.slice(0, 300).map((v) => (
              <tr key={v.id} className="border-b border-black/10 text-black/80">
                <td className="px-4 py-2.5 font-semibold text-black">{v.voter_name}</td>
                <td className="px-4 py-2.5">{v.category === 'male' ? 'Male' : 'Female'}</td>
                <td className="px-4 py-2.5">{v.pick_name}</td>
                <td className="px-4 py-2.5">{fmt(v.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > 300 && (
        <p className="mt-2 text-[11px] text-black/50">
          Showing 300 of {filtered.length} entries. Export the CSV for the full register.
        </p>
      )}
      <p id="voter-matching-note" className="mt-3 scroll-mt-24 text-[11px] leading-relaxed text-black/45">
        Duplicate protection is case- and spacing-insensitive: “Adaeze Okafor”, “adaeze okafor” and
        “Adaeze  Okafor” are treated as the same voter. Written-in picks are tallied the same way,
        so spelling a name differently in capital letters still counts for the same person.
      </p>
    </div>
  );
}
