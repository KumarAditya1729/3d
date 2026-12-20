import React from 'react';
import { NAV_ITEMS } from '../data/incredoo';
import { scrollToTarget } from '../motion/clock';
import { playSelectSound } from '../motion/sound';

interface ExperienceRailProps {
  activeSectionId: string;
}

const RAIL_STOPS = [
  { id: 'experience', code: '01', label: 'Studio' },
  { id: 'building-3d', code: '02', label: '10-Story' },
  { id: 'reels', code: '03', label: 'Reels' },
  { id: 'projects', code: '04', label: 'Work' },
  { id: 'footprint', code: '05', label: 'Cities' },
  { id: 'contact', code: '06', label: 'Contact' },
];

export const ExperienceRail: React.FC<ExperienceRailProps> = ({ activeSectionId }) => {
  const currentId =
    activeSectionId ||
    (NAV_ITEMS.some((n) => n.id === activeSectionId) ? activeSectionId : 'experience');

  // Avoid duplicating nav/controls over unobstructed Studio Tour and 10-Story Explorer
  if (currentId === 'experience' || currentId === 'building-3d') return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex justify-center px-3 md:bottom-5">
      <nav
        aria-label="Experience Centre Chapters"
        className="hud-pill pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1.5 no-scrollbar"
      >
        {RAIL_STOPS.map((stop) => {
          const isActive = currentId === stop.id;

          return (
            <button
              key={stop.id}
              type="button"
              onClick={() => {
                playSelectSound();
                scrollToTarget(`#${stop.id}`);
              }}
              className={`focus-ring flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-label text-[10px] transition-all ${
                isActive
                  ? 'bg-[var(--amber)] font-semibold text-[#050608] shadow-[0_0_16px_rgba(245,183,73,0.45)]'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className={isActive ? 'text-[#050608]/75' : 'text-white/40'}>{stop.code}</span>
              <span>{stop.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
