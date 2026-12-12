// The static world around the action: sky, the far skyline, the city block the
// bar sits on, the street out front, and the bar's own shell (floor, walls,
// sign). Everything is generated from the save's seed and drawn with shapes.

import { P, box, cyl, ell, diamond, poly, shade, rgba, onFaceX, onFaceY } from './iso.js';
import { RNG, hash2, hashStr } from './rng.js';
import { PAD } from './grid.js';
import { ITEMS } from './defs.js';
import { drawWallItem } from './items.js';

export const WALL_H = 92;
export const ROAD = 6.6; // tiles of street in front of the bar (sidewalk + road)
const TAU = Math.PI * 2;
const FONT = 'Impact, "Arial Black", "DejaVu Sans", sans-serif';

const ADS = [
  ['INJURED BY A WIZARD?', 'CALL 555-FROG'],
  ['PIGEON & PIGEON LAW', 'WE NEVER FORGET A FACE'],
  ['THE MOON', 'NOW 20% FULLER'],
  ['TIME TRAVEL INSURANCE', 'YOU ALREADY BOUGHT IT'],
  ['GHOSTS BUY HOUSES', 'YOURS, SPECIFICALLY'],
  ['SLIME-B-GONE', 'IT IS NOT GONE'],
  ['RACCOON COAT CO.', 'ONE SIZE FITS THREE'],
  ['VISIT THE VOID', 'IT VISITS YOU BACK'],
];
const SHOPS = [
  { name: 'PAWN', col: '#c9a23a' }, { name: 'LAUNDRY', col: '#4aa3c9' }, { name: 'VAPES', col: '#9a5ac9' },
  { name: 'BAIL BONDS', col: '#c94a4a' }, { name: 'KEYS CUT', col: '#5ac98a' }, { name: 'PSYCHIC', col: '#c95aa8' },
];
const FACADES = ['#6b5a55', '#5d6470', '#7a6a58', '#665a6e', '#57645c', '#74605a', '#5a5f6a'];

/** Everything about the block that depends only on the seed and room size. */
export function sceneFor(g) {
  const { w, h, doorX } = g.room;
  const key = `${g.seedStr}:${w}:${h}:${doorX}`;
  if (g._scene && g._scene.key === key) return g._scene;
  const seed = hashStr(g.seedStr + ':block');
  const rng = new RNG(seed || 7);
  const sc = { key, seed, w, h, doorX };
  sc.slab = { x0: -PAD, x1: w + PAD, y0: -3, y1: h + ROAD };

  const mk = (x0, x1, y0, y1, ht, i) => ({
    x0, x1, y0, y1, h: ht, col: FACADES[Math.floor(hash2(i, 3, seed) * FACADES.length)], seed: seed + i * 31,
    roof: Math.floor(hash2(i, 5, seed) * 5),
  });
  // row of buildings behind the bar
  sc.back = [];
  let x = -PAD, i = 0;
  while (x < w + PAD) {
    const bw = Math.min(w + PAD - x, 3 + Math.floor(hash2(i, 1, seed) * 3));
    sc.back.push(mk(x, x + bw, -3, 0, 130 + Math.floor(hash2(i, 2, seed) * 6) * 20, i));
    x += bw; i++;
  }
  // next-door neighbours on the left, flush with the bar's front
  sc.left = [mk(-PAD, -5, 0, h, 108 + Math.floor(rng.next() * 3) * 22, 40), mk(-5, 0, 0, h, 132 + Math.floor(rng.next() * 3) * 22, 41)];
  sc.left[0].shop = rng.pick(SHOPS);
  sc.left[1].shop = rng.pick(SHOPS.filter((s) => s !== sc.left[0].shop));
  sc.ad = rng.pick(ADS);
  sc.lampX = doorX + 4.4 < w + 3 ? doorX + 4.4 : doorX - 2.2;
  sc.hydrantX = doorX - 2.6;
  sc.car = { x: doorX >= w / 2 ? 0.2 : w - 2.6, col: rng.pick(['#8a3a3a', '#3a5a8a', '#6a6a72', '#3f6a4a', '#c9a23a']) };
  sc.winX = doorX >= w / 2 ? 1 : w - 3;
  sc.shoe = { x: 1.3 + rng.next() * (w - 3), y: 1.3 + rng.next() * (h - 3) };
  sc.smell = { x: 0.5 + Math.floor(rng.next() * (w - 1)), y: 0.4 };
  sc.rat = rng.next();
  sc.bulbs = [];
  for (let by = 1.5; by < h - 0.4; by += 3) for (let bx = 1.5; bx < w - 0.4; bx += 3) sc.bulbs.push({ x: bx, y: by });
  sc.skyline = [];
  for (let k = 0; k < 46; k++) {
    sc.skyline.push({ x: -1500 + k * 66 + hash2(k, 1, seed) * 30, w: 34 + hash2(k, 2, seed) * 50, h: 90 + hash2(k, 3, seed) * 250, tone: k % 3, spire: hash2(k, 4, seed) > 0.8 });
  }
  g._scene = sc;
  return sc;
}

// ───────────────────────── sky ─────────────────────────

export function skyColors(env) {
  if (env.night) {
    const stormy = env.weather === 'storm' || env.weather === 'rain';
    return stormy ? ['#07070f', '#15152a', '#262338'] : env.weather === 'fog' ? ['#10101c', '#232336', '#3a3a4c'] : ['#07061a', '#1d1440', '#3a1f4d'];
  }
  return env.weather === 'rain' || env.weather === 'storm' ? ['#6f7f8f', '#9aa4ac', '#b3b3ad']
    : env.weather === 'fog' ? ['#9aa6ae', '#bfc4c4', '#cfcdc4'] : ['#6f9cc4', '#c3c6ba', '#e8bc8c'];
}

export function drawSky(ctx, W, H, env, hz) {
  const [c0, c1, c2] = skyColors(env);
  const gr = ctx.createLinearGradient(0, 0, 0, hz);
  gr.addColorStop(0, c0); gr.addColorStop(0.6, c1); gr.addColorStop(1, c2);
  const below = ctx.createLinearGradient(0, hz, 0, Math.max(hz + 1, H));
  below.addColorStop(0, c2); below.addColorStop(1, env.night ? '#120b22' : shade(c2, -0.28));
  ctx.fillStyle = below; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, Math.max(1, hz));
  if (env.flash > 0) { ctx.fillStyle = `rgba(210,220,255,${0.45 * env.flash})`; ctx.fillRect(0, 0, W, H); }
  const clear = env.weather === 'clear' || env.weather === 'heat';
  if (env.night) {
    if (clear) {
      for (let i = 0; i < 110; i++) {
        const tw = 0.5 + 0.5 * Math.sin(env.t * (0.4 + hash2(i, 3, 77) * 1.2) + i * 1.7);
        ctx.fillStyle = `rgba(255,255,255,${0.12 + 0.55 * tw * hash2(i, 4, 77)})`;
        const s = hash2(i, 5, 77) > 0.9 ? 2 : 1.2;
        ctx.fillRect(hash2(i, 1, 77) * W, hash2(i, 2, 77) * hz * 0.85, s, s);
      }
    }
    if (env.weather !== 'storm') {
      const mx = W * 0.16, my = Math.max(60, hz * 0.2), r = 24;
      const full = env.special === 'fullmoon';
      const gl = ctx.createRadialGradient(mx, my, r * 0.6, mx, my, r * (full ? 5 : 3.2));
      gl.addColorStop(0, `rgba(255,240,200,${full ? 0.32 : 0.16})`); gl.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = gl; ctx.fillRect(mx - r * 5, my - r * 5, r * 10, r * 10);
      ctx.fillStyle = '#fbf3d6'; ctx.beginPath(); ctx.arc(mx, my, r, 0, TAU); ctx.fill();
      if (full) {
        ctx.fillStyle = 'rgba(190,180,150,0.5)';
        for (const [dx, dy, cr] of [[-8, -6, 5], [7, 3, 6.5], [-3, 10, 3.5], [9, -11, 3]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, cr, 0, TAU); ctx.fill(); }
      } else { ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(mx + 10, my - 5, r * 0.92, 0, TAU); ctx.fill(); }
    }
    if (env.special === 'saucer') {
      const ux = W * 0.62 + Math.sin(env.t * 0.23) * 90, uy = Math.max(46, hz * 0.17) + Math.sin(env.t * 0.9) * 5;
      ctx.fillStyle = 'rgba(125,255,200,0.07)';
      ctx.beginPath(); ctx.moveTo(ux - 9, uy + 4); ctx.lineTo(ux + 9, uy + 4); ctx.lineTo(ux + 46, uy + 170); ctx.lineTo(ux - 46, uy + 170); ctx.fill();
      ctx.fillStyle = '#9fe8d0'; ctx.beginPath(); ctx.ellipse(ux, uy - 5, 11, 9, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#b7bcc9'; ctx.beginPath(); ctx.ellipse(ux, uy, 30, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7d8294'; ctx.beginPath(); ctx.ellipse(ux, uy + 2.5, 22, 4.5, 0, 0, Math.PI); ctx.fill();
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = (Math.floor(env.t * 4) + k) % 5 === 0 ? '#fff6a0' : ['#ff5fa2', '#56e0ff', '#9be36b'][k % 3];
        ctx.beginPath(); ctx.arc(ux - 20 + k * 10, uy + 0.5 + (k === 2 ? 1.5 : Math.abs(k - 2) === 1 ? 1 : 0), 1.7, 0, TAU); ctx.fill();
      }
    }
  } else {
    const sx = W * 0.8, sy = Math.max(70, hz * 0.34);
    if (clear) {
      const gl = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
      gl.addColorStop(0, 'rgba(255,244,214,0.95)'); gl.addColorStop(0.12, 'rgba(255,236,190,0.55)'); gl.addColorStop(1, 'rgba(255,230,180,0)');
      ctx.fillStyle = gl; ctx.fillRect(sx - 190, sy - 190, 380, 380);
    }
    ctx.fillStyle = clear ? 'rgba(255,255,255,0.55)' : 'rgba(230,232,236,0.5)';
    for (let k = 0; k < (clear ? 4 : 9); k++) {
      const cx = ((hash2(k, 1, 5) * (W + 400) + env.t * (3 + k)) % (W + 400)) - 200, cy = hz * (0.08 + hash2(k, 2, 5) * 0.4);
      for (const [dx, dy, rx] of [[0, 0, 60], [38, 6, 44], [-40, 8, 40], [8, -10, 36]]) { ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, rx * 0.34, 0, 0, TAU); ctx.fill(); }
    }
  }
}

/** Distant towers, fading into haze. Drawn in screen space with a little parallax. */
export function drawSkyline(ctx, sc, env, W, hz, ox, k) {
  const tones = env.night ? ['#141231', '#1a1742', '#100e28'] : ['#93a9bb', '#a3b6c4', '#879db0'];
  for (const s of sc.skyline) {
    const x = W / 2 + s.x * k - ox, bw = s.w * k, bh = s.h * k;
    if (x + bw < 0 || x > W) continue;
    ctx.fillStyle = tones[s.tone];
    ctx.fillRect(x, hz - bh, bw, bh);
    if (s.spire) ctx.fillRect(x + bw / 2 - 1, hz - bh - 26 * k, 2, 26 * k);
    if (env.night) {
      for (let j = 0; j < 14; j++) {
        if (hash2(j, s.x | 0, 9) > 0.45) continue;
        ctx.fillStyle = hash2(j, s.w | 0, 3) > 0.5 ? 'rgba(255,220,140,0.5)' : 'rgba(170,210,255,0.4)';
        ctx.fillRect(x + 3 + hash2(j, 1, s.h | 0) * (bw - 8), hz - bh + 6 + hash2(j, 2, s.h | 0) * (bh * 0.7), 2 * k, 2.4 * k);
      }
      if (s.spire && Math.sin(env.t * 2 + s.x) > 0) { ctx.fillStyle = '#ff4a4a'; ctx.fillRect(x + bw / 2 - 1.5, hz - bh - 28 * k, 3, 3); }
    }
  }
  const c2 = skyColors(env)[2];
  const gr = ctx.createLinearGradient(0, hz - 190 * k, 0, hz);
  gr.addColorStop(0, rgba(c2, 0)); gr.addColorStop(1, rgba(c2, 1));
  ctx.fillStyle = gr; ctx.fillRect(0, hz - 190 * k, W, 190 * k + 2);
}

// ───────────────────────── the block ─────────────────────────

export function drawSlab(ctx, sc, env) {
  const { x0, x1, y0, y1 } = sc.slab;
  const T = 34;
  const a = P(x0, y1), b = P(x1, y1), c = P(x1, y0);
  poly(ctx, [a, b, [b[0], b[1] + T], [a[0], a[1] + T]], env.night ? '#16131f' : '#57493f');
  poly(ctx, [b, c, [c[0], c[1] + T], [b[0], b[1] + T]], env.night ? '#100e18' : '#463a33');
  ctx.strokeStyle = env.night ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
  for (const dz of [9, 21]) { ctx.beginPath(); ctx.moveTo(a[0], a[1] + dz); ctx.lineTo(b[0], b[1] + dz); ctx.lineTo(c[0], c[1] + dz); ctx.stroke(); }
  diamond(ctx, x0, y0, x1 - x0, y1 - y0, env.night ? '#1a1a24' : '#4c4d55');
}

function windows(g, wpx, b, face, env) {
  const cols = Math.max(1, Math.floor((wpx - 8) / 20));
  const pad = (wpx - cols * 20) / 2;
  const top = -b.h + 16;
  for (let r = 0; top + r * 30 < -42; r++) {
    for (let c = 0; c < cols; c++) {
      const h1 = hash2(c + face * 40, r, b.seed), h2 = hash2(r, c + face * 40 + 7, b.seed);
      const x = pad + c * 20 + 5, y = top + r * 30;
      if (env.night) {
        const flip = Math.floor(env.t / 13 + h2 * 9) % 7 === 0;
        const lit = (h1 < 0.36) !== flip;
        g.fillStyle = lit ? (h2 > 0.82 ? '#9fd0ff' : h2 > 0.4 ? '#ffd98a' : '#ffecb8') : '#14141f';
        g.fillRect(x, y, 10, 14);
        if (lit && h2 < 0.25) { g.fillStyle = 'rgba(20,16,30,0.75)'; g.fillRect(x + 3, y + 6, 4, 8); g.beginPath(); g.arc(x + 5, y + 5, 2.2, 0, TAU); g.fill(); }
        if (lit && h2 > 0.82 && Math.sin(env.t * 9 + h1 * 40) > 0.6) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, y, 10, 14); }
      } else {
        g.fillStyle = '#44566a'; g.fillRect(x, y, 10, 14);
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, y, 10, 5);
        if (h1 > 0.8) { g.fillStyle = '#c9b58a'; g.fillRect(x, y, 10, 6); }
      }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 1, y + 14, 12, 1.5);
    }
  }
}

function shopfront(g, wpx, b, env) {
  const s = b.shop;
  g.fillStyle = env.night ? '#1c1a24' : '#3a3a40'; g.fillRect(6, -36, wpx - 12, 36);
  // roll shutter
  g.fillStyle = env.night ? '#2b2c36' : '#8a8c92'; g.fillRect(12, -30, wpx - 58, 30);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.8;
  for (let y = -27; y < 0; y += 4) { g.beginPath(); g.moveTo(12, y); g.lineTo(wpx - 46, y); g.stroke(); }
  // a tag that definitely means something to somebody
  g.strokeStyle = ['#ff5fa2', '#56e0ff', '#9be36b', '#ffd45a'][Math.floor(hash2(1, 2, b.seed) * 4)]; g.lineWidth = 2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(24, -8); g.bezierCurveTo(34, -30, 44, 4, 54, -18); g.bezierCurveTo(60, -28, 70, -6, 82, -16); g.stroke();
  // door
  g.fillStyle = env.night ? '#15131c' : '#4a3a30'; g.fillRect(wpx - 38, -30, 22, 30);
  g.fillStyle = env.night ? (hash2(3, 4, b.seed) > 0.5 ? '#ffd98a' : '#14141f') : '#5a6c7c'; g.fillRect(wpx - 34, -26, 14, 12);
  // sign band
  g.fillStyle = env.night ? shade(s.col, -0.55) : shade(s.col, -0.2); g.fillRect(6, -48, wpx - 12, 12);
  g.font = `bold 10px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (env.night) { g.shadowColor = s.col; g.shadowBlur = 6; }
  g.fillStyle = env.night ? s.col : '#f4efe2';
  g.fillText(s.name, wpx / 2, -41.5);
  g.shadowBlur = 0;
}

function drawBuilding(ctx, b, env) {
  const base = env.night ? shade(b.col, -0.62) : b.col;
  const side = env.night ? shade(b.col, -0.74) : shade(b.col, -0.26);
  const roof = env.night ? shade(b.col, -0.8) : shade(b.col, -0.4);
  const { x0, x1, y0, y1, h } = b;
  poly(ctx, [P(x0, y1), P(x1, y1), P(x1, y1, h), P(x0, y1, h)], base, base, 0.6);
  onFaceY(ctx, x0, y1, (g) => {
    const wpx = (x1 - x0) * 32;
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, -h, wpx, 6);
    windows(g, wpx, b, 0, env);
    if (b.shop) shopfront(g, wpx, b, env);
    // fire escape
    if (hash2(7, 7, b.seed) > 0.45 && h > 120) {
      g.strokeStyle = env.night ? 'rgba(0,0,0,0.6)' : 'rgba(30,30,36,0.7)'; g.lineWidth = 1.2;
      const fx = wpx - 30;
      for (let y = -h + 40; y < -50; y += 30) { g.strokeRect(fx, y, 24, 7); g.beginPath(); g.moveTo(fx + 4, y + 7); g.lineTo(fx + 20, y + 30); g.stroke(); }
    }
  });
  poly(ctx, [P(x1, y1), P(x1, y0), P(x1, y0, h), P(x1, y1, h)], side, side, 0.6);
  onFaceX(ctx, x1, y1, (g) => windows(g, (y1 - y0) * 32, b, 1, env));
  poly(ctx, [P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)], roof, roof, 0.6);
  // rooftop clutter
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  if (b.roof === 0) {
    const [tx, ty] = P(mx, my, h);
    ctx.strokeStyle = env.night ? '#0c0b14' : '#3a3530'; ctx.lineWidth = 1.5;
    for (const dx of [-8, 8]) { ctx.beginPath(); ctx.moveTo(tx + dx, ty); ctx.lineTo(tx + dx * 0.8, ty - 16); ctx.stroke(); }
    cyl(ctx, mx, my, h + 14, 0.34, 20, env.night ? '#2a2130' : '#8a6a4a');
    const [cx, cy] = P(mx, my, h + 34);
    ctx.fillStyle = env.night ? '#1c1622' : '#6a5038';
    ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx, cy - 12); ctx.lineTo(cx + 16, cy); ctx.fill();
  } else if (b.roof === 1) {
    const [tx, ty] = P(mx, my, h);
    ctx.strokeStyle = env.night ? '#0c0b14' : '#4a4a52'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 40); ctx.moveTo(tx - 7, ty - 30); ctx.lineTo(tx + 7, ty - 30); ctx.moveTo(tx - 4, ty - 36); ctx.lineTo(tx + 4, ty - 36); ctx.stroke();
    if (env.night && Math.sin(env.t * 2.2 + b.seed) > 0.2) { ctx.fillStyle = '#ff4a4a'; ctx.beginPath(); ctx.arc(tx, ty - 41, 1.8, 0, TAU); ctx.fill(); }
  } else if (b.roof === 2) {
    box(ctx, mx - 0.5, my - 0.5, h, 1, 0.8, 9, env.night ? '#22202c' : '#8f9298');
    box(ctx, x0 + 0.3, y0 + 0.4, h, 0.7, 0.7, 14, env.night ? '#1a1822' : '#70625a');
  } else if (b.roof === 3) {
    box(ctx, x0 + 0.3, y1 - 1.1, h, 0.9, 0.8, 20, env.night ? '#1c1a26' : '#6a5a52');
  }
}

function drawBillboard(ctx, sc, env) {
  const { w } = sc;
  const x0 = w + 3.2, x1 = w + PAD - 0.4, y = 0.45, z0 = 62, bh = 60;
  for (const px of [x0 + 0.6, x1 - 0.6]) {
    const [sx, sy] = P(px, y);
    ctx.fillStyle = env.night ? '#15131c' : '#4a443e'; ctx.fillRect(sx - 2, sy - z0, 4, z0);
  }
  onFaceY(ctx, x0, y, (g) => {
    const wpx = (x1 - x0) * 32;
    g.fillStyle = env.night ? '#f2e6c4' : '#efe6cf'; g.fillRect(0, -bh, wpx, bh);
    g.fillStyle = '#b8322a'; g.fillRect(0, -bh, wpx, 5); g.fillRect(0, -5, wpx, 5);
    g.strokeStyle = '#2a2622'; g.lineWidth = 2; g.strokeRect(0, -bh, wpx, bh);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#1c1a22';
    let fs = 17; g.font = `${fs}px ${FONT}`;
    while (g.measureText(sc.ad[0]).width > wpx - 14 && fs > 8) { fs--; g.font = `${fs}px ${FONT}`; }
    g.fillText(sc.ad[0], wpx / 2, -bh + 22);
    g.fillStyle = '#b8322a';
    fs = 12; g.font = `${fs}px ${FONT}`;
    while (g.measureText(sc.ad[1]).width > wpx - 14 && fs > 7) { fs--; g.font = `${fs}px ${FONT}`; }
    g.fillText(sc.ad[1], wpx / 2, -bh + 42);
    if (env.night) {
      const gr = g.createLinearGradient(0, -bh, 0, 0);
      gr.addColorStop(0, 'rgba(10,8,30,0.5)'); gr.addColorStop(1, 'rgba(10,8,30,0.05)');
      g.fillStyle = gr; g.fillRect(0, -bh, wpx, bh);
      g.fillStyle = '#fff6c8'; for (let k = 0; k < 3; k++) g.fillRect(wpx * (0.2 + k * 0.3) - 3, 0, 6, 3);
    }
  }, z0);
}

/** Buildings behind and beside the bar, drawn in their own night/day palette. */
export function drawBackdrop(ctx, sc, env) {
  for (const b of sc.back) drawBuilding(ctx, b, env);
  drawBillboard(ctx, sc, env);
  for (const b of sc.left) drawBuilding(ctx, b, env);
}

// ───────────────────────── street level ─────────────────────────

export function drawStreet(ctx, sc, g, env) {
  const { w, h } = sc;
  const { x0, x1 } = sc.slab;
  const wet = env.weather === 'rain' || env.weather === 'storm';
  // alley + vacant lot beside the bar
  diamond(ctx, w, 0, 2, h, '#3a3a42');
  diamond(ctx, w + 2, 0, x1 - w - 2, h, '#5a4f3c');
  for (let k = 0; k < 16; k++) {
    const lx = w + 2.2 + hash2(k, 1, sc.seed) * (x1 - w - 2.6), ly = 0.3 + hash2(k, 2, sc.seed) * (h - 0.7);
    ell(ctx, lx, ly, 0, 0.1 + hash2(k, 3, sc.seed) * 0.25, k % 3 ? 'rgba(74,92,48,0.75)' : 'rgba(60,52,40,0.6)');
  }
  ell(ctx, w + 1, h * 0.55, 0, 0.42, 'rgba(70,90,120,0.45)');
  // sidewalk
  diamond(ctx, x0, h, x1 - x0, 2, '#9a9a94');
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let x = x0; x <= x1; x++) { const a = P(x, h), b = P(x, h + 2); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
  const m0 = P(x0, h + 1), m1 = P(x1, h + 1); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]);
  ctx.stroke();
  for (let x = x0; x < x1; x++) {
    for (let y = 0; y < 2; y++) {
      const hh = hash2(x, y, sc.seed);
      if (hh > 0.62) diamond(ctx, x, h + y, 1, 1, `rgba(0,0,0,${(hh - 0.62) * 0.3})`);
      if (hh < 0.2) ell(ctx, x + 0.2 + hh * 3, h + y + 0.3 + hh * 2, 0, 0.035, 'rgba(40,40,44,0.6)');
      if (hh > 0.9) { const a = P(x + 0.1, h + y + 0.3), b = P(x + 0.5, h + y + 0.5), c = P(x + 0.9, h + y + 0.35); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.stroke(); }
    }
  }
  // doormat
  diamond(ctx, sc.doorX + 0.14, h + 0.1, 0.72, 0.5, '#6a3a2a', 0, '#3a2018');
  // curb + road
  diamond(ctx, x0, h + 2, x1 - x0, 0.16, '#c2c2ba');
  diamond(ctx, x0, h + 2.16, x1 - x0, ROAD - 2.16 - 0.5, '#2f3038');
  for (let x = x0 + 0.4; x < x1 - 0.8; x += 1.8) diamond(ctx, x, h + 4.1, 0.9, 0.1, '#c9a23a');
  for (let k = 0; k < 9; k++) {
    const px = x0 + 1 + hash2(k, 8, sc.seed) * (x1 - x0 - 3), py = h + 2.5 + hash2(k, 9, sc.seed) * 3;
    diamond(ctx, px, py, 0.5 + hash2(k, 10, sc.seed) * 1.2, 0.3 + hash2(k, 11, sc.seed) * 0.5, 'rgba(20,20,26,0.5)');
  }
  ell(ctx, sc.doorX + 4.2, h + 3.2, 0, 0.3, '#24242a', '#4a4a52', 1);
  diamond(ctx, x0, h + ROAD - 0.5, x1 - x0, 0.5, '#8f8f8a');
  if (wet) {
    for (let k = 0; k < 12; k++) {
      const px = x0 + 0.6 + hash2(k, 20, sc.seed) * (x1 - x0 - 1.4), py = h + 0.3 + hash2(k, 21, sc.seed) * (ROAD - 1.2);
      ell(ctx, px, py, 0, 0.16 + hash2(k, 22, sc.seed) * 0.3, 'rgba(150,180,230,0.22)');
      const ring = (env.t * 1.3 + k * 0.37) % 1;
      ell(ctx, px, py, 0, 0.05 + ring * 0.22, null, `rgba(210,225,255,${0.35 * (1 - ring)})`, 0.8);
    }
  }

  // alley junk (all drawn back to front by hand)
  box(ctx, w + 0.5, 0.5, 0, 1.2, 0.9, 22, '#2f6b4a');
  box(ctx, w + 0.45, 0.45, 22, 1.3, 1.0, 3, '#245238');
  onFaceY(ctx, w + 0.5, 1.4, (c) => { c.fillStyle = 'rgba(255,255,255,0.5)'; c.font = `7px ${FONT}`; c.textAlign = 'center'; c.fillText('NO', 19, -8); });
  if (env.night && Math.sin(env.t * 0.8) > -0.3) {
    const [ex, ey] = P(w + 1.05, 0.5, 27);
    ctx.fillStyle = '#ffe36a'; ctx.fillRect(ex - 4, ey, 2.2, 2.2); ctx.fillRect(ex + 2, ey, 2.2, 2.2); // somebody lives in there
  }
  for (const [bx, by, r] of [[w + 0.5, 2.0, 0.26], [w + 0.95, 2.25, 0.22], [w + 1.5, 1.9, 0.2]]) {
    const [sx, sy] = P(bx, by);
    ctx.fillStyle = '#1e1e26'; ctx.beginPath(); ctx.ellipse(sx, sy - r * 26, r * 44, r * 36, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.ellipse(sx - 3, sy - r * 34, r * 14, r * 8, -0.5, 0, TAU); ctx.fill();
  }
  box(ctx, w + 1.2, h - 2.2, 0, 0.6, 0.5, 12, '#a8875a');
  { const [sx, sy] = P(w + 0.6, h - 1.2); poly(ctx, [[sx - 5, sy], [sx + 5, sy], [sx + 1.5, sy - 15], [sx - 1.5, sy - 15]], '#e8873a'); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 3, sy - 8, 6, 2.4); }
  // the lot: tyres, a shopping trolley's ghost, weeds
  for (const [tx, ty] of [[w + 4.2, h - 1.6], [w + 4.5, h - 1.5], [w + 6.8, 2.2]]) { ell(ctx, tx, ty, 3, 0.26, '#1a1a1e'); ell(ctx, tx, ty, 6, 0.26, '#26262c'); ell(ctx, tx, ty, 6, 0.12, '#4a4234'); }
  for (let k = 0; k < 9; k++) {
    const [sx, sy] = P(w + 2.4 + hash2(k, 31, sc.seed) * (x1 - w - 3), 0.6 + hash2(k, 32, sc.seed) * (h - 1));
    ctx.strokeStyle = '#5c7a3a'; ctx.lineWidth = 1;
    for (const dx of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + dx * 0.4, sy - 5, sx + dx, sy - 8 - hash2(k, dx, 3) * 4); ctx.stroke(); }
  }
  // chain-link fence along the lot's front
  onFaceY(ctx, w + 2, h - 0.04, (c) => {
    const wpx = (x1 - w - 2) * 32;
    c.save(); c.beginPath(); c.rect(0, -34, wpx, 34); c.clip();
    c.strokeStyle = 'rgba(200,205,215,0.28)'; c.lineWidth = 0.6;
    c.beginPath();
    for (let x = -34; x < wpx; x += 7) { c.moveTo(x, 0); c.lineTo(x + 34, -34); c.moveTo(x, -34); c.lineTo(x + 34, 0); }
    c.stroke(); c.restore();
    c.strokeStyle = '#8a8f9a'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, -34); c.lineTo(wpx, -34);
    for (let x = 0; x <= wpx; x += 64) { c.moveTo(Math.min(x, wpx - 1), 0); c.lineTo(Math.min(x, wpx - 1), -36); }
    c.stroke();
  });
}

// ───────────────────────── the bar's shell ─────────────────────────

function floorTile(ctx, id, x, y, seed) {
  const h1 = hash2(x, y, seed);
  if (id === 'checker') {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) diamond(ctx, x + i / 2, y + j / 2, 0.5, 0.5, (i + j) % 2 ? '#26262e' : '#e6dfcc');
    return;
  }
  if (id === 'wood') {
    for (let k = 0; k < 4; k++) {
      const hk = hash2(x * 4 + k, y, seed);
      diamond(ctx, x, y + k / 4, 1, 0.25, ['#8a5a34', '#7d5230', '#94633a', '#855734'][Math.floor(hk * 4)], 0, 'rgba(40,20,8,0.35)');
      const jx = x + 0.15 + hk * 0.7; const a = P(jx, y + k / 4), b = P(jx, y + k / 4 + 0.25);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = 'rgba(40,20,8,0.35)'; ctx.lineWidth = 0.6; ctx.stroke();
    }
    return;
  }
  if (id === 'marble') {
    diamond(ctx, x, y, 1, 1, (x + y) % 2 ? '#ece7df' : '#dedad2', 0, '#c9a84a');
    ctx.strokeStyle = 'rgba(120,120,135,0.3)'; ctx.lineWidth = 0.7;
    const a = P(x + 0.1 + h1 * 0.3, y + 0.1), b = P(x + 0.5, y + 0.4 + h1 * 0.2), c = P(x + 0.9 - h1 * 0.3, y + 0.9);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]); ctx.stroke();
    return;
  }
  diamond(ctx, x, y, 1, 1, ['#727277', '#6c6c72', '#77777b', '#69696e', '#74747a'][Math.floor(h1 * 5)], 0, 'rgba(0,0,0,0.12)');
  if (h1 > 0.72) {
    const a = P(x + 0.1, y + 0.2 + h1 * 0.3), b = P(x + 0.45, y + 0.55), c = P(x + 0.6, y + 0.3), d = P(x + 0.95, y + 0.7 - h1 * 0.3);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
    ctx.strokeStyle = 'rgba(20,20,24,0.45)'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  if (h1 < 0.18) ell(ctx, x + 0.3 + h1 * 2, y + 0.6, 0, 0.16, 'rgba(50,46,40,0.25)');
}

export function drawFloor(ctx, g, sc) {
  const { w, h, grime } = g.room;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      floorTile(ctx, g.floor, x, y, sc.seed);
      const gr = grime[y * w + x];
      if (gr > 0.03) {
        diamond(ctx, x, y, 1, 1, `rgba(58,48,20,${Math.min(0.6, gr * 0.62)})`);
        const nb = Math.floor(gr * 5);
        for (let k = 0; k < nb; k++) {
          ell(ctx, x + 0.2 + hash2(x * 7 + k, y, 41) * 0.6, y + 0.2 + hash2(x, y * 7 + k, 43) * 0.6, 0, 0.07 + hash2(x + k, y + k, 47) * 0.12, 'rgba(34,28,10,0.38)');
        }
      }
    }
  }
  if (g.problems.sticky) {
    const [sx, sy] = P(sc.shoe.x, sc.shoe.y);
    ctx.fillStyle = 'rgba(200,190,120,0.18)'; ctx.beginPath(); ctx.ellipse(sx, sy, 15, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a2f2a'; ctx.beginPath(); ctx.ellipse(sx, sy - 2, 6, 3, -0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a1f1c'; ctx.fillRect(sx - 6, sy - 6, 5, 4);
    ctx.fillStyle = '#e8e0c8'; ctx.fillRect(sx - 1, sy - 3.4, 4, 1);
  }
}

function wallFinish(c, id, wpx, face, seed, problems) {
  const H = WALL_H;
  const hs = (a, b) => hash2(a + face * 100, b, seed);
  if (id === 'brick') {
    c.fillStyle = '#7d4334'; c.fillRect(0, -H, wpx, H);
    for (let r = 0; r * 8 < H; r++) {
      for (let k = -1; k * 18 < wpx; k++) {
        const hh = hs(k, r);
        if (hh > 0.7) { c.fillStyle = hh > 0.86 ? '#8f5140' : '#6b3729'; c.fillRect(Math.max(0, k * 18 + (r % 2) * 9), -H + r * 8, Math.min(18, wpx - k * 18 - (r % 2) * 9), 8); }
      }
    }
    c.strokeStyle = 'rgba(40,20,14,0.55)'; c.lineWidth = 0.7;
    c.beginPath();
    for (let r = 0; r * 8 <= H; r++) { c.moveTo(0, -H + r * 8); c.lineTo(wpx, -H + r * 8); for (let x = (r % 2) * 9; x < wpx; x += 18) { c.moveTo(x, -H + r * 8); c.lineTo(x, Math.min(0, -H + r * 8 + 8)); } }
    c.stroke();
  } else if (id === 'panel') {
    c.fillStyle = '#2f4a3f'; c.fillRect(0, -H, wpx, H);
    c.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = -H + 8; y < -48; y += 12) for (let x = ((y / 12) & 1) * 8 + 4; x < wpx; x += 16) { c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x + 3, y); c.lineTo(x, y + 3); c.lineTo(x - 3, y); c.fill(); }
    c.fillStyle = '#6b4426'; c.fillRect(0, -44, wpx, 44);
    c.strokeStyle = 'rgba(30,15,5,0.5)'; c.lineWidth = 1;
    c.beginPath(); for (let x = 0; x <= wpx; x += 16) { c.moveTo(x, -44); c.lineTo(x, 0); } c.stroke();
    c.fillStyle = '#8a5a34'; c.fillRect(0, -47, wpx, 4);
    c.fillStyle = '#4a2f1a'; c.fillRect(0, -5, wpx, 5);
  } else if (id === 'deco') {
    c.fillStyle = '#1f5a5a'; c.fillRect(0, -H, wpx, H);
    c.strokeStyle = 'rgba(216,178,74,0.75)'; c.lineWidth = 1;
    for (let x = 16; x < wpx + 16; x += 32) {
      for (const r of [8, 14, 20]) { c.beginPath(); c.arc(x, -30, r, Math.PI, 0); c.stroke(); }
      c.beginPath(); c.moveTo(x - 16, -30); c.lineTo(x - 16, -H + 8); c.stroke();
      c.beginPath(); c.moveTo(x, -50); c.lineTo(x, -H + 14); c.stroke();
    }
    c.fillStyle = '#d8b24a'; c.fillRect(0, -H, wpx, 4); c.fillRect(0, -30, wpx, 1.5);
    c.fillStyle = '#17383a'; c.fillRect(0, -28, wpx, 28);
    c.fillStyle = '#d8b24a'; c.fillRect(0, -4, wpx, 1.5);
  } else {
    c.fillStyle = '#8f8d72'; c.fillRect(0, -H, wpx, H);
    c.fillStyle = '#5c6956'; c.fillRect(0, -34, wpx, 34);
    c.fillStyle = '#4a5546'; c.fillRect(0, -36, wpx, 2.5);
    for (let k = 0; k < wpx / 30; k++) {
      const x = hs(k, 1) * wpx, y = -H + hs(k, 2) * (H - 20);
      c.fillStyle = `rgba(70,60,30,${0.1 + hs(k, 3) * 0.16})`;
      c.beginPath(); c.ellipse(x, y, 8 + hs(k, 4) * 14, 5 + hs(k, 5) * 12, hs(k, 6) * 3, 0, TAU); c.fill();
      if (hs(k, 7) > 0.5) { c.fillStyle = 'rgba(60,50,24,0.16)'; c.fillRect(x - 2, -H, 4 + hs(k, 8) * 5, 14 + hs(k, 9) * 40); }
    }
    c.strokeStyle = 'rgba(30,30,20,0.45)'; c.lineWidth = 0.7;
    for (let k = 0; k < wpx / 90; k++) {
      let x = hs(k, 11) * wpx, y = -H;
      c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += (hs(k, 12 + s) - 0.5) * 12; y += 5 + hs(k, 20 + s) * 9; c.lineTo(x, y); }
      c.stroke();
    }
  }
  if (problems.flicker) { c.fillStyle = 'rgba(0,0,0,0.05)'; c.fillRect(0, -H, wpx, H); }
  const gr = c.createLinearGradient(0, -H, 0, 0);
  gr.addColorStop(0, 'rgba(0,0,0,0.22)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)');
  c.fillStyle = gr; c.fillRect(0, -H, wpx, H);
}

export function drawBackWalls(ctx, g, sc, env) {
  const { w, h } = g.room;
  const H = WALL_H, T = 0.2;
  const cap = { plaster: '#6a6957', brick: '#5a2f24', panel: '#3a2616', deco: '#d8b24a' }[g.wall] || '#6a6957';
  onFaceY(ctx, 0, 0, (c) => wallFinish(c, g.wall, w * 32, 0, sc.seed, g.problems));
  onFaceX(ctx, 0, h, (c) => { wallFinish(c, g.wall, h * 32, 1, sc.seed, g.problems); c.fillStyle = 'rgba(0,0,10,0.16)'; c.fillRect(0, -H, h * 32, H); });
  poly(ctx, [P(-T, -T, H), P(w, -T, H), P(w, 0, H), P(0, 0, H), P(0, h, H), P(-T, h, H)], cap);
  poly(ctx, [P(w, -T), P(w, 0), P(w, 0, H), P(w, -T, H)], shade(cap, -0.4));
  poly(ctx, [P(-T, h), P(0, h), P(0, h, H), P(-T, h, H)], shade(cap, -0.25));
  const [cx, cy] = P(0, 0);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - H); ctx.stroke();
  for (const wi of g.wallItems) {
    const def = ITEMS[wi.type];
    if (wi.wall === 'N') onFaceY(ctx, wi.pos + 0.5, 0, (c) => drawWallItem(c, def, wi, env));
    else onFaceX(ctx, 0, wi.pos + 0.5, (c) => drawWallItem(c, def, wi, env));
  }
  if (g.problems.smell) {
    ctx.strokeStyle = 'rgba(140,190,70,0.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const u = (env.t * 0.25 + k / 3) % 1;
      const [sx, sy] = P(sc.smell.x + (k - 1) * 0.22, sc.smell.y, 6 + u * 46);
      ctx.globalAlpha = Math.sin(u * Math.PI);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.bezierCurveTo(sx + 5, sy - 5, sx - 5, sy - 10, sx, sy - 15); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (g.problems.rats) {
    const ph = (env.t * 0.11 + sc.rat) % 1;
    if (ph < 0.5) {
      const u = ph * 2, rx = u * w, [sx, sy] = P(rx, 0.12);
      ctx.fillStyle = '#3a3438';
      ctx.beginPath(); ctx.ellipse(sx, sy - 3, 5, 2.8, 0.45, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 4.5, sy - 1.6, 2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a6a70'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(sx - 4.5, sy - 4.5); ctx.quadraticCurveTo(sx - 9, sy - 9 + Math.sin(env.t * 9) * 1.5, sx - 12, sy - 6.5); ctx.stroke();
    }
  }
}

/** Rooftop sign, standing on top of the back wall. */
export function drawSign(ctx, g, env) {
  const { w } = g.room;
  const name = g.sign === 'flicker' ? 'BAR' : g.barName.toUpperCase();
  onFaceY(ctx, 0, 0, (c) => {
    const full = w * 32;
    const fs0 = g.sign === 'flicker' ? 24 : g.sign === 'marquee' ? 22 : 24;
    let fs = fs0;
    c.font = `${fs}px ${FONT}`;
    while (c.measureText(name).width > full - 60 && fs > 9) { fs--; c.font = `${fs}px ${FONT}`; }
    const tw = c.measureText(name).width;
    const bw = tw + (g.sign === 'marquee' ? 44 : 26), bh = fs + (g.sign === 'marquee' ? 22 : 12);
    const x0 = full / 2 - bw / 2, y0 = -bh - 9;
    c.strokeStyle = '#1a1a20'; c.lineWidth = 2;
    c.beginPath();
    for (const px of [x0 + 10, x0 + bw - 10]) { c.moveTo(px, 0); c.lineTo(px, -10); c.moveTo(px - 7, 0); c.lineTo(px + 6, -10); }
    c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const cy = y0 + bh / 2 + 1;
    if (g.sign === 'flicker') {
      c.fillStyle = '#2a211e'; c.fillRect(x0, y0, bw, bh);
      c.strokeStyle = '#4a3a30'; c.lineWidth = 2; c.strokeRect(x0, y0, bw, bh);
      c.fillStyle = 'rgba(140,70,30,0.35)'; c.fillRect(x0 + 3, y0 + bh - 7, bw * 0.4, 4);
      let lx = full / 2 - tw / 2;
      c.textAlign = 'left';
      for (let k = 0; k < name.length; k++) {
        const ch = name[k], cw = c.measureText(ch).width;
        const dead = k === 1;
        const fl = dead ? (env.night && Math.sin(env.t * 23) > 0.93 && Math.sin(env.t * 2.1) > 0.5) : !(Math.sin(env.t * 31 + k * 9) > 0.96);
        if (fl) {
          c.shadowColor = '#ff4a3a'; c.shadowBlur = env.night ? 12 : 3;
          c.fillStyle = dead ? '#b84a3a' : '#ff6a4a';
        } else { c.shadowBlur = 0; c.fillStyle = '#4a2a26'; }
        c.fillText(ch, lx, cy);
        lx += cw;
      }
      c.shadowBlur = 0;
    } else if (g.sign === 'neon') {
      c.fillStyle = 'rgba(20,16,30,0.85)'; c.fillRect(x0, y0, bw, bh);
      c.shadowColor = '#ff5fa2'; c.shadowBlur = env.night ? 14 : 4;
      c.strokeStyle = '#56e0ff'; c.lineWidth = 1.6; c.strokeRect(x0 + 3, y0 + 3, bw - 6, bh - 6);
      c.fillStyle = env.night ? '#ffd0e4' : '#ff7ab4';
      c.fillText(name, full / 2, cy);
      c.shadowBlur = 0;
      c.strokeStyle = '#ff5fa2'; c.lineWidth = 1; c.strokeText(name, full / 2, cy);
    } else {
      c.fillStyle = '#7a1f1f'; c.fillRect(x0, y0, bw, bh);
      c.fillStyle = '#f6eed6'; c.fillRect(x0 + 8, y0 + 8, bw - 16, bh - 16);
      c.fillStyle = '#b8322a'; c.fillText(name, full / 2, cy);
      const per = 2 * (bw + bh) - 16, nb = Math.floor(per / 9);
      for (let k = 0; k < nb; k++) {
        let d = (k / nb) * per, bx, by;
        const iw = bw - 8, ih = bh - 8;
        if (d < iw) { bx = x0 + 4 + d; by = y0 + 4; } else if ((d -= iw) < ih) { bx = x0 + 4 + iw; by = y0 + 4 + d; } else if ((d -= ih) < iw) { bx = x0 + 4 + iw - d; by = y0 + 4 + ih; } else { d -= iw; bx = x0 + 4; by = y0 + 4 + ih - d; }
        const on = (k + Math.floor(env.t * 6)) % 3 === 0;
        c.shadowColor = '#ffe36a'; c.shadowBlur = on && env.night ? 7 : 0;
        c.fillStyle = on ? '#fff6b0' : '#c9a23a';
        c.beginPath(); c.arc(bx, by, 2.1, 0, TAU); c.fill();
      }
      c.shadowBlur = 0;
    }
  }, WALL_H);
}

/** The cut-away front and side walls, the door frame, and the front window. */
export function drawStubs(ctx, g, sc, env) {
  const { w, h, doorX } = g.room;
  const S = 13, T = 0.18;
  const col = { plaster: '#77755f', brick: '#6b3a2e', panel: '#5a3a22', deco: '#1f4a4a' }[g.wall] || '#77755f';
  box(ctx, w, -0.2, 0, T, h + 0.2 + T, S, col);
  if (doorX > 0) box(ctx, -0.2, h, 0, doorX + 0.2, T, S, col);
  if (doorX < w - 1) box(ctx, doorX + 1, h, 0, w - doorX - 1, T, S, col);
  // window in the front wall
  const wx = sc.winX;
  onFaceY(ctx, wx, h + T, (c) => {
    c.fillStyle = 'rgba(170,210,235,0.13)'; c.fillRect(2, -46, 60, 46 - S);
    c.strokeStyle = '#3a2f28'; c.lineWidth = 2.2; c.strokeRect(2, -46, 60, 46 - S);
    if (g.problems.window) {
      c.fillStyle = 'rgba(138,104,64,0.72)';
      c.save(); c.translate(32, -30); c.rotate(-0.09); c.fillRect(-34, -5, 68, 9); c.restore();
      c.save(); c.translate(32, -20); c.rotate(0.07); c.fillRect(-34, -4, 68, 8); c.restore();
      c.save(); c.translate(32, -38); c.rotate(0.03); c.fillRect(-33, -3, 66, 7); c.restore();
      c.fillStyle = '#2a2420'; for (const [nx, ny] of [[4, -30], [59, -33], [5, -21], [58, -18], [6, -39], [58, -38]]) c.fillRect(nx, ny, 1.6, 1.6);
    } else {
      c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(10, -18); c.lineTo(22, -42); c.moveTo(18, -18); c.lineTo(27, -36); c.stroke();
      c.beginPath(); c.moveTo(32, -46); c.lineTo(32, -S); c.strokeStyle = '#3a2f28'; c.lineWidth = 1.4; c.stroke();
    }
  });
  // door frame + lintel with the OPEN sign
  box(ctx, doorX - 0.07, h, 0, 0.1, T, 64, '#3a2a20');
  box(ctx, doorX + 0.97, h, 0, 0.1, T, 64, '#3a2a20');
  box(ctx, doorX - 0.07, h, 64, 1.14, T, 8, '#4a3526');
  onFaceY(ctx, doorX, h + T, (c) => {
    const open = env.night;
    c.fillStyle = '#15131c'; c.fillRect(5, -7.2, 22, 6.6);
    c.font = `6px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (open) { c.shadowColor = '#7dff9a'; c.shadowBlur = 5; }
    c.fillStyle = open ? '#9dffb4' : '#7a4a44';
    c.fillText(open ? 'OPEN' : 'SHUT', 16, -3.6);
    c.shadowBlur = 0;
  }, 64);
}

// ───────────────────────── street props (depth sorted with actors) ─────────────────────────

function drawCar(ctx, x, y, col, env, dirX = 1) {
  ell(ctx, x + 1.15, y + 0.55, 0, 0.8, 'rgba(0,0,0,0.25)');
  box(ctx, x, y, 5, 2.3, 1.0, 10, col);
  box(ctx, x + 0.5, y + 0.07, 15, 1.25, 0.86, 9, shade(col, -0.12));
  onFaceY(ctx, x + 0.5, y + 0.93, (c) => { c.fillStyle = env.night ? '#1a2230' : '#9fc0d4'; c.fillRect(2.5, -8, 16, 6.5); c.fillRect(21, -8, 16, 6.5); }, 15);
  onFaceX(ctx, x + 1.75, y + 0.93, (c) => { c.fillStyle = env.night ? '#1a2230' : '#b4d0e0'; c.fillRect(2.5, -8, 22.5, 6.5); }, 15);
  for (const wx of [x + 0.45, x + 1.85]) {
    const [sx, sy] = P(wx, y + 1.0, 4);
    ctx.fillStyle = '#121216'; ctx.beginPath(); ctx.ellipse(sx, sy, 5.2, 5.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a8f9a'; ctx.beginPath(); ctx.arc(sx, sy, 2, 0, TAU); ctx.fill();
  }
  onFaceX(ctx, x + 2.3, y + 1.0, (c) => {
    c.fillStyle = dirX > 0 ? (env.night ? '#fff6c0' : '#e8e4d0') : '#c0392b';
    if (env.night) { c.shadowColor = c.fillStyle; c.shadowBlur = 8; }
    c.fillRect(2, -6, 6, 3.4); c.fillRect(24, -6, 6, 3.4);
    c.shadowBlur = 0;
  }, 5);
}

function drawLamp(ctx, sc, env) {
  const x = sc.lampX, y = sc.h + 1.72;
  const [sx, sy] = P(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(sx, sy, 6, 3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#23262c'; ctx.fillRect(sx - 2.6, sy - 9, 5.2, 9); ctx.fillRect(sx - 1.4, sy - 102, 2.8, 100);
  ctx.strokeStyle = '#23262c'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy - 100); ctx.quadraticCurveTo(sx - 1, sy - 112, sx - 18, sy - 108); ctx.stroke();
  const on = env.night && !(Math.sin(env.t * 0.37 + 2) > 0.985);
  if (on) { ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 16; }
  ctx.fillStyle = on ? '#fff0c2' : '#8a8a80';
  ctx.beginPath(); ctx.ellipse(sx - 19, sy - 106, 6.5, 3.2, -0.2, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;
  if (on) {
    const gr = ctx.createLinearGradient(0, sy - 104, 0, sy + 14);
    gr.addColorStop(0, 'rgba(255,225,150,0.2)'); gr.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(sx - 24, sy - 104); ctx.lineTo(sx - 14, sy - 104); ctx.lineTo(sx + 26, sy + 14); ctx.lineTo(sx - 64, sy + 14); ctx.fill();
  }
}

function drawPigeon(ctx, x, y, t, seed) {
  const [sx, sy] = P(x, y);
  const peck = Math.sin(t * 3 + seed * 5) > 0.55 ? 3 : 0;
  const flip = hash2(seed, 2, 9) > 0.5 ? -1 : 1;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#c9743a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-1, -1); ctx.lineTo(-1, -4); ctx.moveTo(1.5, -1); ctx.lineTo(1.5, -4); ctx.stroke();
  ctx.fillStyle = '#8a8f9c'; ctx.beginPath(); ctx.ellipse(0, -6, 5.4, 3.6, -0.25, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6a6f7c'; ctx.beginPath(); ctx.moveTo(-4, -7.5); ctx.lineTo(-9, -5); ctx.lineTo(-3, -4.5); ctx.fill();
  ctx.fillStyle = '#5c8a7a'; ctx.beginPath(); ctx.arc(4.2, -9.2 + peck, 2.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.moveTo(6.2, -9.4 + peck); ctx.lineTo(8.8, -8.6 + peck); ctx.lineTo(6.2, -8 + peck); ctx.fill();
  ctx.fillStyle = '#111'; ctx.fillRect(4.6, -10 + peck, 1, 1);
  ctx.restore();
}

/** Depth-sorted things that live on the street. Returns [{ k, f }]. */
export function streetProps(sc, g, env) {
  const { h, doorX } = sc;
  const { x0, x1 } = sc.slab;
  const out = [];
  out.push({ k: sc.lampX + h + 1.72, f: (ctx) => drawLamp(ctx, sc, env) });
  out.push({ k: sc.hydrantX + h + 1.6, f: (ctx) => {
    const x = sc.hydrantX, y = h + 1.6;
    ell(ctx, x, y, 0, 0.12, 'rgba(0,0,0,0.25)');
    cyl(ctx, x, y, 0, 0.09, 10, '#c0392b');
    cyl(ctx, x, y, 10, 0.06, 3, '#d9534a');
    const [sx, sy] = P(x, y, 6); ctx.fillStyle = '#a02a20'; ctx.fillRect(sx - 6.5, sy - 1.5, 13, 3);
  } });
  out.push({ k: doorX + 0.99 + h + 0.6, f: (ctx) => {
    box(ctx, doorX + 0.98, h + 0.18, 0, 0.07, 0.78, 58, '#5a3a26');
    onFaceX(ctx, doorX + 1.05, h + 0.96, (c) => {
      c.fillStyle = env.night ? 'rgba(255,214,150,0.5)' : 'rgba(170,200,220,0.5)'; c.fillRect(5, -52, 15, 20);
      c.strokeStyle = '#2a1a10'; c.lineWidth = 1; c.strokeRect(5, -52, 15, 20); c.strokeRect(5, -27, 15, 22);
      c.fillStyle = '#d8b24a'; c.fillRect(2, -30, 2.4, 5);
    });
  } });
  const nx = doorX + 1.9 < sc.w ? doorX + 1.9 : doorX - 1.4;
  out.push({ k: nx + h + 0.3, f: (ctx) => {
    box(ctx, nx, h + 0.22, 0, 0.42, 0.36, 22, '#2a5a9a');
    onFaceY(ctx, nx, h + 0.58, (c) => { c.fillStyle = '#e8e4d0'; c.fillRect(2, -19, 9.5, 8); c.fillStyle = '#222'; c.fillRect(3, -17.5, 7.5, 1.2); c.fillRect(3, -15, 5, 0.9); });
  } });
  out.push({ k: sc.car.x + 1.2 + h + 2.9, f: (ctx) => drawCar(ctx, sc.car.x, h + 2.32, sc.car.col, env, 1) });
  // passing traffic on the far lane
  const period = env.night ? 17 : 31;
  const lap = Math.floor(env.t / period), ph = (env.t % period) / period;
  if (ph < 0.42) {
    const dir = hash2(lap, 1, sc.seed) > 0.5 ? 1 : -1;
    const u = ph / 0.42, span = x1 - x0 - 2.6;
    const cx = dir > 0 ? x0 + 0.1 + u * span : x1 - 2.4 - u * span;
    const col = ['#e8c23a', '#d9d9de', '#3a5a8a', '#8a3a3a'][Math.floor(hash2(lap, 2, sc.seed) * 4)];
    const edge = Math.min(u, 1 - u) * 10;
    out.push({ k: cx + 1.2 + h + 5, f: (ctx) => { ctx.globalAlpha = Math.min(1, edge); drawCar(ctx, cx, h + 4.5, col, env, dir); ctx.globalAlpha = 1; }, car: { x: cx + (dir > 0 ? 2.3 : 0), y: h + 5, dir } });
  }
  if (!env.night) {
    for (let k = 0; k < 3; k++) {
      const px = doorX - 3 + k * 2.7 + hash2(k, 5, sc.seed) * 1.2, py = h + 0.5 + hash2(k, 6, sc.seed) * 1.2;
      out.push({ k: px + py, f: (ctx) => drawPigeon(ctx, px, py, env.t, k + 1) });
    }
  }
  return out;
}
