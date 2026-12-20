import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { animated, useSpring } from '@react-spring/web';
import { BlogArticle, COMPANY, STUDIO_SERVICES, StudioProject } from '../data/incredoo';
import { startLenis, stopLenis } from '../motion/clock';
import { InkSweepButton } from '../motion/Controls';
import { SPRINGS } from '../motion/springs';
import { useReducedMotion } from '../motion/reducedMotion';
import { BlueprintFallback } from './ArchitecturalVisuals';

/* Shared Portal Modal Shell */
const ModalShell: React.FC<{
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
}> = ({ open, onClose, label, children }) => {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    stopLenis();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      startLenis();
    };
  }, [open, onClose]);

  const spring = useSpring({
    opacity: open ? 1 : 0,
    y: open ? 0 : 28,
    scale: open ? 1 : 0.96,
    config: SPRINGS.standard,
    immediate: reduced,
  });

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-8"
    >
      <animated.div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md"
        style={{ opacity: spring.opacity }}
      />
      <animated.div
        className="glass-surface relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6 md:p-9"
        style={{
          opacity: spring.opacity,
          transform: spring.y.to((y) => `translate3d(0, ${y}px, 0) scale(${spring.scale.get()})`),
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="focus-ring absolute right-5 top-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-black/50 text-white hover:border-[var(--amber)] hover:text-[var(--amber)]"
        >
          ×
        </button>
        {children}
      </animated.div>
    </div>,
    document.body
  );
};

/* 1. Project Detail Modal */
export const ProjectModal: React.FC<{
  project: StudioProject | null;
  onClose: () => void;
  onBookSimilar: (projectName: string) => void;
}> = ({ project, onClose, onBookSimilar }) => {
  const [viewSource, setViewSource] = useState<'wix' | 'render'>('wix');
  const [wixFailed, setWixFailed] = useState(false);

  useEffect(() => {
    setViewSource('wix');
    setWixFailed(false);
  }, [project?.id]);

  return (
    <ModalShell open={Boolean(project)} onClose={onClose} label={project?.name || 'Project Details'}>
      {project ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pr-10">
            <div>
              <span className="font-mono-label text-xs text-[var(--amber)]">
                PROJECT #{String(project.id).padStart(2, '0')} · {project.category.toUpperCase()}
              </span>
              <h3 className="font-display mt-2 text-3xl font-semibold text-white">
                {project.name}
              </h3>
            </div>

            <div className="inline-flex rounded-full border border-[var(--line)] bg-black/45 p-1">
              <button
                type="button"
                onClick={() => setViewSource('render')}
                className={`focus-ring cursor-pointer rounded-full px-3 py-1 font-mono-label text-[11px] transition-colors ${
                  viewSource === 'render'
                    ? 'bg-[var(--amber)] font-semibold text-[#080706]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Studio Visualization
              </button>
              <button
                type="button"
                onClick={() => setViewSource('wix')}
                className={`focus-ring cursor-pointer rounded-full px-3 py-1 font-mono-label text-[11px] transition-colors ${
                  viewSource === 'wix'
                    ? 'bg-[var(--amber)] font-semibold text-[#080706]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Client Archive Photo
              </button>
            </div>
          </div>

          <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-black/50">
            {viewSource === 'wix' && wixFailed ? (
              <BlueprintFallback
                title={project.name}
                type={project.type}
                location={project.location}
                scale={project.scale}
              />
            ) : (
              <img
                src={viewSource === 'render' ? project.renderUrl : project.imageUrl}
                alt={project.name}
                onError={() => {
                  if (viewSource === 'wix') setWixFailed(true);
                }}
                className="h-full w-full object-cover"
              />
            )}
          </div>

          <div className="grid gap-4 rounded-2xl border border-[var(--line)] bg-black/35 p-4 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <span className="font-mono-label text-[10px] text-white/55">LOCATION</span>
              <p className="mt-1 text-sm text-white">{project.location}</p>
            </div>
            <div>
              <span className="font-mono-label text-[10px] text-white/55">YEAR</span>
              <p className="mt-1 text-sm text-white">{project.year}</p>
            </div>
            <div>
              <span className="font-mono-label text-[10px] text-white/55">TYPOLOGY</span>
              <p className="mt-1 text-sm text-white">{project.type}</p>
            </div>
            <div>
              <span className="font-mono-label text-[10px] text-white/55">DEVELOPER / CLIENT</span>
              <p className="mt-1 text-sm text-white">
                {project.client}
                {project.scale ? ` · ${project.scale}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
            <a
              href={project.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="focus-ring font-mono-label text-xs text-white/75 underline decoration-white/30 underline-offset-4 hover:text-[var(--amber)]"
            >
              View Published Listing ↗
            </a>
            <InkSweepButton
              label="Inquire About Similar Commission"
              variant="amber"
              onClick={() => {
                onClose();
                onBookSimilar(`Commission Inquiry (${project.name})`);
              }}
            />
          </div>
        </div>
      ) : null}
    </ModalShell>
  );
};

/* 2. Blog Reader Modal */
export const BlogModal: React.FC<{
  article: BlogArticle | null;
  onClose: () => void;
  onBookClick: () => void;
}> = ({ article, onClose, onBookClick }) => (
  <ModalShell open={Boolean(article)} onClose={onClose} label={article?.title || 'Journal Briefing'}>
    {article ? (
      <div className="space-y-6">
        <div className="pr-10">
          <span className="font-mono-label text-xs text-[var(--amber)]">
            {article.author.toUpperCase()} · {article.published}
            {article.updated ? ` (${article.updated})` : ''} · {article.readTime}
          </span>
          <h3 className="font-display mt-2 text-2xl font-semibold text-white md:text-3xl">
            {article.title}
          </h3>
        </div>

        <p className="text-base leading-relaxed text-white/80">{article.excerpt}</p>

        <div className="space-y-3 border-t border-[var(--line)] pt-5">
          <p className="font-mono-label text-xs text-[var(--amber)]">KEY TAKEAWAYS</p>
          <ul className="space-y-3">
            {article.keyPoints.map((pt) => (
              <li
                key={pt}
                className="flex items-start gap-3 rounded-xl border border-[var(--line)] bg-black/30 p-3.5 text-sm text-white/85"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--amber)]" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
          <a
            href={article.url}
            target="_blank"
            rel="noreferrer"
            className="focus-ring font-mono-label text-xs text-white/75 underline decoration-white/30 underline-offset-4 hover:text-[var(--amber)]"
          >
            Original Article ↗
          </a>
          <InkSweepButton
            label="Book a 360° VR Consultation"
            variant="amber"
            onClick={() => {
              onClose();
              onBookClick();
            }}
          />
        </div>
      </div>
    ) : null}
  </ModalShell>
);

/* 3. Consultation Booking Modal */
export const BookingModal: React.FC<{
  open: boolean;
  initialService: string;
  onClose: () => void;
}> = ({ open, initialService, onClose }) => {
  const [selectedService, setSelectedService] = useState(initialService);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [city, setCity] = useState('Jabalpur, MP');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setSelectedService(initialService || STUDIO_SERVICES[0].title);
    setSent(false);
  }, [initialService, open]);

  const valid = clientName.trim().length >= 2 && clientPhone.trim().length >= 5;

  return (
    <ModalShell open={open} onClose={onClose} label="Schedule a Studio Consultation">
      <div className="space-y-6">
        <div className="pr-10">
          <span className="font-mono-label text-xs text-[var(--amber)]">
            GOLE BAZAR, JABALPUR &amp; ONLINE PAN-INDIA
          </span>
          <h3 className="font-display mt-2 text-3xl font-semibold text-white">
            Schedule a Consultation
          </h3>
        </div>

        {sent ? (
          <div className="space-y-4 rounded-2xl border border-[var(--amber)] bg-[rgba(230,184,92,0.08)] p-6">
            <p className="font-display text-2xl font-medium text-white">
              Consultation request prepared for {clientName}.
            </p>
            <p className="text-sm text-white/75">
              Service: <strong className="text-white">{selectedService}</strong> · City: {city}.
              Reach us immediately on <span className="text-[var(--amber)]">{COMPANY.phone1}</span>{' '}
              or dispatch via email below.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={`https://wa.me/919806843702?text=${encodeURIComponent(
                  `Hello Incredoo Architects,\nName: ${clientName}\nContact: ${clientPhone}\nCity: ${city}\nService: ${selectedService}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="focus-ring rounded-full bg-[var(--amber)] px-5 py-2.5 text-sm font-semibold text-[#050608]"
              >
                Send via WhatsApp →
              </a>
              <a
                href={`mailto:${COMPANY.email}?subject=${encodeURIComponent(
                  `Book ${selectedService}`
                )}&body=${encodeURIComponent(
                  `Name: ${clientName}\nContact: ${clientPhone}\nCity: ${city}\nService: ${selectedService}`
                )}`}
                className="focus-ring rounded-full border border-[var(--cyan)]/60 bg-black/50 px-5 py-2.5 text-sm font-semibold text-[var(--cyan)] hover:bg-[var(--cyan)] hover:text-[#050608]"
              >
                Send via Email →
              </a>
              <button
                type="button"
                onClick={onClose}
                className="focus-ring cursor-pointer rounded-full border border-[var(--line)] px-5 py-2.5 text-sm text-white"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (valid) setSent(true);
            }}
            className="space-y-4"
          >
            <label className="block space-y-1.5">
              <span className="font-mono-label text-[11px] text-white/70">SERVICE</span>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[#0d0c0a] px-4 py-3 text-sm text-white"
              >
                {STUDIO_SERVICES.map((s) => (
                  <option key={s.id} value={s.title}>
                    {s.title} ({s.duration} · {s.fee})
                  </option>
                ))}
                {!STUDIO_SERVICES.some((s) => s.title === selectedService) && selectedService ? (
                  <option value={selectedService}>{selectedService}</option>
                ) : null}
              </select>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="font-mono-label text-[11px] text-white/70">YOUR NAME *</span>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-4 py-3 text-sm text-white placeholder:text-white/35"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono-label text-[11px] text-white/70">PHONE / EMAIL *</span>
                <input
                  type="text"
                  required
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="+91 ... / email"
                  className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-4 py-3 text-sm text-white placeholder:text-white/35"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="font-mono-label text-[11px] text-white/70">PROJECT CITY</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-4 py-3 text-sm text-white"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
              <span className="font-mono-label text-[11px] text-white/60">
                FEE: AS PER DISCUSSION · STUDIO {COMPANY.phone1}
              </span>
              <InkSweepButton
                type="submit"
                label="Confirm Consultation Brief"
                variant="amber"
                disabled={!valid}
              />
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
};
