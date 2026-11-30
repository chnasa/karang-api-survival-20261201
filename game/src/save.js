// Karang Api — versioned saves, written atomically through two keys
// (save + save.bak) so a crash mid-write never leaves half a save.
// Data only, never live objects; a version chain migrates old saves up.
export const CURRENT_VERSION = 2;
const MAIN_KEY = 'karang-api-save';
const BACKUP_KEY = 'karang-api-save.bak';

export function migrateSave(old) {
  if (old.version === 1) {
    return { ...old, version: 2, contracts: old.contracts ?? [], crafted: old.crafted ?? {} };
  }
  return old;
}

export function serializeSave(store, state) {
  const payload = { ...state, version: CURRENT_VERSION };
  const text = JSON.stringify(payload);
  const previous = store.getItem(MAIN_KEY);
  store.setItem(BACKUP_KEY, previous ?? text); // first save: backup mirrors it
  store.setItem(MAIN_KEY, text);
  return text;
}

export function parseSave(store) {
  const read = (key) => {
    const raw = store.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };
  let data = read(MAIN_KEY);
  let fromBackup = false;
  if (!data) {
    data = read(BACKUP_KEY);
    fromBackup = true;
  }
  if (!data) return { ok: false, reason: 'tidak ada save' };
  if (typeof data.version !== 'number') return { ok: false, reason: 'save tanpa versi' };
  if (data.version > CURRENT_VERSION) {
    return { ok: false, reason: `save versi ${data.version} lebih baru dari game (v${CURRENT_VERSION})` };
  }
  if (data.version < CURRENT_VERSION) data = migrateSave(data);
  return { ok: true, state: data, fromBackup };
}
