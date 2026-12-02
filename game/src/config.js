// Lighthouse Keeper — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The lighthouse the moths fly at, and the line a moth must not cross. */
export const LIGHTHOUSE = { x: 96, y: 360, breachX: 150 };

/** The three sky lanes the moths fly in. */
export const LANES = [170, 360, 550];

/** Beacon lights: the lives. One moth through costs one light. */
export const LIVES = 3;

export const MOTH = {
  radius: 16,
  speed: 70,
  speedPerWave: 9,
  interval: 0.55,
  intervalScale: 0.88,
  minInterval: 0.3,
  points: 10,
  /** Points per 40 px of distance from the lighthouse: sniping far pays more. */
  distanceBonus: 40,
  /** A last-second save, zapped inside this range of the lighthouse, pays extra. */
  saveRange: 320,
  saveBonus: 25,
};

export const GOLDEN = {
  radius: 15,
  speed: 105,
  /** Golden moths appear from this wave on, about one in six spawns. */
  fromWave: 2,
  chance: 0.16,
  mult: 5,
};

/** Seconds of play per wave; speeds and spawn rates stop growing at the last wave. */
export const WAVE = { seconds: 20, max: 10 };

/** Streak: every 5 zaps without a breach raises the multiplier, up to x5. */
export const STREAK = { perStep: 5, maxMult: 5 };

/** The flash: how fast it recharges, and how long the beam shows. */
export const FLASH = { cooldown: 0.8, beamTime: 0.22 };

/** How many moths and sparks can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 64;

export const PALETTE = {
  backdrop: '#0a0f1e',
  skyTop: '#131c33',
  skyBottom: '#070a14',
  sea: '#0d1a2b',
  tower: '#e8e0c8',
  towerBand: '#c0392b',
  beacon: '#ffe9a3',
  beam: '#ffedb0',
  moth: '#b78cff',
  mothCore: '#e3d1ff',
  golden: '#ffd94d',
  panel: '#141c30',
  text: '#f2f5ff',
  muted: '#93a5c9',
  danger: '#ff5a5a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lighthouse-keeper.best';
