/**
 * Elektron wordmark recreated from the event collateral: italic bold
 * letterforms with the teal/orange orbital swoosh. The brand colours
 * (teal #168F82, orange #E78B32) are reserved for this mark.
 */
export function ElektronLogo({
  variant = 'light',
  className = '',
}: {
  variant?: 'light' | 'dark';
  className?: string;
}) {
  const word = variant === 'light' ? '#E8E2D2' : '#334155';
  return (
    <span
      className={`inline-flex select-none items-center gap-2 ${className}`}
      role="img"
      aria-label="Elektron"
    >
      <svg viewBox="0 0 46 34" className="h-7 w-9 shrink-0" aria-hidden="true">
        <ellipse
          cx="23"
          cy="17"
          rx="20"
          ry="9"
          fill="none"
          stroke="#168F82"
          strokeWidth="4"
          strokeDasharray="86 60"
          strokeDashoffset="-12"
          transform="rotate(-18 23 17)"
          strokeLinecap="round"
        />
        <ellipse
          cx="23"
          cy="17"
          rx="20"
          ry="9"
          fill="none"
          stroke="#E78B32"
          strokeWidth="4"
          strokeDasharray="52 94"
          strokeDashoffset="-96"
          transform="rotate(-18 23 17)"
          strokeLinecap="round"
        />
      </svg>
      <span
        className="text-[19px] font-bold italic tracking-[0.06em]"
        style={{ color: word, fontFamily: 'Montserrat, sans-serif' }}
      >
        ELEKTRON
      </span>
    </span>
  );
}
