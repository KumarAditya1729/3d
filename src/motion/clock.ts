import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';
import { getReducedMotion, useReducedMotion } from './reducedMotion';

let lenisInstance: Lenis | null = null;
let tickerAttached = false;
let isMenuLocked = false;

function tickLenis(time: number) {
  if (lenisInstance && !isMenuLocked && !document.hidden) {
    lenisInstance.raf(time * 1000);
  }
}

export function initClock(): () => void {
  if (typeof window === 'undefined') return () => {};

  const setupLenis = () => {
    if (getReducedMotion()) {
      if (lenisInstance) {
        lenisInstance.destroy();
        lenisInstance = null;
      }
      return;
    }

    if (!lenisInstance) {
      lenisInstance = new Lenis({
        lerp: 0.075,
        wheelMultiplier: 0.9,
        smoothWheel: true,
        syncTouch: false,
      });
      lenisInstance.on('scroll', ScrollTrigger.update);
    }

    if (!tickerAttached) {
      gsap.ticker.add(tickLenis);
      gsap.ticker.lagSmoothing(0);
      tickerAttached = true;
    }
  };

  setupLenis();

  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotionChange = () => {
    setupLenis();
    ScrollTrigger.refresh();
  };
  mql.addEventListener?.('change', onMotionChange);

  return () => {
    mql.removeEventListener?.('change', onMotionChange);
    if (tickerAttached) {
      gsap.ticker.remove(tickLenis);
      tickerAttached = false;
    }
    if (lenisInstance) {
      lenisInstance.destroy();
      lenisInstance = null;
    }
  };
}

export function stopLenis() {
  isMenuLocked = true;
  lenisInstance?.stop();
}

export function startLenis() {
  isMenuLocked = false;
  lenisInstance?.start();
}

export function getHeaderHeightPx(): number {
  const header = document.querySelector('header[data-site-header]');
  return header ? header.getBoundingClientRect().height : 76;
}

export function scrollToTarget(target: string | HTMLElement, extraOffset = 0) {
  const el =
    typeof target === 'string'
      ? (document.querySelector(target) as HTMLElement | null)
      : target;
  if (!el) return;

  const headerHeight = getHeaderHeightPx() + extraOffset;

  if (getReducedMotion() || !lenisInstance) {
    const top = el.getBoundingClientRect().top + window.scrollY - headerHeight;
    window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    return;
  }

  lenisInstance.scrollTo(el, {
    duration: 1.2,
    offset: -headerHeight,
  });
}

/**
 * Ambient — plays repeat:-1 timelines ONLY while element is >=10% visible
 * and the tab is visible; otherwise paused at its designed rest frame.
 */
export function useAmbient(
  targetRef: React.RefObject<HTMLElement | SVGElement | null>,
  createTimeline: () => gsap.core.Timeline | gsap.core.Tween | null,
  deps: React.DependencyList = []
) {
  const reduced = useReducedMotion();
  const tlRef = useRef<gsap.core.Timeline | gsap.core.Tween | null>(null);
  const inViewRef = useRef(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || reduced) {
      tlRef.current?.pause(0);
      tlRef.current?.kill();
      tlRef.current = null;
      return;
    }

    const tl = createTimeline();
    tlRef.current = tl;
    if (!tl) return;
    tl.pause(0);

    const syncState = () => {
      if (!tlRef.current) return;
      if (inViewRef.current && !document.hidden && !getReducedMotion()) {
        tlRef.current.play();
      } else {
        tlRef.current.pause(0);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inViewRef.current = entry.isIntersecting && entry.intersectionRatio >= 0.1;
          syncState();
        }
      },
      { threshold: [0, 0.1, 0.25] }
    );

    observer.observe(el);
    document.addEventListener('visibilitychange', syncState);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncState);
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps]);
}
