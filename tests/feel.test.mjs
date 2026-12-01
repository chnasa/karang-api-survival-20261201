import test from 'node:test';
import assert from 'node:assert/strict';
import { Trauma, HitStop, TweenManager, easeOutBack, ParticlePool } from '../game/src/feel.js';

test('feel: trauma caps at 1.0 no matter how much piles on', () => {
  const t = new Trauma();
  t.add(0.8);
  t.add(0.8);
  assert.equal(t.value, 1.0);
});

test('feel: shake offset scales with trauma squared and decays to zero', () => {
  const t = new Trauma();
  t.add(0.5);
  const off1 = t.offset(0.016);
  assert.ok(Math.abs(off1.x) > 0, 'trauma should shake');
  for (let i = 0; i < 200; i++) t.offset(0.016);
  assert.equal(t.value, 0, 'trauma must decay away');
  assert.deepEqual(t.offset(0.016), { x: 0, y: 0, rot: 0 });
});

test('feel: only the newest hit-stop restores the time scale', () => {
  const hs = new HitStop();
  hs.freeze(0.1);
  const firstScale = hs.scale;
  hs.freeze(0.05);
  hs.finish(1); // the first timer firing must not restore while the second lives
  assert.ok(hs.scale < 1, 'second freeze still active');
  hs.finish(2);
  assert.equal(hs.scale, 1, 'newest freeze ending restores time');
  assert.equal(firstScale, 0.05);
});

test('feel: easeOutBack overshoots above 1 near the end', () => {
  assert.ok(easeOutBack(0.9) > 1, `easeOutBack(0.9) = ${easeOutBack(0.9)} should overshoot`);
  assert.equal(easeOutBack(1), 1);
});

test('feel: tween manager runs a tween to completion', () => {
  const tm = new TweenManager();
  const seen = [];
  tm.tween(0.2, (k) => seen.push(k));
  tm.update(0.1);
  tm.update(0.1);
  tm.update(0.1);
  assert.ok(seen.length >= 2);
  assert.equal(seen[seen.length - 1], 1);
  assert.equal(tm.tweens.length, 0, 'finished tween leaves the list');
});

test('feel: particle pool reuses slots instead of growing', () => {
  const pool = new ParticlePool(8);
  for (let i = 0; i < 20; i++) pool.spawn(0, 0, 1, 1, 1);
  assert.ok(pool.alive() <= 8, `pool grew past its cap: ${pool.alive()}`);
  pool.update(5);
  assert.equal(pool.alive(), 0, 'dead particles free their slots');
});

test('feel: shakeScale 0 silences shake without touching trauma', () => {
  const t = new Trauma();
  t.add(0.8);
  t.shakeScale = 0;
  assert.deepEqual(t.offset(0.016), { x: 0, y: 0, rot: 0 });
  assert.ok(t.value > 0, 'trauma itself still decays normally');
});
