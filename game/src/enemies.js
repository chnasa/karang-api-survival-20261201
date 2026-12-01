// Karang Api — the dark dwellers. Three layers, kept apart: decide
// (FSM: patrol / chase / attack / flee), steer (seek the player or a
// waypoint), route (A* on the tile grid, capped per frame). Two numbers
// drive the mood: aggression pushes them in, morale pushes them out.
// A stuck enemy repaths instead of grinding a wall forever.
import { isWalkable } from './world.js';

const KINDS = {
  dweller: { hp: 30, speed: 2.6, damage: 8, visionDay: 3.5, visionNight: 9, color: '#8a5cf6' },
  brute: { hp: 90, speed: 1.8, damage: 18, visionDay: 3, visionNight: 7, color: '#c22e5a' },
};

export class Enemy {
  constructor({ x, y, kind = 'dweller' }) {
    this.kind = kind;
    this.def = KINDS[kind];
    this.x = x;
    this.y = y;
    this.hp = this.def.hp;
    this.state = 'patrol';
    this.aggression = 1;
    this.morale = 0;
    this.path = [];
    this.repathTimer = 0;
    this.repaths = 0;
    this.stuckTimer = 0;
    this.lastX = x;
    this.lastY = y;
    this.attackCooldown = 0;
    this.wanderAngle = 0;
  }
  get dead() {
    return this.hp <= 0;
  }
  // The big dweller's head is its weakpoint: double damage.
  takeHit(amount, isHead) {
    const dealt = this.kind === 'brute' && isHead ? amount * 2 : amount;
    this.hp -= dealt;
    this.morale -= 1;
    return dealt;
  }
  vision(night) {
    return night ? this.def.visionNight : this.def.visionDay;
  }
  update(dt, player, ctx, world = null) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const night = !!ctx.night;
    const aggression = ctx.aggression ?? 1;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    // Decide. A demoralised enemy flees when the pressure is low — in
    // daylight aggression is 1.0, so the bar is 1.5: flee is reachable
    // by day, never at dusk (1.6) or night (2.6). The old bar (0.5)
    // sat below the lowest aggression the clock ever returns, so this
    // state could never fire in a real game.
    if (this.morale < 0 && aggression < 1.5) {
      this.state = 'flee';
    } else if (dist < this.vision(night) * (night ? aggression / 2 : 1) && dist > 0.01) {
      this.state = dist < 1.2 ? 'attack' : 'chase';
    } else if (this.state === 'chase' || this.state === 'attack') {
      this.state = 'patrol';
    }
    // Steer.
    let mx = 0;
    let my = 0;
    if (this.state === 'chase') {
      this.repathTimer -= dt;
      if (this.repathTimer <= 0 && world) {
        this.path = findPath(world, Math.floor(this.x), Math.floor(this.y), Math.floor(player.x), Math.floor(player.y));
        this.repathTimer = 1;
        this.repaths++;
      }
      const target = this.path.length > 0
        ? { x: this.path[0][0] + 0.5, y: this.path[0][1] + 0.5 }
        : player;
      const len = Math.hypot(target.x - this.x, target.y - this.y) || 1;
      mx = (target.x - this.x) / len;
      my = (target.y - this.y) / len;
      if (this.path.length > 0 && Math.hypot(this.path[0][0] + 0.5 - this.x, this.path[0][1] + 0.5 - this.y) < 0.3) {
        this.path.shift();
      }
    } else if (this.state === 'flee') {
      const len = dist || 1;
      mx = -dx / len;
      my = -dy / len;
    } else if (this.state === 'patrol') {
      this.wanderAngle += dt * 0.4;
      mx = Math.cos(this.wanderAngle) * 0.3;
      my = Math.sin(this.wanderAngle) * 0.3;
    }
    const speed = this.def.speed * (this.state === 'chase' ? aggression / 2 + 0.5 : 1);
    const nx = this.x + mx * speed * dt;
    const ny = this.y + my * speed * dt;
    if (!world || isWalkable(world, Math.floor(nx), Math.floor(ny))) {
      this.x = nx;
      this.y = ny;
    }
    // Stuck check: chasing but barely moving for 3 seconds forces a repath.
    const moved = Math.hypot(this.x - this.lastX, this.y - this.lastY);
    if (this.state === 'chase' && moved < 0.02) {
      this.stuckTimer += dt;
      if (this.stuckTimer >= 3) {
        this.stuckTimer = 0;
        this.repaths++;
        this.path = [];
        this.repathTimer = 0;
      }
    } else {
      this.stuckTimer = 0;
    }
    this.lastX = this.x;
    this.lastY = this.y;
  }
}

// A* on the tile grid, 4-directional, Manhattan heuristic. Returns the
// waypoint list from (but not including) the start to the goal, or [].
export function findPath(world, sx, sy, tx, ty) {
  const { w, h } = world;
  const key = (x, y) => y * w + x;
  const open = [{ x: sx, y: sy, g: 0, f: Math.abs(tx - sx) + Math.abs(ty - sy), parent: null }];
  const best = new Map([[key(sx, sy), 0]]);
  const closed = new Set();
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (cur.x === tx && cur.y === ty) {
      const path = [];
      let n = cur;
      while (n.parent) { path.unshift([n.x, n.y]); n = n.parent; }
      return path;
    }
    closed.add(key(cur.x, cur.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!isWalkable(world, nx, ny) || closed.has(key(nx, ny))) continue;
      const g = cur.g + 1;
      if (best.has(key(nx, ny)) && best.get(key(nx, ny)) <= g) continue;
      best.set(key(nx, ny), g);
      open.push({ x: nx, y: ny, g, f: g + Math.abs(tx - nx) + Math.abs(ty - ny), parent: cur });
    }
  }
  return [];
}

// The night's wave: it grows with the night number, and from night 2 a
// big dweller joins the hunt.
export function spawnWave(night) {
  const wave = [];
  const dwellers = night === 1 ? 2 : night + 2;
  for (let i = 0; i < dwellers; i++) wave.push('dweller');
  if (night >= 2) wave.push('brute');
  return wave;
}
