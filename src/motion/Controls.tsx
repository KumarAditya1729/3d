import React, { useCallback, useEffect, useRef, useState } from 'react';
import { animated, useSpring } from '@react-spring/web';
import { gsap } from './gsap';
import { DURATIONS, SPRINGS } from './springs';
import { useReducedMotion } from './reducedMotion';
import { useAmbient } from './clock';

/* Magnetic — label leans 22% of pointer offset from button center on magnet spring 150/26 */
export const Magnetic: React.FC<{
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}> = ({ children, className = '', disabled = false }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const spring = useSpring({
    x: reduced || disabled ? 0 : offset.x,
    y: reduced || disabled ? 0 : offset.y,
    config: SPRINGS.magnet,
    immediate: reduced,
  });

  const handleMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (reduced || disabled || e.pointerType === 'touch') return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    setOffset({ x: dx, y: dy });
  };

  const reset = () => setOffset({ x: 0, y: 0 });

  return (
    <span
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <animated.span
        className="inline-flex items-center gap-2"
        style={{
          transform: spring.x.to((x) => `translate3d(${x}px, ${spring.y.get()}px, 0)`),
        }}
      >
        {children}
      </animated.span>
    </span>
  );
};

/* InkSweepButton — primary CTA with inverse clip-path sweep, label -5px shift + double chevrons from -8px, 1px conic stroke 1100ms / 450ms retract, scale 1.02 hover / 0.97 press */
export const InkSweepButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    label: string;
    variant?: 'primary' | 'amber';
  }
> = ({ label, variant = 'primary', className = '', disabled = false, onClick, type = 'button', ...rest }) => {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  const ringRef = useRef<HTMLSpanElement>(null);

  const sweepSpring = useSpring({
    v: hovered && !disabled ? 1 : 0,
    scale: disabled ? 1 : pressed ? 0.97 : hovered ? 1.02 : 1,
    config: pressed ? { duration: DURATIONS.press * 1000 } : SPRINGS.standard,
    immediate: reduced,
  });

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || reduced || disabled) return;
    gsap.killTweensOf(ring);
    if (hovered) {
      gsap.to(ring, {
        '--sweep-angle': '360deg',
        opacity: 1,
        duration: 1.1,
        ease: 'power2.inOut',
      });
    } else {
      gsap.to(ring, {
        '--sweep-angle': '0deg',
        opacity: 0.35,
        duration: 0.45,
        ease: 'power2.inOut',
      });
    }
  }, [hovered, reduced, disabled]);

  const inverseBg = variant === 'amber' ? '#f7f4ee' : 'var(--amber)';
  const inverseText = '#080706';

  return (
    <animated.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onBlur={() => {
        setHovered(false);
        setPressed(false);
      }}
      className={`focus-ring group relative inline-flex cursor-pointer select-none items-center justify-center overflow-hidden rounded-full px-6 py-3.5 text-sm font-semibold tracking-wide transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      style={{
        background:
          variant === 'amber'
            ? 'rgba(201, 154, 73, 0.22)'
            : 'rgba(18, 15, 12, 0.86)',
        border: '1px solid rgba(230, 184, 92, 0.28)',
        color: '#f7f4ee',
        transform: sweepSpring.scale.to((s) => `scale(${s})`),
      }}
      {...rest}
    >
      {/* 1px clockwise conic stroke */}
      <span
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full p-[1px]"
        style={
          {
            '--sweep-angle': '0deg',
            opacity: 0.35,
            background:
              'conic-gradient(from -90deg, var(--amber) 0deg, var(--orange) var(--sweep-angle), transparent var(--sweep-angle))',
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          } as React.CSSProperties
        }
      />

      {/* Base label */}
      <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
        <animated.span
          style={{
            transform: sweepSpring.v.to((v) => `translate3d(${-5 * v}px, 0, 0)`),
          }}
        >
          {label}
        </animated.span>
        <animated.span
          aria-hidden="true"
          className="inline-flex text-xs font-bold"
          style={{
            opacity: sweepSpring.v,
            transform: sweepSpring.v.to((v) => `translate3d(${-8 + 8 * v}px, 0, 0)`),
          }}
        >
          »»
        </animated.span>
      </span>

      {/* Inverse clip-path sweep layer */}
      <animated.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full"
        style={{
          background: inverseBg,
          color: inverseText,
          clipPath: sweepSpring.v.to((v) => `inset(0 ${(1 - v) * 100}% 0 0 round 999px)`),
        }}
      >
        <animated.span
          style={{
            transform: sweepSpring.v.to((v) => `translate3d(${-5 * v}px, 0, 0)`),
          }}
        >
          {label}
        </animated.span>
        <animated.span
          className="inline-flex text-xs font-bold"
          style={{
            opacity: sweepSpring.v,
            transform: sweepSpring.v.to((v) => `translate3d(${-8 + 8 * v}px, 0, 0)`),
          }}
        >
          »»
        </animated.span>
      </animated.span>
    </animated.button>
  );
};

/* ArrowLoop — idle life of every arrow chip: dot1@0ms, dot2@420ms, arrow+10px & 8% opacity @840ms, rest 700ms; hover locks dots lit & leans +3px on 300/28 */
export const ArrowLoop: React.FC<{
  hovered?: boolean;
  className?: string;
}> = ({ hovered = false, className = '' }) => {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const dot1Ref = useRef<HTMLSpanElement>(null);
  const dot2Ref = useRef<HTMLSpanElement>(null);
  const arrowRef = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();

  useAmbient(
    wrapRef,
    () => {
      if (hovered) return null;
      const d1 = dot1Ref.current;
      const d2 = dot2Ref.current;
      const arr = arrowRef.current;
      if (!d1 || !d2 || !arr) return null;

      gsap.set([d1, d2], { opacity: 0.32 });
      gsap.set(arr, { x: 0, opacity: 1 });

      const tl = gsap.timeline({ repeat: -1 });
      tl.to(d1, { opacity: 1, duration: 0.2 }, 0)
        .to(d2, { opacity: 1, duration: 0.2 }, 0.42)
        .to(arr, { x: 10, opacity: 0.08, duration: 0.38, ease: 'glide' }, 0.84)
        .set(arr, { x: -4 }, 1.25)
        .to(arr, { x: 0, opacity: 1, duration: 0.26, ease: 'entrance' }, 1.26)
        .to([d1, d2], { opacity: 0.32, duration: 0.2 }, 1.32)
        .to({}, { duration: 0.7 }, 1.54);

      return tl;
    },
    [hovered]
  );

  const hoverSpring = useSpring({
    x: hovered && !reduced ? 3 : 0,
    config: SPRINGS.arrowHover,
    immediate: reduced,
  });

  return (
    <span ref={wrapRef} className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
      <span
        ref={dot1Ref}
        className="h-1 w-1 rounded-full bg-[var(--amber)]"
        style={{ opacity: hovered ? 1 : 0.32 }}
      />
      <span
        ref={dot2Ref}
        className="h-1 w-1 rounded-full bg-[var(--amber)]"
        style={{ opacity: hovered ? 1 : 0.32 }}
      />
      <animated.span
        className="inline-flex"
        style={{
          transform: hoverSpring.x.to((x) => `translate3d(${x}px, 0, 0)`),
        }}
      >
        <svg ref={arrowRef} width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M2.5 7H11.5M11.5 7L7.5 3M11.5 7L7.5 11"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </animated.span>
    </span>
  );
};

/* RollLabel + SwapArrow — label rolls up inside line box (260/26) & arrow hands over (300/26) */
export const RollLabel: React.FC<{
  text: string;
  active: boolean;
  className?: string;
}> = ({ text, active, className = '' }) => {
  const reduced = useReducedMotion();
  const spring = useSpring({
    t: active ? 1 : 0,
    config: SPRINGS.rollLabel,
    immediate: reduced,
  });

  return (
    <span className={`relative inline-block overflow-hidden leading-[1.2] ${className}`}>
      <animated.span
        className="block"
        style={{
          transform: spring.t.to((t) => `translate3d(0, ${-100 * t}%, 0)`),
        }}
      >
        {text}
      </animated.span>
      <animated.span
        aria-hidden="true"
        className="absolute inset-0 block text-[var(--amber)]"
        style={{
          transform: spring.t.to((t) => `translate3d(0, ${100 - 100 * t}%, 0)`),
        }}
      >
        {text}
      </animated.span>
    </span>
  );
};

export const SwapArrow: React.FC<{
  active: boolean;
  className?: string;
}> = ({ active, className = '' }) => {
  const reduced = useReducedMotion();
  const spring = useSpring({
    t: active ? 1 : 0,
    config: SPRINGS.arrowHover,
    immediate: reduced,
  });

  return (
    <span className={`relative inline-flex h-4 w-4 items-center justify-center overflow-hidden ${className}`}>
      <animated.span
        className="absolute inline-flex"
        style={{
          opacity: spring.t.to((t) => 1 - t),
          transform: spring.t.to((t) => `translate3d(${16 * t}px, 0, 0)`),
        }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M2.5 7H11.5M11.5 7L7.5 3M11.5 7L7.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </animated.span>
      <animated.span
        aria-hidden="true"
        className="absolute inline-flex text-[var(--amber)]"
        style={{
          opacity: spring.t,
          transform: spring.t.to((t) => `translate3d(${-16 + 16 * t}px, 0, 0)`),
        }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M2.5 7H11.5M11.5 7L7.5 3M11.5 7L7.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </animated.span>
    </span>
  );
};

/* CornerMarkers — secondary buttons: four 4px squares spread 3px diagonally (300/22) + bottom fill scaleY 0->1 (240/30) */
export const CornerMarkers: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    children: React.ReactNode;
    showArrowLoop?: boolean;
  }
> = ({ children, className = '', disabled = false, showArrowLoop = true, type = 'button', ...rest }) => {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();

  const cornerSpring = useSpring({
    spread: hovered && !disabled ? 3 : 0,
    config: SPRINGS.cornerMarkers,
    immediate: reduced,
  });

  const fillSpring = useSpring({
    scaleY: hovered && !disabled ? 1 : 0,
    pressScale: pressed && !disabled ? 0.96 : 1,
    config: pressed ? { duration: DURATIONS.press * 1000 } : SPRINGS.cornerFill,
    immediate: reduced,
  });

  return (
    <animated.button
      type={type}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onBlur={() => {
        setHovered(false);
        setPressed(false);
      }}
      className={`focus-ring relative inline-flex cursor-pointer select-none items-center justify-center gap-3 border border-[rgba(255,255,255,0.2)] bg-[rgba(40,6,6,0.45)] px-5 py-3.5 text-sm font-medium text-white backdrop-blur-md disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      style={{
        transform: fillSpring.pressScale.to((s) => `scale(${s})`),
      }}
      {...rest}
    >
      {/* Bottom-up hover fill */}
      <animated.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[rgba(255,179,0,0.16)]"
        style={{
          transformOrigin: 'bottom center',
          transform: fillSpring.scaleY.to((y) => `scaleY(${y})`),
        }}
      />

      {/* Four 4px corner squares */}
      <animated.span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-1 w-1 bg-[var(--amber)]"
        style={{ transform: cornerSpring.spread.to((d) => `translate3d(${-d}px, ${-d}px, 0)`) }}
      />
      <animated.span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-1 w-1 bg-[var(--amber)]"
        style={{ transform: cornerSpring.spread.to((d) => `translate3d(${d}px, ${-d}px, 0)`) }}
      />
      <animated.span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-1 w-1 bg-[var(--amber)]"
        style={{ transform: cornerSpring.spread.to((d) => `translate3d(${-d}px, ${d}px, 0)`) }}
      />
      <animated.span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-1 w-1 bg-[var(--amber)]"
        style={{ transform: cornerSpring.spread.to((d) => `translate3d(${d}px, ${d}px, 0)`) }}
      />

      <span className="relative z-10 inline-flex items-center gap-2.5">
        <span>{children}</span>
        {showArrowLoop ? <ArrowLoop hovered={hovered} /> : null}
      </span>
    </animated.button>
  );
};

type Edge = 'top' | 'right' | 'bottom' | 'left';

function getNearestEdge(e: React.PointerEvent<HTMLElement>): Edge {
  const rect = e.currentTarget.getBoundingClientRect();
  const top = Math.abs(e.clientY - rect.top);
  const bottom = Math.abs(rect.bottom - e.clientY);
  const left = Math.abs(e.clientX - rect.left);
  const right = Math.abs(rect.right - e.clientX);
  const min = Math.min(top, bottom, left, right);
  if (min === top) return 'top';
  if (min === right) return 'right';
  if (min === bottom) return 'bottom';
  return 'left';
}

/* DirectionalFill — fill grows from pointer entry edge and retracts toward exit edge (soft spring 120/26) */
export const DirectionalFill: React.FC<{
  children: React.ReactNode;
  active?: boolean;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  role?: string;
  ariaPressed?: boolean;
}> = ({ children, active = false, className = '', onClick, disabled = false, role, ariaPressed }) => {
  const [hovered, setHovered] = useState(false);
  const [edge, setEdge] = useState<Edge>('bottom');
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();

  const handleEnter = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    setEdge(getNearestEdge(e));
    setHovered(true);
  }, []);

  const handleLeave = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    setEdge(getNearestEdge(e));
    setHovered(false);
    setPressed(false);
  }, []);

  const fillSpring = useSpring({
    p: hovered || active ? 1 : 0,
    scale: pressed && !disabled ? 0.96 : 1,
    config: pressed ? { duration: DURATIONS.press * 1000 } : SPRINGS.soft,
    immediate: reduced,
  });

  const clipFromEdge = (p: number) => {
    const rest = (1 - p) * 100;
    if (edge === 'top') return `inset(0 0 ${rest}% 0)`;
    if (edge === 'bottom') return `inset(${rest}% 0 0 0)`;
    if (edge === 'left') return `inset(0 ${rest}% 0 0)`;
    return `inset(0 0 0 ${rest}%)`;
  };

  return (
    <animated.div
      role={role ?? (onClick ? 'button' : undefined)}
      tabIndex={onClick && !disabled ? 0 : undefined}
      aria-pressed={ariaPressed}
      aria-disabled={disabled || undefined}
      onClick={!disabled ? onClick : undefined}
      onKeyDown={(e) => {
        if (!disabled && onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      className={`focus-ring relative overflow-hidden ${disabled ? 'cursor-not-allowed opacity-45' : onClick ? 'cursor-pointer' : ''} ${className}`}
      style={{
        transform: fillSpring.scale.to((s) => `scale(${s})`),
      }}
    >
      <animated.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: active
            ? 'linear-gradient(135deg, rgba(255, 122, 0, 0.24), rgba(196, 20, 14, 0.28))'
            : 'linear-gradient(135deg, rgba(255, 179, 0, 0.16), rgba(255, 42, 18, 0.16))',
          clipPath: fillSpring.p.to(clipFromEdge),
        }}
      />
      <div className="relative z-10 h-full w-full">{children}</div>
    </animated.div>
  );
};

/* PressSquash wrapper */
export const PressSquash: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();

  const spring = useSpring({
    scale: pressed ? 0.96 : 1,
    config: pressed ? { duration: DURATIONS.press * 1000 } : SPRINGS.standard,
    immediate: reduced,
  });

  return (
    <animated.div
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={className}
      style={{
        transform: spring.scale.to((s) => `scale(${s})`),
      }}
    >
      {children}
    </animated.div>
  );
};
