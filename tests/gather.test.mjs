import test from 'node:test';
import assert from 'node:assert/strict';
import { hitNode, canPlace, addLoad, STRUCTURES } from '../game/src/gather.js';
import { generateWorld, TILE } from '../game/src/world.js';

test('gather: right tool harvests, wrong tool yields nothing', () => {
  const tree = { kind: 'tree', hp: 3, maxHp: 3, yield: 'wood', amount: 2, tool: 'axe' };
  const bad = hitNode(tree, 'hand');
  assert.equal(bad.got, 0, 'hand on a tree should yield nothing');
  const good = hitNode({ ...tree }, 'axe');
  assert.ok(good.got > 0, 'axe should yield wood');
  assert.equal(good.node.hp, 2, 'node HP should drop by one hit');
});

test('gather: node breaks at zero HP and drops its full yield', () => {
  const node = { kind: 'rock', hp: 1, maxHp: 4, yield: 'stone', amount: 2, tool: 'pickaxe' };
  const r = hitNode(node, 'pickaxe');
  assert.equal(r.broken, true);
  assert.ok(r.got >= 2, 'broken node drops its yield');
});

test('gather: building on water is refused with a red preview reason', () => {
  const w = generateWorld(1);
  let water = null;
  outer: for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    if (w.tiles[y * w.w + x] === TILE.WATER) { water = { x, y }; break outer; }
  }
  const res = canPlace('wall-wood', water.x, water.y, w, []);
  assert.equal(res.ok, false);
  assert.match(res.reason, /air|water/i);
});

test('gather: structure cracks before it breaks under load', () => {
  const s = { kind: 'bridge', load: 0, capacity: 10, cracked: false, broken: false };
  const r1 = addLoad(s, 8);
  assert.equal(r1, 'cracked', 'heavy load should crack first');
  assert.equal(s.cracked, true);
  const r2 = addLoad(s, 5);
  assert.equal(r2, 'broken', 'past capacity it breaks');
  assert.equal(s.broken, true);
});

test('gather: at least 20 buildables are defined', () => {
  assert.ok(Object.keys(STRUCTURES).length >= 20, `only ${Object.keys(STRUCTURES).length} structures`);
});
