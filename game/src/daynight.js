// Karang Api — the island clock and the campfire. One game day is
// 180 seconds: day, dusk, night, dawn. Night is not decoration: it
// raises enemy aggression and shrinks vision to firelight, and the fire
// is a mechanic — it eats fuel and rain can kill it.
import { CONFIG } from './config.js';

const { length, dawnEnd, duskStart, nightStart } = CONFIG.day;

export class DayClock {
  constructor() {
    this.dayLength = length;
    this.day = 1;
    this.time = 0; // seconds into the current day, 0..length
    this.raining = false;
    this.rainTimer = 0;
  }
  update(dt) {
    this.time += dt;
    if (this.time >= this.dayLength) {
      this.time -= this.dayLength;
      this.day++;
    }
    // Rain comes and goes in slow blocks, seeded by the day number.
    this.rainTimer -= dt;
    if (this.rainTimer <= 0) {
      this.raining = !this.raining;
      this.rainTimer = this.raining ? 12 : 40 + (this.day * 7) % 30;
    }
  }
  // A day opens with dawn (06:00), runs through day and dusk, and ends
  // in night; the wrap at 180 s is the next day's dawn.
  phase() {
    if (this.time < dawnEnd) return 'dawn';
    if (this.time < duskStart) return 'day';
    if (this.time < nightStart) return 'dusk';
    return 'night';
  }
  isNight() {
    return this.phase() === 'night';
  }
  // 1.0 at noon, ~0.15 in deep night.
  lightLevel() {
    const p = this.phase();
    if (p === 'dawn') return 0.3 + 0.55 * (this.time / dawnEnd);
    if (p === 'day') return 0.85 + 0.15 * Math.sin(((this.time - dawnEnd) / (duskStart - dawnEnd)) * Math.PI);
    if (p === 'dusk') return 0.85 - 0.55 * ((this.time - duskStart) / (nightStart - duskStart));
    return 0.15;
  }
  // Enemies hunt harder at night; dusk is the warning.
  aggression() {
    const p = this.phase();
    if (p === 'night') return 2.6;
    if (p === 'dusk') return 1.6;
    if (p === 'dawn') return 1.2;
    return 1.0;
  }
  // Human-readable clock for the HUD: "Hari 2 · 21:40".
  label() {
    const hours = 6 + (this.time / this.dayLength) * 24;
    const hh = Math.floor(hours) % 24;
    const mm = Math.floor((hours % 1) * 60);
    return `Hari ${this.day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
}

export class Campfire {
  constructor() {
    this.lit = false;
    this.fuel = 0; // seconds of burn left
  }
  light() {
    // Lighting alone grants no fuel: a fire with nothing to burn dies
    // on its first update. The player must feed it wood.
    this.lit = true;
  }
  addFuel(seconds) {
    this.fuel += seconds;
  }
  addWood(count) {
    this.fuel += count * CONFIG.fire.fuelPerWood;
  }
  update(dt, { raining = false } = {}) {
    if (!this.lit) return;
    if (raining && this.fuel <= 0) {
      this.lit = false;
      return;
    }
    this.fuel -= dt * CONFIG.fire.burnPerSec;
    if (this.fuel <= 0) {
      this.fuel = 0;
      this.lit = false;
    }
  }
  safeRadius() {
    return this.lit ? CONFIG.fire.safeRadiusLit : CONFIG.fire.safeRadiusUnlit;
  }
}
