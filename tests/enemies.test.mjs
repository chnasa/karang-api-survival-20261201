import test from 'node:test';
import assert from 'node:assert/strict';
import { Enemy, findPath, spawnWave } from '../game/src/enemies.js';
import { generateWorld, isWalkable } from '../game/src/world.js';

test('enemies: A* finds the shortest path on a test grid', () => {
  const world = { w: 5, h: 5, tiles: new Uint8Array(25).fill(2) };
  world.tiles[2 * 5 + 2] = 0; // water blocks the middle
  const path = findPath(world, 0, 0, 4, 4);
  assert.ok(path.length > 0, 'a path must exist');
  assert.ok(path.length >= 8, `path ${path.length} is shorter than Manhattan 8`);
  for (const [x, y] of path) assert.ok(isWalkable(world, x, y), `path steps on water at ${x},${y}`);
});

test('enemies: FSM patrols, then chases when the player is in night vision', () => {
  const e = new Enemy({ x: 10, y: 10, kind: 'dweller' });
  assert.equal(e.state, 'patrol');
  e.update(0.5, { x: 12, y: 10 }, { night: true, aggression: 2.6 });
  assert.equal(e.state, 'chase', `should chase at night up close, got ${e.state}`);
});

test('enemies: low morale plus low aggression makes it flee', () => {
  const e = new Enemy({ x: 10, y: 10, kind: 'dweller' });
  e.morale = -5;
  e.aggression = 0.2;
  e.update(0.5, { x: 11, y: 10 }, { night: true, aggression: 0.2 });
  assert.equal(e.state, 'flee');
});

test('enemies: stuck for 3 seconds forces a repath', () => {
  // A one-tile island: the enemy chases but the water blocks every step.
  const world = { w: 30, h: 30, tiles: new Uint8Array(900).fill(0) };
  world.tiles[10 * 30 + 10] = 2;
  const e = new Enemy({ x: 10.5, y: 10.5, kind: 'dweller' });
  e.state = 'chase';
  e.path = [[10, 10], [11, 10]];
  e.repathTimer = 100; // silence the periodic repath: only the stuck check may fire
  const before = e.repaths;
  for (let i = 0; i < 7; i++) e.update(0.5, { x: 12, y: 10 }, { night: true, aggression: 2 }, world);
  assert.ok(e.repaths > before, 'stuck enemy must repath');
});

test('enemies: head weakpoint doubles damage on the big dweller', () => {
  const e = new Enemy({ x: 0, y: 0, kind: 'brute' });
  const body = e.takeHit(10, false);
  const e2 = new Enemy({ x: 0, y: 0, kind: 'brute' });
  const head = e2.takeHit(10, true);
  assert.equal(head, body * 2, `head ${head} should be double body ${body}`);
});

test('enemies: wave size grows with the night', () => {
  assert.ok(spawnWave(1).length === 2, 'night 1 spawns 2');
  assert.ok(spawnWave(3).length >= 6, 'night 3 spawns at least 6');
});
