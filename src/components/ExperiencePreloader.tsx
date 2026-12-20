import React, { useEffect, useState } from 'react';
import { FiveRingMark } from './ArchitecturalVisuals';
import { useReducedMotion } from '../motion/reducedMotion';

interface ExperiencePreloaderProps {
  assetsReady: boolean;
}

export const ExperiencePreloader: React.FC<ExperiencePreloaderProps> = ({ assetsReady }) => {
  const reduced = useReducedMotion();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (reduced) {
      setDismissed(true);
      return;
    }
    const minDelay = window.setTimeout(() => {
      setDismissed(true);
    }, assetsReady ? 650 : 1450);

    return () => window.clearTimeout(minDelay);
  }, [assetsReady, reduced]);

  if (dismissed) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#060607] px-6 transition-opacity duration-700 ${
        assetsReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-5 text-center">
        <FiveRingMark className="h-10 w-20" />
        <div className="space-y-1.5">
          <p className="font-serif-editorial text-3xl italic tracking-wide text-white md:text-4xl">
            Incredoo
          </p>
          <p className="font-mono-label text-[10px] tracking-[0.22em] text-[var(--amber)]">
            {assetsReady ? 'ENTERING STUDIO' : 'PREPARING MATERIALS & SCANS'}
          </p>
        </div>
        <div className="h-[1.5px] w-56 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8b6747] via-[var(--amber)] to-[#f8efe2] transition-all duration-700 ease-out"
            style={{ width: assetsReady ? '100%' : '62%' }}
          />
        </div>
      </div>
    </div>
  );
};
