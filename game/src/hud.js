// Karang Api — HUD helpers, pure so they can be tested without a
// canvas: meter colours, the task-board lines, and the build menu with
// affordability already decided.
import { JOBS } from './jobs.js';
import { STRUCTURES } from './gather.js';
import { ITEMS } from './inventory.js';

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

export function buildMenuItems(inv) {
  return Object.entries(STRUCTURES).map(([id, def]) => ({
    id,
    name: def.name,
    cost: def.cost,
    affordable: Object.entries(def.cost).every(([item, n]) => inv.has(item, n)),
  }));
}

export function itemName(id) {
  return ITEMS[id]?.name ?? id;
}
