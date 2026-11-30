import test from 'node:test';
import assert from 'node:assert/strict';
import { DayClock, Campfire } from '../game/src/daynight.js';

test('daynight: 180 seconds is one full day', () => {
  const clock = new DayClock();
  assert.equal(clock.dayLength, 180);
  clock.update(180);
  assert.equal(clock.day, 2);
  assert.equal(clock.phase(), 'dawn', 'a new day opens with dawn');
});

test('daynight: phases run dawn -> day -> dusk -> night -> dawn', () => {
  const clock = new DayClock();
  assert.equal(clock.phase(), 'dawn');
  clock.update(20);
  assert.equal(clock.phase(), 'day');
  clock.update(105);
  assert.equal(clock.phase(), 'dusk');
  clock.update(20);
  assert.equal(clock.phase(), 'night');
  clock.update(40);
  assert.equal(clock.phase(), 'dawn');
  assert.equal(clock.day, 2);
});

test('daynight: night raises aggression, day does not', () => {
  const clock = new DayClock();
  assert.ok(clock.aggression() < 1.5, 'day aggression too high');
  clock.update(140);
  assert.equal(clock.phase(), 'night');
  assert.ok(clock.aggression() > 2, `night aggression ${clock.aggression()} too low`);
});

test('daynight: campfire burns fuel and goes out', () => {
  const fire = new Campfire();
  fire.light();
  assert.ok(fire.lit);
  fire.addFuel(10);
  fire.update(11);
  assert.equal(fire.lit, false, 'fire should be out after fuel spent');
  assert.equal(fire.safeRadius(), 0, 'dead fire gives no safe radius');
});

test('daynight: rain kills an unfuelled fire, fuelled fire survives', () => {
  const dry = new Campfire();
  dry.light();
  dry.update(0, { raining: true });
  assert.equal(dry.lit, false, 'rain should kill a fire with no fuel reserve');
  const wet = new Campfire();
  wet.light();
  wet.addFuel(30);
  wet.update(0, { raining: true });
  assert.equal(wet.lit, true, 'fuelled fire should survive rain');
});

test('daynight: light level is dark at night, bright at noon', () => {
  const clock = new DayClock();
  clock.update(60);
  assert.ok(clock.lightLevel() > 0.8, 'noon should be bright');
  clock.update(90);
  assert.ok(clock.lightLevel() < 0.3, 'night should be dark');
});
