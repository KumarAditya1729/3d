export const SPRINGS = {
  standard: { tension: 280, friction: 32, mass: 1 },
  soft: { tension: 120, friction: 26, mass: 1 },
  chart: { tension: 390, friction: 27, mass: 1 },
  chartClamped: { tension: 390, friction: 27, mass: 1, clamp: true },
  heavy: { tension: 120, friction: 34, mass: 2.4 },
  line: { tension: 170, friction: 30, mass: 1.4 },
  ink: { tension: 420, friction: 34, mass: 1 },
  icon: { tension: 200, friction: 14, mass: 1 },
  rock: { tension: 260, friction: 11, mass: 1 },
  cursor: { tension: 210, friction: 24, mass: 1 },
  magnet: { tension: 150, friction: 26, mass: 1 },
  ground: { tension: 90, friction: 26, mass: 1 },
  wordRise: { tension: 180, friction: 26, mass: 1 },
  arrowHover: { tension: 300, friction: 28, mass: 1 },
  rollLabel: { tension: 260, friction: 26, mass: 1 },
  cornerMarkers: { tension: 300, friction: 22, mass: 1 },
  cornerFill: { tension: 240, friction: 30, mass: 1 },
  tilt: { tension: 170, friction: 26, mass: 1 },
  cursorMedia: { tension: 380, friction: 30, mass: 0.8 },
  menuOpen: { tension: 170, friction: 30, mass: 1 },
  menuClose: { tension: 320, friction: 36, mass: 1 },
  menuRow: { tension: 260, friction: 28, mass: 1 },
  accordionHeight: { tension: 120, friction: 14, mass: 1 },
  accordionIcon: { tension: 210, friction: 20, mass: 1 },
} as const;

export const DURATIONS = {
  press: 0.11,
  hover: 0.2,
  small: 0.25,
  panel: 0.42,
  line: 0.7,
  object: 1.3,
} as const;

export const STAGGERS = {
  base: 0.07,
  words: 0.055,
  letters: 0.022,
  columns: 0.12,
} as const;
