import React, { useMemo, useRef, useState } from 'react';
import { STUDIO_PROJECTS, StudioProject } from '../data/incredoo';
import { Flip, gsap } from '../motion/gsap';
import { LetterBuild, Scramble, TypeText } from '../motion/TextPrimitives';
import { DirectionalFill } from '../motion/Controls';
import { TiltCard } from '../motion/CardsAndCursor';
import { Handoff } from '../motion/ScrollAndAtmosphere';
import { BlueprintFallback } from './ArchitecturalVisuals';
import { useReducedMotion } from '../motion/reducedMotion';
import { playSelectSound } from '../motion/sound';

interface ProjectsSectionProps {
  onSelectProject: (project: StudioProject) => void;
}

const FILTERS = ['All', 'Apartments', 'Townships & Smart Cities', 'Resorts'] as const;
type FilterOption = (typeof FILTERS)[number];

const ProjectImage: React.FC<{ project: StudioProject }> = ({ project }) => {
  const [srcStage, setSrcStage] = useState<'wix' | 'render' | 'fallback'>('wix');

  if (srcStage === 'fallback') {
    return (
      <BlueprintFallback
        title={project.name}
        type={project.type}
        location={project.location}
        scale={project.scale}
      />
    );
  }

  return (
    <img
      src={srcStage === 'wix' ? project.imageUrl : project.renderUrl}
      alt={`${project.name} — ${project.type} in ${project.location}`}
      loading="lazy"
      onError={() => setSrcStage((s) => (s === 'wix' ? 'render' : 'fallback'))}
      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
    />
  );
};

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onSelectProject }) => {
  const [filter, setFilter] = useState<FilterOption>('All');
  const gridRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const filterCounts = useMemo(
    () => ({
      All: STUDIO_PROJECTS.length,
      Apartments: STUDIO_PROJECTS.filter((p) => p.filterGroup === 'Apartments').length,
      'Townships & Smart Cities': STUDIO_PROJECTS.filter(
        (p) => p.filterGroup === 'Townships & Smart Cities'
      ).length,
      Resorts: STUDIO_PROJECTS.filter((p) => p.filterGroup === 'Resorts').length,
    }),
    []
  );

  const filteredProjects = useMemo(() => {
    if (filter === 'All') return STUDIO_PROJECTS;
    return STUDIO_PROJECTS.filter((p) => p.filterGroup === filter);
  }, [filter]);

  const handleFilterChange = (next: FilterOption) => {
    if (next === filter) return;
    playSelectSound();
    if (reduced || !gridRef.current) {
      setFilter(next);
      return;
    }
    const cards = gridRef.current.querySelectorAll<HTMLElement>('[data-project-card]');
    const state = Flip.getState(cards);
    setFilter(next);
    gsap.delayedCall(0, () => {
      Flip.from(state, {
        duration: 0.6,
        ease: 'wipe',
        stagger: 0.03,
        onEnter: (els) =>
          gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.42 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.25 }),
      });
    });
  };

  return (
    <section id="projects" data-chapter="4" data-ground="#060607" className="relative">
      <div
        id="projects-archive"
        className="mx-auto max-w-[92rem] px-5 py-20 md:px-10 lg:px-14 lg:py-28"
      >
        <Handoff>
          <div className="handoff-text mb-8 flex flex-wrap items-end justify-between gap-6 border-b border-[var(--line)] pb-6">
            <div className="space-y-2">
              <TypeText
                text="04 — BUILT PORTFOLIO"
                className="text-xs text-[var(--amber)]"
              />
              <LetterBuild as="h2" className="section-title text-white">
                Commissions
              </LetterBuild>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects">
              {FILTERS.map((opt) => {
                const active = filter === opt;
                return (
                  <DirectionalFill
                    key={opt}
                    active={active}
                    ariaPressed={active}
                    onClick={() => handleFilterChange(opt)}
                    className={`rounded-full border px-4 py-2 font-mono-label text-xs transition-colors ${
                      active
                        ? 'border-[var(--amber)] text-[var(--amber)]'
                        : 'border-[var(--line)] bg-black/30 text-white/75 hover:text-white'
                    }`}
                  >
                    {opt} ({filterCounts[opt]})
                  </DirectionalFill>
                );
              })}
            </div>
          </div>
        </Handoff>

        {/* 12 Project Cards Grid */}
        <div ref={gridRef} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project, idx) => (
            <div key={project.id} data-project-card={project.id}>
              <TiltCard
                riseIndex={idx % 3}
                cursorMode="media"
                onClick={() => {
                  playSelectSound();
                  onSelectProject(project);
                }}
                className="glass-surface group h-full overflow-hidden p-3 transition-colors duration-300 hover:border-[rgba(245,183,73,0.45)]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#0a0c11]">
                  <ProjectImage project={project} />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25"
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <span className="font-mono-label rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[10px] text-[var(--amber)] backdrop-blur-md">
                      {project.year}
                    </span>
                    {project.scale ? (
                      <span className="font-mono-label rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[10px] text-[var(--cyan)] backdrop-blur-md">
                        {project.scale}
                      </span>
                    ) : null}
                  </div>
                  <span className="font-mono-label absolute bottom-3 right-3 rounded-full bg-black/75 px-2.5 py-1 text-[10px] text-white/85 backdrop-blur-md">
                    INSPECT →
                  </span>
                </div>

                <div className="space-y-2 px-3 pb-3 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <Scramble
                      text={project.category.toUpperCase()}
                      className="font-mono-label text-[11px] text-[var(--amber)]"
                    />
                    <span className="font-mono-label text-[11px] text-white/55">
                      #{String(project.id).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-white">
                    {project.name}
                  </h3>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-white/70">
                    <span>{project.location}</span>
                    <span className="text-white/55">{project.client}</span>
                  </div>
                </div>
              </TiltCard>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
