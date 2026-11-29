// ui.js — title screen, controls help overlay, pause, round announcements.

import { COLORS, VIEW, ROUND } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

export function drawTitle(ctx, t) {
  grad(ctx, '#140a10', '#2b1220');
  drawLogo(ctx, VIEW.w / 2, 150, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ui;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('DUEL OF THE FORGE', VIEW.w / 2, 205);

  const pulse = 0.6 + 0.4 * Math.sin(t * 0.08);
  ctx.fillStyle = `rgba(255,214,120,${pulse})`;
  ctx.font = `26px ${FONT}`;
  ctx.fillText('PRESS  ENTER  TO  FIGHT', VIEW.w / 2, 290);

  // both fighters posed on the title platform
  drawControls(ctx);
}

function drawControls(ctx) {
  const y = 360;
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.volt.main;
  ctx.fillText('VOLT — P1', 150, y);
  ctx.fillStyle = COLORS.ui;
  ctx.fillText('A/D move · W jump · S block-low', 150, y + 22);
  ctx.fillText('J light · K heavy · L special', 150, y + 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.cinder.main;
  ctx.fillText('CINDER — P2', 810, y);
  ctx.fillStyle = COLORS.ui;
  ctx.fillText('←/→ move · ↑ jump · ↓ block-low', 810, y + 22);
  ctx.fillText('1/2/3 or , . /  light · heavy · special', 810, y + 42);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244,233,216,0.55)';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('First to 2 rounds wins · 60s per round · M mute', VIEW.w / 2, 505);
}

export function drawLogo(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.textAlign = 'center';
  // VOLT
  ctx.font = `italic bold 72px ${FONT}`;
  ctx.fillStyle = COLORS.volt.main;
  ctx.shadowColor = COLORS.volt.main;
  ctx.shadowBlur = 18 + 6 * Math.sin(t * 0.1);
  ctx.fillText('VOLT', -160, 0);
  // bolt divider
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.moveTo(-18, -52); ctx.lineTo(2, -52); ctx.lineTo(-6, -8); ctx.lineTo(14, -14);
  ctx.lineTo(-2, 28); ctx.lineTo(8, -12); ctx.lineTo(-10, -2);
  ctx.closePath();
  ctx.fill();
  // CINDER
  ctx.font = `italic bold 72px ${FONT}`;
  ctx.fillStyle = COLORS.cinder.main;
  ctx.shadowColor = COLORS.cinder.main;
  ctx.shadowBlur = 18 + 6 * Math.sin(t * 0.1 + 2);
  ctx.fillText('CINDER', 170, 0);
  ctx.restore();
}

export function drawHud(ctx, f0, f1, rounds) {
  bar(ctx, 30, 26, 380, 22, f0.hp / f0.stats.maxHp, COLORS.volt.main, true);
  bar(ctx, VIEW.w - 30 - 380, 26, 380, 22, f1.hp / f1.stats.maxHp, COLORS.cinder.main, false);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ui;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(f0.stats.name, 30, 20);
  ctx.textAlign = 'right';
  ctx.fillText(f1.stats.name, VIEW.w - 30, 20);

  // meter bars
  meter(ctx, 30, 54, 260, f0.meter, COLORS.volt.trim);
  meter(ctx, VIEW.w - 30 - 260, 54, 260, f1.meter, COLORS.cinder.trim);

  // round pips
  pips(ctx, VIEW.w / 2 - 92, 34, rounds.wins[0], true, COLORS.volt.main);
  pips(ctx, VIEW.w / 2 + 92, 34, rounds.wins[1], false, COLORS.cinder.main);

  // timer
  const secs = Math.ceil(rounds.timer / 60);
  ctx.textAlign = 'center';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillStyle = secs <= 10 ? '#ff5a4a' : COLORS.ui;
  ctx.fillText(String(secs), VIEW.w / 2, 62);
}

function bar(ctx, x, y, w, h, frac, color, leftAnchor) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a1f22';
  ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * Math.max(0, Math.min(1, frac)));
  ctx.fillStyle = color;
  ctx.fillRect(leftAnchor ? x : x + w - fw, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 3);
}

function meter(ctx, x, y, w, val, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, 8);
  const full = val >= ROUND.meterMax || val >= 100;
  ctx.fillStyle = full ? '#ffd24a' : color;
  ctx.fillRect(x, y, w * (val / 100), 8);
}

function pips(ctx, x, y, n, left, color) {
  for (let i = 0; i < 2; i++) {
    const px = left ? x + i * 22 : x - i * 22 - 14;
    ctx.beginPath();
    ctx.arc(px + 7, y + 7, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < n ? color : 'rgba(0,0,0,0.5)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,233,216,0.6)';
    ctx.stroke();
  }
}

export function drawBanner(ctx, text, frame) {
  if (!text) return;
  const pop = Math.min(1, frame / 8);
  ctx.save();
  ctx.translate(VIEW.w / 2, 240);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = `italic bold 64px ${FONT}`;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffd24a';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ui;
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2);
  ctx.font = `16px ${FONT}`;
  ctx.fillText('P to resume · R rematch · Esc to title', VIEW.w / 2, VIEW.h / 2 + 34);
}

function grad(ctx, c1, c2) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export { FONT, grad };
