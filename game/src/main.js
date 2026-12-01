// Karang Api — the game itself: one Game class wiring every system
// together on a fixed 1/60 timestep, plus the browser bootstrap. All
// logic lives in tile units (one tile = 16 px at render time); nothing
// here touches the DOM except the bootstrap at the bottom.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';
import { generateWorld, isWalkable } from './world.js';
import { DayClock, Campfire } from './daynight.js';
import { Vitals } from './survival.js';
import { Inventory, ITEMS } from './inventory.js';
import { Crafting, RECIPES } from './crafting.js';
import { hitNode, canPlace, STRUCTURES } from './gather.js';
import { Enemy, spawnWave, findPath } from './enemies.js';
import { JobBoard } from './jobs.js';
import { Trauma, HitStop, TweenManager, ParticlePool, Sfx } from './feel.js';
import { Camera } from './camera.js';
import { DeathCam, deathAdvice } from './deathcam.js';
import { AccessibilitySettings } from './hud.js';
import { serializeSave, parseSave } from './save.js';
import { UPGRADES, canUnlock, unlock } from './basecamp.js';
import { renderGame } from './render.js';
import { applyShot } from './shots.js';
import { Input } from './input.js';

const TILE_PX = CONFIG.world.tile;
const PLAYER_SPEED = CONFIG.player.speed / TILE_PX; // tiles per second

export class Game {
  constructor({ seed = 1 } = {}) {
    this.seed = seed;
    this.init();
  }
  init() {
    this.rng = mulberry32(this.seed);
    this.world = generateWorld(this.seed);
    this.clock = new DayClock();
    this.vitals = new Vitals();
    this.inv = new Inventory();
    this.crafting = new Crafting();
    this.upgrades = new Set(['foundation']); // basecamp graph: the camp starts founded
    this.hasSave = false; // set by the browser bootstrap when a save exists
    this.jobs = new JobBoard();
    this.fire = new Campfire();
    this.fireTile = null;
    this.player = {
      x: this.world.spawn.x + 0.5,
      y: this.world.spawn.y + 0.5,
      vx: 0, vy: 0, facing: 1, moving: false,
    };
    this.enemies = [];
    this.structures = [];
    this.particles = new ParticlePool(120);
    this.trauma = new Trauma();
    this.hitstop = new HitStop();
    this.tweens = new TweenManager();
    this.camera = new Camera(1280, 720);
    this.camera.setBounds(this.world.w * TILE_PX, this.world.h * TILE_PX);
    this.camera.baseZoom = 2; // close enough that the player, the camp and the threat read clearly
    this.camera.zoom = 2;
    this.camera.snap(this.player.x * TILE_PX, this.player.y * TILE_PX);
    this.deathcam = new DeathCam();
    this.settings = new AccessibilitySettings();
    this.settings.applyTo(this.trauma, this.camera);
    this.sfx = new Sfx(this.rng);
    this.screen = 'title';
    this.nightsSurvived = 0;
    this.score = 0;
    this.time = 0;
    this.frames = 0;
    this.distanceTravelled = 0;
    this.gathered = {};
    this.craftedCount = {};
    this.nightSpawned = false;
    this.buildMode = false;
    this.craftMode = false;
    this.buildSelected = 'wall-wood';
    this.craftActivity = null;
    this.death = null;
    this.firstScoreAt = null;
    this.moveTarget = null;
    this.lastSavedDay = 1;
    this.frozen = false;
    this.toasts = [];
  }
  start() {
    this.screen = 'playing';
  }
  retry() {
    const seed = this.seed;
    this.init();
    this.seed = seed;
    this.screen = 'playing';
  }
  toast(text) {
    this.toasts.push(text);
    if (this.toasts.length > 3) this.toasts.shift();
  }
  snapshot() {
    return {
      gathered: this.gathered,
      built: this.structures.map((s) => s.kind),
      cooked: this.craftedCount.cooked ?? 0,
      crafted: this.craftedCount,
      nights: this.nightsSurvived,
    };
  }
  // ---- save / load ---------------------------------------------------
  // The save carries the whole run (not just day/hp/seed), so loading
  // it really restores the run: meters, score, position, inventory,
  // jobs, structures, fire and upgrades.
  saveState() {
    return {
      day: this.clock.day,
      time: this.clock.time,
      hp: this.vitals.hp,
      hunger: this.vitals.hunger,
      energy: this.vitals.energy,
      vitamin: this.vitals.vitamin,
      seed: this.seed,
      score: this.score,
      nights: this.nightsSurvived,
      player: { x: this.player.x, y: this.player.y },
      inventory: {
        slots: this.inv.slots.map((s) => (s ? { id: s.id, count: s.count } : null)),
        hotbar: [...this.inv.hotbar],
        selected: this.inv.selected,
      },
      jobs: [...this.jobs.done.entries()],
      structures: this.structures.map((s) => ({ ...s })),
      fireTile: this.fireTile ? { ...this.fireTile } : null,
      fire: { lit: this.fire.lit, fuel: this.fire.fuel },
      upgrades: [...this.upgrades],
      skills: { ...this.crafting.skills },
      craftedCount: { ...this.craftedCount },
      gathered: { ...this.gathered },
    };
  }
  saveNow(store) {
    const target = store ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!target) return false;
    try {
      serializeSave(target, this.saveState());
      return true;
    } catch {
      return false; // save is best-effort; the game stays playable
    }
  }
  loadSave(store) {
    const target = store ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!target) return { ok: false, reason: 'tidak ada penyimpanan' };
    const res = parseSave(target);
    if (!res.ok) return res;
    this.restore(res.state);
    return { ok: true };
  }
  restore(state) {
    if (!state || typeof state !== 'object') return;
    // A save from another seed rebuilds that world first.
    if (state.seed !== undefined && state.seed !== this.seed) {
      this.seed = state.seed;
      this.init();
    }
    this.clock.day = state.day ?? 1;
    this.clock.time = state.time ?? 0;
    this.vitals.hp = state.hp ?? 100;
    this.vitals.hunger = state.hunger ?? 100;
    this.vitals.energy = state.energy ?? 100;
    this.vitals.vitamin = state.vitamin ?? 80;
    this.score = state.score ?? 0;
    this.nightsSurvived = state.nights ?? 0;
    if (state.player) {
      this.player.x = state.player.x ?? this.player.x;
      this.player.y = state.player.y ?? this.player.y;
    }
    if (state.inventory) {
      const slots = state.inventory.slots ?? [];
      this.inv.slots = Array.from({ length: 12 }, (_, i) => {
        const s = slots[i];
        return s ? { id: s.id, count: s.count } : null;
      });
      this.inv.hotbar = Array.from({ length: 4 }, (_, i) => state.inventory.hotbar?.[i] ?? null);
      this.inv.selected = state.inventory.selected ?? 0;
    }
    this.jobs.done = new Map(state.jobs ?? []);
    this.structures = (state.structures ?? []).map((s) => ({ ...s }));
    this.fireTile = state.fireTile ? { ...state.fireTile } : null;
    if (state.fire) {
      this.fire.lit = !!state.fire.lit;
      this.fire.fuel = state.fire.fuel ?? 0;
    }
    this.upgrades = new Set(state.upgrades ?? ['foundation']);
    if (state.skills) this.crafting.skills = { ...state.skills };
    this.craftedCount = { ...(state.craftedCount ?? {}) };
    this.gathered = { ...(state.gathered ?? {}) };
    this.lastSavedDay = this.clock.day;
    this.camera.snap(this.player.x * TILE_PX, this.player.y * TILE_PX);
  }
  nearFire() {
    if (!this.fireTile) return false;
    return Math.hypot(this.player.x - (this.fireTile.x + 0.5), this.player.y - (this.fireTile.y + 0.5)) < 5;
  }
  // ---- actions -------------------------------------------------------
  gather() {
    let best = null;
    let bestDist = 1.7;
    for (const node of this.world.nodes) {
      const d = Math.hypot(node.x + 0.5 - this.player.x, node.y + 0.5 - this.player.y);
      if (d < bestDist) { best = node; bestDist = d; }
    }
    if (!best) return false;
    const selected = this.inv.selectedItem();
    const tool = selected === 'axe' || selected === 'pickaxe' ? selected : 'hand';
    const res = hitNode(best, tool);
    if (res.got <= 0) {
      this.toast(`Butuh ${best.tool === 'axe' ? 'kapak' : best.tool === 'pickaxe' ? 'beliung' : 'tangan'} untuk ini`);
      return false;
    }
    const leftover = this.inv.add(best.yield, res.got);
    const added = res.got - leftover;
    this.gathered[best.yield] = (this.gathered[best.yield] ?? 0) + added;
    // Byproduct: stripping a tree also yields a strand of fiber, so
    // fiber (for torches, bandages, rope) always has a source.
    if (best.kind === 'tree' && added > 0) {
      const fiberLeft = this.inv.add('fiber', 1);
      this.gathered.fiber = (this.gathered.fiber ?? 0) + (1 - fiberLeft);
    }
    this.score += 5 * added;
    this.vitals.spendEnergy(CONFIG.meters.energyPerGather);
    this.burst(best.x + 0.5, best.y + 0.5, '#ffd27d', 6);
    this.sfx.pickup();
    if (res.broken) {
      this.world.nodes = this.world.nodes.filter((n) => n !== best);
      this.score += 10;
      this.toast(`${best.kind} habis — +${added} ${best.yield}`);
    }
    return true;
  }
  attack() {
    let best = null;
    let bestDist = CONFIG.player.attackRange / TILE_PX;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < bestDist) { best = e; bestDist = d; }
    }
    if (!best) return false;
    const isHead = best.kind === 'brute' && this.rng() < 0.25;
    const dealt = best.takeHit(CONFIG.player.attackDamage, isHead);
    const dx = best.x - this.player.x;
    const dy = best.y - this.player.y;
    const len = Math.hypot(dx, dy) || 1;
    best.x += (dx / len) * 0.6;
    best.y += (dy / len) * 0.6;
    this.trauma.add(0.35);
    const id = this.hitstop.freeze();
    const timer = setTimeout(() => this.hitstop.finish(id), 60);
    if (timer && typeof timer.unref === 'function') timer.unref();
    this.vitals.spendEnergy(CONFIG.meters.energyPerAttack);
    this.burst(best.x, best.y, '#ff6b6b', 10);
    this.sfx.hit();
    if (best.dead) {
      this.enemies = this.enemies.filter((e) => e !== best);
      this.score += 50;
      this.toast(isHead ? 'Kena kepala! Penghuni besar tumbang +50' : 'Penghuni gelap tumbang +50');
      for (const e of this.enemies) e.morale -= 1;
    }
    return true;
  }
  buildAt(kind, tx, ty) {
    // The basecamp upgrade graph gates construction: a structure whose
    // upgrade requirement is not built yet is refused with a readable
    // reason. Already-owned upgrades never block a second copy.
    if (UPGRADES[kind] && !this.upgrades.has(kind)) {
      const gate = canUnlock(kind, this.upgrades);
      if (!gate.ok) return { ok: false, reason: gate.reason };
    }
    const place = canPlace(kind, tx, ty, this.world, this.structures);
    if (!place.ok) return place;
    const def = STRUCTURES[kind];
    for (const [item, n] of Object.entries(def.cost)) {
      if (!this.inv.has(item, n)) return { ok: false, reason: `kurang ${item} (butuh ${n})` };
    }
    for (const [item, n] of Object.entries(def.cost)) this.inv.remove(item, n);
    this.structures.push({ kind, x: tx, y: ty, load: 0, capacity: def.capacity, cracked: false, broken: false });
    if (kind === 'campfire') this.fireTile = { x: tx, y: ty };
    if (UPGRADES[kind] && !this.upgrades.has(kind)) {
      const res = unlock(kind, this.upgrades);
      if (res.ok && res.provides.length) {
        this.toast(`${UPGRADES[kind].name} terbuka: ${res.provides.map((p) => UPGRADES[p]?.name ?? p).join(', ')}`);
      }
    }
    this.score += 20;
    this.toast(`${def.name} dibangun +20`);
    this.sfx.craft();
    return { ok: true };
  }
  // Place at the tile in front of the player, spiralling out to nearby
  // tiles when the first one is invalid (water, occupied) — the player
  // should not have to hunt for one exact valid tile.
  buildInFront(kind) {
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y);
    const f = this.player.facing;
    const offsets = [[f, 0], [0, 1], [0, -1], [-f, 0], [f, 1], [f, -1], [0, 0]];
    let last = { ok: false, reason: 'tidak ada tempat' };
    for (const [dx, dy] of offsets) {
      const res = this.buildAt(kind, px + dx, py + dy);
      if (res.ok) return res;
      last = res;
    }
    this.toast(last.reason);
    return last;
  }
  craft(id) {
    if (this.craftActivity && !this.craftActivity.done) return { ok: false, reason: 'sedang crafting' };
    const act = this.crafting.start(id, this.inv, { hasCampfire: this.fire.lit });
    if (!act.ok) return act;
    // Crafting costs real energy from Vitals (energyPerCraft). The
    // Crafting.staminaSpent counter is only a record; without this line
    // the meter never moved.
    this.vitals.spendEnergy(CONFIG.meters.energyPerCraft);
    this.craftActivity = act;
    return { ok: true };
  }
  eat(id) {
    if (id !== 'berry' && id !== 'cooked') return false;
    if (!this.inv.remove(id, 1)) return false;
    this.vitals.eat(id, { raw: id === 'berry' });
    this.toast(id === 'berry' ? 'Makan beri mentah (+lapar, +racun)' : 'Makan beri panggang (+lapar, +vitamin)');
    return true;
  }
  sleep() {
    const phase = this.clock.phase();
    if (phase !== 'night' && phase !== 'dusk') return false;
    // Sleeping must not count a night while a dweller is close enough
    // to see the camp (night vision is 9 tiles): the threat has to be
    // dealt with first, not slept through.
    const threat = this.enemies.find((e) => Math.hypot(e.x - this.player.x, e.y - this.player.y) < 9);
    if (threat) {
      this.toast('Terlalu berbahaya untuk tidur — penghuni gelap mendekat');
      return false;
    }
    const nearBed = this.structures.some((s) => s.kind === 'bed'
      && Math.hypot(s.x - this.player.x, s.y - this.player.y) < 4);
    if (!this.nearFire() && !nearBed) {
      this.toast('Tidur hanya aman dekat api unggun atau tempat tidur');
      return false;
    }
    this.clock.day += 1;
    this.clock.time = 0;
    this.nightsSurvived += 1;
    this.vitals.tick(10, { active: false, resting: true });
    this.toast(`Fajar hari ${this.clock.day} — malam ke-${this.nightsSurvived} terlewati`);
    return true;
  }
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 1 + this.rng() * 3;
      this.particles.spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 1, 0.4 + this.rng() * 0.3, color, 2 + this.rng() * 2);
    }
  }
  spawnNightWave() {
    const kinds = spawnWave(this.clock.day);
    for (const kind of kinds) {
      for (let tries = 0; tries < 20; tries++) {
        const angle = this.rng() * Math.PI * 2;
        const dist = 8 + this.rng() * 5;
        const x = Math.floor(this.player.x + Math.cos(angle) * dist);
        const y = Math.floor(this.player.y + Math.sin(angle) * dist);
        if (isWalkable(this.world, x, y)) {
          this.enemies.push(new Enemy({ x: x + 0.5, y: y + 0.5, kind }));
          break;
        }
      }
    }
    this.toast(`Malam ${this.clock.day}: ${kinds.length} penghuni gelap mendekat!`);
  }
  die() {
    const cause = this.vitals.lastCause || 'diserang';
    this.screen = 'dead';
    this.death = { cause, advice: deathAdvice(cause) };
    this.trauma.add(1);
    this.sfx.death();
  }
  // ---- the loop ------------------------------------------------------
  update(dt, input) {
    if (this.screen === 'dead' || this.screen === 'win') {
      if (input.pressed('KeyR')) this.retry();
      return;
    }
    if (this.screen !== 'playing' || this.frozen) return;
    const gdt = dt * this.hitstop.scale;
    // Menu keys.
    if (input.pressed('KeyB')) { this.buildMode = !this.buildMode; this.craftMode = false; }
    if (input.pressed('KeyC')) { this.craftMode = !this.craftMode; this.buildMode = false; }
    if (input.pressed('Escape')) { this.buildMode = false; this.craftMode = false; }
    if (input.pressed('KeyQ')) this.inv.cycleHotbar(1);
    if (input.pressed('KeyE')) this.gather();
    if (input.pressed('Space')) this.attack();
    if (input.pressed('KeyT')) this.sleep();
    if (input.pressed('KeyM')) this.sfx.muted = !this.sfx.muted;
    // In the craft menu, digits 1-8 start a recipe instead of the hotbar.
    if (this.craftMode) {
      const ids = Object.keys(RECIPES);
      for (let i = 0; i < ids.length; i++) {
        if (input.pressed(`Digit${i + 1}`)) {
          const res = this.craft(ids[i]);
          if (!res.ok) this.toast(res.reason);
        }
      }
    } else {
      if (input.pressed('Digit1')) this.inv.selected = 0;
      if (input.pressed('Digit2')) this.inv.selected = 1;
      if (input.pressed('Digit3')) this.inv.selected = 2;
      if (input.pressed('Digit4')) this.inv.selected = 3;
    }
    if (input.pressed('KeyF')) this.eat(this.inv.selectedItem() ?? '');
    // Build-mode placement: place at the tile in front of the player.
    if (this.buildMode && input.pressed('Enter')) {
      this.buildInFront(this.buildSelected);
    }
    // Movement.
    const axis = input.axis();
    let tx = this.player.x;
    let ty = this.player.y;
    if (axis.x !== 0 || axis.y !== 0) {
      this.moveTarget = null;
      this.player.facing = axis.x !== 0 ? Math.sign(axis.x) : this.player.facing;
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.player.x;
      const dy = this.moveTarget.y - this.player.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.2) {
        this.moveTarget = null;
        this.gather();
      } else {
        axis.x = dx / d;
        axis.y = dy / d;
      }
    }
    const speed = PLAYER_SPEED * (1 + this.vitals.modifier('speed'));
    const nx = this.player.x + axis.x * speed * gdt;
    const ny = this.player.y + axis.y * speed * gdt;
    let moved = 0;
    if (isWalkable(this.world, Math.floor(nx), Math.floor(this.player.y))) {
      moved += Math.abs(nx - this.player.x);
      this.player.x = nx;
    }
    if (isWalkable(this.world, Math.floor(this.player.x), Math.floor(ny))) {
      moved += Math.abs(ny - this.player.y);
      this.player.y = ny;
    }
    this.player.vx = axis.x * speed;
    this.player.vy = axis.y * speed;
    this.player.moving = moved > 0;
    this.distanceTravelled += moved;
    // The clock and the night.
    const prevPhase = this.clock.phase();
    this.clock.update(gdt);
    const phase = this.clock.phase();
    if (phase === 'night' && prevPhase !== 'night' && !this.nightSpawned) {
      this.nightSpawned = true;
      this.spawnNightWave();
      this.sfx.night();
    }
    if (phase === 'dawn' && prevPhase === 'night') {
      this.nightsSurvived += 1;
      this.nightSpawned = false;
      this.toast(`Fajar hari ${this.clock.day} — kamu bertahan!`);
    }
    if (phase === 'day') this.nightSpawned = false;
    // Fire, crafting, meters.
    this.fire.update(gdt, { raining: this.clock.raining });
    if (this.craftActivity && !this.craftActivity.done) {
      this.crafting.update(this.craftActivity, gdt, this.inv);
      if (this.craftActivity.done) {
        this.craftedCount[this.craftActivity.id] = (this.craftedCount[this.craftActivity.id] ?? 0) + 1;
        this.score += 15;
        this.sfx.craft();
        // A crafted tool goes straight to the first free hotbar slot,
        // so it is usable the moment it exists.
        const made = Object.keys(this.craftActivity.output)[0];
        if (ITEMS[made]?.tool) {
          const empty = this.inv.hotbar.findIndex((h) => h === null);
          if (empty >= 0) this.inv.setHotbar(empty, made);
        }
        this.toast(`${this.craftActivity.id} selesai +15`);
      }
    }
    const resting = this.fire.lit && this.nearFire();
    this.vitals.tick(gdt, { active: moved > 0.001 || !!this.craftActivity, resting });
    // Enemies.
    const night = phase === 'night';
    for (const e of this.enemies) {
      e.update(gdt, this.player, { night, aggression: this.clock.aggression() }, this.world);
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (e.state === 'attack' && d < 1.4 && e.attackCooldown <= 0) {
        e.attackCooldown = 1.2;
        this.vitals.damage(e.def.damage, 'diserang');
        this.trauma.add(0.4);
        this.sfx.hit();
        this.burst(this.player.x, this.player.y, '#ff6b6b', 8);
      }
    }
    // Jobs, death-cam, camera, juice.
    this.jobs.tick(gdt);
    this.jobs.check(this.snapshot());
    this.deathcam.record({ t: this.time, x: this.player.x, y: this.player.y, hp: Math.round(this.vitals.hp), phase });
    this.camera.update(gdt, { x: this.player.x * TILE_PX, y: this.player.y * TILE_PX, vx: this.player.vx * TILE_PX, vy: this.player.vy * TILE_PX });
    this.particles.update(gdt);
    this.tweens.update(dt);
    this.trauma.offset(gdt);
    this.time += gdt;
    this.frames += 1;
    if (this.score > 0 && this.firstScoreAt === null) this.firstScoreAt = this.time;
    // Autosave at each new day — the full run state, not just day/hp/seed.
    if (this.clock.day !== this.lastSavedDay) {
      this.lastSavedDay = this.clock.day;
      this.saveNow();
    }
    // Win and death.
    // Win needs BOTH halves of CONFIG.win: the nights survived and
    // the contracts done (jobs.count() is the same count the win
    // screen shows as X/12). Nights alone must not win.
    if (this.nightsSurvived >= CONFIG.win.nightsToSurvive
      && this.jobs.count() >= CONFIG.win.contractsToWin) {
      this.screen = 'win';
      return;
    }
    if (this.vitals.dead) this.die();
  }
}

// ---- browser bootstrap (never runs under node --test) -----------------
export function startBrowserGame(canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') ?? 1) || 1;
  const game = new Game({ seed });
  const input = new Input();
  input.attach(window);
  const ctx = canvas.getContext('2d');
  const shot = params.get('shot');
  if (shot) {
    applyShot(game, shot);
    // The `end` shot sets screen 'win' itself; keep it, don't force 'playing'.
    if (game.screen !== 'win') game.screen = 'playing';
    game.frozen = true;
  }
  // A previous run can be continued from the title screen (L).
  try {
    if (typeof localStorage !== 'undefined') game.hasSave = parseSave(localStorage).ok;
  } catch { /* no save available; the game stays playable */ }
  // Click: UI buttons first, otherwise walk-and-gather.
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (ev.clientY - rect.top) * (canvas.height / rect.height);
    if (game.buildMode) {
      // Build menu rows are 18 px tall starting at y=146 (see render.js).
      const idx = Math.floor((sy - 146) / 18);
      const items = Object.keys(STRUCTURES);
      if (sx < 260 && sy > 130 && idx >= 0 && idx < items.length) {
        game.buildSelected = items[idx];
        return;
      }
    }
    const cam = game.camera;
    const wx = (sx - canvas.width / 2) / cam.zoom + cam.x;
    const wy = (sy - canvas.height / 2) / cam.zoom + cam.y;
    game.moveTarget = { x: wx / TILE_PX, y: wy / TILE_PX };
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'Enter' && game.screen === 'title') { input.clearEdges(); game.start(); }
    if (ev.code === 'KeyL' && game.screen === 'title') {
      const res = game.loadSave();
      if (res.ok) { input.clearEdges(); game.screen = 'playing'; }
      else game.toast('Tidak ada save untuk dilanjutkan');
    }
    if (ev.code === 'KeyR' && (game.screen === 'dead' || game.screen === 'win')) { input.clearEdges(); game.retry(); }
    if (ev.code === 'KeyP' && game.screen === 'playing') game.screen = 'paused';
    else if (ev.code === 'KeyP' && game.screen === 'paused') game.screen = 'playing';
  });
  window.__GAME_DIAGNOSTICS__ = {};
  window.__GAME_TEST_HOOKS__ = {
    seed: (s) => { game.seed = s; game.retry(); },
    setState: (name) => { applyShot(game, name); if (game.screen !== 'win') game.screen = 'playing'; game.frozen = true; },
    game: () => game,
    setAccessibility: (patch) => {
      if (patch.shakeScale !== undefined) game.settings.setShake(patch.shakeScale);
      if (patch.reduceCameraMotion !== undefined) game.settings.reduceCameraMotion = !!patch.reduceCameraMotion;
      if (patch.reduceFlash !== undefined) game.settings.reduceFlash = !!patch.reduceFlash;
      game.settings.applyTo(game.trauma, game.camera);
    },
    findPath: (sx, sy, tx, ty) => findPath(game.world, sx, sy, tx, ty),
  };
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= 1 / 60) {
      game.update(1 / 60, input);
      acc -= 1 / 60;
    }
    renderGame(ctx, game);
    const d = window.__GAME_DIAGNOSTICS__;
    d.frames = game.frames;
    d.time = game.time;
    d.score = game.score;
    d.screen = game.screen;
    d.player = { x: game.player.x, y: game.player.y };
    d.distanceTravelled = game.distanceTravelled;
    d.firstScoreAt = game.firstScoreAt;
    d.enemies = game.enemies.length;
    d.jobsDone = game.jobs.count();
    d.nightsSurvived = game.nightsSurvived;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}
