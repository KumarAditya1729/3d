import React from 'react';

/* Bespoke architectural Eye SVG matching PIC 5's tilted red-glass eye icon cards */
export const EyeIcon: React.FC<{ variant?: number; className?: string }> = ({
  variant = 0,
  className = 'h-9 w-9',
}) => {
  const irisRadius = variant % 2 === 0 ? 5.2 : 4.6;
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      {/* Outer architectural reticle frame */}
      <path
        d="M4 20C8.2 12.6 13.7 9 20 9C26.3 9 31.8 12.6 36 20C31.8 27.4 26.3 31 20 31C13.7 31 8.2 27.4 4 20Z"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Glowing iris ring */}
      <circle
        cx="20"
        cy="20"
        r={irisRadius}
        stroke="#FFB300"
        strokeWidth="1.5"
        style={{ filter: 'drop-shadow(0 0 6px rgba(255,122,0,0.85))' }}
      />
      {/* Inner aperture core */}
      <circle cx="20" cy="20" r="2.1" fill="#FFFFFF" />
      {/* Sightline crosshairs */}
      <path
        d="M20 5.5V8M20 32V34.5M2 20H4.5M35.5 20H38"
        stroke="rgba(255,179,0,0.65)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

/* Architectural Blueprint SVG fallback when any remote Wix gallery asset is throttled or offline */
export const BlueprintFallback: React.FC<{
  title: string;
  type: string;
  location: string;
  scale?: string;
}> = ({ title, type, location, scale }) => (
  <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#171410] via-[#0e0c0a] to-[#060607] p-5">
    <svg
      viewBox="0 0 400 220"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="bpGrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" stroke="rgba(255,244,224,0.06)" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="400" height="220" fill="url(#bpGrid)" />
      {/* Axonometric architectural massing wireframe */}
      <polygon
        points="80,155 200,95 320,155 200,200"
        stroke="rgba(230,184,92,0.45)"
        strokeWidth="1.1"
        fill="rgba(230,184,92,0.05)"
      />
      <polygon
        points="110,130 200,72 290,130 200,175"
        stroke="rgba(247,244,238,0.45)"
        strokeWidth="1.1"
        fill="rgba(166,124,70,0.07)"
      />
      <polygon
        points="142,104 200,45 258,104 200,144"
        stroke="#e6b85c"
        strokeWidth="1.3"
        fill="rgba(230,184,92,0.08)"
      />
      <line x1="200" y1="25" x2="200" y2="205" stroke="rgba(255,244,224,0.22)" strokeDasharray="3 4" />
      <circle cx="200" cy="45" r="3" fill="#e6b85c" />
    </svg>

    <div className="relative z-10 flex items-center justify-between">
      <span className="font-mono-label rounded-full border border-[rgba(230,184,92,0.35)] bg-[rgba(10,9,8,0.72)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[var(--amber)]">
        Architectural Elevation · {type}
      </span>
      {scale ? (
        <span className="font-mono-label text-[11px] text-white/70">{scale}</span>
      ) : null}
    </div>

    <div className="relative z-10">
      <p className="font-display text-lg font-medium text-white">{title}</p>
      <p className="font-mono-label text-xs text-white/60">{location}</p>
    </div>
  </div>
);

/* Fivefold / Incredoo 5-ring geometric emblem for header & marks */
export const FiveRingMark: React.FC<{ className?: string }> = ({ className = 'h-7 w-10' }) => (
  <svg viewBox="0 0 64 28" fill="none" className={className} aria-hidden="true">
    <line
      x1="4"
      y1="14"
      x2="60"
      y2="14"
      stroke="rgba(255,255,255,0.3)"
      strokeDasharray="2 3"
      strokeWidth="1"
    />
    {[12, 22, 32, 42, 52].map((cx, i) => (
      <g key={cx}>
        <ellipse
          cx={cx}
          cy="14"
          rx="5.5"
          ry="10.5"
          stroke={i === 2 ? '#e6b85c' : 'rgba(247,244,238,0.52)'}
          strokeWidth="1.2"
        />
        <path
          d={`M ${cx} 3.5 A 5.5 10.5 0 0 1 ${cx + 5.2} 14`}
          stroke="#c99a49"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    ))}
  </svg>
);
