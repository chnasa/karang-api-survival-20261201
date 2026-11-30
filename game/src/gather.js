// Karang Api — gathering nodes and the 20 things you can build.
// A node needs its right tool; a building needs valid ground, and its
// load is watched: it cracks first as a warning, and only breaks past
// its capacity.
import { TILE } from './world.js';

export const STRUCTURES = {
  foundation: { name: 'Fondasi', cost: { wood: 4, stone: 2 }, capacity: 100 },
  'wall-wood': { name: 'Dinding Kayu', cost: { wood: 3 }, capacity: 20 },
  'wall-stone': { name: 'Dinding Batu', cost: { stone: 4 }, capacity: 40 },
  roof: { name: 'Atap', cost: { wood: 4, fiber: 2 }, capacity: 15 },
  campfire: { name: 'Api Unggun', cost: { wood: 5, stone: 3 }, capacity: 30 },
  torch: { name: 'Obor', cost: { wood: 1, fiber: 1 }, capacity: 5 },
  bed: { name: 'Tempat Tidur', cost: { wood: 4, fiber: 3 }, capacity: 10 },
  kitchen: { name: 'Dapur', cost: { wood: 4, stone: 4 }, capacity: 20 },
  well: { name: 'Sumur', cost: { stone: 6, wood: 2 }, capacity: 30 },
  fence: { name: 'Pagar', cost: { wood: 2 }, capacity: 12 },
  watchtower: { name: 'Menara Api', cost: { wood: 8, stone: 4 }, capacity: 25 },
  garden: { name: 'Kebun', cost: { wood: 2, fiber: 2 }, capacity: 10 },
  storehouse: { name: 'Gudang', cost: { wood: 6, stone: 2 }, capacity: 35 },
  workshop: { name: 'Bengkel', cost: { wood: 6, stone: 4 }, capacity: 30 },
  bridge: { name: 'Jembatan', cost: { wood: 6 }, capacity: 10 },
  cart: { name: 'Gerobak', cost: { wood: 4, stone: 2 }, capacity: 15 },
  trap: { name: 'Perangkap', cost: { wood: 2, fiber: 1 }, capacity: 5 },
  ladder: { name: 'Tangga', cost: { wood: 3 }, capacity: 10 },
  gate: { name: 'Gerbang', cost: { wood: 4, stone: 2 }, capacity: 20 },
  palisade: { name: 'Palisade', cost: { wood: 5, stone: 1 }, capacity: 25 },
};

// One hit on a node. Wrong tool: nothing. Right tool: 1 yield per hit,
// the full yield when the node breaks.
export function hitNode(node, tool) {
  if (tool !== node.tool) return { got: 0, broken: false, node };
  node.hp -= 1;
  if (node.hp <= 0) return { got: 1 + node.amount, broken: true, node };
  return { got: 1, broken: false, node };
}

export function canPlace(kind, x, y, world, placed) {
  if (!STRUCTURES[kind]) return { ok: false, reason: `bangunan tidak dikenal: ${kind}` };
  if (x < 0 || y < 0 || x >= world.w || y >= world.h) return { ok: false, reason: 'di luar pulau' };
  const tile = world.tiles[y * world.w + x];
  if (tile === TILE.WATER) return { ok: false, reason: 'air — bangun di darat' };
  if (placed.some((s) => s.x === x && s.y === y)) return { ok: false, reason: 'sudah ada bangunan di sini' };
  return { ok: true };
}

// Add load to a structure: it cracks past 60% of capacity as a warning,
// and breaks past 100%. Returns 'ok' | 'cracked' | 'broken'.
export function addLoad(structure, load) {
  structure.load = (structure.load ?? 0) + load;
  if (structure.load > structure.capacity) {
    structure.broken = true;
    return 'broken';
  }
  if (structure.load > structure.capacity * 0.6) {
    structure.cracked = true;
    return 'cracked';
  }
  return 'ok';
}
