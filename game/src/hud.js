// Karang Api — HUD helpers, pure so they can be tested without a
// canvas: meter colours, the task-board lines, and the build menu with
// affordability already decided.
import { JOBS } from './jobs.js';
import { STRUCTURES } from './gather.js';
import { ITEMS } from './inventory.js';
import { UPGRADES, canUnlock } from './basecamp.js';

export function meterColor(value) {
  if (value > 60) return '#7ec850';
  if (value > 25) return '#e8b23a';
  return '#e84a3a';
}

export function jobLines(board) {
  return JOBS.map((job) => {
    const medal = board.medal(job.id);
    const mark = medal ? ` ★ ${medal}` : board.locked(job.id, { nights: 0 }) ? ' 🔒' : ' ○';
    return `${job.name}${mark}`;
  });
}

export function buildMenuItems(inv, upgrades = null) {
  return Object.entries(STRUCTURES).map(([id, def]) => ({
    id,
    name: def.name,
    cost: def.cost,
    affordable: Object.entries(def.cost).every(([item, n]) => inv.has(item, n)),
    // Locked when the basecamp graph has not opened this upgrade yet.
    locked: !!upgrades && !!UPGRADES[id] && !upgrades.has(id) && !canUnlock(id, upgrades).ok,
  }));
}

export function itemName(id) {
  return ITEMS[id]?.name ?? id;
}

// Screens are a stack (title, playing, pause, build, craft, settings,
// dead, win): push opens one on top, pop returns to the one below.
// The base screen can never be popped away.
export class ScreenStack {
  constructor(base = 'title') {
    this.screens = [base];
  }
  push(name) {
    this.screens.push(name);
  }
  pop() {
    if (this.screens.length <= 1) return null;
    return this.screens.pop();
  }
  current() {
    return this.screens[this.screens.length - 1];
  }
}

// Accessibility settings (skill game-feel-juice): shake defaults to 70%,
// big flashes are replaced by a static tint, camera motion can be cut.
export class AccessibilitySettings {
  constructor() {
    this.shakeScale = 0.7;
    this.reduceFlash = true;
    this.reduceCameraMotion = false;
  }
  setShake(v) {
    this.shakeScale = Math.max(0, Math.min(1, v));
  }
  applyTo(trauma, camera) {
    if (trauma) trauma.shakeScale = this.shakeScale;
    if (camera) camera.motionScale = this.reduceCameraMotion ? 0 : 1;
  }
}
