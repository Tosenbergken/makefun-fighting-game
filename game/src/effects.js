// effects.js — particle system (sparks, embers, shockwaves) and screen shake.

export class Effects {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.shake = 0;
    this.flash = 0;
  }

  addShake(amount) {
    this.shake = Math.min(18, this.shake + amount);
  }

  addFlash(frames = 8) {
    this.flash = Math.max(this.flash, frames);
  }

  sparks(x, y, n, color, speed = 5) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random());
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2,
        life: 14 + Math.random() * 14, maxLife: 28, color, size: 2 + Math.random() * 3,
        grav: 0.25,
      });
    }
  }

  embers(x, y, n = 3) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 30, y,
      vx: (Math.random() - 0.5) * 0.6, vy: -0.7 - Math.random(),
      life: 40 + Math.random() * 40, maxLife: 80,
      color: Math.random() < 0.5 ? '#ff8a3c' : '#ffc46b',
      size: 1.5 + Math.random() * 2, grav: -0.01,
    });
  }

  ring(x, y, color, maxR = 60) {
    this.rings.push({ x, y, r: 6, maxR, color, life: 12, maxLife: 12 });
  }

  step() {
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += p.grav;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) { r.r += (r.maxR - r.r) * 0.28; r.life--; }
    this.rings = this.rings.filter((r) => r.life > 0);
    if (this.shake > 0) this.shake *= 0.85, this.shake < 0.3 && (this.shake = 0);
    if (this.flash > 0) this.flash--;
  }
}
