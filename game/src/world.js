// world.js — physics: gravity, ground clamp, pushbox separation, facing and
// corner logic. Fighters never pass through each other or the arena walls.

import { WORLD, BODY } from './config.js';

export function stepPhysics(f) {
  f.vy += WORLD.gravity * f.weightMul;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= WORLD.groundY) {
    f.y = WORLD.groundY;
    if (f.state === 'jump' || f.airborne) {
      f.airborne = false;
      f.landed = true; // consumed by state machine for dust effects
    }
    f.vy = 0;
    f.vx *= WORLD.friction;
  } else {
    f.airborne = true;
  }
}

export function clampWalls(f) {
  const half = WORLD.pushboxW / 2;
  if (f.x - half < WORLD.leftWall) { f.x = WORLD.leftWall + half; f.vx = 0; }
  if (f.x + half > WORLD.rightWall) { f.x = WORLD.rightWall - half; f.vx = 0; }
}

// Pushboxes: separate both fighters horizontally so they cannot overlap.
export function resolvePushboxes(a, b) {
  const gap = WORLD.bodyGap;
  const d = b.x - a.x;
  const overlap = gap - Math.abs(d);
  if (overlap > 0 && Math.abs(a.y - b.y) < WORLD.pushboxH) {
    const dir = d >= 0 ? 1 : -1;
    // corner: push the fighter with room; if both pinned, split evenly
    const aRoom = dir > 0 ? WORLD.rightWall - a.x : a.x - WORLD.leftWall;
    const bRoom = dir > 0 ? b.x - WORLD.leftWall : WORLD.rightWall - b.x;
    const aCan = aRoom > overlap / 2, bCan = bRoom > overlap / 2;
    const shiftA = aCan && bCan ? overlap / 2 : aCan ? overlap : 0;
    const shiftB = aCan && bCan ? overlap / 2 : bCan ? overlap : 0;
    a.x -= dir * shiftA;
    b.x += dir * shiftB;
  }
}

export function updateFacing(a, b, allowTurn) {
  if (!allowTurn) return;
  a.facing = b.x >= a.x ? 1 : -1;
  b.facing = a.x >= b.x ? 1 : -1;
}

// Hurtbox for a fighter: standing or crouching rectangle.
export function hurtbox(f) {
  const h = f.crouching ? BODY.crouchH : BODY.hurtboxH;
  return { x: f.x - BODY.hurtboxW / 2, y: f.y - h, w: BODY.hurtboxW, h };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
