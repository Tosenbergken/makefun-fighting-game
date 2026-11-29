// fighters.js — Fighter class: state machine (idle/walk/jump/crouch/block/
// attack/hitstun/blockstun/ko) with startup-active-recovery frame data per move.

import { WORLD, COMBAT, METER, BODY } from './config.js';
import { MOVES, FIGHTER_STATS } from './moves.js';
import { stepPhysics, clampWalls } from './world.js';

export class Fighter {
  constructor(id, key, x, facing) {
    this.id = id;
    this.key = key;               // 'volt' | 'cinder'
    this.stats = FIGHTER_STATS[key];
    this.moves = MOVES[key];
    this.x = x; this.y = WORLD.groundY;
    this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.hp = this.stats.maxHp;
    this.meter = this.stats.meterStart;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;             // active move data
    this.airborne = false;
    this.landed = false;
    this.crouching = false;
    this.blocking = false;
    this.blockLow = false;
    this.comboCount = 0;
    this.hitConfirmed = false;    // one hit per attack instance
    this.weightMul = this.stats.weight;
    this.walkMul = this.stats.walkMul;
    this.winPose = false;
    this.lastHitBy = null;
  }

  canAct() {
    return ['idle', 'walk', 'crouch', 'block', 'jump'].includes(this.state);
  }

  startMove(name) {
    const m = this.moves[name];
    if (!m) return false;
    if (m.cost) {
      if (this.meter < m.cost) return false;
      this.meter -= m.cost;
    }
    this.move = { ...m, name, frame: 0, kind: name };
    this.state = 'attack';
    this.stateFrame = 0;
    this.hitConfirmed = false;
    if (m.rise) { this.vx = this.facing * m.riseVx; this.vy = m.riseVy; }
    return true;
  }

  enterHitstun(frames, knock, dir) {
    this.state = 'hitstun';
    this.stateFrame = 0;
    this.hitstunFrames = frames;
    this.move = null;
    this.vx = dir * (knock === 'heavy' ? COMBAT.knockbackHeavy : COMBAT.knockbackLight);
    if (knock === 'heavy') this.vy = COMBAT.popUp;
    this.crouching = false;
    this.blocking = false;
  }

  enterBlockstun(frames) {
    this.state = 'blockstun';
    this.stateFrame = 0;
    this.blockstunFrames = frames;
  }

  enterKO() {
    this.state = 'ko';
    this.stateFrame = 0;
    this.vy = -6; this.vx = -this.facing * 3;
  }

  step(input) {
    this.stateFrame++;
    this.landed = false;

    switch (this.state) {
      case 'idle':
      case 'walk':
      case 'crouch':
      case 'block':
        this.groundedControl(input);
        break;
      case 'jump':
        this.airControl(input);
        break;
      case 'attack':
        this.attackStep();
        break;
      case 'hitstun':
        if (this.stateFrame >= this.hitstunFrames && !this.airborne) {
          this.state = 'idle'; this.stateFrame = 0;
        }
        break;
      case 'blockstun':
        this.blocking = true;
        if (this.stateFrame >= this.blockstunFrames) {
          this.state = 'block'; this.stateFrame = 0;
        }
        break;
      case 'ko':
        break;
    }

    stepPhysics(this);
    clampWalls(this);

    // Combo counter decays when the victim recovers
    if (this.comboCount > 0 && this.state === 'idle') this.comboCount = 0;
    this.meter = Math.min(METER.max, this.meter);
  }

  groundedControl(input) {
    const held = input ? input.players[this.id].held : {};
    this.blocking = false;
    this.crouching = false;

    if (held.down) {
      this.crouching = true;
      this.blockLow = true;
      this.blocking = true; // crouch = block low
      this.state = 'block';
      this.vx = 0;
      return;
    }

    const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    if (dir !== 0) {
      const forward = dir === this.facing;
      this.vx = dir * (forward ? WORLD.walkSpeed : WORLD.walkBackSpeed) * this.walkMul;
      this.state = 'walk';
    } else {
      this.vx *= WORLD.friction;
      this.state = 'idle';
    }
    if (held.up) {
      this.vy = WORLD.jumpVy;
      this.state = 'jump';
      this.airborne = true;
    }
  }

  airControl(input) {
    const held = input ? input.players[this.id].held : {};
    const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    if (dir !== 0) this.vx += dir * WORLD.airDrift;
    if (!held.up && this.vy < 0) this.vy *= WORLD.jumpCut > 0 ? (1 - WORLD.jumpCut) : 1; // variable jump height
    if (this.airborne === false && this.state === 'jump') {
      this.state = 'idle'; this.stateFrame = 0;
    }
  }

  attackStep() {
    const m = this.move;
    if (!m) { this.state = 'idle'; return; }
    if (m.rise && this.airborne && m.frame >= m.startup) {
      // rise momentum carried by physics; keep slight forward drift
    }
    m.frame++;
    const total = m.startup + m.active + m.recovery;
    if (m.frame >= total && !this.airborne) {
      this.move = null;
      this.state = 'idle';
      this.stateFrame = 0;
    } else if (m.frame >= total && this.airborne) {
      this.move = null;
      this.state = 'jump';
    }
  }

  // Current active hitbox, or null.
  hitbox() {
    if (this.state !== 'attack' || !this.move || this.hitConfirmed) return null;
    const m = this.move;
    if (m.frame <= m.startup || m.frame > m.startup + m.active) return null;
    if (m.projectile) return null; // projectiles carry their own hitbox
    const x = this.facing === 1 ? this.x + 10 : this.x - 10 - m.hitW + (m.hitW > m.reach ? 0 : 0);
    const reachX = this.facing === 1 ? this.x + 12 : this.x - 12 - Math.max(m.hitW, m.reach * 0.6);
    void x;
    return { x: reachX, y: this.y + m.hitY, w: Math.max(m.hitW, m.reach * 0.6), h: m.hitH };
  }

  crouchH() {
    return this.crouching ? BODY.crouchH : BODY.hurtboxH;
  }
}
