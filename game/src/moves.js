// moves.js — the move table for both forge spirits. Each move declares
// startup/active/recovery frames, a hitbox relative to the fighter, damage,
// knockback class and meter cost. Distinct ranges and rhythms per fighter.

export const MOVES = {
  volt: {
    // fast poke with short reach
    light: {
      name: 'spark-jab', startup: 4, active: 3, recovery: 8,
      damage: 6, knock: 'light', reach: 62, hitY: -78, hitW: 58, hitH: 22,
    },
    // slow arcing slash, long reach, big knockback
    heavy: {
      name: 'coil-cleaver', startup: 12, active: 5, recovery: 18,
      damage: 15, knock: 'heavy', reach: 92, hitY: -70, hitW: 86, hitH: 40,
    },
    // plasma bolt projectile
    special: {
      name: 'plasma-bolt', startup: 10, active: 1, recovery: 20,
      damage: 12, knock: 'light', cost: 40, projectile: true,
    },
  },
  cinder: {
    light: {
      name: 'ember-flick', startup: 5, active: 3, recovery: 9,
      damage: 7, knock: 'light', reach: 54, hitY: -82, hitW: 52, hitH: 24,
    },
    heavy: {
      name: 'slag-breaker', startup: 13, active: 6, recovery: 20,
      damage: 17, knock: 'heavy', reach: 78, hitY: -88, hitW: 70, hitH: 58,
    },
    // rising uppercut: moves the fighter up-forward during active frames
    special: {
      name: 'forge-riser', startup: 6, active: 8, recovery: 24,
      damage: 14, knock: 'heavy', cost: 40, rise: true, riseVy: -9.5, riseVx: 3.2,
    },
  },
};

export const FIGHTER_STATS = {
  volt:   { name: 'VOLT',   maxHp: 100, meterStart: 20, walkMul: 1.10, weight: 0.95 },
  cinder: { name: 'CINDER', maxHp: 105, meterStart: 10, walkMul: 0.95, weight: 1.10 },
};
