// Karang Api — win-condition fix tests (RED first, then GREEN).
// The win screen must require BOTH 3 nights survived AND 12 contracts
// done (CONFIG.win). Before the fix, Game.update() only checked nights,
// so a player could win after 3 nights with zero contracts done.
// The sleep guard tests cover the judge note: sleeping must be refused
// while a dweller is close to the camp.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../game/src/main.js';
import { Input } from '../game/src/input.js';
import { CONFIG } from '../game/src/config.js';
import { JOBS } from '../game/src/jobs.js';
import { Enemy } from '../game/src/enemies.js';

function playingGame() {
  const g = new Game({ seed: 1 });
  g.start();
  return g;
}

function completeJobs(g, ids) {
  for (const id of ids) g.jobs.done.set(id, 'gold');
}

const ALL_JOB_IDS = JOBS.map((j) => j.id);

// (a) — the bug: 3 nights survived but fewer than 12 contracts must
// NOT win. Note update() itself completes 'survive-3-nights' from the
// snapshot, so 5 hand-completed jobs become 6 — still below 12.
test('win-condition: 3 nights with contracts unfinished does not win', () => {
  const g = playingGame();
  completeJobs(g, ALL_JOB_IDS.slice(0, 5));
  g.nightsSurvived = CONFIG.win.nightsToSurvive;
  g.update(1 / 60, new Input());
  assert.ok(g.jobs.count() < CONFIG.win.contractsToWin, `contracts should stay below 12, got ${g.jobs.count()}`);
  assert.equal(g.screen, 'playing', `3 nights with ${g.jobs.count()}/12 contracts must not win, got ${g.screen}`);
});

// (b) — 3 nights AND all 12 contracts wins.
test('win-condition: 3 nights with all 12 contracts wins', () => {
  const g = playingGame();
  completeJobs(g, ALL_JOB_IDS);
  g.nightsSurvived = CONFIG.win.nightsToSurvive;
  g.update(1 / 60, new Input());
  assert.equal(g.jobs.count(), CONFIG.win.contractsToWin);
  assert.equal(g.screen, 'win');
});

// (c) — the other half of the gate is unchanged: 12 contracts but only
// 2 nights must not win, and the boundary 11/12 at 3 nights must not
// win either. The 11 completed here include 'survive-3-nights' itself,
// so update() cannot auto-complete a 12th from the snapshot.
test('win-condition: 12 contracts with only 2 nights does not win', () => {
  const g = playingGame();
  completeJobs(g, ALL_JOB_IDS);
  g.nightsSurvived = CONFIG.win.nightsToSurvive - 1;
  g.update(1 / 60, new Input());
  assert.equal(g.screen, 'playing');
});

test('win-condition: 3 nights with 11 of 12 contracts does not win', () => {
  const g = playingGame();
  completeJobs(g, [...ALL_JOB_IDS.slice(0, 10), 'survive-3-nights']);
  g.nightsSurvived = CONFIG.win.nightsToSurvive;
  g.update(1 / 60, new Input());
  assert.equal(g.jobs.count(), CONFIG.win.contractsToWin - 1);
  assert.equal(g.screen, 'playing');
});

// (c) — the win screen is sticky once reached, and death still works
// on a run that has not won.
test('win-condition: win screen stays win on further updates', () => {
  const g = playingGame();
  completeJobs(g, ALL_JOB_IDS);
  g.nightsSurvived = CONFIG.win.nightsToSurvive;
  g.update(1 / 60, new Input());
  assert.equal(g.screen, 'win');
  g.update(1 / 60, new Input());
  assert.equal(g.screen, 'win');
});

test('win-condition: death still fires on a run that has not won', () => {
  const g = playingGame();
  g.vitals.hp = 1;
  g.vitals.hunger = 0;
  for (let i = 0; i < 120; i++) g.update(1 / 60, new Input());
  assert.equal(g.screen, 'dead');
});

// Sleep guard — the judge note: sleeping near the fire must not count
// a night while a dweller is closing in on the camp.
function campfireGame() {
  const g = playingGame();
  g.clock.time = 150; // night
  g.inv.add('wood', 10);
  g.inv.add('stone', 10);
  g.buildAt('campfire', Math.floor(g.player.x) + 1, Math.floor(g.player.y));
  g.fire.addWood(10);
  g.fire.light();
  return g;
}

test('sleep-guard: sleep is refused while an enemy is close to the camp', () => {
  const g = campfireGame();
  g.enemies.push(new Enemy({ x: g.player.x + 3, y: g.player.y, kind: 'dweller' }));
  const slept = g.sleep();
  assert.equal(slept, false, 'sleep must be refused with an enemy 3 tiles away');
  assert.equal(g.nightsSurvived, 0, 'a refused sleep must not count a night');
  assert.equal(g.clock.day, 1, 'a refused sleep must not advance the day');
});

test('sleep-guard: sleep still works when the nearest enemy is far away', () => {
  const g = campfireGame();
  g.enemies.push(new Enemy({ x: g.player.x + 20, y: g.player.y, kind: 'dweller' }));
  const slept = g.sleep();
  assert.equal(slept, true, 'sleep must work with the enemy 20 tiles away');
  assert.equal(g.nightsSurvived, 1);
});
