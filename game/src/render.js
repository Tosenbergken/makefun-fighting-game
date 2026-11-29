// render.js — canvas drawing: parallax forge background, stylized vector
// fighters, projectile, particles, HUD and KO flash.

import { VIEW, WORLD, COLORS, BODY } from './config.js';
import { hurtbox } from './world.js';
import { FONT } from './ui.js';

export function drawBackground(ctx, t, effects) {
  // sky gradient
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#120a18');
  g.addColorStop(0.55, '#2b1220');
  g.addColorStop(1, '#3a1610');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // far glow of the great forge (parallax slow drift)
  const fx = VIEW.w / 2 + Math.sin(t * 0.01) * 14;
  const fg = ctx.createRadialGradient(fx, 330, 20, fx, 330, 300);
  fg.addColorStop(0, 'rgba(255,110,40,0.5)');
  fg.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 60, VIEW.w, 380);

  // distant gantries (layer 1, slow)
  ctx.fillStyle = 'rgba(20,10,14,0.85)';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 240 + t * 0.12) % (VIEW.w + 200)) - 100;
    ctx.fillRect(bx, 210, 46, 200);
    ctx.fillRect(bx - 12, 210, 70, 14);
  }

  // chain links (layer 2)
  ctx.strokeStyle = 'rgba(60,34,30,0.9)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const cx = 120 + i * 240;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 140 + Math.sin(t * 0.02 + i) * 6);
    ctx.stroke();
  }

  // lava river behind fighters
  const lg = ctx.createLinearGradient(0, 380, 0, WORLD.groundY);
  lg.addColorStop(0, 'rgba(255,90,31,0)');
  lg.addColorStop(1, 'rgba(255,120,40,0.55)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 380, VIEW.w, WORLD.groundY - 380);
  // lava bubbles
  ctx.fillStyle = '#ffb340';
  for (let i = 0; i < 7; i++) {
    const bx = (i * 151 + t * 0.35) % VIEW.w;
    const by = 440 - ((t * 0.6 + i * 97) % 46);
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(bx, by, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // floor slab
  ctx.fillStyle = '#241016';
  ctx.fillRect(0, WORLD.groundY, VIEW.w, VIEW.h - WORLD.groundY);
  ctx.fillStyle = '#4a231a';
  ctx.fillRect(0, WORLD.groundY, VIEW.w, 6);
  // floor glow seams
  ctx.fillStyle = 'rgba(255,110,40,0.35)';
  for (let i = 0; i < 6; i++) {
    const sx = (i * 180 + ((t * 0.5) % 180)) % VIEW.w;
    ctx.fillRect(sx, WORLD.groundY + 14, 60, 3);
  }
}

// Fighter as a stylized silhouette: distinct shapes per character.
export function drawFighter(ctx, f, t, effects) {
  const c = COLORS[f.key];
  const dir = f.facing;
  ctx.save();
  ctx.translate(f.x, f.y);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') { ctx.rotate(dir * 1.35); ctx.translate(0, -14); }

  const h = f.crouching ? BODY.crouchH : BODY.hurtboxH;
  const bob = f.state === 'idle' ? Math.sin(t * 0.15) * 2 : 0;
  const lean = f.state === 'walk' ? dir * 0.06 : 0;
  ctx.rotate(lean);

  // legs
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  const stride = f.state === 'walk' ? Math.sin(t * 0.3) * 9 : 4;
  ctx.beginPath();
  ctx.moveTo(-6, -h * 0.42); ctx.lineTo(-6 - stride, 0);
  ctx.moveTo(6, -h * 0.42); ctx.lineTo(6 + stride, 0);
  ctx.stroke();

  // torso (Volt: angular coil; Cinder: bulky furnace wedge)
  ctx.fillStyle = c.main;
  if (f.key === 'volt') {
    ctx.beginPath();
    ctx.moveTo(-14, -h * 0.45);
    ctx.lineTo(-9, -h * 0.95);
    ctx.lineTo(10, -h * 0.98);
    ctx.lineTo(15, -h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.fillRect(-6, -h * 0.86, 12, 26); // coil core
    ctx.fillStyle = c.dark;
    ctx.fillRect(-6, -h * 0.8, 12, 3);
    ctx.fillRect(-6, -h * 0.72, 12, 3);
  } else {
    ctx.beginPath();
    ctx.moveTo(-16, -h * 0.42);
    ctx.lineTo(-12, -h * 0.92);
    ctx.lineTo(13, -h * 0.92);
    ctx.lineTo(17, -h * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.fillRect(-6, -h * 0.82, 13, 20); // furnace mouth
    ctx.fillStyle = '#ffd9a8';
    ctx.fillRect(-3, -h * 0.78, 7, 12); // inner glow
  }

  // head + crest
  ctx.fillStyle = c.trim;
  ctx.beginPath();
  ctx.arc(dir * 3, -h - 8 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.dark;
  // eye slit facing forward
  ctx.fillRect(dir * 3 + dir * 2, -h - 11 + bob, 7, 3);
  // crest
  ctx.beginPath();
  if (f.key === 'volt') {
    ctx.moveTo(dir * 3 - 4, -h - 17 + bob);
    ctx.lineTo(dir * 3, -h - 30 + bob);
    ctx.lineTo(dir * 3 + 4, -h - 17 + bob);
  } else {
    ctx.moveTo(dir * 3 - 6, -h - 16 + bob);
    ctx.lineTo(dir * 3 + 6, -h - 16 + bob);
    ctx.lineTo(dir * 3, -h - 26 + bob);
  }
  ctx.closePath();
  ctx.fillStyle = c.main;
  ctx.fill();

  // arms + weapon arc during attack
  const m = f.state === 'attack' && f.move ? f.move : null;
  if (m) {
    const phase = m.frame;
    const wind = Math.min(1, phase / m.startup);
    const swing = phase > m.startup && phase <= m.startup + m.active ? 1 : Math.max(0, 1 - (phase - m.startup - m.active) / m.recovery);
    ctx.strokeStyle = c.main;
    ctx.lineWidth = 8;
    const ang = wind < 1 ? -wind * 1.6 : (-1.6 + swing * 2.6) * (m.kind === 'light' ? 0.6 : 1);
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.78);
    const ax = dir * Math.cos(ang) * 40, ay = -h * 0.78 + Math.sin(ang) * 40;
    ctx.lineTo(ax, ay);
    ctx.stroke();
    // blade/shard
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + dir * Math.cos(ang) * 34, ay + Math.sin(ang) * 34);
    ctx.stroke();
  } else {
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-10, -h * 0.78); ctx.lineTo(-14 - stride * 0.6, -h * 0.45);
    ctx.moveTo(10, -h * 0.78); ctx.lineTo(14 + stride * 0.6, -h * 0.45);
    ctx.stroke();
  }

  ctx.restore();

  // winner pose: raised arm with triumphant glow
  if (f.winPose) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -BODY.hurtboxH * 0.8);
    ctx.lineTo(dir * 10, -BODY.hurtboxH - 34);
    ctx.stroke();
    const glow = ctx.createRadialGradient(dir * 10, -BODY.hurtboxH - 40, 2, dir * 10, -BODY.hurtboxH - 40, 26);
    glow.addColorStop(0, c.main);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dir * 10, -BODY.hurtboxH - 40, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // block spark shield
  if (f.blocking) {
    ctx.strokeStyle = 'rgba(190,210,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x + dir * 18, f.y - 55, 22, -Math.PI / 2 + dir * 0.4, Math.PI / 2 + dir * 0.4);
    ctx.stroke();
  }

  // combo counter over victim
  if (f.comboCount >= 2) {
    ctx.textAlign = 'center';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = '#ffd24a';
    ctx.fillText(`${f.comboCount} HIT`, f.x, f.y - h - 34);
  }
}

export function drawProjectile(ctx, p) {
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 20);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.4, p.color);
  g.addColorStop(1, 'rgba(79,227,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawParticles(ctx, effects) {
  for (const p of effects.particles) {
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const r of effects.rings) {
    ctx.globalAlpha = r.life / r.maxLife;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawKOFlash(ctx, effects) {
  if (effects.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${effects.flash / 26})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}
