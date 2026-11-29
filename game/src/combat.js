// combat.js — hitbox/hurtbox resolution, hitstop freeze, block vs chip damage,
// combo scaling, meter gain, knockback routing.

import { COMBAT, METER } from './config.js';
import { hurtbox, boxesOverlap } from './world.js';

// Returns an array of events for the frame: {type:'hit'|'block', ...}
export function resolveCombat(attacker, defender, effects, audio, projectiles) {
  const events = [];
  if (attacker.state !== 'attack' || attacker.hitConfirmed) return events;
  const hb = attacker.hitbox();
  if (!hb) return events;
  const box = hurtbox(defender);
  if (!boxesOverlap(hb, box)) return events;

  attacker.hitConfirmed = true;
  const move = attacker.move;
  const blocked = defender.blocking && defender.state !== 'attack';

  if (blocked) {
    const chip = Math.max(1, Math.round(move.damage * COMBAT.chipFactor));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.enterBlockstun(COMBAT.blockstun);
    defender.vx = attacker.facing * 2.2;
    attacker.meter = Math.min(METER.max, attacker.meter + METER.gainLight);
    defender.meter = Math.min(METER.max, defender.meter + METER.gainTaken * 0.5);
    effects.sparks(box.x + box.w / 2, box.y + box.h / 2, 8, '#cfd6ff', 4);
    effects.ring(defender.x, defender.y - 40, '#9fb4ff', 34);
    effects.addShake(2);
    audio.block();
    events.push({ type: 'block', attacker, defender, chip });
  } else {
    const scale = Math.pow(COMBAT.comboScaling, defender.comboCount);
    const dmg = Math.max(2, Math.round(move.damage * scale));
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.comboCount++;
    defender.lastHitBy = attacker.key;
    const heavy = move.knock === 'heavy';
    defender.enterHitstun(heavy ? COMBAT.hitstunHeavy : COMBAT.hitstunLight, move.knock, attacker.facing);
    attacker.meter = Math.min(METER.max, attacker.meter + (heavy ? METER.gainHeavy : METER.gainLight));
    defender.meter = Math.min(METER.max, defender.meter + METER.gainTaken);

    const hx = defender.x, hy = defender.y - 60;
    effects.sparks(hx, hy, heavy ? 22 : 12, heavy ? '#ffd24a' : '#fff2c8', heavy ? 7 : 5);
    effects.ring(hx, hy, heavy ? '#ffb340' : '#ffe9a0', heavy ? 80 : 44);
    effects.addShake(heavy ? 9 : 3);
    audio.hit(heavy);
    events.push({ type: 'hit', attacker, defender, dmg, heavy, combo: defender.comboCount });
  }
  return events;
}

// Projectile hits share the same block/chip path.
export function resolveProjectileHit(proj, defender, effects, audio) {
  const box = hurtbox(defender);
  if (!boxesOverlap(proj.hitbox(), box)) return null;
  const blocked = defender.blocking;
  proj.dead = true;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - Math.max(1, Math.round(proj.damage * COMBAT.chipFactor)));
    defender.enterBlockstun(COMBAT.blockstun);
    effects.sparks(box.x + box.w / 2, box.y + box.h / 2, 10, '#9ff', 4);
    audio.block();
    return { type: 'block', defender };
  }
  defender.hp = Math.max(0, defender.hp - proj.damage);
  defender.comboCount++;
  defender.enterHitstun(COMBAT.hitstunHeavy, 'heavy', Math.sign(proj.vx) || 1);
  effects.sparks(box.x + box.w / 2, box.y + box.h / 2, 24, proj.color, 7);
  effects.ring(box.x + box.w / 2, box.y + box.h / 2, proj.color, 90);
  effects.addShake(8);
  audio.hit(true);
  return { type: 'hit', defender, dmg: proj.damage, heavy: true };
}
