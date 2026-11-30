import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, weightedPick } from '../game/src/random.js';

test('rng: same seed gives the same first 100 numbers', () => {
  const a = mulberry32(1);
  const b = mulberry32(1);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
});

test('rng: different seeds differ', () => {
  const a = mulberry32(1)();
  const b = mulberry32(2)();
  assert.notEqual(a, b);
});

test('rng: values stay in [0, 1)', () => {
  const rng = mulberry32(7);
  for (let i = 0; i < 1000; i++) {
    const v = rng();
    assert.ok(v >= 0 && v < 1, `out of range: ${v}`);
  }
});

test('weightedPick: common beats legendary over many rolls', () => {
  const rng = mulberry32(42);
  const table = [['common', 90], ['rare', 9], ['legendary', 1]];
  const counts = { common: 0, rare: 0, legendary: 0 };
  for (let i = 0; i < 10000; i++) counts[weightedPick(rng, table)]++;
  assert.ok(counts.common > counts.rare, `common ${counts.common} <= rare ${counts.rare}`);
  assert.ok(counts.rare > counts.legendary, `rare ${counts.rare} <= legendary ${counts.legendary}`);
  assert.ok(counts.legendary > 0, 'legendary never picked');
});

test('weightedPick: empty table throws', () => {
  assert.throws(() => weightedPick(mulberry32(1), []), /empty/);
});
