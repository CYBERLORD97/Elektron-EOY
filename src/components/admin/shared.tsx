import type { ReactNode } from 'react';

export function downloadCSV(filename: string, lines: string[]) {
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const esc = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export { esc };

/* ── Shared admin styles ─────────────────────────────────────────────── */

export const adminInputCls =
  'w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-black shadow-sm placeholder:text-black/35 transition focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/15';

export const adminLabelCls =
  'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-black/50';

export const adminPrimaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#004c39] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50';

export const adminGhostBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-2.5 text-[13px] font-semibold text-black/75 shadow-sm transition hover:border-black/20 hover:text-black active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50';

export const adminDangerBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-red-700 transition hover:bg-red-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50';

export const adminPanelCls =
  'rounded-2xl border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(23,32,27,0.04),0_10px_30px_rgba(23,32,27,0.05)]';

/* ── Icons (stroke, 24px grid) ───────────────────────────────────────── */

export type AdminIconName =
  | 'grid'
  | 'users'
  | 'clipboard'
  | 'sliders'
  | 'qr'
  | 'search'
  | 'download'
  | 'plus'
  | 'logout'
  | 'lock'
  | 'trophy'
  | 'check'
  | 'clock'
  | 'external'
  | 'arrow';

export function AdminIcon({ name, className = 'h-5 w-5' }: { name: AdminIconName; className?: string }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    viewBox: '0 0 24 24',
    className,
    'aria-hidden': true,
  };
  switch (name) {
    case 'grid':
      return <svg {...common}><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></svg>;
    case 'users':
      return <svg {...common}><circle cx="9" cy="8" r="3.5" /><path d="M3.5 20c.7-3.3 2.8-5 5.5-5s4.8 1.7 5.5 5" /><circle cx="17.5" cy="9" r="2.5" /><path d="M17 15.2c2 .3 3.2 1.9 3.7 4.8" /></svg>;
    case 'clipboard':
      return <svg {...common}><path d="M6 4h12a1 1 0 011 1v15a1 1 0 01-1 1H6a1 1 0 01-1-1V5a1 1 0 011-1z" /><path d="M9 4.5V3h6v1.5" /><path d="M9 11h6M9 15h4" /></svg>;
    case 'sliders':
      return <svg {...common}><path d="M4 7h8M18 7h2M4 17h2M12 17h8" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></svg>;
    case 'qr':
      return <svg {...common}><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h3v3h-3zM20 17v3M14 20h.01M20 20h.01M17 14h.01" /></svg>;
    case 'search':
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
    case 'download':
      return <svg {...common}><path d="M12 4v10m0 0l-4-4m4 4l4-4M5 20h14" /></svg>;
    case 'plus':
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case 'logout':
      return <svg {...common}><path d="M10 5H6a2 2 0 00-2 2v10a2 2 0 002 2h4M14 8l4 4-4 4M18 12H9" /></svg>;
    case 'lock':
      return <svg {...common}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 118 0v3" /></svg>;
    case 'trophy':
      return <svg {...common}><path d="M8 4h8v5a4 4 0 01-8 0V4zM8 5H5.5a2.5 2.5 0 002.7 4.2M16 5h2.5a2.5 2.5 0 01-2.7 4.2M12 13v3M8.5 20h7M12 16v2" /></svg>;
    case 'check':
      return <svg {...common}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
    case 'clock':
      return <svg {...common}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
    case 'arrow':
      return <svg {...common}><path d="M4 12h15m-6-6l6 6-6 6" /></svg>;
    case 'external':
      return <svg {...common}><path d="M9 5H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-3M14 4h6v6M20 4L11 13" /></svg>;
  }
}

/* ── Components ──────────────────────────────────────────────────────── */

export function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: AdminIconName;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(23,32,27,0.04),0_10px_30px_rgba(23,32,27,0.05)]">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-goldlight to-gold" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/45">{label}</p>
          <p className="mt-2 truncate font-display text-4xl leading-none text-neutral-900">{value}</p>
          {sub && <p className="mt-2.5 text-xs leading-relaxed text-black/50">{sub}</p>}
        </div>
        {icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest/[0.06] text-forest">
            <AdminIcon name={icon} className="h-5 w-5" />
          </span>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-midnight/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white px-6 py-7 shadow-2xl sm:rounded-3xl sm:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold tracking-tight text-neutral-900">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-black/60">{body}</p>
        {children}
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className={`${adminGhostBtn} flex-1`}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex flex-1 items-center justify-center rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-50 ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-forest hover:bg-[#004c39]'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9A7B3F]">{eyebrow}</p>
      <h2 className="mt-2 font-display text-3xl tracking-[0.02em] text-neutral-900 sm:text-4xl">{title}</h2>
    </div>
  );
}
