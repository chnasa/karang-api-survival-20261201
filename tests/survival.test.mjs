import test from 'node:test';
import assert from 'node:assert/strict';
import { Vitals } from '../game/src/survival.js';

test('survival: one full active day drains hunger 60-70%', () => {
  const v = new Vitals();
  v.tick(180, { active: true });
  assert.ok(v.hunger >= 30 && v.hunger <= 40, `hunger after a day: ${v.hunger}`);
});

test('survival: hunger at zero drains HP with a readable cause', () => {
  const v = new Vitals();
  v.hunger = 0;
  v.tick(10, { active: false });
  assert.ok(v.hp < 100, 'HP should fall when starving');
  assert.equal(v.lastCause, 'lapar', `cause should be lapar, got ${v.lastCause}`);
});

test('survival: raw food gives calories plus poison, cooked gives vitamins', () => {
  const v = new Vitals();
  v.hunger = 50;
  v.eat('berry', { raw: true });
  assert.ok(v.hasEffect('racun'), 'raw berry should poison');
  const v2 = new Vitals();
  v2.hunger = 50;
  v2.eat('berry', { raw: false });
  assert.ok(!v2.hasEffect('racun'), 'cooked berry should not poison');
  assert.ok(v2.vitamin > 50, 'cooked food should raise vitamins');
});

test('survival: two days without vitamins lowers max energy in steps', () => {
  const v = new Vitals();
  v.vitamin = 0;
  v.tick(180, { active: false });
  v.tick(180, { active: false });
  assert.ok(v.maxEnergy < 100, `maxEnergy should drop, got ${v.maxEnergy}`);
});

test('survival: HP only recovers when fed and resting', () => {
  const v = new Vitals();
  v.hp = 50;
  v.hunger = 20;
  v.tick(10, { active: false, resting: false });
  assert.equal(v.hp, 50, 'HP must not recover while hungry');
  const v2 = new Vitals();
  v2.hp = 50;
  v2.hunger = 90;
  v2.tick(10, { active: false, resting: true });
  assert.ok(v2.hp > 50, 'HP should recover when fed and resting');
});

test('survival: generic effect table drives a stat modifier', () => {
  const v = new Vitals();
  v.addEffect('dingin', 1, 30, { speed: -0.3 });
  assert.equal(v.modifier('speed'), -0.3);
  v.tick(31, { active: false });
  assert.equal(v.modifier('speed'), 0, 'expired effect must stop applying');
});
