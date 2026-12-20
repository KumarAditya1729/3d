import React, { useEffect } from 'react';
import { playSelectSound, playTransitionSound } from '../motion/sound';
import {
  BUILDING_FLOORS,
  BuildingKey,
  CAMPUS_BUILDINGS,
  useWorldController,
} from './three/worldContext';

interface BuildingExplorer3DProps {
  onBookTour: (floorName: string) => void;
  embedded?: boolean;
  requestedFloor?: number;
  requestedFloorToken?: number;
  onOpenPhotorealFloor?: (floorLevel: number) => void;
}

const BUILDING_TABS: Array<{ id: BuildingKey; label: string }> = [
  { id: 'tower', label: '10-Story Tower' },
  { id: 'villa', label: 'Courtyard Villa' },
  { id: 'commercial', label: 'Studio HQ' },
];

export const BuildingExplorer3D: React.FC<BuildingExplorer3DProps> = ({
  onBookTour,
  requestedFloor,
  requestedFloorToken,
  onOpenPhotorealFloor,
}) => {
  const world = useWorldController();

  useEffect(() => {
    if (requestedFloor === undefined || !requestedFloorToken) return;
    world.setAutoTour(false);
    world.selectBuilding('tower');
    world.enterFloor(requestedFloor, 'cutaway', 0);
  }, [requestedFloor, requestedFloorToken, world]);

  const meta = CAMPUS_BUILDINGS[world.selectedBuilding];
  const levels = meta.levels;
  const currentFloorSpec =
    levels.find((f) => f.level === world.selectedFloor) ?? levels[0] ?? BUILDING_FLOORS[0];

  return (
    <div className="flex flex-col overflow-hidden rounded-[22px] border border-[var(--amber)]/28 bg-transparent shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)]">
      {/* Compact Single Top Bar Docked Cleanly ABOVE 3D Canvas */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[#0b0a09]/96 px-3.5 py-2.5 backdrop-blur-xl">
        {/* Left: Real Building Switcher */}
        <div className="flex flex-wrap items-center gap-1">
          {BUILDING_TABS.map((b) => {
            const active = world.selectedBuilding === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  playTransitionSound();
                  world.selectBuilding(b.id);
                }}
                className={`focus-ring cursor-pointer rounded-full px-3 py-1 font-mono-label text-[10px] transition-colors ${
                  active
                    ? 'bg-[var(--amber)] font-semibold text-[#080706]'
                    : 'border border-white/15 bg-black/45 text-white/75 hover:text-white'
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>

        {/* Center: View Mode (Exterior / Explode / Open Floor / Walk Inside) */}
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'exterior', label: 'Exterior' },
              { id: 'exploded', label: 'Explode' },
              { id: 'cutaway', label: 'Open Floor' },
              { id: 'inside', label: 'Walk Inside' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                world.setAutoTour(false);
                playTransitionSound();
                world.enterFloor(world.selectedFloor, m.id, world.activeHotspotIdx);
              }}
              className={`focus-ring cursor-pointer rounded-full px-2.5 py-1 font-mono-label text-[10px] transition-colors ${
                world.cameraMode === m.id
                  ? 'bg-[var(--cyan)] font-semibold text-[#050608]'
                  : 'border border-white/15 bg-black/45 text-white/75 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Right: Light Presets + Real VR & AR Launchers */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['morning', 'evening', 'night'] as const).map((lm) => (
            <button
              key={lm}
              type="button"
              onClick={() => {
                playSelectSound();
                world.setLighting(lm);
              }}
              className={`focus-ring hidden cursor-pointer rounded-full border px-2 py-1 font-mono-label text-[9.5px] uppercase transition-colors sm:inline-flex ${
                world.lighting === lm
                  ? 'border-[var(--amber)] bg-[rgba(230,184,92,0.16)] text-[var(--amber)]'
                  : 'border-white/15 text-white/65 hover:text-white'
              }`}
            >
              {lm}
            </button>
          ))}

          <span aria-hidden="true" className="hidden h-4 w-px bg-white/15 sm:inline-block" />

          <button
            type="button"
            onClick={() => {
              playTransitionSound();
              void world.enterVR();
            }}
            className={`focus-ring cursor-pointer rounded-full border px-3 py-1 font-mono-label text-[10px] font-semibold transition-all ${
              world.xrMode === 'vr'
                ? 'border-[var(--cyan)] bg-[var(--cyan)] text-[#050608] shadow-[0_0_16px_rgba(184,202,216,0.6)]'
                : 'border-[var(--cyan)]/60 bg-[rgba(184,202,216,0.12)] text-[var(--cyan)] hover:bg-[var(--cyan)] hover:text-[#050608]'
            }`}
          >
            {world.xrMode === 'vr' ? 'Exit VR' : 'VR 3D'}
          </button>

          <button
            type="button"
            onClick={() => {
              playTransitionSound();
              void world.enterAR();
            }}
            className={`focus-ring cursor-pointer rounded-full border px-3 py-1 font-mono-label text-[10px] font-semibold transition-all ${
              world.xrMode === 'ar'
                ? 'border-[var(--amber)] bg-[var(--amber)] text-[#050608] shadow-[0_0_16px_rgba(230,184,92,0.6)]'
                : 'border-[var(--amber)]/60 bg-[rgba(230,184,92,0.12)] text-[var(--amber)] hover:bg-[var(--amber)] hover:text-[#050608]'
            }`}
          >
            {world.xrMode === 'ar' ? 'Exit AR' : 'AR Cam'}
          </button>
        </div>
      </div>

      {/* Full-Width Unobstructed 3D Interactive Stage */}
      <div
        ref={world.registerViewportEl}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          world.onPointerDown(e);
        }}
        onPointerMove={world.onPointerMove}
        onPointerUp={world.onPointerUp}
        onWheel={world.onWheel}
        data-cursor="media"
        role="application"
        aria-label="Interactive real 3D architectural buildings viewport"
        className="relative flex min-h-[38rem] flex-1 cursor-grab flex-col justify-between p-3 active:cursor-grabbing lg:min-h-[45rem]"
      >
        {/* Stereo VR Optical Lens Guide Overlay when Stereo VR is active */}
        {world.xrMode === 'vr' ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex"
          >
            <div className="h-full w-1/2 border-r border-white/25 shadow-[inset_0_0_60px_rgba(0,0,0,0.65)]" />
            <div className="h-full w-1/2 shadow-[inset_0_0_60px_rgba(0,0,0,0.65)]" />
          </div>
        ) : null}

        {/* Minimal Slim Left Floor Stack — Click Any Floor to Lift Roof / Upper Floors */}
        <div className="pointer-events-auto relative z-20 flex w-fit flex-col gap-1 rounded-2xl border border-white/15 bg-[#0a0908]/80 p-1.5 backdrop-blur-md">
          {[...levels].reverse().map((floor) => {
            const active = world.selectedFloor === floor.level;
            return (
              <button
                key={`${world.selectedBuilding}-${floor.code}`}
                type="button"
                title={floor.name}
                onClick={() => {
                  world.setAutoTour(false);
                  playSelectSound();
                  world.enterFloor(
                    floor.level,
                    world.cameraMode === 'inside' ? 'inside' : 'cutaway',
                    0
                  );
                }}
                className={`focus-ring flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1 text-left font-mono-label text-[10px] transition-colors ${
                  active
                    ? 'bg-[var(--amber)] font-semibold text-[#050608]'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>{floor.code}</span>
                <span className={`hidden text-[9px] sm:inline ${active ? 'text-[#050608]/80' : 'text-white/45'}`}>
                  {floor.typologyBadge.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>

        {/* XR Live Mode Pill */}
        {world.xrMode !== 'none' && world.xrStatus ? (
          <div className="pointer-events-auto absolute right-3 top-3 z-30 flex items-center gap-2 rounded-full border border-[var(--amber)]/50 bg-black/80 px-3 py-1 font-mono-label text-[10px] text-[var(--amber)] backdrop-blur-md">
            <span>{world.xrStatus}</span>
            <button
              type="button"
              onClick={() => world.exitXR()}
              className="cursor-pointer rounded-full bg-white/15 px-2 py-0.5 text-white hover:bg-white/25"
            >
              ✕
            </button>
          </div>
        ) : null}

        {/* 60fps 3D-Projected Floating Room Pins on Open Floor */}
        {world.cameraMode === 'cutaway' && world.selectedBuilding === 'tower' && world.xrMode === 'none' && currentFloorSpec.roomPins
          ? currentFloorSpec.roomPins.map((pin, idx) => (
              <button
                key={`${currentFloorSpec.level}-${pin.label}`}
                ref={(el) => world.registerPinEl(idx, el)}
                data-room-pin={idx}
                type="button"
                onClick={() => {
                  world.setAutoTour(false);
                  playTransitionSound();
                  world.enterFloor(world.selectedFloor, 'inside', pin.hotspotIdx);
                }}
                className="focus-ring group absolute left-0 top-0 z-10 cursor-pointer rounded-full border border-[var(--cyan)]/75 bg-black/80 px-2.5 py-1 text-left opacity-0 shadow-[0_6px_22px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-[var(--amber)] hover:bg-black/95"
              >
                <span className="flex items-center gap-1.5 font-mono-label text-[10px] font-semibold whitespace-nowrap text-white group-hover:text-[var(--amber)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--cyan)] group-hover:bg-[var(--amber)]" />
                  {pin.label}
                </span>
              </button>
            ))
          : null}
      </div>

      {/* Clean Single-Line Bottom Docked Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[#0b0a09]/96 px-3.5 py-2 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-label text-[10.5px] font-semibold text-[var(--amber)]">
            {currentFloorSpec.code} · {currentFloorSpec.name}
          </span>
          <div className="flex flex-wrap gap-1">
            {currentFloorSpec.hotspots.map((hs, hIdx) => (
              <button
                key={hs.label}
                type="button"
                onClick={() => {
                  world.setAutoTour(false);
                  playSelectSound();
                  world.enterFloor(world.selectedFloor, 'inside', hIdx);
                }}
                className={`focus-ring cursor-pointer rounded-full px-2.5 py-1 font-mono-label text-[9.5px] transition-colors ${
                  world.cameraMode === 'inside' && world.activeHotspotIdx === hIdx
                    ? 'bg-[var(--amber)] font-semibold text-[#080706]'
                    : 'border border-white/15 bg-black/45 text-white/75 hover:border-[var(--amber)] hover:text-white'
                }`}
              >
                {hs.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {world.cameraMode === 'inside' ? (
            <>
              <button
                type="button"
                onClick={() => world.walkStep(1.4, 0)}
                className="focus-ring cursor-pointer rounded-full border border-[var(--amber)]/50 bg-[rgba(230,184,92,0.16)] px-2.5 py-1 font-mono-label text-[10px] text-[var(--amber)]"
              >
                Walk ↑
              </button>
              <button
                type="button"
                onClick={() => world.walkStep(-1.4, 0)}
                className="focus-ring cursor-pointer rounded-full border border-white/15 px-2 py-1 font-mono-label text-[10px] text-white"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => world.walkStep(0, -1.2)}
                className="focus-ring cursor-pointer rounded-full border border-white/15 px-2 py-1 font-mono-label text-[10px] text-white"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => world.walkStep(0, 1.2)}
                className="focus-ring cursor-pointer rounded-full border border-white/15 px-2 py-1 font-mono-label text-[10px] text-white"
              >
                →
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => world.zoomBy(-6)}
                className="focus-ring cursor-pointer rounded-full border border-white/15 px-2.5 py-1 font-mono-label text-[10px] text-white hover:border-[var(--amber)]"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => world.zoomBy(6)}
                className="focus-ring cursor-pointer rounded-full border border-white/15 px-2.5 py-1 font-mono-label text-[10px] text-white hover:border-[var(--amber)]"
              >
                −
              </button>
            </>
          )}

          {onOpenPhotorealFloor && world.selectedBuilding === 'tower' ? (
            <button
              type="button"
              onClick={() => {
                world.setAutoTour(false);
                playSelectSound();
                onOpenPhotorealFloor(world.selectedFloor);
              }}
              className="focus-ring cursor-pointer rounded-full border border-white/20 bg-white/8 px-2.5 py-1 font-mono-label text-[9.5px] text-white hover:border-[var(--amber)] hover:text-[var(--amber)]"
            >
              Photos ↗
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onBookTour(`${meta.name} — ${currentFloorSpec.name}`)}
            className="focus-ring cursor-pointer rounded-full bg-[var(--amber)] px-3 py-1 font-mono-label text-[9.5px] font-semibold text-[#080706] hover:brightness-110"
          >
            Book ↗
          </button>
        </div>
      </div>
    </div>
  );
};
