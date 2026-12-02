// Emberfall Harvest — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 380,
  dashSpeed: 920,
  dashTime: 0.16,
  dashCooldown: 2.0,
  invulnerable: 1.2,
};

export const LIVES = 3;

export const EMBER = {
  radius: 10,
  fallSpeed: 120,
  fallJitter: 60,
  sway: 46,
  interval: 0.9,
  intervalScale: 0.88,
  minInterval: 0.25,
  points: 10,
};

export const GOLDEN = {
  radius: 13,
  fallSpeed: 95,
  interval: 9,
  points: 50,
};

export const WISP = {
  radius: 18,
  speed: 92,
  speedPerWave: 14,
  /** One more wisp every second wave, up to this many. */
  maxCount: 5,
};

/** Seconds of play per wave; speeds and spawn rates stop growing at the last wave. */
export const WAVE = { seconds: 15, max: 12 };

/** Combo: every 5 embers without a hit raises the multiplier, up to x5. */
export const COMBO = { perStep: 5, maxMult: 5 };

/** How many falling things and sparks can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#140d1f',
  skyTop: '#241239',
  skyBottom: '#120a1c',
  ground: '#1d1428',
  player: '#ffb347',
  playerCore: '#fff3c4',
  ember: '#ff9d2e',
  golden: '#ffd94d',
  wisp: '#ff4d6d',
  wispCore: '#ff8fa3',
  panel: '#241a33',
  text: '#fdf6e3',
  muted: '#a89cc0',
  danger: '#ff5a5a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall-harvest.best';
