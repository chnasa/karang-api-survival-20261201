// Karang Api — game feel: trauma shake, hit-stop, tweens, particles.
// Juice is layered and brief: a hit lands 5–8 small responses at once,
// then everything settles back to calm.
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function shakeAxis(seed, t) {
  return 0.6 * Math.sin(t * 11 + seed) + 0.4 * Math.sin(t * 23 + seed * 2);
}

export class Trauma {
  constructor() {
    this.value = 0;
    this.time = 0;
    this.decay = 1.2;
    this.maxOffsetX = 12;
    this.maxOffsetY = 8;
    this.maxRoll = 0.08;
    this.shakeScale = 1; // accessibility: 0 silences the shake, 1 is full
  }
  add(amount) {
    this.value = Math.min(1, this.value + amount);
  }
  offset(dt) {
    this.time += dt * 30;
    this.value = Math.max(0, this.value - this.decay * dt);
    if (this.value <= 0 || this.shakeScale <= 0) return { x: 0, y: 0, rot: 0 };
    const s = this.value * this.value * this.shakeScale;
    return {
      x: this.maxOffsetX * s * shakeAxis(1.7, this.time),
      y: this.maxOffsetY * s * shakeAxis(2.3, this.time),
      rot: this.maxRoll * s * shakeAxis(1.1, this.time),
    };
  }
}

// Hit-stop freezes gameplay time, never the render loop, and only the
// newest freeze may restore the scale — an older timer must not cut a
// newer freeze short.
export class HitStop {
  constructor() {
    this.scale = 1;
    this.id = 0;
  }
  freeze() {
    this.id++;
    this.scale = 0.05;
    return this.id;
  }
  finish(id) {
    if (id === this.id) this.scale = 1;
  }
}

export class TweenManager {
  constructor() {
    this.tweens = [];
  }
  tween(duration, onUpdate, easing = easeOutCubic, onComplete) {
    this.tweens.push({ elapsed: 0, duration, easing, onUpdate, onComplete });
  }
  update(dt) {
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.elapsed += dt;
      const k = Math.min(tw.elapsed / tw.duration, 1);
      tw.onUpdate(tw.easing(k));
      if (tw.elapsed >= tw.duration) {
        if (tw.onComplete) tw.onComplete();
        this.tweens.splice(i, 1);
      }
    }
  }
}

// Fixed-size particle pool: slots are reused, never allocated per frame.
export class ParticlePool {
  constructor(capacity) {
    this.capacity = capacity;
    this.parts = Array.from({ length: capacity }, () => ({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#fff' }));
    this.cursor = 0;
  }
  spawn(x, y, vx, vy, life, color = '#ffd27d', size = 2) {
    let slot = this.parts.find((p) => !p.alive);
    if (!slot) {
      slot = this.parts[this.cursor];
      this.cursor = (this.cursor + 1) % this.capacity;
    }
    Object.assign(slot, { alive: true, x, y, vx, vy, life, maxLife: life, color, size });
  }
  update(dt) {
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 30 * dt;
    }
  }
  alive() {
    return this.parts.filter((p) => p.alive).length;
  }
}

// Tiny WebAudio synth: no audio files, pitch varied ±6% per play from a
// seeded rng so repeats never sound identical.
export class Sfx {
  constructor(rng) {
    this.rng = rng;
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (!this.ctx && typeof window !== 'undefined' && window.AudioContext) {
      this.ctx = new window.AudioContext();
    }
    return this.ctx;
  }
  blip(freq, dur = 0.08, type = 'sine', gain = 0.15) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const jitter = 1 + (this.rng() - 0.5) * 0.12;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq * jitter;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }
  pickup() { this.blip(660, 0.09, 'triangle', 0.12); }
  hit() { this.blip(140, 0.12, 'square', 0.2); }
  craft() { this.blip(520, 0.15, 'sine', 0.12); }
  death() { this.blip(90, 0.5, 'sawtooth', 0.2); }
  night() { this.blip(220, 0.4, 'sine', 0.1); }
}
