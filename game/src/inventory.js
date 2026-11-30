// Karang Api — items are data, never live objects. Twelve slots, stacks
// per item, a four-slot hotbar for the tools and food you reach for fast.
import { CONFIG } from './config.js';

export const ITEMS = {
  wood: { name: 'Kayu', stack: 99 },
  stone: { name: 'Batu', stack: 99 },
  berry: { name: 'Beri', stack: 50 },
  cooked: { name: 'Beri Panggang', stack: 50 },
  fiber: { name: 'Serat', stack: 99 },
  iron: { name: 'Besi', stack: 50 },
  torch: { name: 'Obor', stack: 10, tool: true },
  axe: { name: 'Kapak', stack: 1, tool: true },
  pickaxe: { name: 'Beliung', stack: 1, tool: true },
  spear: { name: 'Tombak', stack: 1, tool: true },
  bandage: { name: 'Perban', stack: 10 },
  trap: { name: 'Perangkap', stack: 10 },
  rope: { name: 'Tali', stack: 20 },
};

export class Inventory {
  constructor() {
    this.slots = Array.from({ length: CONFIG.inventory.slots }, () => null);
    this.hotbar = Array.from({ length: CONFIG.inventory.hotbar }, () => null);
    this.selected = 0;
  }
  usedSlots() {
    return this.slots.filter((s) => s !== null).length;
  }
  count(id) {
    let n = 0;
    for (const s of this.slots) if (s && s.id === id) n += s.count;
    return n;
  }
  // Add as much as fits; returns the leftover that did not fit.
  add(id, amount) {
    const def = ITEMS[id];
    if (!def) return amount;
    let left = amount;
    for (const s of this.slots) {
      if (left <= 0) break;
      if (s && s.id === id && s.count < def.stack) {
        const room = def.stack - s.count;
        const take = Math.min(room, left);
        s.count += take;
        left -= take;
      }
    }
    for (const s of this.slots) {
      if (left <= 0) break;
      if (s === null) {
        const take = Math.min(def.stack, left);
        this.slots[this.slots.indexOf(null)] = { id, count: take };
        left -= take;
      }
    }
    return left;
  }
  has(id, amount) {
    return this.count(id) >= amount;
  }
  // Remove only when the full amount exists; never half-remove.
  remove(id, amount) {
    if (!this.has(id, amount)) return false;
    let left = amount;
    for (let i = 0; i < this.slots.length && left > 0; i++) {
      const s = this.slots[i];
      if (s && s.id === id) {
        const take = Math.min(s.count, left);
        s.count -= take;
        left -= take;
        if (s.count === 0) this.slots[i] = null;
      }
    }
    return true;
  }
  setHotbar(slot, id) {
    if (slot < 0 || slot >= this.hotbar.length) return false;
    this.hotbar[slot] = id;
    return true;
  }
  cycleHotbar(dir) {
    this.selected = (this.selected + dir + this.hotbar.length) % this.hotbar.length;
    return this.hotbar[this.selected];
  }
  selectedItem() {
    return this.hotbar[this.selected];
  }
}
