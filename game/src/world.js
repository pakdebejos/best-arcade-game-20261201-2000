// The world: embers fall, golden embers drift wide, wisps chase the keeper.
// Collecting builds a combo multiplier; a wisp's touch costs a life and
// resets the combo. Waves quicken the fall and add wisps every second wave.

import { COMBO, EMBER, FIELD, GOLDEN, LIVES, PLAYER, POOL_SIZE, WAVE, WISP } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_COLLECT = 4;
export const KIND_EMBER = 'ember';
export const KIND_GOLDEN = 'golden';
export const KIND_WISP = 'wisp';

export function createWorld(random) {
  const state = {
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    mult: 1,
    time: 0,
    player: {
      x: FIELD.width / 2, y: FIELD.height - 120,
      vx: 0, vy: 0,
      dashT: 0, dashCool: 0, invuln: 0, facing: 0,
    },
    items: [],
    sparks: [],
  };
  let emberTimer = 0.4;
  let goldenTimer = GOLDEN.interval;
  let wispTimer = 6;

  function spawnEmber(golden) {
    if (state.items.length >= POOL_SIZE) return;
    const x = random.range(40, FIELD.width - 40);
    state.items.push({
      kind: golden ? KIND_GOLDEN : KIND_EMBER,
      x, y: -20,
      radius: golden ? GOLDEN.radius : EMBER.radius,
      speed: (golden ? GOLDEN.fallSpeed : EMBER.fallSpeed + random.range(0, EMBER.fallJitter))
        + (state.wave - 1) * 9,
      swayPhase: random.range(0, Math.PI * 2),
      swaySpeed: random.range(0.8, 1.6),
      active: true,
    });
  }

  function spawnWisp() {
    if (state.items.length >= POOL_SIZE) return;
    const side = random.int(0, 3);
    const x = side === 0 ? 30 : side === 1 ? FIELD.width - 30 : random.range(60, FIELD.width - 60);
    const y = side === 2 ? 30 : side === 3 ? FIELD.height - 30 : random.range(60, FIELD.height - 60);
    state.items.push({
      kind: KIND_WISP, x, y, radius: WISP.radius,
      speed: WISP.speed + (state.wave - 1) * WISP.speedPerWave,
      active: true,
    });
  }

  function burst(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      state.sparks.push({
        x, y, colour,
        vx: random.range(-160, 160), vy: random.range(-190, 40),
        life: random.range(0.3, 0.7), max: 0.7,
      });
    }
    if (state.sparks.length > 120) state.sparks.splice(0, state.sparks.length - 120);
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.mult = 1;
    state.time = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height - 120;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.dashT = 0;
    state.player.dashCool = 0;
    state.player.invuln = 0;
    state.items.length = 0;
    state.sparks.length = 0;
    emberTimer = 0.4;
    goldenTimer = GOLDEN.interval;
    wispTimer = 6;
  }

  function step(dt, dir, dash, attract) {
    let events = 0;
    const p = state.player;
    state.time += dt;
    state.wave = Math.min(WAVE.max, 1 + Math.floor(state.time / WAVE.seconds));

    // Spawning: embers quicken with the wave; golden embers stay rare;
    // wisps join from wave 2, one more every second wave.
    emberTimer -= dt;
    if (emberTimer <= 0) {
      spawnEmber(false);
      const interval = Math.max(EMBER.minInterval, EMBER.interval * Math.pow(EMBER.intervalScale, state.wave - 1));
      emberTimer = interval * random.range(0.7, 1.3);
    }
    goldenTimer -= dt;
    if (goldenTimer <= 0) {
      spawnEmber(true);
      goldenTimer = GOLDEN.interval * random.range(0.8, 1.4);
    }
    const wispTarget = Math.min(WISP.maxCount, 1 + Math.floor((state.wave - 1) / 2));
    const wisps = state.items.filter((i) => i.active && i.kind === KIND_WISP).length;
    wispTimer -= dt;
    if (!attract && wisps < wispTarget && wispTimer <= 0) {
      spawnWisp();
      wispTimer = 5;
    }

    // The keeper: steer, dash, and drift to a stop.
    if (dash && p.dashCool <= 0 && p.dashT <= 0) {
      p.dashT = PLAYER.dashTime;
      p.dashCool = PLAYER.dashCooldown;
      const fx = dir.x !== 0 || dir.y !== 0 ? dir : { x: Math.cos(p.facing), y: Math.sin(p.facing) };
      p.vx = fx.x * PLAYER.dashSpeed;
      p.vy = fx.y * PLAYER.dashSpeed;
    }
    if (p.dashT > 0) {
      p.dashT -= dt;
    } else {
      p.vx = dir.x * PLAYER.speed;
      p.vy = dir.y * PLAYER.speed;
    }
    if (p.dashCool > 0) p.dashCool -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    p.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius, p.y + p.vy * dt));
    if (dir.x !== 0 || dir.y !== 0) p.facing = Math.atan2(dir.y, dir.x);

    // Embers fall and sway; wisps hunt the keeper.
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_WISP) {
        const dx = p.x - item.x;
        const dy = p.y - item.y;
        const d = Math.hypot(dx, dy) || 1;
        item.x += (dx / d) * item.speed * dt;
        item.y += (dy / d) * item.speed * dt;
      } else {
        item.y += item.speed * dt;
        item.x += Math.sin(state.time * item.swaySpeed + item.swayPhase) * EMBER.sway * dt;
        if (item.y - item.radius > FIELD.height) item.active = false;
      }
    }

    if (!attract) {
      // Pickups and hits.
      for (const item of state.items) {
        if (!item.active) continue;
        const dx = p.x - item.x;
        const dy = p.y - item.y;
        const reach = PLAYER.radius + item.radius;
        if (dx * dx + dy * dy > reach * reach) continue;
        if (item.kind === KIND_WISP) {
          if (p.invuln > 0 || p.dashT > 0) continue;
          item.active = false;
          state.lives -= 1;
          state.combo = 0;
          state.mult = 1;
          p.invuln = PLAYER.invulnerable;
          burst(p.x, p.y, '#ff5a5a', 18);
          events |= EVENT_HIT;
          if (state.lives <= 0) events |= EVENT_OVER;
        } else {
          item.active = false;
          const base = item.kind === KIND_GOLDEN ? GOLDEN.points : EMBER.points;
          state.combo += 1;
          state.mult = Math.min(COMBO.maxMult, 1 + Math.floor(state.combo / COMBO.perStep));
          state.score += base * state.mult;
          burst(item.x, item.y, item.kind === KIND_GOLDEN ? '#ffd94d' : '#ff9d2e', item.kind === KIND_GOLDEN ? 16 : 8);
          events |= EVENT_COLLECT;
        }
      }
    }

    // Sparks fade; dead items leave the pool.
    for (const s of state.sparks) {
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
    }
    state.sparks = state.sparks.filter((s) => s.life > 0);
    state.items = state.items.filter((i) => i.active);
    return events;
  }

  return { state, reset, step };
}
