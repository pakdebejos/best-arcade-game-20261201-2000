// Keyboard and mouse input: move the mouse over a lane (or press 1/2/3, or
// Up/Down) to aim the beam, click or Space to flash it, P to pause, R to
// restart from game over, Enter/Space/click to confirm.

import { LANES } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas) {
  let lane = 1;
  let queued = 0;
  let flashQueued = false;
  let mouseLane = -1;

  function laneFromY(clientY) {
    const rect = canvas.getBoundingClientRect();
    const y = ((clientY - rect.top) / rect.height) * 720;
    let best = 0;
    let bestD = Infinity;
    LANES.forEach((ly, i) => {
      const d = Math.abs(ly - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  function onKeyDown(event) {
    if (event.code === 'Digit1') lane = 0;
    else if (event.code === 'Digit2') lane = 1;
    else if (event.code === 'Digit3') lane = 2;
    else if (event.code === 'ArrowUp') lane = Math.max(0, lane - 1);
    else if (event.code === 'ArrowDown') lane = Math.min(LANES.length - 1, lane + 1);
    else if (event.code === 'Space') {
      flashQueued = true;
      queued |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'Enter') queued |= ACTION_CONFIRM;
    else if (event.code === 'KeyP' || event.code === 'Escape') queued |= ACTION_PAUSE;
    else if (event.code === 'KeyR') queued |= ACTION_RESTART;
    else return;
    if (['ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  }
  function onPointerMove(event) {
    mouseLane = laneFromY(event.clientY);
  }
  function onPointerDown(event) {
    mouseLane = laneFromY(event.clientY);
    flashQueued = true;
    queued |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The aimed lane (mouse wins while it moves) and whether to flash now. */
    aim() {
      if (mouseLane >= 0) lane = mouseLane;
      const flash = flashQueued;
      flashQueued = false;
      return { lane, flash };
    },
    /** One-shot actions queued since the last read. */
    takeActions() {
      const a = queued;
      queued = 0;
      return a;
    },
  };
}
