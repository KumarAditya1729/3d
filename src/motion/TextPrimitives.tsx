import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animated, useSpring, useSprings } from '@react-spring/web';
import { gsap, ScrollTrigger, SplitText, useGSAP } from './gsap';
import { SPRINGS, STAGGERS } from './springs';
import { useReducedMotion } from './reducedMotion';
import { useAmbient } from './clock';

/* 1. MaskRise — SplitText lines with mask:"lines", yPercent 110 -> 0 in 700ms (text ease), 90ms apart */
export const MaskRise: React.FC<{
  children: React.ReactNode;
  className?: string;
  as?: 'p' | 'div' | 'h2' | 'h3' | 'span';
  immediate?: boolean;
  delay?: number;
}> = ({ children, className = '', as: Tag = 'div', immediate = false, delay = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reduced) return;

      const split = SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 110,
            duration: 0.7,
            ease: 'text',
            stagger: 0.09,
            delay,
            clearProps: 'transform',
            ...(immediate
              ? {}
              : {
                  scrollTrigger: {
                    trigger: el,
                    start: 'top 75%',
                    once: true,
                  },
                }),
          });
        },
      });

      return () => split.revert();
    },
    { scope: ref, dependencies: [reduced, immediate, delay] }
  );

  return React.createElement(Tag, { ref, className }, children);
};

/* 2. LetterBuild — SplitText chars inside line masks, yPercent 115, rotate 7deg (bottom left) in 620ms, 22ms apart, max 300ms stagger, NO blur */
export const LetterBuild: React.FC<{
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: 'h1' | 'h2' | 'h3' | 'div' | 'span';
  immediate?: boolean;
  delay?: number;
}> = ({ children, className = '', style, as: Tag = 'h2', immediate = false, delay = 0 }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reduced) return;

      const split = SplitText.create(el, {
        type: 'lines,chars',
        mask: 'lines',
        autoSplit: true,
        onSplit(self) {
          const totalCount = self.chars.length;
          const stagger =
            totalCount * STAGGERS.letters > 0.3
              ? { amount: 0.3 }
              : STAGGERS.letters;
          // Ensure headings are fully readable within 700ms even on immediate arrival
          const duration = immediate ? 0.45 : 0.62;
          const staggerCfg =
            immediate && totalCount * STAGGERS.letters > 0.22 ? { amount: 0.22 } : stagger;

          return gsap.from(self.chars, {
            yPercent: 115,
            rotate: 7,
            transformOrigin: '0% 100%',
            duration,
            ease: 'text',
            stagger: staggerCfg,
            delay,
            clearProps: 'transform',
            ...(immediate
              ? {}
              : {
                  scrollTrigger: {
                    trigger: el,
                    start: 'top 75%',
                    once: true,
                  },
                }),
          });
        },
      });

      return () => split.revert();
    },
    { scope: ref, dependencies: [reduced, immediate, delay] }
  );

  return React.createElement(Tag, { ref, className, style }, children);
};

/* 3. WordRise — words rise yPercent 130 with scale 0.9->1, 55ms apart on spring 180/26, inside clip-path inset(-0.3em -0.2em -0.2em -0.2em) */
export const WordRise: React.FC<{
  text: string;
  className?: string;
  as?: 'p' | 'h2' | 'h3' | 'div' | 'span';
  immediate?: boolean;
}> = ({ text, className = '', as: Tag = 'div', immediate = false }) => {
  const words = text.split(/\s+/).filter(Boolean);
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [triggered, setTriggered] = useState(immediate || reduced);

  useEffect(() => {
    if (immediate || reduced) {
      setTriggered(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 75%',
      once: true,
      onEnter: () => setTriggered(true),
    });

    return () => st.kill();
  }, [immediate, reduced]);

  const springs = useSprings(
    words.length,
    words.map((_, i) => ({
      from: { yPercent: 130, scale: 0.9 },
      to: { yPercent: triggered ? 0 : 130, scale: triggered ? 1 : 0.9 },
      delay: triggered && !reduced ? i * 55 : 0,
      config: SPRINGS.wordRise,
      immediate: reduced,
    }))
  );

  return React.createElement(
    Tag,
    { ref: containerRef, className },
    words.map((word, idx) => (
      <span
        key={`${word}-${idx}`}
        style={{
          display: 'inline-block',
          clipPath: 'inset(-0.3em -0.2em -0.2em -0.2em)',
          marginRight: idx < words.length - 1 ? '0.28em' : undefined,
        }}
      >
        <animated.span
          style={{
            display: 'inline-block',
            transform: springs[idx].yPercent.to(
              (y) => `translate3d(0, ${y}%, 0) scale(${springs[idx].scale.get()})`
            ),
          }}
        >
          {word}
        </animated.span>
      </span>
    ))
  );
};

/* 4. InkWrite — letters fade in and rise 6px in reading order, 9ms per char, on ink spring 420/34 */
export const InkWrite: React.FC<{
  text: string;
  className?: string;
  immediate?: boolean;
}> = ({ text, className = '', immediate = false }) => {
  const chars = Array.from(text);
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [triggered, setTriggered] = useState(immediate || reduced);

  useEffect(() => {
    if (immediate || reduced) {
      setTriggered(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 75%',
      once: true,
      onEnter: () => setTriggered(true),
    });
    return () => st.kill();
  }, [immediate, reduced]);

  const springs = useSprings(
    chars.length,
    chars.map((_, i) => ({
      from: { opacity: 0, y: 6 },
      to: { opacity: triggered ? 1 : 0, y: triggered ? 0 : 6 },
      delay: triggered && !reduced ? i * 9 : 0,
      config: SPRINGS.ink,
      immediate: reduced,
    }))
  );

  return (
    <span ref={ref} className={className} aria-label={text}>
      {chars.map((char, idx) => (
        <animated.span
          key={idx}
          aria-hidden="true"
          style={{
            display: 'inline-block',
            opacity: springs[idx].opacity,
            transform: springs[idx].y.to((y) => `translate3d(0, ${y}px, 0)`),
          }}
        >
          {char === ' ' ? '\u00A0' : char}
        </animated.span>
      ))}
    </span>
  );
};

/* 5. TypeText — mono label (JetBrains Mono, letter-spacing 0), 30ms/char, clip-path 1ch steps */
export const TypeText: React.FC<{
  text: string;
  className?: string;
  msPerChar?: number;
  immediate?: boolean;
  caret?: boolean;
}> = ({ text, className = '', msPerChar = 30, immediate = false, caret = false }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (reduced) {
        el.style.setProperty('--typed', String(text.length));
        el.style.clipPath = 'none';
        return;
      }

      const state = { typed: 0 };
      el.style.setProperty('--typed', '0');
      el.style.clipPath = 'inset(0 calc(100% - round(down, var(--typed) * 1ch, 1ch)) 0 0)';

      const duration = Math.max(0.25, (text.length * msPerChar) / 1000);
      gsap.to(state, {
        typed: text.length,
        duration,
        ease: 'none',
        onUpdate: () => {
          el.style.setProperty('--typed', state.typed.toFixed(2));
        },
        onComplete: () => {
          el.style.setProperty('--typed', String(text.length));
          el.style.clipPath = 'none';
        },
        ...(immediate
          ? {}
          : {
              scrollTrigger: {
                trigger: el,
                start: 'top 75%',
                once: true,
              },
            }),
      });
    },
    { scope: ref, dependencies: [text, msPerChar, immediate, reduced] }
  );

  return (
    <span
      ref={ref}
      className={`font-mono-label inline-block max-w-full whitespace-normal sm:whitespace-pre ${className}`}
      style={
        {
          letterSpacing: 0,
          '--typed': reduced ? text.length : 0,
          clipPath: reduced
            ? 'none'
            : 'inset(0 calc(100% - round(down, var(--typed) * 1ch, 1ch)) 0 0)',
        } as React.CSSProperties
      }
    >
      {text}
      {caret ? <span className="ml-1 inline-block h-[1em] w-[2px] bg-[var(--amber)] align-middle" /> : null}
    </span>
  );
};

/* 6. Scramble — ScrambleTextPlugin, resolves left-to-right within 850ms, spaces never scramble, replays on hover/focus */
export const Scramble: React.FC<{
  text: string;
  className?: string;
  triggerOnMount?: boolean;
}> = ({ text, className = '', triggerOnMount = true }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  const runScramble = useCallback(() => {
    const el = ref.current;
    if (!el || reduced) return;
    gsap.killTweensOf(el);
    gsap.to(el, {
      duration: 0.85,
      ease: 'none',
      scrambleText: {
        text,
        chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%*+=',
        revealDelay: 0.08,
        speed: 0.55,
      },
    });
  }, [text, reduced]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (triggerOnMount && !reduced) {
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 80%',
        once: true,
        onEnter: runScramble,
      });
      return () => st.kill();
    }
  }, [triggerOnMount, reduced, runScramble]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const parent = el.closest('a, button, [role="button"]') || el;
    const onActivate = () => runScramble();
    parent.addEventListener('mouseenter', onActivate);
    parent.addEventListener('focusin', onActivate);
    return () => {
      parent.removeEventListener('mouseenter', onActivate);
      parent.removeEventListener('focusin', onActivate);
    };
  }, [runScramble]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
};

/* 7. FocusSweep — for ledes and paragraphs ONLY (never headings). Clears filter and mask at rest */
export const FocusSweep: React.FC<{
  children: React.ReactNode;
  className?: string;
  immediate?: boolean;
  delay?: number;
}> = ({ children, className = '', immediate = false, delay = 0 }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  const [triggered, setTriggered] = useState(immediate || reduced);
  const [settled, setSettled] = useState(reduced);

  useEffect(() => {
    if (immediate || reduced) {
      setTriggered(true);
      if (reduced) setSettled(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 78%',
      once: true,
      onEnter: () => setTriggered(true),
    });
    return () => st.kill();
  }, [immediate, reduced]);

  const spring = useSpring({
    from: { opacity: 0, blur: 8, reveal: 0 },
    to: {
      opacity: triggered ? 1 : 0,
      blur: triggered ? 0 : 8,
      reveal: triggered ? 140 : 0,
    },
    delay: triggered && !reduced ? delay : 0,
    config: SPRINGS.soft,
    immediate: reduced,
    onRest: () => {
      if (triggered) setSettled(true);
    },
  });

  if (settled || reduced) {
    return (
      <p ref={ref} className={className}>
        {children}
      </p>
    );
  }

  return (
    <animated.p
      ref={ref}
      className={className}
      style={{
        opacity: spring.opacity,
        filter: spring.blur.to((b) => (b > 0.05 ? `blur(${b}px)` : 'none')),
        maskImage: spring.reveal.to(
          (r) => `linear-gradient(90deg, #000 ${r - 40}%, transparent ${r}%)`
        ),
        WebkitMaskImage: spring.reveal.to(
          (r) => `linear-gradient(90deg, #000 ${r - 40}%, transparent ${r}%)`
        ),
      }}
    >
      {children}
    </animated.p>
  );
};

/* 8. FitWord — giant wordmarks measured at 100px so they span container width cleanly, re-fit on resize & fonts.ready */
export const FitWord: React.FC<{
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'div' | 'span';
  minVw?: number;
  maxVw?: number;
  fillRatio?: number;
  children?: (fittedStyle: React.CSSProperties) => React.ReactNode;
}> = ({
  text,
  className = '',
  as: Tag = 'div',
  minVw,
  maxVw,
  fillRatio = 0.99,
  children,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [fontSizePx, setFontSizePx] = useState<number>(84);

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    const probe = probeRef.current;
    if (!wrap || !probe) return;
    const containerWidth = wrap.clientWidth;
    const probeWidth = probe.getBoundingClientRect().width;
    if (containerWidth <= 0 || probeWidth <= 0) return;

    let nextSize = (100 * (containerWidth * fillRatio)) / probeWidth;
    const vw = window.innerWidth / 100;
    if (maxVw !== undefined) nextSize = Math.min(nextSize, maxVw * vw);
    if (minVw !== undefined) nextSize = Math.max(nextSize, minVw * vw);

    // Hard safety cap: never exceed exact container width fit
    const hardFitMax = (100 * (containerWidth * 0.99)) / probeWidth;
    nextSize = Math.min(nextSize, hardFitMax);

    setFontSizePx(Math.round(nextSize * 10) / 10);
  }, [fillRatio, minVw, maxVw]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(() => measure());
    if (wrapRef.current) ro.observe(wrapRef.current);

    let active = true;
    document.fonts?.ready.then(() => {
      if (active) measure();
    });
    window.addEventListener('resize', measure);
    return () => {
      active = false;
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, text]);

  const style: React.CSSProperties = {
    fontSize: `${fontSizePx}px`,
    lineHeight: 0.92,
    letterSpacing: '-0.03em',
  };

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      {/* Hidden 100px probe sharing exact display font metrics */}
      <span
        ref={probeRef}
        aria-hidden="true"
        className="font-display pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap font-semibold"
        style={{ fontSize: '100px', lineHeight: 0.92, letterSpacing: '-0.03em' }}
      >
        {text}
      </span>
      {children ? (
        children(style)
      ) : (
        <Tag className="font-display w-full whitespace-nowrap font-semibold" style={style}>
          {text}
        </Tag>
      )}
    </div>
  );
};

/* 9. Sheen — separate unsplit aria-hidden copy stacked on top, color:transparent + background-clip:text */
export const Sheen: React.FC<{
  text: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ text, className = '', style }) => {
  const sheenRef = useRef<HTMLSpanElement>(null);

  useAmbient(
    sheenRef,
    () => {
      const el = sheenRef.current;
      if (!el) return null;
      return gsap.fromTo(
        el,
        { backgroundPosition: '-60% 0%' },
        {
          backgroundPosition: '160% 0%',
          duration: 6.4,
          ease: 'none',
          repeat: -1,
          repeatDelay: 1.8,
        }
      );
    },
    [text]
  );

  return (
    <span
      ref={sheenRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 select-none ${className}`}
      style={{
        ...style,
        color: 'transparent',
        backgroundImage:
          'linear-gradient(112deg, transparent 36%, rgba(255, 179, 0, 0.55) 48%, rgba(255, 255, 255, 0.85) 50%, rgba(255, 122, 0, 0.45) 52%, transparent 64%)',
        backgroundSize: '220% 100%',
        backgroundClip: 'text',
        WebkitBackgroundClip: 'text',
      }}
    >
      {text}
    </span>
  );
};
