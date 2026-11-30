import test from 'node:test';
import assert from 'node:assert/strict';
import { meterColor, jobLines, buildMenuItems } from '../game/src/hud.js';
import { JobBoard } from '../game/src/jobs.js';

test('hud: meter colour warns as the value falls', () => {
  assert.equal(meterColor(90), '#7ec850');
  assert.equal(meterColor(50), '#e8b23a');
  assert.equal(meterColor(15), '#e84a3a');
});

test('hud: job lines show the board with medals', () => {
  const board = new JobBoard();
  board.done.set('first-fire', 'gold');
  const lines = jobLines(board);
  assert.equal(lines.length, 12);
  assert.ok(lines[0].includes('Api Pertama'));
  assert.ok(lines[0].includes('gold') || lines[0].includes('★'));
});

test('hud: build menu marks what the player can afford', () => {
  const inv = { has: (id, n) => id === 'wood' && n <= 3 };
  const items = buildMenuItems(inv);
  assert.ok(items.length >= 20);
  const campfire = items.find((i) => i.id === 'campfire');
  assert.equal(campfire.affordable, false, 'campfire costs 5 wood, player has 3');
  const fence = items.find((i) => i.id === 'fence');
  assert.equal(fence.affordable, true, 'fence costs 2 wood');
});
