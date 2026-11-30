// Karang Api — the 12 contracts of the Task Board: 4 early, 4 mid,
// 4 late. Each is data with a check over the game state, a medal graded
// by how fast it was done, and an unlock it opens.
export const JOBS = [
  { id: 'first-fire', name: 'Api Pertama', tier: 'early', gold: 120, silver: 240, check: (s) => s.built.includes('campfire') },
  { id: 'first-meal', name: 'Makan Pertama', tier: 'early', gold: 150, silver: 300, check: (s) => s.cooked >= 1 },
  { id: 'first-roof', name: 'Atap Pertama', tier: 'early', gold: 240, silver: 420, check: (s) => s.built.includes('roof') },
  { id: 'first-torch', name: 'Obor Pertama', tier: 'early', gold: 180, silver: 360, check: (s) => (s.crafted?.torch ?? 0) >= 1 },
  { id: 'well', name: 'Sumur Air', tier: 'mid', gold: 360, silver: 600, check: (s) => s.built.includes('well') },
  { id: 'kitchen', name: 'Dapur Berasap', tier: 'mid', gold: 420, silver: 660, check: (s) => s.built.includes('kitchen') },
  { id: 'fence', name: 'Pagar Keliling', tier: 'mid', gold: 480, silver: 720, check: (s) => s.built.includes('fence') },
  { id: 'workshop', name: 'Bengkel Batu', tier: 'mid', gold: 540, silver: 780, check: (s) => s.built.includes('workshop') },
  { id: 'watchtower', name: 'Menara Api', tier: 'late', gold: 660, silver: 900, check: (s) => s.built.includes('watchtower') },
  { id: 'garden', name: 'Kebun Beri', tier: 'late', gold: 720, silver: 960, check: (s) => s.built.includes('garden') },
  { id: 'storehouse', name: 'Gudang Penuh', tier: 'late', gold: 780, silver: 1020, check: (s) => s.built.includes('storehouse') },
  { id: 'survive-3-nights', name: 'Bertahan 3 Malam', tier: 'late', gold: 540, silver: 540, check: (s) => s.nights >= 3 },
];

export class JobBoard {
  constructor() {
    this.done = new Map(); // id -> medal
    this.elapsed = 0; // seconds of play since the run started
  }
  tick(dt) {
    this.elapsed += dt;
  }
  medalFor(time, gold, silver) {
    if (time <= gold) return 'gold';
    if (time <= silver) return 'silver';
    return 'bronze';
  }
  locked(id, ctx) {
    if (id === 'survive-3-nights') return (ctx.nights ?? 0) < 3;
    return false;
  }
  check(state) {
    for (const job of JOBS) {
      if (this.done.has(job.id)) continue;
      if (this.locked(job.id, state)) continue;
      if (job.check(state)) {
        this.done.set(job.id, this.medalFor(this.elapsed, job.gold, job.silver));
      }
    }
  }
  completed(id) {
    return this.done.has(id);
  }
  medal(id) {
    return this.done.get(id) ?? null;
  }
  count() {
    return this.done.size;
  }
}
