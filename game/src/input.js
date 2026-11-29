// input.js — keyboard state for both players with a 4-frame input buffer.
// P1: A/D move, W jump, S crouch/block-low, J light, K heavy, L special.
// P2: arrows move/jump/block, Numpad1/2/3 or , . / for light/heavy/special.

const P1_MAP = {
  left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
  light: ['KeyJ'], heavy: ['KeyK'], special: ['KeyL'],
};
const P2_MAP = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  light: ['Numpad1', 'Comma'], heavy: ['Numpad2', 'Period'], special: ['Numpad3', 'Slash'],
};
const MAPS = [P1_MAP, P2_MAP];
const ACTIONS = ['left', 'right', 'up', 'down', 'light', 'heavy', 'special'];
const ATTACKS = ['light', 'heavy', 'special'];

export class Input {
  constructor() {
    this.down = new Set();
    this.players = MAPS.map(() => ({ held: {}, prev: {}, buffer: 0, buffered: null }));
    window.addEventListener('keydown', (e) => {
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
  }

  poll() {
    // Called once per sim frame: decays buffers, samples held state.
    this.players.forEach((p, i) => {
      const map = MAPS[i];
      if (p.buffer > 0) p.buffer--;
      for (const act of ACTIONS) p.held[act] = map[act].some((c) => this.down.has(c));
      for (const act of ATTACKS) {
        if (p.held[act] && !p.prev[act]) { p.buffer = 4; p.buffered = act; }
        p.prev[act] = p.held[act];
      }
    });
  }

  // Returns a buffered attack action if the owning fighter can act, else null.
  consumeAttack(index, fighterCanAct) {
    const p = this.players[index];
    if (p.buffer > 0 && p.buffered && fighterCanAct) {
      const act = p.buffered;
      p.buffer = 0; p.buffered = null;
      return act;
    }
    return null;
  }
}
