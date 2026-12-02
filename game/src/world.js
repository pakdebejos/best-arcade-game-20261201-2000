// The world: shadow-moths fly in from the right in three lanes toward the
// lighthouse. Flash the beam in a lane to zap the nearest moth in it; a moth
// that reaches the lighthouse dims one beacon light. Sniping a moth far away
// pays more than zapping it close; a last-second save pays a bonus. A clean
// streak of zaps raises the multiplier; a breach resets it. Waves quicken
// the moths and add golden zigzag moths worth five times as much.

import { FIELD, FLASH, GOLDEN, LANES, LIGHTHOUSE, LIVES, MOTH, POOL_SIZE, STREAK, WAVE } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_COLLECT = 4;
export const EVENT_SAVE = 8;
export const KIND_MOTH = 'moth';
export const KIND_GOLDEN = 'golden';

export function createWorld(random) {
  const state = {
    score: 0,
    lives: LIVES,
    wave: 1,
    streak: 0,
    mult: 1,
    time: 0,
    lane: 1,
    flashCool: 0,
    beamLane: -1,
    beamT: 0,
    saves: 0,
    moths: [],
    sparks: [],
  };
  let spawnTimer = 0.8;

  function spawnMoth() {
    if (state.moths.length >= POOL_SIZE) return;
    const golden = state.wave >= GOLDEN.fromWave && random.next() < GOLDEN.chance;
    const lane = random.int(0, LANES.length - 1);
    state.moths.push({
      kind: golden ? KIND_GOLDEN : KIND_MOTH,
      lane,
      x: FIELD.width + 30,
      y: LANES[lane],
      radius: golden ? GOLDEN.radius : MOTH.radius,
      speed: (golden ? GOLDEN.speed : MOTH.speed) + (state.wave - 1) * MOTH.speedPerWave,
      zigPhase: random.range(0, Math.PI * 2),
      zigSpeed: random.range(1.4, 2.4),
      active: true,
    });
  }

  function burst(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      state.sparks.push({
        x, y, colour,
        vx: random.range(-150, 150), vy: random.range(-160, 60),
        life: random.range(0.3, 0.7), max: 0.7,
      });
    }
    if (state.sparks.length > 120) state.sparks.splice(0, state.sparks.length - 120);
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.streak = 0;
    state.mult = 1;
    state.time = 0;
    state.lane = 1;
    state.flashCool = 0;
    state.beamLane = -1;
    state.beamT = 0;
    state.saves = 0;
    state.moths.length = 0;
    state.sparks.length = 0;
    spawnTimer = 0.8;
  }

  function step(dt, aim, attract) {
    let events = 0;
    state.time += dt;
    state.wave = Math.min(WAVE.max, 1 + Math.floor(state.time / WAVE.seconds));
    state.lane = aim.lane;
    if (state.flashCool > 0) state.flashCool = Math.max(0, state.flashCool - dt);
    if (state.beamT > 0) state.beamT -= dt;

    // Moths keep coming, quicker with the wave.
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnMoth();
      const interval = Math.max(MOTH.minInterval, MOTH.interval * Math.pow(MOTH.intervalScale, state.wave - 1));
      spawnTimer = interval * random.range(0.7, 1.3);
    }

    // The flash: zap the nearest moth in the aimed lane.
    if (!attract && aim.flash && state.flashCool <= 0) {
      state.flashCool = FLASH.cooldown;
      state.beamLane = aim.lane;
      state.beamT = FLASH.beamTime;
      let target = null;
      for (const m of state.moths) {
        if (!m.active || m.lane !== aim.lane) continue;
        if (target === null || m.x < target.x) target = m;
      }
      if (target) {
        target.active = false;
        const dist = target.x - LIGHTHOUSE.x;
        let points = MOTH.points + Math.floor(dist / MOTH.distanceBonus);
        if (target.kind === KIND_GOLDEN) points *= GOLDEN.mult;
        if (dist < MOTH.saveRange) {
          points += MOTH.saveBonus;
          state.saves += 1;
          events |= EVENT_SAVE;
        }
        state.streak += 1;
        state.mult = Math.min(STREAK.maxMult, 1 + Math.floor(state.streak / STREAK.perStep));
        state.score += points * state.mult;
        burst(target.x, target.y, target.kind === KIND_GOLDEN ? '#ffd94d' : '#b78cff', 12);
        events |= EVENT_COLLECT;
      }
    }

    // Moths fly left; golden ones zigzag between the lanes' edges.
    for (const m of state.moths) {
      if (!m.active) continue;
      m.x -= m.speed * dt;
      if (m.kind === KIND_GOLDEN) {
        m.y = LANES[m.lane] + Math.sin(state.time * m.zigSpeed + m.zigPhase) * 46;
      }
      if (m.x < LIGHTHOUSE.breachX) {
        m.active = false;
        if (!attract) {
          state.lives -= 1;
          state.streak = 0;
          state.mult = 1;
          burst(LIGHTHOUSE.x + 40, LANES[m.lane], '#ff5a5a', 16);
          events |= EVENT_HIT;
          if (state.lives <= 0) events |= EVENT_OVER;
        }
      }
    }

    for (const s of state.sparks) {
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 240 * dt;
    }
    state.sparks = state.sparks.filter((s) => s.life > 0);
    state.moths = state.moths.filter((m) => m.active);
    return events;
  }

  return { state, reset, step };
}
