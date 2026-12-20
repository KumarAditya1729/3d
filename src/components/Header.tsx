import React, { useRef, useState } from 'react';
import { animated, useSpring } from '@react-spring/web';
import { COMPANY, NAV_ITEMS } from '../data/incredoo';
import { FiveRingMark } from './ArchitecturalVisuals';
import { InkSweepButton, RollLabel } from '../motion/Controls';
import { MenuSheet } from '../motion/ScrollAndAtmosphere';
import { scrollToTarget } from '../motion/clock';
import { isSoundEnabled, playSelectSound, setSoundEnabled } from '../motion/sound';
import { SPRINGS } from '../motion/springs';
import { useReducedMotion } from '../motion/reducedMotion';

interface HeaderProps {
  activeChapter: number;
  activeSectionId?: string;
  onBookClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeChapter,
  activeSectionId = '',
  onBookClick,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [burgerOrigin, setBurgerOrigin] = useState({ x: 360, y: 36 });
  const burgerRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  const activeNavId = activeSectionId;

  const burgerSpring = useSpring({
    t: menuOpen ? 1 : 0,
    config: SPRINGS.arrowHover,
    immediate: reduced,
  });

  const handleNavClick = (id: string) => {
    playSelectSound();
    scrollToTarget(`#${id}`);
  };

  const toggleSound = () => {
    const next = setSoundEnabled(!soundOn);
    setSoundOn(next);
  };

  const toggleMenu = () => {
    playSelectSound();
    const rect = burgerRef.current?.getBoundingClientRect();
    if (rect) {
      setBurgerOrigin({
        x: Math.round(rect.left + rect.width / 2),
        y: Math.round(rect.top + rect.height / 2),
      });
    }
    setMenuOpen((prev) => !prev);
  };

  const headerBorderTint =
    activeChapter === 4
      ? 'rgba(230, 184, 92, 0.34)'
      : activeChapter === 1 || activeChapter === 2
      ? 'rgba(230, 184, 92, 0.24)'
      : 'rgba(230, 184, 92, 0.16)';

  return (
    <>
      <header data-site-header className="fixed left-0 right-0 top-0 z-[100] px-4 py-3 md:px-8">
        <div
          className="mx-auto flex max-w-[92rem] items-center justify-between gap-4 rounded-full px-4 py-2 backdrop-blur-xl transition-colors duration-[250ms] md:px-6"
          style={{
            background: 'rgba(8, 10, 15, 0.72)',
            border: `1px solid ${headerBorderTint}`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 16px 40px -18px rgba(0,0,0,0.8)',
          }}
        >
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => {
              playSelectSound();
              scrollToTarget('#experience');
            }}
            className="focus-ring flex cursor-pointer items-center gap-2.5 rounded-full py-1 pr-2 text-left"
          >
            <FiveRingMark className="h-5 w-10 shrink-0" />
            <span className="font-display text-sm font-semibold tracking-[0.14em] text-white md:text-[15px]">
              {COMPANY.brand}
            </span>
          </button>

          {/* Desktop Anchor Navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-0.5 xl:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNavId === item.id;
              const isHovered = hoveredId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`focus-ring relative cursor-pointer rounded-full px-3 py-2 text-xs font-medium tracking-wide transition-colors duration-200 ${
                    isActive ? 'text-[var(--amber)]' : 'text-white/80 hover:text-white'
                  }`}
                >
                  <RollLabel text={item.label} active={isHovered || isActive} />
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-[var(--amber)] shadow-[0_0_8px_var(--amber)]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Right Audio Toggle + CTA + Mobile Burger */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Mute UI audio' : 'Enable subtle UI audio'}
              title={soundOn ? 'Audio On' : 'Audio Off'}
              className={`focus-ring hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors sm:inline-flex ${
                soundOn
                  ? 'border-[var(--amber)]/60 bg-[rgba(230,184,92,0.16)] text-[var(--amber)]'
                  : 'border-white/15 bg-black/40 text-white/65 hover:text-white'
              }`}
            >
              {soundOn ? (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
            </button>

            <InkSweepButton
              label="Book"
              variant="amber"
              onClick={() => {
                playSelectSound();
                onBookClick();
              }}
              className="hidden !px-4 !py-2 !text-xs sm:inline-flex"
            />

            <button
              ref={burgerRef}
              type="button"
              onClick={toggleMenu}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="focus-ring relative flex h-10 w-10 cursor-pointer flex-col items-center justify-center rounded-full border border-[var(--line)] bg-[rgba(12,15,22,0.8)] xl:hidden"
            >
              <animated.span
                className="block h-[1.5px] w-4 rounded-full bg-white"
                style={{
                  transform: burgerSpring.t.to(
                    (t) => `translateY(${3 - 3 * t}px) rotate(${45 * t}deg)`
                  ),
                }}
              />
              <animated.span
                className="block h-[1.5px] w-4 rounded-full bg-[var(--amber)]"
                style={{
                  transform: burgerSpring.t.to(
                    (t) => `translateY(${-3 + 3 * t}px) rotate(${-45 * t}deg)`
                  ),
                }}
              />
            </button>
          </div>
        </div>
      </header>

      <MenuSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        origin={burgerOrigin}
        items={NAV_ITEMS}
        onBookClick={onBookClick}
      />
    </>
  );
};
