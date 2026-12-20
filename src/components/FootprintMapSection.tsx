import React, { useMemo, useState } from 'react';
import { FOOTPRINT_NODES, STUDIO_PROJECTS, StudioProject } from '../data/incredoo';
import { Sonar } from '../motion/NumbersAndLines';
import { playSelectSound } from '../motion/sound';

interface FootprintMapSectionProps {
  onSelectProject: (project: StudioProject) => void;
}

const FootprintThumb: React.FC<{ project: StudioProject }> = ({ project }) => {
  const [stage, setStage] = useState<'wix' | 'render' | 'fallback'>('wix');
  React.useEffect(() => {
    setStage('wix');
  }, [project.id]);

  if (stage === 'fallback') {
    return (
      <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[#100e0b] px-2 text-center font-mono-label text-[9px] text-[var(--amber)]">
        {project.type}
      </div>
    );
  }
  return (
    <img
      src={stage === 'wix' ? project.imageUrl : project.renderUrl}
      alt={project.name}
      loading="lazy"
      onError={() => setStage((s) => (s === 'wix' ? 'render' : 'fallback'))}
      className="h-20 w-28 shrink-0 rounded-xl object-cover"
    />
  );
};

export const FootprintMapSection: React.FC<FootprintMapSectionProps> = ({ onSelectProject }) => {
  const [selectedCityId, setSelectedCityId] = useState<string>('dubai');

  const activeNode =
    FOOTPRINT_NODES.find((n) => n.id === selectedCityId) ?? FOOTPRINT_NODES[1];

  const linkedProjects = useMemo(
    () =>
      activeNode.projectIds.length > 0
        ? STUDIO_PROJECTS.filter((p) => activeNode.projectIds.includes(p.id))
        : STUDIO_PROJECTS.slice(0, 2),
    [activeNode]
  );

  const hqNode = FOOTPRINT_NODES[0];

  return (
    <section
      id="footprint"
      data-chapter="3"
      data-ground="#070708"
      className="relative mx-auto max-w-[92rem] px-5 py-20 md:px-10 lg:px-14 lg:py-28"
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b border-[var(--line)] pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-mono-label text-xs text-[var(--cyan)]">
            <Sonar size={6} color="var(--amber)" />
            <span>10 CITIES · ARCHITECTURE &amp; VR DELIVERY</span>
          </div>
          <h2 className="section-title text-white">
            <span className="font-serif-editorial font-normal italic text-[var(--amber)]">
              Jabalpur
            </span>{' '}
            to Dubai
          </h2>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Vector Geo-Connectivity Map */}
        <div className="glass-surface relative overflow-hidden p-4 md:p-6 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-label text-[11px] text-[var(--amber)]">
              CLICK ANY CITY NODE TO INSPECT COMMISSIONS
            </span>
            <span className="font-mono-label text-[10px] text-white/60">
              ONLINE + ON-SITE DELIVERY
            </span>
          </div>

          <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#09090b]">
            {/* Refined Architectural Cartographic Vector Map: Arabian Gulf <-> Indian Subcontinent */}
            <svg
              viewBox="0 0 100 100"
              className="h-full w-full"
              role="img"
              aria-label="Interactive connectivity map from Jabalpur headquarters to cities across India and Dubai"
            >
              <defs>
                <pattern id="mapGrid" width="8" height="8" patternUnits="userSpaceOnUse">
                  <path d="M 8 0 L 0 0 0 8" stroke="rgba(230,184,92,0.06)" strokeWidth="0.2" fill="none" />
                </pattern>
                <radialGradient id="hqHalo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(230,184,92,0.42)" />
                  <stop offset="100%" stopColor="rgba(230,184,92,0)" />
                </radialGradient>
              </defs>

              <rect width="100" height="100" fill="url(#mapGrid)" />

              {/* Arabian Peninsula / UAE Coastline */}
              <path
                d="M 2 34 L 12 37 L 19 42 L 22 48 L 16 57 L 5 64 L 2 56 Z"
                fill="rgba(230,184,92,0.045)"
                stroke="rgba(230,184,92,0.24)"
                strokeWidth="0.32"
              />
              {/* India Subcontinent Architectural Coastline & Himalayan Crown */}
              <path
                d="M 46 8 L 54 10 L 58 17 L 66 25 L 76 31 L 84 30 L 89 35 L 82 44 L 77 54 L 73 61 L 64 70 L 58 80 L 53 91 L 47 89 L 41 75 L 36 62 L 32 51 L 26 48 L 31 41 L 34 33 L 39 24 L 42 15 Z"
                fill="rgba(255,248,236,0.045)"
                stroke="rgba(230,184,92,0.28)"
                strokeWidth="0.38"
              />
              {/* Sri Lanka */}
              <path
                d="M 57 87 L 60 89 L 59 95 L 55 94 Z"
                fill="rgba(255,248,236,0.04)"
                stroke="rgba(184,202,216,0.22)"
                strokeWidth="0.28"
              />

              {/* Jabalpur HQ Halo */}
              <circle cx={hqNode.x} cy={hqNode.y} r="11" fill="url(#hqHalo)" />

              {/* Connecting Arcs from Jabalpur HQ to Every Project City */}
              {FOOTPRINT_NODES.slice(1).map((node) => {
                const active = node.id === activeNode.id;
                const midX = (hqNode.x + node.x) / 2;
                const midY = Math.min(hqNode.y, node.y) - 9;
                return (
                  <path
                    key={`arc-${node.id}`}
                    d={`M ${hqNode.x} ${hqNode.y} Q ${midX} ${midY} ${node.x} ${node.y}`}
                    fill="none"
                    stroke={active ? '#e6b85c' : 'rgba(184,202,216,0.3)'}
                    strokeWidth={active ? '0.68' : '0.32'}
                    strokeDasharray={active ? undefined : '1.2 1.2'}
                  />
                );
              })}
            </svg>

            {/* Interactive City Pin Buttons */}
            {FOOTPRINT_NODES.map((node) => {
              const isHQ = node.id === 'jabalpur';
              const active = node.id === activeNode.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    playSelectSound();
                    setSelectedCityId(node.id);
                  }}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className={`focus-ring group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform ${
                    active ? 'z-20 scale-110' : 'z-10 hover:scale-105'
                  }`}
                >
                  <span
                    className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono-label text-[9px] whitespace-nowrap backdrop-blur-md ${
                      isHQ
                        ? 'border-[var(--amber)] bg-[var(--amber)] font-semibold text-[#080706]'
                        : active
                        ? 'border-[var(--amber)] bg-[#f7f4ee] font-semibold text-[#080706] shadow-[0_0_18px_rgba(230,184,92,0.55)]'
                        : 'border-white/25 bg-black/75 text-white/85 hover:border-[var(--amber)]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isHQ || active ? 'bg-[#050608]' : 'bg-[var(--amber)]'
                      }`}
                    />
                    {node.city}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Selected City Commission Detail */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="glass-surface space-y-4 p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
              <div>
                <span className="font-mono-label text-[10px] text-[var(--cyan)]">
                  {activeNode.region.toUpperCase()}
                </span>
                <h3 className="font-display mt-1 text-2xl font-semibold text-white">
                  {activeNode.city}
                </h3>
              </div>
              <span className="rounded-full border border-[var(--amber)]/40 bg-[rgba(245,183,73,0.12)] px-3 py-1 font-mono-label text-[10px] text-[var(--amber)]">
                {activeNode.projectIds.length > 0
                  ? `${activeNode.projectIds.length} PROJECT${activeNode.projectIds.length > 1 ? 'S' : ''}`
                  : 'STUDIO HQ'}
              </span>
            </div>

            <p className="text-sm text-white/80">{activeNode.highlightMetric}</p>

            {/* Real Building Cards for Selected City */}
            <div className="space-y-3">
              {linkedProjects.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    playSelectSound();
                    onSelectProject(proj);
                  }}
                  className="focus-ring group flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-[var(--line)] bg-black/45 p-2.5 text-left transition-colors hover:border-[var(--cyan)]"
                >
                  <FootprintThumb project={proj} />
                  <div className="min-w-0 flex-1">
                    <span className="font-mono-label text-[10px] text-[var(--amber)]">
                      {proj.year} · {proj.type.toUpperCase()}
                    </span>
                    <p className="font-display truncate text-base font-semibold text-white group-hover:text-[var(--cyan)]">
                      {proj.name}
                    </p>
                    <p className="truncate text-xs text-white/65">
                      {proj.client}
                      {proj.scale ? ` · ${proj.scale}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* City Quick Jump Strip */}
          <div className="glass-surface-tight flex flex-wrap gap-1.5 p-3">
            {FOOTPRINT_NODES.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  playSelectSound();
                  setSelectedCityId(n.id);
                }}
                className={`focus-ring cursor-pointer rounded-full px-2.5 py-1 font-mono-label text-[10px] transition-colors ${
                  n.id === activeNode.id
                    ? 'bg-[var(--cyan)] font-semibold text-[#050608]'
                    : 'bg-black/45 text-white/70 hover:text-white'
                }`}
              >
                {n.city}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
