import test from 'node:test';
import assert from 'node:assert/strict';
import { UPGRADES, canUnlock, unlock } from '../game/src/basecamp.js';

test('basecamp: upgrade without its requirement is refused', () => {
  const owned = new Set();
  const r = canUnlock('workshop', owned);
  assert.equal(r.ok, false);
  assert.match(r.reason, /butuh/i);
});

test('basecamp: unlocking gives its provides and opens new missions', () => {
  const owned = new Set(['foundation']);
  assert.equal(canUnlock('campfire', owned).ok, true);
  unlock('campfire', owned);
  assert.ok(owned.has('campfire'));
  assert.equal(canUnlock('kitchen', owned).ok, true, 'kitchen should open once campfire is owned');
});

test('basecamp: excludes prevent owning two rivals', () => {
  const owned = new Set(['hut']);
  const r = canUnlock('tent', owned);
  assert.equal(r.ok, false, 'tent is excluded by hut');
});

test('basecamp: at least 8 upgrades form a graph', () => {
  assert.ok(Object.keys(UPGRADES).length >= 8);
  const roots = Object.values(UPGRADES).filter((u) => u.requires.length === 0);
  assert.ok(roots.length >= 1, 'graph needs a root');
});
