// Karang Api — main.ts gate tests (RED first, then GREEN).
// checkShots() must reject MORE than 4 screenshots, not just fewer than 3.
// Round-2 code judge found the gap: main.ts only checked names.length < 3,
// so a 5-screenshot folder would slip through the gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
// Minimal valid 1x1 PNG so the magic-byte check passes and only the count gate can fire.
const ONE_PX_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

function stageRepo(extraShots = 0) {
  const dir = mkdtempSync(join(tmpdir(), 'karang-api-main-'));
  cpSync(join(repo, 'main.ts'), join(dir, 'main.ts'));
  cpSync(join(repo, 'game'), join(dir, 'game'), { recursive: true });
  cpSync(join(repo, 'screenshots'), join(dir, 'screenshots'), { recursive: true });
  cpSync(join(repo, 'vendor'), join(dir, 'vendor'), { recursive: true });
  for (let i = 0; i < extraShots; i++) {
    writeFileSync(join(dir, 'screenshots', `extra-${i}.png`), ONE_PX_PNG);
  }
  return dir;
}

function runMain(dir) {
  const out = join(dir, 'out');
  try {
    execFileSync(process.execPath, ['main.ts'], {
      cwd: dir,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: out },
      stdio: 'pipe',
      encoding: 'utf8',
    });
    return { code: 0, stderr: '' };
  } catch (err) {
    return { code: err.status, stderr: err.stderr?.toString() ?? '' };
  }
}

test('main.ts: 5 screenshots are refused (need 3-4)', () => {
  const dir = stageRepo(1); // 4 real + 1 extra = 5
  try {
    const res = runMain(dir);
    assert.equal(res.code, 1, `expected exit 1 with 5 screenshots, got ${res.code}`);
    assert.match(res.stderr, /5 screenshots/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('main.ts: exactly 4 screenshots pass the gate', () => {
  const dir = stageRepo(0);
  try {
    const res = runMain(dir);
    assert.equal(res.code, 0, `expected exit 0 with 4 screenshots, got ${res.code}: ${res.stderr}`);
    assert.ok(existsSync(join(dir, 'out', 'dossier.json')), 'dossier.json should be written');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
