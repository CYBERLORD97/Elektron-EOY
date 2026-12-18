import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/**
 * Lens Bloom atmosphere — soft photographic light borrowed from the
 * motionin.design "Lens Bloom" reference: breathing bloom orbs,
 * drifting bokeh dust, film grain, and a gentle bloom of light that
 * follows the pointer (and wanders softly on touch), all kept restrained
 * so the invitation's formal character stays intact.
 */

/** Scroll-triggered gentle reveal (opacity + rise), once per element. */
export function Reveal({
  children,
  delay = 0,
  y = 26,
  className = '',
  as = 'div',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: 'div' | 'li' | 'span';
}) {
  const ref = useRef<any>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Tag = as as 'div';
  return (
    <Tag
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: `translateY(${inView ? 0 : y}px)`,
        transition: `opacity 0.9s cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 0.9s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
        willChange: 'opacity, transform',
      }}
    >
      {children}
    </Tag>
  );
}

interface BokehDot {
  left: string;
  top: string;
  size: number;
  dur: string;
  delay: string;
  opacity: number;
  gold: boolean;
}

/** Breathing bloom orbs + drifting bokeh dust. Parent must be relative. */
export function BloomField({
  soft = false,
  anchorTop = false,
}: {
  soft?: boolean;
  anchorTop?: boolean;
}) {
  const dots = useMemo<BokehDot[]>(() => {
    // Deterministic pseudo-random so the field is stable across renders.
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    return Array.from({ length: soft ? 8 : 16 }, () => ({
      left: `${(rand() * 96).toFixed(1)}%`,
      top: `${(rand() * 88).toFixed(1)}%`,
      size: 3 + Math.round(rand() * 20),
      dur: `${16 + rand() * 18}s`,
      delay: `${(-rand() * 20).toFixed(1)}s`,
      opacity: 0.1 + rand() * 0.22,
      gold: rand() > 0.45,
    }));
  }, [soft]);

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 overflow-hidden ${
        anchorTop ? 'top-0 h-[30rem]' : 'inset-y-0'
      }`}
      aria-hidden="true"
    >
      {/* breathing bloom orbs */}
      <div
        className="animate-bloom absolute top-[16%] h-[34rem] w-[54rem] max-w-none rounded-full blur-3xl"
        style={{
          left: 'calc(50% - 27rem)',
          background:
            'radial-gradient(ellipse at center, rgba(238,217,164,0.20) 0%, rgba(185,154,85,0.09) 45%, transparent 70%)',
          animationDuration: '9s',
        }}
      />
      <div
        className="animate-bloom absolute -right-32 top-[6%] h-[26rem] w-[26rem] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(22,143,130,0.30) 0%, transparent 68%)',
          animationDuration: '12s',
          animationDelay: '-4s',
        }}
      />
      <div
        className="animate-bloom absolute -left-40 bottom-[2%] h-[24rem] w-[24rem] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(185,154,85,0.16) 0%, transparent 68%)',
          animationDuration: '14s',
          animationDelay: '-7s',
          opacity: soft ? 0.6 : 1,
        }}
      />
      {/* bokeh dust */}
      {dots.map((d, i) => (
        <span
          key={i}
          className="animate-float-up absolute rounded-full"
          style={
            {
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              animationDuration: d.dur,
              animationDelay: d.delay,
              '--o': d.opacity,
              background: d.gold
                ? 'radial-gradient(circle, rgba(238,217,164,0.9) 0%, rgba(185,154,85,0.25) 55%, transparent 72%)'
                : 'radial-gradient(circle, rgba(190,240,230,0.85) 0%, rgba(22,143,130,0.22) 55%, transparent 72%)',
              filter: 'blur(1px)',
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * A soft bloom of light that follows the pointer within its parent
 * section, easing behind the cursor; on touch devices (or when idle)
 * it wanders slowly on its own, like light drifting across a lens.
 */
export function PointerBloom() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let tx = 0;
    let ty = 0;
    let x = -999;
    let y = -999;
    let raf = 0;
    let lastMove = -10000;
    let shown = false;

    const show = () => {
      if (!shown) {
        shown = true;
        el.style.opacity = '1';
      }
    };

    const onMove = (e: MouseEvent) => {
      const r = parent.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      lastMove = performance.now();
      if (x < -100) {
        x = tx;
        y = ty;
      }
      show();
    };

    const loop = (t: number) => {
      // Idle / touch: wander in a slow figure across the hero.
      if (performance.now() - lastMove > 3200) {
        const r = parent.getBoundingClientRect();
        tx = r.width / 2 + Math.sin(t / 5200) * r.width * 0.3;
        ty = r.height * 0.36 + Math.cos(t / 6800) * r.height * 0.18;
        if (x < -100) {
          x = tx;
          y = ty;
        }
        show();
      }
      x += (tx - x) * 0.055;
      y += (ty - y) * 0.055;
      el.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      raf = requestAnimationFrame(loop);
    };

    parent.addEventListener('mousemove', onMove);
    raf = requestAnimationFrame(loop);
    return () => {
      parent.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 h-[520px] w-[520px] rounded-full opacity-0 transition-opacity duration-[1200ms]"
      style={{
        background:
          'radial-gradient(circle, rgba(240,222,168,0.20) 0%, rgba(185,154,85,0.10) 38%, rgba(22,143,130,0.06) 62%, transparent 72%)',
        filter: 'blur(4px)',
        willChange: 'transform',
      }}
    />
  );
}
