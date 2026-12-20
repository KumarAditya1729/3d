import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animated, to, useSpring } from '@react-spring/web';
import { gsap } from './gsap';
import { SPRINGS } from './springs';
import { useReducedMotion } from './reducedMotion';

function isFinePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/* TiltCard — fine pointers only: rotateX/Y up to 6.5deg inside perspective 60rem (170/26), inner Z(2.5rem) drifts 0.55rem, 1px conic edge light at 60%, resets on leave & window blur */
export const TiltCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  cursorMode?: 'media' | 'none';
  style?: React.CSSProperties;
  baseRotateDeg?: number;
  riseIndex?: number;
}> = ({ children, className = '', onClick, cursorMode, style, baseRotateDeg = 0, riseIndex }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [fine, setFine] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, dx: 0, dy: 0, angle: 120, hover: 0 });

  useEffect(() => {
    const el = cardRef.current;
    if (!el || reduced || riseIndex === undefined) return;
    const ctx = gsap.context(() => {
      gsap.from(el, {
        opacity: 0,
        scale: 0.94,
        rotateX: 12,
        transformPerspective: 1400,
        transformOrigin: '50% 100%',
        duration: 1.2,
        delay: riseIndex * 0.11,
        ease: 'cardRise',
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: el,
          start: 'top 84%',
          once: true,
        },
      });
    }, cardRef);
    return () => ctx.revert();
  }, [riseIndex, reduced]);

  useEffect(() => {
    setFine(isFinePointer());
    const reset = () => setTilt({ rx: 0, ry: 0, dx: 0, dy: 0, angle: 120, hover: 0 });
    window.addEventListener('blur', reset);
    return () => window.removeEventListener('blur', reset);
  }, []);

  const spring = useSpring({
    rx: fine && !reduced ? tilt.rx : 0,
    ry: fine && !reduced ? tilt.ry : 0,
    dx: fine && !reduced ? tilt.dx : 0,
    dy: fine && !reduced ? tilt.dy : 0,
    angle: tilt.angle,
    hover: fine && !reduced ? tilt.hover : 0,
    config: SPRINGS.tilt,
    immediate: reduced,
  });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!fine || reduced || e.pointerType !== 'mouse') return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    const angle = (Math.atan2(ny, nx) * 180) / Math.PI + 90;
    setTilt({
      rx: -ny * 6.5,
      ry: nx * 6.5,
      dx: nx * 0.55,
      dy: ny * 0.55,
      angle,
      hover: 1,
    });
  };

  const reset = () => setTilt({ rx: 0, ry: 0, dx: 0, dy: 0, angle: 120, hover: 0 });

  return (
    <animated.div
      ref={cardRef}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e: React.KeyboardEvent<HTMLDivElement>) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      onPointerMove={handleMove}
      onPointerLeave={reset}
      data-cursor={cursorMode}
      className={`focus-ring relative [transform-style:preserve-3d] ${onClick ? 'cursor-pointer' : ''} ${className}`}
      style={{
        ...style,
        transform: to(
          [spring.rx, spring.ry],
          (rx, ry) =>
            `perspective(60rem) rotate(${baseRotateDeg}deg) rotateX(${rx}deg) rotateY(${ry}deg)`
        ),
      }}
    >
      {/* 1px conic edge light facing pointer (60%) */}
      <animated.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1px]"
        style={{
          opacity: spring.hover.to((h) => 0.18 + h * 0.6),
          background: spring.angle.to(
            (a) =>
              `conic-gradient(from ${a}deg, rgba(230, 184, 92, 0.72), rgba(184, 202, 216, 0.32) 26%, transparent 60%, rgba(230, 184, 92, 0.38))`
          ),
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />

      {/* Inner content layer at translateZ(2.5rem) drifting 0.55rem */}
      <animated.div
        className="relative h-full w-full"
        style={{
          transform: to(
            [spring.dx, spring.dy, spring.hover],
            (dx, dy, hover) =>
              `translate3d(${dx}rem, ${dy}rem, ${fine && !reduced ? 2.5 * hover : 0}rem)`
          ),
        }}
      >
        {children}
      </animated.div>
    </animated.div>
  );
};

/* CardRise — cards arrive opacity 0, scale 0.94, rotateX 12deg, settling over 1200ms on 0.22,1,0.36,1 (origin bottom center, perspective 1400px, siblings 110ms apart, no blur). Applied directly to frosted card, NEVER an ancestor */
export const CardRise: React.FC<{
  children: React.ReactNode;
  className?: string;
  index?: number;
  immediate?: boolean;
}> = ({ children, className = '', index = 0, immediate = false }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.from(el, {
        opacity: 0,
        scale: 0.94,
        rotateX: 12,
        transformPerspective: 1400,
        transformOrigin: '50% 100%',
        duration: 1.2,
        delay: index * 0.11,
        ease: 'cardRise',
        clearProps: 'opacity,transform',
        ...(immediate
          ? {}
          : {
              scrollTrigger: {
                trigger: el,
                start: 'top 82%',
                once: true,
              },
            }),
      });
    }, ref);

    return () => ctx.revert();
  }, [index, immediate, reduced]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

/* Cursor — custom cursor, fine pointers only, rendered in a portal on document.body */
export const Cursor: React.FC = () => {
  const reduced = useReducedMotion();
  const [fine, setFine] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [mode, setMode] = useState<'default' | 'interactive' | 'media' | 'none'>('default');
  const [pressed, setPressed] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFine(mql.matches);
    sync();
    mql.addEventListener?.('change', sync);
    return () => mql.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (!fine || reduced) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      setVisible(true);
      setPos({ x: e.clientX, y: e.clientY });

      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-cursor="none"]')) {
        setMode('none');
      } else if (target.closest('[data-cursor="media"]')) {
        setMode('media');
      } else if (target.closest('a, button, [role="button"], input, select, textarea')) {
        setMode('interactive');
      } else {
        setMode('default');
      }
    };

    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);
    const handleLeave = () => setVisible(false);

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointerup', handleUp);
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [fine, reduced]);

  const posSpring = useSpring({
    x: pos.x,
    y: pos.y,
    size: mode === 'none' ? 0 : mode === 'interactive' ? 44 : 28,
    fillAlpha: mode === 'interactive' ? 0.12 : 0,
    squeeze: pressed ? 0.82 : 1,
    ringOpacity: !visible || mode === 'none' || mode === 'media' ? 0 : 1,
    config: SPRINGS.cursor,
    immediate: reduced,
  });

  const mediaSpring = useSpring({
    gap: mode === 'media' ? 22 : 5,
    opacity: visible && mode === 'media' ? 1 : 0,
    config: SPRINGS.cursorMedia,
    immediate: reduced,
  });

  if (!fine || reduced || typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999]"
    >
      {/* Main ring cursor */}
      <animated.div
        className="fixed left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(255,179,0,0.8)]"
        style={{
          left: posSpring.x,
          top: posSpring.y,
          width: posSpring.size,
          height: posSpring.size,
          opacity: posSpring.ringOpacity,
          backgroundColor: posSpring.fillAlpha.to((a) => `rgba(255, 179, 0, ${a})`),
          transform: posSpring.squeeze.to((s) => `translate(-50%, -50%) scale(${s})`),
        }}
      />

      {/* Media 4x11px corner brackets opening 5->22px */}
      <animated.div
        className="fixed left-0 top-0"
        style={{
          left: posSpring.x,
          top: posSpring.y,
          opacity: mediaSpring.opacity,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <animated.div
          className="relative"
          style={{
            width: mediaSpring.gap.to((g) => `${g + 22}px`),
            height: mediaSpring.gap.to((g) => `${g + 22}px`),
          }}
        >
          <span className="absolute left-0 top-0 h-[11px] w-[11px] border-l-[1.4px] border-t-[1.4px] border-[var(--amber)]" />
          <span className="absolute right-0 top-0 h-[11px] w-[11px] border-r-[1.4px] border-t-[1.4px] border-[var(--amber)]" />
          <span className="absolute bottom-0 left-0 h-[11px] w-[11px] border-b-[1.4px] border-l-[1.4px] border-[var(--amber)]" />
          <span className="absolute bottom-0 right-0 h-[11px] w-[11px] border-b-[1.4px] border-r-[1.4px] border-[var(--amber)]" />
        </animated.div>
      </animated.div>
    </div>,
    document.body
  );
};
