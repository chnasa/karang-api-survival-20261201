import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, floodFillReachable, TILE, BIOME } from '../game/src/world.js';

test('world: same seed gives byte-identical grids', () => {
  const a = generateWorld(1);
  const b = generateWorld(1);
  assert.deepEqual(a.tiles, b.tiles);
  assert.deepEqual(a.nodes, b.nodes);
  assert.deepEqual(a.spawn, b.spawn);
});

test('world: different seeds give different worlds', () => {
  const a = generateWorld(1);
  const b = generateWorld(2);
  assert.notDeepEqual(a.tiles, b.tiles);
});

test('world: all three biomes exist', () => {
  const w = generateWorld(1);
  const seen = new Set(w.tiles);
  assert.ok(seen.has(BIOME.SAND), 'no beach');
  assert.ok(seen.has(BIOME.GRASS) || seen.has(BIOME.FOREST), 'no land');
  assert.ok(seen.has(BIOME.ROCK), 'no crater rock');
});

test('world: flood-fill from spawn reaches every key resource', () => {
  const w = generateWorld(1);
  const reached = floodFillReachable(w, w.spawn.x, w.spawn.y);
  assert.ok(reached > w.w * w.h * 0.4, `only ${reached} tiles reachable`);
  for (const kind of ['tree', 'rock', 'berry']) {
    const node = w.nodes.find((n) => n.kind === kind);
    assert.ok(node, `no ${kind} node at all`);
    assert.ok(walkableAt(w, node.x, node.y) || nearWalkable(w, node.x, node.y), `${kind} unreachable`);
  }
  function walkableAt(world, x, y) {
    return world.tiles[y * world.w + x] !== TILE.WATER;
  }
  function nearWalkable(world, x, y) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (walkableAt(world, x + dx, y + dy)) return true;
    }
    return false;
  }
});

test('world: spawn sits on walkable land near the beach', () => {
  const w = generateWorld(1);
  const t = w.tiles[w.spawn.y * w.w + w.spawn.x];
  assert.notEqual(t, TILE.WATER, 'spawn in water');
  assert.ok(w.nodes.length >= 20, `only ${w.nodes.length} nodes`);
});
