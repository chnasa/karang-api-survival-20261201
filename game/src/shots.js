// Karang Api — scripted, deterministic states for the four screenshots.
// Each shot sets the whole visible state by hand (no rng, no play), so
// the same URL always renders the same frame. Called from ?shot=<name>.
import { STRUCTURES } from './gather.js';
import { Enemy } from './enemies.js';

function place(game, kind, dx, dy) {
  const x = Math.floor(game.player.x) + dx;
  const y = Math.floor(game.player.y) + dy;
  game.structures.push({ kind, x, y, load: 0, capacity: STRUCTURES[kind].capacity, cracked: false, broken: false });
  if (kind === 'campfire') game.fireTile = { x, y };
  return { x, y };
}

function stock(game, items) {
  for (const [id, n] of Object.entries(items)) game.inv.add(id, n);
}

function finishJobs(game, ids, medal = 'gold') {
  for (const id of ids) game.jobs.done.set(id, medal);
}

export function applyShot(game, name) {
  const p = game.player;
  game.screen = 'playing';
  game.camera.snap(p.x * 16, p.y * 16);
  if (name === 'start') {
    // Day 1, noon on the beach: full meters, small inventory, nodes near.
    game.clock.time = 60;
    stock(game, { wood: 5, stone: 3, berry: 4 });
    game.inv.setHotbar(0, 'axe');
    game.score = 0;
  } else if (name === 'play') {
    // Dusk of day 1: chopping a tree, campfire built, fence half done,
    // one dweller closing in at the edge of vision.
    game.clock.time = 125;
    game.vitals.hp = 85;
    game.vitals.hunger = 60;
    game.vitals.energy = 70;
    stock(game, { wood: 12, stone: 8, berry: 6, fiber: 4, torch: 1 });
    game.inv.setHotbar(0, 'axe');
    game.inv.setHotbar(1, 'torch');
    place(game, 'campfire', 3, 0);
    place(game, 'fence', 2, -1);
    place(game, 'fence', 2, 1);
    place(game, 'wall-wood', 4, 0);
    game.fire.addWood(60);
    game.fire.light();
    game.score = 120;
    finishJobs(game, ['first-fire']);
    game.enemies.push(makeDweller(game, 7, -2));
    // A brute beside the dweller: the two kinds read side by side —
    // small spiked purple blob vs big horned crimson shard + gold star.
    game.enemies.push(makeBrute(game, 9, 2));
  } else if (name === 'night') {
    // Night of day 2, the cover: the camp under attack by 3 dwellers,
    // campfire + torches burning, HP down, hunger low, a full pack.
    // A closer camera (zoom 2.6) keeps the player readable against the
    // fire glow instead of drowning them in darkness.
    game.camera.zoom = 2.6;
    game.camera.baseZoom = 2.6;
    game.clock.time = 150;
    game.clock.day = 2;
    game.nightsSurvived = 1;
    game.vitals.hp = 55;
    game.vitals.hunger = 30;
    game.vitals.energy = 45;
    stock(game, { wood: 20, stone: 12, berry: 8, cooked: 3, fiber: 6, torch: 2, axe: 1, pickaxe: 1 });
    game.inv.setHotbar(0, 'axe');
    game.inv.setHotbar(1, 'torch');
    game.inv.setHotbar(2, 'berry');
    game.inv.setHotbar(3, 'cooked');
    place(game, 'campfire', 3, 0);
    place(game, 'torch', 2, -2);
    place(game, 'torch', 2, 2);
    place(game, 'torch', 5, 0);
    place(game, 'wall-wood', 2, -3);
    place(game, 'wall-wood', 2, 3);
    place(game, 'fence', 4, -2);
    place(game, 'fence', 4, 2);
    place(game, 'bed', 5, 1);
    game.fire.addWood(120);
    game.fire.light();
    game.score = 480;
    finishJobs(game, ['first-fire', 'first-meal', 'first-roof', 'first-torch', 'well']);
    game.enemies.push(makeDweller(game, -4, -3));
    game.enemies.push(makeDweller(game, -5, 2));
    // Night 2's wave brings a brute (spawnWave: night >= 2) — the big
    // horned shard + gold star anchors the cover's threat.
    game.enemies.push(makeBrute(game, 6, 4));
    for (const e of game.enemies) e.state = 'chase';
  } else if (name === 'end') {
    // Dawn of day 3: the full camp — watchtower, garden, storehouse —
    // all 12 contracts done, medals gold, "Bertahan 3 Malam" in reach.
    game.clock.time = 5;
    game.clock.day = 3;
    game.nightsSurvived = 3;
    game.vitals.hp = 90;
    game.vitals.hunger = 70;
    game.vitals.energy = 80;
    stock(game, { wood: 30, stone: 20, berry: 10, cooked: 5, fiber: 10, iron: 4, torch: 3, axe: 1, pickaxe: 1, spear: 1, bandage: 2 });
    game.inv.setHotbar(0, 'axe');
    game.inv.setHotbar(1, 'torch');
    game.inv.setHotbar(2, 'spear');
    game.inv.setHotbar(3, 'cooked');
    place(game, 'campfire', 3, 0);
    place(game, 'watchtower', 5, -2);
    place(game, 'garden', 4, 2);
    place(game, 'storehouse', 6, 0);
    place(game, 'kitchen', 4, -1);
    place(game, 'well', 2, 2);
    place(game, 'workshop', 6, -1);
    place(game, 'bed', 5, 1);
    place(game, 'roof', 3, 1);
    place(game, 'wall-wood', 2, -3);
    place(game, 'wall-wood', 2, 3);
    place(game, 'fence', 4, -3);
    place(game, 'fence', 4, 3);
    place(game, 'torch', 2, -2);
    place(game, 'torch', 7, 1);
    game.fire.addWood(150);
    game.fire.light();
    game.score = 1250;
    finishJobs(game, ['first-fire', 'first-meal', 'first-roof', 'first-torch', 'well', 'kitchen', 'fence', 'workshop', 'watchtower', 'garden', 'storehouse', 'survive-3-nights']);
    // The win screen already exists (render.js) — show it explicitly.
    game.screen = 'win';
  }
  game.camera.snap(p.x * 16, p.y * 16);
}

// A dweller standing at a tile offset from the player.
function makeDweller(game, dx, dy) {
  return new Enemy({ x: game.player.x + dx, y: game.player.y + dy, kind: 'dweller' });
}

// A brute standing at a tile offset from the player.
function makeBrute(game, dx, dy) {
  return new Enemy({ x: game.player.x + dx, y: game.player.y + dy, kind: 'brute' });
}
