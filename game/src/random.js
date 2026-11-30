// Karang Api — the game's only source of randomness: mulberry32, seeded.
// Every generator, loot roll and enemy jitter takes an rng from here;
// Math.random is never called by game code, so a seed replays exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one entry in proportion to its weight: [[item, weight], ...].
// Rolls the rng once; a zero or negative total is a caller bug.
export function weightedPick(rng, table) {
  if (!table || table.length === 0) throw new Error('weightedPick: empty table');
  let total = 0;
  for (const [, w] of table) total += w;
  let roll = rng() * total;
  let upto = 0;
  for (const [item, w] of table) {
    upto += w;
    if (roll < upto) return item;
  }
  return table[table.length - 1][0];
}

// Shuffle a copy of an array with the seeded rng (Fisher-Yates).
export function seededShuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
