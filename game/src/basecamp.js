// Karang Api — the basecamp upgrade graph. Each upgrade names what it
// requires, what it provides (which opens new missions), and what it
// excludes, so the camp grows along branches the player chose.
export const UPGRADES = {
  foundation: { name: 'Fondasi Markas', requires: [], provides: ['campfire', 'wall-wood', 'hut', 'tent'], excludes: [] },
  campfire: { name: 'Api Unggun', requires: ['foundation'], provides: ['kitchen', 'bed', 'workshop'], excludes: [] },
  hut: { name: 'Gubuk', requires: ['foundation'], provides: ['storehouse'], excludes: ['tent'] },
  tent: { name: 'Tenda', requires: ['foundation'], provides: [], excludes: ['hut'] },
  kitchen: { name: 'Dapur', requires: ['campfire'], provides: ['garden'], excludes: [] },
  bed: { name: 'Tempat Tidur', requires: ['campfire'], provides: [], excludes: [] },
  workshop: { name: 'Bengkel', requires: ['campfire'], provides: ['watchtower'], excludes: [] },
  storehouse: { name: 'Gudang', requires: ['hut'], provides: [], excludes: [] },
  garden: { name: 'Kebun', requires: ['kitchen'], provides: [], excludes: [] },
  watchtower: { name: 'Menara Api', requires: ['workshop'], provides: [], excludes: [] },
};

export function canUnlock(id, owned) {
  const up = UPGRADES[id];
  if (!up) return { ok: false, reason: `upgrade tidak dikenal: ${id}` };
  for (const req of up.requires) {
    if (!owned.has(req)) return { ok: false, reason: `butuh ${UPGRADES[req]?.name ?? req} dulu` };
  }
  for (const ex of up.excludes) {
    if (owned.has(ex)) return { ok: false, reason: `tidak bisa bersama ${UPGRADES[ex]?.name ?? ex}` };
  }
  if (owned.has(id)) return { ok: false, reason: 'sudah dimiliki' };
  return { ok: true };
}

export function unlock(id, owned) {
  const check = canUnlock(id, owned);
  if (!check.ok) return check;
  owned.add(id);
  return { ok: true, provides: UPGRADES[id].provides };
}
