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
  | 'external';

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
    case 'external':
      return <svg {...common}><path d="M9 5H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-3M14 4h6v6M20 4L11 13" /></svg>;
  }
}


export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = 'mint',
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: AdminIconName;
  tone?: 'mint' | 'lavender' | 'peach' | 'gold';
}) {
  const tones: Record<string, string> = {
    mint: 'bg-[#D9F5E5] text-[#15945B]',
    lavender: 'bg-[#E4E0FA] text-[#6D5BD0]',
    peach: 'bg-[#FFE8D1] text-[#D97B29]',
    gold: 'bg-[#F5EACC] text-[#9A7B3F]',
  };
  return (
    <div className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(16,24,20,0.05),0_12px_32px_rgba(16,24,20,0.045)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-black/45">{label}</p>
          <p className="mt-1.5 truncate text-[26px] font-bold leading-tight tracking-tight text-neutral-900">{value}</p>
          {sub && <p className="mt-1 text-xs leading-relaxed text-black/45">{sub}</p>}
        </div>
        {icon && (
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}>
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
  children?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-midnight/85 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md border border-black/10 bg-white px-6 py-7 shadow-[0_20px_50px_rgba(60,50,30,0.12)] sm:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-2xl tracking-[0.06em] text-black">{title}</h3>
        <p className="mt-3 text-[13px] leading-relaxed text-black/65">{body}</p>
        {children}
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex-1 border border-black/15 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-black/80 transition-colors hover:border-black/15"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`flex-1 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.22em] transition-opacity disabled:opacity-50 ${
              danger ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-gold text-midnight hover:bg-goldlight'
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
    <div className="mb-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9A7B3F]">{eyebrow}</p>
      <h2 className="mt-1 text-[22px] font-bold tracking-tight text-neutral-900">{title}</h2>
    </div>
  );
}
