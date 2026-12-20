import React, { useEffect, useRef, useState } from 'react';
import { GALLERY_STAGES } from '../data/incredoo';
import { scrollToTarget } from '../motion/clock';
import { gsap, ScrollTrigger } from '../motion/gsap';
import { playBifrostSound, playSelectSound, playTransitionSound } from '../motion/sound';
import { useReducedMotion } from '../motion/reducedMotion';
import { useWorldController } from './three/worldContext';
import {
  JABALPUR_EXHIBITS,
  JABALPUR_FILTER_TABS,
  JabalpurExhibit,
  JabalpurFilterCategory,
} from './three/jabalpurExperience';

interface ExperienceGalleryProps {
  onOpenTower3D: () => void;
  onBookClick: () => void;
}

function getStageIndex(progress: number): number {
  if (progress < 0.13) return 0;
  if (progress < 0.31) return 1;
  if (progress < 0.52) return 2;
  if (progress < 0.77) return 3;
  return 4;
}

// Smooth architectural cinema timing across Phases 01 -> 05 (each room holds briefly, then glides cleanly)
const FILM_WAYPOINTS: Array<{ t: number; p: number }> = [
  { t: 0.0, p: 0.0 },
  { t: 2.0, p: 0.0 },     // Hold Stage 01 Reception
  { t: 5.5, p: 0.197 },   // Glide into Stage 02 Jabalpur
  { t: 7.5, p: 0.197 },   // Hold Stage 02
  { t: 11.2, p: 0.394 },  // Glide into Stage 03 Scale Model
  { t: 13.2, p: 0.394 },  // Hold Stage 03
  { t: 16.8, p: 0.629 },  // Glide into Stage 04 Living Suite
  { t: 19.0, p: 0.629 },  // Hold Stage 04
  { t: 22.6, p: 0.866 },  // Glide into Stage 05 Sky Pavilion
  { t: 24.0, p: 0.888 },  // Ready at Bifrost Iris
];

function sampleFilmProgress(elapsedSec: number): number {
  if (elapsedSec <= 0) return 0;
  for (let i = 0; i < FILM_WAYPOINTS.length - 1; i++) {
    const a = FILM_WAYPOINTS[i];
    const b = FILM_WAYPOINTS[i + 1];
    if (elapsedSec <= b.t) {
      const u = (elapsedSec - a.t) / Math.max(0.001, b.t - a.t);
      const smooth = u * u * (3 - 2 * u);
      return a.p + (b.p - a.p) * smooth;
    }
  }
  return FILM_WAYPOINTS[FILM_WAYPOINTS.length - 1].p;
}

export const ExperienceGallery: React.FC<ExperienceGalleryProps> = ({
  onOpenTower3D,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const bifrostTweenRef = useRef<gsap.core.Tween | null>(null);
  const world = useWorldController();
  const reduced = useReducedMotion();
  const lastStageRef = useRef(0);
  const [listOpen, setListOpen] = useState(false);
  const [filmPlaying, setFilmPlaying] = useState<boolean>(() => !reduced);
  const filmPlayingRef = useRef<boolean>(filmPlaying);
  const filmElapsedRef = useRef<number>(0);
  filmPlayingRef.current = filmPlaying;

  useEffect(() => {
    return () => {
      bifrostTweenRef.current?.kill();
    };
  }, []);

  const selectedFrom3D: JabalpurExhibit | null = world.jabalpurFocusId
    ? JABALPUR_EXHIBITS.find((ex) => ex.id === world.jabalpurFocusId) ?? null
    : null;
  const activeFilter: JabalpurFilterCategory = world.jabalpurCategory;
  const filteredExhibits =
    activeFilter === 'all'
      ? JABALPUR_EXHIBITS
      : JABALPUR_EXHIBITS.filter((ex) => ex.tags.includes(activeFilter));

  const launchGalaxyPortal = () => {
    setFilmPlaying(false);
    filmPlayingRef.current = false;
    bifrostTweenRef.current?.kill();
    playBifrostSound();
    playTransitionSound();
    const el = trackRef.current;
    if (!el || reduced) {
      onOpenTower3D();
      return;
    }
    world.setNavMode('guided');
    world.recenterGalleryCamera();
    const rect = el.getBoundingClientRect();
    const docTop = rect.top + window.scrollY;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const startY = Math.max(window.scrollY, docTop + 0.888 * scrollable);
    const endY = docTop + scrollable;
    if (window.scrollY < startY - 40) {
      window.scrollTo({ top: startY, behavior: 'auto' });
    }
    const proxy = { y: startY };
    bifrostTweenRef.current = gsap.to(proxy, {
      y: endY,
      duration: 2.15,
      ease: 'power2.in',
      onUpdate: () => {
        window.scrollTo({ top: proxy.y, behavior: 'auto' });
      },
      onComplete: () => {
        bifrostTweenRef.current = null;
        scrollToTarget('#building-3d');
      },
    });
  };

  // Manual ScrollTrigger scrubs gallery cleanly whenever Auto Film is paused
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        if (filmPlayingRef.current && self.progress > 0.01) {
          // User scrolled manually -> hand over immediate control without jump
          filmPlayingRef.current = false;
          setFilmPlaying(false);
        }
        if (!filmPlayingRef.current) {
          world.setGalleryProgress(self.progress);
          const idx = getStageIndex(self.progress);
          if (idx !== lastStageRef.current) {
            lastStageRef.current = idx;
            playTransitionSound();
          }
        }
      },
    });

    return () => st.kill();
  }, [world]);

  // Auto-playing 5-Phase Architectural Film on startup -> automatically triggers Bifrost into #building-3d
  useEffect(() => {
    if (!filmPlaying || reduced) return;
    if (window.scrollY > window.innerHeight * 0.45) {
      filmPlayingRef.current = false;
      setFilmPlaying(false);
      return;
    }
    let rafId = 0;
    let prev = performance.now();

    const step = (now: number) => {
      if (!filmPlayingRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      filmElapsedRef.current += dt;

      const totalT = FILM_WAYPOINTS[FILM_WAYPOINTS.length - 1].t;
      const p = sampleFilmProgress(filmElapsedRef.current);
      world.setGalleryProgress(p);

      const idx = getStageIndex(p);
      if (idx !== lastStageRef.current) {
        lastStageRef.current = idx;
        playTransitionSound();
      }

      if (filmElapsedRef.current >= totalT) {
        launchGalaxyPortal();
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    const delayId = window.setTimeout(() => {
      prev = performance.now();
      rafId = requestAnimationFrame(step);
    }, 850);

    return () => {
      window.clearTimeout(delayId);
      cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filmPlaying, reduced]);

  const progress = world.galleryProgress;
  const stageIdx = getStageIndex(progress);
  const stage = GALLERY_STAGES[stageIdx] ?? GALLERY_STAGES[0];
  const inGalaxyWarp = progress >= 0.88;

  const stopFilm = () => {
    if (filmPlayingRef.current) {
      filmPlayingRef.current = false;
      setFilmPlaying(false);
    }
  };

  const jumpToStageProgress = (targetP: number) => {
    stopFilm();
    bifrostTweenRef.current?.kill();
    playSelectSound();
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = rect.top + window.scrollY;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: docTop + targetP * scrollable,
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  const handleDragDown = (e: React.PointerEvent<HTMLDivElement>) => {
    bifrostTweenRef.current?.kill();
    if ((e.target as HTMLElement).closest('button, a')) return;
    stopFilm();
    world.onPointerDown(e);
  };

  return (
    <section
      id="experience"
      data-chapter="0"
      data-ground="#050506"
      ref={trackRef}
      className="relative w-full"
      style={{ height: reduced ? '140vh' : '520vh' }}
    >
      <div
        onPointerDown={handleDragDown}
        onPointerMove={world.onPointerMove}
        onPointerUp={world.onPointerUp}
        onPointerCancel={world.onPointerCancel}
        onDoubleClick={world.onDoubleClick}
        onWheel={(e) => {
          stopFilm();
          bifrostTweenRef.current?.kill();
          world.onGalleryWheel(e);
        }}
        onContextMenu={(e) => {
          if (world.navMode === 'explore') e.preventDefault();
        }}
        data-cursor="media"
        className={`sticky top-0 flex h-[100svh] w-full ${
          world.navMode === 'explore' ? 'touch-none' : 'touch-pan-y'
        } cursor-grab select-none flex-col justify-between overflow-hidden px-4 pb-6 pt-20 active:cursor-grabbing md:px-10 md:pb-8 lg:px-14 lg:pt-24`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#020305]/60 via-transparent to-transparent"
        />

        {/* Ultra-Clean Top Film & Skip Bar — ZERO Verbose Clutter */}
        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[92rem] items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSelectSound();
                if (filmPlaying) {
                  stopFilm();
                } else {
                  window.scrollTo({ top: 0, behavior: 'auto' });
                  filmElapsedRef.current = 0;
                  world.resetGalleryView();
                  world.setGalleryProgress(0);
                  setFilmPlaying(true);
                }
              }}
              className={`focus-ring cursor-pointer rounded-full border px-3 py-1 font-mono-label text-[10px] backdrop-blur-md transition-all ${
                filmPlaying
                  ? 'border-[var(--amber)] bg-[var(--amber)] font-semibold text-[#020305]'
                  : 'hud-pill text-white/85 hover:border-[var(--amber)] hover:text-[var(--amber)]'
              }`}
            >
              {filmPlaying ? '❚❚ Film' : '▶ Play Film'}
            </button>

            <button
              type="button"
              onClick={() => {
                stopFilm();
                playSelectSound();
                world.setNavMode(world.navMode === 'explore' ? 'guided' : 'explore');
              }}
              className={`focus-ring cursor-pointer rounded-full border px-3 py-1 font-mono-label text-[10px] backdrop-blur-md transition-all ${
                world.navMode === 'explore'
                  ? 'border-[var(--cyan)] bg-[var(--cyan)] font-semibold text-[#020305]'
                  : 'hud-pill text-white/80 hover:text-white'
              }`}
            >
              {world.navMode === 'explore' ? 'Exit 360°' : 'Free Walk'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              stopFilm();
              playSelectSound();
              scrollToTarget('#building-3d');
            }}
            className="focus-ring hud-pill pointer-events-auto cursor-pointer rounded-full px-3.5 py-1 font-mono-label text-[10px] text-white/80 hover:border-[var(--amber)] hover:text-[var(--amber)]"
          >
            3D Buildings ↓
          </button>
        </div>

        {/* Bottom Ultra-Minimal Spatial Caption & Contextual Room Chips */}
        <div
          className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[92rem] flex-wrap items-end justify-between gap-4 transition-opacity duration-300"
          style={{ opacity: inGalaxyWarp ? Math.max(0.32, 1 - (progress - 0.89) * 5.8) : 1 }}
        >
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-medium tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-3xl">
              <span className="font-serif-editorial mr-2.5 font-normal italic text-[var(--amber)]">
                {stage.code}
              </span>
              {stage.title}
            </h1>

            {/* Compact Stage 02 pills only when paused or exploring Stage 02 */}
            {stageIdx === 1 && !filmPlaying ? (
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 pt-0.5">
                {JABALPUR_FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playSelectSound();
                      world.setJabalpurCategory(tab.id);
                      if (tab.id !== 'all') setListOpen(true);
                      else setListOpen(false);
                    }}
                    className={`focus-ring cursor-pointer rounded-full border px-2.5 py-1 font-mono-label text-[10px] backdrop-blur-md transition-colors ${
                      activeFilter === tab.id
                        ? 'border-[var(--amber)] bg-[var(--amber)] font-semibold text-[#020305]'
                        : 'border-white/25 bg-black/60 text-white/85 hover:border-[var(--amber)] hover:text-[var(--amber)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
                {selectedFrom3D ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSelectSound();
                      world.setJabalpurFocus(null);
                    }}
                    className="focus-ring cursor-pointer rounded-full border border-[var(--cyan)]/60 bg-[rgba(184,202,216,0.14)] px-3 py-1 font-mono-label text-[10px] text-[var(--cyan)]"
                  >
                    ← Back
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSelectSound();
                      setListOpen((v) => !v);
                    }}
                    className="focus-ring cursor-pointer rounded-full border border-white/20 bg-black/55 px-2.5 py-1 font-mono-label text-[10px] text-white/80"
                  >
                    {listOpen ? 'Hide' : 'Sites'}
                  </button>
                )}
              </div>
            ) : null}

            {/* Stage 03 Maquette 360° */}
            {stageIdx === 2 && !filmPlaying ? (
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 pt-0.5">
                {world.maquetteView === 'walk' ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSelectSound();
                      world.setMaquetteView('auto');
                    }}
                    className="focus-ring cursor-pointer rounded-full border border-[var(--amber)] bg-[var(--amber)] px-3.5 py-1 font-mono-label text-[10px] font-semibold text-[#020305]"
                  >
                    360° Spin ↻
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSelectSound();
                      world.setMaquetteView('walk');
                    }}
                    className="focus-ring cursor-pointer rounded-full border border-white/25 bg-black/70 px-3 py-1 font-mono-label text-[10px] text-white"
                  >
                    Exit 360° ✕
                  </button>
                )}
              </div>
            ) : null}

            {/* Stage 04 Live Room Switches */}
            {stageIdx === 3 && !filmPlaying ? (
              <div className="pointer-events-auto flex flex-wrap gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    playSelectSound();
                    world.cycleChandelier();
                  }}
                  className="focus-ring cursor-pointer rounded-full border border-[var(--amber)]/50 bg-black/65 px-3 py-1 font-mono-label text-[10px] text-[var(--amber)] backdrop-blur-md"
                >
                  Light: {world.chandelierLevel.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSelectSound();
                    world.cycleFanSpeed();
                  }}
                  className="focus-ring cursor-pointer rounded-full border border-white/20 bg-black/65 px-3 py-1 font-mono-label text-[10px] text-white backdrop-blur-md"
                >
                  Fan: {world.fanSpeed === 2 ? 'HIGH' : world.fanSpeed === 1 ? 'SLOW' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSelectSound();
                    world.nextTvChannel();
                  }}
                  className="focus-ring cursor-pointer rounded-full border border-white/20 bg-black/65 px-3 py-1 font-mono-label text-[10px] text-white backdrop-blur-md"
                >
                  TV ↻
                </button>
              </div>
            ) : null}

            {/* Stage 05 Bifrost Trigger */}
            {stageIdx === 4 ? (
              <div className="pointer-events-auto pt-0.5">
                <button
                  type="button"
                  onClick={launchGalaxyPortal}
                  className="focus-ring cursor-pointer rounded-full border border-[var(--amber)] bg-[var(--amber)] px-4 py-1.5 font-mono-label text-xs font-semibold text-[#080706] shadow-[0_0_24px_rgba(230,184,92,0.4)] hover:brightness-110"
                >
                  Enter Bifrost ✦
                </button>
              </div>
            ) : null}
          </div>

          {/* Right Stage Dots */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="hud-pill flex items-center gap-1 rounded-full p-1">
              {GALLERY_STAGES.map((st, idx) => {
                const active = idx === stageIdx;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => jumpToStageProgress(st.targetProgress)}
                    title={st.title}
                    className={`focus-ring cursor-pointer rounded-full px-2.5 py-1 font-mono-label text-[10px] transition-all ${
                      active
                        ? 'bg-[var(--amber)] font-semibold text-[#020305]'
                        : 'text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {st.code}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                if (stageIdx < GALLERY_STAGES.length - 1) {
                  jumpToStageProgress(GALLERY_STAGES[stageIdx + 1].targetProgress);
                } else {
                  launchGalaxyPortal();
                }
              }}
              aria-label={stageIdx < GALLERY_STAGES.length - 1 ? 'Next stage' : 'Enter Bifrost'}
              className="focus-ring hud-pill cursor-pointer rounded-full px-3 py-1.5 font-mono-label text-[11px] text-white/90 hover:border-[var(--amber)] hover:text-[var(--amber)]"
            >
              {stageIdx < GALLERY_STAGES.length - 1 ? '→' : '✦'}
            </button>
          </div>
        </div>

        {/* Minimal Floating Site Drawer on Stage 02 click */}
        {stageIdx === 1 && (selectedFrom3D || listOpen) ? (
          <div className="pointer-events-auto absolute right-4 top-20 z-30 max-h-[68vh] w-[min(90vw,21rem)] overflow-y-auto rounded-2xl border border-[#e5be70]/35 bg-[#0b0a09]/92 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl md:right-10 md:top-24">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0b0a09]/95 px-4 py-2.5">
              <span className="font-mono-label text-[10px] text-[var(--amber)]">
                {selectedFrom3D ? selectedFrom3D.name : 'JABALPUR SITES'}
              </span>
              <button
                type="button"
                onClick={() => {
                  world.setJabalpurFocus(null);
                  setListOpen(false);
                }}
                className="cursor-pointer rounded-full px-2 py-0.5 font-mono-label text-[10px] text-white/75 hover:text-white"
              >
                ✕
              </button>
            </div>
            {selectedFrom3D ? (
              <div className="space-y-2.5 p-3.5">
                <img
                  src={selectedFrom3D.imageUrl}
                  alt={selectedFrom3D.name}
                  className="h-32 w-full rounded-xl object-cover"
                />
                <p className="font-mono-label text-[10px] text-white/65">{selectedFrom3D.location}</p>
                <p className="text-xs leading-relaxed text-white/80">{selectedFrom3D.summary}</p>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {filteredExhibits.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      playSelectSound();
                      world.setJabalpurFocus(ex.id);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/5"
                  >
                    <img
                      src={ex.imageUrl}
                      alt={ex.name}
                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">{ex.name}</div>
                      <div className="truncate font-mono-label text-[10px] text-[#e5be70]/80">
                        {ex.location}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* Minimal 2px bottom progress hairline */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-[var(--cyan)] via-[var(--amber)] to-white transition-[width] duration-100"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </section>
  );
};
