// Street level: the sidewalk and road out front, the alley and vacant lot
// beside the bar, and the props that live out there (lamp, cars, the tree
// with a bag in it). The ground is static and gets cached by the renderer;
// props are depth-sorted with the people walking past. In pixel mode the
// renderer bakes both into sprites, so a prop's painter reads only the env it
// is handed and leaves smoke and steam to a separate, soft pass.

import { P, box, cyl, ell, poly, shade, onFaceX, onFaceY, onGround } from './iso.js';
import { hash2 } from './rng.js';
import { texRect, soft } from './tex.js';
import { ROAD, FONT } from './scenedata.js';

const TAU = Math.PI * 2;
const U = 32;

/** Shadow of something `hgt` px tall standing at (x,y). Long by day, a puddle of dark by night. */
export function castShadow(c, env, x, y, r, hgt) {
  onGround(c, (q) => {
    const L = env.night ? 0 : (hgt / 32) * 1.1;
    q.beginPath();
    if (L <= 0) { q.arc(x * U, y * U, r * U * 1.15, 0, TAU); q.fill(); return; }
    q.lineCap = 'round'; q.lineWidth = r * U * 2;
    q.moveTo(x * U, y * U); q.lineTo((x + L) * U, (y - L * 0.26) * U); q.stroke();
  });
}

/** Shadow of a box-shaped thing. */
function castBox(c, env, x, y, w, d, hgt) {
  onGround(c, (q) => {
    const L = env.night ? 0.06 : (hgt / 32) * 1.1, sx = L * U, sy = -L * 0.26 * U;
    const X = x * U, Y = y * U, W = w * U, D = d * U;
    q.beginPath();
    q.moveTo(X, Y + D); q.lineTo(X + W, Y + D); q.lineTo(X + W + sx, Y + D + sy); q.lineTo(X + W + sx, Y + sy); q.lineTo(X + sx, Y + sy); q.lineTo(X, Y);
    q.closePath(); q.fill();
  });
}

// ───────────────────────── ground ─────────────────────────

export function drawStreet(ctx, sc, g, env) {
  const { w, h } = sc;
  const { x0, x1 } = sc.slab;
  const wet = env.wet;
  const roadY = h + 2.16, roadD = ROAD - 2.16 - 0.5;
  onGround(ctx, (c) => {
    // alley + vacant lot beside the bar
    c.fillStyle = '#383840'; c.fillRect(w * U, 0, 2 * U, h * U);
    c.fillStyle = '#62553f'; c.fillRect((w + 2) * U, 0, (x1 - w - 2) * U, h * U);
    for (let k = 0; k < 26; k++) {
      const lx = w + 2.3 + hash2(k, 1, sc.seed) * (x1 - w - 2.8), ly = 0.3 + hash2(k, 2, sc.seed) * (h - 0.7);
      soft(c, k % 3 ? '#5c7c38' : '#40382a', lx * U, ly * U, (10 + hash2(k, 3, sc.seed) * 22), (10 + hash2(k, 4, sc.seed) * 22), 0.5);
    }
    texRect(c, 'blotch', w * U, 0, (x1 - w) * U, h * U, 1);
    texRect(c, 'speckle', w * U, 0, (x1 - w) * U, h * U, 1);
    // drain and damp in the alley
    soft(c, '#14141c', (w + 1) * U, h * 0.55 * U, 30, 40, 0.5);
    c.fillStyle = '#17171c'; c.fillRect((w + 0.8) * U, (h * 0.55 - 0.2) * U, 12, 12);
    c.fillStyle = '#4a4a54'; for (let k = 0; k < 4; k++) c.fillRect((w + 0.8) * U + 1 + k * 3, (h * 0.55 - 0.2) * U + 1, 1.2, 10);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(w * U, 0, 2 * U, 5);
    for (let k = 0; k < 9; k++) {
      c.fillStyle = ['#d8d2c0', '#c9b58a', '#9ab0c0'][k % 3];
      c.save(); c.translate((w + 0.2 + hash2(k, 5, sc.seed) * 1.6) * U, (0.3 + hash2(k, 6, sc.seed) * (h - 0.6)) * U); c.rotate(hash2(k, 7, sc.seed) * 3); c.fillRect(-2, -1.5, 4, 3); c.restore();
    }

    // sidewalk slabs
    for (let x = x0; x < x1; x++) {
      for (let y = 0; y < 2; y++) {
        const hh = hash2(x, y, sc.seed);
        c.fillStyle = ['#a9a8a0', '#a2a199', '#afaea6', '#9c9b94', '#a6a59c'][Math.floor(hh * 5)];
        c.fillRect(x * U, (h + y) * U, U, U);
        if (hh > 0.86) { c.fillStyle = 'rgba(70,66,60,0.25)'; c.fillRect(x * U, (h + y) * U, U, U); }
      }
    }
    texRect(c, 'blotch', x0 * U, h * U, (x1 - x0) * U, 2 * U, 1);
    texRect(c, 'grit', x0 * U, h * U, (x1 - x0) * U, 2 * U, 1);
    c.fillStyle = 'rgba(30,28,26,0.34)';
    for (let x = x0; x <= x1; x++) c.fillRect(x * U - 0.5, h * U, 1, 2 * U);
    c.fillRect(x0 * U, (h + 1) * U - 0.5, (x1 - x0) * U, 1);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    for (let x = x0; x < x1; x++) c.fillRect(x * U + 0.5, h * U, 0.9, 2 * U);
    c.fillRect(x0 * U, (h + 1) * U + 0.5, (x1 - x0) * U, 0.9);
    c.strokeStyle = 'rgba(30,26,24,0.5)'; c.lineWidth = 0.7; c.lineJoin = 'round';
    for (let x = x0; x < x1; x++) {
      for (let y = 0; y < 2; y++) {
        const hh = hash2(x, y, sc.seed);
        const X = x * U, Y = (h + y) * U;
        if (hh > 0.88) { c.beginPath(); c.moveTo(X + 3, Y + 9); c.lineTo(X + 13, Y + 15); c.lineTo(X + 17, Y + 11); c.lineTo(X + 29, Y + 19); c.stroke(); }
        if (hh < 0.34) { c.fillStyle = hh < 0.1 ? 'rgba(200,120,140,0.5)' : 'rgba(30,30,34,0.5)'; c.beginPath(); c.arc(X + 6 + hh * 60, Y + 8 + hh * 50, 1.3, 0, TAU); c.fill(); }
        if (hh > 0.5 && hh < 0.62) soft(c, '#2a2620', X + 16, Y + 16, 16, 12, 0.3);
      }
    }
    // dirt at the foot of the walls
    const ao = c.createLinearGradient(0, h * U, 0, h * U + 14);
    ao.addColorStop(0, 'rgba(10,8,20,0.42)'); ao.addColorStop(1, 'rgba(10,8,20,0)');
    c.fillStyle = ao; c.fillRect(x0 * U, h * U, (w + 0.2 - x0) * U, 14);
    // cellar hatch outside the shops
    c.fillStyle = '#4c4e58'; c.fillRect(-3.3 * U, (h + 0.18) * U, 26, 20);
    c.fillStyle = 'rgba(255,255,255,0.14)'; for (let k = 0; k < 5; k++) c.fillRect(-3.3 * U + 2 + k * 5, (h + 0.18) * U + 2, 2.4, 16);
    c.strokeStyle = '#2a2b33'; c.lineWidth = 1; c.strokeRect(-3.3 * U, (h + 0.18) * U, 26, 20); c.beginPath(); c.moveTo(-3.3 * U + 13, (h + 0.18) * U); c.lineTo(-3.3 * U + 13, (h + 0.18) * U + 20); c.stroke();
    // hopscotch somebody chalked and abandoned
    c.strokeStyle = 'rgba(250,244,230,0.5)'; c.lineWidth = 1.1;
    const hx = -7.7 * U, hy = (h + 0.55) * U;
    for (let k = 0; k < 5; k++) { if (k % 2) { c.strokeRect(hx + k * 9, hy - 4.5, 9, 9); c.strokeRect(hx + k * 9, hy + 4.5, 9, 9); } else c.strokeRect(hx + k * 9, hy, 9, 9); }
    c.beginPath(); c.arc(hx + 51, hy + 4.5, 6, -Math.PI / 2, Math.PI / 2); c.stroke();
    // tree pit
    c.fillStyle = '#4a3e30'; c.fillRect((sc.tree.x - 0.36) * U, (sc.tree.y - 0.36) * U, 0.72 * U, 0.72 * U);
    c.strokeStyle = 'rgba(30,26,22,0.6)'; c.strokeRect((sc.tree.x - 0.36) * U, (sc.tree.y - 0.36) * U, 0.72 * U, 0.72 * U);
    // doormat
    c.fillStyle = '#6e3c2a'; c.fillRect((sc.doorX + 0.14) * U, (h + 0.1) * U, 0.72 * U, 0.5 * U);
    c.fillStyle = 'rgba(0,0,0,0.22)'; for (let k = 0; k < 6; k++) c.fillRect((sc.doorX + 0.14) * U + 2 + k * 3.6, (h + 0.1) * U + 2, 1.2, 0.5 * U - 4);
    c.strokeStyle = '#3a2018'; c.lineWidth = 1; c.strokeRect((sc.doorX + 0.14) * U, (h + 0.1) * U, 0.72 * U, 0.5 * U);

    // road
    c.fillStyle = '#2e2f38'; c.fillRect(x0 * U, roadY * U, (x1 - x0) * U, roadD * U);
    for (let k = 0; k < 7; k++) {
      const px = x0 + 0.6 + hash2(k, 8, sc.seed) * (x1 - x0 - 3.4), py = roadY + 0.2 + hash2(k, 9, sc.seed) * (roadD - 1.2);
      const pw = 0.8 + hash2(k, 10, sc.seed) * 2, pd = 0.4 + hash2(k, 11, sc.seed) * 0.7;
      c.fillStyle = k % 2 ? 'rgba(18,18,24,0.5)' : 'rgba(70,70,80,0.3)'; c.fillRect(px * U, py * U, pw * U, pd * U);
      c.strokeStyle = 'rgba(10,10,14,0.4)'; c.lineWidth = 0.8; c.strokeRect(px * U, py * U, pw * U, pd * U);
    }
    texRect(c, 'blotch', x0 * U, roadY * U, (x1 - x0) * U, roadD * U, 1);
    texRect(c, 'speckle', x0 * U, roadY * U, (x1 - x0) * U, roadD * U, 1);
    // gutter grime
    const gut = c.createLinearGradient(0, roadY * U, 0, roadY * U + 16);
    gut.addColorStop(0, 'rgba(8,8,14,0.55)'); gut.addColorStop(1, 'rgba(8,8,14,0)');
    c.fillStyle = gut; c.fillRect(x0 * U, roadY * U, (x1 - x0) * U, 16);
    // tyre tracks
    c.strokeStyle = 'rgba(12,12,16,0.22)'; c.lineWidth = 5;
    for (const ly of [h + 3.05, h + 3.75, h + 4.7, h + 5.4]) { c.beginPath(); c.moveTo(x0 * U, ly * U); c.lineTo(x1 * U, ly * U); c.stroke(); }
    c.strokeStyle = 'rgba(8,8,12,0.4)'; c.lineWidth = 2.4;
    const skx = (sc.doorX - 4) * U;
    for (const dy of [0, 13]) { c.beginPath(); c.moveTo(skx, (h + 4.5) * U + dy); c.bezierCurveTo(skx + 60, (h + 4.5) * U + dy, skx + 90, (h + 4.9) * U + dy, skx + 130, (h + 5.3) * U + dy); c.stroke(); }
    // centre line, worn
    for (let x = x0 + 0.4, k = 0; x < x1 - 0.8; x += 1.8, k++) {
      c.fillStyle = `rgba(214,170,62,${0.5 + hash2(k, 14, sc.seed) * 0.4})`;
      c.fillRect(x * U, (h + 4.1) * U, 0.95 * U, 3);
    }
    c.fillStyle = 'rgba(230,230,224,0.4)'; c.fillRect(x0 * U, (h + ROAD - 0.72) * U, (x1 - x0) * U, 1.6);
    // parking bays
    c.fillStyle = 'rgba(230,230,224,0.5)';
    for (let x = Math.ceil(x0) + 0.2; x < x1 - 1; x += 2.9) { if (x > sc.cross.x0 - 0.5 && x < sc.cross.x1 + 0.6) continue; c.fillRect(x * U, roadY * U + 4, 1.6, 0.95 * U); }
    // crosswalk
    for (let y = roadY + 0.2; y < h + ROAD - 0.8; y += 0.56) {
      c.fillStyle = `rgba(232,232,226,${0.62 + hash2(Math.round(y * 9), 15, sc.seed) * 0.26})`;
      c.fillRect(sc.cross.x0 * U, y * U, (sc.cross.x1 - sc.cross.x0) * U, 0.3 * U);
    }
    texRect(c, 'speckle', sc.cross.x0 * U, roadY * U, (sc.cross.x1 - sc.cross.x0) * U, roadD * U, 0.9);
    // manhole
    const mx = sc.manhole.x * U, my = sc.manhole.y * U;
    c.fillStyle = '#1a1b20'; c.beginPath(); c.arc(mx, my, 11, 0, TAU); c.fill();
    c.fillStyle = '#3c3e48'; c.beginPath(); c.arc(mx, my, 9.4, 0, TAU); c.fill();
    c.strokeStyle = '#22232a'; c.lineWidth = 1;
    for (const r of [3, 6.4]) { c.beginPath(); c.arc(mx, my, r, 0, TAU); c.stroke(); }
    c.beginPath(); for (let a = 0; a < TAU; a += TAU / 8) { c.moveTo(mx + Math.cos(a) * 3, my + Math.sin(a) * 3); c.lineTo(mx + Math.cos(a) * 9.4, my + Math.sin(a) * 9.4); } c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(mx, my, 9.4, Math.PI, Math.PI * 1.6); c.stroke();
    // storm drain under the curb
    c.fillStyle = '#0d0d12'; c.fillRect((sc.doorX - 1.6) * U, roadY * U, 22, 5);
    // oil where the car sleeps
    soft(c, '#0c0c12', (sc.car.x + 1.2) * U, (h + 2.9) * U, 22, 12, 0.5);
    // far kerb
    c.fillStyle = '#9d9c95'; c.fillRect(x0 * U, (h + ROAD - 0.5) * U, (x1 - x0) * U, 0.5 * U);
    texRect(c, 'grit', x0 * U, (h + ROAD - 0.5) * U, (x1 - x0) * U, 0.5 * U, 1);
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x0 * U, (h + ROAD - 0.5) * U, (x1 - x0) * U, 1.6);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(x0 * U, (h + ROAD - 0.5) * U - 2, (x1 - x0) * U, 2);

    if (wet) {
      c.fillStyle = 'rgba(14,18,44,0.3)'; c.fillRect(x0 * U, h * U, (x1 - x0) * U, ROAD * U);
      for (let k = 0; k < 14; k++) {
        const px = x0 + 0.6 + hash2(k, 20, sc.seed) * (x1 - x0 - 1.4), py = h + 0.3 + hash2(k, 21, sc.seed) * (ROAD - 1.2);
        const r = 8 + hash2(k, 22, sc.seed) * 16;
        soft(c, '#0a0c1c', px * U, py * U, r * 1.5, r, 0.6);
        soft(c, '#9fb8e8', px * U - 2, py * U - 2, r, r * 0.6, 0.3);
      }
    }
  });

  // kerb, with the hydrant's stretch painted red
  box(ctx, x0, h + 2, 0, x1 - x0, 0.16, 3, '#c6c5bc');
  box(ctx, sc.hydrantX - 0.7, h + 2, 0, 1.4, 0.16, 3, '#b8463a');

  // ── alley junk (static, drawn back to front by hand) ──
  box(ctx, w + 0.5, 0.5, 2, 1.2, 0.9, 20, '#2f6b4a');
  box(ctx, w + 0.45, 0.42, 22, 1.3, 1.04, 3, '#255540');
  for (const [wx, wy] of [[w + 0.62, 1.42], [w + 1.58, 1.42]]) { const [sx, sy] = P(wx, wy); ctx.fillStyle = '#15151a'; ctx.beginPath(); ctx.ellipse(sx, sy - 1, 2.6, 3, 0, 0, TAU); ctx.fill(); }
  onFaceY(ctx, w + 0.5, 1.4, (c) => {
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(0, -9, 38.4, 1.2);
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.font = `7px ${FONT}`; c.textAlign = 'center'; c.fillText('NO', 19, -11);
    c.strokeStyle = '#ff5fa2'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(5, -4); c.bezierCurveTo(10, -9, 14, -1, 19, -5); c.stroke();
    c.fillStyle = 'rgba(120,60,20,0.4)'; c.fillRect(26, -20, 6, 14);
  });
  for (const [bx, by, r, col] of [[w + 0.5, 2.0, 0.26, '#1e1e26'], [w + 0.95, 2.25, 0.22, '#22242c'], [w + 1.5, 1.9, 0.2, '#1e1e26'], [w + 1.55, 2.5, 0.17, '#e8e4d8']]) {
    const [sx, sy] = P(bx, by);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sx + 2, sy, r * 46, r * 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sx, sy - r * 26, r * 44, r * 36, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx - 3, sy - r * 58); ctx.lineTo(sx, sy - r * 74); ctx.lineTo(sx + 3, sy - r * 58); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.ellipse(sx - r * 14, sy - r * 38, r * 14, r * 7, -0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(sx + r * 12, sy - r * 14, r * 22, r * 16, -0.3, 0, TAU); ctx.fill();
  }
  // pallet + boxes
  box(ctx, w + 1.05, h - 2.5, 0, 0.8, 0.7, 3, '#8a6a44');
  box(ctx, w + 1.15, h - 2.4, 3, 0.6, 0.5, 12, '#b08d5e');
  box(ctx, w + 1.25, h - 2.35, 15, 0.4, 0.38, 8, '#a37f52');
  onFaceY(ctx, w + 1.15, h - 1.9, (c) => { c.fillStyle = 'rgba(60,40,20,0.5)'; c.fillRect(8, -9, 4, 1); c.fillRect(6.5, -7, 7, 0.8); c.fillStyle = 'rgba(220,200,160,0.5)'; c.fillRect(0, -6.5, 19, 1.6); }, 3);
  { // cone
    const [sx, sy] = P(w + 0.6, h - 1.2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sx + 2, sy, 7, 3.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c96a20'; ctx.fillRect(sx - 6, sy - 2, 12, 2.4);
    const cg = ctx.createLinearGradient(sx - 5, 0, sx + 5, 0); cg.addColorStop(0, '#ff9a4a'); cg.addColorStop(1, '#c95a1a');
    poly(ctx, [[sx - 4.6, sy - 2], [sx + 4.6, sy - 2], [sx + 1.4, sy - 17], [sx - 1.4, sy - 17]], cg);
    ctx.fillStyle = '#f4f0e6'; poly(ctx, [[sx - 3.4, sy - 7], [sx + 3.4, sy - 7], [sx + 2.6, sy - 11], [sx - 2.6, sy - 11]], '#f4f0e6');
  }

  // ── the lot ──
  for (const [tx, ty] of [[w + 4.2, h - 1.6], [w + 4.55, h - 1.45], [w + 6.9, 0.9]]) {
    ell(ctx, tx + 0.06, ty + 0.04, 0, 0.3, 'rgba(0,0,0,0.3)');
    ell(ctx, tx, ty, 2, 0.27, '#141418'); ell(ctx, tx, ty, 6, 0.27, '#24242a'); ell(ctx, tx, ty, 6, 0.13, '#5a4e3c');
    ell(ctx, tx, ty, 6, 0.27, null, 'rgba(255,255,255,0.12)', 0.8);
  }
  // a mattress that has seen things
  box(ctx, w + 2.7, 1.5, 0, 1.5, 0.8, 5, '#b8ae98');
  onGround(ctx, (c) => { c.fillStyle = 'rgba(120,90,50,0.35)'; c.beginPath(); c.ellipse((w + 3.3) * U, 1.9 * U, 11, 7, 0.4, 0, TAU); c.fill(); c.strokeStyle = 'rgba(90,80,70,0.4)'; c.lineWidth = 0.7; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo((w + 2.7 + k * 0.3) * U, 1.5 * U); c.lineTo((w + 2.7 + k * 0.3) * U, 2.3 * U); c.stroke(); } }, 5);
  // shopping trolley, on its side, obviously
  {
    const [sx, sy] = P(sc.cart.x, sc.cart.y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(sx + 3, sy + 1, 15, 6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#aab0bc'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sx - 12, sy - 3); ctx.lineTo(sx + 9, sy + 4); ctx.lineTo(sx + 12, sy - 9); ctx.lineTo(sx - 8, sy - 15); ctx.closePath(); ctx.stroke();
    ctx.lineWidth = 0.5; ctx.beginPath();
    for (let k = 1; k < 5; k++) { ctx.moveTo(sx - 12 + k * 4.2, sy - 3 + k * 1.4); ctx.lineTo(sx - 8 + k * 4, sy - 15 + k * 1.2); }
    for (let k = 1; k < 3; k++) { ctx.moveTo(sx - 12 + k * 1.3, sy - 3 - k * 4); ctx.lineTo(sx + 9 + k, sy + 4 - k * 4.3); }
    ctx.stroke();
    ctx.fillStyle = '#1c1c22'; for (const [dx, dy] of [[-13, -2], [10, 5]]) { ctx.beginPath(); ctx.arc(sx + dx, sy + dy, 2, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx + 12, sy - 9); ctx.lineTo(sx + 16, sy - 12); ctx.stroke();
  }
  for (let k = 0; k < 16; k++) {
    const [sx, sy] = P(w + 2.4 + hash2(k, 31, sc.seed) * (x1 - w - 3), 0.6 + hash2(k, 32, sc.seed) * (h - 1));
    ctx.lineWidth = 1; ctx.lineCap = 'round';
    for (const dx of [-4, -1.5, 1.5, 4]) { ctx.strokeStyle = dx > 0 ? '#6c8c42' : '#4f6e30'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + dx * 0.4, sy - 5, sx + dx, sy - 7 - hash2(k, dx, 3) * 5); ctx.stroke(); }
    if (k % 5 === 0) { ctx.fillStyle = '#e8d44a'; ctx.beginPath(); ctx.arc(sx + 1, sy - 9, 1.5, 0, TAU); ctx.fill(); }
  }
  // chain-link fence along the lot's front
  onFaceY(ctx, w + 2, h - 0.04, (c) => {
    const wpx = (x1 - w - 2) * U;
    c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -34); c.lineTo(wpx - 30, -34); c.lineTo(wpx - 12, -16); c.lineTo(wpx, -20); c.lineTo(wpx, 0); c.clip();
    c.strokeStyle = 'rgba(205,210,222,0.34)'; c.lineWidth = 0.6;
    c.beginPath();
    for (let x = -34; x < wpx; x += 6) { c.moveTo(x, 0); c.lineTo(x + 34, -34); c.moveTo(x, -34); c.lineTo(x + 34, 0); }
    c.stroke(); c.restore();
    c.strokeStyle = '#8c919c'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, -34); c.lineTo(wpx - 30, -34);
    for (let x = 0; x <= wpx; x += 64) { c.moveTo(Math.min(x, wpx - 1), 0); c.lineTo(Math.min(x, wpx - 1), x > wpx - 40 ? -22 : -36); }
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, -34.8); c.lineTo(wpx - 30, -34.8); c.stroke();
    // the sign nobody obeys
    c.fillStyle = '#e8e4d8'; c.fillRect(70, -27, 26, 15); c.fillStyle = '#b8322a'; c.fillRect(70, -27, 26, 4.5);
    c.fillStyle = '#1c1a22'; c.font = `5px ${FONT}`; c.textAlign = 'center'; c.fillText('KEEP OUT', 83, -15);
  });
}

/** Is whoever lives in the dumpster looking out right now? */
export function eyesOpen(env) { return env.night && Math.sin(env.t * 0.8) > -0.3; }

/** Where those eyes are (world units), and the eyes themselves. */
export function eyesBox(sc) { const [ex, ey] = P(sc.w + 1.05, 0.5, 27.5); return [ex - 9, ey - 3, ex + 9, ey + 5]; }
export function drawEyes(ctx, sc) {
  const [ex, ey] = P(sc.w + 1.05, 0.5, 27.5);
  ctx.fillStyle = '#0a0a10'; ctx.fillRect(ex - 7, ey - 0.6, 14, 3.6);
  ctx.fillStyle = '#ffe36a'; ctx.fillRect(ex - 4, ey, 2.2, 2.2); ctx.fillRect(ex + 2, ey, 2.2, 2.2); // somebody lives in there
}

/** Animated odds and ends on the ground: rain rings, the dumpster's tenant (unless the caller draws the eyes). */
export function streetFx(ctx, sc, g, env, eyes = true) {
  const { h } = sc;
  const { x0, x1 } = sc.slab;
  if (env.weather === 'rain' || env.weather === 'storm') {
    for (let k = 0; k < 14; k++) {
      const px = x0 + 0.6 + hash2(k, 20, sc.seed) * (x1 - x0 - 1.4), py = h + 0.3 + hash2(k, 21, sc.seed) * (ROAD - 1.2);
      const ring = (env.t * 1.3 + k * 0.37) % 1;
      ell(ctx, px, py, 0, 0.05 + ring * 0.24, null, `rgba(214,228,255,${0.4 * (1 - ring)})`, 0.8);
    }
  }
  if (eyes && eyesOpen(env)) drawEyes(ctx, sc);
}

// ───────────────────────── props ─────────────────────────

function drawCar(ctx, x, y, col, env, dirX = 1, taxi = false) {
  const N = env.night;
  const glassA = N ? '#27324a' : '#b9d6e6', glassB = N ? '#0f1524' : '#5d7c94';
  // chassis shadow line + bumpers
  box(ctx, x - 0.05, y + 0.02, 3, 0.08, 0.96, 4, '#23252c');
  box(ctx, x, y, 3, 2.3, 1.0, 9.5, col);
  box(ctx, x + 2.29, y + 0.02, 3, 0.07, 0.96, 4, '#2a2c34');
  // cabin: tapered, with a raked windscreen
  const b0 = x + 0.42, b1 = x + 1.86, r0 = x + 0.64, r1 = x + 1.62, z0 = 12.5, z1 = 21.5;
  const side = [P(b0, y + 1, z0), P(b1, y + 1, z0), P(r1, y + 0.9, z1), P(r0, y + 0.9, z1)];
  poly(ctx, side, shade(col, -0.24));
  const gs = ctx.createLinearGradient(0, side[3][1], 0, side[1][1]);
  gs.addColorStop(0, glassA); gs.addColorStop(1, glassB);
  poly(ctx, [P(b0 + 0.09, y + 1, z0 + 1), P(b0 + 0.69, y + 1, z0 + 1), P(b0 + 0.69, y + 0.91, z1 - 1.4), P(r0 + 0.06, y + 0.91, z1 - 1.4)], gs);
  poly(ctx, [P(b0 + 0.77, y + 1, z0 + 1), P(b1 - 0.09, y + 1, z0 + 1), P(r1 - 0.06, y + 0.91, z1 - 1.4), P(b0 + 0.77, y + 0.91, z1 - 1.4)], gs);
  const front = [P(b1, y + 1, z0), P(b1, y, z0), P(r1, y + 0.1, z1), P(r1, y + 0.9, z1)];
  poly(ctx, front, shade(col, -0.4));
  const gf = ctx.createLinearGradient(front[0][0], 0, front[1][0], 0);
  gf.addColorStop(0, glassB); gf.addColorStop(1, glassA);
  poly(ctx, [P(b1 - 0.01, y + 0.93, z0 + 1), P(b1 - 0.01, y + 0.07, z0 + 1), P(r1 + 0.02, y + 0.15, z1 - 1.2), P(r1 + 0.02, y + 0.85, z1 - 1.2)], gf);
  poly(ctx, [P(r0, y + 0.1, z1), P(r1, y + 0.1, z1), P(r1, y + 0.9, z1), P(r0, y + 0.9, z1)], shade(col, 0.1));
  { const a = P(r0, y + 0.9, z1), b = P(r1, y + 0.9, z1), c = P(r1, y + 0.1, z1); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }
  if (taxi) {
    box(ctx, x + 0.98, y + 0.36, z1, 0.3, 0.28, 3.4, N ? '#fff2a0' : '#f4e6a0');
    onFaceY(ctx, x, y + 1.0, (c) => { for (let k = 0; k < 16; k++) { c.fillStyle = k % 2 ? '#15151a' : '#f4f0e0'; c.fillRect(6 + k * 3.8, -7.4 - (k % 2 ? 0 : 0), 3.8, 1.7); c.fillStyle = k % 2 ? '#f4f0e0' : '#15151a'; c.fillRect(6 + k * 3.8, -5.7, 3.8, 1.7); } }, 3);
  }
  // side details
  onFaceY(ctx, x, y + 1.0, (c) => {
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(35.5, -9); c.lineTo(35.5, -1.5); c.moveTo(14, -9.3); c.lineTo(14, -3); c.moveTo(58, -9.3); c.lineTo(58, -3); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(0, -9.4, 73.6, 1.2);
    c.fillStyle = 'rgba(230,230,235,0.8)'; c.fillRect(29, -7.6, 4, 1.1); c.fillRect(50, -7.6, 4, 1.1);
    // arches + wheels
    for (const wx of [13, 59]) {
      c.fillStyle = '#0c0c10'; c.beginPath(); c.arc(wx, 0.2, 7.4, Math.PI, 0); c.fill();
      c.fillStyle = '#17171c'; c.beginPath(); c.arc(wx, 0.6, 5.8, 0, TAU); c.fill();
      c.fillStyle = '#9da2ae'; c.beginPath(); c.arc(wx, 0.6, 2.8, 0, TAU); c.fill();
      c.fillStyle = '#3c3e48'; c.beginPath(); c.arc(wx, 0.6, 1.1, 0, TAU); c.fill();
    }
  }, 3);
  // lights on the end we can see
  onFaceX(ctx, x + 2.36, y + 1.0, (c) => {
    const head = dirX > 0;
    c.fillStyle = '#15151a'; c.fillRect(9, -6.4, 14, 3.4);
    if (head) for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(10 + k * 2.6, -6, 1, 2.6); }
    else { c.fillStyle = '#e8e4d0'; c.fillRect(12, -6, 8, 2.6); }
    for (const lx of [2, 24]) {
      c.fillStyle = head ? (N ? '#fffbe0' : '#ece8d6') : (N ? '#ff4a3a' : '#b8322a');
      c.fillRect(lx, -7.4, 6, 3.8);
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(lx, -7.4, 6, 1);
    }
  }, 3);
}

function carLights(ctx, x, y, dirX) {
  // additive halo for the visible lamps
  for (const ly of [0.86, 0.14]) {
    const [sx, sy] = P(x + 2.36, y + ly, 8.5);
    soft(ctx, dirX > 0 ? '#fff2c0' : '#ff5040', sx, sy, dirX > 0 ? 16 : 10, dirX > 0 ? 16 : 10, dirX > 0 ? 0.8 : 0.6);
  }
}

function drawLamp(ctx, sc, on) {
  const x = sc.lampX, y = sc.h + 1.72;
  const [sx, sy] = P(x, y);
  cyl(ctx, x, y, 0, 0.1, 3, '#353a44');
  cyl(ctx, x, y, 3, 0.07, 9, '#3f4550');
  const g = ctx.createLinearGradient(sx - 2, 0, sx + 2, 0);
  g.addColorStop(0, '#3a3f4a'); g.addColorStop(0.35, '#6a7180'); g.addColorStop(1, '#1b1e26');
  ctx.fillStyle = g; ctx.fillRect(sx - 1.7, sy - 104, 3.4, 93);
  ctx.fillStyle = '#2a2e38'; ctx.fillRect(sx - 2.6, sy - 62, 5.2, 2.4); ctx.fillRect(sx - 2.4, sy - 105, 4.8, 3);
  ctx.strokeStyle = '#2a2e38'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy - 103); ctx.quadraticCurveTo(sx - 2, sy - 115, sx - 19, sy - 111); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(sx - 1, sy - 104); ctx.quadraticCurveTo(sx - 3, sy - 116, sx - 19, sy - 112); ctx.stroke();
  ctx.fillStyle = '#23262e'; ctx.beginPath(); ctx.ellipse(sx - 20, sy - 110, 9, 4, -0.18, Math.PI, 0); ctx.fill();
  ctx.fillStyle = on ? '#fff6d8' : '#9a9a8c';
  ctx.beginPath(); ctx.ellipse(sx - 20, sy - 109.4, 7.4, 3, -0.18, 0, Math.PI); ctx.fill();
  // parking notices nobody reads
  ctx.fillStyle = '#e8e4d8'; ctx.fillRect(sx - 4.4, sy - 52, 8.8, 11);
  ctx.fillStyle = '#b8322a'; ctx.fillRect(sx - 4.4, sy - 52, 8.8, 3);
  ctx.fillStyle = '#44464e'; ctx.fillRect(sx - 3, sy - 47, 6, 0.9); ctx.fillRect(sx - 3, sy - 45, 4.4, 0.9);
}

function drawTree(ctx, sc, env) {
  const { x, y, seed } = sc.tree;
  const [sx, sy] = P(x, y);
  const N = env.night;
  const sway = Math.sin(env.t * 0.7 + seed) * 1.2;
  // trunk
  const tg = ctx.createLinearGradient(sx - 4, 0, sx + 4, 0);
  tg.addColorStop(0, '#6a5038'); tg.addColorStop(0.4, '#8a6a4a'); tg.addColorStop(1, '#3a2a1e');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(sx - 3.6, sy); ctx.quadraticCurveTo(sx - 2, sy - 22, sx - 2.4, sy - 48); ctx.lineTo(sx + 1.8, sy - 48); ctx.quadraticCurveTo(sx + 2.4, sy - 22, sx + 3.8, sy); ctx.fill();
  ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 1, sy - 40); ctx.lineTo(sx - 15 + sway, sy - 60); ctx.moveTo(sx, sy - 44); ctx.lineTo(sx + 14 + sway, sy - 62); ctx.moveTo(sx, sy - 46); ctx.lineTo(sx + sway, sy - 70); ctx.stroke();
  // canopy: dark mass, mid tone, then lit clumps on the sunny side
  const cols = N ? ['#1c2a22', '#28402e', '#35543a'] : ['#3c5c2e', '#57803a', '#8cae4c'];
  const clumps = [];
  for (let k = 0; k < 11; k++) clumps.push([(hash2(k, 1, seed) - 0.5) * 44, -66 - hash2(k, 2, seed) * 30 + Math.abs(hash2(k, 1, seed) - 0.5) * 22, 10 + hash2(k, 3, seed) * 7]);
  for (let pass = 0; pass < 3; pass++) {
    ctx.fillStyle = cols[pass];
    for (const [dx, dy, r] of clumps) {
      const o = pass * 2.6;
      ctx.beginPath(); ctx.arc(sx + dx + sway * (0.6 + pass * 0.2) - o, sy + dy - o, r * (1 - pass * 0.22), 0, TAU); ctx.fill();
    }
  }
  // the bag
  const bx = sx + 13 + sway * 1.6, by = sy - 73;
  const fl = Math.sin(env.t * 3.1) * 2.4;
  ctx.fillStyle = N ? 'rgba(170,176,196,0.8)' : 'rgba(244,244,240,0.92)';
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 9, by - 4 + fl, bx + 13, by + 5 + fl); ctx.quadraticCurveTo(bx + 6, by + 9, bx + 2, by + 6 - fl * 0.4); ctx.closePath(); ctx.fill();
}

function drawPigeon(ctx, x, y, peck, seed) {
  const [sx, sy] = P(x, y);
  const flip = hash2(seed, 2, 9) > 0.5 ? -1 : 1;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(flip, 1);
  ctx.strokeStyle = '#c9743a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-1, -1); ctx.lineTo(-1, -4); ctx.moveTo(1.5, -1); ctx.lineTo(1.5, -4); ctx.stroke();
  const bg = ctx.createLinearGradient(0, -10, 0, -2); bg.addColorStop(0, '#a0a5b2'); bg.addColorStop(1, '#6c7180');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, -6, 5.4, 3.6, -0.25, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5a5f6c'; ctx.beginPath(); ctx.moveTo(-4, -7.5); ctx.lineTo(-9, -5); ctx.lineTo(-3, -4.5); ctx.fill();
  ctx.fillStyle = '#4e4f5c'; ctx.fillRect(-2.6, -6.4, 4, 0.9); ctx.fillRect(-2.2, -4.8, 3.6, 0.9);
  ctx.fillStyle = '#5c8a7a'; ctx.beginPath(); ctx.arc(4.2, -9.2 + peck, 2.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a6ab0'; ctx.beginPath(); ctx.arc(3.4, -7.6 + peck, 1.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.moveTo(6.2, -9.4 + peck); ctx.lineTo(8.8, -8.6 + peck); ctx.lineTo(6.2, -8 + peck); ctx.fill();
  ctx.fillStyle = '#111'; ctx.fillRect(4.6, -10 + peck, 1, 1);
  ctx.restore();
}

/**
 * Depth-sorted things that live on the street. Each is
 *
 *   k            depth
 *   f(ctx, env)  paints the solid thing. It reads only the env it is handed,
 *                so the renderer can keep it as a sprite (id, sig, stamp, box
 *                say which sprite, what else it depends on and how much room
 *                it needs) and redraw it when what it read has changed.
 *   fx(ctx)      paints what stays soft: smoke, steam
 *   sh, glow     its shadow, its additive light
 *   alpha, dx, dy  f paints it at a fixed spot; it is shown this opaque and
 *                shifted this far (world units) — the passing car
 */
export function streetProps(sc, g, env) {
  const { h, doorX } = sc;
  const { x0, x1 } = sc.slab;
  const out = [];
  const N = env.night;
  const at = (x, y, l, t, r, b) => { const [sx, sy] = P(x, y); return [sx - l, sy - t, sx + r, sy + b]; };
  const lampOn = N && !(Math.sin(env.t * 0.37 + 2) > 0.985);
  out.push({
    k: sc.lampX + h + 1.72, id: 'lamp', sig: `${sc.lampX}`, stamp: lampOn, box: at(sc.lampX, h + 1.72, 34, 120, 8, 6),
    f: (ctx) => drawLamp(ctx, sc, lampOn), sh: (c) => castShadow(c, env, sc.lampX, h + 1.72, 0.08, 104),
  });
  out.push({
    k: sc.hydrantX + h + 1.6, id: 'hydrant', sig: `${sc.hydrantX}`, box: at(sc.hydrantX, h + 1.6, 12, 20, 12, 8),
    sh: (c) => castShadow(c, env, sc.hydrantX, h + 1.6, 0.13, 14),
    f: (ctx) => {
      const x = sc.hydrantX, y = h + 1.6;
      cyl(ctx, x, y, 0, 0.12, 1.6, '#a8322a');
      cyl(ctx, x, y, 1.6, 0.085, 9, '#d0443a');
      const [sx, sy] = P(x, y, 6.6);
      ctx.fillStyle = '#b0382e'; ctx.fillRect(sx - 7, sy - 1.8, 14, 3.6);
      ctx.fillStyle = '#e06a5e'; ctx.fillRect(sx - 7, sy - 1.8, 14, 1);
      ctx.fillStyle = '#8a2a22'; ctx.beginPath(); ctx.arc(sx, sy + 0.4, 1.8, 0, TAU); ctx.fill();
      cyl(ctx, x, y, 10.6, 0.1, 1.4, '#b8382e');
      cyl(ctx, x, y, 12, 0.06, 2.6, '#d9534a');
    },
  });
  out.push({
    k: doorX + 0.99 + h + 0.6, id: 'door', sig: `${doorX}`, box: at(doorX + 1, h + 0.57, 20, 64, 20, 14),
    f: (ctx, e) => {
      const n = e.night;
      box(ctx, doorX + 0.98, h + 0.18, 0, 0.07, 0.78, 58, '#6a4630');
      onFaceX(ctx, doorX + 1.05, h + 0.96, (c) => {
        c.fillStyle = n ? '#ffd9a0' : 'rgba(176,206,224,0.75)'; c.fillRect(5, -52, 15, 20);
        if (!n) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(6, -33); c.lineTo(13, -52); c.lineTo(16, -52); c.lineTo(9, -33); c.fill(); }
        c.strokeStyle = '#2a1a10'; c.lineWidth = 1; c.strokeRect(5, -52, 15, 20); c.strokeRect(5, -27, 15, 22);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(6.5, -25.5, 12, 19);
        c.fillStyle = '#e0bc50'; c.fillRect(2, -31, 2.4, 6);
        c.fillStyle = '#c9a23a'; c.fillRect(8, -4.5, 9, 3);
      });
    },
  });
  const nx = doorX + 1.9 < sc.w ? doorX + 1.9 : doorX - 1.4;
  out.push({
    k: nx + h + 0.3, id: 'news', sig: `${nx}`, box: at(nx, h + 0.22, 16, 30, 18, 18),
    sh: (c) => castBox(c, env, nx, h + 0.22, 0.42, 0.36, 24),
    f: (ctx) => {
      for (const [lx, ly] of [[nx + 0.04, h + 0.56], [nx + 0.38, h + 0.56], [nx + 0.38, h + 0.24]]) { const [sx, sy] = P(lx, ly); ctx.fillStyle = '#1c2a44'; ctx.fillRect(sx - 1, sy - 5, 2, 5); }
      box(ctx, nx, h + 0.22, 4, 0.42, 0.36, 20, '#2f66ac');
      onFaceY(ctx, nx, h + 0.58, (c) => {
        c.fillStyle = '#16233c'; c.fillRect(1.6, -19, 10.4, 9.4);
        c.fillStyle = '#ece8d6'; c.fillRect(2.4, -18.2, 8.8, 7.8);
        c.fillStyle = '#222'; c.fillRect(3, -17.4, 7.6, 1.6); c.fillRect(3, -15, 3.4, 3.6); c.fillRect(7, -15, 3.6, 0.8); c.fillRect(7, -13.4, 3.6, 0.8);
        c.fillStyle = '#c9ced8'; c.fillRect(5.4, -7.6, 2.6, 1.2);
      }, 4);
    },
  });
  const taxi = sc.car.col === '#c99a34';
  out.push({
    k: sc.car.x + 1.2 + h + 2.9, id: 'parked', sig: `${sc.car.x}|${sc.car.col}`, box: at(sc.car.x, h + 2.32, 40, 30, 84, 60),
    sh: (c) => castBox(c, env, sc.car.x, h + 2.32, 2.3, 1, 16),
    f: (ctx, e) => drawCar(ctx, sc.car.x, h + 2.32, sc.car.col, e, 1, taxi),
  });
  out.push({
    k: sc.tree.x + sc.tree.y, id: 'tree', sig: `${sc.tree.x}|${sc.tree.seed}`, box: at(sc.tree.x, sc.tree.y, 46, 118, 50, 6),
    f: (ctx, e) => drawTree(ctx, sc, e),
    sh: (c) => { castShadow(c, env, sc.tree.x, sc.tree.y, 0.1, 50); if (!N) onGround(c, (q) => { q.beginPath(); q.ellipse((sc.tree.x + 2.5) * U, (sc.tree.y - 0.66) * U, 38, 22, -0.2, 0, TAU); q.fill(); }); },
  });
  out.push({
    k: sc.bin.x + sc.bin.y, id: 'bin', sig: `${sc.bin.x}`, box: at(sc.bin.x, sc.bin.y, 12, 30, 24, 12),
    sh: (c) => castShadow(c, env, sc.bin.x, sc.bin.y, 0.2, 22),
    f: (ctx) => {
      const { x, y } = sc.bin;
      cyl(ctx, x, y, 0, 0.19, 19, '#3f6a55');
      const [sx, sy] = P(x, y, 19);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.7;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(sx + k * 3.2, sy + 3.6 - Math.abs(k) * 0.5); ctx.lineTo(sx + k * 3.2, sy + 22 - Math.abs(k) * 0.5); ctx.stroke(); }
      ctx.fillStyle = '#16161c'; ctx.beginPath(); ctx.ellipse(sx, sy, 6.6, 3.3, 0, 0, TAU); ctx.fill();
      // overflow
      ctx.fillStyle = '#e8e2d0'; ctx.beginPath(); ctx.ellipse(sx - 2, sy - 2, 4, 3, 0.3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c94a4a'; ctx.fillRect(sx + 1, sy - 5.4, 4.6, 5);
      ctx.fillStyle = '#d8b24a'; ctx.beginPath(); ctx.ellipse(sx + 4.4, sy + 0.4, 2.6, 1.8, 0, 0, TAU); ctx.fill();
      const [gx, gy] = P(x + 0.34, y + 0.1);
      ctx.fillStyle = '#b89a6a'; poly(ctx, [[gx - 6, gy], [gx + 4, gy + 3], [gx + 8, gy], [gx - 2, gy - 3]], '#b89a6a');
    },
  });
  const blink = Math.sin(env.t * 2.4) > 0;
  out.push({
    k: sc.meter.x + sc.meter.y, id: 'meter', sig: `${sc.meter.x}`, stamp: blink, box: at(sc.meter.x, sc.meter.y, 7, 40, 7, 3),
    sh: (c) => castShadow(c, env, sc.meter.x, sc.meter.y, 0.05, 34),
    f: (ctx) => {
      const [sx, sy] = P(sc.meter.x, sc.meter.y);
      ctx.fillStyle = '#4a4e58'; ctx.fillRect(sx - 1.1, sy - 28, 2.2, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(sx - 1.1, sy - 28, 0.8, 28);
      ctx.fillStyle = '#2c3038'; ctx.beginPath(); ctx.ellipse(sx, sy - 31, 3.6, 4.6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = blink ? '#ff5040' : '#7a2a24'; ctx.fillRect(sx - 2.2, sy - 33.4, 4.4, 2.6);
    },
  });
  // the lot's oil-drum fire
  out.push({
    k: sc.barrel.x + sc.barrel.y, id: 'barrel', sig: `${sc.barrel.x}`, box: at(sc.barrel.x, sc.barrel.y, 14, 72, 14, 8),
    sh: (c) => castShadow(c, env, sc.barrel.x, sc.barrel.y, 0.22, 22),
    f: (ctx, e) => {
      const { x, y } = sc.barrel;
      cyl(ctx, x, y, 0, 0.2, 21, '#6a4a3a');
      const [sx, sy] = P(x, y, 21);
      ctx.strokeStyle = 'rgba(20,10,6,0.45)'; ctx.lineWidth = 1;
      for (const dz of [7, 14]) { ctx.beginPath(); ctx.ellipse(sx, sy + dz, 9.05, 4.5, 0, 0, Math.PI); ctx.stroke(); }
      ctx.fillStyle = '#17120f'; ctx.beginPath(); ctx.ellipse(sx, sy, 7.4, 3.7, 0, 0, TAU); ctx.fill();
      if (!e.night) return;
      const t = e.t;
      for (let k = 0; k < 5; k++) {
        const ph = t * (5 + k) + k * 1.7, fh = 9 + Math.sin(ph) * 3 + (k === 2 ? 5 : 0), fx = sx + (k - 2) * 2.6 + Math.sin(ph * 0.7) * 1.2;
        ctx.fillStyle = k % 2 ? '#ff8a2a' : '#ffc23a';
        ctx.beginPath(); ctx.moveTo(fx - 2.8, sy + 0.5); ctx.quadraticCurveTo(fx - 2.4, sy - fh * 0.5, fx, sy - fh); ctx.quadraticCurveTo(fx + 2.4, sy - fh * 0.5, fx + 2.8, sy + 0.5); ctx.fill();
      }
      ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.ellipse(sx, sy - 1.5, 3.4, 2.6, 0, 0, TAU); ctx.fill();
      for (let k = 0; k < 4; k++) { const u = (t * 0.6 + k * 0.27) % 1; ctx.fillStyle = `rgba(255,190,90,${1 - u})`; ctx.fillRect(sx + Math.sin(k * 9 + u * 5) * 7, sy - 10 - u * 34, 1.2, 1.2); }
    },
    fx: N ? null : (ctx) => {
      const [sx, sy] = P(sc.barrel.x, sc.barrel.y, 21);
      for (let k = 0; k < 3; k++) { const u = (env.t * 0.16 + k / 3) % 1; soft(ctx, '#d8d8d8', sx + Math.sin(u * 4 + k) * 5, sy - 6 - u * 40, 5 + u * 9, 5 + u * 9, 0.2 * (1 - u)); }
    },
  });
  // steam off the manhole
  out.push({
    k: sc.manhole.x + sc.manhole.y + 0.4,
    fx: (ctx) => {
      const [sx, sy] = P(sc.manhole.x, sc.manhole.y);
      for (let k = 0; k < 5; k++) {
        const u = (env.t * 0.13 + k / 5) % 1;
        soft(ctx, N ? '#b8c0e0' : '#ffffff', sx + Math.sin(u * 5 + k * 2) * 7 * u, sy - u * 58, 7 + u * 20, 6 + u * 15, (N ? 0.26 : 0.16) * Math.sin(u * Math.PI));
      }
    },
  });
  // passing traffic on the far lane
  const period = N ? 17 : 31;
  const lap = Math.floor(env.t / period), ph = (env.t % period) / period;
  if (ph < 0.42) {
    const dir = hash2(lap, 1, sc.seed) > 0.5 ? 1 : -1;
    const u = ph / 0.42, span = x1 - x0 - 2.6;
    const cx = dir > 0 ? x0 + 0.1 + u * span : x1 - 2.4 - u * span;
    const ci = Math.floor(hash2(lap, 2, sc.seed) * 5);
    const col = ['#e0b83a', '#d9d9de', '#3a5f96', '#9a3f3a', '#2f2f38'][ci];
    const a = Math.min(1, Math.min(u, 1 - u) * 10);
    out.push({
      k: cx + 1.2 + h + 5, id: 'car', sig: `${ci}|${dir}|${h}`, box: at(0, h + 4.5, 40, 30, 84, 60), alpha: a, dx: cx * 32, dy: cx * 16,
      sh: (c) => castBox(c, env, cx, h + 4.5, 2.3, 1, 16),
      f: (ctx, e) => drawCar(ctx, 0, h + 4.5, col, e, dir, ci === 0),
      glow: (ctx) => { ctx.globalAlpha = a; carLights(ctx, cx, h + 4.5, dir); ctx.globalAlpha = 1; },
      car: { x: cx + (dir > 0 ? 2.3 : 0), y: h + 5, dir, a },
    });
  }
  if (!N) {
    for (let k = 0; k < 3; k++) {
      const px = doorX - 3 + k * 2.7 + hash2(k, 5, sc.seed) * 1.2, py = h + 0.5 + hash2(k, 6, sc.seed) * 1.2;
      const peck = Math.sin(env.t * 3 + (k + 1) * 5) > 0.55 ? 3 : 0;
      out.push({
        k: px + py, id: `pigeon${k}`, sig: `${px}|${py}`, stamp: peck, box: at(px, py, 13, 17, 13, 4), outline: true,
        f: (ctx) => drawPigeon(ctx, px, py, peck, k + 1), sh: (c) => castShadow(c, env, px, py, 0.13, 8),
      });
    }
  }
  return out;
}

/** Draw one of those the plain way (`solid` false: just its smoke, the caller has drawn the rest). */
export function drawProp(ctx, o, env, solid = true) {
  if (solid && o.f) {
    if (o.dx || o.dy || o.alpha < 1) {
      ctx.save(); ctx.translate(o.dx || 0, o.dy || 0); ctx.globalAlpha *= o.alpha ?? 1;
      o.f(ctx, env);
      ctx.restore();
    } else o.f(ctx, env);
  }
  if (o.fx) o.fx(ctx, env);
}

/** Things on the ground layer that also cast daytime shadows. */
export function staticShadows(c, sc, env) {
  const { w, h } = sc;
  if (env.night) return;
  // the bar's own bulk falls across the alley
  onGround(c, (q) => { q.fillRect(w * U, -0.2 * U, 2.5 * U, (h + 0.2) * U); q.beginPath(); q.moveTo((w + 2.5) * U, 0); q.lineTo((w + 3.3) * U, -0.2 * U); q.lineTo((w + 3.3) * U, (h - 0.9) * U); q.lineTo((w + 2.5) * U, h * U); q.fill(); });
  castBox(c, env, w + 4.2 - 0.27, h - 1.87, 0.9, 0.6, 7);
  castBox(c, env, w + 2.7, 1.5, 1.5, 0.8, 6);
  castShadow(c, env, sc.cart.x, sc.cart.y, 0.3, 10);
  // billboard legs + board
  onGround(c, (q) => { q.beginPath(); q.moveTo((w + 3.9) * U, 0.45 * U); q.lineTo((w + 8.3) * U, 0.45 * U); q.lineTo((w + 8.3 + 3.6) * U, -0.5 * U); q.lineTo((w + 3.9 + 3.6) * U, -0.5 * U); q.fill(); });
}

