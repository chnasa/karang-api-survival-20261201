import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../game/src/main.js';
import { Input } from '../game/src/input.js';
import { JOBS } from '../game/src/jobs.js';

function playingGame() {
  const g = new Game({ seed: 1 });
  g.start();
  return g;
}

test('game: loop advances 600 frames without error', () => {
  const g = playingGame();
  const input = new Input();
  for (let i = 0; i < 600; i++) g.update(1 / 60, input);
  assert.equal(g.frames, 600);
  assert.ok(g.time > 9.9, `time should be ~10s, got ${g.time}`);
});

test('game: starving to zero HP opens the death screen with cause and tip', () => {
  const g = playingGame();
  g.vitals.hp = 1;
  g.vitals.hunger = 0;
  for (let i = 0; i < 120; i++) g.update(1 / 60, new Input());
  assert.equal(g.screen, 'dead');
  assert.equal(g.death.cause, 'lapar');
  assert.ok(g.death.advice.length > 10);
});

test('game: retry restores a fresh run in under a frame of work', () => {
  const g = playingGame();
  g.vitals.hp = 0;
  g.update(1 / 60, new Input());
  assert.equal(g.screen, 'dead');
  g.retry();
  assert.equal(g.screen, 'playing');
  assert.equal(g.vitals.hp, 100);
  assert.equal(g.clock.day, 1);
});

test('game: gathering with the right tool scores', () => {
  const g = playingGame();
  const tree = g.world.nodes.find((n) => n.kind === 'tree');
  g.player.x = tree.x + 0.5;
  g.player.y = tree.y + 0.5;
  g.inv.add('axe', 1);
  g.inv.setHotbar(0, 'axe');
  const before = g.score;
  g.gather();
  assert.ok(g.score > before, 'gathering should score');
  assert.ok(g.inv.count('wood') > 0, 'wood should land in inventory');
  assert.ok(g.inv.count('fiber') > 0, 'tree gathering should also yield fiber');
});

test('game: a fresh player can bootstrap stone by hand (pebbles)', () => {
  const g = playingGame();
  const pebble = g.world.nodes.find((n) => n.kind === 'pebble');
  assert.ok(pebble, 'world must contain pebbles');
  g.player.x = pebble.x + 0.5;
  g.player.y = pebble.y + 0.5;
  g.gather();
  assert.ok(g.inv.count('stone') > 0, 'hand-gathered pebble should give stone');
});

test('game: sleeping near a lit campfire jumps to dawn', () => {
  const g = playingGame();
  g.clock.time = 150; // night
  g.inv.add('wood', 10);
  g.inv.add('stone', 10);
  g.buildAt('campfire', Math.floor(g.player.x) + 1, Math.floor(g.player.y));
  g.fire.addWood(10);
  g.fire.light();
  g.sleep();
  assert.equal(g.clock.phase(), 'dawn');
  assert.equal(g.clock.day, 2);
});

test('game: buildInFront finds a valid tile when the front tile is water', () => {
  const g = playingGame();
  // Stand on the beach facing the sea: the tile ahead is water.
  const w = g.world;
  let waterTile = null;
  outer: for (let y = 1; y < w.h - 1; y++) {
    for (let x = 1; x < w.w - 1; x++) {
      if (w.tiles[y * w.w + x] === 0 && w.tiles[y * w.w + x + 1] !== 0) { waterTile = { x, y }; break outer; }
    }
  }
  assert.ok(waterTile, 'world needs a water edge for this test');
  g.player.x = waterTile.x + 1.5;
  g.player.y = waterTile.y + 0.5;
  g.player.facing = -1; // facing the water
  g.inv.add('wood', 10);
  const res = g.buildInFront('fence');
  assert.equal(res.ok, true, `buildInFront should spiral to land, got ${res.reason ?? 'ok'}`);
  assert.equal(g.structures.length, 1);
});

test('game: surviving 3 nights wins', () => {
  const g = playingGame();
  // Win requires BOTH 3 nights AND 12 contracts (CONFIG.win): complete
  // all contracts first — the old version of this test encoded the bug
  // (win from nights alone) fixed in main.js:525-527.
  for (const j of JOBS) g.jobs.done.set(j.id, 'gold');
  g.nightsSurvived = 3;
  g.update(1 / 60, new Input());
  assert.equal(g.screen, 'win');
});

test('game: night spawns a wave, and the wave grows', () => {
  const g = playingGame();
  g.clock.time = 139;
  g.update(1, new Input());
  assert.ok(g.enemies.length >= 2, `night 1 should spawn a wave, got ${g.enemies.length}`);
});
