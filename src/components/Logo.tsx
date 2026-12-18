import logoUrl from '../assets/elektron-logo.png';

/**
 * Official ELEKTRON wordmark (supplied artwork, background keyed out
 * transparent so it sits cleanly on light and dark surfaces).
 * The `variant` prop is retained for call-site compatibility — the
 * artwork carries its own colours. `heightClass` controls display height.
 */
export function ElektronLogo({
  variant = 'light',
  heightClass = 'h-9',
  className = '',
}: {
  variant?: 'light' | 'dark';
  heightClass?: string;
  className?: string;
}) {
  void variant;
  return (
    <img
      src={logoUrl}
      alt="Elektron"
      draggable={false}
      className={`${heightClass} w-auto select-none ${className}`}
    />
  );
}
