// projectiles.js — Volt's plasma bolt: travels flat, dies at walls or on hit.

import { WORLD, COLORS } from './config.js';

export class Projectile {
  constructor(owner, x, y, dir) {
    this.owner = owner;          // Fighter ref (cannot hit its own)
    this.x = x; this.y = y;
    this.vx = dir * 7.5;
    this.damage = 12;
    this.color = COLORS.volt.main;
    this.w = 26; this.h = 14;
    this.life = 180;
    this.dead = false;
    this.age = 0;
  }

  hitbox() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }

  step(effects) {
    this.age++;
    this.x += this.vx;
    this.life--;
    if (this.x < WORLD.leftWall - 30 || this.x > WORLD.rightWall + 30 || this.life <= 0) this.dead = true;
    if (this.age % 2 === 0) effects.sparks(this.x, this.y, 1, '#8ff6ff', 1.5);
  }
}

export function stepProjectiles(projectiles, effects) {
  for (const p of projectiles) p.step(effects);
  return projectiles.filter((p) => !p.dead);
}

// Spawn when Volt's special reaches its active frame.
export function maybeFireSpecial(fighter, projectiles) {
  if (fighter.key !== 'volt' || fighter.state !== 'attack' || !fighter.move) return;
  const m = fighter.move;
  if (m.projectile && !fighter.hitConfirmed && m.frame === m.startup + 1) {
    fighter.hitConfirmed = true; // the "hit" is the spawn itself
    const dir = fighter.facing;
    projectiles.push(new Projectile(fighter, fighter.x + dir * 30, fighter.y - 62, dir));
  }
}
