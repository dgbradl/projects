// Procedural furniture art. Floor items are drawn one grid cell at a time so
// they depth-sort correctly against characters; wall items are drawn in the
// local 2D space of the wall they hang on.

import { P, box, cyl, ell, diamond, poly, shade, rgba, onFaceX, onFaceY } from './iso.js';
import { cellsFor, itemCells } from './grid.js';
import { hash2 } from './rng.js';
import { muteGlow } from './pixel.js';

const TAU = Math.PI * 2;
export const BAR_H = 24;

/** How high (px) a sitter's feet are lifted on this furniture. */
export function seatLift(def) {
  return { stool: 14, crate: 11, tableset: 10, couch: 9, booth: 9 }[def.draw] || 10;
}

function ext(it) {
  const cells = cellsFor(it.type, it.rot);
  return { w: Math.max(...cells.map((c) => c.dx)) + 1, h: Math.max(...cells.map((c) => c.dy)) + 1 };
}

function barDir(it) {
  return itemCells(it).find((c) => c.t === 'c').dir;
}

/**
 * Box in a cell-local frame: u runs along the piece, v runs from its back (0)
 * toward the way it faces (1). Lets one drawing serve all four rotations.
 */
function lbox(ctx, c, dir, u0, v0, z, du, dv, h, col, left, right) {
  let x, y, w, d;
  if (dir === 1) { x = c.x + u0; y = c.y + v0; w = du; d = dv; }
  else if (dir === 3) { x = c.x + u0; y = c.y + 1 - v0 - dv; w = du; d = dv; }
  else if (dir === 0) { x = c.x + v0; y = c.y + u0; w = dv; d = du; }
  else { x = c.x + 1 - v0 - dv; y = c.y + u0; w = dv; d = du; }
  box(ctx, x, y, z, w, d, h, col, left, right);
}

/** Run fn in the 2D space of the piece's viewer-facing side. fn(ctx, widthPx). */
function faceArt(ctx, rot, x0, y0, w, d, fn) {
  if (rot % 2 === 0) onFaceY(ctx, x0, y0 + d, (c) => fn(c, w * 32));
  else onFaceX(ctx, x0 + w, y0 + d, (c) => fn(c, d * 32));
}

function glow(ctx, col, blur, fn) {
  ctx.save();
  ctx.shadowColor = col;
  ctx.shadowBlur = blur;
  fn();
  ctx.restore();
}

function line(ctx, a, b, col, w = 1) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

const BOTTLES = ['#3f8a4a', '#b5651d', '#d9d2c0', '#7a2e2e', '#2a6fb0', '#d6a13a', '#8a5aa0', '#2f6f6a', '#c94a6a'];

function bottleRow(ctx, x0, w, y, seed, n) {
  for (let i = 0; i < n; i++) {
    const h = hash2(i, seed, 11);
    const bx = x0 + 2 + (i * (w - 4)) / n;
    const bh = 6 + h * 4;
    ctx.fillStyle = BOTTLES[Math.floor(hash2(i, seed, 5) * BOTTLES.length)];
    ctx.fillRect(bx, y - bh, 3, bh);
    ctx.fillRect(bx + 0.9, y - bh - 2.5, 1.2, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(bx + 0.3, y - bh + 1, 0.8, bh - 2);
  }
}

// ───────────────────────── bars ─────────────────────────

function drawBar(ctx, def, it, c, env, pass) {
  const pal = def.pal;
  const d = barDir(it);
  const i = d === 1 || d === 3 ? c.dx : c.dy;
  if (c.t === 'c') {
    if (pass) return;
    lbox(ctx, c, d, 0, 0.12, 0, 1, 0.62, BAR_H - 3, pal.body);
    lbox(ctx, c, d, 0, 0.08, BAR_H - 3, 1, 0.74, 3, pal.top);
    // customer-side panelling, only when that side faces the viewer
    const art = (g, w) => {
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 0.8;
      const n = def.id === 'bar_scrap' ? 4 : 3;
      for (let k = 1; k < n; k++) { g.beginPath(); g.moveTo((k * w) / n + (def.id === 'bar_scrap' ? hash2(c.x * 7 + k, c.y, 3) * 3 - 1.5 : 0), -BAR_H + 4); g.lineTo((k * w) / n, -1); g.stroke(); }
      if (def.id === 'bar_scrap') {
        if (hash2(c.x, c.y, 9) > 0.5) { g.fillStyle = 'rgba(160,130,90,0.8)'; g.fillRect(w * 0.3, -13, 9, 6); g.fillStyle = '#222'; g.fillRect(w * 0.3 + 1, -12, 1, 1); g.fillRect(w * 0.3 + 7, -8.5, 1, 1); }
      } else {
        g.fillStyle = pal.trim; g.fillRect(0, -5, w, 1.6);
        g.fillStyle = rgba('#000000', 0.25); g.fillRect(0, -2, w, 2);
      }
    };
    if (d === 1) onFaceY(ctx, c.x, c.y + 0.74, (g) => art(g, 32));
    if (d === 0) onFaceX(ctx, c.x + 0.74, c.y + 1, (g) => art(g, 32));
    // bar-top clutter
    const [sx, sy] = P(c.x + 0.5, c.y + 0.5, BAR_H);
    if (i === 1) {
      ctx.fillStyle = '#2a2a33'; ctx.fillRect(sx - 6, sy - 9, 12, 6);
      ['#d6a13a', '#c0392b', '#2a6fb0'].forEach((col, k) => { ctx.fillStyle = '#c8ccd6'; ctx.fillRect(sx - 4.5 + k * 4, sy - 15, 1.4, 7); ctx.fillStyle = col; ctx.fillRect(sx - 5.2 + k * 4, sy - 18, 2.8, 4); });
    } else if (i === 0) {
      ctx.fillStyle = 'rgba(210,230,255,0.5)'; ctx.fillRect(sx - 3, sy - 8, 6, 8);
      ctx.fillStyle = '#e6c14a'; ctx.fillRect(sx - 2.4, sy - 3, 4.8, 2.4);
      ctx.fillStyle = '#6fae5a'; ctx.fillRect(sx - 1.5, sy - 5.5, 3, 2);
    } else if (i === 2) {
      ell(ctx, c.x + 0.5, c.y + 0.5, BAR_H + 1, 0.12, '#7a5a3a');
      ell(ctx, c.x + 0.5, c.y + 0.5, BAR_H + 2, 0.09, '#d9b26a');
    }
    return;
  }
  // bartender lane
  if (!pass) diamond(ctx, c.x + 0.05, c.y + 0.05, 0.9, 0.9, 'rgba(20,20,26,0.55)');
  const back = d === 0 || d === 1; // shelf sits behind the bartender
  if (back && !pass) {
    lbox(ctx, c, d, 0, 0, 0, 1, 0.2, 46, pal.shelf);
    const art = (g) => {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(1, -44, 30, 28);
      if (env.night) { g.fillStyle = 'rgba(255,120,190,0.16)'; g.fillRect(1, -44, 30, 28); }
      g.fillStyle = pal.trim; g.fillRect(0, -31, 32, 1.5); g.fillRect(0, -17, 32, 1.5);
      bottleRow(g, 0, 32, -31, c.x * 13 + c.y * 7, 5);
      bottleRow(g, 0, 32, -17, c.x * 5 + c.y * 17 + 3, 5);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.8; g.strokeRect(3, -13, 12, 11); g.strokeRect(17, -13, 12, 11);
    };
    if (d === 1) onFaceY(ctx, c.x, c.y + 0.2, art);
    else onFaceX(ctx, c.x + 0.2, c.y + 1, art);
  }
  if (!back && pass) {
    lbox(ctx, c, d, 0, 0, 0, 1, 0.22, 15, pal.shelf);
    const [sx, sy] = P(c.x + 0.5 + (d === 2 ? 0.38 : 0), c.y + 0.5 + (d === 3 ? 0.38 : 0), 15);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = BOTTLES[(c.x * 3 + c.y * 5 + k * 2) % BOTTLES.length]; ctx.fillRect(sx - 7 + k * 6, sy - 8, 3, 8); }
  }
}

// ───────────────────────── seating ─────────────────────────

function chair(ctx, c, dir, col, pass) {
  const dk = shade(col, -0.25);
  const front = dir >= 2;
  if (!pass) {
    if (!front) { lbox(ctx, c, dir, 0.28, 0.2, 9, 0.06, 0.08, 16, dk); lbox(ctx, c, dir, 0.66, 0.2, 9, 0.06, 0.08, 16, dk); lbox(ctx, c, dir, 0.28, 0.2, 19, 0.44, 0.08, 6, col); }
    for (const [u, v] of [[0.28, 0.24], [0.67, 0.24], [0.28, 0.63], [0.67, 0.63]]) lbox(ctx, c, dir, u, v, 0, 0.05, 0.05, 9, dk);
    lbox(ctx, c, dir, 0.26, 0.22, 9, 0.48, 0.48, 2.5, col);
  } else if (front) {
    lbox(ctx, c, dir, 0.28, 0.2, 9, 0.06, 0.08, 16, dk);
    lbox(ctx, c, dir, 0.66, 0.2, 9, 0.06, 0.08, 16, dk);
    lbox(ctx, c, dir, 0.28, 0.2, 19, 0.44, 0.08, 6, col);
  }
}

function drawTableSet(ctx, def, it, c, env, pass) {
  const pal = def.pal;
  if (c.t === 's') return chair(ctx, c, c.dir, pal.chair, pass);
  if (pass) return;
  const cx = c.x + 0.5, cy = c.y + 0.5;
  ell(ctx, cx, cy, 0, 0.2, shade(pal.top, -0.45));
  const [sx, sy] = P(cx, cy, 0);
  ctx.fillStyle = shade(pal.top, -0.35); ctx.fillRect(sx - 1.5, sy - 16, 3, 16);
  cyl(ctx, cx, cy, 15.5, 0.37, 2.5, pal.top);
  if (def.id === 'table2') { ctx.fillStyle = '#c0392b'; ctx.fillRect(sx + 5, sy + 1.5, 4, 1.6); } // the matchbook
  if (hash2(it.uid, 3, 1) > 0.4) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(sx - 2, sy - 23, 3.4, 4.6); ctx.fillStyle = '#ffb347'; ctx.fillRect(sx - 0.8, sy - 25.5, 1.2, 2.5); }
}

function drawCouch(ctx, def, it, c, env, pass) {
  const pal = def.pal, dir = c.dir, front = dir >= 2;
  const along = dir === 1 || dir === 3 ? c.dx : c.dy;
  const n = Math.max(ext(it).w, ext(it).h);
  if (!pass) {
    if (!front) lbox(ctx, c, dir, 0, 0.08, 0, 1, 0.2, 24, pal.body);
    lbox(ctx, c, dir, 0, 0.26, 0, 1, 0.58, 6, shade(pal.body, -0.15));
    lbox(ctx, c, dir, 0.03, 0.26, 6, 0.94, 0.56, 3.5, pal.cushion);
    if (along === 0 && (dir === 1 || dir === 0)) lbox(ctx, c, dir, 0, 0.1, 0, 0.13, 0.74, 15, pal.body);
    if (along === n - 1 && (dir === 1 || dir === 0)) lbox(ctx, c, dir, 0.87, 0.1, 0, 0.13, 0.74, 15, pal.body);
    if (dir >= 2) {
      if (along === 0) lbox(ctx, c, dir, 0, 0.1, 0, 0.13, 0.74, 15, pal.body);
      if (along === n - 1) lbox(ctx, c, dir, 0.87, 0.1, 0, 0.13, 0.74, 15, pal.body);
    }
  } else if (front) {
    lbox(ctx, c, dir, 0, 0.08, 0, 1, 0.2, 24, pal.body);
  }
}

function drawBooth(ctx, def, it, c, env, pass) {
  const pal = def.pal;
  if (c.part === 'table') {
    if (pass) return;
    const alongX = it.rot % 2 === 0;
    const pad = 0.16;
    if (alongX) {
      box(ctx, c.x + 0.42, c.y + 0.42, 0, 0.16, 0.16, 15, '#22222a');
      box(ctx, c.x, c.y + pad, 15, 1, 1 - pad * 2, 2.5, pal.table);
    } else {
      box(ctx, c.x + 0.42, c.y + 0.42, 0, 0.16, 0.16, 15, '#22222a');
      box(ctx, c.x + pad, c.y, 15, 1 - pad * 2, 1, 2.5, pal.table);
    }
    const [sx, sy] = P(c.x + 0.5, c.y + 0.5, 17.5);
    if ((c.dx + c.dy) % 2 === 0) { ctx.fillStyle = '#c0392b'; ctx.fillRect(sx - 1.5, sy - 6, 3, 6); ctx.fillStyle = '#e8c23a'; ctx.fillRect(sx + 3, sy - 5, 3, 5); }
    return;
  }
  const dir = c.dir, front = dir >= 2;
  if (!pass) {
    if (!front) lbox(ctx, c, dir, 0, 0.04, 0, 1, 0.18, 27, pal.body);
    lbox(ctx, c, dir, 0, 0.2, 0, 1, 0.62, 6, shade(pal.body, -0.3));
    lbox(ctx, c, dir, 0, 0.2, 6, 1, 0.62, 3.5, pal.body);
    if (!front && hash2(it.uid, c.dx + c.dy * 3, 4) > 0.6) { const [sx, sy] = P(c.x + 0.5, c.y + 0.3, 16); line(ctx, [sx - 3, sy], [sx + 2, sy - 4], '#e8d8b0', 1.2); } // the traditional rip
  } else if (front) {
    lbox(ctx, c, dir, 0, 0.04, 0, 1, 0.18, 27, pal.body);
  }
}

// ───────────────────────── everything else on the floor ─────────────────────────

const DRAW = {
  bar: drawBar,
  tableset: drawTableSet,
  couch: drawCouch,
  booth: drawBooth,

  stool(ctx, def, it, c, env, pass) {
    if (pass) return;
    const cx = c.x + 0.5, cy = c.y + 0.5;
    const [sx, sy] = P(cx, cy, 0);
    const leg = def.pal.leg;
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -3], [0, 3]]) line(ctx, [sx + dx, sy + dy], [sx + dx * 0.55, sy - 12 + dy * 0.5], leg, 1.5);
    ell(ctx, cx, cy, 5, 0.13, null, leg, 1.1);
    cyl(ctx, cx, cy, 12, 0.19, def.id === 'stool_pad' ? 4 : 2.6, def.pal.seat);
  },

  crate(ctx, def, it, c, env, pass) {
    if (pass) return;
    const col = ['#b03a2e', '#2a6fb0', '#2f8a4a', '#c98a1a'][Math.floor(hash2(c.x, c.y, it.uid) * 4)];
    box(ctx, c.x + 0.27, c.y + 0.27, 0, 0.46, 0.46, 11, col);
    onFaceY(ctx, c.x + 0.27, c.y + 0.73, (g) => { g.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 3; k++) g.fillRect(2 + k * 4.4, -8, 2.6, 5); });
    onFaceX(ctx, c.x + 0.73, c.y + 0.73, (g) => { g.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 3; k++) g.fillRect(2 + k * 4.4, -8, 2.6, 5); });
  },

  jukebox(ctx, def, it, c, env, pass) {
    if (pass) return;
    const x = c.x + 0.2, y = c.y + 0.24;
    box(ctx, x, y, 0, 0.6, 0.52, 34, '#6a2f1c');
    box(ctx, x + 0.05, y + 0.04, 34, 0.5, 0.44, 5, '#7a3a22');
    faceArt(ctx, it.rot, x, y, 0.6, 0.52, (g, w) => {
      const hue = (env.t * 40) % 360;
      g.fillStyle = '#1a1014'; g.fillRect(2.5, -31, w - 5, 14);
      glow(g, env.music ? `hsl(${hue},100%,65%)` : '#ff5fa2', 6, () => {
        g.strokeStyle = env.music ? `hsl(${hue},100%,65%)` : '#ff5fa2'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(2, -4); g.lineTo(2, -30); g.quadraticCurveTo(w / 2, -40, w - 2, -30); g.lineTo(w - 2, -4); g.stroke();
      });
      g.fillStyle = '#e8c23a'; g.beginPath(); g.arc(w / 2, -24, 4, 0, TAU); g.fill();
      g.fillStyle = '#1a1014'; g.beginPath(); g.arc(w / 2, -24, 1.2, 0, TAU); g.fill();
      g.fillStyle = '#2a1a14'; g.fillRect(4, -15, w - 8, 10);
      g.strokeStyle = 'rgba(255,220,160,0.35)'; g.lineWidth = 0.6;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(5, -13.5 + k * 2.4); g.lineTo(w - 5, -13.5 + k * 2.4); g.stroke(); }
    });
  },

  pool(ctx, def, it, c, env, pass) {
    if (pass) return;
    const e = ext(it);
    const x0 = c.dx === 0, x1 = c.dx === e.w - 1, y0 = c.dy === 0, y1 = c.dy === e.h - 1;
    if ((x0 || x1) && (y0 || y1)) box(ctx, c.x + (x0 ? 0.1 : 0.76), c.y + (y0 ? 0.1 : 0.76), 0, 0.14, 0.14, 10, '#3a2416');
    box(ctx, c.x, c.y, 10, 1, 1, 7, '#5a3a22');
    const ix = c.x + (x0 ? 0.13 : 0), iy = c.y + (y0 ? 0.13 : 0);
    const iw = 1 - (x0 ? 0.13 : 0) - (x1 ? 0.13 : 0), ih = 1 - (y0 ? 0.13 : 0) - (y1 ? 0.13 : 0);
    diamond(ctx, ix, iy, iw, ih, '#1f7a4a', 17);
    if ((x0 || x1) && (y0 || y1)) ell(ctx, c.x + (x0 ? 0.15 : 0.85), c.y + (y0 ? 0.15 : 0.85), 17, 0.06, '#0d0d12');
    const cols = ['#f2f2f2', '#e03a3a', '#f2c230', '#2a6fb0', '#111', '#e8873a', '#8a3ab0'];
    const n = Math.floor(hash2(c.dx, c.dy, it.uid) * 3);
    for (let k = 0; k < n; k++) {
      const bx = c.x + 0.25 + hash2(k, c.dx * 3 + c.dy, it.uid) * 0.5, by = c.y + 0.25 + hash2(k + 9, c.dx * 3 + c.dy, it.uid) * 0.5;
      const [sx, sy] = P(bx, by, 18.5);
      ctx.beginPath(); ctx.arc(sx, sy, 2, 0, TAU); ctx.fillStyle = cols[(k * 3 + c.dx + c.dy * 2) % cols.length]; ctx.fill();
    }
    if (c.dx === 0 && c.dy === e.h - 1) line(ctx, P(c.x + 0.2, c.y + 0.8, 19), P(c.x + 1.5, c.y + 0.3, 19), '#d9b26a', 1.3);
  },

  arcade(ctx, def, it, c, env, pass) {
    if (pass) return;
    const x = c.x + 0.22, y = c.y + 0.22;
    box(ctx, x, y, 0, 0.56, 0.56, 44, '#2a2444');
    faceArt(ctx, it.rot, x, y, 0.56, 0.56, (g, w) => {
      g.fillStyle = '#ffd45a'; g.fillRect(1.5, -43, w - 3, 5);
      g.fillStyle = '#c0392b'; g.fillRect(3, -41.8, w - 6, 2.4);
      glow(g, '#56e0ff', env.night ? 7 : 2, () => { g.fillStyle = '#0c1a2a'; g.fillRect(2.5, -36, w - 5, 13); });
      const f = Math.floor(env.t * 4);
      for (let k = 0; k < 5; k++) { g.fillStyle = ['#56e0ff', '#ff5fa2', '#9be36b', '#ffd45a'][(k + f) % 4]; g.fillRect(4 + ((k * 5 + f * 2) % (w - 9)), -34 + ((k * 7 + f) % 9), 2, 2); }
      g.fillStyle = '#3a3460'; g.fillRect(1, -22, w - 2, 4);
      g.fillStyle = '#e03a3a'; g.beginPath(); g.arc(5, -20, 1.3, 0, TAU); g.fill();
      g.fillStyle = '#9be36b'; g.beginPath(); g.arc(w - 5, -20, 1.1, 0, TAU); g.fill();
      g.fillStyle = '#ff5fa2'; g.fillRect(2, -16, 1.5, 14); g.fillRect(w - 3.5, -16, 1.5, 14);
    });
  },

  pinball(ctx, def, it, c, env, pass) {
    if (pass) return;
    const e = ext(it);
    const alongY = e.h > e.w;
    const i = alongY ? c.dy : c.dx;
    const bx = alongY ? c.x + 0.18 : c.x, by = alongY ? c.y : c.y + 0.18;
    const bw = alongY ? 0.64 : 1, bd = alongY ? 1 : 0.64;
    if (i === 0) { box(ctx, bx + 0.02, by + 0.02, 0, 0.08, 0.08, 13, '#22222a'); }
    else { box(ctx, bx + bw - 0.1, by + bd - 0.1, 0, 0.08, 0.08, 13, '#22222a'); box(ctx, alongY ? bx + 0.02 : bx + bw - 0.1, alongY ? by + bd - 0.1 : by + 0.02, 0, 0.08, 0.08, 13, '#22222a'); }
    box(ctx, bx, by, 13, bw, bd, 6, '#3a2a60');
    diamond(ctx, bx + 0.05, by + 0.05, bw - 0.1, bd - 0.1, '#1a1430', 19);
    for (let k = 0; k < 3; k++) {
      const on = Math.floor(env.t * 5 + k + i * 2) % 3 === 0;
      const px = bx + 0.2 + hash2(k, i, it.uid) * (bw - 0.4), py = by + 0.2 + hash2(k + 5, i, it.uid) * (bd - 0.4);
      ell(ctx, px, py, 19.5, 0.07, on ? '#ffd45a' : ['#ff5fa2', '#56e0ff', '#9be36b'][k]);
    }
    if (i === 0) {
      if (alongY) { box(ctx, bx, by, 19, bw, 0.18, 22, '#2a2048'); onFaceY(ctx, bx, by + 0.18, (g) => { glow(g, '#ffd45a', env.night ? 6 : 1, () => { g.fillStyle = '#5a2a8a'; g.fillRect(1.5, -20, bw * 32 - 3, 18); }); g.fillStyle = '#ffd45a'; g.font = 'bold 7px sans-serif'; g.textAlign = 'center'; g.fillText('★', bw * 16, -8); }, 19); }
      else { box(ctx, bx, by, 19, 0.18, bd, 22, '#2a2048'); onFaceX(ctx, bx + 0.18, by + bd, (g) => { glow(g, '#ffd45a', env.night ? 6 : 1, () => { g.fillStyle = '#5a2a8a'; g.fillRect(1.5, -20, bd * 32 - 3, 18); }); g.fillStyle = '#ffd45a'; g.font = 'bold 7px sans-serif'; g.textAlign = 'center'; g.fillText('★', bd * 16, -8); }, 19); }
    }
  },

  speaker(ctx, def, it, c, env, pass) {
    if (pass) return;
    const x = c.x + 0.2, y = c.y + 0.2;
    box(ctx, x, y, 0, 0.6, 0.6, 36, '#22222a');
    const pulse = env.music ? Math.abs(Math.sin(env.t * 8)) * 1.2 : 0;
    faceArt(ctx, it.rot, x, y, 0.6, 0.6, (g, w) => {
      for (const [cy, r] of [[-25, 5.5], [-10, 7]]) {
        g.fillStyle = '#0c0c10'; g.beginPath(); g.arc(w / 2, cy, r + pulse * 0.4, 0, TAU); g.fill();
        g.strokeStyle = '#5a5a66'; g.lineWidth = 1; g.stroke();
        g.fillStyle = '#3a3a44'; g.beginPath(); g.arc(w / 2, cy, r * 0.35 + pulse, 0, TAU); g.fill();
      }
    });
  },

  stage(ctx, def, it, c, env, pass) {
    if (pass) return;
    const e = ext(it);
    box(ctx, c.x, c.y, 0, 1, 1, 8, '#5a3f2a');
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.6;
    for (let k = 1; k < 4; k++) { const a = P(c.x + k / 4, c.y, 8), b = P(c.x + k / 4, c.y + 1, 8); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    const bulbs = (g) => { for (let k = 0; k < 4; k++) { const on = (Math.floor(env.t * 3) + k) % 2 === 0; g.fillStyle = on && env.night ? '#ffe36a' : '#8a7a3a'; g.beginPath(); g.arc(4 + k * 8, -4, 1.4, 0, TAU); g.fill(); } };
    if (c.dy === e.h - 1) onFaceY(ctx, c.x, c.y + 1, bulbs);
    if (c.dx === e.w - 1) onFaceX(ctx, c.x + 1, c.y + 1, bulbs);
    const [sx, sy] = P(c.x + 0.5, c.y + 0.5, 8);
    if (c.dx === 0 && c.dy === 0) { box(ctx, c.x + 0.25, c.y + 0.2, 8, 0.5, 0.35, 20, '#1c1c22'); onFaceY(ctx, c.x + 0.25, c.y + 0.55, (g) => { g.fillStyle = '#3a3a44'; g.fillRect(2, -18, 12, 12); g.fillStyle = '#e03a3a'; g.fillRect(3, -4, 2, 2); }, 8); }
    else if (c.dx === e.w - 1 && c.dy === 0) { cyl(ctx, c.x + 0.5, c.y + 0.45, 8, 0.24, 11, '#b03a2e'); ell(ctx, c.x + 0.5, c.y + 0.45, 19, 0.24, '#f0e8d8'); line(ctx, [sx + 12, sy - 4], [sx + 12, sy - 24], '#999', 1); ell(ctx, c.x + 0.85, c.y + 0.5, 32, 0.13, '#d9b23a'); }
    else if (c.dx === Math.floor(e.w / 2) && c.dy === e.h - 1) { line(ctx, [sx, sy], [sx, sy - 30], '#888', 1.2); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(sx + 1, sy - 31, 2.4, 0, TAU); ctx.fill(); ell(ctx, c.x + 0.5, c.y + 0.5, 8, 0.1, '#333'); }
  },

  disco(ctx, def, it, c, env, pass) {
    if (!pass) return;
    const cx = c.x + 0.5, cy = c.y + 0.5;
    const [sx, sy] = P(cx, cy, 66);
    line(ctx, [sx, sy - 8], P(cx, cy, 96), 'rgba(200,200,220,0.5)', 0.8);
    const g = ctx.createRadialGradient(sx - 2.5, sy - 3, 1, sx, sy, 8.5);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#b8c0d8'); g.addColorStop(1, '#5a6080');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, 8, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(20,20,40,0.35)'; ctx.lineWidth = 0.6;
    const rot = (env.t * 6) % 4;
    for (let k = -3; k < 6; k++) { ctx.beginPath(); ctx.ellipse(sx, sy, Math.abs(k * 2.6 - 4 + rot), 8, 0, 0, TAU); ctx.stroke(); }
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(sx - 8, sy + k * 3); ctx.lineTo(sx + 8, sy + k * 3); ctx.stroke(); }
    ctx.restore();
    for (let k = 0; k < 3; k++) { const a = env.t * 2 + k * 2.1; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(sx + Math.cos(a) * 6 - 0.8, sy + Math.sin(a * 1.3) * 5 - 0.8, 1.6, 1.6); }
  },

  photobooth(ctx, def, it, c, env, pass) {
    if (pass) return;
    const x = c.x + 0.12, y = c.y + 0.16;
    box(ctx, x, y, 0, 0.76, 0.68, 50, '#7a1f2a');
    faceArt(ctx, it.rot, x, y, 0.76, 0.68, (g, w) => {
      glow(g, '#fff2c9', env.night ? 6 : 1, () => { g.fillStyle = '#fff2c9'; g.fillRect(2, -48, w - 4, 8); });
      g.fillStyle = '#7a1f2a'; g.font = 'bold 5.5px sans-serif'; g.textAlign = 'center'; g.fillText('PHOTOS', w / 2, -41.8);
      g.fillStyle = '#16233f'; g.fillRect(3, -37, w - 6, 30);
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
      for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(3 + (k * (w - 6)) / 5, -37); g.lineTo(3 + (k * (w - 6)) / 5 + 1, -7); g.stroke(); }
      if (Math.sin(env.t * 1.7 + it.uid) > 0.96) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(3, -37, w - 6, 30); }
    });
  },

  plant(ctx, def, it, c, env, pass) {
    if (pass) return;
    const cx = c.x + 0.5, cy = c.y + 0.5;
    cyl(ctx, cx, cy, 0, 0.17, 9, '#b5633a');
    ell(ctx, cx, cy, 9, 0.14, '#3a2a1e');
    const [sx, sy] = P(cx, cy, 9);
    if (def.dead) {
      for (const [dx, dy] of [[-7, -9], [6, -12], [-2, -15], [9, -4], [-10, -3]]) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + dx * 0.4, sy + dy * 1.4, sx + dx, sy + dy + 6); ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 1.2; ctx.stroke(); }
      ctx.fillStyle = '#8a6a3a'; ctx.beginPath(); ctx.ellipse(sx + 9, sy + 1, 3, 1.4, 0.5, 0, TAU); ctx.fill();
      return;
    }
    const sway = Math.sin(env.t * 1.2 + it.uid) * 0.05;
    for (let k = 0; k < 7; k++) {
      const a = -1.2 + k * 0.4 + sway;
      ctx.fillStyle = k % 2 ? '#3f8a4a' : '#57a85e';
      ctx.beginPath(); ctx.ellipse(sx + Math.sin(a) * 8, sy - 10 - Math.cos(a) * 7, 3.6, 10, a, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(0,40,10,0.4)'; ctx.lineWidth = 0.6; ctx.stroke();
    }
  },

  lamp(ctx, def, it, c, env, pass) {
    if (pass) return;
    const cx = c.x + 0.5, cy = c.y + 0.5;
    ell(ctx, cx, cy, 0, 0.13, '#2a2a33');
    const [sx, sy] = P(cx, cy, 0);
    line(ctx, [sx, sy], [sx, sy - 40], '#3a3a44', 2);
    glow(ctx, '#ffd9a0', env.night ? 12 : 0, () => { poly(ctx, [[sx - 8, sy - 36], [sx + 8, sy - 36], [sx + 5, sy - 49], [sx - 5, sy - 49]], env.night ? '#ffe6b8' : '#e8d2a8', 'rgba(60,40,20,0.5)', 0.8); });
  },

  aquarium(ctx, def, it, c, env, pass) {
    if (pass) return;
    const alongX = it.rot % 2 === 0;
    const bx = alongX ? c.x : c.x + 0.2, by = alongX ? c.y + 0.2 : c.y, bw = alongX ? 1 : 0.6, bd = alongX ? 0.6 : 1;
    box(ctx, bx, by, 0, bw, bd, 13, '#2a2a35');
    box(ctx, bx, by, 13, bw, bd, 22, 'rgba(150,220,255,0.35)', 'rgba(60,150,220,0.55)', 'rgba(40,120,200,0.6)');
    const fish = (g, w) => {
      g.fillStyle = '#d9c48a'; g.fillRect(0, -3, w, 3);
      g.fillStyle = '#3f8a4a'; g.fillRect(4, -10, 1.5, 7); g.fillRect(w - 7, -12, 1.5, 9);
      for (let k = 0; k < 3; k++) {
        const fx = (env.t * (6 + k * 2) + k * 13 + c.dx * 17 + c.dy * 11) % (w + 8) - 4;
        const fy = -8 - k * 4 + Math.sin(env.t * 2 + k) * 1.5;
        g.fillStyle = ['#ff8a3a', '#ffe36a', '#ff5fa2'][k];
        g.beginPath(); g.ellipse(fx, fy, 2.6, 1.5, 0, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(fx - 2, fy); g.lineTo(fx - 4.5, fy - 1.8); g.lineTo(fx - 4.5, fy + 1.8); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.6)';
      for (let k = 0; k < 3; k++) g.fillRect(8 + k * 7, -4 - ((env.t * 9 + k * 6) % 17), 1, 1);
    };
    if (alongX) onFaceY(ctx, bx, by + bd, (g) => fish(g, 32), 13);
    else onFaceX(ctx, bx + bw, by + bd, (g) => fish(g, 32), 13);
  },

  statue(ctx, def, it, c, env, pass) {
    if (pass) return;
    box(ctx, c.x + 0.27, c.y + 0.27, 0, 0.46, 0.46, 15, '#70707a');
    const [sx, sy] = P(c.x + 0.5, c.y + 0.5, 15);
    const g = ctx.createLinearGradient(sx - 8, sy - 22, sx + 8, sy);
    g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, '#e6c14a'); g.addColorStop(1, '#9a7a1a');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(60,40,0,0.6)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(sx - 4, sy - 7); ctx.lineTo(sx - 12, sy - 4); ctx.lineTo(sx - 5, sy - 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, sy - 8, 7.5, 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 2, sy - 12); ctx.lineTo(sx + 7, sy - 10); ctx.lineTo(sx + 8, sy - 17); ctx.lineTo(sx + 3, sy - 17); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 6, sy - 19, 4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 9.5, sy - 19.5); ctx.lineTo(sx + 13.5, sy - 18); ctx.lineTo(sx + 9.5, sy - 17); ctx.fill();
    ctx.fillStyle = '#3a2a00'; ctx.beginPath(); ctx.arc(sx + 7, sy - 20, 0.8, 0, TAU); ctx.fill();
    const tw = Math.sin(env.t * 3 + it.uid);
    if (tw > 0.5) { ctx.fillStyle = '#fff'; ctx.fillRect(sx - 4, sy - 13, 1.6, 1.6); ctx.fillRect(sx + 4, sy - 22, 1.2, 1.2); }
  },

  rope(ctx, def, it, c, env, pass) {
    if (pass) return;
    const alongX = it.rot % 2 === 0;
    const a = alongX ? [c.x + 0.12, c.y + 0.5] : [c.x + 0.5, c.y + 0.12];
    const b = alongX ? [c.x + 0.88, c.y + 0.5] : [c.x + 0.5, c.y + 0.88];
    for (const [px, py] of [a, b]) {
      ell(ctx, px, py, 0, 0.09, '#8a6a1a');
      const [sx, sy] = P(px, py, 0);
      line(ctx, [sx, sy], [sx, sy - 24], '#d9b23a', 2.2);
      ctx.fillStyle = '#f2d86a'; ctx.beginPath(); ctx.arc(sx, sy - 25, 2.4, 0, TAU); ctx.fill();
    }
    const [ax, ay] = P(a[0], a[1], 21), [bx, by] = P(b[0], b[1], 21);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 9, bx, by);
    ctx.strokeStyle = '#a01a2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
  },

  fountain(ctx, def, it, c, env, pass) {
    if (pass) return;
    const cx = c.x + 0.5, cy = c.y + 0.5;
    cyl(ctx, cx, cy, 0, 0.36, 9, '#f0ece2');
    const tiers = [[0.3, 9], [0.21, 17], [0.12, 25]];
    for (const [r, z] of tiers) {
      const [sx, sy] = P(cx, cy, z);
      ctx.fillStyle = 'rgba(246,231,161,0.55)'; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.ellipse(sx, sy, r * 45, r * 22.6, 0, 0, Math.PI); ctx.lineTo(sx - r * 45, sy - 7); ctx.ellipse(sx, sy - 7, r * 45, r * 22.6, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx, sy - 7, r * 45, r * 22.6, 0, 0, TAU); ctx.fillStyle = 'rgba(255,246,200,0.7)'; ctx.fill();
    }
    const [tx, ty] = P(cx, cy, 33);
    for (let k = 0; k < 5; k++) { const a = env.t * 2.4 + k * 1.3; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(tx + Math.cos(a) * (4 + k * 2.4) - 0.7, ty + 4 + ((env.t * 14 + k * 5) % 22), 1.4, 1.4); }
  },

  bucket(ctx, def, it, c, env, pass) {
    if (pass) return;
    const cx = c.x + 0.5, cy = c.y + 0.5;
    cyl(ctx, cx, cy, 0, 0.16, 9, '#8a929c');
    ell(ctx, cx, cy, 8, 0.13, '#4a6a8a');
  },

  trash(ctx, def, it, c, env, pass) {
    if (pass) return;
    const cx = c.x + 0.5, cy = c.y + 0.5;
    cyl(ctx, cx, cy, 0, 0.19, 17, '#3f5f4c');
    ell(ctx, cx, cy, 17, 0.2, '#2f4a3a');
    ell(ctx, cx, cy, 18, 0.1, '#1a1a1a');
  },

  mop(ctx, def, it, c, env, pass) {
    if (pass) return;
    box(ctx, c.x + 0.3, c.y + 0.38, 0, 0.36, 0.3, 10, '#e0c22a');
    const a = P(c.x + 0.48, c.y + 0.52, 8), b = P(c.x + 0.2, c.y + 0.2, 46);
    line(ctx, a, b, '#b89a6a', 1.6);
    ctx.fillStyle = '#d9d9e0'; ctx.fillRect(a[0] - 3.5, a[1] - 3, 7, 4.5);
  },

  atm(ctx, def, it, c, env, pass) {
    if (pass) return;
    const x = c.x + 0.25, y = c.y + 0.25;
    box(ctx, x, y, 0, 0.5, 0.5, 40, '#4a5a6a');
    faceArt(ctx, it.rot, x, y, 0.5, 0.5, (g, w) => {
      g.fillStyle = '#e8e8e8'; g.font = 'bold 5px sans-serif'; g.textAlign = 'center'; g.fillText('ATM', w / 2, -34);
      glow(g, '#7dff9a', env.night ? 6 : 1, () => { g.fillStyle = '#123a22'; g.fillRect(2.5, -31, w - 5, 9); });
      g.fillStyle = '#7dff9a'; g.fillRect(4, -29, w - 9, 1); g.fillRect(4, -26.5, w - 12, 1);
      g.fillStyle = '#2a333c'; g.fillRect(3, -19, w - 6, 8);
      g.fillStyle = '#8a98a8'; for (let k = 0; k < 6; k++) g.fillRect(4.5 + (k % 3) * 3, -17.5 + Math.floor(k / 3) * 3, 1.6, 1.6);
      g.fillStyle = '#111'; g.fillRect(3, -8, w - 6, 1.5);
    });
  },

  vending(ctx, def, it, c, env, pass) {
    if (pass) return;
    const x = c.x + 0.14, y = c.y + 0.22;
    box(ctx, x, y, 0, 0.72, 0.56, 48, '#b03a5a');
    faceArt(ctx, it.rot, x, y, 0.72, 0.56, (g, w) => {
      glow(g, '#ffb3d1', env.night ? 6 : 1, () => { g.fillStyle = '#1a1a26'; g.fillRect(2, -45, w - 9, 30); });
      const cols = ['#ffd45a', '#56e0ff', '#9be36b', '#ff8a3a', '#f2f2f2', '#c06bff'];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { g.fillStyle = cols[(r * 3 + k + it.uid) % cols.length]; g.fillRect(3.5 + k * ((w - 13) / 3), -43 + r * 7.2, (w - 13) / 3 - 1.5, 4.5); }
      g.fillStyle = '#2a2a33'; g.fillRect(w - 6, -45, 4, 14);
      g.fillStyle = '#111'; g.fillRect(3, -11, w - 10, 6);
    });
  },
};

/** Flat floor pieces (rugs, dance floors, disco sparkle) — drawn under everything. */
export function drawFlat(ctx, def, it, env) {
  const e = ext(it);
  if (def.draw === 'rug') {
    diamond(ctx, it.x + 0.04, it.y + 0.04, e.w - 0.08, e.h - 0.08, '#7a3b3b', 0, '#4a2020');
    diamond(ctx, it.x + 0.2, it.y + 0.2, e.w - 0.4, e.h - 0.4, null, 0, '#d9b26a');
    diamond(ctx, it.x + 0.45, it.y + 0.45, e.w - 0.9, e.h - 0.9, '#8f4a3a', 0, '#d9b26a');
    const [sx, sy] = P(it.x + e.w / 2, it.y + e.h / 2);
    ctx.fillStyle = '#d9b26a'; ctx.beginPath(); ctx.ellipse(sx, sy, 9, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(40,30,10,0.35)'; ctx.beginPath(); ctx.ellipse(sx + e.w * 9, sy + 4, 6, 2.6, 0.4, 0, TAU); ctx.fill(); // whatever that was
    return;
  }
  if (def.draw === 'dance') {
    const cols = ['#ff5fa2', '#56e0ff', '#ffd45a', '#9be36b', '#c06bff'];
    const beat = Math.floor(env.t * (env.music ? 2.5 : 0));
    for (let j = 0; j < e.h * 2; j++) {
      for (let i = 0; i < e.w * 2; i++) {
        const k = (i * 3 + j * 5 + beat * (1 + ((i + j) % 3))) % cols.length;
        const lit = env.music ? ((i + j + beat) % 2 === 0 ? 0.95 : 0.55) : 0.3;
        diamond(ctx, it.x + i / 2 + 0.02, it.y + j / 2 + 0.02, 0.46, 0.46, rgba(cols[k], env.night ? lit : lit * 0.7));
      }
    }
    diamond(ctx, it.x, it.y, e.w, e.h, null, 0, '#15151c');
    return;
  }
  if (def.draw === 'disco') {
    for (let k = 0; k < 9; k++) {
      const a = env.t * 0.9 + k * 0.7, r = 0.5 + (k % 3) * 0.55;
      ell(ctx, it.x + 0.5 + Math.cos(a) * r, it.y + 0.5 + Math.sin(a) * r, 0, 0.045, env.night ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.2)');
    }
  }
}

/** Does this cell have a piece that must draw in front of whoever stands on it? */
export function cellHasFront(def, it, c) {
  if (def.draw === 'disco') return true;
  if (def.draw === 'bar') return c.t === 'l' && barDir(it) >= 2;
  if (c.t === 's' && c.dir != null) return c.dir >= 2;
  return false;
}

export function drawItemCell(ctx, def, it, c, env, pass = 0) {
  const fn = DRAW[def.draw];
  if (fn) fn(ctx, def, it, c, env, pass);
}

// ───────────────────────── wall items ─────────────────────────
// Local space: origin at the floor under the middle of the slot; x in [-16,16];
// y is negative going up the wall.

const WALL = {
  darts(g, def, wi) {
    g.fillStyle = '#4a3524'; g.fillRect(-11, -62, 22, 26);
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let k = 0; k < 9; k++) g.fillRect(-14 + hash2(k, wi.uid, 2) * 28, -66 + hash2(k, wi.uid, 6) * 34, 0.9, 0.9);
    const rings = [[9, '#15151a'], [8, '#2f8a4a'], [7, '#e8e0c8'], [5, '#15151a'], [4, '#c0392b'], [3, '#e8e0c8'], [1.3, '#c0392b']];
    for (const [r, col] of rings) { g.fillStyle = col; g.beginPath(); g.arc(0, -49, r, 0, TAU); g.fill(); }
    g.strokeStyle = '#e8c23a'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(2, -51); g.lineTo(6, -55); g.moveTo(-4, -46); g.lineTo(-8, -43); g.stroke();
  },

  tv(g, def, wi, env) {
    g.fillStyle = '#111116'; g.fillRect(-15, -76, 30, 19);
    glow(g, '#8fb8ff', env.night ? 8 : 1, () => { g.fillStyle = '#2f7a3f'; g.fillRect(-14, -75, 28, 17); });
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.6; g.strokeRect(-12, -73, 24, 13);
    g.beginPath(); g.moveTo(0, -73); g.lineTo(0, -60); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.sin(env.t * 1.3) * 9, -66.5 + Math.cos(env.t * 2.1) * 4, 1, 0, TAU); g.fill();
    g.fillStyle = '#e03a3a'; for (let k = 0; k < 3; k++) g.fillRect(-9 + Math.sin(env.t + k * 2) * 3 + k * 2, -70 + k * 4, 1.4, 1.4);
    g.fillStyle = '#3a6ae0'; for (let k = 0; k < 3; k++) g.fillRect(6 + Math.cos(env.t * 1.2 + k) * 3 - k, -70 + k * 4, 1.4, 1.4);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(-14, -61, 28, 3);
  },

  poster(g, def, wi) {
    const h = hash2(wi.uid, 4, 9);
    g.save();
    g.translate(0, -52); g.rotate((h - 0.5) * 0.12);
    const bg = ['#c0392b', '#e8c23a', '#2a6fb0', '#2f8a4a', '#8a3ab0', '#e8873a'][Math.floor(h * 6)];
    g.fillStyle = '#e8e0c8'; g.fillRect(-9, -13, 18, 26);
    g.fillStyle = bg; g.fillRect(-8, -12, 16, 16);
    g.fillStyle = 'rgba(0,0,0,0.75)';
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(-4.5 + k * 4.5, -4, 1.8, 0, TAU); g.fill(); g.fillRect(-6 + k * 4.5, -2.4, 3, 6); }
    g.fillStyle = '#222'; g.fillRect(-7, 6, 14, 1.8); g.fillRect(-5, 9.2, 10, 1.2);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(9, 13); g.lineTo(4.5, 13); g.lineTo(9, 8); g.fill();
    g.restore();
  },

  neon(g, def, wi, env) {
    const col = def.light;
    const flick = env.flicker && Math.sin(env.t * 31 + wi.uid) > 0.82;
    const a = flick ? 0.25 : 1;
    g.save();
    g.globalAlpha *= a;
    g.lineCap = 'round'; g.lineJoin = 'round';
    glow(g, col, env.night ? 10 : 3, () => {
      g.strokeStyle = col; g.lineWidth = 1.8;
      if (def.style === 'art') {
        g.beginPath(); g.moveTo(-9, -76); g.lineTo(0, -66); g.lineTo(9, -76); g.closePath(); g.stroke();
        g.beginPath(); g.moveTo(0, -66); g.lineTo(0, -58); g.moveTo(-5, -58); g.lineTo(5, -58); g.stroke();
        g.strokeStyle = '#ff5fa2'; g.shadowColor = '#ff5fa2';
        g.beginPath(); g.arc(4, -72, 2, 0, TAU); g.stroke();
        g.beginPath(); g.moveTo(7, -78); g.lineTo(-1, -68); g.stroke();
      } else {
        g.strokeRect(-7, -74, 11, 15);
        g.beginPath(); g.arc(5.5, -66, 4, -Math.PI / 2, Math.PI / 2); g.stroke();
        g.strokeStyle = '#fff2c9'; g.shadowColor = '#fff2c9';
        g.beginPath(); g.moveTo(-7, -76); g.quadraticCurveTo(-4, -80, -1.5, -76.5); g.quadraticCurveTo(1, -80, 4, -76); g.stroke();
      }
    });
    g.restore();
  },

  lights(g, def, wi, env) {
    g.strokeStyle = '#1a1a22'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(-16, -78); g.quadraticCurveTo(0, -66, 16, -78); g.stroke();
    const cols = ['#ffe6a8', '#ff8a8a', '#8ad0ff', '#a8ffb0', '#ffb8f0'];
    for (let k = 0; k < 5; k++) {
      const u = (k + 0.5) / 5, x = -16 + u * 32, y = -78 + 12 * (1 - Math.pow(2 * u - 1, 2)) * 0.5 * 2 * 0.5 + 0;
      const yy = -78 + 6 * (1 - Math.pow(2 * u - 1, 2)) + 1.5 + y * 0;
      const on = !env.flicker || Math.sin(env.t * 17 + k * 3 + wi.uid) < 0.8;
      glow(g, cols[k], env.night && on ? 7 : 0, () => { g.fillStyle = on ? cols[k] : shade('#888888', -0.3); g.beginPath(); g.arc(x, yy, 1.7, 0, TAU); g.fill(); });
    }
  },

  mirror(g) {
    g.fillStyle = '#8a6a2a'; g.fillRect(-14, -78, 28, 22);
    const gr = g.createLinearGradient(-12, -76, 12, -58);
    gr.addColorStop(0, '#dfe9f2'); gr.addColorStop(0.5, '#9fb2c6'); gr.addColorStop(1, '#c9d6e4');
    g.fillStyle = gr; g.fillRect(-12, -76, 24, 18);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-8, -60); g.lineTo(-2, -74); g.moveTo(-4, -60); g.lineTo(1, -71); g.stroke();
  },

  art(g, def, wi) {
    g.fillStyle = '#1c1c22'; g.fillRect(-12, -70, 24, 28);
    g.fillStyle = '#f2ecdc'; g.fillRect(-10.5, -68.5, 21, 25);
    const h = (k) => hash2(wi.uid, k, 21);
    g.fillStyle = ['#c0392b', '#2a6fb0', '#e8c23a'][Math.floor(h(1) * 3)];
    g.beginPath(); g.arc(-3 + h(2) * 6, -60 + h(3) * 6, 5, 0, TAU); g.fill();
    g.fillStyle = ['#111', '#2f8a4a', '#8a3ab0'][Math.floor(h(4) * 3)];
    g.beginPath(); g.moveTo(-8, -46); g.lineTo(2 + h(5) * 6, -47); g.lineTo(-3, -57); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-9, -66 + h(6) * 4); g.lineTo(9, -50 + h(7) * 4); g.stroke();
  },

  wc(g, def, wi, env) {
    const q = def.wc;
    g.fillStyle = '#15151a'; g.fillRect(-11, -50, 22, 50);
    g.save();
    if (q < 0) { g.translate(-9, 0); g.rotate(0.035); g.translate(9, 0); }
    g.fillStyle = q < 0 ? '#5d5f4c' : q === 0 ? '#6a7f93' : '#4a2f22';
    g.fillRect(-9, -48, 18, 48);
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.8; g.strokeRect(-7, -45, 14, 18); g.strokeRect(-7, -23, 14, 19);
    g.fillStyle = q > 0 ? '#e6c14a' : '#9a9aa2'; g.beginPath(); g.arc(6, -23, 1.4, 0, TAU); g.fill();
    if (q < 0) {
      g.fillStyle = 'rgba(40,50,20,0.45)';
      g.beginPath(); g.ellipse(-3, -8, 5, 7, 0.3, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(4, -36, 3, 5, -0.2, 0, TAU); g.fill();
      g.save(); g.translate(0, -38); g.rotate(-0.15);
      g.fillStyle = '#d8d2b8'; g.fillRect(-6, -4, 12, 7);
      g.fillStyle = '#7a1f1f'; g.font = 'bold 6px sans-serif'; g.textAlign = 'center'; g.fillText('WC', 0, 1.6);
      g.restore();
    } else {
      g.fillStyle = q > 0 ? '#e6c14a' : '#e8e8ee'; g.fillRect(-5, -42, 10, 8);
      g.fillStyle = q > 0 ? '#4a2f22' : '#2a3a4a'; g.font = 'bold 5.5px sans-serif'; g.textAlign = 'center'; g.fillText('WC', 0, -35.8);
    }
    g.restore();
    if (q < 0) {
      g.fillStyle = '#111';
      for (let k = 0; k < 3; k++) g.fillRect(Math.cos(env.t * 3 + k * 2.1) * (7 + k * 2), -30 + Math.sin(env.t * 4.3 + k) * 10 - k * 6, 1.1, 1.1);
    }
    if (q > 0) glow(g, '#ffd9a0', env.night ? 8 : 0, () => { g.fillStyle = '#ffe6b8'; g.fillRect(-2.5, -60, 5, 5); });
  },

  fryer(g, def, wi, env) {
    g.fillStyle = '#2a2a33'; g.fillRect(-14, -50, 28, 30);
    glow(g, '#ffcf8a', env.night ? 9 : 2, () => { g.fillStyle = '#5a2f14'; g.fillRect(-12, -48, 24, 22); });
    const gr = g.createLinearGradient(0, -48, 0, -26);
    gr.addColorStop(0, 'rgba(255,190,90,0.85)'); gr.addColorStop(1, 'rgba(120,50,10,0.3)');
    g.fillStyle = gr; g.fillRect(-12, -48, 24, 22);
    g.fillStyle = '#9aa0aa'; g.fillRect(-15, -26, 30, 3.4);
    g.fillStyle = '#c0392b'; g.fillRect(-7, -33, 7, 7);
    g.strokeStyle = '#f2d24a'; g.lineWidth = 1;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-6 + k * 1.7, -32); g.lineTo(-6.5 + k * 2, -38 - (k % 2) * 2); g.stroke(); }
    glow(g, '#ff8a3a', env.night ? 7 : 1, () => { g.fillStyle = '#ff8a3a'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('EATS', 0, -54); });
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let k = 0; k < 3; k++) { const u = (env.t * 0.5 + k / 3) % 1; g.beginPath(); g.arc(4 + Math.sin(u * 6 + k) * 2.5, -36 - u * 22, 2 + u * 3, 0, TAU); g.fill(); }
  },
};

export function drawWallItem(ctx, def, wi, env) {
  const fn = WALL[def.draw];
  if (fn) fn(ctx, def, wi, env);
}

/**
 * Small catalogue thumbnail of an item, drawn with the same code as the world.
 * opts.scale: canvas pixels per unit of `size` (default: the screen's);
 * opts.flat: leave out soft glows, for a thumbnail that is about to become pixel art.
 */
export function itemIcon(def, size = 56, opts = {}) {
  const cv = document.createElement('canvas');
  const dpr = opts.scale || Math.min(2, window.devicePixelRatio || 1);
  cv.width = size * dpr; cv.height = size * dpr;
  cv.style.width = size + 'px'; cv.style.height = size + 'px';
  const ctx = cv.getContext('2d');
  if (opts.flat) muteGlow(ctx);
  ctx.scale(dpr, dpr);
  const env = { t: 1.2, night: false, music: false, flicker: false };
  if (def.wall) {
    const s = size / 60;
    ctx.translate(size / 2, size * 0.98);
    ctx.scale(s, s);
    ctx.translate(0, def.high ? 26 : 2);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(-22, -88, 44, 88);
    drawWallItem(ctx, def, { uid: 3, wall: 'N', pos: 0 }, env);
    return cv;
  }
  // Draw oversized on a scratch canvas, then crop to what was actually
  // painted, so a stool fills its button as well as a booth does.
  const it = { uid: 3, type: def.id, x: 0, y: 0, rot: 0 };
  const cells = itemCells(it);
  const w = Math.max(...cells.map((c) => c.dx)) + 1, h = Math.max(...cells.map((c) => c.dy)) + 1;
  const spanX = (w + h) * 32, spanY = (w + h) * 16 + 46;
  const T = Math.round(size * dpr * 2.5);
  const tmp = document.createElement('canvas');
  tmp.width = tmp.height = T;
  const tc = tmp.getContext('2d', { willReadFrequently: true });
  if (opts.flat) muteGlow(tc);
  const s = Math.min(T / spanX, T / spanY) * 0.96;
  tc.translate(T / 2, T / 2);
  tc.scale(s, s);
  const [mx, my] = P(w / 2, h / 2, 18);
  tc.translate(-mx, -my);
  if (cells.some((c) => c.t === 'f')) drawFlat(tc, def, it, env);
  const order = cells.slice().sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const c of order) if (c.t !== 'f') drawItemCell(tc, def, it, c, env, 0);
  for (const c of order) if (cellHasFront(def, it, c)) drawItemCell(tc, def, it, c, env, 1);

  let x0 = T, y0 = T, x1 = -1, y1 = -1;
  const px = tc.getImageData(0, 0, T, T).data;
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      if (px[(y * T + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (x1 < x0) { ctx.drawImage(tmp, 0, 0, cv.width, cv.height); return cv; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const k = Math.min((cv.width * 0.92) / bw, (cv.height * 0.92) / bh, 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tmp, x0, y0, bw, bh, (cv.width - bw * k) / 2, (cv.height - bh * k) / 2, bw * k, bh * k);
  return cv;
}
