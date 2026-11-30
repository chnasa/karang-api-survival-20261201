// Karang Api — hunger, energy and HP, locked together. Hunger falls
// with time and work; energy falls with gathering and crafting; HP falls
// when hunger hits zero or when something hits you, and only comes back
// when you are fed and resting. Every HP loss carries a readable cause,
// and every lasting condition lives in one generic effect table.
import { CONFIG } from './config.js';

const M = CONFIG.meters;

export class Vitals {
  constructor() {
    this.hp = 100;
    this.maxHp = 100;
    this.hunger = 100;
    this.energy = 100;
    this.maxEnergy = 100;
    this.vitamin = 80;
    this.effects = []; // { id, intensity, left, mods }
    this.lastCause = '';
    this.lastDamageAt = -1;
    this.starving = false;
  }
  hasEffect(id) {
    return this.effects.some((e) => e.id === id);
  }
  addEffect(id, intensity, duration, mods) {
    const old = this.effects.find((e) => e.id === id);
    if (old) {
      old.intensity = Math.max(old.intensity, intensity);
      old.left = Math.max(old.left, duration);
      old.mods = mods;
    } else {
      this.effects.push({ id, intensity, left: duration, mods });
    }
  }
  // Sum of one named modifier across all live effects.
  modifier(name) {
    let total = 0;
    for (const e of this.effects) {
      if (e.mods && e.mods[name]) total += e.mods[name] * e.intensity;
    }
    return total;
  }
  spendEnergy(amount) {
    this.energy = Math.max(0, this.energy - amount);
    return this.energy > 0;
  }
  damage(amount, cause) {
    this.hp = Math.max(0, this.hp - amount);
    this.lastCause = cause;
    return this.hp;
  }
  eat(kind, { raw = true } = {}) {
    if (kind === 'berry') {
      this.hunger = Math.min(100, this.hunger + (raw ? 12 : 25));
      if (raw) {
        this.addEffect('racun', 1, 20, { speed: -0.15, energyRegen: -0.5 });
      } else {
        this.vitamin = Math.min(100, this.vitamin + 15);
      }
    } else if (kind === 'cooked') {
      this.hunger = Math.min(100, this.hunger + 40);
      this.vitamin = Math.min(100, this.vitamin + 25);
      this.addEffect('kenyang', 1, 30, { hpRegen: 1 });
    }
  }
  tick(dt, { active = true, resting = false } = {}) {
    // Hunger: a full active day costs 60-70% of the bar.
    const drain = (M.hungerPerDay / CONFIG.day.length) * dt * (active ? 1 : 0.5);
    this.hunger = Math.max(0, this.hunger - drain);
    this.vitamin = Math.max(0, this.vitamin - (M.vitaminDrainPerDay / CONFIG.day.length) * dt);
    // Two vitamin-starved days step the energy ceiling down.
    if (this.vitamin <= 0) {
      this.maxEnergy = Math.max(60, this.maxEnergy - dt * 0.05);
      this.energy = Math.min(this.energy, this.maxEnergy);
    }
    // Energy creeps back when idle, faster when resting.
    const regen = (resting ? 2.5 : 0.8) + this.modifier('energyRegen');
    this.energy = Math.min(this.maxEnergy, this.energy + Math.max(0, regen) * dt);
    // Starving drains HP with a cause the HUD can read.
    this.starving = this.hunger <= 0;
    if (this.starving) {
      this.damage(M.hpDrainStarvingPerSec * dt, 'lapar');
    } else if (resting && this.hunger > 40) {
      this.hp = Math.min(this.maxHp, this.hp + (M.hpRegenPerSec + this.modifier('hpRegen')) * dt);
    }
    // Effects age out.
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].left -= dt;
      if (this.effects[i].left <= 0) this.effects.splice(i, 1);
    }
  }
  get dead() {
    return this.hp <= 0;
  }
}
