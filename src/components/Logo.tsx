import logoUrl from '../assets/elektron-logo.png';
import logoWhiteUrl from '../assets/elektron-logo-white.png';

/**
 * Official ELEKTRON wordmark (supplied artwork, background keyed out
 * transparent so it sits cleanly on light and dark surfaces).
 * `tone="white"` swaps the slate wordmark for white (swoosh colours kept)
 * for use on dark backgrounds. `variant` is retained for call-site
 * compatibility. `heightClass` controls display height.
 */
export function ElektronLogo({
  variant = 'light',
  tone = 'color',
  heightClass = 'h-9',
  className = '',
}: {
  variant?: 'light' | 'dark';
  tone?: 'color' | 'white';
  heightClass?: string;
  className?: string;
}) {
  void variant;
  return (
    <img
      src={tone === 'white' ? logoWhiteUrl : logoUrl}
      alt="Elektron"
      draggable={false}
      className={`${heightClass} w-auto select-none ${className}`}
    />
  );
}
