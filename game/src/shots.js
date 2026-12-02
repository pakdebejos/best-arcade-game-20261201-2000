// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (chase the nearest ember, dash clear of a closing wisp),
// so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, KIND_WISP } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward the nearest ember (golden first); dash when a wisp closes in. */
function autopilot(state, dashy) {
  const p = state.player;
  let target = null;
  let bestScore = Infinity;
  for (const item of state.items) {
    if (!item.active || item.kind === KIND_WISP) continue;
    const d = Math.hypot(item.x - p.x, item.y - p.y) - (item.kind === 'golden' ? 400 : 0);
    if (d < bestScore) {
      bestScore = d;
      target = item;
    }
  }
  const tx = target ? target.x : 640;
  const ty = target ? target.y : 360;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy) || 1;
  let dash = false;
  if (dashy && p.dashCool <= 0) {
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_WISP) continue;
      if (Math.hypot(item.x - p.x, item.y - p.y) < 120) {
        dash = true;
        break;
      }
    }
  }
  return { dir: { x: dx / len, y: dy / len }, dash };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const dashy = name === 'play';
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = autopilot(world.state, dashy);
    if (world.step(STEP, move.dir, move.dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
