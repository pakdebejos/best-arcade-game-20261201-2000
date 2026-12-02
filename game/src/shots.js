// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (aim at the lane whose moth is closest to the lighthouse,
// flash whenever the beam is ready), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;

/** Aim at the most urgent lane; flash whenever a moth is in it and the beam is ready. */
function autopilot(state, sharp) {
  let lane = 1;
  let nearest = Infinity;
  for (const m of state.moths) {
    if (!m.active) continue;
    if (m.x < nearest) {
      nearest = m.x;
      lane = m.lane;
    }
  }
  const inLane = state.moths.some((m) => m.active && m.lane === lane);
  // The dull pilot for the end scene waits, and sometimes aims at the wrong lane.
  const flash = inLane && state.flashCool <= 0 && (sharp || state.time % 2 < 1);
  return { lane: sharp ? lane : (state.time % 3 < 1.5 ? lane : (lane + 1) % 3), flash };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { lane: 1, flash: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const sharp = name === 'play';
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, sharp), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
