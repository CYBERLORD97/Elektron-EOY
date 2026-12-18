/**
 * Ornamental language translated from The Grand Affair invitation:
 * fine gold framing, corner flourishes and symmetric scrollwork dividers.
 * All ornament is inline SVG — zero extra weight, restrained by design.
 */

export function CornerFlourish({
  className = '',
  flipX = false,
  flipY = false,
}: {
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      style={{
        transform: `${flipX ? 'scaleX(-1) ' : ''}${flipY ? 'scaleY(-1)' : ''}`,
      }}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M4 92 V22 Q4 4 22 4 H92" strokeLinecap="round" />
      <path d="M12 92 V28 Q12 12 28 12 H92" strokeLinecap="round" opacity="0.55" strokeWidth="1" />
      {/* scroll curl */}
      <path
        d="M14 30c6-10 16-13 24-9-7 1-11 4-13 9-1.6 4.4 1.2 8.4 5.4 8.2 3.4-.1 5.6-2.8 5-6-.5-2.6-3-4-5.4-3.4"
        strokeLinecap="round"
      />
      <path d="M30 14c10-6 13-16 9-24" strokeLinecap="round" opacity="0" />
      <circle cx="24" cy="24" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="38" cy="12" r="1.3" fill="currentColor" stroke="none" opacity="0.7" />
      <circle cx="12" cy="38" r="1.3" fill="currentColor" stroke="none" opacity="0.7" />
      <path d="M45 4c1.5 3 1.5 5 0 8M4 45c3 1.5 5 1.5 8 0" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** Four corners framing a panel — like the invitation's gold border. */
export function FrameCorners({ inset = 'inset-3' }: { inset?: string }) {
  const pos = `${inset} pointer-events-none absolute z-10 text-gold/80`;
  return (
    <>
      <CornerFlourish className={`${pos} left-0 top-0 h-16 w-16 sm:h-24 sm:w-24`} />
      <CornerFlourish flipX className={`${pos} right-0 top-0 h-16 w-16 sm:h-24 sm:w-24`} />
      <CornerFlourish flipY className={`${pos} bottom-0 left-0 h-16 w-16 sm:h-24 sm:w-24`} />
      <CornerFlourish flipX flipY className={`${pos} bottom-0 right-0 h-16 w-16 sm:h-24 sm:w-24`} />
    </>
  );
}

/** Symmetric scrollwork divider echoing the invitation's centre flourish. */
export function FlourishDivider({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 28"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    >
      <line x1="0" y1="14" x2="160" y2="14" opacity="0.55" />
      <line x1="260" y1="14" x2="420" y2="14" opacity="0.55" />
      <path d="M210 4c7 0 12 4.5 12 10s-5 10-12 10-12-4.5-12-10 5-10 12-10Z" />
      <path d="M186 10c-8-6-16-6-22-1 5 1 8 2 10 5-4-1-8 0-11 2 6 4 14 3 23-1" />
      <path d="M234 10c8-6 16-6 22-1-5 1-8 2-10 5 4-1 8 0 11 2-6 4-14 3-23-1" />
      <path d="M204 9c2-3 4-4 6-4s4 1 6 4c-2 1-4 1-6 0-2 1-4 1-6 0Z" fill="currentColor" stroke="none" opacity="0.85" />
      <circle cx="168" cy="14" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="252" cy="14" r="1.6" fill="currentColor" stroke="none" />
      <path d="M176 14h14M230 14h14" opacity="0.7" />
    </svg>
  );
}

/** Rotating circular badge — a signature studio flourish for the hero. */
export function RotatingBadge({
  text = "BEST DRESSED • PEOPLE'S CHOICE • LIVE VOTING • ",
  className = '',
  size = 190,
}: {
  text?: string;
  className?: string;
  size?: number;
}) {
  const id = 'ga-badge-circle';
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 200 200" className="animate-spin-slow h-full w-full">
        <defs>
          <path id={id} d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text className="fill-gold" style={{ fontSize: 16.5, letterSpacing: 3.5, fontWeight: 700, fontFamily: 'Sora, sans-serif' }}>
          <textPath href={`#${id}`}>{text}</textPath>
        </text>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-accent text-5xl italic text-goldlight">
        ✦
      </span>
      <span className="absolute inset-[22%] rounded-full border border-gold/35" />
    </div>
  );
}

/** Subtle damask-style texture derived from the invitation's lace motif. */
export function LacePattern({ className = '' }: { className?: string }) {
  return (
    <svg className={className} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="ga-lace" width="96" height="96" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="0.8">
            <path d="M48 8c8 10 8 22 0 32-8-10-8-22 0-32Z" />
            <path d="M48 88c-8-10-8-22 0-32 8 10 8 22 0 32Z" />
            <path d="M8 48c10-8 22-8 32 0-10 8-22 8-32 0Z" />
            <path d="M88 48c-10 8-22 8-32 0 10-8 22-8 32 0Z" />
            <circle cx="48" cy="48" r="5" />
            <path d="M20 20c4 4 9 5 14 3-2 5-6 8-11 9M76 20c-4 4-9 5-14 3 2 5 6 8 11 9M20 76c4-4 9-5 14-3-2-5-6-8-11-9M76 76c-4-4-9-5-14-3 2-5 6-8 11-9" opacity="0.7" />
            <circle cx="48" cy="48" r="1.4" fill="currentColor" stroke="none" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ga-lace)" />
    </svg>
  );
}
