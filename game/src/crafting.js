// Karang Api — recipes are data, not code. A heavy recipe takes 1.5–5x
// longer without proficiency; batches save logistics time; a craft is an
// activity object that can be interrupted and resumed, and resuming never
// charges its stamina cost twice.
import { CONFIG } from './config.js';

export const RECIPES = {
  torch: { name: 'Obor', inputs: { wood: 1, fiber: 1 }, time: 3, output: { torch: 1 } },
  axe: { name: 'Kapak Kayu', inputs: { wood: 3, stone: 2 }, time: 8, output: { axe: 1 } },
  pickaxe: { name: 'Beliung Batu', inputs: { wood: 3, stone: 3 }, time: 10, output: { pickaxe: 1 } },
  spear: { name: 'Tombak', inputs: { wood: 2, stone: 1 }, time: 6, output: { spear: 1 } },
  bandage: { name: 'Perban', inputs: { fiber: 2 }, time: 4, output: { bandage: 1 } },
  cooked: { name: 'Beri Panggang', inputs: { berry: 2 }, time: 5, output: { cooked: 1 }, needs: 'campfire' },
  rope: { name: 'Tali', inputs: { fiber: 3 }, time: 4, output: { rope: 1 } },
  trap: { name: 'Perangkap', inputs: { wood: 2, fiber: 1 }, time: 5, output: { trap: 1 } },
};

export class Crafting {
  constructor() {
    this.skills = {}; // recipe id -> proficiency 0..100
    this.staminaSpent = 0;
  }
  proficiency(id) {
    return this.skills[id] ?? 0;
  }
  setProficiency(id, value) {
    this.skills[id] = Math.max(0, Math.min(100, value));
  }
  // 2.5x slower at 0% proficiency, 1x at 100%; batches scale sub-linearly.
  timeFor(id, batch = 1) {
    const recipe = RECIPES[id];
    if (!recipe) return Infinity;
    const factor = 1 + (1 - this.proficiency(id) / 100) * 1.5;
    return recipe.time * factor * Math.pow(batch, 0.8);
  }
  canStart(id, inv, { hasCampfire = false } = {}) {
    const recipe = RECIPES[id];
    if (!recipe) return { ok: false, reason: `resep tidak dikenal: ${id}` };
    if (recipe.needs === 'campfire' && !hasCampfire) {
      return { ok: false, reason: 'butuh api unggun menyala' };
    }
    for (const [item, n] of Object.entries(recipe.inputs)) {
      if (!inv.has(item, n)) return { ok: false, reason: `kurang ${item} (butuh ${n})` };
    }
    return { ok: true };
  }
  // Ingredients are consumed atomically and stamina is charged once,
  // here, so a later interrupt/resume cannot double-charge.
  start(id, inv, opts = {}) {
    const check = this.canStart(id, inv, opts);
    if (!check.ok) return { ok: false, reason: check.reason };
    const recipe = RECIPES[id];
    for (const [item, n] of Object.entries(recipe.inputs)) inv.remove(item, n);
    this.staminaSpent += CONFIG.meters.energyPerCraft;
    return {
      ok: true, id, progress: 0, total: this.timeFor(id),
      done: false, interrupted: false, output: recipe.output,
    };
  }
  update(activity, dt, inv) {
    if (!activity || activity.done || activity.interrupted) return activity;
    activity.progress += dt;
    if (activity.progress >= activity.total) {
      activity.done = true;
      for (const [item, n] of Object.entries(activity.output)) inv.add(item, n);
      this.setProficiency(activity.id, this.proficiency(activity.id) + 2);
    }
    return activity;
  }
  interrupt(activity) {
    if (activity) activity.interrupted = true;
    return activity;
  }
  resume(activity) {
    if (activity) activity.interrupted = false;
    return activity;
  }
}
