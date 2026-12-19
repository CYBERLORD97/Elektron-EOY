import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { listVoters } from '../../lib/api';
import type { VoterRecord } from '../../lib/types';
import { downloadCSV, esc, SectionTitle } from './shared';

const GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['010', '110', '010', '010', '010', '010', '111'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
};

/** LED dot-matrix number, circles on a 7-row bitmap grid. */
function DotNumber({ value, style }: { value: string; style?: CSSProperties }) {
  const pitchX = 5;
  const pitchY = 4;
  const r = 1.55;
  const circles: React.ReactNode[] = [];
  let x = 0;
  value.split('').forEach((ch, ci) => {
    const glyph = GLYPHS[ch] ?? GLYPHS['0'];
    const w = glyph[0].length;
    glyph.forEach((row, rowI) => {
      row.split('').forEach((bit, col) => {
        if (bit === '1') {
          circles.push(<circle key={`${ci}-${x + col}-${rowI}`} cx={x + col * pitchX + 1.55} cy={rowI * pitchY + 1.55} r={r} />);
        }
      });
    });
    x += w * pitchX + pitchX;
  });
  const totalW = Math.max(x - pitchX, 1);
  return (
    <svg viewBox={`0 0 ${totalW} 28`} fill="currentColor" style={style} role="img" aria-label={value}>
      {circles}
    </svg>
  );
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

  const scrollToId = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const fmt = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'Not yet';

  return (
    <div>
      <SectionTitle eyebrow="One vote per category" title="Voter Register" />
      <p className="max-w-2xl text-[13px] leading-relaxed text-black/65">
        Guests cast their vote by entering their full name. Once a name has voted it cannot vote
        again. The system rejects duplicates automatically. This register is visible to
        administrators only; names never appear on the public leaderboard.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div
          className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] border border-white/40 text-white shadow-[0_2px_4px_rgba(50,28,39,.30),inset_0_1px_0_rgba(255,255,255,.24)]"
          style={{ '--u': 'calc(100cqw / 429)', containerType: 'inline-size', backgroundImage: 'radial-gradient(ellipse 44% 34% at 106% 20%, rgba(255,222,211,.10) 0%, transparent 74%), radial-gradient(ellipse 105% 32% at 50% 80%, rgba(255,218,204,.20) 0%, rgba(255,205,196,.10) 48%, transparent 78%), radial-gradient(ellipse 52% 54% at -8% 44%, rgba(255,216,207,.20) 0%, transparent 77%), linear-gradient(180deg, #bd4468 0%, #ad355b 38%, #a63b50 72%, #8c1320 100%)' } as CSSProperties}
        >
          <p className="absolute left-[5%] top-[6.1%] z-[4] w-[90%] text-center font-semibold leading-[1.48] text-white/[0.96]" style={{ fontSize: 'calc(22.7 * var(--u))', textShadow: '0 1px 1px rgba(72,28,48,.14)' }}>Votes Cast</p>
          <div className="absolute left-0 z-[5] flex w-full items-end justify-center" style={{ top: '48.6%', filter: 'drop-shadow(0 1px 1px rgba(104,27,54,.08))' }}>
            <DotNumber value={String(stats.total)} style={{ width: '31.2%' }} />
          </div>
          <p className="absolute left-[10%] top-[65.1%] z-[5] w-[80%] text-center leading-[1.45] text-white/[0.87]" style={{ fontSize: 'calc(19.95 * var(--u))', textShadow: '0 1px 2px rgba(60,21,35,.16)' }}>Total entries<br />recorded</p>
          <button type="button" onClick={() => scrollToId('voter-register-table')} className="absolute left-1/2 top-[83.75%] z-[6] -translate-x-1/2 rounded-full bg-white/[0.97] font-normal text-[#2d2d2d] shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_3px_rgba(58,25,39,.08)] transition hover:-translate-y-[2px] hover:shadow-[0_8px_20px_rgba(58,25,39,.16)] focus-visible:outline focus-visible:outline-white/80" style={{ width: 'calc(111 * var(--u))', height: 'calc(44 * var(--u))', fontSize: 'calc(14 * var(--u))' }}>View entries</button>
        </div>

        <div
          className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] border border-white/40 text-white shadow-[0_2px_4px_rgba(50,28,39,.30),inset_0_1px_0_rgba(255,255,255,.24)]"
          style={{ '--u': 'calc(100cqw / 429)', containerType: 'inline-size', animationDelay: '120ms', backgroundImage: 'radial-gradient(ellipse 43% 42% at -5% 30%, rgba(228,220,255,.53), transparent 78%), radial-gradient(ellipse 43% 42% at 105% 30%, rgba(245,200,210,.54), transparent 78%), radial-gradient(ellipse 38% 31% at 80% 90%, rgba(230,190,191,.38), transparent 74%), linear-gradient(164deg, #c9b5e1 0%, #ad80ca 29%, #9d4f72 64%, #793246 100%)' } as CSSProperties}
        >
          <p className="absolute left-[5%] top-[6.1%] z-[4] w-[90%] text-center font-semibold leading-[1.48] text-white/[0.96]" style={{ fontSize: 'calc(22.7 * var(--u))', textShadow: '0 1px 1px rgba(72,28,48,.14)' }}>Unique Voter<br />Names</p>
          <div className="absolute left-0 z-[5] flex w-full items-end justify-center" style={{ top: '48.6%', filter: 'drop-shadow(0 1px 1px rgba(104,27,54,.08))' }}>
            <DotNumber value={String(stats.unique)} style={{ width: '31.2%' }} />
          </div>
          <p className="absolute left-[10%] top-[65.1%] z-[5] w-[80%] text-center leading-[1.45] text-white/[0.87]" style={{ fontSize: 'calc(19.95 * var(--u))', textShadow: '0 1px 2px rgba(60,21,35,.16)' }}>Duplicates blocked<br />automatically</p>
          <button type="button" onClick={() => scrollToId('voter-matching-note')} className="absolute left-1/2 top-[83.75%] z-[6] -translate-x-1/2 rounded-full bg-white/[0.97] font-normal text-[#2d2d2d] shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_3px_rgba(58,25,39,.08)] transition hover:-translate-y-[2px] hover:shadow-[0_8px_20px_rgba(58,25,39,.16)] focus-visible:outline focus-visible:outline-white/80" style={{ width: 'calc(111 * var(--u))', height: 'calc(44 * var(--u))', fontSize: 'calc(14 * var(--u))' }}>Matching note</button>
        </div>

        <div
          className="glass-grain glass-sheen animate-fade-up relative mx-auto aspect-[429/554] w-full max-w-[429px] overflow-hidden rounded-[20px] border border-white/40 text-white shadow-[0_2px_4px_rgba(50,28,39,.30),inset_0_1px_0_rgba(255,255,255,.24)]"
          style={{ '--u': 'calc(100cqw / 429)', containerType: 'inline-size', animationDelay: '240ms', backgroundImage: 'radial-gradient(ellipse 38% 24% at 102% 8%, rgba(255,190,164,.24), transparent 75%), radial-gradient(ellipse 80% 36% at 62% 57%, rgba(255,141,36,.62), transparent 72%), radial-gradient(ellipse 58% 30% at 6% 103%, rgba(199,49,45,.38), transparent 76%), linear-gradient(177deg, #d84736 0%, #dd523c 24%, #e8703d 52%, #de5641 78%, #d34239 100%)' } as CSSProperties}
        >
          <p className="absolute left-[5%] top-[6.1%] z-[4] w-[90%] text-center font-semibold leading-[1.48] text-white/[0.96]" style={{ fontSize: 'calc(22.7 * var(--u))', textShadow: '0 1px 1px rgba(72,28,48,.14)' }}>Latest Vote</p>
          <div className="absolute left-0 z-[5] flex w-full items-end justify-center" style={{ top: '49.5%', filter: 'drop-shadow(0 1px 1px rgba(104,27,54,.08))' }}>
            <span className="whitespace-nowrap font-semibold text-white/[0.97]" style={{ fontSize: 'calc(27 * var(--u))', letterSpacing: '-0.02em' }}>{fmt(stats.latest)}</span>
          </div>
          <p className="absolute left-[10%] top-[65.1%] z-[5] w-[80%] text-center leading-[1.45] text-white/[0.87]" style={{ fontSize: 'calc(19.95 * var(--u))', textShadow: '0 1px 2px rgba(60,21,35,.16)' }}>Most recent<br />submission</p>
          <button type="button" onClick={exportRegister} disabled={!voters || voters.length === 0} className="absolute left-1/2 top-[83.75%] z-[6] -translate-x-1/2 rounded-full bg-white/[0.97] font-normal text-[#2d2d2d] shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_3px_rgba(58,25,39,.08)] transition hover:-translate-y-[2px] hover:shadow-[0_8px_20px_rgba(58,25,39,.16)] focus-visible:outline focus-visible:outline-white/80 disabled:opacity-60" style={{ width: 'calc(111 * var(--u))', height: 'calc(44 * var(--u))', fontSize: 'calc(14 * var(--u))' }}>Export CSV</button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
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
            className="w-full border border-black/10 bg-white px-3.5 py-2 text-sm text-black placeholder:text-black/30 focus:border-gold focus:outline-none sm:w-64"
          />
        </div>
        <button
          type="button"
          onClick={exportRegister}
          disabled={!voters || voters.length === 0}
          className="shrink-0 border border-black/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7B3F] hover:bg-gold/10 disabled:opacity-40"
        >
          Export register CSV
        </button>
      </div>

      <div id="voter-register-table" className="mt-4 scroll-mt-24 overflow-x-auto border border-black/10">
        <table className="w-full min-w-[520px] text-left text-[12px]">
          <thead>
            <tr className="border-b border-black/10 bg-black/[0.04] text-[10px] uppercase tracking-[0.22em] text-[#9A7B3F]">
              <th className="px-4 py-3 font-semibold">Voter name</th>
              <th className="px-4 py-3 font-semibold">Voted for</th>
              <th className="px-4 py-3 font-semibold">Time</th>
            </tr>
          </thead>
          <tbody>
            {voters === null && (
              <tr><td colSpan={3} className="px-4 py-6 text-black/60">Loading register…</td></tr>
            )}
            {voters !== null && filtered.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-black/60">
                  {search ? 'No voter names match your search.' : 'No votes recorded yet. The register fills as guests vote.'}
                </td>
              </tr>
            )}
            {filtered.slice(0, 300).map((v) => (
              <tr key={v.id} className="border-b border-black/10 text-black/80">
                <td className="px-4 py-2.5 font-semibold text-black">{v.voter_name}</td>
                <td className="px-4 py-2.5">{v.nominee_name ?? 'Not recorded'}</td>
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
        “Adaeze  Okafor” are treated as the same voter.
      </p>
    </div>
  );
}
