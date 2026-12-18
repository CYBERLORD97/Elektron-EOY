import logoUrl from '../assets/elektron-logo.png';

/**
 * Official ELEKTRON wordmark (supplied artwork, background keyed out
 * transparent so it sits cleanly on light and dark surfaces).
 * The `variant` prop is retained for call-site compatibility — the
 * artwork carries its own colours.
 */
export function ElektronLogo({
  className = '',
}: {
  variant?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <img
      src={logoUrl}
      alt="Elektron"
      draggable={false}
      className={`h-9 w-auto select-none ${className}`}
    />
  );
}
