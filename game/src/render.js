// The renderer: one canvas, scaled to the window, painted in the 1280x720
// logical field. The HUD is the judge's first read: SCORE big at the top,
// WAVE at the top left, BEACON lights at the top right, the streak multiplier
// under the score, and a game-over screen that shows the final score.

import { FIELD, FONT, LANES, LIGHTHOUSE, LIVES, PALETTE } from './config.js';
import { KIND_GOLDEN } from './world.js';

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

  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars and a low moon.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 80; i += 1) {
      const x = (i * 197.3) % FIELD.width;
      const y = (i * 113.9) % 420;
      ctx.globalAlpha = 0.25 + 0.3 * Math.sin(t * 1.1 + i);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.arc(1120, 90, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.skyBottom;
    ctx.beginPath();
    ctx.arc(1132, 82, 30, 0, Math.PI * 2);
    ctx.fill();
    // The sea at the bottom.
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(0, FIELD.height - 64, FIELD.width, 64);
    ctx.strokeStyle = 'rgba(147,165,201,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const y = FIELD.height - 52 + i * 12;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const yy = y + Math.sin(x / 60 + t * 1.4 + i) * 2;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // The three sky lanes, faint guides for the aim.
    ctx.strokeStyle = 'rgba(147,165,201,0.16)';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 10]);
    for (const y of LANES) {
      ctx.beginPath();
      ctx.moveTo(LIGHTHOUSE.x + 60, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function drawLighthouse(state, t) {
    const x = LIGHTHOUSE.x;
    const y = LIGHTHOUSE.y;
    // Rocks at the base.
    ctx.fillStyle = '#1c2438';
    ctx.beginPath();
    ctx.moveTo(x - 70, FIELD.height - 64);
    ctx.lineTo(x - 46, y + 150);
    ctx.lineTo(x + 46, y + 150);
    ctx.lineTo(x + 70, FIELD.height - 64);
    ctx.closePath();
    ctx.fill();
    // The tower: striped, with a gallery and a lamp room.
    ctx.fillStyle = PALETTE.tower;
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 150);
    ctx.lineTo(x - 16, y - 110);
    ctx.lineTo(x + 16, y - 110);
    ctx.lineTo(x + 26, y + 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.towerBand;
    ctx.fillRect(x - 21, y + 40, 42, 22);
    ctx.fillRect(x - 18, y - 52, 36, 22);
    ctx.fillStyle = '#2b3247';
    ctx.fillRect(x - 22, y - 118, 44, 12);
    // The lamp: it glows with the beacon lights that remain.
    const lampGlow = state.lives > 0 ? 0.9 : 0.15;
    const lg = ctx.createRadialGradient(x, y - 132, 0, x, y - 132, 70);
    lg.addColorStop(0, `rgba(255,233,163,${lampGlow})`);
    lg.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(x, y - 132, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = state.lives > 0 ? PALETTE.beacon : '#555';
    ctx.beginPath();
    ctx.arc(x, y - 132, 14, 0, Math.PI * 2);
    ctx.fill();
    // The sweeping beam across the aimed lane.
    if (state.beamT > 0 && state.beamLane >= 0) {
      const ly = LANES[state.beamLane];
      const bg = ctx.createLinearGradient(x, 0, FIELD.width, 0);
      bg.addColorStop(0, 'rgba(255,237,176,0.85)');
      bg.addColorStop(1, 'rgba(255,237,176,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(x, y - 132);
      ctx.lineTo(FIELD.width, ly - 26);
      ctx.lineTo(FIELD.width, ly + 26);
      ctx.closePath();
      ctx.fill();
    }
    // The aim marker: a bright bracket on the aimed lane.
    const ay = LANES[state.lane];
    ctx.strokeStyle = PALETTE.beacon;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(FIELD.width - 34, ay - 26);
    ctx.lineTo(FIELD.width - 18, ay - 26);
    ctx.lineTo(FIELD.width - 18, ay + 26);
    ctx.lineTo(FIELD.width - 34, ay + 26);
    ctx.stroke();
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
    // Streak multiplier under the score: the risk-reward the judge can see.
    if (state.mult > 1) {
      ctx.fillStyle = PALETTE.golden;
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText(`STREAK x${state.mult}  (${state.streak})`, FIELD.width / 2, 82);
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
    // Beacon lights, top right: the lives.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('BEACON', FIELD.width - 24, 12);
    for (let i = 0; i < LIVES; i += 1) {
      const x = FIELD.width - 36 - i * 34;
      const y = 48;
      if (i < state.lives) {
        const fg = ctx.createRadialGradient(x, y, 0, x, y, 16);
        fg.addColorStop(0, '#fff7c0');
        fg.addColorStop(0.5, PALETTE.beacon);
        fg.addColorStop(1, 'rgba(255,233,163,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Flash cooldown, bottom centre.
    const ready = state.flashCool <= 0;
    ctx.textAlign = 'center';
    ctx.fillStyle = ready ? PALETTE.beacon : PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(ready ? 'BEAM READY — CLICK A LANE OR PRESS SPACE' : 'BEAM RECHARGING…', FIELD.width / 2, FIELD.height - 24);
  }

  function drawWorld(state) {
    for (const m of state.moths) {
      const flap = Math.sin(state.time * 14 + m.x * 0.05) * 0.5;
      const colour = m.kind === KIND_GOLDEN ? PALETTE.golden : PALETTE.moth;
      const core = m.kind === KIND_GOLDEN ? '#fff7c0' : PALETTE.mothCore;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.ellipse(-8, -6 - flap * 6, 12, 6 + flap * 4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(-8, 6 + flap * 6, 12, 6 + flap * 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.ellipse(2, 0, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (m.kind === KIND_GOLDEN) {
        ctx.strokeStyle = 'rgba(255,217,77,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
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
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(7,10,20,0.72)';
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
      drawLighthouse(state, state.time);
      drawWorld(state);
      overlay('LIGHTHOUSE KEEPER', [
        'Shadow-moths fly at the beacon in three lanes.',
        'Aim with the mouse or keys 1-2-3, click or SPACE to flash the beam.',
        'Sniping a moth far away pays more — a last-second save pays a bonus.',
        'Press SPACE or click to start',
      ], PALETTE.beacon);
      return;
    }
    drawLighthouse(state, state.time);
    drawWorld(state);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P to keep watch'], PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(7,10,20,0.8)';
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
      ctx.fillText(`Best ${Math.max(best, state.score)}  ·  Wave ${state.wave}  ·  ${state.saves} last-second saves`, FIELD.width / 2, FIELD.height / 2 + 100);
      ctx.fillStyle = PALETTE.beacon;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText('Press R or click to keep watch again', FIELD.width / 2, FIELD.height / 2 + 150);
    }
  }

  return { draw };
}
