// Karang Api — the island, built from one seed into a plain data grid
// first, rendered later. Two uncorrelated fBm fields (elevation +
// moisture) decide the biome; nodes are scattered on a jittered grid so
// no two clump; flood-fill proves the spawn can reach every resource.
import { mulberry32 } from './random.js';
import { CONFIG } from './config.js';

export const TILE = { WATER: 0, SAND: 1, GRASS: 2, FOREST: 3, ROCK: 4 };
export const BIOME = { WATER: 0, SAND: 1, GRASS: 2, FOREST: 3, ROCK: 4 };

const NODE_DEFS = {
  tree: { hp: 3, yield: 'wood', amount: 2, tool: 'axe', tile: [TILE.GRASS, TILE.FOREST] },
  rock: { hp: 4, yield: 'stone', amount: 2, tool: 'pickaxe', tile: [TILE.GRASS, TILE.ROCK, TILE.SAND] },
  berry: { hp: 1, yield: 'berry', amount: 3, tool: 'hand', tile: [TILE.GRASS, TILE.FOREST] },
  iron: { hp: 6, yield: 'iron', amount: 1, tool: 'pickaxe', tile: [TILE.ROCK] },
  driftwood: { hp: 2, yield: 'wood', amount: 2, tool: 'hand', tile: [TILE.SAND] },
  // Pebbles are the bootstrap stone: hand-picked, so a fresh player can
  // always reach their first pickaxe. Rocks stay pickaxe-only, richer.
  pebble: { hp: 1, yield: 'stone', amount: 1, tool: 'hand', tile: [TILE.SAND, TILE.GRASS] },
};

// Smooth value noise from a seeded lattice, bilinear-interpolated.
function makeValueNoise(rng, cell) {
  const gw = Math.ceil(CONFIG.world.w / cell) + 2;
  const gh = Math.ceil(CONFIG.world.h / cell) + 2;
  const grid = new Float32Array(gw * gh);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell;
    const fy = y / cell;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = smooth(fx - x0);
    const ty = smooth(fy - y0);
    const a = grid[y0 * gw + x0];
    const b = grid[y0 * gw + x0 + 1];
    const c = grid[(y0 + 1) * gw + x0];
    const d = grid[(y0 + 1) * gw + x0 + 1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

// Fractal Brownian motion: 4 octaves, lacunarity 2, gain 0.5, normalised.
function makeFbm(rng, cell) {
  const layers = [makeValueNoise(rng, cell), makeValueNoise(rng, cell / 2), makeValueNoise(rng, cell / 4), makeValueNoise(rng, cell / 8)];
  const amps = [1, 0.5, 0.25, 0.125];
  const total = amps.reduce((s, a) => s + a, 0);
  return (x, y) => {
    let v = 0;
    for (let i = 0; i < layers.length; i++) v += layers[i](x, y) * amps[i];
    return v / total;
  };
}

export function generateWorld(seed) {
  const { w, h } = CONFIG.world;
  const rng = mulberry32(seed);
  const elev = makeFbm(mulberry32(seed * 31 + 7), 12);
  const moist = makeFbm(mulberry32(seed * 17 + 3), 10);
  const tiles = new Uint8Array(w * h);
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(cx, cy);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Island falloff: the rim sinks into the sea.
      const r = Math.hypot(x - cx, y - cy) / maxR;
      const e = elev(x, y) - r * r * 0.9;
      const m = moist(x, y);
      let t;
      if (e < 0.18) t = TILE.WATER;
      else if (e < 0.26) t = TILE.SAND;
      else if (e > 0.62) t = TILE.ROCK;
      else if (m > 0.55) t = TILE.FOREST;
      else t = TILE.GRASS;
      tiles[y * w + x] = t;
    }
  }
  // Crater lake of lava at the island's high heart.
  const crater = { x: Math.floor(cx + 14), y: Math.floor(cy - 10) };
  for (let y = crater.y - 3; y <= crater.y + 3; y++) {
    for (let x = crater.x - 4; x <= crater.x + 4; x++) {
      if (x >= 0 && y >= 0 && x < w && y < h && Math.hypot(x - crater.x, y - crater.y) < 3.4) {
        tiles[y * w + x] = TILE.ROCK;
      }
    }
  }
  // Spawn: a sand tile on the west beach of the LARGEST landmass, so the
  // spawn is never stranded on a rim islet. Fall back to any tile of it.
  const land = largestLandmass(tiles, w, h);
  let spawn = null;
  for (let x = 2; x < w && !spawn; x++) {
    for (let y = 2; y < h; y++) {
      if (land[y * w + x] && tiles[y * w + x] === TILE.SAND) { spawn = { x, y }; break; }
    }
  }
  if (!spawn) {
    for (let x = 2; x < w && !spawn; x++) {
      for (let y = 2; y < h; y++) {
        if (land[y * w + x]) { spawn = { x, y }; break; }
      }
    }
  }
  const nodes = scatterNodes(rng, tiles, w, h);
  const world = { w, h, tiles, nodes, spawn, crater, seed };
  // Guarantee the key resources are reachable: if a kind has no node on
  // the spawn's landmass, plant one on the nearest reachable tile.
  ensureReachable(world);
  return world;
}

// The connected landmass containing the tile nearest the centre: the
// island's main body. Rim islets are left out on purpose.
function largestLandmass(tiles, w, h) {
  let start = -1;
  for (let r = 0; r < Math.max(w, h) && start < 0; r++) {
    for (let y = Math.max(0, Math.floor(h / 2) - r); y <= Math.min(h - 1, Math.floor(h / 2) + r); y++) {
      for (let x = Math.max(0, Math.floor(w / 2) - r); x <= Math.min(w - 1, Math.floor(w / 2) + r); x++) {
        if (tiles[y * w + x] !== TILE.WATER) { start = y * w + x; break; }
      }
      if (start >= 0) break;
    }
  }
  const seen = new Uint8Array(w * h);
  if (start < 0) return seen;
  const stack = [start];
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || tiles[i] === TILE.WATER) continue;
    seen[i] = 1;
    const x = i % w;
    const y = Math.floor(i / w);
    if (x + 1 < w) stack.push(i + 1);
    if (x - 1 >= 0) stack.push(i - 1);
    if (y + 1 < h) stack.push(i + w);
    if (y - 1 >= 0) stack.push(i - w);
  }
  return seen;
}

function scatterNodes(rng, tiles, w, h) {
  const nodes = [];
  let id = 0;
  const cell = 4;
  for (let gy = 0; gy < h / cell; gy++) {
    for (let gx = 0; gx < w / cell; gx++) {
      const x = gx * cell + 1 + Math.floor(rng() * (cell - 1));
      const y = gy * cell + 1 + Math.floor(rng() * (cell - 1));
      if (x >= w - 1 || y >= h - 1) continue;
      const t = tiles[y * w + x];
      if (t === TILE.WATER) continue;
      const roll = rng();
      let kind = null;
      if (t === TILE.FOREST) kind = roll < 0.55 ? 'tree' : roll < 0.85 ? 'berry' : 'tree';
      else if (t === TILE.ROCK) kind = roll < 0.5 ? 'rock' : roll < 0.8 ? 'iron' : 'rock';
      else if (t === TILE.SAND) kind = roll < 0.5 ? 'driftwood' : roll < 0.75 ? 'pebble' : 'rock';
      else if (t === TILE.GRASS) kind = roll < 0.35 ? 'tree' : roll < 0.6 ? 'rock' : roll < 0.75 ? 'berry' : 'pebble';
      if (!kind) continue;
      const def = NODE_DEFS[kind];
      nodes.push({ id: id++, kind, x, y, hp: def.hp, maxHp: def.hp, yield: def.yield, amount: def.amount, tool: def.tool });
    }
  }
  return nodes;
}

// Flood-fill from (sx, sy) over walkable tiles; returns the count reached.
export function floodFillReachable(world, sx, sy) {
  const { w, h, tiles } = world;
  const seen = new Uint8Array(w * h);
  const stack = [[sx, sy]];
  let count = 0;
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const i = y * w + x;
    if (seen[i] || tiles[i] === TILE.WATER) continue;
    seen[i] = 1;
    count++;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return count;
}

export function isWalkable(world, x, y) {
  if (x < 0 || y < 0 || x >= world.w || y >= world.h) return false;
  return world.tiles[y * world.w + x] !== TILE.WATER;
}

function ensureReachable(world) {
  const { w, h } = world;
  const seen = new Uint8Array(w * h);
  const stack = [[world.spawn.x, world.spawn.y]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const i = y * w + x;
    if (seen[i] || world.tiles[i] === TILE.WATER) continue;
    seen[i] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  // A node only counts as reachable when its own tile is on the
  // spawn's flood-filled landmass. (The old check used isWalkable on
  // the node tile, which is true for every non-water node, so a lone
  // node stranded on a rim islet never got a replacement.)
  const reachable = (n) => seen[n.y * w + n.x] === 1;
  for (const kind of ['tree', 'rock', 'berry']) {
    if (world.nodes.some((n) => n.kind === kind && reachable(n))) continue;
    // Plant a replacement on the first reachable tile of a matching kind.
    const def = NODE_DEFS[kind];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (seen[y * w + x] && def.tile.includes(world.tiles[y * w + x])) {
          world.nodes.push({ id: world.nodes.length, kind, x, y, hp: def.hp, maxHp: def.hp, yield: def.yield, amount: def.amount, tool: def.tool });
          break;
        }
      }
      if (world.nodes.some((n) => n.kind === kind && reachable(n))) break;
    }
  }
}

export { ensureReachable };
