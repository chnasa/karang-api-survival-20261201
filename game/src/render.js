// Karang Api — the only file that draws. Canvas 2D, one pass: world
// tiles, nodes, structures, creatures, particles, then the night and
// the HUD in screen space. No assets, no images: every shape is code.
import { CONFIG } from './config.js';
import { TILE } from './world.js';
import { meterColor, jobLines, buildMenuItems } from './hud.js';
import { replayTrail } from './deathcam.js';
import { STRUCTURES } from './gather.js';
import { RECIPES } from './crafting.js';
import { JOBS } from './jobs.js';

const TP = CONFIG.world.tile;
const C = CONFIG.colors;
const W = 1280;
const H = 720;

// Deterministic per-tile hash (no rng in render): drives shade picks
// and speckles so the ground reads as terrain, not flat colour blocks.
function hash2(x, y) {
  let h = (x * 73856093) ^ (y * 19349663);
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function tileColor(world, x, y, time) {
  const t = world.tiles[y * world.w + x];
  const v = hash2(x, y);
  if (t === TILE.WATER) return (x * 7 + y * 13) % 7 === 0 ? C.deepWater : C.water;
  if (t === TILE.SAND) return ['#d9b380', '#d2a976', '#e0ba8a'][Math.floor(v * 3)];
  if (t === TILE.GRASS) return ['#5d8a4a', '#547f43', '#648f50'][Math.floor(v * 3)];
  if (t === TILE.FOREST) return ['#3d6b34', '#35602e', '#447638'][Math.floor(v * 3)];
  const dx = x - world.crater.x;
  const dy = y - world.crater.y;
  if (dx * dx + dy * dy < 12) return ['#e85d26', '#d14a1e', '#f07a2e'][(x + y) % 3];
  return ['#6e6258', '#655950', '#776a5e'][Math.floor(v * 3)];
}

function drawNode(ctx, node, time) {
  const px = node.x * TP;
  const py = node.y * TP;
  if (node.kind === 'tree') {
    // Tall conifer: trunk + two stacked triangles, light tip — reads
    // as a tree from above, not a bush.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(px + 7, py + 10, 3, 6);
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 1); ctx.lineTo(px + 2, py + 9); ctx.lineTo(px + 14, py + 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f8a3f';
    ctx.beginPath(); ctx.moveTo(px + 8, py - 2); ctx.lineTo(px + 4, py + 5); ctx.lineTo(px + 12, py + 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6fbf5a';
    ctx.beginPath(); ctx.moveTo(px + 8, py - 2); ctx.lineTo(px + 6, py + 2); ctx.lineTo(px + 10, py + 2); ctx.closePath(); ctx.fill();
  } else if (node.kind === 'rock') {
    // Angular boulder: irregular pentagon, light facet, dark base.
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath(); ctx.moveTo(px + 3, py + 13); ctx.lineTo(px + 2, py + 7); ctx.lineTo(px + 6, py + 3); ctx.lineTo(px + 12, py + 4); ctx.lineTo(px + 14, py + 10); ctx.lineTo(px + 11, py + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9c9c9';
    ctx.beginPath(); ctx.moveTo(px + 6, py + 3); ctx.lineTo(px + 12, py + 4); ctx.lineTo(px + 9, py + 9); ctx.lineTo(px + 5, py + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(px + 3, py + 13, 9, 2);
  } else if (node.kind === 'iron') {
    // Dark slate shard with rust flecks — clearly not plain rock.
    ctx.fillStyle = '#4a4a55';
    ctx.beginPath(); ctx.moveTo(px + 4, py + 14); ctx.lineTo(px + 2, py + 6); ctx.lineTo(px + 8, py + 2); ctx.lineTo(px + 13, py + 6); ctx.lineTo(px + 12, py + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c96a2e';
    ctx.fillRect(px + 5, py + 6, 2, 2); ctx.fillRect(px + 9, py + 9, 2, 2);
    ctx.fillStyle = '#7a7a8a';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 2); ctx.lineTo(px + 13, py + 6); ctx.lineTo(px + 9, py + 8); ctx.closePath(); ctx.fill();
  } else if (node.kind === 'berry') {
    // Low wide bush: three flattened circles, red berries on top —
    // squat where the tree is tall.
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath(); ctx.arc(px + 4, py + 11, 4, 0, Math.PI * 2); ctx.arc(px + 12, py + 11, 4, 0, Math.PI * 2); ctx.arc(px + 8, py + 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f8a3f';
    ctx.beginPath(); ctx.arc(px + 8, py + 8, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e84a6a';
    ctx.fillRect(px + 4, py + 6, 2, 2); ctx.fillRect(px + 10, py + 8, 2, 2); ctx.fillRect(px + 7, py + 4, 2, 2);
  } else if (node.kind === 'pebble') {
    // Small grey shard, flat on the ground.
    ctx.fillStyle = '#9a9a9a';
    ctx.beginPath(); ctx.moveTo(px + 4, py + 12); ctx.lineTo(px + 7, py + 7); ctx.lineTo(px + 12, py + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9c9c9';
    ctx.fillRect(px + 6, py + 9, 2, 2);
  } else { // driftwood
    ctx.fillStyle = '#8a6b45';
    ctx.fillRect(px + 2, py + 8, 12, 4);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(px + 4, py + 6, 8, 2);
  }
  // HP pips while the node is damaged.
  if (node.hp < node.maxHp) {
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(px + 2, py - 3, 12, 3);
    ctx.fillStyle = '#e8b23a';
    ctx.fillRect(px + 2, py - 3, 12 * (node.hp / node.maxHp), 3);
  }
}

function drawStructure(ctx, s, game) {
  const px = s.x * TP;
  const py = s.y * TP;
  const crack = s.cracked ? '#e84a3a' : null;
  switch (s.kind) {
    case 'foundation':
      ctx.fillStyle = '#9a8a7a'; ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#7a6a5a'; ctx.fillRect(px + 2, py + 2, 12, 12);
      break;
    case 'wall-wood':
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(px, py + 3, 16, 10);
      ctx.fillStyle = '#6b4423'; ctx.fillRect(px, py + 3, 16, 2);
      break;
    case 'wall-stone':
      ctx.fillStyle = '#8a8a8a'; ctx.fillRect(px, py + 3, 16, 10);
      ctx.fillStyle = '#5a5a5a'; ctx.fillRect(px + 4, py + 6, 2, 7); ctx.fillRect(px + 10, py + 6, 2, 7);
      break;
    case 'roof':
      ctx.fillStyle = '#a85a3a';
      ctx.beginPath(); ctx.moveTo(px, py + 14); ctx.lineTo(px + 8, py + 2); ctx.lineTo(px + 16, py + 14); ctx.closePath(); ctx.fill();
      break;
    case 'campfire': {
      ctx.fillStyle = '#5a5a5a';
      ctx.beginPath(); ctx.arc(px + 4, py + 12, 2, 0, Math.PI * 2); ctx.arc(px + 12, py + 12, 2, 0, Math.PI * 2); ctx.fill();
      if (game.fire.lit) {
        const flick = Math.sin(game.time * 9 + s.x) * 1.5;
        ctx.fillStyle = '#ff9a2e';
        ctx.beginPath(); ctx.moveTo(px + 8, py + 2 + flick); ctx.lineTo(px + 4, py + 12); ctx.lineTo(px + 12, py + 12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe27d';
        ctx.beginPath(); ctx.moveTo(px + 8, py + 6); ctx.lineTo(px + 6, py + 12); ctx.lineTo(px + 10, py + 12); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#3a2a1a'; ctx.fillRect(px + 5, py + 8, 6, 4);
      }
      break;
    }
    case 'torch':
      ctx.fillStyle = '#6b4423'; ctx.fillRect(px + 7, py + 6, 2, 10);
      ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(px + 8, py + 4, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'bed':
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(px + 1, py + 6, 14, 8);
      ctx.fillStyle = '#e8e0d0'; ctx.fillRect(px + 2, py + 7, 12, 4);
      break;
    case 'kitchen':
      ctx.fillStyle = '#6a5a4a'; ctx.fillRect(px + 1, py + 4, 14, 10);
      ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.arc(px + 8, py + 8, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'well':
      ctx.fillStyle = '#7a7a7a'; ctx.beginPath(); ctx.arc(px + 8, py + 8, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2e6f8e'; ctx.beginPath(); ctx.arc(px + 8, py + 8, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'fence':
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(px + 2, py + 2, 2, 12); ctx.fillRect(px + 12, py + 2, 2, 12);
      ctx.fillRect(px, py + 5, 16, 2); ctx.fillRect(px, py + 10, 16, 2);
      break;
    case 'watchtower':
      ctx.fillStyle = '#6b4423'; ctx.fillRect(px + 3, py + 4, 10, 12);
      ctx.fillStyle = '#a85a3a'; ctx.fillRect(px + 1, py, 14, 5);
      ctx.fillStyle = '#ff9a2e'; ctx.fillRect(px + 7, py + 1, 2, 3);
      break;
    case 'garden':
      ctx.fillStyle = '#4a7a3a'; ctx.fillRect(px + 1, py + 4, 14, 9);
      ctx.fillStyle = '#e84a6a'; ctx.fillRect(px + 3, py + 6, 2, 2); ctx.fillRect(px + 8, py + 8, 2, 2); ctx.fillRect(px + 11, py + 5, 2, 2);
      break;
    case 'storehouse':
      ctx.fillStyle = '#7a5a3a'; ctx.fillRect(px + 1, py + 5, 14, 10);
      ctx.fillStyle = '#a85a3a'; ctx.beginPath(); ctx.moveTo(px, py + 6); ctx.lineTo(px + 8, py); ctx.lineTo(px + 16, py + 6); ctx.closePath(); ctx.fill();
      break;
    case 'workshop':
      ctx.fillStyle = '#5a4a3a'; ctx.fillRect(px + 1, py + 4, 14, 11);
      ctx.fillStyle = '#8a8a8a'; ctx.fillRect(px + 4, py + 7, 8, 5);
      break;
    case 'bridge':
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(px, py + 4, 16, 8);
      ctx.fillStyle = '#6b4423'; ctx.fillRect(px, py + 4, 16, 1); ctx.fillRect(px, py + 11, 16, 1);
      break;
    case 'cart':
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(px + 2, py + 4, 12, 7);
      ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.arc(px + 5, py + 13, 2, 0, Math.PI * 2); ctx.arc(px + 11, py + 13, 2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'trap':
      ctx.fillStyle = '#6b4423'; ctx.fillRect(px + 3, py + 6, 10, 4);
      ctx.fillStyle = '#c9c9c9'; ctx.fillRect(px + 5, py + 3, 1, 8); ctx.fillRect(px + 10, py + 3, 1, 8);
      break;
    case 'ladder':
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(px + 3, py + 1, 2, 14); ctx.fillRect(px + 11, py + 1, 2, 14);
      ctx.fillRect(px + 3, py + 5, 10, 1); ctx.fillRect(px + 3, py + 10, 10, 1);
      break;
    case 'gate':
      ctx.fillStyle = '#6b4423'; ctx.fillRect(px + 1, py + 1, 3, 14); ctx.fillRect(px + 12, py + 1, 3, 14);
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(px + 1, py + 4, 14, 2); ctx.fillRect(px + 1, py + 10, 14, 2);
      break;
    case 'palisade':
      ctx.fillStyle = '#5a3a22';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + i * 4, py + 14); ctx.lineTo(px + i * 4 + 2, py + 2); ctx.lineTo(px + i * 4 + 4, py + 14); ctx.closePath(); ctx.fill(); }
      break;
    default:
      ctx.fillStyle = '#888'; ctx.fillRect(px + 2, py + 2, 12, 12);
  }
  if (crack) {
    ctx.strokeStyle = crack; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px + 3, py + 3); ctx.lineTo(px + 8, py + 8); ctx.lineTo(px + 5, py + 13); ctx.stroke();
  }
}

function drawEnemy(ctx, e, time) {
  const px = e.x * TP;
  const py = e.y * TP;
  const big = e.kind === 'brute';
  const r = big ? 11 : 7;
  // Ground shadow: separates the creature from nodes and terrain.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(px, py + r - 1, r + 2, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (big) {
    // BRUTE: big jagged crimson shard-body with horns — nothing like
    // the small round dweller. Gold star above the head marks the
    // weakpoint (headshots deal x2).
    ctx.fillStyle = '#c22e5a';
    ctx.beginPath();
    ctx.moveTo(px, py - r - 2);
    ctx.lineTo(px + 7, py - r + 3);
    ctx.lineTo(px + r + 1, py - 2);
    ctx.lineTo(px + 8, py + r - 2);
    ctx.lineTo(px, py + r);
    ctx.lineTo(px - 8, py + r - 2);
    ctx.lineTo(px - r - 1, py - 2);
    ctx.lineTo(px - 7, py - r + 3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a0e22';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.moveTo(px - 8, py - 6); ctx.lineTo(px - 12, py - 12); ctx.lineTo(px - 4, py - 8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px + 8, py - 6); ctx.lineTo(px + 12, py - 12); ctx.lineTo(px + 4, py - 8); ctx.closePath(); ctx.fill();
    // Angry yellow slit eyes.
    ctx.strokeStyle = '#ffe27d';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px - 6, py - 4); ctx.lineTo(px - 1, py - 2); ctx.moveTo(px + 6, py - 4); ctx.lineTo(px + 1, py - 2); ctx.stroke();
    // Gold weakpoint star above the head.
    ctx.fillStyle = '#ffe27d';
    const sx = px;
    const sy = py - r - 8;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 1.5, sy - 1.5); ctx.lineTo(sx + 4, sy); ctx.lineTo(sx + 1.5, sy + 1.5);
    ctx.lineTo(sx, sy + 4); ctx.lineTo(sx - 1.5, sy + 1.5); ctx.lineTo(sx - 4, sy); ctx.lineTo(sx - 1.5, sy - 1.5);
    ctx.closePath(); ctx.fill();
  } else {
    // DWELLER: small round purple blob with a dark outline and two
    // pale eyes — half the brute's size, no horns, no star.
    ctx.fillStyle = e.def.color;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e1a4e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    const look = Math.sin(time * 3 + e.x) * 1;
    ctx.beginPath(); ctx.arc(px - 3, py - 2 + look * 0.3, 2, 0, Math.PI * 2); ctx.arc(px + 3, py - 2 + look * 0.3, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e84a3a';
    ctx.beginPath(); ctx.arc(px - 3, py - 2, 1, 0, Math.PI * 2); ctx.arc(px + 3, py - 2, 1, 0, Math.PI * 2); ctx.fill();
  }
  if (e.hp < e.def.hp) {
    ctx.fillStyle = '#1c1410'; ctx.fillRect(px - 9, py - r - 6, 18, 3);
    ctx.fillStyle = '#e84a3a'; ctx.fillRect(px - 9, py - r - 6, 18 * (e.hp / e.def.hp), 3);
  }
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const px = p.x * TP;
  const py = p.y * TP;
  // Ground shadow + a faint warm ring: the player must stay readable
  // against the campfire glow at night, not melt into it.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(px, py + 8, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.stroke();
  const squash = p.moving ? 1 + Math.sin(game.time * 14) * 0.06 : 1;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(1 / Math.sqrt(squash), squash);
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath(); ctx.arc(0, 2, 7, 0, Math.PI * 2); ctx.fill(); // body
  ctx.strokeStyle = '#1c1410';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = C.player;
  ctx.beginPath(); ctx.arc(0, -3, 6, 0, Math.PI * 2); ctx.fill(); // head
  ctx.strokeStyle = '#1c1410';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(p.facing * 2 - 1, -5, 2, 2); // eye
  ctx.fillStyle = '#e8b23a';
  ctx.fillRect(-2, -11, 4, 3); // headband
  ctx.restore();
  // Tool in hand.
  const tool = game.inv.selectedItem();
  if (tool === 'axe' || tool === 'pickaxe') {
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + p.facing * 6, py); ctx.lineTo(px + p.facing * 12, py - 6); ctx.stroke();
    ctx.fillStyle = '#8a8a8a'; ctx.fillRect(px + p.facing * 10 - 2, py - 9, 5, 4);
  } else if (tool === 'torch') {
    ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(px + p.facing * 10, py - 4, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function bar(ctx, x, y, w, h, value, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, value / 100)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.round(value)}`, x + 4, y + h - 4);
}

export function renderGame(ctx, game) {
  const cam = game.camera;
  const light = game.clock.lightLevel();
  const trauma = game.trauma.value;
  const s = trauma * trauma * (game.trauma.shakeScale ?? 1);
  const shX = 12 * s * Math.sin(game.time * 330 + 1.7);
  const shY = 8 * s * Math.sin(game.time * 437 + 2.3);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x + shX, -cam.y + shY);
  const x0 = Math.max(0, Math.floor((cam.x - W / 2 / cam.zoom) / TP) - 1);
  const x1 = Math.min(game.world.w - 1, Math.ceil((cam.x + W / 2 / cam.zoom) / TP) + 1);
  const y0 = Math.max(0, Math.floor((cam.y - H / 2 / cam.zoom) / TP) - 1);
  const y1 = Math.min(game.world.h - 1, Math.ceil((cam.y + H / 2 / cam.zoom) / TP) + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      ctx.fillStyle = tileColor(game.world, x, y, game.time);
      ctx.fillRect(x * TP, y * TP, TP, TP);
      // Speckles: a deterministic darker/lighter fleck on some tiles,
      // so the ground has texture at a glance.
      const hv = hash2(x, y);
      if (hv < 0.3) {
        ctx.fillStyle = hv < 0.15 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.10)';
        const sx = x * TP + 3 + Math.floor(hv * 40) % 9;
        const sy = y * TP + 3 + Math.floor(hv * 90) % 9;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }
  for (const node of game.world.nodes) {
    if (node.x < x0 - 1 || node.x > x1 + 1 || node.y < y0 - 1 || node.y > y1 + 1) continue;
    drawNode(ctx, node, game.time);
  }
  for (const st of game.structures) drawStructure(ctx, st, game);
  for (const e of game.enemies) drawEnemy(ctx, e, game.time);
  drawPlayer(ctx, game);
  // Particles.
  for (const p of game.particles.parts) {
    if (!p.alive) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x * TP - p.size / 2, p.y * TP - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Night darkness, then warm light pools.
  const darkness = (1 - light) * 0.62;
  if (darkness > 0.02) {
    ctx.fillStyle = `rgba(8, 10, 38, ${darkness})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const glow = (wx, wy, r, color) => {
      const sx = (wx - cam.x) * cam.zoom + W / 2;
      const sy = (wy - cam.y) * cam.zoom + H / 2;
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    };
    if (game.fire.lit && game.fireTile) glow((game.fireTile.x + 0.5) * TP, (game.fireTile.y + 0.5) * TP, 150, 'rgba(255,150,40,0.55)');
    for (const st of game.structures) {
      if (st.kind === 'torch') glow((st.x + 0.5) * TP, (st.y + 0.5) * TP, 70, 'rgba(255,170,60,0.4)');
    }
    glow(game.player.x * TP, game.player.y * TP, 90, 'rgba(255,220,150,0.28)');
    ctx.globalCompositeOperation = 'source-over';
  }
  // Rain streaks.
  if (game.clock.raining) {
    ctx.strokeStyle = 'rgba(180,200,230,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const rx = ((i * 173 + game.time * 300) % (W + 40)) - 20;
      const ry = (i * 97 + game.time * 500) % H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
    }
  }
  // Low-HP vignette.
  if (game.vitals.hp < 30) {
    const a = (30 - game.vitals.hp) / 30 * 0.45;
    const g = ctx.createRadialGradient(W / 2, H / 2, H / 3, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, 'rgba(200,30,30,0)');
    g.addColorStop(1, `rgba(200,30,30,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  drawHud(ctx, game);
}

function drawHud(ctx, game) {
  const v = game.vitals;
  ctx.textAlign = 'left';
  // Top-left: survival meters.
  ctx.fillStyle = 'rgba(20,14,10,0.72)';
  ctx.fillRect(10, 10, 250, 86);
  bar(ctx, 18, 18, 190, 14, v.hp, meterColor(v.hp), 'HP');
  bar(ctx, 18, 38, 190, 14, v.hunger, meterColor(v.hunger), 'Lapar');
  bar(ctx, 18, 58, 190, 14, v.energy, meterColor(v.energy), 'Energi');
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`Skor ${game.score}`, 216, 30);
  ctx.fillText(`Hari ${game.clock.day}`, 216, 50);
  ctx.fillStyle = v.starving ? '#e84a3a' : '#fff';
  if (v.starving) ctx.fillText('LAPAR!', 216, 70);
  // Top-center: clock + phase.
  ctx.fillStyle = 'rgba(20,14,10,0.72)';
  ctx.fillRect(W / 2 - 130, 10, 260, 34);
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const phaseName = { dawn: 'Fajar', day: 'Siang', dusk: 'Senja', night: 'MALAM' }[game.clock.phase()];
  ctx.fillText(`${game.clock.label()} · ${phaseName}${game.clock.raining ? ' · Hujan' : ''}`, W / 2, 32);
  ctx.textAlign = 'left';
  // Top-right: contracts.
  ctx.fillStyle = 'rgba(20,14,10,0.72)';
  ctx.fillRect(W - 250, 10, 240, 24 + Math.min(6, JOBS.length) * 16 + 8);
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Papan Tugas ${game.jobs.count()}/12`, W - 240, 28);
  ctx.font = '12px sans-serif';
  const lines = jobLines(game.jobs);
  for (let i = 0; i < Math.min(6, lines.length); i++) {
    ctx.fillStyle = game.jobs.completed(JOBS[i].id) ? '#7ec850' : '#e8e0d0';
    ctx.fillText(lines[i], W - 240, 48 + i * 16);
  }
  // Bottom: inventory slots + hotbar.
  ctx.fillStyle = 'rgba(20,14,10,0.72)';
  ctx.fillRect(10, H - 56, 12 * 34 + 16, 46);
  const names = { wood: 'Kayu', stone: 'Batu', berry: 'Beri', cooked: 'Panggang', fiber: 'Serat', iron: 'Besi', torch: 'Obor', axe: 'Kapak', pickaxe: 'Beliung', spear: 'Tombak', bandage: 'Perban', trap: 'Jebakan', rope: 'Tali' };
  for (let i = 0; i < 12; i++) {
    const slot = game.inv.slots[i];
    const x = 18 + i * 34;
    const y = H - 48;
    ctx.fillStyle = '#2a1e14';
    ctx.fillRect(x, y, 30, 30);
    ctx.strokeStyle = '#5a4a3a';
    ctx.strokeRect(x, y, 30, 30);
    if (slot) {
      ctx.fillStyle = '#ffd27d';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(names[slot.id] ?? slot.id, x + 2, y + 12);
      ctx.fillStyle = '#fff';
      ctx.fillText(`x${slot.count}`, x + 2, y + 25);
    }
  }
  // Hotbar.
  for (let i = 0; i < 4; i++) {
    const item = game.inv.hotbar[i];
    const x = 18 + (12 * 34 + 16) + 10 + i * 40;
    const y = H - 48;
    ctx.fillStyle = i === game.inv.selected ? '#7a5a2a' : '#2a1e14';
    ctx.fillRect(x, y, 36, 30);
    ctx.strokeStyle = i === game.inv.selected ? '#ffd27d' : '#5a4a3a';
    ctx.strokeRect(x, y, 36, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(`${i + 1}`, x + 2, y + 10);
    if (item) ctx.fillText(names[item] ?? item, x + 2, y + 23);
  }
  ctx.fillStyle = '#e8e0d0';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD gerak · E kumpul · Spasi serang · B bangun · C craft · T tidur · F makan · M bisu', 10, H - 64);
  // Toasts.
  ctx.font = '12px sans-serif';
  game.toasts.forEach((t, i) => {
    ctx.fillStyle = 'rgba(20,14,10,0.72)';
    ctx.fillRect(10, H - 120 + i * 20, ctx.measureText(t).width + 12, 18);
    ctx.fillStyle = '#ffd27d';
    ctx.fillText(t, 16, H - 107 + i * 20);
  });
  // Build menu.
  if (game.buildMode) {
    const items = buildMenuItems(game.inv, game.upgrades);
    ctx.fillStyle = 'rgba(20,14,10,0.88)';
    ctx.fillRect(10, 110, 250, 20 + items.length * 18 + 6);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('BANGUN (Enter = pasang di depanmu)', 18, 128);
    ctx.font = '12px sans-serif';
    items.forEach((it, i) => {
      ctx.fillStyle = it.locked ? '#6a5a4a' : game.buildSelected === it.id ? '#ffd27d' : it.affordable ? '#e8e0d0' : '#8a7a6a';
      const cost = Object.entries(it.cost).map(([k, n]) => `${n} ${names[k] ?? k}`).join(' + ');
      ctx.fillText(`${it.locked ? '🔒 ' : ''}${it.name} — ${cost}`, 18, 146 + i * 18);
    });
  }
  // Craft menu.
  if (game.craftMode) {
    const ids = Object.keys(RECIPES);
    ctx.fillStyle = 'rgba(20,14,10,0.88)';
    ctx.fillRect(W - 270, 200, 260, 30 + ids.length * 18);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('CRAFT — tekan 1-8 untuk membuat', W - 262, 220);
    ctx.font = '12px sans-serif';
    ids.forEach((id, i) => {
      const r = RECIPES[id];
      const ok = game.crafting.canStart(id, game.inv, { hasCampfire: game.fire.lit }).ok;
      ctx.fillStyle = ok ? '#e8e0d0' : '#8a7a6a';
      const cost = Object.entries(r.inputs).map(([k, n]) => `${n} ${names[k] ?? k}`).join(' + ');
      ctx.fillText(`${i + 1}. ${r.name} — ${cost} · ${Math.round(game.crafting.proficiency(id))}%`, W - 262, 240 + i * 18);
    });
    if (game.craftActivity && !game.craftActivity.done) {
      const a = game.craftActivity;
      ctx.fillStyle = '#ffd27d';
      ctx.fillText(`Membuat ${a.id}… ${Math.round((a.progress / a.total) * 100)}%`, W - 262, 240 + ids.length * 18);
    }
  }
  // Screens.
  if (game.screen === 'title') {
    ctx.fillStyle = 'rgba(10,8,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KARANG API', W / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Terdampar di pulau vulkanik. Kumpulkan, buat, bangun — bertahan 3 malam.', W / 2, 285);
    ctx.font = '16px sans-serif';
    ctx.fillText('12 kontrak · 20 bangunan · 3 bioma · siang & malam · lapar & crafting', W / 2, 315);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Tekan ENTER untuk mulai', W / 2, 380);
    if (game.hasSave) {
      ctx.fillStyle = '#7ec850';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('Tekan L untuk lanjutkan save terakhir', W / 2, 408);
    }
    ctx.fillStyle = '#e8e0d0';
    ctx.font = '14px sans-serif';
    ctx.fillText('WASD gerak · E kumpul · Spasi serang · B bangun · C craft · T tidur dekat api', W / 2, 420);
    ctx.textAlign = 'left';
  } else if (game.screen === 'dead') {
    ctx.fillStyle = 'rgba(20,4,4,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KAMU MATI', W / 2, 220);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(`Sebab: ${game.death.cause}`, W / 2, 265);
    ctx.font = '16px sans-serif';
    ctx.fillText(game.death.advice, W / 2, 295);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Tekan R untuk coba lagi — kurang dari 5 detik', W / 2, 350);
    ctx.fillStyle = '#e8e0d0';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Skor ${game.score} · Kontrak ${game.jobs.count()}/12 · Malam bertahan ${game.nightsSurvived}`, W / 2, 390);
    // Death-cam replay: the last 5 seconds as a trail of dots, so the
    // player can see where the fatal mistake happened.
    const trail = replayTrail(game.deathcam.replay(), 24);
    if (trail.length > 1) {
      const xs = trail.map((p) => p.x);
      const ys = trail.map((p) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const px0 = W / 2 - 150;
      const py0 = 410;
      const pw = 300;
      const ph = 90;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(px0 - 10, py0 - 24, pw + 20, ph + 34);
      ctx.fillStyle = '#ffd27d';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('Jejak 5 detik terakhir — titik merah = tempat kamu mati', W / 2, py0 - 8);
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      trail.forEach((p, i) => {
        const dx = px0 + ((p.x - minX) / spanX) * pw;
        const dy = py0 + ((p.y - minY) / spanY) * ph;
        ctx.fillStyle = i === trail.length - 1 ? '#e84a3a' : `rgba(255,210,125,${0.35 + (0.65 * i) / trail.length})`;
        ctx.beginPath();
        ctx.arc(dx, dy, i === trail.length - 1 ? 6 : 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.textAlign = 'left';
  } else if (game.screen === 'win') {
    ctx.fillStyle = 'rgba(8,20,10,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BERTAHAN 3 MALAM!', W / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(`Medali emas Karang Api — skor ${game.score} · kontrak ${game.jobs.count()}/12`, W / 2, 285);
    ctx.font = '16px sans-serif';
    ctx.fillText('Pulau ini sekarang rumahmu. Tekan R untuk main lagi.', W / 2, 320);
    ctx.textAlign = 'left';
  } else if (game.screen === 'paused') {
    ctx.fillStyle = 'rgba(10,10,20,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA — tekan P untuk lanjut', W / 2, 360);
    ctx.textAlign = 'left';
  }
}
