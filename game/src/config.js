// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// Lullock is a wind-down, not a race: every number below is slow, soft and low-contrast.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ring that carries the dreams: centre, radius and how it may turn. */
export const RING = {
  cx: 640,
  cy: 372,
  radius: 218,
  /** Fastest the player may turn the ring, radians per second: a slow, deliberate turn. */
  maxTurn: 0.42,
  /** How fast the ring drifts on its own when nobody touches it. */
  drift: 0.028,
  /** How quickly the ring's speed eases toward the speed the player asks for. */
  ease: 3.2,
};

/** Seven dreams ride the ring; each has a home on the night sky it must settle into. */
export const DREAMS = 7;

/** A dream settles when it drifts within this angle of its home, in radians. */
export const SETTLE_TOLERANCE = 0.055;

/** A dream only settles when the ring is turning this slowly or slower, radians per second:
 *  rushing past a home does not settle it — the player must ease off as a dream nears home,
 *  which is what keeps the session unhurried. The ring's own drift is far below this. */
export const SETTLE_MAX_SPEED = 0.18;

/** The room dims as dreams settle: each settled dream adds this much darkness (0..1). */
export const DIM_PER_DREAM = 0.11;
/** How fast the darkness eases toward where it should be, per second. */
export const DIM_EASE = 0.045;
/** Extra darkness once the breathing cue begins. */
export const BREATH_DIM = 0.16;

/** The closing breathing cue: seconds in, seconds out, and how many breaths. */
export const BREATH = { inhale: 4, exhale: 6, count: 4 };

/** Seconds of title-screen drift before the first screenshot's backdrop settles. */
export const TITLE_DRIFT_SECONDS = 6;

export const PALETTE = {
  backdrop: '#0b1020',
  skyTop: '#1c2547',
  skyBottom: '#0d1226',
  star: '#dfe6ff',
  moon: '#f6e8c8',
  moonShade: '#e8d3a0',
  ring: '#8d97c9',
  ringFaint: '#4a5478',
  slot: '#6f7cab',
  text: '#f2ead8',
  muted: '#b9bed6',
  faint: '#7d84a3',
  breath: '#cdd7ff',
  goodnight: '#f6e8c8',
};

/** The seven dreams, each with its own soft colour and glyph. */
export const DREAM_KINDS = [
  { kind: 'star', color: '#ffe9a8' },
  { kind: 'cloud', color: '#dfe6ff' },
  { kind: 'feather', color: '#f3d9e8' },
  { kind: 'droplet', color: '#a8d8ff' },
  { kind: 'leaf', color: '#b8e6c8' },
  { kind: 'bell', color: '#ffd9b8' },
  { kind: 'heart', color: '#ffb8c8' },
];

/** The music-box notes played as dreams settle, low to high, one per dream. */
export const SETTLE_NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5];

export const TITLE_FONT = 'Georgia, "Times New Roman", serif';
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
