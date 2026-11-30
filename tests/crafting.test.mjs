import test from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES, Crafting } from '../game/src/crafting.js';
import { Inventory } from '../game/src/inventory.js';

function stocked() {
  const inv = new Inventory();
  inv.add('wood', 50);
  inv.add('stone', 50);
  inv.add('berry', 50);
  inv.add('fiber', 50);
  inv.add('iron', 50);
  return inv;
}

test('crafting: missing ingredients fail naming the missing one', () => {
  const inv = new Inventory();
  const c = new Crafting();
  const err = c.canStart('axe', inv);
  assert.equal(err.ok, false);
  assert.match(err.reason, /wood|stone/, `reason should name a material, got ${err.reason}`);
});

test('crafting: no proficiency makes heavy recipes slower', () => {
  const fast = new Crafting();
  fast.setProficiency('axe', 100);
  const slow = new Crafting();
  const tFast = fast.timeFor('axe');
  const tSlow = slow.timeFor('axe');
  assert.ok(tSlow > tFast * 1.4, `slow ${tSlow} should be much slower than fast ${tFast}`);
  assert.ok(tSlow <= tFast * 5, 'slow must stay within 5x');
});

test('crafting: batch of 20 saves about 25% of the logistics time', () => {
  const c = new Crafting();
  const single = c.timeFor('torch');
  const batch = c.timeFor('torch', 20);
  assert.ok(batch < single * 20 * 0.8, `batch ${batch} should beat ${single * 20}`);
  assert.ok(batch > single * 10, 'batch must still cost real time');
});

test('crafting: interrupted at 50% resumes without double-charging stamina', () => {
  const inv = stocked();
  const c = new Crafting();
  const act = c.start('axe', inv);
  assert.ok(act.ok);
  c.update(act, 999, inv); // not used; use tick below
  const c2 = new Crafting();
  const a2 = c2.start('axe', stocked());
  const half = c2.timeFor('axe') / 2;
  c2.update(a2, half, stocked());
  const spentBefore = c2.staminaSpent;
  c2.interrupt(a2);
  const a3 = c2.resume(a2, stocked());
  c2.update(a3, c2.timeFor('axe'), stocked());
  assert.ok(a3.done, 'resumed craft should finish');
  assert.ok(c2.staminaSpent <= spentBefore + 1, `stamina double-charged: ${c2.staminaSpent} vs ${spentBefore}`);
});

test('crafting: finishing a recipe grants its output and proficiency', () => {
  const inv = stocked();
  const c = new Crafting();
  const act = c.start('torch', inv);
  c.update(act, c.timeFor('torch') + 1, inv);
  assert.ok(act.done);
  assert.ok(inv.count('torch') >= 1, 'torch should land in inventory');
  assert.ok(c.proficiency('torch') > 0, 'proficiency should grow');
});

test('crafting: at least 8 recipes exist as data', () => {
  assert.ok(Object.keys(RECIPES).length >= 8, `only ${Object.keys(RECIPES).length} recipes`);
});
