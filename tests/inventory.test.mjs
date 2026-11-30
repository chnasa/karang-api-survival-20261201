import test from 'node:test';
import assert from 'node:assert/strict';
import { Inventory, ITEMS } from '../game/src/inventory.js';

test('inventory: stacks merge and count', () => {
  const inv = new Inventory();
  inv.add('wood', 5);
  inv.add('wood', 3);
  assert.equal(inv.count('wood'), 8);
  assert.equal(inv.usedSlots(), 1);
});

test('inventory: full inventory refuses overflow and reports it', () => {
  const inv = new Inventory();
  const ids = ['wood', 'stone', 'berry', 'cooked', 'fiber', 'iron', 'torch', 'axe', 'pickaxe', 'spear', 'bandage', 'trap'];
  for (const id of ids) inv.add(id, 1);
  assert.equal(inv.usedSlots(), 12);
  const left = inv.add('rope', 5);
  assert.equal(left, 5, 'nothing should fit when full');
  assert.equal(inv.count('rope'), 0);
});

test('inventory: remove only what exists', () => {
  const inv = new Inventory();
  inv.add('stone', 2);
  assert.equal(inv.remove('stone', 5), false);
  assert.equal(inv.count('stone'), 2);
  assert.equal(inv.remove('stone', 2), true);
  assert.equal(inv.count('stone'), 0);
  assert.equal(inv.usedSlots(), 0, 'empty slot frees up');
});

test('inventory: hotbar holds 4 tools and cycles', () => {
  const inv = new Inventory();
  inv.add('axe', 1);
  inv.add('torch', 1);
  inv.setHotbar(0, 'axe');
  inv.setHotbar(1, 'torch');
  assert.equal(inv.hotbar[0], 'axe');
  assert.equal(inv.cycleHotbar(1), 'torch');
  assert.equal(inv.cycleHotbar(-1), 'axe', 'cycle back returns to axe');
});

test('inventory: item defs carry stack limits', () => {
  assert.ok(ITEMS.wood.stack >= 50, 'wood should stack high');
  assert.ok(ITEMS.axe.stack === 1, 'tools do not stack');
});
