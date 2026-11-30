import test from 'node:test';
import assert from 'node:assert/strict';
import { DeathCam, deathAdvice } from '../game/src/deathcam.js';

test('deathcam: ring buffer keeps only the last 5 seconds', () => {
  const cam = new DeathCam();
  for (let i = 0; i < 400; i++) cam.record({ t: i / 60, x: i, y: 0, hp: 100 });
  assert.equal(cam.frames.length, 300, '5 seconds at 60 fps');
  assert.equal(cam.frames[0].t, 100 / 60, 'oldest frame should be the 101st');
});

test('deathcam: replay returns frames in order', () => {
  const cam = new DeathCam();
  cam.record({ t: 0, x: 1, y: 2, hp: 90 });
  cam.record({ t: 1 / 60, x: 2, y: 2, hp: 80 });
  const frames = cam.replay();
  assert.equal(frames.length, 2);
  assert.equal(frames[1].x, 2);
});

test('deathcam: every cause has one concrete tip', () => {
  for (const cause of ['lapar', 'diserang', 'dingin', 'markas runtuh']) {
    const tip = deathAdvice(cause);
    assert.ok(tip.length > 10, `tip for ${cause} is too short`);
    assert.ok(!/coba lagi/i.test(tip) || tip.length > 20, 'tip must say more than retry');
  }
});
