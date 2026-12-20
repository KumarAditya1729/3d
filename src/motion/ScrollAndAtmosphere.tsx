import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animated, useSpring, useSprings } from '@react-spring/web';
import { gsap, ScrollTrigger } from './gsap';
import { SPRINGS } from './springs';
import { useReducedMotion } from './reducedMotion';
import { scrollToTarget, startLenis, stopLenis } from './clock';

/* Handoff — scrubbed & reversible: wrapper translates +48px->0->-48px. Opacity applied ONLY to .handoff-text / .handoff-media blocks (never an ancestor of frosted panels) */
export const Handoff: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      // Translate content wrapper from +48px (bottom->center) to 0 to -48px (center->top)
      gsap.fromTo(
        el,
        { y: 48 },
        {
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'top center',
            scrub: 0.6,
          },
        }
      );

      gsap.fromTo(
        el,
        { y: 0 },
        {
          y: -48,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: el,
            start: 'bottom center',
            end: 'bottom top',
            scrub: 0.6,
          },
        }
      );

      // Apply opacity only to text/media blocks that do not contain frosted panels
      const targets = el.querySelectorAll<HTMLElement>('.handoff-text, .handoff-media');
      targets.forEach((node) => {
        if (node.querySelector('.glass-surface, .glass-surface-tight')) return;

        gsap.fromTo(
          node,
          { opacity: 0.6 },
          {
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'top center',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          node,
          { opacity: 1 },
          {
            opacity: 0.25,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: el,
              start: 'bottom center',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      });
    }, wrapRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={wrapRef} className={className}>
      {children}
    </div>
  );
};

export interface GroundState {
  activeChapter: number;
  activeGround: string;
  activeSectionId: string;
}

const TRACKED_NAV_SECTIONS = [
  'experience',
  'building-3d',
  'reels',
  'projects',
  'footprint',
  'contact',
];

/* Ground midline tracker — detects which section with data-chapter / data-ground owns the viewport midline */
export function useGroundTracker(): GroundState {
  const [state, setState] = useState<GroundState>({
    activeChapter: 0,
    activeGround: '#070203',
    activeSectionId: '',
  });

  useEffect(() => {
    const update = () => {
      const midY = window.innerHeight * 0.5;
      const sections = document.querySelectorAll<HTMLElement>('[data-chapter]');
      let chosenChapter = 0;
      let chosenGround = '#070203';

      sections.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= midY && rect.bottom >= midY) {
          chosenChapter = Number(sec.dataset.chapter || 0);
          chosenGround = sec.dataset.ground || '#070203';
        }
      });

      let chosenSectionId = '';
      for (const id of TRACKED_NAV_SECTIONS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= midY && rect.bottom >= midY) {
          chosenSectionId = id;
        }
      }

      setState((prev) =>
        prev.activeChapter === chosenChapter &&
        prev.activeGround === chosenGround &&
        prev.activeSectionId === chosenSectionId
          ? prev
          : {
              activeChapter: chosenChapter,
              activeGround: chosenGround,
              activeSectionId: chosenSectionId,
            }
      );
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    ScrollTrigger.addEventListener('refresh', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      ScrollTrigger.removeEventListener('refresh', update);
    };
  }, []);

  return state;
}

/* GroundBackdrop — fixed full-screen ground layer beneath the shader, sprung on ground spring 90/26 */
export const GroundBackdrop: React.FC<{ color: string }> = ({ color }) => {
  const reduced = useReducedMotion();
  const spring = useSpring({
    backgroundColor: color,
    config: SPRINGS.ground,
    immediate: reduced,
  });

  if (typeof document === 'undefined') return null;

  return createPortal(
    <animated.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-20"
      style={{ backgroundColor: spring.backgroundColor }}
    />,
    document.body
  );
};

/* ColorCut — section enters as clip-path polygon with 6-deg leading edge, scrubbed bottom -> 35% top, clears clip-path once full */
export const ColorCut: React.FC<{
  children: React.ReactNode;
  className?: string;
  background?: string;
  id?: string;
  chapter?: number;
  ground?: string;
}> = ({
  children,
  className = '',
  background = 'linear-gradient(180deg, rgba(18, 4, 4, 0.92), rgba(7, 2, 3, 0.96))',
  id,
  chapter,
  ground,
}) => {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.style.clipPath = 'none';
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          clipPath: 'polygon(0 94%, 100% 100%, 100% 100%, 0 100%)',
        },
        {
          clipPath: 'polygon(0 0%, 100% 0%, 100% 100%, 0% 100%)',
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'top 35%',
            scrub: 0.6,
            onLeave: () => {
              el.style.clipPath = 'none';
            },
          },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      ref={ref}
      id={id}
      data-chapter={chapter}
      data-ground={ground}
      className={className}
      style={{ background }}
    >
      {children}
    </section>
  );
};

/* Grain — 7% opacity overlay blend, portal on document.body, 200px feTurbulence tile jumping 8 offsets 41px apart every 100ms via gsap.ticker */
export const Grain: React.FC = () => {
  const tileRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = tileRef.current;
    if (!el || reduced) return;

    let lastStep = -1;
    const onTick = (time: number) => {
      if (document.hidden) return;
      const step = Math.floor(time / 0.1) % 8; // every 100ms across 8 offsets
      if (step !== lastStep) {
        lastStep = step;
        const ox = (step * 41) % 200;
        const oy = ((step * 3) % 8) * 41 % 200;
        el.style.transform = `translate3d(-${ox}px, -${oy}px, 0)`;
      }
    };

    gsap.ticker.add(onTick);
    return () => {
      gsap.ticker.remove(onTick);
    };
  }, [reduced]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80] overflow-hidden opacity-[0.07]"
      style={{ mixBlendMode: 'overlay' }}
    >
      <div
        ref={tileRef}
        className="absolute -left-[220px] -top-[220px] h-[calc(100vh+440px)] w-[calc(100vw+440px)]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '200px 200px',
        }}
      />
    </div>,
    document.body
  );
};

/* MenuSheet — mobile menu (<1024px) rendered in portal, circle clip-path flood, 140+55*i rows, hairline draw with 5px glowing dot, Lenis lock */
export const MenuSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  origin: { x: number; y: number };
  items: ReadonlyArray<{ id: string; label: string }>;
  onBookClick: () => void;
}> = ({ open, onClose, origin, items, onBookClick }) => {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      stopLenis();
    } else {
      startLenis();
    }
  }, [open]);

  const panelSpring = useSpring({
    radius: open ? 150 : 0,
    opacity: open ? 1 : 0,
    config: open ? SPRINGS.menuOpen : SPRINGS.menuClose,
    immediate: reduced,
    onRest: () => {
      if (!open) setMounted(false);
    },
  });

  const rowSprings = useSprings(
    items.length,
    items.map((_, i) => ({
      y: open ? 0 : 110,
      lineScale: open ? 1 : 0,
      delay: reduced
        ? 0
        : open
        ? 140 + i * 55
        : (items.length - 1 - i) * 25,
      config: SPRINGS.menuRow,
      immediate: reduced,
    }))
  );

  const handleLinkClick = (id: string) => {
    onClose();
    startLenis();
    gsap.delayedCall(reduced ? 0 : 0.26, () => {
      scrollToTarget(`#${id}`);
    });
  };

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <animated.div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Navigation"
      className="fixed inset-0 z-[120] flex flex-col justify-between bg-[#080706]/96 px-6 pb-10 pt-24 backdrop-blur-2xl xl:hidden"
      style={{
        opacity: panelSpring.opacity,
        clipPath: panelSpring.radius.to(
          (r) => `circle(${r}% at ${origin.x}px ${origin.y}px)`
        ),
      }}
    >
      <nav className="flex flex-col gap-3">
        {items.map((item, i) => (
          <div key={item.id} className="py-2">
            <div className="overflow-hidden">
              <animated.button
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className="focus-ring font-display flex w-full items-center justify-between text-left text-3xl font-medium tracking-tight text-white hover:text-[var(--amber)]"
                style={{
                  transform: rowSprings[i].y.to((y) => `translate3d(0, ${y}%, 0)`),
                }}
              >
                <span>{item.label}</span>
                <span className="font-mono-label text-xs text-[var(--amber)]">
                  0{i + 1}
                </span>
              </animated.button>
            </div>
            {/* Hairline drawing from left with 5px glowing tip dot */}
            <div className="relative mt-2 h-[1px] w-full bg-[rgba(255,255,255,0.1)]">
              <animated.div
                className="relative h-full w-full bg-gradient-to-r from-[#a67c46] to-[var(--amber)]"
                style={{
                  transformOrigin: 'left center',
                  transform: rowSprings[i].lineScale.to((s) => `scaleX(${s})`),
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute -right-[2.5px] -top-[2px] h-[5px] w-[5px] rounded-full bg-[var(--amber)] shadow-[0_0_8px_#e6b85c]"
                />
              </animated.div>
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-[var(--line)] pt-6">
        <p className="font-mono-label text-xs text-white/65">
          1222, NAPIER TOWN · GOLE BAZAR, JABALPUR
        </p>
        <button
          type="button"
          onClick={() => {
            onClose();
            startLenis();
            gsap.delayedCall(reduced ? 0 : 0.26, onBookClick);
          }}
          className="focus-ring w-full rounded-full bg-[var(--amber)] py-3.5 text-center text-sm font-semibold text-[#080706]"
        >
          Schedule a Free Consultation
        </button>
      </div>
    </animated.div>,
    document.body
  );
};

/* Accordion — measured height from 0 on 120/14 while fading in, "+" turns 45deg to "×" on 210/20, row tints 3.5% on hover */
export const AccordionItem: React.FC<{
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}> = ({ question, answer, isOpen, onToggle }) => {
  const reduced = useReducedMotion();
  const contentRef = useRef<HTMLDivElement>(null);
  const [measuredHeight, setMeasuredHeight] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const update = () => setMeasuredHeight(el.scrollHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [answer]);

  const bodySpring = useSpring({
    height: isOpen ? measuredHeight : 0,
    opacity: isOpen ? 1 : 0,
    config: SPRINGS.accordionHeight,
    immediate: reduced,
  });

  const iconSpring = useSpring({
    rotate: isOpen ? 45 : 0,
    config: SPRINGS.accordionIcon,
    immediate: reduced,
  });

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="border-b border-[var(--line)] transition-colors duration-200"
      style={{
        backgroundColor: hovered ? 'rgba(255, 255, 255, 0.035)' : 'transparent',
      }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="focus-ring flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-5 text-left"
      >
        <span className="font-display text-lg font-medium text-white md:text-xl">
          {question}
        </span>
        <animated.span
          aria-hidden="true"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-lg font-light text-[var(--amber)]"
          style={{
            transform: iconSpring.rotate.to((deg) => `rotate(${deg}deg)`),
          }}
        >
          +
        </animated.span>
      </button>

      <animated.div
        style={{
          height: bodySpring.height,
          opacity: bodySpring.opacity,
          overflow: 'hidden',
        }}
      >
        <div ref={contentRef} className="px-4 pb-6 text-sm leading-relaxed text-white/75 md:text-base">
          {answer}
        </div>
      </animated.div>
    </div>
  );
};
