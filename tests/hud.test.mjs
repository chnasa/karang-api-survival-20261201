import test from 'node:test';
import assert from 'node:assert/strict';
import { meterColor, jobLines, buildMenuItems, ScreenStack, AccessibilitySettings } from '../game/src/hud.js';
import { Trauma } from '../game/src/feel.js';
import { Camera } from '../game/src/camera.js';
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

test('hud: screen stack pushes, peeks and pops in order', () => {
  const stack = new ScreenStack();
  assert.equal(stack.current(), 'title');
  stack.push('playing');
  stack.push('pause');
  assert.equal(stack.current(), 'pause');
  assert.equal(stack.pop(), 'pause');
  assert.equal(stack.current(), 'playing');
  stack.pop();
  assert.equal(stack.current(), 'title');
  assert.equal(stack.pop(), null, 'popping the last screen keeps the base screen');
  assert.equal(stack.current(), 'title');
});

test('hud: accessibility settings scale shake and camera motion', () => {
  const settings = new AccessibilitySettings();
  assert.equal(settings.shakeScale, 0.7, 'default shake is 70% per the skill');
  const trauma = new Trauma();
  const camera = new Camera(800, 450);
  settings.applyTo(trauma, camera);
  assert.equal(trauma.shakeScale, 0.7);
  assert.equal(camera.motionScale, 1, 'camera motion is full by default');
  settings.setShake(0);
  settings.applyTo(trauma, camera);
  assert.equal(trauma.shakeScale, 0);
  settings.setShake(2);
  assert.equal(settings.shakeScale, 1, 'shake clamps to 1');
  settings.setShake(-1);
  assert.equal(settings.shakeScale, 0, 'shake clamps to 0');
  settings.reduceCameraMotion = true;
  settings.applyTo(trauma, camera);
  assert.equal(camera.motionScale, 0, 'reduced camera motion kills look-ahead and zoom punch');
});
