import React, { useMemo, useRef, useState } from 'react';
import { SPATIAL_ROOMS, SpatialRoom } from '../data/incredoo';
import { BuildingExplorer3D } from './BuildingExplorer3D';
import { InkSweepButton } from '../motion/Controls';
import { Sonar } from '../motion/NumbersAndLines';
import { playSelectSound, playTransitionSound } from '../motion/sound';
import { useReducedMotion } from '../motion/reducedMotion';

interface SpatialExplorerProps {
  mode: 'photoreal' | '3d';
  onModeChange: (mode: 'photoreal' | '3d') => void;
  requestedFloor: number;
  requestedFloorToken: number;
  onSelectFloorFor3D: (floorLevel: number) => void;
  onBookTour: (topic: string) => void;
}

const UNIT_TABS = [
  { id: 'flat', label: 'Luxury Sky Flat (F5)', badge: 'RESIDENCE' },
  { id: 'office', label: 'Corporate Office & VR (F3–F4)', badge: 'WORKPLACE' },
  { id: 'campus', label: 'Tower, Lobby & Sky Deck (F1/F10)', badge: 'TOWER' },
] as const;

const KELVIN_MOODS = [
  { id: '2700k', label: '2700K Dusk', tint: 'radial-gradient(circle at 45% 40%, rgba(255, 168, 76, 0.16), transparent 70%)', filter: 'brightness(1) saturate(1.03)' },
  { id: '3800k', label: '3800K Studio', tint: 'radial-gradient(circle at 50% 35%, rgba(190, 228, 255, 0.14), transparent 72%)', filter: 'brightness(1.05) contrast(1.02) saturate(0.96)' },
  { id: '2400k', label: '2400K Amber', tint: 'radial-gradient(circle at 55% 45%, rgba(245, 152, 42, 0.24), transparent 70%)', filter: 'brightness(0.96) saturate(1.08)' },
] as const;

const ZOOM_LEVELS = [
  { id: '1x', label: '1.0x', scale: 1.1 },
  { id: '1.4x', label: '1.4x', scale: 1.45 },
  { id: '1.8x', label: '1.8x', scale: 1.85 },
] as const;

export const SpatialExplorer: React.FC<SpatialExplorerProps> = ({
  mode,
  onModeChange,
  requestedFloor,
  requestedFloorToken,
  onSelectFloorFor3D,
  onBookTour,
}) => {
  const [unitTab, setUnitTab] = useState<'flat' | 'office' | 'campus'>('flat');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('flat-living');
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>('hs-walnut');
  const [kelvinIdx, setKelvinIdx] = useState<number>(0);
  const [zoomIdx, setZoomIdx] = useState<number>(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const reduced = useReducedMotion();

  const unitRooms = useMemo(
    () => SPATIAL_ROOMS.filter((r) => r.unitId === unitTab),
    [unitTab]
  );

  const activeRoom: SpatialRoom = useMemo(
    () => SPATIAL_ROOMS.find((r) => r.id === selectedRoomId) ?? unitRooms[0] ?? SPATIAL_ROOMS[0],
    [selectedRoomId, unitRooms]
  );

  const activeHotspot =
    activeRoom.hotspots.find((h) => h.id === selectedHotspotId) ?? activeRoom.hotspots[0];

  const activeKelvin = KELVIN_MOODS[kelvinIdx];
  const activeZoom = ZOOM_LEVELS[zoomIdx];
  const maxPanPct = (activeZoom.scale - 1) * 44;

  const selectUnit = (nextUnit: 'flat' | 'office' | 'campus') => {
    playSelectSound();
    setUnitTab(nextUnit);
    const first = SPATIAL_ROOMS.find((r) => r.unitId === nextUnit);
    if (first) {
      setSelectedRoomId(first.id);
      setSelectedHotspotId(first.hotspots[0]?.id || '');
      setZoomIdx(0);
      setPan({ x: 0, y: 0 });
    }
  };

  const selectRoom = (room: SpatialRoom) => {
    playSelectSound();
    setSelectedRoomId(room.id);
    setSelectedHotspotId(room.hotspots[0]?.id || '');
    setZoomIdx(0);
    setPan({ x: 0, y: 0 });
  };

  const selectZoom = (nextIdx: number) => {
    playSelectSound();
    setZoomIdx(nextIdx);
    const nextMax = (ZOOM_LEVELS[nextIdx].scale - 1) * 44;
    setPan((prev) => ({
      x: Math.max(-nextMax, Math.min(nextMax, prev.x)),
      y: Math.max(-nextMax, Math.min(nextMax, prev.y)),
    }));
  };

  const onPanDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPanMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || reduced) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    const rect = e.currentTarget.getBoundingClientRect();
    const stepX = rect.width > 0 ? (dx / rect.width) * 75 : dx * 0.08;
    const stepY = rect.height > 0 ? (dy / rect.height) * 75 : dy * 0.08;
    setPan((prev) => ({
      x: Math.max(-maxPanPct, Math.min(maxPanPct, prev.x + stepX)),
      y: Math.max(-maxPanPct, Math.min(maxPanPct, prev.y + stepY)),
    }));
  };

  const onPanUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <section
      id="building-3d"
      data-chapter="2"
      data-ground="#060607"
      className="relative mx-auto max-w-[92rem] px-5 py-14 md:px-10 lg:px-14 lg:py-20"
    >
      {/* Minimal Section Title + View Mode Toggle */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-white md:text-3xl">
          <span className="font-serif-editorial mr-2 font-normal italic text-[var(--amber)]">
            Real
          </span>
          3D Buildings
        </h2>

        <div className="hud-pill inline-flex rounded-full p-1">
          <button
            type="button"
            onClick={() => {
              playTransitionSound();
              onModeChange('3d');
            }}
            className={`focus-ring cursor-pointer rounded-full px-3.5 py-1.5 font-mono-label text-[10px] transition-all ${
              mode === '3d'
                ? 'bg-[var(--cyan)] font-semibold text-[#050608]'
                : 'text-white/75 hover:text-white'
            }`}
          >
            Interactive 3D · VR / AR
          </button>
          <button
            type="button"
            onClick={() => {
              playTransitionSound();
              onModeChange('photoreal');
            }}
            className={`focus-ring cursor-pointer rounded-full px-3.5 py-1.5 font-mono-label text-[10px] transition-all ${
              mode === 'photoreal'
                ? 'bg-[var(--amber)] font-semibold text-[#050608]'
                : 'text-white/75 hover:text-white'
            }`}
          >
            Photoreal Stills
          </button>
        </div>
      </div>

      {mode === 'photoreal' ? (
        <div className="space-y-6">
          {/* Unit Type Tabs (Tower -> Unit) */}
          <div className="grid gap-3 md:grid-cols-3">
            {UNIT_TABS.map((tab) => {
              const active = unitTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectUnit(tab.id)}
                  className={`focus-ring flex cursor-pointer items-center justify-between rounded-2xl border px-5 py-4 text-left transition-all ${
                    active
                      ? 'border-[var(--amber)] bg-[rgba(245,183,73,0.12)] shadow-[0_0_28px_rgba(245,183,73,0.12)]'
                      : 'border-[var(--line)] bg-[rgba(12,15,22,0.72)] hover:border-white/30'
                  }`}
                >
                  <div>
                    <span className="font-mono-label text-[10px] text-[var(--cyan)]">
                      {tab.badge}
                    </span>
                    <p className="font-display mt-0.5 text-base font-semibold text-white">
                      {tab.label}
                    </p>
                  </div>
                  <span className="font-mono-label text-xs text-[var(--amber)]">
                    {active ? 'ACTIVE' : 'OPEN →'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Room Switcher + Selected Material Specs */}
            <div className="space-y-4 lg:col-span-4">
              <div className="space-y-2">
                <span className="font-mono-label text-[11px] text-white/60">
                  SELECT ROOM / ZONE
                </span>
                {unitRooms.map((room) => {
                  const active = room.id === activeRoom.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => selectRoom(room)}
                      className={`focus-ring flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-[var(--cyan)] bg-[rgba(184,202,216,0.12)]'
                          : 'border-[var(--line)] bg-[rgba(12,11,10,0.72)] hover:border-white/30'
                      }`}
                    >
                      <div>
                        <span className="font-mono-label text-[10px] text-[var(--amber)]">
                          {room.code} · {room.areaSpec}
                        </span>
                        <h3 className="font-display text-lg font-semibold text-white">
                          {room.name}
                        </h3>
                        <p className="text-xs text-white/60">{room.floorFinish}</p>
                      </div>
                      <span className="font-mono-label text-xs text-[var(--cyan)]">
                        {active ? 'VIEWING' : '→'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Material & Spec Card */}
              <div className="glass-surface space-y-4 p-5">
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <div>
                    <span className="font-mono-label text-[10px] text-[var(--amber)]">
                      {activeRoom.floorLabel}
                    </span>
                    <h4 className="font-display mt-0.5 text-xl font-semibold text-white">
                      {activeRoom.name}
                    </h4>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-white/80">{activeRoom.summary}</p>

                {activeHotspot ? (
                  <div className="rounded-xl border border-[var(--cyan)]/35 bg-black/45 p-3.5">
                    <span className="font-mono-label text-[10px] text-[var(--cyan)]">
                      INSPECTED SURFACE · HOTSPOT
                    </span>
                    <p className="font-display mt-1 text-base font-semibold text-white">
                      {activeHotspot.title}
                    </p>
                    <p className="font-mono-label mt-0.5 text-[11px] text-[var(--amber)]">
                      {activeHotspot.material}
                    </p>
                    <p className="mt-1.5 text-xs text-white/75">{activeHotspot.detail}</p>
                  </div>
                ) : null}

                <div className="flex flex-col gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playTransitionSound();
                      onSelectFloorFor3D(activeRoom.floorLevel);
                      onModeChange('3d');
                    }}
                    className="focus-ring w-full cursor-pointer rounded-full border border-[var(--cyan)]/60 bg-[rgba(184,202,216,0.14)] py-2.5 font-mono-label text-xs font-semibold text-[var(--cyan)] transition-colors hover:bg-[var(--cyan)] hover:text-[#080706]"
                  >
                    Cutaway F{activeRoom.floorLevel + 1} in 3D Tower →
                  </button>
                  <InkSweepButton
                    label={`Book VR Tour: ${activeRoom.name}`}
                    variant="amber"
                    className="w-full !py-2.5 !text-xs"
                    onClick={() => onBookTour(`360° VR Tour — ${activeRoom.name}`)}
                  />
                </div>
              </div>
            </div>

            {/* Right Interactive Photorealistic Pan & Hotspot Stage */}
            <div className="lg:col-span-8">
              <div className="glass-surface flex h-full flex-col overflow-hidden p-3">
                {/* Top Lighting & Pan Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-black/50 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <Sonar size={6} color="var(--amber)" />
                    <span className="font-mono-label text-[10px] text-white/85">
                      DRAG IMAGE TO PAN · CLICK PINS TO INSPECT FLOORS &amp; MATERIALS
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {KELVIN_MOODS.map((k, idx) => (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => {
                          playSelectSound();
                          setKelvinIdx(idx);
                        }}
                        className={`focus-ring cursor-pointer rounded-full px-3 py-1 font-mono-label text-[10px] transition-colors ${
                          kelvinIdx === idx
                            ? 'bg-[var(--amber)] font-semibold text-[#050608]'
                            : 'border border-white/15 text-white/75 hover:text-white'
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                    <span aria-hidden="true" className="mx-1 h-4 w-px bg-white/15" />
                    {ZOOM_LEVELS.map((z, idx) => (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => selectZoom(idx)}
                        className={`focus-ring cursor-pointer rounded-full px-2.5 py-1 font-mono-label text-[10px] transition-colors ${
                          zoomIdx === idx
                            ? 'bg-[var(--cyan)] font-semibold text-[#050608]'
                            : 'border border-white/15 text-white/75 hover:text-white'
                        }`}
                      >
                        {z.label}
                      </button>
                    ))}
                    {zoomIdx > 0 || Math.abs(pan.x) > 0.2 || Math.abs(pan.y) > 0.2 ? (
                      <button
                        type="button"
                        onClick={() => {
                          playSelectSound();
                          setZoomIdx(0);
                          setPan({ x: 0, y: 0 });
                        }}
                        className="focus-ring cursor-pointer rounded-full border border-white/20 px-2.5 py-1 font-mono-label text-[10px] text-white/80 hover:border-white/40 hover:text-white"
                      >
                        Reset
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Widescreen Photorealistic Canvas with Interactive Hotspots */}
                <div
                  onPointerDown={onPanDown}
                  onPointerMove={onPanMove}
                  onPointerUp={onPanUp}
                  data-cursor="media"
                  className="relative mt-3 aspect-[16/10] w-full flex-1 cursor-grab overflow-hidden rounded-2xl bg-black active:cursor-grabbing"
                >
                  <div
                    className="relative h-full w-full transition-transform duration-150 ease-out"
                    style={{
                      transform: `translate3d(${pan.x}%, ${pan.y}%, 0) scale(${activeZoom.scale})`,
                    }}
                  >
                    <img
                      src={activeRoom.imageUrl}
                      alt={`${activeRoom.name} — ${activeRoom.floorFinish}`}
                      className="h-full w-full object-cover select-none"
                      style={{ filter: activeKelvin.filter }}
                      draggable={false}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 transition-all duration-500"
                      style={{ background: activeKelvin.tint }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/25"
                    />

                    {/* Clickable Material Hotspot Pins */}
                    {activeRoom.hotspots.map((hs) => {
                      const active = hs.id === activeHotspot?.id;
                      return (
                        <button
                          key={hs.id}
                          type="button"
                          onClick={() => {
                            playSelectSound();
                            setSelectedHotspotId(hs.id);
                          }}
                          aria-label={`Inspect ${hs.title}`}
                          style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                          className={`focus-ring group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border px-2.5 py-1.5 backdrop-blur-md transition-all ${
                            active
                              ? 'z-20 border-[var(--amber)] bg-[var(--amber)] text-[#050608] shadow-[0_0_22px_rgba(245,183,73,0.7)]'
                              : 'z-10 border-white/40 bg-black/70 text-white hover:border-[var(--cyan)] hover:scale-105'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 font-mono-label text-[10px] font-medium whitespace-nowrap">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                active ? 'bg-[#050608]' : 'bg-[var(--cyan)]'
                              }`}
                            />
                            {hs.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Bottom Room Spec Overlay */}
                  <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="hud-pill rounded-full px-3.5 py-1.5 font-mono-label text-[10px] text-white/90">
                      FLOOR FINISH · {activeRoom.floorFinish.toUpperCase()}
                    </span>
                    <span className="hud-pill rounded-full px-3.5 py-1.5 font-mono-label text-[10px] text-[var(--amber)]">
                      {activeRoom.areaSpec.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <BuildingExplorer3D
          embedded
          requestedFloor={requestedFloor}
          requestedFloorToken={requestedFloorToken}
          onBookTour={onBookTour}
          onOpenPhotorealFloor={(lvl) => {
            const match =
              SPATIAL_ROOMS.find((r) => r.floorLevel === lvl) ??
              (lvl >= 4 && lvl <= 8 ? SPATIAL_ROOMS[0] : SPATIAL_ROOMS[3]);
            setUnitTab(match.unitId);
            setSelectedRoomId(match.id);
            setSelectedHotspotId(match.hotspots[0]?.id || '');
            onModeChange('photoreal');
          }}
        />
      )}
    </section>
  );
};
