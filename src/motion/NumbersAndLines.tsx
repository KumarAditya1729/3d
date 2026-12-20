import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { animated, useSpring, useSprings } from '@react-spring/web';
import { gsap, ScrollTrigger } from './gsap';
import { SPRINGS } from './springs';
import { useReducedMotion } from './reducedMotion';
import { useAmbient } from './clock';

/* 1. Odometer — 0-9 vertical reels in 1em box, clamped chart spring 390/27, 56ms left-to-right, drops from 1.25rem & blur(0.5rem) while rolling */
export const Odometer: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
  padDigits?: number;
  className?: string;
  immediate?: boolean;
}> = ({ value, prefix = '', suffix = '', padDigits = 0, className = '', immediate = false }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(immediate || reduced);
  const [settled, setSettled] = useState(reduced);

  const formatted = useMemo(() => {
    const absStr = Math.round(Math.abs(value)).toString();
    return padDigits > 0 ? absStr.padStart(padDigits, '0') : absStr;
  }, [value, padDigits]);

  const digits = useMemo(() => Array.from(formatted).map((ch) => Number(ch)), [formatted]);

  useEffect(() => {
    if (immediate || reduced) {
      setActive(true);
      if (reduced) setSettled(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      once: true,
      onEnter: () => setActive(true),
    });
    return () => st.kill();
  }, [immediate, reduced]);

  const blockSpring = useSpring({
    from: { yRem: 1.25, blurRem: 0.5 },
    to: {
      yRem: active ? 0 : 1.25,
      blurRem: active ? 0 : 0.5,
    },
    config: SPRINGS.chartClamped,
    immediate: reduced,
    onRest: () => {
      if (active) setSettled(true);
    },
  });

  const reelSprings = useSprings(
    digits.length,
    digits.map((digit, idx) => ({
      from: { pos: 0 },
      to: { pos: active ? digit : 0 },
      delay: active && !reduced ? idx * 56 : 0,
      config: SPRINGS.chartClamped,
      immediate: reduced,
    }))
  );

  return (
    <span ref={ref} className={`relative inline-flex items-baseline tabular-nums ${className}`}>
      {/* Invisible final copy reserves width */}
      <span className="invisible select-none" aria-hidden="true">
        {prefix}
        {formatted}
        {suffix}
      </span>

      <span className="absolute inset-0 inline-flex items-baseline">
        {prefix ? <span className="shrink-0">{prefix}</span> : null}

        {reduced ? (
          <span>{formatted}</span>
        ) : (
          <animated.span
            className="inline-flex items-baseline"
            style={{
              transform: blockSpring.yRem.to((y) => (settled ? 'none' : `translate3d(0, ${y}rem, 0)`)),
              filter: blockSpring.blurRem.to((b) =>
                settled || b < 0.02 ? 'none' : `blur(${b}rem)`
              ),
            }}
          >
            {digits.map((digit, idx) => (
              <span
                key={`${idx}-${digits.length}`}
                className="relative inline-block h-[1em] overflow-hidden align-baseline leading-none"
                style={{ width: '0.64em' }}
                aria-hidden="true"
              >
                <animated.span
                  className="flex flex-col items-center leading-none"
                  style={{
                    transform: reelSprings[idx].pos.to((p) => `translate3d(0, -${p * 10}%, 0)`),
                  }}
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span
                      key={n}
                      className="flex h-[1em] w-full items-center justify-center leading-none"
                    >
                      {n}
                    </span>
                  ))}
                </animated.span>
                <span className="sr-only">{digit}</span>
              </span>
            ))}
          </animated.span>
        )}

        {suffix ? <span className="shrink-0">{suffix}</span> : null}
      </span>
    </span>
  );
};

/* 2. DrawLine — SVG stroke DrawSVG over 600-900ms (rule ease), 5px glowing dot rides leading edge and fades */
export const DrawLine: React.FC<{
  d: string;
  viewBox: string;
  className?: string;
  stroke?: string;
  strokeWidth?: number;
  duration?: number;
  immediate?: boolean;
  strokeDasharray?: string;
}> = ({
  d,
  viewBox,
  className = '',
  stroke = 'rgba(255, 179, 0, 0.72)',
  strokeWidth = 1.5,
  duration = 0.75,
  immediate = false,
  strokeDasharray,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const svg = svgRef.current;
    const path = pathRef.current;
    const dot = dotRef.current;
    if (!svg || !path || !dot) return;

    if (reduced) {
      gsap.set(path, { drawSVG: '100%' });
      gsap.set(dot, { opacity: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(path, { drawSVG: '0%' });
      gsap.set(dot, { opacity: 0 });

      const tl = gsap.timeline({
        ...(immediate
          ? {}
          : {
              scrollTrigger: {
                trigger: svg,
                start: 'top 80%',
                once: true,
              },
            }),
      });

      tl.to(dot, { opacity: 1, duration: 0.08 }, 0)
        .to(path, { drawSVG: '100%', duration, ease: 'rule' }, 0)
        .to(
          dot,
          {
            motionPath: {
              path,
              align: path,
              alignOrigin: [0.5, 0.5],
            },
            duration,
            ease: 'rule',
          },
          0
        )
        .to(dot, { opacity: 0, duration: 0.22, ease: 'power2.in' }, Math.max(0.1, duration - 0.14));
    }, svgRef);

    return () => ctx.revert();
  }, [d, duration, immediate, reduced]);

  return (
    <svg ref={svgRef} viewBox={viewBox} fill="none" className={`overflow-visible ${className}`}>
      <path
        ref={pathRef}
        d={d}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        strokeLinecap="round"
      />
      <circle
        ref={dotRef}
        r={2.5}
        fill="#e6b85c"
        style={{ filter: 'drop-shadow(0 0 6px #c99a49)' }}
      />
    </svg>
  );
};

/* 3. Current — 16px gradient packet travels an SVG path by arc length (720ms, sine.inOut), port halo flashes scale 1->2.4 over 416ms */
export const Current: React.FC<{
  d: string;
  viewBox: string;
  endX: number;
  endY: number;
  className?: string;
  repeatDelay?: number;
}> = ({ d, viewBox, endX, endY, className = '', repeatDelay = 2.6 }) => {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const packetRef = useRef<SVGGElement>(null);
  const haloRef = useRef<SVGCircleElement>(null);

  useAmbient(
    svgRef,
    () => {
      const path = pathRef.current;
      const packet = packetRef.current;
      const halo = haloRef.current;
      if (!path || !packet || !halo) return null;

      gsap.set(packet, { opacity: 0 });
      gsap.set(halo, { scale: 1, opacity: 0, transformOrigin: 'center center' });

      const tl = gsap.timeline({ repeat: -1, repeatDelay });
      tl.set(packet, { opacity: 1 })
        .to(packet, {
          motionPath: {
            path,
            align: path,
            alignOrigin: [0.5, 0.5],
            autoRotate: true,
          },
          duration: 0.72,
          ease: 'sine.inOut',
        })
        .set(packet, { opacity: 0 })
        .fromTo(
          halo,
          { scale: 1, opacity: 0.85 },
          { scale: 2.4, opacity: 0, duration: 0.416, ease: 'glide' },
          '-=0.05'
        );

      return tl;
    },
    [d, endX, endY, repeatDelay]
  );

  return (
    <svg ref={svgRef} viewBox={viewBox} fill="none" className={`overflow-visible ${className}`}>
      <defs>
        <linearGradient id={`cur-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(201, 154, 73, 0)" />
          <stop offset="55%" stopColor="#c99a49" />
          <stop offset="100%" stopColor="#e6b85c" />
        </linearGradient>
      </defs>
      <path ref={pathRef} d={d} stroke="rgba(255, 255, 255, 0.12)" strokeWidth={1.2} />
      <g ref={packetRef}>
        <rect x={-8} y={-2} width={16} height={4} rx={2} fill={`url(#cur-${uid})`} />
      </g>
      <circle
        ref={haloRef}
        cx={endX}
        cy={endY}
        r={5}
        stroke="#e6b85c"
        strokeWidth={1.5}
        fill="none"
      />
    </svg>
  );
};

/* 4. Sonar — dot breathes 1 -> 1.35 -> 1 (600ms steps) and emits halo ring every 1800ms (scale 1 -> 3, opacity 0.8 -> 0) */
export const Sonar: React.FC<{
  className?: string;
  color?: string;
  size?: number;
}> = ({ className = '', color = 'var(--amber)', size = 8 }) => {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);

  useAmbient(wrapRef, () => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return null;

    const tl = gsap.timeline({ repeat: -1 });
    // 1800ms total cycle: dot breathes 600ms steps + halo emits 1->3 over 1200ms
    tl.to(dot, { scale: 1.35, duration: 0.6, ease: 'steps(3)' }, 0)
      .to(dot, { scale: 1, duration: 0.6, ease: 'steps(3)' }, 0.6)
      .fromTo(
        ring,
        { scale: 1, opacity: 0.8 },
        { scale: 3, opacity: 0, duration: 1.25, ease: 'glide' },
        0
      )
      .to({}, { duration: 0.55 }, 1.25);

    return tl;
  });

  return (
    <span
      ref={wrapRef}
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        ref={ringRef}
        className="absolute inset-0 rounded-full"
        style={{ border: `1.5px solid ${color}`, opacity: 0 }}
      />
      <span
        ref={dotRef}
        className="relative block h-full w-full rounded-full"
        style={{
          backgroundColor: color,
          boxShadow: `0 0 10px ${color}`,
        }}
      />
    </span>
  );
};
