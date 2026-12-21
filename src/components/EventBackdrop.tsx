import { useId, type CSSProperties } from 'react';

/**
 * Shared "Grand Affair" backdrop, modelled on the event moodboard:
 * a near-black green vignette, a tonal teal lace mandala medallion,
 * faint paisley sprigs at the edges, and gold filigree corner bands
 * sweeping in from the bottom corners. Used behind both the landing
 * hero and the footer so the two match exactly.
 */

function Mandala({ className = '' }: { className?: string }) {
  const r16 = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const r24 = Array.from({ length: 24 }, (_, i) => i * 15);
  const beads32 = Array.from({ length: 32 }, (_, i) => (i * 11.25 * Math.PI) / 180);
  const dots48 = Array.from({ length: 48 }, (_, i) => (i * 7.5 * Math.PI) / 180);
  const scallops = Array.from({ length: 24 }, (_, i) => (i * 15 * Math.PI) / 180);
  return (
    <svg viewBox="0 0 400 400" fill="none" aria-hidden="true" className={className}>
      {/* centre flower */}
      {r16.slice(0, 8).map((a) => (
        <path
          key={`c${a}`}
          d="M200 164 C210 180 210 192 200 200 C190 192 190 180 200 164 Z"
          stroke="#13705A"
          strokeWidth="1"
          opacity="0.8"
          transform={`rotate(${a * 2} 200 200)`}
        />
      ))}
      <circle cx="200" cy="200" r="44" stroke="#0F5C46" strokeWidth="1" opacity="0.7" />
      <circle cx="200" cy="200" r="52" stroke="#0F5C46" strokeWidth="0.8" strokeDasharray="2 5" opacity="0.7" />

      {/* tier 1 petals */}
      {r16.map((a) => (
        <path
          key={`t1${a}`}
          d="M200 96 C214 118 214 138 200 150 C186 138 186 118 200 96 Z"
          stroke="#10634A"
          strokeWidth="1"
          opacity="0.75"
          transform={`rotate(${a} 200 200)`}
        />
      ))}

      {/* bead ring */}
      {beads32.map((rad, i) => (
        <circle key={`b${i}`} cx={200 + 116 * Math.cos(rad)} cy={200 + 116 * Math.sin(rad)} r="1.9" fill="#146650" opacity="0.6" />
      ))}

      {/* scalloped lace ring */}
      <circle cx="200" cy="200" r="126" stroke="#0C4A38" strokeWidth="0.9" opacity="0.55" />
      {scallops.map((rad, i) => (
        <circle
          key={`s${i}`}
          cx={200 + 133 * Math.cos(rad)}
          cy={200 + 133 * Math.sin(rad)}
          r="7.5"
          stroke="#0E5842"
          strokeWidth="0.9"
          opacity="0.55"
        />
      ))}

      {/* tier 2 petals */}
      {r24.map((a) => (
        <path
          key={`t2${a}`}
          d="M200 42 C219 72 219 94 200 106 C181 94 181 72 200 42 Z"
          stroke="#0E5842"
          strokeWidth="1"
          opacity="0.6"
          transform={`rotate(${a + 7.5} 200 200)`}
        />
      ))}

      {/* outer dotted ring + tiny tips */}
      {dots48.map((rad, i) => (
        <circle key={`d${i}`} cx={200 + 170 * Math.cos(rad)} cy={200 + 170 * Math.sin(rad)} r="1.7" fill="#126450" opacity="0.6" />
      ))}
      {r24.map((a) => (
        <path
          key={`tip${a}`}
          d="M200 14 C206 28 206 39 200 46 C194 39 194 28 200 14 Z"
          stroke="#0C4A38"
          strokeWidth="0.9"
          opacity="0.55"
          transform={`rotate(${a} 200 200)`}
        />
      ))}
    </svg>
  );
}

function PaisleySprig({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M40 6 C40 6 66 28 66 46 C66 62 54 74 40 74 C26 74 15 63 15 50 C15 38 24 30 33 28 C29 34 30 41 36 43 C42 45 47 41 47 35 C47 29 42 26 38 27"
        stroke="#126450"
        strokeWidth="1.4"
        opacity="0.8"
      />
      <path
        d="M40 22 C40 22 54 35 54 46 C54 55 48 62 40 62 C32 62 26 56 26 49 C26 42 31 38 36 37"
        stroke="#126450"
        strokeWidth="1.1"
        opacity="0.7"
      />
      <circle cx="40" cy="50" r="2.4" fill="#146650" opacity="0.8" />
    </svg>
  );
}

function GoldCorner({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const grad = `url(#goldband-${gid})`;
  const knots = [58, 118, 238, 298, 368];
  const latticeDots = Array.from({ length: 17 }, (_, i) => 26 + i * 26);
  const motif = (x: number) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <rect x="-17" y="-17" width="34" height="34" transform="rotate(45)" stroke={grad} strokeWidth="1.3" fill="none" />
      <rect x="-10" y="-10" width="20" height="20" transform="rotate(45)" stroke={grad} strokeWidth="1" fill="none" />
      <path d="M0 -6 L6 0 L0 6 L-6 0 Z" stroke={grad} strokeWidth="1" fill="none" />
      <circle r="1.8" fill="#D8BE82" />
      <circle cx="-27" cy="0" r="1.8" fill="#C9A961" />
      <circle cx="27" cy="0" r="1.8" fill="#C9A961" />
      <circle cx="0" cy="-27" r="1.8" fill="#C9A961" />
      <circle cx="0" cy="27" r="1.8" fill="#C9A961" />
    </g>
  );
  return (
    <svg viewBox="0 0 480 320" fill="none" aria-hidden="true" className={className} style={style}>
      <defs>
        <linearGradient id={`goldband-${gid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C9A961" stopOpacity="0" />
          <stop offset="10%" stopColor="#D8BE82" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#B99A55" stopOpacity="0.95" />
          <stop offset="85%" stopColor="#A5853F" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#A5853F" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <g transform="translate(4 294) rotate(-24)">
        <line x1="0" y1="-7" x2="452" y2="-7" stroke={grad} strokeWidth="1.4" />
        <line x1="0" y1="7" x2="452" y2="7" stroke={grad} strokeWidth="1.4" />
        <line x1="0" y1="0" x2="452" y2="0" stroke={grad} strokeWidth="0.8" opacity="0.8" />
        {latticeDots.map((x) => (
          <circle key={x} cx={x} cy="0" r="1.3" fill="#C9A961" opacity="0.8" />
        ))}
        {knots.map((x) => (
          <rect
            key={x}
            x={x - 6}
            y="-6"
            width="12"
            height="12"
            transform={`rotate(45 ${x} 0)`}
            stroke={grad}
            strokeWidth="1.2"
            fill="none"
          />
        ))}
        {motif(178)}
        {motif(328)}
        <path d="M452 0 C464 -8 472 2 466 10 C461 16 454 12 456 6" stroke={grad} strokeWidth="1.3" fill="none" />
        <circle cx="436" cy="0" r="2.2" fill="#D8BE82" />
      </g>
    </svg>
  );
}

const GOLD_MOTES = Array.from({ length: 14 }, (_, i) => ({
  left: `${4 + ((i * 37) % 90)}%`,
  bottom: `${2 + ((i * 11) % 34)}%`,
  size: 2 + (i % 3),
  duration: 11 + (i % 5) * 2.4,
  delay: -((i * 2.9) % 16),
  drift: ((i * 7) % 9) - 4,
}));

export function EventBackdrop({ variant = 'footer' }: { variant?: 'footer' | 'hero' }) {
  const hero = variant === 'hero';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* deep green vignette */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: '#010806',
          backgroundImage: hero
            ? 'radial-gradient(ellipse 78% 58% at 50% 34%, #083A2B 0%, #04231A 42%, #02120D 72%, #010806 100%), linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 66%, rgba(0,0,0,0.42) 100%)'
            : 'radial-gradient(ellipse 72% 66% at 50% 40%, #07382A 0%, #04231A 44%, #02120D 74%, #010806 100%), linear-gradient(180deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 68%, rgba(0,0,0,0.38) 100%)',
        }}
      />

      {/* breathing centre glow */}
      <div
        aria-hidden="true"
        className="animate-glow-breathe absolute inset-0"
        style={{
          backgroundImage: hero
            ? 'radial-gradient(ellipse 62% 48% at 50% 34%, rgba(23, 117, 90, 0.20) 0%, rgba(23, 117, 90, 0) 70%)'
            : 'radial-gradient(ellipse 58% 52% at 50% 40%, rgba(23, 117, 90, 0.18) 0%, rgba(23, 117, 90, 0) 70%)',
        }}
      />

      {/* lace mandala medallion */}
      <div
        className={`animate-mandala-breathe pointer-events-none absolute left-1/2 max-w-none opacity-[0.7] ${
          hero ? 'top-[34%] h-[740px] w-[740px]' : 'top-1/2 h-[560px] w-[560px]'
        }`}
      >
        <Mandala className="animate-mandala-spin h-full w-full" />
      </div>

      {/* paisley sprigs */}
      <PaisleySprig
        className="animate-paisley-float absolute left-[5%] top-[13%] h-20 w-20 -rotate-12 opacity-40"
        style={{ animationDuration: '10s', animationDelay: '-1s' }}
      />
      <PaisleySprig
        className="animate-paisley-float absolute right-[6%] top-[8%] h-24 w-24 rotate-[118deg] opacity-35"
        style={{ animationDuration: '12.5s', animationDelay: '-4s' }}
      />
      <PaisleySprig
        className="animate-paisley-float absolute bottom-[5%] left-[13%] h-16 w-16 rotate-[38deg] opacity-30"
        style={{ animationDuration: '9s', animationDelay: '-3s' }}
      />
      {hero && (
        <>
          <PaisleySprig
            className="animate-paisley-float absolute left-[3%] top-[46%] h-28 w-28 rotate-[64deg] opacity-30"
            style={{ animationDuration: '13s', animationDelay: '-5s' }}
          />
          <PaisleySprig
            className="animate-paisley-float absolute right-[3%] top-[52%] h-28 w-28 -rotate-[52deg] opacity-30"
            style={{ animationDuration: '11s', animationDelay: '-2.5s' }}
          />
          <PaisleySprig
            className="animate-paisley-float absolute right-[14%] top-[17%] h-16 w-16 rotate-[140deg] opacity-35"
            style={{ animationDuration: '10s', animationDelay: '-6s' }}
          />
        </>
      )}

      {/* rising gold motes */}
      {(hero ? GOLD_MOTES : GOLD_MOTES.slice(0, 8)).map((m, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="animate-mote-rise absolute rounded-full bg-[#D8BE82] opacity-0"
          style={
            {
              left: m.left,
              bottom: m.bottom,
              width: m.size,
              height: m.size,
              animationDuration: `${m.duration}s`,
              animationDelay: `${m.delay}s`,
              '--mote-drift': `${m.drift * 6}px`,
              boxShadow: '0 0 6px rgba(216, 190, 130, 0.55)',
            } as CSSProperties
          }
        />
      ))}

      {/* gold filigree corner bands */}
      <GoldCorner
        className={`animate-corner-drift absolute -bottom-3 max-w-none opacity-90 ${
          hero ? '-right-10 h-[330px] w-[520px]' : '-right-6 h-[300px] w-[480px]'
        }`}
        style={{ animationDuration: '12s' }}
      />
      <GoldCorner
        className={`animate-corner-drift absolute -bottom-3 max-w-none -scale-x-100 opacity-90 ${
          hero ? '-left-10 h-[330px] w-[520px]' : '-left-6 h-[300px] w-[480px]'
        }`}
        style={{ animationDuration: '14s', animationDelay: '-5s' }}
      />
    </div>
  );
}
