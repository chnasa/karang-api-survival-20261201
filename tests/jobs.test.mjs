import test from 'node:test';
import assert from 'node:assert/strict';
import { JOBS, JobBoard } from '../game/src/jobs.js';

test('jobs: exactly 12 contracts are defined in 3 tiers', () => {
  assert.equal(JOBS.length, 12);
  const tiers = { early: 0, mid: 0, late: 0 };
  for (const j of JOBS) tiers[j.tier]++;
  assert.deepEqual(tiers, { early: 4, mid: 4, late: 4 });
});

test('jobs: completing a contract grants a medal and its unlock', () => {
  const board = new JobBoard();
  const state = { gathered: { wood: 10 }, built: [], cooked: 0, nights: 0 };
  board.check(state);
  const done = board.completed('first-fire');
  assert.equal(done, false, 'first-fire needs a campfire built, not wood');
  board.check({ gathered: {}, built: ['campfire'], cooked: 0, nights: 0 });
  assert.equal(board.completed('first-fire'), true);
  assert.ok(['bronze', 'silver', 'gold'].includes(board.medal('first-fire')));
});

test('jobs: late contracts stay locked until prerequisites are met', () => {
  const board = new JobBoard();
  assert.equal(board.locked('survive-3-nights', { nights: 1, completed: [] }), true);
  assert.equal(board.locked('survive-3-nights', { nights: 3, completed: [] }), false);
});

test('jobs: medals grade by completion time', () => {
  const board = new JobBoard();
  assert.equal(board.medalFor(30, 60, 120), 'gold');
  assert.equal(board.medalFor(90, 60, 120), 'silver');
  assert.equal(board.medalFor(200, 60, 120), 'bronze');
});
