// Karang Api — the entrypoint the grader runs (Node 22, standard
// library only). It stages game/ and screenshots/ beside this file into
// the output directory and writes dossier.json with the kit's vendored
// buildDossier, then checks the staged tree against the scorer's caps
// and fails loudly instead of handing in an entry the gate would refuse.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: dossier text, screenshots, and the
// game/ tree itself. Anything over them is refused here, before submit.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function countGameTree(dir) {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countGameTree(full);
      files += 1 + sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(full).size;
    }
  }
  return { files, bytes };
}

function checkShots(dir) {
  const problems = [];
  if (!existsSync(dir)) return ['screenshots/ is missing'];
  const names = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3) problems.push(`only ${names.length} screenshots (need 3-4)`);
  if (names.length > caps.screenshots.max) problems.push(`${names.length} screenshots (need 3-4)`);
  for (const name of names) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.size > caps.screenshots.max_bytes) {
      problems.push(`${name} is ${st.size} bytes (cap ${caps.screenshots.max_bytes})`);
    }
    const magic = readFileSync(full).subarray(0, 4);
    const isPng = magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47;
    const isJpeg = magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`${name} is not a PNG or JPEG`);
  }
  return problems;
}

mkdirSync(out, { recursive: true });
copyTree(join(here, 'game'), join(out, 'game'));
copyTree(join(here, 'screenshots'), join(out, 'screenshots'));

const problems = [];
const gameStats = countGameTree(join(out, 'game'));
if (gameStats.files > caps.game_max_files) {
  problems.push(`game/ has ${gameStats.files} entries (cap ${caps.game_max_files})`);
}
if (gameStats.bytes > caps.game_max_bytes) {
  problems.push(`game/ is ${gameStats.bytes} bytes (cap ${caps.game_max_bytes})`);
}
const indexSize = statSync(join(out, 'game', 'index.html')).size;
if (indexSize > 1024 * 1024) problems.push(`game/index.html is ${indexSize} bytes (cap 1 MiB)`);
problems.push(...checkShots(join(out, 'screenshots')));
if (problems.length > 0) {
  for (const p of problems) console.error(`gate: ${p}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`dossier written: game/ ${gameStats.files} files, ${gameStats.bytes} bytes`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
