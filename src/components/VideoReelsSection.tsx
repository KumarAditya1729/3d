import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VIDEO_REELS, VideoReelItem } from '../data/incredoo';
import { Sonar } from '../motion/NumbersAndLines';
import { playSelectSound } from '../motion/sound';

const CATEGORIES = ['All', 'Living', 'Residences', 'Towers', 'Model'] as const;
type ReelFilter = (typeof CATEGORIES)[number];

const AutoPlayReelCard: React.FC<{
  reel: VideoReelItem;
  onOpen: (reel: VideoReelItem) => void;
}> = ({ reel, onOpen }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            void vid.play().catch(() => {});
          } else {
            vid.pause();
          }
        });
      },
      { threshold: 0.35 }
    );
    obs.observe(vid);
    return () => obs.disconnect();
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        playSelectSound();
        onOpen(reel);
      }}
      data-cursor="media"
      className="focus-ring glass-surface group relative flex flex-col overflow-hidden p-2.5 text-left transition-colors hover:border-[var(--amber)]/55"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-[18px] bg-black">
        <video
          ref={videoRef}
          src={reel.videoUrl}
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25"
        />
        <span className="font-mono-label absolute left-3 top-3 rounded-full border border-white/20 bg-black/70 px-2.5 py-0.5 text-[10px] text-[var(--amber)] backdrop-blur-md">
          {reel.code}
        </span>
        <span className="font-mono-label absolute right-3 top-3 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[9px] text-white/70 backdrop-blur-md">
          HD LOOP
        </span>
        <span className="font-mono-label absolute bottom-3 right-3 rounded-full bg-black/75 px-2.5 py-1 text-[10px] text-white/90 backdrop-blur-md group-hover:bg-[var(--amber)] group-hover:text-[#080706]">
          EXPAND ↗
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-3">
        <h3 className="font-display text-base font-semibold text-white">{reel.title}</h3>
        <span className="font-mono-label text-[10px] text-[var(--amber)]">{reel.category}</span>
      </div>
    </button>
  );
};

export const VideoReelsSection: React.FC = () => {
  const [filter, setFilter] = useState<ReelFilter>('All');
  const [activeReel, setActiveReel] = useState<VideoReelItem | null>(null);

  useEffect(() => {
    if (!activeReel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveReel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeReel]);

  const visibleReels = useMemo(
    () => (filter === 'All' ? VIDEO_REELS : VIDEO_REELS.filter((r) => r.category === filter)),
    [filter]
  );

  return (
    <section
      id="reels"
      data-chapter="3"
      data-ground="#070708"
      className="relative bg-[#070708]"
    >
      <div className="mx-auto max-w-[92rem] px-5 py-16 md:px-10 lg:px-14 lg:py-24">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-mono-label text-[11px] text-[var(--amber)]">
            <Sonar size={6} color="var(--cyan)" />
            <span>HD ARCHITECTURAL MOTION ARCHIVE</span>
          </div>
          <h2 className="section-title text-white">
            Homes &amp;{' '}
            <span className="font-serif-editorial font-normal italic text-[var(--cyan)]">
              Motion Reels
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  playSelectSound();
                  setFilter(cat);
                }}
                className={`focus-ring cursor-pointer rounded-full px-3.5 py-1.5 font-mono-label text-[10px] transition-colors ${
                  active
                    ? 'bg-[var(--amber)] font-semibold text-[#080706]'
                    : 'border border-[var(--line)] bg-black/40 text-white/75 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleReels.map((reel) => (
          <AutoPlayReelCard key={reel.id} reel={reel} onOpen={setActiveReel} />
        ))}
      </div>

      {activeReel ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeReel.title}
          onClick={() => setActiveReel(null)}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-surface relative w-full max-w-5xl overflow-hidden p-3"
          >
            <div className="mb-2.5 flex items-center justify-between px-2">
              <div>
                <span className="font-mono-label text-[10px] text-[var(--cyan)]">
                  {activeReel.code} · {activeReel.credit}
                </span>
                <h3 className="font-display text-lg font-semibold text-white">
                  {activeReel.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveReel(null)}
                className="focus-ring cursor-pointer rounded-full border border-white/25 px-3.5 py-1 font-mono-label text-xs text-white hover:border-[var(--amber)] hover:text-[var(--amber)]"
              >
                Close ✕
              </button>
            </div>
            <video
              src={activeReel.videoUrl}
              controls
              autoPlay
              loop
              playsInline
              className="aspect-video w-full rounded-2xl bg-black object-cover"
            />
          </div>
        </div>
      ) : null}
      </div>
    </section>
  );
};
