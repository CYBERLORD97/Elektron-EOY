import { useEffect, useMemo, useState } from 'react';
import { generateCodes, getDemoRawCodes, listCodes } from '../../lib/api';
import { isDemoMode } from '../../lib/supabase';
import type { VotingCodeRecord } from '../../lib/types';
import { downloadCSV, esc, SectionTitle, StatCard } from './shared';

type Filter = 'all' | 'used' | 'unused';

export function CodesTab() {
  const [codes, setCodes] = useState<VotingCodeRecord[] | null>(null);
  const [count, setCount] = useState(25);
  const [generating, setGenerating] = useState(false);
  const [freshCodes, setFreshCodes] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const load = () => listCodes().then(setCodes).catch(() => setCodes([]));
  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const all = codes ?? [];
    const used = all.filter((c) => c.is_used).length;
    return { total: all.length, used, unused: all.length - used };
  }, [codes]);

  const filtered = useMemo(() => {
    const all = codes ?? [];
    return all.filter((c) => {
      if (filter === 'used' && !c.is_used) return false;
      if (filter === 'unused' && c.is_used) return false;
      if (search && !c.code_hint.toUpperCase().includes(search.trim().toUpperCase())) return false;
      return true;
    });
  }, [codes, filter, search]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setCopied(false);
    try {
      const raws = await generateCodes(count);
      setFreshCodes(raws);
      await load();
    } catch {
      setError('Could not generate codes. Please try again.');
    } finally {
      setGenerating(false);
    }
  }

  function downloadFresh() {
    if (!freshCodes) return;
    downloadCSV('grand-affair-voting-codes.csv', [
      'voting_code',
      ...freshCodes.map((c) => esc(c)),
    ]);
  }

  function downloadAudit() {
    downloadCSV('grand-affair-code-register.csv', [
      'code_hint,status,created_at,used_at',
      ...(codes ?? []).map((c) =>
        [esc(c.code_hint), c.is_used ? 'used' : 'unused', esc(c.created_at), esc(c.used_at)].join(','),
      ),
    ]);
  }

  async function copyFresh() {
    if (!freshCodes) return;
    try {
      await navigator.clipboard.writeText(freshCodes.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable — textarea remains selectable */
    }
  }

  const fmt = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <div>
      <SectionTitle eyebrow="One code · One vote" title="Voting Codes" />

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="Generated" value={stats.total} />
        <StatCard label="Used" value={stats.used} sub="votes recorded" />
        <StatCard label="Unused" value={stats.unused} sub="still available" />
      </div>

      <form onSubmit={handleGenerate} className="mt-6 border border-gold/30 bg-forest/40 px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="sm:w-48">
            <label htmlFor="code-count" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.26em] text-goldlight">
              Number of codes (max 150)
            </label>
            <input
              id="code-count"
              type="number"
              min={1}
              max={150}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(150, Number(e.target.value) || 1)))}
              className="w-full border border-gold/30 bg-midnight/60 px-3.5 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
            />
          </div>
          <button type="submit" disabled={generating} className="btn-gold px-6 py-3">
            {generating ? 'Generating…' : 'Generate Codes'}
          </button>
          <p className="text-[11px] leading-relaxed text-ivory/50 sm:max-w-xs">
            Codes are unpredictable (GA-XXXXXX-XXXX). Only their hashes are stored — download them
            now, as full codes cannot be recovered later.
          </p>
        </div>
        {error && (
          <p role="alert" className="mt-4 border border-red-300/40 bg-red-950/60 px-4 py-3 text-[12px] text-red-100">
            {error}
          </p>
        )}
      </form>

      {freshCodes && (
        <div className="mt-6 border border-gold bg-gold/[0.08] px-5 py-5 sm:px-6" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-2xl text-goldlight">
              {freshCodes.length} new codes generated
            </h3>
            <div className="flex gap-2">
              <button type="button" onClick={copyFresh} className="border border-gold/60 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-goldlight hover:bg-gold/10">
                {copied ? 'Copied ✓' : 'Copy all'}
              </button>
              <button type="button" onClick={downloadFresh} className="bg-gold px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-midnight hover:bg-goldlight">
                Download CSV
              </button>
            </div>
          </div>
          <p className="mt-2 text-[12px] text-ivory/65">
            Save these immediately — print or share one code per guest. For security, only hashes are
            kept in the database, so these full codes are shown just this once.
          </p>
          <textarea
            readOnly
            value={freshCodes.join('\n')}
            rows={Math.min(10, freshCodes.length)}
            aria-label="Newly generated voting codes — shown once"
            className="mt-4 w-full border border-gold/30 bg-midnight px-4 py-3 font-mono text-[13px] leading-relaxed tracking-[0.12em] text-ivory"
            onFocus={(e) => e.target.select()}
          />
          <button
            type="button"
            onClick={() => setFreshCodes(null)}
            className="mt-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-ivory/60 underline-offset-4 hover:text-ivory hover:underline"
          >
            I’ve saved them — hide codes
          </button>
        </div>
      )}

      {isDemoMode && (
        <div className="mt-6 border border-dashed border-gold/50 px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-goldlight">
            Rehearsal mode — test codes
          </p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-ivory/60">
            In demo mode a few seeded codes are shown so you can test the vote flow. In production
            codes are never displayed again after generation.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {getDemoRawCodes().slice(0, 8).map((c) => (
              <code key={c} className="border border-gold/30 bg-midnight px-2.5 py-1 font-mono text-[12px] tracking-[0.1em] text-ivory">
                {c}
              </code>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2" role="tablist" aria-label="Filter codes by status">
          {(['all', 'unused', 'used'] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors ${
                filter === f ? 'border-gold bg-gold text-midnight' : 'border-gold/35 text-ivory/70 hover:border-gold'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-3 sm:items-center">
          <label className="sr-only" htmlFor="code-search">Search by code hint</label>
          <input
            id="code-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hint e.g. GA-AB12"
            className="w-full border border-gold/30 bg-midnight/60 px-3.5 py-2 text-sm text-ivory placeholder:text-ivory/30 focus:border-gold focus:outline-none sm:w-52"
          />
          <button type="button" onClick={downloadAudit} className="shrink-0 border border-gold/50 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-goldlight hover:bg-gold/10">
            Export register CSV
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto border border-gold/25">
        <table className="w-full min-w-[520px] text-left text-[12px]">
          <thead>
            <tr className="border-b border-gold/25 bg-forest/60 text-[10px] uppercase tracking-[0.22em] text-goldlight">
              <th className="px-4 py-3 font-semibold">Code hint</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Generated</th>
              <th className="px-4 py-3 font-semibold">Used at</th>
            </tr>
          </thead>
          <tbody>
            {codes === null && (
              <tr><td colSpan={4} className="px-4 py-6 text-ivory/60">Loading codes…</td></tr>
            )}
            {codes !== null && filtered.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-ivory/60">No codes match this view.</td></tr>
            )}
            {filtered.slice(0, 200).map((c) => (
              <tr key={c.id} className="border-b border-gold/10 text-ivory/80">
                <td className="px-4 py-2.5 font-mono tracking-[0.08em]">{c.code_hint}••••••</td>
                <td className="px-4 py-2.5">
                  <span className={c.is_used ? 'text-ivory/50' : 'font-semibold text-goldlight'}>
                    {c.is_used ? 'Used' : 'Unused'}
                  </span>
                </td>
                <td className="px-4 py-2.5">{fmt(c.created_at)}</td>
                <td className="px-4 py-2.5">{fmt(c.used_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > 200 && (
        <p className="mt-2 text-[11px] text-ivory/50">Showing first 200 of {filtered.length} — export the CSV register for the full list.</p>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-ivory/45">
        Full codes are never stored or shown here — only a short hint and a cryptographic hash. Raw
        codes exist solely in the CSV downloaded at generation time.
      </p>
    </div>
  );
}
