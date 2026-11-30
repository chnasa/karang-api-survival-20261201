import test from 'node:test';
import assert from 'node:assert/strict';
import { serializeSave, parseSave, migrateSave, CURRENT_VERSION } from '../game/src/save.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

test('save: round-trip keeps the state', () => {
  const store = memoryStorage();
  const state = { day: 2, hp: 77, inventory: { wood: 5 }, seed: 1 };
  serializeSave(store, state);
  const loaded = parseSave(store);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.day, 2);
  assert.equal(loaded.state.hp, 77);
  assert.equal(loaded.state.inventory.wood, 5);
});

test('save: a v1 save migrates to v2', () => {
  const store = memoryStorage();
  store.setItem('karang-api-save', JSON.stringify({ version: 1, day: 1, hp: 50 }));
  const loaded = parseSave(store);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.version, CURRENT_VERSION);
  assert.ok('contracts' in loaded.state, 'migration should add the contracts field');
});

test('save: corrupt main save falls back to the backup', () => {
  const store = memoryStorage();
  const state = { day: 3, hp: 40, inventory: {}, seed: 1 };
  serializeSave(store, state);
  store.setItem('karang-api-save', '{broken json');
  const loaded = parseSave(store);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.fromBackup, true);
  assert.equal(loaded.state.day, 3);
});

test('save: a newer save than the game knows is refused', () => {
  const store = memoryStorage();
  store.setItem('karang-api-save', JSON.stringify({ version: 99, day: 1 }));
  const loaded = parseSave(store);
  assert.equal(loaded.ok, false);
  assert.match(loaded.reason, /baru|versi/i);
});

test('save: migrateSave is a pure v1 -> v2 step', () => {
  const out = migrateSave({ version: 1, day: 1 });
  assert.equal(out.version, 2);
  assert.deepEqual(out.contracts, []);
});
