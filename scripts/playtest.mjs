// Karang Api — Playwright playtest bot. Plays the real game with real
// keyboard input (no function calls into game code, except the test
// hooks for reading state and for forcing the death screen), then
// reports the metrics the brief asks for:
//   distanceTravelled, stepOfFirstScore, softlockWindows, 0 console/page error.
// Usage: node scripts/playtest.mjs [--port 8902] [--seconds 75]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/tools/playwright/node_modules/playwright');
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.split('=')[1] ?? 8902);
const seconds = Number(process.argv.find((a) => a.startsWith('--seconds='))?.split('=')[1] ?? 75);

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: root, stdio: 'ignore' });
const consoleErrors = [];
const pageErrors = [];
const result = { distanceTravelled: 0, stepOfFirstScore: null, softlockWindows: 0, consoleErrors: 0, pageErrors: 0, score: 0, jobsDone: 0, deathAndRetry: false, framesAdvanced: 0 };
try {
  await waitForServer(`http://localhost:${port}/`);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.keyboard.press('Enter'); // title -> playing
  await page.waitForTimeout(300);

  const diag = () => page.evaluate(() => window.__GAME_DIAGNOSTICS__);
  const gameState = () => page.evaluate(() => {
    const g = window.__GAME_TEST_HOOKS__.game();
    const nodes = g.world.nodes.map((n) => ({ kind: n.kind, x: n.x, y: n.y }));
    return { px: g.player.x, py: g.player.y, screen: g.screen, score: g.score, wood: g.inv.count('wood'), stone: g.inv.count('stone'), nodes, enemies: g.enemies.length, hasAxe: g.inv.count('axe') > 0, hasPickaxe: g.inv.count('pickaxe') > 0, crafting: !!(g.craftActivity && !g.craftActivity.done), built: g.structures.length };
  });

  const held = new Set();
  const hold = async (key) => { if (!held.has(key)) { await page.keyboard.down(key); held.add(key); } };
  const release = async (key) => { if (held.has(key)) { await page.keyboard.up(key); held.delete(key); } };
  const releaseAll = async () => { for (const k of [...held]) await release(k); };

  // Drive toward the nearest gatherable node, gather it, repeat.
  // Navigation follows the game's own A* waypoints, so the bot walks
  // around water instead of grinding the shore.
  const start = Date.now();
  let lastDist = 0;
  let lastMoveAt = Date.now();
  let softlockStart = null;
  let firstScoreAt = null;
  let path = null;
  let pathTarget = null;
  const banned = new Map(); // "x,y" -> timestamp until which the node is skipped
  while (Date.now() - start < seconds * 1000) {
    const s = await gameState();
    if (s.screen !== 'playing') break;
    const d = await diag();
    result.distanceTravelled = d.distanceTravelled ?? 0;
    result.framesAdvanced = d.frames ?? 0;
    if (s.score > 0 && firstScoreAt === null) firstScoreAt = (Date.now() - start) / 1000;
    // Softlock watch: frames advance while a held key moves nobody.
    if (result.distanceTravelled > lastDist + 0.05) { lastDist = result.distanceTravelled; lastMoveAt = Date.now(); softlockStart = null; }
    else if (held.size > 0 && Date.now() - lastMoveAt > 3000) {
      if (softlockStart === null) softlockStart = Date.now();
      if (Date.now() - softlockStart > 2000) { result.softlockWindows++; lastMoveAt = Date.now(); softlockStart = null; }
    }
    // Nearest node of a kind we can harvest by hand or with what we own.
    // Prioritise what the campfire still needs, but only within 12 tiles:
    // a needed node across open water would pin the bot to the shore.
    const allowed = new Set(['driftwood', 'pebble', 'berry']);
    if (s.hasAxe) allowed.add('tree');
    if (s.hasPickaxe) { allowed.add('rock'); allowed.add('iron'); }
    const needed = s.wood < 5 ? new Set([...allowed].filter((k) => k === 'driftwood' || k === 'tree'))
      : s.stone < 3 ? new Set([...allowed].filter((k) => k === 'pebble' || k === 'rock' || k === 'iron'))
      : allowed;
    let target = null;
    let best = 1e9;
    for (const n of s.nodes) {
      if (!needed.has(n.kind)) continue;
      if (banned.has(`${n.x},${n.y}`) && banned.get(`${n.x},${n.y}`) > Date.now()) continue;
      const dist = Math.hypot(n.x + 0.5 - s.px, n.y + 0.5 - s.py);
      if (dist < best && dist < 12) { best = dist; target = n; }
    }
    if (!target) { // fall back to the nearest harvestable node, any kind
      best = 1e9;
      for (const n of s.nodes) {
        if (!allowed.has(n.kind)) continue;
        if (banned.has(`${n.x},${n.y}`) && banned.get(`${n.x},${n.y}`) > Date.now()) continue;
        const dist = Math.hypot(n.x + 0.5 - s.px, n.y + 0.5 - s.py);
        if (dist < best) { best = dist; target = n; }
      }
    }
    if (!target) break;
    const targetKey = `${target.x},${target.y}`;
    const dx = target.x + 0.5 - s.px;
    const dy = target.y + 0.5 - s.py;
    // Route with A*: a straight line would pin the bot to the shore.
    if (!path || path.length === 0 || pathTarget !== targetKey) {
      path = await page.evaluate(([sx, sy, tx, ty]) => window.__GAME_TEST_HOOKS__.findPath(sx, sy, tx, ty),
        [Math.floor(s.px), Math.floor(s.py), target.x, target.y]);
      pathTarget = targetKey;
      if (!path || path.length === 0) {
        banned.set(targetKey, Date.now() + 10000);
        path = null;
        continue;
      }
    }
    // Once stocked, build the first campfire: open the build menu, pick
    // campfire (row 4), place it in front of the player, close the menu.
    if (s.built === 0 && s.wood >= 5 && s.stone >= 3) {
      console.log(`build step at ${((Date.now() - start) / 1000).toFixed(1)}s: wood ${s.wood} stone ${s.stone}`);
      await releaseAll();
      await page.keyboard.press('KeyB');
      await sleep(200);
      await page.mouse.click(112, 239); // canvas offset (12,12) + menu row 4
      await sleep(200);
      await page.keyboard.press('Enter');
      await sleep(200);
      await page.keyboard.press('KeyB');
      await sleep(200);
      continue;
    }
    if (best < 1.2) {
      await releaseAll();
      await page.keyboard.press('KeyE');
      await sleep(120);
      // After enough wood+stone, craft an axe (once).
      if (!s.hasAxe && !s.crafting && s.wood >= 3 && s.stone >= 2) {
        await page.keyboard.press('KeyC');
        await sleep(150);
        await page.keyboard.press('Digit2'); // axe is recipe 2
        for (let i = 0; i < 50; i++) {
          await sleep(500);
          const st = await gameState();
          if (!st.crafting) break;
        }
        await page.keyboard.press('KeyC');
      }
    } else {
      // Follow the path with a 2.5-tile look-ahead: the bot's decisions
      // lag a few hundred ms behind the game, so steering at the very
      // next waypoint would overshoot and oscillate.
      let wp = path[0];
      for (let i = path.length - 1; i >= 0; i--) {
        const d = Math.hypot(path[i][0] + 0.5 - s.px, path[i][1] + 0.5 - s.py);
        if (d < 2.5) { wp = path[i]; path = path.slice(i); break; }
      }
      const wdx = wp[0] + 0.5 - s.px;
      const wdy = wp[1] + 0.5 - s.py;
      await releaseAll();
      if (wdx > 0.3) await hold('KeyD');
      else if (wdx < -0.3) await hold('KeyA');
      if (wdy > 0.3) await hold('KeyS');
      else if (wdy < -0.3) await hold('KeyW');
      await sleep(120);
    }
  }
  await releaseAll();
  const end = await gameState();
  const endDiag = await diag();
  result.score = end.score;
  result.stepOfFirstScore = firstScoreAt;
  result.distanceTravelled = endDiag.distanceTravelled ?? 0;
  result.framesAdvanced = endDiag.frames ?? 0;
  result.jobsDone = endDiag.jobsDone ?? 0;

  // Death + retry through real input: force the fatal state via the hook,
  // then press R like a player would.
  await page.evaluate(() => {
    const g = window.__GAME_TEST_HOOKS__.game();
    g.vitals.hp = 0.5;
    g.vitals.hunger = 0;
  });
  await sleep(2500);
  const dead = await gameState();
  if (dead.screen === 'dead') {
    await page.keyboard.press('KeyR');
    await sleep(500);
    const after = await gameState();
    result.deathAndRetry = after.screen === 'playing';
  }
  await browser.close();
} finally {
  server.kill();
}
result.consoleErrors = consoleErrors.length;
result.pageErrors = pageErrors.length;
console.log(JSON.stringify(result, null, 2));
if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 5));
if (pageErrors.length) console.log('page errors:', pageErrors.slice(0, 5));
const ok = result.distanceTravelled > 0
  && result.stepOfFirstScore !== null && result.stepOfFirstScore < 60
  && result.softlockWindows === 0
  && result.consoleErrors === 0 && result.pageErrors === 0
  && result.deathAndRetry;
console.log(ok ? 'PLAYTEST PASS' : 'PLAYTEST FAIL');
if (!ok) process.exitCode = 1;
