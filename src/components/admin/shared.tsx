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

export function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="border border-gold/25 bg-forest/40 px-5 py-5">
      <p className="font-display text-4xl text-ivory">{value}</p>
      <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-gold">{label}</p>
      {sub && <p className="mt-1 text-[11px] text-ivory/50">{sub}</p>}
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
        className="w-full max-w-md border border-gold/50 bg-midnight px-6 py-7 shadow-luxe sm:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-2xl tracking-[0.06em] text-ivory">{title}</h3>
        <p className="mt-3 text-[13px] leading-relaxed text-ivory/65">{body}</p>
        {children}
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex-1 border border-ivory/30 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory/80 transition-colors hover:border-ivory/70"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`flex-1 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.22em] transition-opacity disabled:opacity-50 ${
              danger ? 'bg-red-800 text-ivory hover:bg-red-700' : 'bg-gold text-midnight hover:bg-goldlight'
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
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-2 font-display text-3xl tracking-[0.06em] text-ivory sm:text-4xl">{title}</h2>
    </div>
  );
}
