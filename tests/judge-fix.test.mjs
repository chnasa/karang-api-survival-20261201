// Karang Api — judge round-1 fix tests (RED first, then GREEN).
// Covers the five logic gaps the panel found by reading the code:
// basecamp never wired in, crafting not costing energy, flee
// unreachable, ensureReachable dead, parseSave never called — plus the
// win-screen shot (shots.js `end` must show screen 'win').
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../game/src/main.js';
import { Input } from '../game/src/input.js';
import { Enemy } from '../game/src/enemies.js';
import { ensureReachable, TILE } from '../game/src/world.js';
import { applyShot } from '../game/src/shots.js';
import { CONFIG } from '../game/src/config.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

function playingGame() {
  const g = new Game({ seed: 1 });
  g.start();
  return g;
}

function stockedGame() {
  const g = playingGame();
  g.inv.add('wood', 50);
  g.inv.add('stone', 50);
  g.inv.add('berry', 50);
  g.inv.add('fiber', 50);
  return g;
}

// 5a — the basecamp upgrade graph is wired into the game: building a
// structure unlocks its upgrade, and a structure whose requirement is
// not built yet is refused with a readable reason.
test('judge-fix 5a: building campfire unlocks its basecamp upgrade', () => {
  const g = stockedGame();
  const res = g.buildAt('campfire', Math.floor(g.player.x) + 1, Math.floor(g.player.y));
  assert.equal(res.ok, true, `campfire build should succeed, got ${res.reason ?? 'ok'}`);
  assert.ok(g.upgrades.has('campfire'), 'campfire upgrade must be owned after building it');
});

test('judge-fix 5a: kitchen cannot be built before its campfire requirement', () => {
  const g = stockedGame();
  const res = g.buildAt('kitchen', Math.floor(g.player.x) + 1, Math.floor(g.player.y));
  assert.equal(res.ok, false, 'kitchen without campfire must be refused');
  assert.match(res.reason, /api unggun|campfire/i, `reason must name the missing requirement, got: ${res.reason}`);
  assert.equal(g.structures.length, 0, 'refused build must not place a structure');
  // After the campfire exists, the same build succeeds.
  g.buildAt('campfire', Math.floor(g.player.x) + 1, Math.floor(g.player.y));
  const res2 = g.buildAt('kitchen', Math.floor(g.player.x) + 2, Math.floor(g.player.y));
  assert.equal(res2.ok, true, `kitchen after campfire should succeed, got ${res2.reason ?? 'ok'}`);
});

// 5b — crafting costs real energy from Vitals, not just a counter.
test('judge-fix 5b: starting a craft spends energyPerCraft from Vitals', () => {
  const g = stockedGame();
  const before = g.vitals.energy;
  const res = g.craft('torch');
  assert.equal(res.ok, true, `craft should start, got ${res.reason ?? 'ok'}`);
  assert.equal(
    g.vitals.energy,
    before - CONFIG.meters.energyPerCraft,
    `energy should drop by energyPerCraft (${CONFIG.meters.energyPerCraft}), was ${before} now ${g.vitals.energy}`,
  );
});

// 5c — flee must be reachable at the real day aggression (1.0).
test('judge-fix 5c: a demoralised dweller flees in daylight, not at night', () => {
  const day = new Enemy({ x: 10, y: 10, kind: 'dweller' });
  day.morale = -1;
  day.update(0.5, { x: 11, y: 10 }, { night: false, aggression: 1.0 });
  assert.equal(day.state, 'flee', `should flee at day aggression 1.0, got ${day.state}`);
  assert.ok(day.x < 10, 'fleeing enemy must move away from the player');
  const night = new Enemy({ x: 10, y: 10, kind: 'dweller' });
  night.morale = -1;
  night.update(0.5, { x: 11, y: 10 }, { night: true, aggression: 2.6 });
  assert.notEqual(night.state, 'flee', 'must not flee at night aggression 2.6');
});

// 5d — ensureReachable must use the flood-fill result, not isWalkable.
test('judge-fix 5d: a lone tree on an unreachable islet gets a reachable replacement', () => {
  const w = 12;
  const h = 12;
  const tiles = new Uint8Array(w * h).fill(TILE.WATER);
  for (let y = 1; y <= 10; y++) for (let x = 1; x <= 5; x++) tiles[y * w + x] = TILE.GRASS;
  for (let y = 5; y <= 6; y++) for (let x = 9; x <= 10; x++) tiles[y * w + x] = TILE.GRASS;
  const world = {
    w, h, tiles,
    spawn: { x: 2, y: 2 },
    crater: { x: 3, y: 3 },
    seed: 1,
    nodes: [
      { id: 0, kind: 'tree', x: 9, y: 5, hp: 3, maxHp: 3, yield: 'wood', amount: 2, tool: 'axe' },
      { id: 1, kind: 'rock', x: 3, y: 3, hp: 4, maxHp: 4, yield: 'stone', amount: 2, tool: 'pickaxe' },
      { id: 2, kind: 'berry', x: 3, y: 4, hp: 1, maxHp: 1, yield: 'berry', amount: 3, tool: 'hand' },
    ],
  };
  ensureReachable(world);
  const trees = world.nodes.filter((n) => n.kind === 'tree');
  assert.ok(trees.length >= 2, `a replacement tree should be planted, got ${trees.length} tree(s)`);
  assert.ok(trees.some((n) => n.x <= 5), 'the replacement tree must sit on the reachable landmass');
});

// 5e — a save must actually restore a run: day, meters, score, player,
// inventory, jobs, structures, fire and upgrades.
test('judge-fix 5e: saveState + loadSave restores the run', () => {
  const g = stockedGame();
  g.buildAt('campfire', Math.floor(g.player.x) + 1, Math.floor(g.player.y));
  g.fire.addWood(10);
  g.fire.light();
  g.clock.day = 2;
  g.clock.time = 30;
  g.vitals.hp = 77;
  g.vitals.hunger = 40;
  g.vitals.energy = 55;
  g.score = 250;
  g.nightsSurvived = 1;
  g.player.x = 20.5;
  g.player.y = 15.5;
  g.jobs.done.set('first-fire', 'gold');
  const store = memoryStorage();
  g.saveNow(store);
  const g2 = new Game({ seed: 1 });
  const res = g2.loadSave(store);
  assert.equal(res.ok, true, `load should succeed, got ${res.reason ?? 'ok'}`);
  assert.equal(g2.clock.day, 2);
  assert.equal(g2.clock.time, 30);
  assert.equal(g2.vitals.hp, 77);
  assert.equal(g2.vitals.hunger, 40);
  assert.equal(g2.vitals.energy, 55);
  assert.equal(g2.score, 250);
  assert.equal(g2.nightsSurvived, 1);
  assert.equal(g2.player.x, 20.5);
  assert.equal(g2.player.y, 15.5);
  assert.equal(g2.jobs.count(), 1);
  assert.ok(g2.structures.some((s) => s.kind === 'campfire'), 'campfire must be restored');
  assert.ok(g2.upgrades.has('campfire'), 'campfire upgrade must be restored');
  assert.ok(g2.inv.count('wood') > 0, 'inventory must be restored');
  assert.equal(g2.fire.lit, true, 'lit fire must be restored lit');
});

test('judge-fix 5e: loading with no save fails cleanly', () => {
  const g = new Game({ seed: 1 });
  const res = g.loadSave(memoryStorage());
  assert.equal(res.ok, false);
});

// 1 — the `end` shot must show the win screen, not plain play.
test('judge-fix 1: the end shot sets screen to win', () => {
  const g = new Game({ seed: 1 });
  applyShot(g, 'end');
  assert.equal(g.screen, 'win', `end shot must show the win screen, got ${g.screen}`);
  assert.equal(g.nightsSurvived, 3);
  assert.equal(g.jobs.count(), 12);
});
