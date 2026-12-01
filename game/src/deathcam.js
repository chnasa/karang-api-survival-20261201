// Karang Api — the death-cam: a ring buffer of the last 5 seconds of
// play, replayed on the death screen next to the cause and one concrete
// tip, so every death teaches something.
const CAPACITY = 300; // 5 seconds at 60 fps

export function deathAdvice(cause) {
  switch (cause) {
    case 'lapar':
      return 'Makan sebelum lapar habis — panggang beri di api unggun, jangan makan mentah terus.';
    case 'diserang':
      return 'Jangan lawan di luar radius api saat malam — bangun pagar dan obor sebelum senja.';
    case 'dingin':
      return 'Api padam karena kehabisan bahan bakar — simpan kayu cadangan dan isi api tiap senja.';
    case 'markas runtuh':
      return 'Bangunan retak dulu sebelum runtuh — perbaiki atau tambah fondasi saat retak muncul.';
    default:
      return 'Siapkan api, makanan, dan pagar SEBELUM senja, bukan saat malam sudah datang.';
  }
}

export class DeathCam {
  constructor() {
    this.frames = [];
  }
  record(frame) {
    this.frames.push({ ...frame });
    if (this.frames.length > CAPACITY) this.frames.shift();
  }
  replay() {
    return this.frames.slice();
  }
  get length() {
    return this.frames.length;
  }
}

// Downsample the replay to at most maxPoints dots for the death screen:
// evenly spaced, in time order, always ending on the death position.
export function replayTrail(frames, maxPoints = 24) {
  if (!frames || frames.length === 0) return [];
  const pts = frames.map((f) => ({ t: f.t, x: f.x, y: f.y }));
  if (pts.length <= maxPoints) return pts;
  const step = (pts.length - 1) / (maxPoints - 1);
  const out = [];
  for (let i = 0; i < maxPoints; i++) out.push(pts[Math.round(i * step)]);
  return out;
}
