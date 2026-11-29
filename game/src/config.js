// config.js — every tunable for Volt & Cinder lives here so feel can be dialed
// without touching logic. Units: pixels, frames (1/60s), damage points.

export const VIEW = { w: 960, h: 540 };

export const WORLD = {
  groundY: 470,          // y of the arena floor line
  leftWall: 40,
  rightWall: 920,
  gravity: 0.62,         // px/frame^2
  jumpVy: -12.2,         // snappy arcs: strong initial impulse
  jumpCut: 0.45,         // releasing jump early cuts upward velocity
  walkSpeed: 3.1,
  walkBackSpeed: 2.4,
  airDrift: 0.35,
  pushboxW: 34,
  pushboxH: 110,
  bodyGap: 34,           // min separation of pushboxes
  friction: 0.82,
};

export const ROUND = {
  seconds: 60,
  roundsToWin: 2,        // best of 3
  hitstopDefault: 5,
  hitstopHeavy: 8,
  koFlashFrames: 26,
};

export const METER = {
  max: 100,
  gainLight: 6,
  gainHeavy: 12,
  gainTaken: 8,
  specialCost: 40,
};

export const COMBAT = {
  hitstunLight: 14,
  hitstunHeavy: 22,
  blockstun: 9,
  chipFactor: 0.15,      // chip damage fraction on block
  comboScaling: 0.8,     // each extra combo hit multiplies damage by this
  knockbackLight: 4.2,
  knockbackHeavy: 8.5,
  popUp: -4.5,           // heavy hits lift the victim
  inputBuffer: 4,
};

// Fighter palettes + per-move frame data live in moves.js; shared geometry here.
export const BODY = {
  hurtboxW: 42,
  hurtboxH: 108,
  crouchH: 64,
};

export const COLORS = {
  volt: { main: '#4fe3ff', dark: '#0f6f8f', trim: '#eafcff' },
  cinder: { main: '#ff7a2f', dark: '#8f2f0a', trim: '#ffd9a8' },
  bg1: '#1a0f14', bg2: '#2b1220', glow: '#ff5a1f',
  ui: '#f4e9d8',
};
