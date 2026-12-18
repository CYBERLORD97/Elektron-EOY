import type { Nominee } from '../lib/types';
import { LacePattern } from './Ornaments';

/**
 * Nominee photograph with an elegant monogram placeholder when no
 * photograph has been uploaded yet. Placeholders are clearly labelled —
 * never fake portraits.
 */
export function NomineePhoto({
  nominee,
  className = '',
  imgClassName = '',
}: {
  nominee: Pick<Nominee, 'full_name' | 'photograph_url'>;
  className?: string;
  imgClassName?: string;
}) {
  if (nominee.photograph_url) {
    return (
      <img
        src={nominee.photograph_url}
        alt={`Photograph of ${nominee.full_name}`}
        loading="lazy"
        className={`h-full w-full object-cover object-top ${imgClassName} ${className}`}
      />
    );
  }

  const initials = nominee.full_name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#EFE7D8] ${className}`}
      role="img"
      aria-label={`Photograph placeholder for ${nominee.full_name} — to be uploaded`}
    >
      <LacePattern className="absolute inset-0 h-full w-full text-black/[0.05]" />
      <div className="relative flex flex-col items-center px-4 text-center">
        <span className="font-display text-6xl font-medium text-[#9A7B3F] sm:text-7xl">{initials || '—'}</span>
        <span className="mt-3 border border-black/20 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.3em] text-black/55">
          Photograph to be uploaded
        </span>
      </div>
    </div>
  );
}
