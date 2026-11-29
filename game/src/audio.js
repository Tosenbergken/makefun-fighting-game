// audio.js — WebAudio-synthesized SFX, no audio files. Lazily created on the
// first user gesture so autoplay policies are respected.

export class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.enabled = false;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  // A short synthesized tone with envelope; type/curve shape the character.
  tone(freq, dur, type = 'sine', vol = 0.2, slide = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }

  noise(dur, vol = 0.25, filterHz = 800) {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterHz;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start();
  }

  hit(heavy) {
    this.tone(heavy ? 90 : 160, heavy ? 0.18 : 0.1, 'square', 0.3, -40);
    this.noise(heavy ? 0.15 : 0.08, heavy ? 0.3 : 0.18, heavy ? 500 : 1200);
  }

  block() {
    this.tone(2200, 0.06, 'triangle', 0.18, -600);
    this.noise(0.05, 0.15, 3000);
  }

  whoosh() {
    this.noise(0.12, 0.1, 2500);
  }

  ko() {
    // low gong + crash
    this.tone(60, 0.9, 'sine', 0.4, -20);
    this.tone(118, 0.7, 'triangle', 0.2, -30);
    this.noise(0.5, 0.25, 400);
  }

  blip() {
    this.tone(660, 0.07, 'square', 0.12, 200);
  }

  special() {
    this.tone(320, 0.25, 'sawtooth', 0.16, 480);
  }

  jump() {
    this.tone(240, 0.1, 'sine', 0.1, 260);
  }
}
