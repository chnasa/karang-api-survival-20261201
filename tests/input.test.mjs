import test from 'node:test';
import assert from 'node:assert/strict';
import { Input } from '../game/src/input.js';

test('input: WASD axis reads the held keys', () => {
  const input = new Input();
  input.down('KeyW');
  input.down('KeyD');
  const diag = input.axis();
  assert.ok(Math.abs(diag.x - Math.SQRT1_2) < 1e-9 && Math.abs(diag.y + Math.SQRT1_2) < 1e-9,
    `diagonal must be normalised, got ${JSON.stringify(diag)}`);
  input.up('KeyW');
  assert.deepEqual(input.axis(), { x: 1, y: 0 });
});

test('input: opposite keys cancel out', () => {
  const input = new Input();
  input.down('KeyA');
  input.down('KeyD');
  assert.equal(input.axis().x, 0);
});

test('input: pressed edge fires once until consumed', () => {
  const input = new Input();
  input.down('KeyE');
  assert.equal(input.pressed('KeyE'), true);
  assert.equal(input.pressed('KeyE'), false, 'second read must not fire again');
  input.up('KeyE');
  input.down('KeyE');
  assert.equal(input.pressed('KeyE'), true, 'a fresh press fires again');
});

test('input: clearEdges drops stale presses from a previous screen', () => {
  const input = new Input();
  input.down('Enter');
  input.clearEdges();
  assert.equal(input.pressed('Enter'), false, 'a cleared edge must not fire');
  assert.equal(input.isDown('Enter'), true, 'the held key itself stays down');
});

test('input: mouse click stores its position', () => {
  const input = new Input();
  input.click(320, 240);
  assert.deepEqual(input.lastClick, { x: 320, y: 240 });
});
