// The city around the bar: sky, three layers of distant skyline, the floating
// block of earth the street sits on, and the buildings behind and beside the
// bar. All of it is drawn from the scene description with shapes and noise.

import { P, box, cyl, poly, shade, mix, rgba, onFaceX, onFaceY, onGround } from './iso.js';
import { hash2 } from './rng.js';
import { PAD } from './grid.js';
import { texRect, soft } from './tex.js';
import { FONT, SLAB_T } from './scenedata.js';

const TAU = Math.PI * 2;

// ───────────────────────── sky ─────────────────────────

/** Four stops, zenith to horizon. The last one doubles as the haze colour. */
export function skyColors(env) {
  const w = env.weather;
  if (env.night) {
    if (w === 'storm' || w === 'rain') return ['#04050b', '#0e1120', '#1c1f36', '#2e2c48'];
    if (w === 'fog') return ['#0b0c15', '#1a1b2b', '#2f3048', '#43435a'];
    return ['#03030d', '#0d0a2a', '#2a1752', '#6a3266'];
  }
  if (w === 'rain' || w === 'storm') return ['#56667a', '#7e8c9a', '#a3aab0', '#b9b7ae'];
  if (w === 'fog') return ['#8b98a4', '#b0b9be', '#cbcfcc', '#d8d4c8'];
  if (w === 'heat') return ['#3a74b8', '#8fbcdc', '#f6dca6', '#ffb26a'];
  return ['#2f5c9c', '#79a3cc', '#f0c9a0', '#f7996c'];
}

function cloud(ctx, x, y, s, top, bot, a) {
  for (const [dx, dy, r] of [[0, 4, 62], [44, 10, 46], [-46, 12, 44], [10, -8, 40], [-18, -2, 34], [70, 16, 30]]) soft(ctx, bot, x + dx * s, y + (dy + 8) * s, r * s * 1.25, r * s * 0.46, a * 0.8);
  for (const [dx, dy, r] of [[0, 0, 54], [40, 6, 38], [-42, 8, 36], [10, -12, 34], [-16, -6, 28]]) soft(ctx, top, x + dx * s, y + dy * s, r * s * 1.2, r * s * 0.4, a);
}

function moon(c, env, r, full) {
  c.save();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  const mg = c.createLinearGradient(-r, -r, r, r);
  mg.addColorStop(0, '#fffbe8'); mg.addColorStop(1, '#e6d6a8');
  c.fillStyle = mg; c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = 'rgba(170,150,120,0.35)';
  for (const [dx, dy, cr] of [[-8, -6, 5], [7, 3, 6.5], [-3, 10, 3.5], [9, -11, 3], [-13, 5, 2.5]]) { c.beginPath(); c.arc(dx, dy, cr, 0, TAU); c.fill(); }
  if (!full) { c.fillStyle = skyColors(env)[0]; c.globalAlpha = 0.94; c.beginPath(); c.arc(11, -5, r * 0.95, 0, TAU); c.fill(); c.globalAlpha = 1; }
  c.restore();
}

function saucer(c, env) {
  c.fillStyle = '#b4f5e0'; c.beginPath(); c.ellipse(0, -5, 11, 9, 0, Math.PI, 0); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-3, -9, 3.5, 2, -0.4, 0, TAU); c.fill();
  const hull = c.createLinearGradient(0, -8, 0, 8);
  hull.addColorStop(0, '#d6dae6'); hull.addColorStop(1, '#6a6f84');
  c.fillStyle = hull; c.beginPath(); c.ellipse(0, 0, 30, 8, 0, 0, TAU); c.fill();
  c.fillStyle = '#4e5368'; c.beginPath(); c.ellipse(0, 2.5, 22, 4.5, 0, 0, Math.PI); c.fill();
  for (const [lx, ly, col] of saucerLights(env.t)) { c.fillStyle = col; c.beginPath(); c.arc(lx, ly, 1.7, 0, TAU); c.fill(); }
}

function saucerLights(t) {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const on = (Math.floor(t * 4) + k) % 5 === 0;
    out.push([-20 + k * 10, 0.5 + (k === 2 ? 1.5 : Math.abs(k - 2) === 1 ? 1 : 0), on ? '#fff6a0' : ['#ff5fa2', '#56e0ff', '#9be36b'][k % 3]]);
  }
  return out;
}

/**
 * The sky. `art` is for pixel art: { u, sprite(id, sig, box, paint, x, y) },
 * where u is the pitch of the pixel grid — the stars land on it — and sprite
 * draws a solid thing (the moon, the sun, a visitor) as a pixel sprite at
 * (x, y), answering false if it could not. Gradients, glows and clouds are
 * light and weather, and stay soft either way.
 */
export function drawSky(ctx, W, H, env, hz, art = null) {
  const c = skyColors(env);
  const N = env.night;
  const u = art ? art.u : 0;
  const put = (id, sig, x, y, half, paint) => {
    if (u) { x = Math.round(x / u) * u; y = Math.round(y / u) * u; }
    if (art && art.sprite(id, sig, [-half, -half, half, half], paint, x, y)) return;
    ctx.save(); ctx.translate(x, y); paint(ctx, env); ctx.restore();
  };
  const below = ctx.createLinearGradient(0, hz, 0, Math.max(hz + 1, H));
  below.addColorStop(0, c[3]); below.addColorStop(0.45, N ? '#150d2a' : mix(c[3], '#59688a', 0.55)); below.addColorStop(1, N ? '#07050f' : '#3d4a6a');
  ctx.fillStyle = below; ctx.fillRect(0, 0, W, H);
  const gr = ctx.createLinearGradient(0, 0, 0, hz);
  gr.addColorStop(0, c[0]); gr.addColorStop(0.42, c[1]); gr.addColorStop(0.8, c[2]); gr.addColorStop(1, c[3]);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, Math.max(1, hz));
  const clear = env.weather === 'clear' || env.weather === 'heat';
  if (N) {
    if (clear) {
      // a faint band of galaxy, then the stars
      for (let k = 0; k < 7; k++) soft(ctx, k % 2 ? '#5a3a9a' : '#2a4a9a', W * (0.1 + k * 0.14), hz * (0.18 + 0.05 * Math.sin(k * 1.7)), 240, 90, 0.1);
      for (let i = 0; i < 170; i++) {
        const tw = 0.5 + 0.5 * Math.sin(env.t * (0.4 + hash2(i, 3, 77) * 1.2) + i * 1.7);
        const b = hash2(i, 4, 77);
        let x = hash2(i, 1, 77) * W, y = hash2(i, 2, 77) * hz * 0.8;
        ctx.fillStyle = `rgba(${b > 0.7 ? '255,236,210' : '220,230,255'},${0.14 + 0.6 * tw * b})`;
        if (u) {
          // whole pixels, on the grid
          x = Math.round(x / u) * u; y = Math.round(y / u) * u;
          const s = b > 0.93 ? 2 * u : u;
          ctx.fillRect(x, y, s, s);
          if (b > 0.96) { ctx.fillRect(x - 2 * u, y, s + 4 * u, u); ctx.fillRect(x, y - 2 * u, u, s + 4 * u); }
          continue;
        }
        const s = b > 0.93 ? 2.2 : b > 0.6 ? 1.5 : 1;
        ctx.fillRect(x, y, s, s);
        if (b > 0.96) { ctx.fillRect(x - 3, y + 0.6, 8, 0.8); ctx.fillRect(x + 0.6, y - 3, 0.8, 8); }
      }
    }
    // the glow of a city that never quite sleeps
    soft(ctx, env.weather === 'clear' ? '#c0508a' : '#5a5a8a', W * 0.5, hz, W * 0.75, 190, 0.34);
    soft(ctx, '#ff9a6a', W * 0.62, hz + 10, W * 0.4, 90, clear ? 0.2 : 0.08);
    if (env.weather !== 'storm') {
      const mx = W * 0.83, my = Math.max(64, hz * 0.2), r = 25;
      const full = env.special === 'fullmoon';
      soft(ctx, '#ffe9c0', mx, my, r * (full ? 7 : 4.6), r * (full ? 7 : 4.6), full ? 0.34 : 0.2);
      put('moon', full ? 'full' : '', mx, my, r + 2, (g, e) => moon(g, e, r, full));
    }
    const nc = clear ? 4 : 9;
    for (let k = 0; k < nc; k++) {
      const cx = ((hash2(k, 1, 5) * (W + 500) + env.t * (2 + k * 0.7)) % (W + 500)) - 250, cy = hz * (0.12 + hash2(k, 2, 5) * 0.5);
      cloud(ctx, cx, cy, 0.9 + hash2(k, 3, 5) * 0.9, clear ? '#4a3a7a' : '#3a3c58', clear ? '#1a1238' : '#15161f', clear ? 0.3 : 0.55);
    }
    if (env.special === 'saucer') {
      const ux = W * 0.56 + Math.sin(env.t * 0.23) * 90, uy = Math.max(46, hz * 0.17) + Math.sin(env.t * 0.9) * 5;
      const beam = ctx.createLinearGradient(0, uy, 0, uy + 190);
      beam.addColorStop(0, 'rgba(140,255,210,0.22)'); beam.addColorStop(1, 'rgba(140,255,210,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(ux - 9, uy + 4); ctx.lineTo(ux + 9, uy + 4); ctx.lineTo(ux + 52, uy + 190); ctx.lineTo(ux - 52, uy + 190); ctx.fill();
      soft(ctx, '#8affd0', ux, uy, 70, 30, 0.35);
      for (const [lx, ly, col] of saucerLights(env.t)) soft(ctx, col, ux + lx, uy + ly, 7, 7, 0.5);
      put('saucer', '', ux, uy, 34, saucer);
    }
  } else {
    const sx = W * 0.13, sy = Math.max(60, hz - 78);
    if (clear) {
      soft(ctx, '#ffd9a0', sx, sy, 520, 300, 0.55);
      soft(ctx, '#fff0cc', sx, sy, 150, 150, 0.85);
      put('sun', '', sx, sy, 28, (g) => { g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill(); });
      soft(ctx, '#ffb070', W * 0.5, hz - 4, W * 0.8, 60, 0.4);
    }
    const nc = clear ? 5 : env.weather === 'fog' ? 3 : 11;
    for (let k = 0; k < nc; k++) {
      const cx = ((hash2(k, 1, 5) * (W + 500) + env.t * (3 + k)) % (W + 500)) - 250, cy = hz * (0.1 + hash2(k, 2, 5) * 0.5);
      if (clear) cloud(ctx, cx, cy, 0.8 + hash2(k, 3, 5) * 0.8, '#fff4e4', '#f0a48a', 0.6);
      else cloud(ctx, cx, cy, 1.2 + hash2(k, 3, 5) * 1.2, '#c6ccd2', '#7c8894', 0.62);
    }
  }
}

/** Lightning: a flash over everything plus, on the first beat, a bolt. */
export function drawFlash(ctx, W, H, env, hz) {
  if (!(env.flash > 0)) return;
  ctx.fillStyle = `rgba(214,224,255,${0.3 * env.flash})`; ctx.fillRect(0, 0, W, H);
  if (env.flash >= 1) {
    const lap = Math.floor(env.t / 7.3);
    let x = W * (0.2 + hash2(lap, 4, 9) * 0.6), y = 0;
    ctx.strokeStyle = '#f4f6ff'; ctx.lineWidth = 2.2; ctx.lineJoin = 'bevel';
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; y < hz * 0.9; s++) { x += (hash2(lap, s, 5) - 0.5) * 60; y += 18 + hash2(lap, s, 6) * 34; ctx.lineTo(x, y); }
    ctx.stroke();
    soft(ctx, '#cfd8ff', x, y * 0.5, 240, y * 0.7, 0.3);
  }
}

// Distant towers in three depth layers, each sinking further into the haze.
// A layer is flat, so it can be drawn once and slid sideways for parallax.
export const SKY_PAR = [0.1, 0.17, 0.26];
export const SKY_SIZE = [0.46, 0.6, 0.78];

/**
 * One layer of towers. x0 is where the layer's own origin sits, hz the
 * horizon and kk its scale; nothing wholly outside lo…W is drawn. With u > 0
 * every edge lands on a grid of that pitch, for pixel art.
 */
export function skylineLayer(ctx, sc, env, L, kk, x0, hz, W = Infinity, u = 0, lo = 0) {
  const N = env.night;
  const haze = N ? null : skyColors(env)[3];   // by night the towers are the same in any weather
  const tone = N ? ['#231a4c', '#181238', '#0d0a24'][L] : [mix('#8fa2bc', haze, 0.55), mix('#6f819c', haze, 0.32), mix('#55627c', haze, 0.14)][L];
  const q = u ? (v) => Math.round(v / u) * u : (v) => v;
  const m = u ? (v) => Math.max(u, Math.round(v / u) * u) : (v) => v;   // a size that survives the grid
  for (const s of sc.skyline) {
    if (s.L !== L) continue;
    const x = q(x0 + s.x * kk), bw = m(s.w * kk), bh = m(s.h * kk);
    if (x + bw < lo || x > W) continue;
    const yt = q(hz - bh), top = s.top ? m(s.top * kk) : 0;
    ctx.fillStyle = tone; ctx.fillRect(x, yt, bw, bh + 2);
    if (top) ctx.fillRect(q(x + bw * 0.22), yt - top, m(bw * 0.56), top + 1);
    // the side away from the light
    ctx.fillStyle = N ? 'rgba(0,0,8,0.3)' : 'rgba(20,24,60,0.2)';
    const sx = q(x + bw * 0.64);
    ctx.fillRect(sx, yt, x + bw - sx, bh + 2);
    if (!N) { ctx.fillStyle = 'rgba(255,214,170,0.22)'; ctx.fillRect(x, yt, u || 1.5, bh); }
    if (s.spire) { ctx.fillStyle = tone; ctx.fillRect(q(x + bw / 2 - 1), yt - top - m(30 * kk), u || 2, m(30 * kk) + 1); }
    if (N) {
      const cols = Math.max(2, Math.floor(bw / (L === 2 ? 5 : 6))), rows = Math.max(3, Math.floor(bh / (L === 2 ? 7 : 9)));
      const dens = 0.16 + hash2(s.id, 9, 3) * 0.3;
      const ww = m(L === 2 ? 2.2 : 1.6), wh = m(L === 2 ? 2.8 : 2);
      // on a grid the windows keep an even pitch, or they would look scattered
      const px = u ? Math.max(ww + u, Math.floor((bw - 4) / cols / u) * u) : (bw - 4) / cols, py = u ? Math.max(wh + u, Math.floor((bh - 6) / rows / u) * u) : (bh - 6) / rows;
      const wx = q(x + 2), wy = q(yt + 4);
      for (let r = 0; r < rows; r++) {
        for (let cc = 0; cc < cols; cc++) {
          const hv = hash2(cc + s.id * 31, r, 9);
          if (hv > dens) continue;
          if (wx + cc * px + ww > x + bw - (u || 1) || wy + r * py + wh > hz) continue;
          ctx.fillStyle = hv < dens * 0.25 ? `rgba(170,214,255,${0.3 + L * 0.2})` : `rgba(255,214,140,${0.28 + L * 0.22})`;
          ctx.fillRect(wx + cc * px, wy + r * py, ww, wh);
        }
      }
    } else if (L > 0) {
      ctx.fillStyle = 'rgba(20,30,60,0.1)';
      const step = m(6 * kk + 2), lx = x + (u ? u : 2);
      for (let yy = q(yt + 5); yy < hz; yy += step) ctx.fillRect(lx, yy, bw - 2 * (lx - x), u || 1.4);
    }
  }
}

/** How far above the horizon layer L reaches between lo and hi (0 if nothing stands there). */
export function skylineRise(sc, L, kk, lo, hi) {
  let top = 0;
  for (const s of sc.skyline) {
    if (s.L !== L || (s.x + s.w) * kk < lo || s.x * kk > hi) continue;
    top = Math.max(top, (s.h + s.top + (s.spire ? 30 : 0)) * kk);
  }
  return top;
}

/** The haze a skyline layer stands in. */
export function skylineHaze(ctx, env, L, kk, hz, W) {
  const haze = skyColors(env)[3];
  const gr = ctx.createLinearGradient(0, hz - 210 * kk, 0, hz);
  gr.addColorStop(0, rgba(haze, 0)); gr.addColorStop(1, rgba(haze, L === 2 ? 0.72 : 0.9));
  ctx.fillStyle = gr; ctx.fillRect(0, hz - 210 * kk, W, 210 * kk + 3);
}

export function drawSkyline(ctx, sc, env, W, hz, ox, k) {
  for (let L = 0; L < 3; L++) {
    const kk = SKY_SIZE[L] * k;
    skylineLayer(ctx, sc, env, L, kk, W / 2 - ox * SKY_PAR[L], hz, W);
    skylineHaze(ctx, env, L, kk, hz, W);
  }
}

// ───────────────────────── the block ─────────────────────────

function strata(g, wpx, seed, N, face) {
  const T = SLAB_T;
  g.save();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(wpx, 0);
  for (let x = wpx; x >= 0; x -= 14) g.lineTo(Math.max(0, x), T - 16 + hash2(Math.round(x / 14), face, seed) * 16);
  g.closePath(); g.clip();
  const gr = g.createLinearGradient(0, 0, 0, T);
  gr.addColorStop(0, N ? '#2a2430' : '#7a6450'); gr.addColorStop(0.4, N ? '#1d1824' : '#5c4636'); gr.addColorStop(1, N ? '#0b0914' : '#2c2224');
  g.fillStyle = gr; g.fillRect(0, 0, wpx, T);
  texRect(g, 'blotch', 0, 0, wpx, T, 0.9);
  texRect(g, 'speckle', 0, 0, wpx, T, 0.7);
  g.fillStyle = N ? 'rgba(0,0,0,0.3)' : 'rgba(30,18,10,0.28)';
  for (const y of [15, 27, 37]) for (let x = 0; x < wpx; x += 26) g.fillRect(x + hash2(x, y, seed) * 8, y + hash2(y, x, seed) * 3, 14 + hash2(x, y + 1, seed) * 10, 1.4);
  for (let k = 0; k < wpx / 40; k++) {
    const x = hash2(k, 11 + face, seed) * wpx, y = 12 + hash2(k, 12 + face, seed) * 26, r = 2 + hash2(k, 13, seed) * 4;
    g.fillStyle = N ? '#2c2a38' : '#8f8578'; g.beginPath(); g.ellipse(x, y, r * 1.3, r, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.6, r * 0.35, 0, 0, TAU); g.fill();
  }
  // the pavement's own thickness, and a couple of pipes that go nowhere
  g.fillStyle = N ? '#3a3a48' : '#aaa9a2'; g.fillRect(0, 0, wpx, 5);
  g.fillStyle = N ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.25)'; g.fillRect(0, 5, wpx, 2.5);
  for (let k = 0; k < 2; k++) {
    const x = wpx * (0.22 + k * 0.5 + hash2(k, 20 + face, seed) * 0.12), y = 17 + k * 6;
    g.fillStyle = N ? '#30303c' : '#6a6c74'; g.beginPath(); g.ellipse(x, y, 5, 5.6, 0, 0, TAU); g.fill();
    g.fillStyle = '#0c0b12'; g.beginPath(); g.ellipse(x, y, 3.2, 3.8, 0, 0, TAU); g.fill();
    g.fillStyle = N ? 'rgba(90,120,170,0.3)' : 'rgba(70,100,120,0.4)'; g.fillRect(x - 1, y + 3, 2, 14);
  }
  g.restore();
}

/** The two cut faces of the block: earth, rubble, pipes. */
export function drawSlabFaces(ctx, sc, env) {
  const { x0, x1, y0, y1 } = sc.slab;
  const N = env.night;
  onFaceY(ctx, x0, y1, (g) => strata(g, (x1 - x0) * 32, sc.seed, N, 0));
  onFaceX(ctx, x1, y1, (g) => { strata(g, (y1 - y0) * 32, sc.seed, N, 1); g.fillStyle = 'rgba(4,4,20,0.3)'; g.fillRect(0, 0, (y1 - y0) * 32, SLAB_T); });
}

/** Its top, which the street and the buildings then cover. */
export function drawSlabTop(ctx, sc, env) {
  const { x0, x1, y0, y1 } = sc.slab;
  poly(ctx, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], env.night ? '#191922' : '#4c4d55');
}

export function drawSlab(ctx, sc, env) {
  drawSlabFaces(ctx, sc, env);
  drawSlabTop(ctx, sc, env);
}

// ───────────────────────── buildings ─────────────────────────

function fireEscape(g, wpx, top, rowH, floorY) {
  const fx = wpx - 35;
  g.lineWidth = 1.1;
  for (let y = top + 20; y < floorY - 12; y += rowH) {
    g.fillRect(fx - 1, y, 32, 2.2);
    g.strokeRect(fx, y - 9, 30, 9);
    g.beginPath();
    for (let x = fx + 5; x < fx + 30; x += 5) { g.moveTo(x, y - 9); g.lineTo(x, y); }
    if (y + rowH < floorY - 12) {
      g.moveTo(fx + 5, y + 2); g.lineTo(fx + 19, y + rowH - 9); g.moveTo(fx + 9, y + 2); g.lineTo(fx + 23, y + rowH - 9);
      for (let s = 0.15; s < 1; s += 0.17) { g.moveTo(fx + 5 + s * 14, y + 2 + s * (rowH - 11)); g.lineTo(fx + 9 + s * 14, y + 2 + s * (rowH - 11)); }
    } else {
      g.moveTo(fx + 22, y + 2); g.lineTo(fx + 22, y + 16); g.moveTo(fx + 27, y + 2); g.lineTo(fx + 27, y + 16);
      for (let s = 5; s < 16; s += 4) { g.moveTo(fx + 22, y + s); g.lineTo(fx + 27, y + s); }
    }
    g.stroke();
  }
}

function shopArt(g, art, x, y, w, h, col, N) {
  g.save(); g.translate(x + w / 2, y + h / 2);
  const ink = N ? 'rgba(40,20,10,0.75)' : 'rgba(20,24,34,0.7)';
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 1.4; g.lineCap = 'round';
  if (art === 'pawn') { g.fillStyle = N ? '#7a5a10' : '#d8b24a'; for (const [dx, dy] of [[-6, 2], [6, 2], [0, -6]]) { g.beginPath(); g.arc(dx, dy, 4, 0, TAU); g.fill(); } }
  else if (art === 'wash') { for (const dx of [-12, 0, 12]) { g.fillRect(dx - 5, -6, 10, 13); g.fillStyle = N ? '#ffe9b8' : '#cfe4ee'; g.beginPath(); g.arc(dx, 1, 3.4, 0, TAU); g.fill(); g.fillStyle = ink; } }
  else if (art === 'cloud') { for (const [dx, dy, r] of [[-7, 2, 5], [0, -2, 6.5], [8, 2, 5]]) { g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill(); } }
  else if (art === 'bars') { for (let dx = -12; dx <= 12; dx += 6) g.fillRect(dx - 1, -9, 2, 18); g.fillRect(-14, -9, 28, 2); g.fillRect(-14, 7, 28, 2); }
  else if (art === 'key') { g.beginPath(); g.arc(-8, 0, 5, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-3, 0); g.lineTo(12, 0); g.moveTo(8, 0); g.lineTo(8, 4); g.moveTo(12, 0); g.lineTo(12, 5); g.stroke(); }
  else { g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, TAU); g.stroke(); g.fillStyle = N ? col : ink; g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill(); for (const a of [-2.2, -1.57, -0.94]) { g.beginPath(); g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8 - 1); g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12 - 1); g.stroke(); } }
  g.restore();
}

function shopfront(g, wpx, b, env) {
  const s = b.shop, N = env.night;
  // ground-floor band
  g.fillStyle = N ? '#15131d' : '#3c3a44'; g.fillRect(0, -60, wpx, 60);
  texRect(g, 'grit', 0, -60, wpx, 60, 0.7);
  const wx = 9, ww = wpx - 54, dx = wpx - 38;
  if (s.shut) {
    // roll shutter, and a tag that definitely means something to somebody
    g.fillStyle = N ? '#262733' : '#8d9098'; g.fillRect(wx, -36, ww, 31);
    g.fillStyle = N ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.22)';
    for (let y = -34; y < -5; y += 3.4) g.fillRect(wx, y, ww, 1);
    g.fillStyle = 'rgba(255,255,255,0.1)';
    for (let y = -35.6; y < -5; y += 3.4) g.fillRect(wx, y, ww, 0.8);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const tag = ['#ff5fa2', '#56e0ff', '#9be36b', '#ffd45a'][Math.floor(hash2(1, 2, b.seed) * 4)];
    for (const [lw, col] of [[4.4, 'rgba(10,8,20,0.6)'], [2.4, tag]]) {
      g.strokeStyle = col; g.lineWidth = lw;
      g.beginPath(); g.moveTo(wx + 8, -12); g.bezierCurveTo(wx + 18, -36, wx + 28, -2, wx + 38, -22); g.bezierCurveTo(wx + 44, -32, wx + 54, -8, wx + ww - 8, -20); g.stroke();
    }
  } else {
    // display window
    g.fillStyle = N ? '#0b0a12' : '#20222c'; g.fillRect(wx - 2, -38, ww + 4, 35);
    if (N) {
      const gr = g.createLinearGradient(0, -36, 0, -5);
      gr.addColorStop(0, '#ffe2a6'); gr.addColorStop(1, '#f0a85a');
      g.fillStyle = gr;
    } else g.fillStyle = '#5a7088';
    g.fillRect(wx, -36, ww, 31);
    if (!N) { g.fillStyle = 'rgba(200,228,245,0.5)'; g.fillRect(wx, -36, ww, 12); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(wx + 6, -5); g.lineTo(wx + 22, -36); g.lineTo(wx + 32, -36); g.lineTo(wx + 16, -5); g.fill(); }
    shopArt(g, s.art, wx, -34, ww, 22, s.col, N);
    g.fillStyle = N ? 'rgba(60,30,10,0.5)' : 'rgba(20,24,34,0.45)'; g.fillRect(wx, -12, ww, 7);
    g.fillStyle = N ? '#0b0a12' : '#20222c'; g.fillRect(wx + ww / 2 - 1, -36, 2, 31);
  }
  // door with a step
  g.fillStyle = N ? '#100e16' : '#4a342a'; g.fillRect(dx, -38, 24, 38);
  g.fillStyle = N ? (s.shut ? '#0a0c1a' : '#ffcf8a') : '#62788c'; g.fillRect(dx + 4, -34, 16, 16);
  g.fillStyle = N ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.25)'; g.fillRect(dx + 4, -15, 16, 12);
  g.fillStyle = '#d8b24a'; g.fillRect(dx + 19, -17, 2, 4);
  g.fillStyle = N ? '#2a2a34' : '#8f8f8a'; g.fillRect(dx - 2, -3, 28, 3);
  // awning
  const ac = N ? mix(s.awn, '#0a0a20', 0.62) : s.awn, ac2 = N ? mix('#f0e6d0', '#0a0a20', 0.62) : '#f0e6d0';
  for (let x = 4, k = 0; x < wpx - 4; x += 8, k++) {
    g.fillStyle = k % 2 ? ac : ac2;
    g.beginPath(); g.moveTo(x, -50); g.lineTo(Math.min(x + 8, wpx - 4), -50); g.lineTo(Math.min(x + 8, wpx - 4), -40); g.arc(Math.min(x + 4, wpx - 8), -40, 4, 0, Math.PI); g.lineTo(x, -40); g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(4, -50, wpx - 8, 2);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(4, -36, wpx - 8, 5);
  // sign band
  g.fillStyle = N ? '#0d0c14' : shade(s.col, -0.45); g.fillRect(4, -64, wpx - 8, 14);
  g.fillStyle = N ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.18)'; g.fillRect(4, -64, wpx - 8, 1.5);
  g.font = `11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (N) {
    g.lineWidth = 3; g.strokeStyle = rgba(s.col, 0.35); g.lineJoin = 'round'; g.strokeText(s.name, wpx / 2, -56.5);
    g.fillStyle = mix(s.col, '#ffffff', 0.6);
  } else g.fillStyle = '#f6f1e4';
  g.fillText(s.name, wpx / 2, -56.5);
  // flyers pasted by the door
  for (let k = 0; k < 3; k++) {
    g.fillStyle = N ? ['#3a3848', '#44303a', '#30404a'][k] : ['#e8e0c8', '#e0a8a0', '#a8c8e0'][k];
    g.save(); g.translate(3 + k * 2, -30 + k * 9); g.rotate((hash2(k, 4, b.seed) - 0.5) * 0.3); g.fillRect(0, 0, 5, 7); g.restore();
  }
}

function blade(g, b, N) {
  const { text, col, dead } = b.blade;
  const y0 = -b.h + 24, lh = 13, len = text.length;
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(8, y0 - 1, 17, len * lh + 8);
  g.fillStyle = N ? '#0d0c14' : '#2a2630'; g.fillRect(5, y0 - 4, 17, len * lh + 8);
  g.strokeStyle = N ? rgba(col, 0.55) : shade(col, -0.35); g.lineWidth = 1; g.strokeRect(6.5, y0 - 2.5, 14, len * lh + 5);
  g.font = `12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < len; i++) {
    const off = i === dead;
    if (N && !off) { g.lineWidth = 3; g.strokeStyle = rgba(col, 0.35); g.strokeText(text[i], 13.5, y0 + i * lh + 6.5); }
    g.fillStyle = off ? (N ? '#2a2430' : '#5a5560') : N ? mix(col, '#ffffff', 0.62) : mix(col, '#8a8088', 0.45);
    g.fillText(text[i], 13.5, y0 + i * lh + 6.5);
  }
}

function facade(g, wpx, b, face, env, sc, epoch) {
  const N = env.night, H = b.h;
  // material
  if (b.mat === 'brick') texRect(g, 'brick', 0, -H, wpx, H, N ? 0.5 : 0.85, 0.5);
  else if (b.mat === 'panel') {
    g.fillStyle = N ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.1)';
    for (let x = 0; x < wpx; x += 23) g.fillRect(x, -H, 1, H);
    for (let y = -H; y < 0; y += 31) g.fillRect(0, y, wpx, 1);
  }
  texRect(g, 'blotch', 0, -H, wpx, H, N ? 0.5 : 0.85);
  texRect(g, 'grit', 0, -H, wpx, H, 0.6);
  texRect(g, 'streak', 0, -H, wpx, H, N ? 0.5 : 0.8);
  // light: sun on the brow by day, street glow at the feet by night
  const gr = g.createLinearGradient(0, -H, 0, 0);
  if (N) { gr.addColorStop(0, 'rgba(0,0,12,0.3)'); gr.addColorStop(0.55, 'rgba(0,0,12,0)'); gr.addColorStop(1, face ? 'rgba(255,150,90,0.07)' : 'rgba(255,170,100,0.16)'); }
  else { gr.addColorStop(0, face ? 'rgba(255,240,220,0.05)' : 'rgba(255,226,180,0.16)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,10,40,0.22)'); }
  g.fillStyle = gr; g.fillRect(0, -H, wpx, H);

  // windows
  const pitch = 23, ww = 12, wh = 17, rowH = 31;
  const cols = Math.max(1, Math.floor((wpx - 6) / pitch));
  const x00 = (wpx - cols * pitch) / 2 + (pitch - ww) / 2;
  const top = -H + 18;
  const floorY = b.shop && face === 0 ? -68 : -26;
  for (let r = 0; top + r * rowH + wh < floorY; r++) {
    const y = top + r * rowH;
    if (r > 0) { g.fillStyle = N ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.1)'; g.fillRect(0, y - 7.5, wpx, 1.2); g.fillStyle = N ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.12)'; g.fillRect(0, y - 8.7, wpx, 1.2); }
    for (let c = 0; c < cols; c++) {
      if (b.blade && face === 0 && c === 0) continue;
      const k = c + face * 40;
      const h1 = hash2(k, r, b.seed), h2 = hash2(r, k + 7, b.seed), h3 = hash2(k + 3, r + 11, b.seed);
      const x = x00 + c * pitch;
      g.fillStyle = N ? 'rgba(0,0,0,0.55)' : 'rgba(34,22,16,0.5)'; g.fillRect(x - 1.8, y - 1.8, ww + 3.6, wh + 3.6);
      if (h3 < 0.05) {
        g.fillStyle = N ? '#1c140f' : '#7a5836'; g.fillRect(x, y, ww, wh);
        g.fillStyle = 'rgba(0,0,0,0.3)'; for (const yy of [5, 11]) g.fillRect(x, y + yy, ww, 1);
        g.fillStyle = N ? '#0c0906' : '#3a2a1a'; for (const [nx, ny] of [[1, 2], [ww - 2.5, 2], [1, 13], [ww - 2.5, 13]]) g.fillRect(x + nx, y + ny, 1.4, 1.4);
      } else {
        let lit = false;
        if (N) {
          const flip = Math.floor(epoch + h2 * 9) % 7 === 0;
          lit = (h1 < 0.36) !== flip;
          if (lit) {
            const tv = h2 > 0.84;
            const col = tv ? '#8fc4ff' : h2 > 0.79 ? '#ff9ad0' : h2 > 0.5 ? '#ffd27a' : h2 > 0.2 ? '#ffe4ad' : '#ffb964';
            g.fillStyle = col; g.fillRect(x, y, ww, wh);
            g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y, ww, 4);
            g.fillStyle = 'rgba(96,40,10,0.26)'; g.fillRect(x, y + wh * 0.6, ww, wh * 0.4);
            if (h3 > 0.72) { g.fillStyle = 'rgba(130,50,30,0.45)'; g.fillRect(x, y, 3, wh); g.fillRect(x + ww - 3, y, 3, wh); }
            if (h3 > 0.08 && h3 < 0.24) { g.fillStyle = 'rgba(24,14,24,0.8)'; g.fillRect(x + 3.5, y + 9, 5, 8); g.beginPath(); g.arc(x + 6, y + 7.4, 2.5, 0, TAU); g.fill(); }
            else if (h3 < 0.3) { g.fillStyle = 'rgba(24,14,24,0.85)'; g.beginPath(); g.ellipse(x + 6, y + 14.6, 3, 2.6, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(x + 7.4, y + 11.4, 1.8, 0, TAU); g.fill(); g.fillRect(x + 6.2, y + 9, 1, 1.6); g.fillRect(x + 8, y + 9, 1, 1.6); }
            if (tv) sc.tv.push({ b, face, x, y });
          } else {
            g.fillStyle = '#0a0c1b'; g.fillRect(x, y, ww, wh);
            g.fillStyle = 'rgba(120,140,220,0.13)'; g.beginPath(); g.moveTo(x, y + wh); g.lineTo(x + 7, y); g.lineTo(x + 10, y); g.lineTo(x + 3, y + wh); g.fill();
          }
        } else {
          g.fillStyle = '#3d5068'; g.fillRect(x, y, ww, wh);
          g.fillStyle = face === 0 && h1 > 0.78 ? 'rgba(255,214,150,0.85)' : 'rgba(176,214,238,0.6)'; g.fillRect(x, y, ww, wh * 0.44);
          if (h2 > 0.64) { g.fillStyle = ['#e8dcc0', '#c98a7a', '#8aa890', '#d8c890'][Math.floor(h3 * 4)]; g.fillRect(x, y, 3.2, wh); g.fillRect(x + ww - 3.2, y, 3.2, wh); }
          else if (h2 > 0.44) { g.fillStyle = 'rgba(236,228,208,0.85)'; for (let yy = y + 1; yy < y + wh * 0.72; yy += 2.4) g.fillRect(x, yy, ww, 1.2); }
          else if (h2 < 0.07) { g.fillStyle = '#1c1820'; g.beginPath(); g.ellipse(x + 6, y + 14.6, 3, 2.6, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(x + 7.4, y + 11.4, 1.8, 0, TAU); g.fill(); g.fillRect(x + 6.2, y + 9, 1, 1.6); g.fillRect(x + 8, y + 9, 1, 1.6); }
          g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(x, y + wh); g.lineTo(x + 7, y); g.lineTo(x + 10, y); g.lineTo(x + 3, y + wh); g.fill();
        }
        g.fillStyle = N ? (lit ? 'rgba(40,16,10,0.75)' : 'rgba(26,28,48,0.9)') : 'rgba(240,232,214,0.9)';
        g.fillRect(x + ww / 2 - 0.6, y, 1.2, wh); g.fillRect(x, y + wh * 0.45, ww, 1.1);
      }
      // lintel, sill
      g.fillStyle = N ? 'rgba(180,190,240,0.1)' : 'rgba(255,246,228,0.5)'; g.fillRect(x - 1.8, y - 3.4, ww + 3.6, 1.6);
      g.fillStyle = N ? 'rgba(170,180,230,0.16)' : 'rgba(240,232,214,0.92)'; g.fillRect(x - 2.6, y + wh + 1.8, ww + 5.2, 2);
      g.fillStyle = 'rgba(0,0,0,0.26)'; g.fillRect(x - 2.6, y + wh + 3.8, ww + 5.2, 1.5);
      if (h3 > 0.9 && r > 0) {
        // window unit, and what it has been dripping for a decade
        g.fillStyle = 'rgba(10,10,20,0.2)'; g.fillRect(x + 3, y + wh + 4, 5, 15);
        g.fillStyle = N ? '#222431' : '#aeb2b8'; g.fillRect(x + 0.4, y + wh - 5, ww - 0.8, 8.4);
        g.fillStyle = N ? '#14151f' : '#7c8088'; for (let yy = 1.6; yy < 7; yy += 1.8) g.fillRect(x + 1.6, y + wh - 5 + yy, ww - 3.2, 0.8);
        g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x + 0.4, y + wh - 5, ww - 0.8, 1);
      }
    }
  }

  // cornice
  g.fillStyle = N ? 'rgba(170,180,230,0.1)' : 'rgba(255,244,224,0.5)'; g.fillRect(0, -H, wpx, 5);
  g.fillStyle = N ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.28)'; g.fillRect(0, -H + 5, wpx, 3);
  for (let x = 2; x < wpx - 3; x += 7) g.fillRect(x, -H + 8, 3.4, 2.6);

  if (face === 0) {
    if (b.pipe) {
      g.fillStyle = N ? '#0b0a12' : '#3a3a44'; g.fillRect(wpx - 5.4, -H + 6, 2.4, H - 6);
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(wpx - 5.4, -H + 6, 0.8, H - 6);
      g.fillStyle = N ? '#0b0a12' : '#2c2c34'; for (let y = -H + 24; y < -8; y += 38) g.fillRect(wpx - 6.6, y, 4.8, 1.8);
    }
    if (b.escape) {
      g.save(); g.translate(3, 2.5); g.strokeStyle = g.fillStyle = 'rgba(0,0,0,0.22)'; fireEscape(g, wpx, top, rowH, floorY); g.restore();
      g.strokeStyle = g.fillStyle = N ? '#07060c' : '#26242e'; fireEscape(g, wpx, top, rowH, floorY);
    }
    if (b.shop) shopfront(g, wpx, b, env);
    if (b.blade) blade(g, b, N);
  }
}

function roofStuff(ctx, b, env, sc) {
  const { x0, x1, y0, y1, h } = b;
  const N = env.night;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const metal = N ? '#23232e' : '#9a9da4', dark = N ? '#15141d' : '#5c5a60';
  if (b.roof === 0) {
    // water tower
    const [tx, ty] = P(mx, my, h);
    ctx.strokeStyle = N ? '#0a0910' : '#3a332e'; ctx.lineWidth = 1.6;
    for (const [dx, dy] of [[-11, -3], [11, -3], [-7, 4], [7, 4]]) { ctx.beginPath(); ctx.moveTo(tx + dx, ty + dy); ctx.lineTo(tx + dx * 0.82, ty + dy - 17); ctx.stroke(); }
    ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(tx - 11, ty - 3); ctx.lineTo(tx + 7, ty - 12); ctx.moveTo(tx + 11, ty - 3); ctx.lineTo(tx - 7, ty - 12); ctx.stroke();
    cyl(ctx, mx, my, h + 15, 0.36, 22, N ? '#2c2230' : '#9a7450');
    ctx.strokeStyle = N ? 'rgba(0,0,0,0.5)' : 'rgba(40,24,10,0.5)'; ctx.lineWidth = 1;
    for (const dz of [20, 30]) { const [bx, by] = P(mx, my, h + dz); ctx.beginPath(); ctx.ellipse(bx, by, 16.3, 8.2, 0, 0, Math.PI); ctx.stroke(); }
    const [cx, cy] = P(mx, my, h + 37);
    ctx.fillStyle = N ? '#1a1520' : '#6e5238';
    ctx.beginPath(); ctx.moveTo(cx - 17.5, cy); ctx.quadraticCurveTo(cx, cy + 9, cx + 17.5, cy); ctx.lineTo(cx, cy - 15); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(cx - 17.5, cy); ctx.lineTo(cx, cy - 15); ctx.lineTo(cx - 4, cy + 4); ctx.fill();
  } else if (b.roof === 1) {
    box(ctx, mx - 0.6, my - 0.3, h, 0.8, 0.7, 10, metal);
    const [tx, ty] = P(mx + 0.5, my, h);
    ctx.strokeStyle = N ? '#0c0b14' : '#4a4a52'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 46); ctx.stroke();
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(tx - 8, ty - 32); ctx.lineTo(tx + 8, ty - 32); ctx.moveTo(tx - 5, ty - 39); ctx.lineTo(tx + 5, ty - 39); ctx.moveTo(tx, ty - 40); ctx.lineTo(tx - 14, ty + 2); ctx.moveTo(tx, ty - 40); ctx.lineTo(tx + 14, ty - 3); ctx.stroke();
    if (N) sc.blinkers.push({ b, x: tx, y: ty - 47, col: '#ff4a4a', seed: b.seed });
  } else if (b.roof === 2) {
    for (const [ox, oy] of [[-0.9, -0.5], [0.2, -0.2]]) {
      box(ctx, mx + ox, my + oy, h, 0.8, 0.7, 9, metal);
      const [fx, fy] = P(mx + ox + 0.4, my + oy + 0.35, h + 9);
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(fx, fy, 8, 4, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(fx - 7, fy); ctx.lineTo(fx + 7, fy); ctx.moveTo(fx, fy - 3.5); ctx.lineTo(fx, fy + 3.5); ctx.stroke();
    }
    cyl(ctx, x0 + 0.5, y0 + 0.6, h, 0.1, 16, metal);
    cyl(ctx, x0 + 0.5, y0 + 0.6, h + 16, 0.16, 3, dark);
  } else if (b.roof === 3) {
    // stair bulkhead with a washing line
    box(ctx, x0 + 0.3, y1 - 1.3, h, 1.0, 0.9, 22, N ? '#1c1a26' : shade(b.col, -0.12));
    onFaceY(ctx, x0 + 0.3, y1 - 0.4, (g) => { g.fillStyle = N ? '#0c0b12' : '#4a3a30'; g.fillRect(10, -17, 10, 17); g.fillStyle = '#d8b24a'; g.fillRect(17.5, -9, 1.4, 2.4); }, h);
    const a = P(x0 + 1.3, y1 - 0.9, h + 19), e = P(x1 - 0.4, y0 + 0.5, h);
    ctx.strokeStyle = N ? '#0c0b14' : '#4a4a52'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0], e[1] - 19); ctx.stroke();
    ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + e[0]) / 2, (a[1] + e[1] - 19) / 2 + 5, e[0], e[1] - 19); ctx.stroke();
    const cols = N ? ['#3a2a40', '#2a3a48', '#40303a'] : ['#e8e4d8', '#d86a5a', '#5a8ac8', '#e8c85a'];
    for (let k = 1; k < 5; k++) {
      const u = k / 5.4, lx = a[0] + (e[0] - a[0]) * u, ly = a[1] + (e[1] - 19 - a[1]) * u + Math.sin(u * Math.PI) * 4.5;
      ctx.fillStyle = cols[k % cols.length];
      if (k % 2) ctx.fillRect(lx - 2.5, ly, 5, 6.5); else { ctx.fillRect(lx - 1.5, ly, 3, 7); ctx.fillRect(lx - 1.5, ly + 5, 4.4, 2); }
    }
  } else {
    // skylight and a dish pointed at something
    box(ctx, mx - 0.7, my - 0.6, h, 1.1, 0.9, 5, N ? '#2a2a36' : '#8a8c94');
    const sk = [P(mx - 0.6, my - 0.5, h + 5.5), P(mx + 0.3, my - 0.5, h + 5.5), P(mx + 0.3, my + 0.2, h + 5.5), P(mx - 0.6, my + 0.2, h + 5.5)];
    poly(ctx, sk, N ? '#ffe2a0' : '#a8cce0');
    ctx.strokeStyle = N ? 'rgba(60,30,10,0.6)' : 'rgba(40,50,70,0.5)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo((sk[0][0] + sk[1][0]) / 2, (sk[0][1] + sk[1][1]) / 2); ctx.lineTo((sk[2][0] + sk[3][0]) / 2, (sk[2][1] + sk[3][1]) / 2); ctx.stroke();
    if (N) sc.roofGlows.push({ b, x: (sk[0][0] + sk[2][0]) / 2, y: (sk[0][1] + sk[2][1]) / 2, r: 26, col: '#ffd98a', a: 0.3 });
    const [dx, dy] = P(x1 - 0.6, y0 + 0.7, h);
    ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx, dy - 8); ctx.stroke();
    ctx.fillStyle = metal; ctx.beginPath(); ctx.ellipse(dx + 1, dy - 11, 7, 5, -0.6, 0, TAU); ctx.fill();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(dx + 2, dy - 11.5, 5, 3.4, -0.6, 0, TAU); ctx.fill();
  }
}

/**
 * One building. `epoch` picks which of its windows are lit tonight (it moves
 * on every so often); the tellies and mast lights it turns out to have are
 * noted on the scene for backdropFx.
 */
export function drawBuilding(ctx, b, env, sc, epoch = 0) {
  const { x0, x1, y0, y1, h } = b;
  const N = env.night;
  // what glows on it at night is found out by painting it at night (and a
  // painting by day leaves that alone: it may be a spare, made ahead)
  for (const k of ['tv', 'blinkers', 'roofGlows']) sc[k] = N ? (sc[k] || []).filter((v) => v.b !== b) : sc[k] || [];
  const lit = N ? mix(b.col, '#0d0c2a', 0.72) : mix(b.col, '#ffd6a0', 0.16);
  const dark = N ? mix(b.col, '#07061a', 0.84) : mix(b.col, '#262f5c', 0.46);
  const roofC = N ? mix(b.col, '#06050f', 0.86) : mix(b.col, '#3a3742', 0.66);
  poly(ctx, [P(x0, y1), P(x1, y1), P(x1, y1, h), P(x0, y1, h)], lit, lit, 0.6);
  onFaceY(ctx, x0, y1, (g) => {
    const wpx = (x1 - x0) * 32;
    g.save(); g.beginPath(); g.rect(0, -h, wpx, h); g.clip();
    facade(g, wpx, b, 0, env, sc, epoch);
    g.restore();
  });
  poly(ctx, [P(x1, y1), P(x1, y0), P(x1, y0, h), P(x1, y1, h)], dark, dark, 0.6);
  onFaceX(ctx, x1, y1, (g) => {
    const wpx = (y1 - y0) * 32;
    g.save(); g.beginPath(); g.rect(0, -h, wpx, h); g.clip();
    facade(g, wpx, b, 1, env, sc, epoch);
    g.restore();
  });
  // roof with a parapet lip
  poly(ctx, [P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)], shade(roofC, 0.12), null);
  const i = 0.13;
  poly(ctx, [P(x0 + i, y0 + i, h - 3), P(x1 - i, y0 + i, h - 3), P(x1 - i, y1 - i, h - 3), P(x0 + i, y1 - i, h - 3)], roofC);
  ctx.save();
  ctx.translate(...P(0, 0, h - 3));
  onGround(ctx, (g) => { texRect(g, 'speckle', (x0 + i) * 32, (y0 + i) * 32, (x1 - x0 - 2 * i) * 32, (y1 - y0 - 2 * i) * 32, N ? 0.4 : 0.7); texRect(g, 'blotch', (x0 + i) * 32, (y0 + i) * 32, (x1 - x0 - 2 * i) * 32, (y1 - y0 - 2 * i) * 32, 0.8); });
  ctx.restore();
  const a = P(x0, y1, h), c = P(x1, y1, h), e = P(x1, y0, h);
  ctx.strokeStyle = N ? 'rgba(150,160,220,0.22)' : 'rgba(255,240,214,0.6)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
  roofStuff(ctx, b, env, sc);
}

function adArt(g, art, x, y, s, fg) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = fg; g.strokeStyle = fg; g.lineWidth = 2; g.lineCap = 'round';
  if (art === 'frog') { g.fillStyle = '#7ad06a'; g.beginPath(); g.ellipse(0, 3, 11, 8, 0, 0, TAU); g.fill(); for (const dx of [-6, 6]) { g.beginPath(); g.arc(dx, -5, 4, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(dx, -5, 1.6, 0, TAU); g.fill(); g.fillStyle = '#7ad06a'; } g.strokeStyle = '#1c3a1a'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 2, 6, 0.2, Math.PI - 0.2); g.stroke(); }
  else if (art === 'bird') { g.fillStyle = '#7a8090'; g.beginPath(); g.ellipse(0, 2, 9, 7, -0.2, 0, TAU); g.fill(); g.beginPath(); g.arc(7, -6, 5, 0, TAU); g.fill(); g.fillStyle = '#e8b23a'; g.beginPath(); g.moveTo(11, -7); g.lineTo(17, -5); g.lineTo(11, -3); g.fill(); g.fillStyle = '#111'; g.fillRect(7.5, -8, 2, 2); g.fillStyle = '#1c1a22'; g.fillRect(-4, 8, 10, 2.4); }
  else if (art === 'moon') { g.fillStyle = '#fbf3d6'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,150,120,0.5)'; for (const [dx, dy, r] of [[-4, -3, 2.6], [4, 2, 3.2], [-1, 6, 1.8]]) { g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill(); } }
  else if (art === 'clock') { g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.strokeStyle = '#2a1a10'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -7); g.moveTo(0, 0); g.lineTo(-5, 3); g.stroke(); g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke(); }
  else if (art === 'ghost') { g.fillStyle = '#f4efff'; g.beginPath(); g.arc(0, -3, 9, Math.PI, 0); g.lineTo(9, 9); g.lineTo(5, 6); g.lineTo(2, 9); g.lineTo(-2, 6); g.lineTo(-5, 9); g.lineTo(-9, 6); g.closePath(); g.fill(); g.fillStyle = '#2a2040'; g.fillRect(-5, -4, 3, 4); g.fillRect(2, -4, 3, 4); }
  else if (art === 'slime') { g.fillStyle = '#9be36b'; g.beginPath(); g.moveTo(-12, 9); g.quadraticCurveTo(-12, -9, 0, -9); g.quadraticCurveTo(12, -9, 12, 9); g.closePath(); g.fill(); g.fillStyle = '#1c3a1a'; g.fillRect(-5, -2, 2.6, 4); g.fillRect(3, -2, 2.6, 4); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-5, -5, 3, 1.6, -0.5, 0, TAU); g.fill(); }
  else if (art === 'coat') { g.fillStyle = '#c9a676'; g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, -9); g.lineTo(11, 10); g.lineTo(-11, 10); g.closePath(); g.fill(); g.fillStyle = '#23232b'; for (const dy of [-13, -5, 3]) { g.fillRect(-4, dy, 8, 3); } g.fillStyle = '#fff'; for (const dy of [-12, -4, 4]) { g.fillRect(-2.6, dy, 1.4, 1.4); g.fillRect(1.2, dy, 1.4, 1.4); } }
  else { for (let r = 11; r > 1; r -= 3) { g.strokeStyle = r % 2 ? '#ff5fa2' : '#56e0ff'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } }
  g.restore();
}

export function drawBillboard(ctx, sc, env) {
  const { w } = sc;
  const N = env.night;
  const x0 = w + 3.2, x1 = w + PAD - 0.4, y = 0.45, z0 = 58, bh = 64;
  const steel = N ? '#111018' : '#4a4640';
  // lattice legs
  for (const px of [x0 + 0.7, x1 - 0.7]) {
    const [sx, sy] = P(px, y);
    ctx.fillStyle = steel; ctx.fillRect(sx - 2.4, sy - z0, 4.8, z0);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(sx - 2.4, sy - z0, 1.2, z0);
  }
  onFaceY(ctx, x0 + 0.7, y, (g) => {
    const wp = (x1 - x0 - 1.4) * 32;
    g.strokeStyle = steel; g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(0, -z0); g.lineTo(wp, -z0); g.moveTo(0, -z0 * 0.5); g.lineTo(wp, -z0 * 0.5);
    for (let k = 0; k < 4; k++) { const a = (k * wp) / 4, b2 = ((k + 1) * wp) / 4; g.moveTo(a, -z0); g.lineTo(b2, -z0 * 0.5); g.moveTo(b2, -z0 * 0.5); g.lineTo(a, 0); }
    g.stroke();
  });
  onFaceY(ctx, x0, y, (g) => {
    const wpx = (x1 - x0) * 32;
    const ad = sc.ad;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(3, -bh + 3, wpx, bh);
    g.fillStyle = ad.bg; g.fillRect(0, -bh, wpx, bh);
    const sh = g.createLinearGradient(0, -bh, 0, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0.14)'); sh.addColorStop(1, 'rgba(0,0,0,0.2)');
    g.fillStyle = sh; g.fillRect(0, -bh, wpx, bh);
    adArt(g, ad.art, 26, -bh / 2, 1.5, ad.fg);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tx = 48 + (wpx - 52) / 2, tw = wpx - 62;
    let fs = 18; g.font = `${fs}px ${FONT}`;
    while (g.measureText(ad.a).width > tw && fs > 8) { fs--; g.font = `${fs}px ${FONT}`; }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillText(ad.a, tx + 1, -bh + 25);
    g.fillStyle = ad.fg; g.fillText(ad.a, tx, -bh + 24);
    fs = 11; g.font = `${fs}px ${FONT}`;
    while (g.measureText(ad.b).width > tw && fs > 6) { fs--; g.font = `${fs}px ${FONT}`; }
    g.globalAlpha = 0.85; g.fillText(ad.b, tx, -bh + 43); g.globalAlpha = 1;
    // paper seams and a corner that has given up
    g.fillStyle = 'rgba(0,0,0,0.1)'; for (let x = wpx / 4; x < wpx; x += wpx / 4) g.fillRect(x, -bh, 0.8, bh);
    g.fillStyle = N ? '#17151f' : '#5a5650'; g.beginPath(); g.moveTo(wpx, -16); g.lineTo(wpx, 0); g.lineTo(wpx - 18, 0); g.fill();
    g.fillStyle = shade(ad.bg, 0.3); g.beginPath(); g.moveTo(wpx - 18, 0); g.lineTo(wpx, -16); g.lineTo(wpx - 13, -11); g.fill();
    texRect(g, 'blotch', 0, -bh, wpx, bh, 0.6);
    if (N) {
      const gr = g.createLinearGradient(0, -bh, 0, 0);
      gr.addColorStop(0, 'rgba(8,6,28,0.72)'); gr.addColorStop(0.5, 'rgba(8,6,28,0.4)'); gr.addColorStop(1, 'rgba(8,6,28,0.12)');
      g.fillStyle = gr; g.fillRect(0, -bh, wpx, bh);
    }
    g.strokeStyle = steel; g.lineWidth = 2.4; g.strokeRect(0, -bh, wpx, bh);
    // catwalk and up-lights
    g.fillStyle = steel; g.fillRect(-2, 0, wpx + 4, 3);
    for (let k = 0; k < 3; k++) {
      const lx = wpx * (0.2 + k * 0.3);
      g.fillStyle = steel; g.fillRect(lx - 3.5, 3, 7, 4);
      g.fillStyle = N ? '#fff6c8' : '#c8c4b0'; g.fillRect(lx - 2.5, 1.6, 5, 2);
      if (N) {
        const cone = g.createLinearGradient(0, 0, 0, -bh);
        cone.addColorStop(0, 'rgba(255,240,190,0.32)'); cone.addColorStop(1, 'rgba(255,240,190,0)');
        g.fillStyle = cone; g.beginPath(); g.moveTo(lx - 3, 0); g.lineTo(lx + 3, 0); g.lineTo(lx + 26, -bh); g.lineTo(lx - 26, -bh); g.fill();
      }
    }
  }, z0);
}

/** Wire i hangs from back-row building i to the next. Where it hangs: */
function wireEnds(sc, i) {
  const a = sc.back[i], b = sc.back[i + 1];
  return [P(a.x1 - 0.5, -1.2, a.h + 4), P(b.x0 + 0.9, -1.6, b.h + 4)];
}

/** Room for wire i: [x0, y0, x1, y1]. */
export function wireBox(sc, i) {
  const [p, q] = wireEnds(sc, i);
  return [Math.min(p[0], q[0]) - 8, Math.min(p[1], q[1]) - 4, Math.max(p[0], q[0]) + 10, Math.max(p[1], q[1]) + 36];
}

/** A wire slung between two rooftops, sometimes with the usual pair of sneakers. */
export function drawWire(ctx, sc, env, i) {
  const [p, q] = wireEnds(sc, i);
  ctx.strokeStyle = env.night ? 'rgba(4,4,12,0.8)' : 'rgba(30,30,40,0.6)'; ctx.lineWidth = 0.8;
  const mx = (p[0] + q[0]) / 2, my = Math.max(p[1], q[1]) + 16;
  ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(mx, my, q[0], q[1]); ctx.stroke();
  if (hash2(i, 44, sc.seed) > 0.6) {
    const sx = mx, sy = (p[1] + q[1]) / 4 + my / 2;
    ctx.beginPath(); ctx.moveTo(sx - 2, sy); ctx.lineTo(sx - 3, sy + 9); ctx.moveTo(sx + 2, sy); ctx.lineTo(sx + 4, sy + 12); ctx.stroke();
    ctx.fillStyle = env.night ? '#2a1c24' : '#c94a4a'; ctx.fillRect(sx - 6, sy + 9, 5.5, 3); ctx.fillRect(sx + 2, sy + 12, 5.5, 3);
    ctx.fillStyle = env.night ? '#3a3a48' : '#f0f0f0'; ctx.fillRect(sx - 6, sy + 11.4, 5.5, 1); ctx.fillRect(sx + 2, sy + 14.4, 5.5, 1);
  }
}

export function drawWires(ctx, sc, env) {
  for (let i = 0; i + 1 < sc.back.length; i++) drawWire(ctx, sc, env, i);
}

/** A little air between the back row and everything in front of it: tints whatever is already drawn. */
export function backHaze(ctx, sc, env) {
  const haze = skyColors(env)[3];
  const top = P(0, 0, 330)[1], bot = P(sc.w, 0, 0)[1] + 40;
  const gr = ctx.createLinearGradient(0, top, 0, bot);
  gr.addColorStop(0, rgba(haze, 0)); gr.addColorStop(1, rgba(haze, env.night ? 0.2 : 0.3));
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = gr;
  ctx.fillRect(P(sc.slab.x0, sc.slab.y1)[0] - 50, top, (sc.slab.x1 - sc.slab.x0 + sc.slab.y1 - sc.slab.y0) * 32 + 100, bot - top);
  ctx.restore();
}

/** Where the backdrop's neon throws its haze at night (for backdropFx). */
export function backdropGlows(sc, env) {
  sc.glows = [];
  if (!env.night) return;
  for (const b of sc.back) {
    if (!b.blade) continue;
    const [gx, gy] = P(b.x0 + 0.42, b.y1, b.h - 24 - b.blade.text.length * 6.5);
    sc.glows.push({ x: gx, y: gy + 7, r: 60, ry: 30 + b.blade.text.length * 9, col: b.blade.col, a: 0.4 });
  }
  for (const b of sc.left) {
    const [gx, gy] = P((b.x0 + b.x1) / 2, b.y1, 52);
    sc.glows.push({ x: gx, y: gy, r: (b.x1 - b.x0) * 20, ry: 30, col: b.shop.col, a: 0.32 });
  }
}

/** How often a building's lit windows change, in seconds. */
export const EPOCH = 13;

/** Buildings behind and beside the bar, drawn in their own night/day palette. */
export function drawBackdrop(ctx, sc, env) {
  const epoch = Math.floor(env.t / EPOCH);
  for (const b of sc.back) drawBuilding(ctx, b, env, sc, epoch);
  drawWires(ctx, sc, env);
  backHaze(ctx, sc, env);
  drawBillboard(ctx, sc, env);
  for (const b of sc.left) drawBuilding(ctx, b, env, sc, epoch);
  backdropGlows(sc, env);
}

/** The few bits of the backdrop that move: blinking masts, tellies, neon haze. */
export function backdropFx(ctx, sc, env) {
  if (!env.night) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const gl of [...(sc.glows || []), ...(sc.roofGlows || [])]) soft(ctx, gl.col, gl.x, gl.y, gl.r, gl.ry || gl.r, gl.a);
  for (const bk of sc.blinkers || []) {
    if (Math.sin(env.t * 2.2 + bk.seed) > 0.1) { soft(ctx, bk.col, bk.x, bk.y, 12, 12, 0.8); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(bk.x - 1, bk.y - 1, 2, 2); }
  }
  ctx.restore();
  for (const tv of sc.tv) {
    const { b } = tv;
    const fl = 0.5 + 0.5 * Math.sin(env.t * (7 + (tv.x % 5)) + tv.y);
    const step = hash2(Math.floor(env.t * 5), Math.round(tv.x + tv.y), 3);
    const draw = (g) => { g.fillStyle = step > 0.5 ? `rgba(255,255,255,${0.3 * fl})` : `rgba(20,30,90,${0.3 * fl})`; g.fillRect(tv.x, tv.y, 12, 17); };
    if (tv.face === 0) onFaceY(ctx, b.x0, b.y1, draw); else onFaceX(ctx, b.x1, b.y1, draw);
  }
}
