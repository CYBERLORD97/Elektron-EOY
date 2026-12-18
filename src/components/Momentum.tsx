import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { castVote, getActiveNominees, getResults, getSettings, subscribeLive } from '../lib/api';
import { isValidFullName, normalizeName } from '../lib/names';
import type { EventSettings, Nominee } from '../lib/types';
import { NomineePhoto } from './NomineePhoto';
import { LacePattern } from './Ornaments';
import { BloomField } from './motion';

/**
 * Momentum Slider — adapted from the motionin.design "Momentum Slider"
 * editorial pattern for The Grand Affair:
 * full-viewport hero (marker / title / subtitle / frosted name pill)
 * over an infinite 3D perspective carousel of nominee cards with
 * spring momentum physics. Clicking a card FLIP-morphs it into a
 * detail modal where guests vote with their full name; prev/next
 * crossfade while the carousel scrolls in sync behind.
 */

const GAP = 22;
const FRICTION = 0.935;
const SNAP_STRENGTH = 0.035;
const AUTO_SPEED = 0.45;
const AUTO_DELAY = 3200;
const EVENT_INSTANT = new Date('2026-12-21T18:00:00+01:00').getTime();

interface Dims {
  cardW: number;
  cardH: number;
  stride: number;
  perspective: number;
  maxRot: number;
  maxZ: number;
  maxScale: number;
}

function dimsForWidth(w: number): Dims {
  if (w < 640) return { cardW: 250, cardH: 350, stride: 250 + GAP, perspective: 800, maxRot: 8, maxZ: -60, maxScale: 0.25 };
  if (w < 1024) return { cardW: 290, cardH: 400, stride: 290 + GAP, perspective: 800, maxRot: 8, maxZ: -60, maxScale: 0.25 };
  return { cardW: 340, cardH: 460, stride: 340 + GAP, perspective: 1200, maxRot: 14, maxZ: -120, maxScale: 0.35 };
}

interface Slide {
  id: number;
  nominee: Nominee;
}

const BLUR_LAYERS = [
  { blur: 6, scale: 1.05, top: 20 },
  { blur: 14, scale: 1.08, top: 16 },
  { blur: 28, scale: 1.12, top: 12 },
  { blur: 50, scale: 1.16, top: 8 },
];

function useCountdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const diff = Math.max(0, EVENT_INSTANT - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor(diff / 3600000) % 24,
    mins: Math.floor(diff / 60000) % 60,
    secs: Math.floor(diff / 1000) % 60,
    passed: diff === 0,
  };
}

const fadeUpInit = { opacity: 0, transform: 'translateY(16px)' } as React.CSSProperties;

export function MomentumSlider({ showHero = true }: { showHero?: boolean }) {
  const [nominees, setNominees] = useState<Nominee[]>([]);
  const [votesMap, setVotesMap] = useState<Map<string, number>>(new Map());
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1200));
  const [savedName, setSavedName] = useState<string | null>(null);
  const [pillName, setPillName] = useState('');
  const [pillError, setPillError] = useState<string | null>(null);
  const cd = useCountdown();

  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shineRefs = useRef<(HTMLDivElement | null)[]>([]);

  // physics state (refs — mutated at 60fps without re-rendering)
  const scrollX = useRef(0);
  const velocity = useRef(0);
  const scrollTarget = useRef<number | null>(null);
  const dragging = useRef(false);
  const lastInteract = useRef(0);
  const suppressClick = useRef(false);
  const slidesRef = useRef<Slide[]>([]);
  const modalOpenRef = useRef(false);
  const entranceStart = useRef<number | null>(null);

  // modal state
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const [modalRect, setModalRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [modalBox, setModalBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [isMobileModal, setIsMobileModal] = useState(false);
  const firstOpenRef = useRef(true);
  const animatingRef = useRef(false);
  const backdropRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const imgWrapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const navRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // vote state (modal)
  const [voterName, setVoterName] = useState('');
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [voted, setVoted] = useState(false);

  const dims = dimsForWidth(vw);
  const isMobile = vw < 768;

  const slides = useMemo<Slide[]>(() => {
    const base = nominees.map((n, i) => ({ id: i, nominee: n }));
    const dup = base.map((b, i) => ({ id: i + base.length, nominee: b.nominee }));
    return [...base, ...dup];
  }, [nominees]);

  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);

  /* ── data ── */
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [ns, rs, s] = await Promise.all([getActiveNominees(), getResults(), getSettings()]);
        if (!alive) return;
        setNominees(ns);
        setVotesMap(new Map(rs.map((r) => [r.nominee_id, r.votes])));
        setSettings(s);
      } catch {
        /* keep last known data */
      }
    };
    load();
    const unsub = subscribeLive(load);
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  /* ── hero entrance (GSAP, spec: blur/y/scale stagger) ── */
  useEffect(() => {
    if (!showHero || !sectionRef.current) return;
    const els = sectionRef.current.querySelectorAll('[data-reveal]');
    if (!els.length) return;
    const tween = gsap.fromTo(
      els,
      { opacity: 0, y: 30, scale: 0.94, filter: 'blur(6px)' },
      { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1, ease: 'power4.out', stagger: 0.12, delay: 0.4 },
    );
    return () => {
      tween.kill();
    };
  }, [showHero]);

  /* ── carousel physics loop ── */
  useEffect(() => {
    let raf = 0;
    const tick = (nowMs: number) => {
      const container = containerRef.current;
      const count = slidesRef.current.length;
      if (container && count > 0) {
        if (entranceStart.current === null) entranceStart.current = nowMs;
        const w = window.innerWidth;
        const d = dimsForWidth(w);
        const containerW = container.clientWidth || w;
        const TOTAL = count * d.stride;

        // smooth scroll-to (modal prev/next sync) — runs even when modal open
        if (scrollTarget.current !== null) {
          const diff = scrollTarget.current - scrollX.current;
          if (Math.abs(diff) < 0.5) {
            scrollX.current = scrollTarget.current;
            scrollTarget.current = null;
          } else {
            scrollX.current += diff * 0.1;
          }
        } else if (!dragging.current && !modalOpenRef.current) {
          scrollX.current += velocity.current;
          velocity.current *= FRICTION;
          const idle = nowMs - lastInteract.current;
          if (Math.abs(velocity.current) < 0.8 && idle < AUTO_DELAY) {
            const nearest = Math.round(scrollX.current / d.stride) * d.stride;
            velocity.current += (nearest - scrollX.current) * SNAP_STRENGTH;
          }
          if (idle > AUTO_DELAY && Math.abs(velocity.current) < 0.3) {
            scrollX.current += AUTO_SPEED;
          }
        }

        const elapsed = (nowMs - entranceStart.current) / 1000;
        for (let i = 0; i < count; i++) {
          const el = cardRefs.current[i];
          if (!el) continue;
          let visualPos = i * d.stride - scrollX.current;
          visualPos = (((visualPos % TOTAL) + TOTAL * 1.5) % TOTAL) - TOTAL / 2;
          const distNorm = visualPos / (containerW * 0.55);
          const absDist = Math.min(Math.abs(distNorm), 1.5);
          const rotateY = -distNorm * d.maxRot;
          const translateZ = absDist * d.maxZ;
          let scale = 1 - absDist * d.maxScale;

          const centerDist = Math.abs(i - (count - 1) / 2);
          const cardStart = 0.8 + centerDist * 0.07;
          const progress = Math.min(1, Math.max(0, (elapsed - cardStart) / 0.9));
          const ease = 1 - Math.pow(1 - progress, 4);
          const yOff = (1 - ease) * 60;
          scale *= 0.94 + ease * 0.06;

          el.style.transform = `translate3d(${visualPos}px, ${yOff}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;
          el.style.opacity = String(ease);
          el.style.zIndex = String(Math.round((1 - absDist) * 100));

          const shine = shineRefs.current[i];
          if (shine) {
            const off = (visualPos / containerW) * 200;
            const alpha = Math.max(0, 0.05 - absDist * 0.035);
            shine.style.background = `linear-gradient(115deg, transparent 30%, rgba(255,255,255,${alpha.toFixed(3)}) 50%, transparent 70%)`;
            shine.style.transform = `translateX(${off}px)`;
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ── pointer / wheel interaction ── */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let startX = 0;
    let lastX = 0;
    let lastT = 0;
    let axis: 'h' | 'v' | null = null;
    let dragDist = 0;
    let touchStartY = 0;

    const startDrag = (clientX: number, t: number) => {
      dragging.current = true;
      modalOpenRef.current === false && (scrollTarget.current = null);
      velocity.current = 0;
      startX = clientX;
      lastX = clientX;
      lastT = t;
      dragDist = 0;
      axis = null;
      lastInteract.current = performance.now();
      container.style.cursor = 'grabbing';
    };

    const moveDrag = (clientX: number, clientY: number, t: number) => {
      if (!dragging.current) return false;
      if (axis === null) {
        const dxTot = Math.abs(clientX - startX);
        const dyTot = Math.abs(clientY - touchStartY);
        if (dxTot > 8 || dyTot > 8) {
          axis = dxTot > dyTot * 1.2 ? 'h' : 'v';
          if (axis === 'v') dragging.current = false;
        } else {
          return true; // undecided — consume quietly
        }
      }
      if (axis !== 'h') return false;
      const dx = clientX - lastX;
      const dt = Math.max(1, t - lastT);
      scrollX.current -= dx;
      velocity.current = (-dx / dt) * 16;
      dragDist += Math.abs(dx);
      lastX = clientX;
      lastT = t;
      lastInteract.current = performance.now();
      return true;
    };

    const endDrag = () => {
      if (!dragging.current && axis !== 'h') return;
      dragging.current = false;
      container.style.cursor = 'grab';
      lastInteract.current = performance.now();
      if (dragDist > 5) {
        suppressClick.current = true;
        window.setTimeout(() => (suppressClick.current = false), 120);
      }
      axis = null;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (modalOpenRef.current) return;
      startDrag(e.clientX, performance.now());
    };
    const onMouseMove = (e: MouseEvent) => {
      moveDrag(e.clientX, e.clientY, performance.now());
    };
    const onMouseUp = () => endDrag();

    const onTouchStart = (e: TouchEvent) => {
      if (modalOpenRef.current) return;
      touchStartY = e.touches[0].clientY;
      startDrag(e.touches[0].clientX, performance.now());
    };
    const onTouchMove = (e: TouchEvent) => {
      if (modalOpenRef.current) return;
      const t = e.touches[0];
      if (moveDrag(t.clientX, t.clientY, performance.now()) && axis === 'h') {
        e.preventDefault();
      }
    };
    const onTouchEnd = () => endDrag();

    const onWheel = (e: WheelEvent) => {
      if (modalOpenRef.current) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 0.5) {
        e.preventDefault();
        scrollX.current += e.deltaX;
        velocity.current = e.deltaX;
        lastInteract.current = performance.now();
      }
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd);
    container.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('wheel', onWheel);
    };
  }, []);

  /* ─────────────── modal FLIP ─────────────── */
  const modalDims = useCallback(() => {
    const vwNow = window.innerWidth;
    const vhNow = window.innerHeight;
    const mobile = vwNow < 768;
    const width = Math.min(vwNow - 48, 896);
    const height = mobile ? Math.min(vhNow - 32, vhNow * 0.88) : Math.min(vhNow - 64, 560);
    return { mobile, width, height, left: (vwNow - width) / 2, top: (vhNow - height) / 2 };
  }, []);

  const openModal = (index: number, cardEl: HTMLElement | null) => {
    if (suppressClick.current || animatingRef.current) return;
    const rect = cardEl?.getBoundingClientRect();
    if (!rect) return;
    const d = modalDims();
    setIsMobileModal(d.mobile);
    setModalBox({ left: d.left, top: d.top, width: d.width, height: d.height });
    setModalRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    setModalIndex(index);
    setVoteError(null);
    setVoted(false);
    firstOpenRef.current = true;
    modalOpenRef.current = true;
  };

  const closeModal = useCallback(() => {
    if (animatingRef.current || !boxRef.current || !backdropRef.current) return;
    animatingRef.current = true;
    gsap.set(navRefs.current.filter(Boolean), { opacity: 0 });
    const tl = gsap.timeline({
      onComplete: () => {
        setModalIndex(null);
        setModalRect(null);
        modalOpenRef.current = false;
        animatingRef.current = false;
        lastInteract.current = performance.now();
      },
    });
    tl.to(boxRef.current, { opacity: 0, scale: 0.95, duration: 0.3, ease: 'power2.in' }, 0);
    tl.to(backdropRef.current, { opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.05);
  }, []);

  // opening FLIP timeline (first open) / slide-in crossfade (prev-next)
  useEffect(() => {
    if (modalIndex === null || !boxRef.current) return;
    const box = boxRef.current;
    const backdrop = backdropRef.current;
    const imgWrap = imgWrapRef.current;
    const content = contentRef.current;
    if (!backdrop || !imgWrap || !content) return;

    if (firstOpenRef.current) {
      firstOpenRef.current = false;
      const d = modalBox ?? modalDims();
      const mobile = d.width < 768 || window.innerWidth < 768;
      const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
      tl.to(backdrop, { opacity: 1, duration: 0.45, ease: 'power2.out' }, 0);
      tl.to(box, { left: d.left, top: d.top, width: d.width, height: d.height, duration: 0.55 }, 0);
      tl.to(
        imgWrap,
        { width: mobile ? '100%' : '48%', height: mobile ? '45%' : '100%', duration: 0.55 },
        0,
      );
      tl.to(content, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.35);
      tl.to(
        box.querySelectorAll('[data-modal-reveal]'),
        { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', stagger: 0.05 },
        0.45,
      );
      tl.fromTo(
        navRefs.current[0],
        { opacity: 0, x: 20 },
        { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out' },
        0.6,
      );
      tl.fromTo(
        navRefs.current[1],
        { opacity: 0, x: -20 },
        { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out' },
        0.6,
      );
      return () => {
        tl.kill();
      };
    }

    // subsequent slide: crossfade in
    const img = imgRef.current;
    const tl = gsap.timeline();
    if (img) {
      tl.fromTo(img, { opacity: 0, scale: 1.03 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' }, 0);
    }
    tl.fromTo(content, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0.08);
    tl.fromTo(
      box.querySelectorAll('[data-modal-reveal]'),
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', stagger: 0.03 },
      0.1,
    );
    return () => {
      tl.kill();
    };
  }, [modalIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = useCallback(
    (dir: 1 | -1) => {
      if (modalIndex === null || animatingRef.current) return;
      const count = slidesRef.current.length;
      if (!count) return;
      animatingRef.current = true;
      const next = (modalIndex + dir + count) % count;
      const content = contentRef.current;
      const img = imgRef.current;
      const finish = () => {
        setModalIndex(next);
        setVoteError(null);
        setVoted(false);
        const d = dimsForWidth(window.innerWidth);
        scrollTarget.current = scrollX.current + dir * d.stride;
        window.setTimeout(() => (animatingRef.current = false), 350);
      };
      const tl = gsap.timeline({ onComplete: finish });
      if (content) tl.to(content, { opacity: 0, duration: 0.2, ease: 'power2.out' }, 0);
      if (img) tl.to(img, { opacity: 0, scale: 1.03, duration: 0.2, ease: 'power2.out' }, 0);
      else finish();
    },
    [modalIndex],
  );

  // keyboard + resize while modal open
  useEffect(() => {
    if (modalIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowRight') goTo(1);
      if (e.key === 'ArrowLeft') goTo(-1);
    };
    const onResize = () => {
      const d = modalDims();
      setIsMobileModal(d.mobile);
      setModalBox({ left: d.left, top: d.top, width: d.width, height: d.height });
      if (boxRef.current) {
        gsap.set(boxRef.current, { left: d.left, top: d.top, width: d.width, height: d.height });
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [modalIndex, closeModal, goTo, modalDims]);

  /* ─────────────── voting ─────────────── */
  const activeSlide = modalIndex !== null ? slides[modalIndex] : undefined;
  const activeNominee = activeSlide?.nominee;
  const effectiveName = savedName ?? normalizeName(voterName);
  const totalVotes = useMemo(() => [...votesMap.values()].reduce((a, b) => a + b, 0), [votesMap]);

  async function handleVote() {
    if (!activeNominee || voting) return;
    const name = effectiveName;
    if (!isValidFullName(name)) {
      setVoteError('Please enter your full name — first name and surname.');
      return;
    }
    setVoting(true);
    setVoteError(null);
    const res = await castVote(name, activeNominee.id);
    setVoting(false);
    if (res.ok) {
      setSavedName(name);
      setPillName(name);
      setVoted(true);
      const rs = await getResults().catch(() => []);
      setVotesMap(new Map(rs.map((r) => [r.nominee_id, r.votes])));
    } else if (res.error === 'NAME_ALREADY_USED') {
      setVoteError('This name has already voted. One name, one vote — try a different spelling or ask an organiser.');
    } else if (res.error === 'INVALID_NAME') {
      setVoteError('Please enter your full name — first name and surname.');
    } else if (res.error === 'VOTING_CLOSED') {
      setVoteError('Voting has now closed. Thank you for being part of The Grand Affair.');
    } else if (res.error === 'NOMINEE_UNAVAILABLE') {
      setVoteError('This nominee is no longer available for voting.');
    } else {
      setVoteError('We couldn’t reach the voting service. Please try again — your vote was not recorded.');
    }
  }

  function savePillName() {
    const name = normalizeName(pillName);
    if (!isValidFullName(name)) {
      setPillError('Please enter your full name to continue.');
      return;
    }
    setPillError(null);
    setSavedName(name);
    setVoterName(name);
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const open = settings?.voting_status === 'open';

  const chevron = (dir: 'left' | 'right') => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === 'left' ? <polyline points="15 5 8 12 15 19" /> : <polyline points="9 5 16 12 9 19" />}
    </svg>
  );

  return (
    <section
      ref={sectionRef}
      className="film-grain relative flex min-h-screen flex-col overflow-hidden"
      style={{ overflowX: 'clip' }}
      aria-label="Best Dressed nominees carousel"
    >
      {/* backdrop: deep emerald, raw and full-bleed */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 50% 0%, rgba(22,143,130,0.20), transparent 60%), radial-gradient(ellipse 65% 45% at 50% 34%, rgba(185,154,85,0.12), transparent 65%), linear-gradient(180deg,#00271E 0%,#001B16 45%,#00150F 100%)',
        }}
        aria-hidden="true"
      />
      <BloomField soft />
      <LacePattern className="pointer-events-none absolute inset-x-0 top-0 h-64 w-full text-gold/[0.04]" aria-hidden="true" />

      {/* ── Hero ── */}
      {showHero && (
        <div className="pointer-events-none relative z-[2] flex-shrink-0 px-4 pb-6 pt-24 text-center sm:px-6 md:pb-10 md:pt-32">
          <div data-reveal className="flex items-center justify-center gap-3" style={{ opacity: 0 }}>
            <span className="block h-px w-6" style={{ background: 'rgba(185,154,85,0.55)' }} />
            <span className="font-display text-[12px] font-medium italic leading-none text-ivory">nº 01</span>
            <span className="block h-1 w-1 rounded-full" style={{ background: 'rgba(185,154,85,0.5)' }} />
            <span className="text-[10px] font-medium uppercase tracking-[0.28em]" style={{ color: 'rgba(241,232,216,0.55)' }}>
              21 · 12 · 2026 · The Grand Affair
            </span>
            <span className="block h-px w-6" style={{ background: 'rgba(185,154,85,0.55)' }} />
          </div>

          <h1
            data-reveal
            className="mx-auto mt-6 max-w-4xl font-display font-medium leading-[1.02] tracking-[-0.025em] text-ivory"
            style={{ fontSize: 'clamp(2.6rem, 7vw, 5.5rem)', opacity: 0 }}
          >
            An evening of{' '}
            <em
              className="italic transition-colors duration-500 hover:!text-ivory"
              style={{ color: 'rgba(241,232,216,0.42)' }}
            >
              excellence
            </em>
          </h1>

          <p
            data-reveal
            className="mx-auto mt-5 max-w-lg text-sm leading-relaxed"
            style={{ color: 'rgba(241,232,216,0.65)', opacity: 0 }}
          >
            Meet the Best Dressed nominees of The Grand Affair. Add your full name and you unlock the
            People\u2019s Choice — <span className="font-semibold text-ivory">one name, one vote</span>.
            Drag the portraits, tap one, and make it count.
          </p>

          {/* frosted name pill */}
          <div data-reveal className="pointer-events-auto mt-8 flex justify-center" style={{ opacity: 0 }}>
            <form
              className="flex h-[52px] items-center gap-2 rounded-full py-0 pl-5 pr-1.5"
              style={{
                background: 'rgba(255,255,255,0.10)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.16)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.25), inset 0 0 0 1px rgba(255,255,255,0.08)',
              }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!savedName) savePillName();
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(241,232,216,0.45)" strokeWidth="1.5" className="shrink-0" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6" />
              </svg>
              <label htmlFor="hero-voter-name" className="sr-only">Your full name</label>
              <input
                id="hero-voter-name"
                value={pillName}
                onChange={(e) => {
                  setPillName(e.target.value);
                  setPillError(null);
                  if (savedName) setSavedName(null);
                }}
                placeholder="Enter your full name to vote"
                autoComplete="name"
                className="w-52 flex-1 bg-transparent text-[13px] text-ivory outline-none placeholder:text-ivory/40 md:w-64"
              />
              <button
                type="submit"
                className="group flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-[12px] font-semibold tracking-wide text-midnight transition-colors"
                style={{ background: savedName ? '#168F82' : '#B99A55', color: savedName ? '#F1E8D8' : '#001B16' }}
                aria-label={savedName ? 'Name saved — choose a nominee below' : 'Save my name and choose a nominee'}
              >
                {savedName ? 'Saved ✓' : 'Continue'}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </form>
          </div>

          <p data-reveal className="mt-3 text-center text-[10px] uppercase tracking-[0.24em]" style={{ color: 'rgba(241,232,216,0.45)', opacity: 0 }}>
            {pillError ? (
              <span role="alert" className="font-semibold text-red-200 normal-case tracking-normal">{pillError}</span>
            ) : open ? (
              <><span className="font-semibold text-ivory">One name · One vote</span> · People\u2019s Choice · Live</>
            ) : (
              <>Voting opens at the celebration · 21 · 12 · 2026</>
            )}
          </p>

          {!cd.passed && (
            <p data-reveal className="mt-4 text-[10px] uppercase tracking-[0.3em]" style={{ color: 'rgba(185,154,85,0.75)', opacity: 0 }} role="timer" aria-label="Countdown to the event">
              Doors open in{' '}
              <span className="font-display text-sm normal-case tracking-normal text-ivory">
                {cd.days}d : {String(cd.hours).padStart(2, '0')}h : {String(cd.mins).padStart(2, '0')}m : {String(cd.secs).padStart(2, '0')}s
              </span>
            </p>
          )}
        </div>
      )}

      {/* ── Gallery-mode compact pill (Vote page) ── */}
      {!showHero && (
        <div className="relative z-[2] flex flex-col items-center px-4 pb-2 pt-8">
          <form
            className="flex h-[52px] items-center gap-2 rounded-full pl-5 pr-1.5"
            style={{
              background: 'rgba(255,255,255,0.10)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(255,255,255,0.16)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.25), inset 0 0 0 1px rgba(255,255,255,0.08)',
            }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!savedName) savePillName();
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(241,232,216,0.45)" strokeWidth="1.5" className="shrink-0" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6" />
            </svg>
            <label htmlFor="gallery-voter-name" className="sr-only">Your full name</label>
            <input
              id="gallery-voter-name"
              value={pillName}
              onChange={(e) => {
                setPillName(e.target.value);
                setPillError(null);
                if (savedName) setSavedName(null);
              }}
              placeholder="Enter your full name to vote"
              autoComplete="name"
              className="w-52 flex-1 bg-transparent text-[13px] text-ivory outline-none placeholder:text-ivory/40 md:w-64"
            />
            <button
              type="submit"
              className="group flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-[12px] font-semibold tracking-wide transition-colors"
              style={{ background: savedName ? '#168F82' : '#B99A55', color: savedName ? '#F1E8D8' : '#001B16' }}
            >
              {savedName ? 'Saved ✓' : 'Continue'}
            </button>
          </form>
          {pillError && (
            <p role="alert" className="mt-2 text-[12px] font-semibold text-red-200">{pillError}</p>
          )}
          <p className="mt-3 text-[10px] uppercase tracking-[0.28em] text-ivory/45">
            Drag the portraits · Tap one to view &amp; vote
          </p>
        </div>
      )}

      {/* ── 3D Carousel ── */}
      <div
        ref={containerRef}
        className="relative z-[2] w-full flex-1 select-none"
        style={{
          perspective: `${dims.perspective}px`,
          perspectiveOrigin: '50% 45%',
          minHeight: dims.cardH + 60,
          cursor: 'grab',
          touchAction: 'pan-y',
          WebkitUserSelect: 'none',
        }}
        role="region"
        aria-label="Nominee portraits — drag to browse, tap a portrait to view and vote"
      >
        {slides.length === 0 && (
          <div className="flex h-full min-h-[300px] items-center justify-center px-6 text-center">
            <div>
              <p className="font-display text-4xl italic text-goldlight">coming soon…</p>
              <p className="mx-auto mt-3 max-w-sm text-sm text-ivory/60">
                Nominee photographs will appear here as soon as they\u2019re published.
              </p>
            </div>
          </div>
        )}
        {slides.map((slide, i) => {
          const n = slide.nominee;
          const votes = votesMap.get(n.id) ?? 0;
          return (
            <div
              key={slide.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="group absolute cursor-pointer"
              style={{
                left: '50%',
                top: '50%',
                width: dims.cardW,
                height: dims.cardH,
                marginLeft: -dims.cardW / 2,
                marginTop: -dims.cardH / 2,
                clipPath: 'inset(0 round 16px)',
                willChange: 'transform, opacity',
                opacity: 0,
              }}
              onClick={(e) => openModal(i, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openModal(i, e.currentTarget);
                }
              }}
              role="button"
              tabIndex={slide.id < nominees.length ? 0 : -1}
              aria-label={`View ${n.full_name} and vote`}
            >
              {/* photo */}
              <div className="absolute inset-0 overflow-hidden">
                <NomineePhoto
                  nominee={n}
                  imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                />
                {/* progressive bottom blur layers */}
                {n.photograph_url &&
                  BLUR_LAYERS.map((l) => (
                    <div
                      key={l.blur}
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage: `url(${n.photograph_url})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        transform: `scale(${l.scale})`,
                        filter: `blur(${l.blur}px)`,
                        WebkitMaskImage: `linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.5) ${l.top * 0.5}%, rgba(0,0,0,0) ${l.top}%)`,
                        maskImage: `linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.5) ${l.top * 0.5}%, rgba(0,0,0,0) ${l.top}%)`,
                      }}
                      aria-hidden="true"
                    />
                  ))}
                {/* dark tint for legibility */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(0,7,5,0.55) 0%, rgba(0,7,5,0.18) 22%, transparent 42%)',
                  }}
                  aria-hidden="true"
                />
                {/* shine */}
                <div
                  ref={(el) => {
                    shineRefs.current[i] = el;
                  }}
                  data-shine
                  className="pointer-events-none absolute inset-0"
                  style={{ mixBlendMode: 'overlay' }}
                  aria-hidden="true"
                />
              </div>

              {/* inner ring */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12)', borderRadius: 16 }}
                aria-hidden="true"
              />

              {/* tag pill */}
              <span
                className="absolute left-[14px] top-[14px] rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-white"
                style={{
                  background: 'rgba(0,0,0,0.28)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                Nominee Nº {String(i % Math.max(1, nominees.length) + 1).padStart(2, '0')}
              </span>

              {/* bottom content */}
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 md:p-5">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-[1.2rem] font-medium leading-tight text-white md:text-[1.35rem]">
                    {n.full_name}
                  </h3>
                  <p className="mt-0.5 truncate text-[11px] tracking-wide text-white/60">
                    {n.department ?? 'Best Dressed Nominee'}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-[1.8rem] font-medium leading-none text-white md:text-[2rem]" aria-label={`${votes} votes`}>
                    {votes}
                  </p>
                  <p className="mt-1 text-[8px] font-semibold uppercase tracking-[0.24em] text-white/50">votes</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Detail modal (FLIP) ── */}
      {modalIndex !== null && modalRect && activeNominee && (
        <>
          <div
            ref={backdropRef}
            className="fixed inset-0 z-[99]"
            style={{ background: 'rgba(0,7,5,0.62)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', opacity: 0 }}
            onClick={closeModal}
            aria-hidden="true"
          />
          <div
            ref={boxRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeNominee.full_name} — nominee details and voting`}
            className="fixed z-[99] overflow-hidden"
            style={{
              left: modalRect.left,
              top: modalRect.top,
              width: modalRect.width,
              height: modalRect.height,
              borderRadius: 16,
              backgroundColor: '#00231B',
              boxShadow: '0 40px 80px rgba(0,0,0,0.5), 0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            {/* image side */}
            <div ref={imgWrapRef} className="absolute left-0 top-0 overflow-hidden" style={{ width: '100%', height: '100%' }}>
              {activeNominee.photograph_url ? (
                <img
                  ref={imgRef}
                  src={activeNominee.photograph_url}
                  alt={`Photograph of ${activeNominee.full_name}`}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div ref={imgRef as any} className="h-full w-full">
                  <NomineePhoto nominee={activeNominee} />
                </div>
              )}
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: 'linear-gradient(to top, rgba(0,7,5,0.35), transparent 45%)' }}
                aria-hidden="true"
              />
              <span
                className="absolute left-[14px] top-[14px] rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-white"
                style={{
                  background: 'rgba(0,0,0,0.28)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                Nominee Nº {String(activeNominee.display_order).padStart(2, '0')}
              </span>
            </div>

            {/* content side */}
            <div
              ref={contentRef}
              className="absolute overflow-y-auto"
              style={
                isMobileModal
                  ? { top: '45%', left: 0, width: '100%', height: '55%', opacity: 0, backgroundColor: '#00231B' }
                  : { left: '48%', top: 0, width: '52%', height: '100%', opacity: 0, backgroundColor: '#00231B' }
              }
            >
              <div className="p-6 md:p-10">
                {voted ? (
                  <div className="pt-4 text-center">
                    <svg viewBox="0 0 96 96" className="mx-auto h-20 w-20" aria-hidden="true">
                      <circle cx="48" cy="48" r="45" fill="none" stroke="#B99A55" strokeWidth="1.6" strokeDasharray="283" strokeDashoffset="283" style={{ animation: 'drawCheck 0.9s ease forwards' }} />
                      <path d="M32 49l11 11 22-24" fill="none" stroke="#B99A55" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="48" strokeDashoffset="48" style={{ animation: 'drawCheck 0.55s ease 0.55s forwards' }} />
                    </svg>
                    <h3 data-modal-reveal className="mt-6 font-display text-3xl font-medium text-ivory" style={fadeUpInit}>
                      Your vote has been counted
                    </h3>
                    <p data-modal-reveal className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ivory/65" style={fadeUpInit}>
                      Thank you — your vote for{' '}
                      <span className="font-semibold text-ivory">{activeNominee.full_name}</span> was
                      recorded under “{effectiveName}”. That name cannot vote again.
                    </p>
                    <div data-modal-reveal className="mt-7 flex flex-wrap justify-center gap-3" style={fadeUpInit}>
                      <Link
                        to="/results"
                        onClick={() => {
                          setModalIndex(null);
                          modalOpenRef.current = false;
                        }}
                        className="rounded-full bg-gold px-7 py-2.5 text-[13px] font-semibold text-midnight transition-colors hover:bg-goldlight"
                      >
                        View live results
                      </Link>
                      <button
                        type="button"
                        onClick={closeModal}
                        className="rounded-full border border-white/20 px-7 py-2.5 text-[13px] font-medium text-ivory/80 transition-colors hover:border-white/50 hover:text-ivory"
                      >
                        Keep browsing
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p data-modal-reveal className="text-[11px] uppercase tracking-[0.28em] text-ivory/40" style={fadeUpInit}>
                      {activeNominee.department ?? 'Best Dressed Nominee'} · The Grand Affair
                    </p>
                    <h3
                      data-modal-reveal
                      className="mt-3 font-display font-medium leading-tight text-ivory"
                      style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', ...fadeUpInit }}
                    >
                      {activeNominee.full_name}
                    </h3>
                    <p data-modal-reveal className="mt-4 text-sm leading-relaxed text-ivory/60" style={fadeUpInit}>
                      Nominated for Best Dressed at The Grand Affair — an evening of excellence,
                      21 December 2026 at The Hall of Odin, Ikate, Elegushi. Cast your vote below
                      with your full name: one name, one vote.
                    </p>
                    <div data-modal-reveal className="mt-6 h-px bg-gold/20" style={fadeUpInit} aria-hidden="true" />
                    <p data-modal-reveal className="mt-6" style={fadeUpInit}>
                      <span className="font-display text-[1.6rem] font-medium text-ivory">
                        {votesMap.get(activeNominee.id) ?? 0}
                      </span>{' '}
                      <span className="text-xs text-ivory/40">
                        votes
                        {totalVotes > 0 && ` · ${(((votesMap.get(activeNominee.id) ?? 0) / totalVotes) * 100).toFixed(1)}% of all votes`}
                      </span>
                    </p>

                    <div data-modal-reveal className="mt-5" style={fadeUpInit}>
                      {savedName ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={handleVote}
                            disabled={voting}
                            className="rounded-full bg-gold px-7 py-2.5 text-[13px] font-semibold text-midnight transition-all hover:bg-goldlight active:scale-[0.98] disabled:opacity-60"
                          >
                            {voting ? 'Recording…' : `Vote as ${savedName}`}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSavedName(null);
                              setPillName('');
                              setVoterName('');
                            }}
                            className="text-[11px] font-medium text-ivory/50 underline-offset-4 hover:text-ivory hover:underline"
                          >
                            Change name
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleVote();
                          }}
                          className="flex flex-wrap items-center gap-3"
                        >
                          <label htmlFor="modal-voter-name" className="sr-only">Your full name</label>
                          <input
                            id="modal-voter-name"
                            value={voterName}
                            onChange={(e) => {
                              setVoterName(e.target.value);
                              setVoteError(null);
                            }}
                            placeholder="Your full name"
                            autoComplete="name"
                            className="w-52 rounded-full border border-gold/35 bg-midnight/70 px-5 py-2.5 text-[13px] text-ivory outline-none placeholder:text-ivory/35 focus:border-gold"
                          />
                          <button
                            type="submit"
                            disabled={voting}
                            className="rounded-full bg-gold px-7 py-2.5 text-[13px] font-semibold text-midnight transition-all hover:bg-goldlight active:scale-[0.98] disabled:opacity-60"
                          >
                            {voting ? 'Recording…' : 'Vote'}
                          </button>
                        </form>
                      )}
                      {voteError && (
                        <p role="alert" className="mt-3 max-w-md rounded-2xl border border-red-300/30 bg-red-950/50 px-4 py-2.5 text-[12px] leading-relaxed text-red-100">
                          {voteError}
                        </p>
                      )}
                      <Link
                        to="/results"
                        onClick={() => {
                          setModalIndex(null);
                          modalOpenRef.current = false;
                        }}
                        className="mt-4 inline-block text-[11px] font-medium text-gold underline-offset-4 hover:underline"
                      >
                        Or view the live leaderboard →
                      </Link>
                    </div>

                    <div data-modal-reveal className="mt-6 flex flex-wrap gap-2" style={fadeUpInit}>
                      {["People's Choice", 'One name · One vote', 'Live results'].map((b) => (
                        <span key={b} className="rounded-full border border-white/15 px-3 py-1 text-[10px] tracking-wide text-ivory/45">
                          {b}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* close */}
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close nominee details"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:text-white"
              style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <line x1="4" y1="4" x2="20" y2="20" />
                <line x1="20" y1="4" x2="4" y2="20" />
              </svg>
            </button>
          </div>

          {/* nav: desktop flanking */}
          {!isMobileModal && (
          <div className="pointer-events-none fixed inset-0 z-[99]">
            <button
              ref={(el) => {
                navRefs.current[0] = el;
              }}
              type="button"
              onClick={() => goTo(-1)}
              aria-label="Previous nominee"
              className="pointer-events-auto absolute flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:text-white"
              style={{
                left: modalBox ? modalBox.left - 52 : 12,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.08)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.12)',
                opacity: 0,
              }}
            >
              {chevron('left')}
            </button>
            <button
              ref={(el) => {
                navRefs.current[1] = el;
              }}
              type="button"
              onClick={() => goTo(1)}
              aria-label="Next nominee"
              className="pointer-events-auto absolute flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:text-white"
              style={{
                left: modalBox ? modalBox.left + modalBox.width + 12 : undefined,
                right: modalBox ? undefined : 12,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.08)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.12)',
                opacity: 0,
              }}
            >
              {chevron('right')}
            </button>
          </div>
          )}

          {/* nav: mobile bottom */}
          {isMobileModal && (
          <div className="pointer-events-none fixed bottom-5 left-1/2 z-[99] flex -translate-x-1/2 gap-4">
            <button
              ref={(el) => {
                navRefs.current[0] = el;
              }}
              type="button"
              onClick={() => goTo(-1)}
              aria-label="Previous nominee"
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-white/85"
              style={{ background: 'rgba(255,255,255,0.10)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.14)', opacity: 0 }}
            >
              {chevron('left')}
            </button>
            <button
              ref={(el) => {
                navRefs.current[1] = el;
              }}
              type="button"
              onClick={() => goTo(1)}
              aria-label="Next nominee"
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-white/85"
              style={{ background: 'rgba(255,255,255,0.10)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.14)', opacity: 0 }}
            >
              {chevron('right')}
            </button>
          </div>
          )}
        </>
      )}
    </section>
  );
}
