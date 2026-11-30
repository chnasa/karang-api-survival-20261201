// Karang Api — take the 4 screenshots from shots.json with Playwright
// chromium, against a local serve.ts. Usage:
//   node scripts/shots.mjs [--port 8901]
// Writes screenshots/*.png and prints each file's bytes + dimensions.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/tools/playwright/node_modules/playwright');
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.split('=')[1] ?? 8901);
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      fetch(url).then(() => resolve(true)).catch(() => {
        if (Date.now() - start > timeoutMs) reject(new Error('server did not come up'));
        else setTimeout(tick, 200);
      });
    };
    tick();
  });
}

const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: root, stdio: 'ignore' });
const errors = [];
const pageErrors = [];
try {
  await waitForServer(`http://localhost:${port}/`);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  mkdirSync(join(root, 'screenshots'), { recursive: true });
  for (const shot of shots) {
    await page.goto(`http://localhost:${port}/${shot.query}`, { waitUntil: 'load' });
    await page.waitForTimeout(1500); // let several frames render
    const path = join(root, 'screenshots', shot.name);
    await page.screenshot({ path, type: 'png' });
    const bytes = statSync(path).size;
    console.log(`${shot.name}: ${bytes} bytes ${bytes <= 262144 ? 'OK' : 'OVER 256 KiB'}`);
  }
  await browser.close();
} finally {
  server.kill();
}
console.log(`console errors: ${errors.length}`, errors.slice(0, 5));
console.log(`page errors: ${pageErrors.length}`, pageErrors.slice(0, 5));
if (errors.length || pageErrors.length) process.exitCode = 1;
