import test from 'node:test';
import assert from 'node:assert/strict';
import { Camera } from '../game/src/camera.js';

test('camera: follows the target with exponential smoothing', () => {
  const cam = new Camera(800, 450);
  cam.snap(0, 0);
  cam.update(1 / 60, { x: 200, y: 100, vx: 0, vy: 0 });
  assert.ok(cam.x > 0 && cam.x < 200, `camera should move partway, got ${cam.x}`);
});

test('camera: deadzone keeps small moves from shaking the view', () => {
  const cam = new Camera(800, 450);
  cam.snap(100, 100);
  cam.update(1 / 60, { x: 105, y: 100, vx: 0, vy: 0 });
  assert.equal(cam.x, 100, 'inside the deadzone the camera must not move');
});

test('camera: look-ahead leads the target in its direction of travel', () => {
  const cam = new Camera(800, 450);
  cam.snap(100, 100);
  for (let i = 0; i < 120; i++) cam.update(1 / 60, { x: 100 + i, y: 100, vx: 60, vy: 0 });
  assert.ok(cam.x > 150, `look-ahead should push the camera past the target, got ${cam.x}`);
});

test('camera: zoom punch rises then decays back to 1', () => {
  const cam = new Camera(800, 450);
  cam.punch(0.08);
  assert.ok(cam.zoom > 1);
  for (let i = 0; i < 300; i++) cam.update(1 / 60, { x: 0, y: 0, vx: 0, vy: 0 });
  assert.ok(Math.abs(cam.zoom - 1) < 0.001, `zoom should settle at 1, got ${cam.zoom}`);
});

test('camera: clamps to the world so it never shows outside the map', () => {
  const cam = new Camera(800, 450);
  cam.setBounds(96 * 16, 64 * 16);
  cam.snap(-500, -500);
  assert.ok(cam.x >= 0 && cam.y >= 0, 'camera must not go negative past the world edge');
});

test('camera: motionScale 0 disables zoom punch', () => {
  const cam = new Camera(800, 450);
  cam.motionScale = 0;
  cam.punch(0.08);
  assert.equal(cam.zoom, 1, 'no zoom punch when camera motion is reduced');
});
