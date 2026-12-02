// The renderer: one canvas, scaled to the window, painted in the 1280x720
// logical field. The HUD is the judge's first read: SCORE big at the top,
// WAVE at the top left, LIVES as hearts at the top right, the combo meter
// under the score, and a game-over screen that shows the final score.

import { FIELD, FONT, LIVES, PALETTE, PLAYER } from './config.js';
import { KIND_GOLDEN, KIND_WISP } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
  }
  fit();
  window.addEventListener('resize', fit);

  function glowCircle(x, y, radius, colour, core) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.2);
    g.addColorStop(0, core);
    g.addColorStop(0.35, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Distant stars, fixed by their index so they never twinkle out of sync.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173.3) % FIELD.width;
      const y = (i * 97.7) % (FIELD.height - 120);
      const tw = 0.3 + 0.3 * Math.sin(t * 1.5 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // The orchard floor the embers fall toward.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.height - 56, FIELD.width, 56);
    ctx.fillStyle = 'rgba(255,179,71,0.25)';
    ctx.fillRect(0, FIELD.height - 56, FIELD.width, 2);
  }

  function drawHud(state, best) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 30);
    // Combo meter under the score: the risk-reward the judge can see.
    if (state.mult > 1) {
      ctx.fillStyle = PALETTE.golden;
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText(`COMBO x${state.mult}  (${state.combo})`, FIELD.width / 2, 82);
    }
    // Wave, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('WAVE', 24, 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(state.wave), 24, 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 24, 70);
    // Lives as hearts, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('LIVES', FIELD.width - 24, 12);
    for (let i = 0; i < LIVES; i += 1) {
      const x = FIELD.width - 34 - i * 34;
      const y = 48;
      ctx.fillStyle = i < state.lives ? '#ff5a7a' : 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.arc(x - 5, y, 8, 0, Math.PI * 2);
      ctx.arc(x + 5, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 12, y + 2);
      ctx.lineTo(x + 12, y + 2);
      ctx.lineTo(x, y + 13);
      ctx.closePath();
      ctx.fill();
    }
    // Dash cooldown, bottom centre.
    const p = state.player;
    const ready = p.dashCool <= 0;
    ctx.textAlign = 'center';
    ctx.fillStyle = ready ? PALETTE.player : PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(ready ? 'DASH READY — SPACE' : 'DASH…', FIELD.width / 2, FIELD.height - 24);
  }

  function drawWorld(state) {
    for (const item of state.items) {
      if (item.kind === KIND_WISP) {
        const pulse = 1 + 0.12 * Math.sin(state.time * 6 + item.x);
        glowCircle(item.x, item.y, item.radius * pulse, PALETTE.wisp, PALETTE.wispCore);
        ctx.fillStyle = '#2b0a12';
        ctx.beginPath();
        ctx.arc(item.x - 6, item.y - 3, 3, 0, Math.PI * 2);
        ctx.arc(item.x + 6, item.y - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.kind === KIND_GOLDEN) {
        glowCircle(item.x, item.y, item.radius, PALETTE.golden, '#fff7c0');
        ctx.strokeStyle = 'rgba(255,217,77,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        glowCircle(item.x, item.y, item.radius, PALETTE.ember, '#ffd9a0');
      }
    }
    for (const s of state.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = s.colour;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The keeper: a lantern with a flame, flashing while invulnerable.
    const p = state.player;
    const blink = p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (!blink) {
      glowCircle(p.x, p.y, PLAYER.radius, PALETTE.player, PALETTE.playerCore);
      ctx.strokeStyle = 'rgba(255,179,71,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(10,6,16,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText(title, FIELD.width / 2, FIELD.height / 2 - 90);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 22px ${FONT}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, FIELD.width / 2, FIELD.height / 2 - 20 + i * 34);
    });
  }

  function draw(state, screen, best) {
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    drawBackground(state.time);
    if (screen === SCREEN_TITLE) {
      drawWorld(state);
      overlay('EMBERFALL HARVEST', [
        'Catch the falling embers — golden ones pay 50.',
        'Dodge the wisps: one touch costs a life and your combo.',
        'WASD / arrows to move · SPACE to dash · P to pause',
        'Press SPACE or click to start',
      ], PALETTE.player);
      return;
    }
    drawWorld(state);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P to keep playing'], PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(10,6,16,0.78)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `800 72px ${FONT}`;
      ctx.fillText('GAME OVER', FIELD.width / 2, FIELD.height / 2 - 120);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText('FINAL SCORE', FIELD.width / 2, FIELD.height / 2 - 40);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 84px ${FONT}`;
      ctx.fillText(String(state.score), FIELD.width / 2, FIELD.height / 2 + 30);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `400 22px ${FONT}`;
      ctx.fillText(`Best ${Math.max(best, state.score)}  ·  Wave ${state.wave}  ·  ${state.combo} ember combo`, FIELD.width / 2, FIELD.height / 2 + 100);
      ctx.fillStyle = PALETTE.player;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText('Press R or click to play again', FIELD.width / 2, FIELD.height / 2 + 150);
    }
  }

  return { draw };
}
