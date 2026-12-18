import logoUrl from '../assets/elektron-logo.png';

/**
 * The official Elektron logo, extracted from the event artwork supplied
 * for The Grand Affair (transparent background, swoosh + wordmark).
 * `variant` is kept for call-site compatibility; on light surfaces wrap
 * the logo in a dark chip (see Admin QR card).
 */
export function ElektronLogo({
  variant = 'light',
  className = 'h-9',
}: {
  variant?: 'light' | 'dark';
  className?: string;
}) {
  void variant;
  return (
    <img
      src={logoUrl}
      alt="Elektron"
      className={`w-auto select-none ${className}`}
      draggable={false}
    />
  );
}
