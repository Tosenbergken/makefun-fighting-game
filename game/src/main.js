// main.js — boot, fixed-timestep 60Hz loop, screen state machine
// (title → fight → matchEnd), scene jumps via ?scene=title|fight|special|ko.

import { VIEW } from './config.js';
import { Input } from './input.js';
import { Fighter } from './fighters.js';
import { Rounds } from './rounds.js';
import { Effects } from './effects.js';
import { Audio } from './audio.js';
import { resolveCombat, resolveProjectileHit } from './combat.js';
import { resolvePushboxes, updateFacing } from './world.js';
import { maybeFireSpecial, stepProjectiles } from './projectiles.js';
import { drawBackground, drawFighter, drawProjectile, drawParticles, drawKOFlash } from './render.js';
import { drawTitle, drawHud, drawBanner, drawPause, drawLogo, grad } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const SCENE = params.get('scene') || null;

const input = new Input();
const audio = new Audio();
const effects = new Effects();
const rounds = new Rounds();

let screen = 'title';          // title | fight
let paused = false;
let hitstop = 0;
let time = 0;
let restageTimer = 0;
let f0, f1, projectiles;

function newMatch() {
  f0 = new Fighter(0, 'volt', 320, 1);
  f1 = new Fighter(1, 'cinder', 640, -1);
  projectiles = [];
  rounds.reset();
  hitstop = 0;
}

function startFight() {
  newMatch();
  screen = 'fight';
  rounds.beginFight();
}

if (SCENE === 'fight' || SCENE === 'special' || SCENE === 'ko') {
  // deterministic scene jumps for reproducible screenshots
  startFight();
  if (SCENE === 'fight') { seedFight(); }
  if (SCENE === 'special') { seedSpecial(); }
  if (SCENE === 'ko') { seedKO(); }
}

function seedFight() {
  // staged mid-exchange: Cinder attacking, Volt blocking, hit spark frozen
  f1.x = 500; f0.x = 430;
  f1.startMove('heavy');
  f1.move.frame = f1.move.startup + 2;
  f0.blocking = true; f0.state = 'block';
  f0.hp = 78; f1.hp = 84;
  f0.meter = 45; f1.meter = 62;
  f0.comboCount = 0;
  hitstop = 6;
  effects.sparks(f0.x + 20, f0.y - 64, 16, '#fff2c8', 6);
  effects.ring(f0.x, f0.y - 60, '#ffb340', 60);
  effects.addShake(7);
  rounds.phase = 'fight'; rounds.timer = 60 * 60 - 900;
}

function seedSpecial() {
  // Volt firing a plasma bolt mid-flight with particle trail
  f0.x = 300; f1.x = 660;
  projectiles.push(new Bolt(430, f0.y - 62, 1));
  f0.state = 'attack';
  f0.move = { ...f0.moves.special, frame: f0.moves.special.startup + 4, kind: 'special', name: 'plasma-bolt' };
  f1.hp = 70; f0.hp = 90;
  f0.meter = 60; f1.meter = 30;
  effects.sparks(430, f0.y - 62, 20, '#8ff6ff', 5);
  effects.ring(430, f0.y - 62, '#4fe3ff', 70);
  rounds.phase = 'fight'; rounds.timer = 60 * 60 - 1200;
}

function seedKO() {
  // KO moment: Cinder downed, Volt posing, depleted health bar
  f1.hp = 0; f0.hp = 33;
  f1.enterKO();
  f0.winPose = true;
  f0.x = 560; f1.x = 420;
  rounds.declare(0, f0, f1);
  rounds.banner = 'K.O.';
  rounds.timer = 60 * 60 - 2600;
  rounds.phaseFrame = 40;
  effects.addFlash(18);
  effects.sparks(f1.x, f1.y - 70, 30, '#ffd24a', 8);
  effects.ring(f1.x, f1.y - 70, '#ffb340', 110);
  effects.addShake(12);
}

// Re-emit the staged particles (not full re-seed) so the pose stays alive.
function restageScene() {
  if (SCENE === 'fight') {
    f1.move.frame = f1.move.startup + 2;
    f0.state = 'block'; f0.blocking = true;
    effects.sparks(f0.x + 20, f0.y - 64, 8, '#fff2c8', 7);
    effects.ring(f0.x + 14, f0.y - 62, '#ffb340', 46);
  } else if (SCENE === 'special') {
    for (const p of projectiles) p.x = 430;
    f0.move.frame = f0.move.startup + 4;
    effects.sparks(430, f0.y - 62, 3, '#8ff6ff', 5);
  } else if (SCENE === 'ko') {
    f1.state = 'ko'; f0.winPose = true;
    effects.sparks(f1.x, f1.y - 70, 2, '#ffd24a', 6);
  }
}

// Minimal bolt import shim used by scene seeds (mirrors projectiles.js shape)
function Bolt(x, y, dir) {
  return {
    owner: f0, x, y, vx: dir * 7.5, damage: 12,
    color: '#4fe3ff', w: 26, h: 14, life: 180, dead: false, age: 0,
    hitbox() { return { x: this.x - 13, y: this.y - 7, w: 26, h: 14 }; },
    step() { this.x += this.vx; this.age++; },
  };
}

function simFrame() {
  input.poll();
  if (screen !== 'fight') return;

  // Seeded screenshot scenes hold a stable staged pose: freeze the sim and
  // periodically refresh the staged particles so renders are reproducible.
  if (SCENE) {
    hitstop = 1;
    restageTimer = (restageTimer + 1) % 24;
    if (restageTimer === 0) restageScene();
    return;
  }

  // Inputs only drive fighters during active play
  const fighting = rounds.phase === 'fight' && !rounds.matchOver;

  if (hitstop > 0) {
    hitstop--;
    return; // freeze everything during impact frames
  }

  // Attack intents (buffered)
  if (fighting) {
    for (const [f, idx] of [[f0, 0], [f1, 1]]) {
      const act = input.consumeAttack(idx, f.canAct());
      if (act) {
        const ok = f.startMove(act);
        if (ok && (act === 'light' || act === 'heavy')) audio.whoosh();
        if (ok && act === 'special') audio.special();
      }
    }
  }

  f0.step(fighting ? input : null);
  f1.step(fighting ? input : null);
  resolvePushboxes(f0, f1);
  updateFacing(f0, f1, f0.canAct() && f1.canAct() && fighting);

  maybeFireSpecial(f0, projectiles);
  maybeFireSpecial(f1, projectiles);

  // combat resolution both directions
  const ev0 = resolveCombat(f0, f1, effects, audio, projectiles);
  const ev1 = resolveCombat(f1, f0, effects, audio, projectiles);
  for (const ev of [...ev0, ...ev1]) {
    if (ev.type === 'hit') {
      hitstop = ev.heavy ? 8 : 5;
      if (ev.defender.hp <= 0) {
        effects.addFlash(26);
        effects.addShake(14);
        audio.ko();
      }
    }
  }

  stepProjectiles(projectiles, effects);
  for (const p of projectiles) {
    if (p.owner === f0) resolveProjectileHit(p, f1, effects, audio);
    else resolveProjectileHit(p, f0, effects, audio);
  }
  projectiles = projectiles.filter((p) => !p.dead);

  // ambient embers
  if (time % 9 === 0) effects.embers(Math.random() * VIEW.w, 440 + Math.random() * 20, 1);

  const action = rounds.step(f0, f1);
  if (action === 'match-end') {
    // stay on the match end banner; Enter rematches
  }
}

function render() {
  ctx.save();
  if (effects.shake > 0) {
    ctx.translate((Math.random() - 0.5) * effects.shake, (Math.random() - 0.5) * effects.shake);
  }

  if (screen === 'title') {
    drawTitle(ctx, time);
    ctx.restore();
    return;
  }

  drawBackground(ctx, time, effects);
  drawFighter(ctx, f1, time, effects);
  drawFighter(ctx, f0, time, effects);
  for (const p of projectiles) drawProjectile(ctx, p);
  drawParticles(ctx, effects);
  drawHud(ctx, f0, f1, rounds);
  drawBanner(ctx, rounds.banner, rounds.phaseFrame);
  drawKOFlash(ctx, effects);
  ctx.restore();

  if (paused) drawPause(ctx);
}

// fixed-timestep loop: accumulate real time, simulate at 60Hz.
// Ticks come from a Web Worker (blob URL, no network) because hidden tabs
// throttle timers/rAF heavily; workers keep the sim at real-time rate.
const STEP = 1000 / 60;
let acc = 0, last = performance.now();

function tick() {
  const now = performance.now();
  acc += now - last;
  last = now;
  if (acc > 250) acc = 250; // avoid spiral
  let painted = false;
  while (acc >= STEP) {
    time++;
    if (!paused) simFrame();
    effects.step();
    acc -= STEP;
    painted = true;
  }
  if (painted || screen === 'title') render();
}

try {
  const tickSrc = 'setInterval(() => postMessage(0), 1000/120);';
  const worker = new Worker(URL.createObjectURL(new Blob([tickSrc], { type: 'text/javascript' })));
  worker.onmessage = tick;
} catch {
  setInterval(tick, 1000 / 120); // fallback if workers are unavailable
}

// global keys: Enter start/rematch, P pause, R rematch, Esc title, M mute
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter') {
    audio.ensure(); audio.blip();
    if (screen === 'title') startFight();
    else if (rounds.matchOver) startFight();
  }
  if (e.code === 'KeyP' && screen === 'fight') { paused = !paused; audio.blip(); }
  if (e.code === 'KeyR' && screen === 'fight') startFight();
  if (e.code === 'Escape' && screen === 'fight') { screen = 'title'; }
  if (e.code === 'KeyM') { audio.enabled = !audio.enabled; }
});

// Test hook: read-only view of the sim for scripted self-tests.
window.__game = {
  get state() {
    return screen === 'fight' ? {
      screen, phase: rounds.phase, banner: rounds.banner, round: rounds.roundNo,
      wins: [...rounds.wins], timer: rounds.timer, matchOver: rounds.matchOver,
      hp: [f0.hp, f1.hp], meter: [f0.meter, f1.meter],
      state01: [f0.state, f1.state], x: [f0.x, f1.x],
      projectiles: projectiles.length,
    } : { screen };
  },
};
