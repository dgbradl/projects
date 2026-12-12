// Small tileable textures and soft sprites, generated once from noise and
// drawn with canvas patterns. They give big flat surfaces (asphalt, plaster,
// brick, wood) some grit without a single image file.

import { RNG } from './rng.js';

const canv = new Map();
const pats = new WeakMap();
const DENS = 2; // texels per world pixel

function mk(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  return c;
}

/** Tileable smooth value noise in 0..1. */
function valueNoise(size, cells, rng) {
  const grid = new Float32Array(cells * cells);
  for (let i = 0; i < grid.length; i++) grid[i] = rng.next();
  const out = new Float32Array(size * size);
  const s = cells / size;
  for (let y = 0; y < size; y++) {
    const gy = y * s, y0 = Math.floor(gy), fy = gy - y0, y1 = (y0 + 1) % cells;
    const wy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < size; x++) {
      const gx = x * s, x0 = Math.floor(gx), fx = gx - x0, x1 = (x0 + 1) % cells;
      const wx = fx * fx * (3 - 2 * fx);
      const a = grid[y0 * cells + x0], b = grid[y0 * cells + x1], c = grid[y1 * cells + x0], d = grid[y1 * cells + x1];
      out[y * size + x] = a + (b - a) * wx + (c - a) * wy + (a - b - c + d) * wx * wy;
    }
  }
  return out;
}

/** Write a signed field (-1..1) as black/white pixels with alpha. */
function signed(ctx, size, field, dark, light) {
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = field(i);
    const o = i * 4;
    if (v < 0) { img.data[o] = 8; img.data[o + 1] = 6; img.data[o + 2] = 20; img.data[o + 3] = Math.min(255, -v * dark * 255); }
    else { img.data[o] = 255; img.data[o + 1] = 250; img.data[o + 2] = 235; img.data[o + 3] = Math.min(255, v * light * 255); }
  }
  ctx.putImageData(img, 0, 0);
}

const MAKERS = {
  /** Fine per-pixel grit. */
  grit: () => mk(128, 128, (c, s) => {
    const r = new RNG(11);
    signed(c, s, () => { const v = r.next() * 2 - 1; return v * Math.abs(v); }, 0.2, 0.13);
  }),
  /** Coarser speckle for asphalt and gravel. */
  speckle: () => mk(128, 128, (c, s) => {
    const r = new RNG(23);
    signed(c, s, () => { const v = r.next(); return v > 0.93 ? (v - 0.93) * 9 : v < 0.2 ? -(0.2 - v) * 1.6 : 0; }, 0.5, 0.42);
  }),
  /** Big soft light/dark patches. */
  blotch: () => mk(256, 256, (c, s) => {
    const r = new RNG(37);
    const a = valueNoise(s, 5, r), b = valueNoise(s, 11, r), d = valueNoise(s, 23, r);
    signed(c, s, (i) => (a[i] * 0.55 + b[i] * 0.3 + d[i] * 0.15 - 0.5) * 2.4, 0.3, 0.16);
  }),
  /** Dirty streaks that run down a wall. */
  streak: () => mk(256, 256, (c, s) => {
    const r = new RNG(41);
    const a = valueNoise(s, 24, r);
    const col = new Float32Array(s);
    for (let x = 0; x < s; x++) col[x] = a[x];
    signed(c, s, (i) => { const x = i % s, y = (i / s) | 0; const v = col[x] - 0.62; return v > 0 ? -v * 2.2 * (1 - y / s) : 0; }, 0.55, 0);
  }),
  /** Running-bond brickwork: mortar lines plus per-brick tone. */
  brick: () => mk(128, 128, (c, s) => {
    const r = new RNG(53);
    const bw = 32, bh = 16;
    for (let row = 0; row * bh < s; row++) {
      for (let k = -1; k * bw < s; k++) {
        const x = k * bw + (row % 2) * (bw / 2), y = row * bh;
        const v = r.next();
        c.fillStyle = v > 0.5 ? `rgba(255,236,214,${(v - 0.5) * 0.3})` : `rgba(20,8,6,${(0.5 - v) * 0.44})`;
        c.fillRect(x, y, bw, bh);
        if (x < 0) c.fillRect(x + s, y, bw, bh);
        c.fillStyle = 'rgba(255,255,255,0.09)';
        c.fillRect(x + 2, y + 2, bw - 3, 1.5);
        if (x < 0) c.fillRect(x + s + 2, y + 2, bw - 3, 1.5);
      }
    }
    c.fillStyle = 'rgba(16,10,10,0.5)';
    for (let row = 0; row * bh < s; row++) {
      c.fillRect(0, row * bh, s, 2);
      for (let k = 0; k * bw < s + bw; k++) c.fillRect((k * bw + (row % 2) * (bw / 2)) % s, row * bh, 2, bh);
    }
  }),
  /** Wood grain running along x. */
  grain: () => mk(256, 64, (c, w, h) => {
    const r = new RNG(67);
    for (let k = 0; k < 90; k++) {
      const y = r.next() * h, x = r.next() * w, len = 30 + r.next() * 120;
      c.strokeStyle = r.next() > 0.4 ? `rgba(30,14,4,${0.06 + r.next() * 0.16})` : `rgba(255,230,190,${0.04 + r.next() * 0.1})`;
      c.lineWidth = 0.6 + r.next() * 1.2;
      for (const ox of [0, -w]) {
        c.beginPath(); c.moveTo(x + ox, y);
        c.bezierCurveTo(x + ox + len * 0.3, y + (r.next() - 0.5) * 3, x + ox + len * 0.7, y + (r.next() - 0.5) * 3, x + ox + len, y + (r.next() - 0.5) * 2);
        c.stroke();
      }
    }
  }),
  /** Diagonal hatching for the cut tops of walls. */
  hatch: () => mk(16, 16, (c) => {
    c.strokeStyle = 'rgba(255,255,255,0.1)'; c.lineWidth = 2;
    c.beginPath();
    for (let k = -16; k < 32; k += 8) { c.moveTo(k, 16); c.lineTo(k + 16, 0); }
    c.stroke();
  }),
  /** Faint scuffs and scratches for floors. */
  scuff: () => mk(256, 256, (c, s) => {
    const r = new RNG(79);
    c.lineCap = 'round';
    for (let k = 0; k < 70; k++) {
      const x = r.next() * s, y = r.next() * s, a = r.next() * Math.PI, len = 6 + r.next() * 26;
      c.strokeStyle = r.next() > 0.5 ? `rgba(255,255,255,${0.04 + r.next() * 0.08})` : `rgba(10,8,6,${0.05 + r.next() * 0.1})`;
      c.lineWidth = 0.5 + r.next() * 1.4;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (r.next() - 0.5) * 6, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
    }
  }),
};

function canvasFor(name) {
  let c = canv.get(name);
  if (!c) { c = MAKERS[name](); canv.set(name, c); }
  return c;
}

/** A repeating CanvasPattern for `ctx`, scaled so texels stay fine when zoomed. */
export function pat(ctx, name, scale = 1) {
  let m = pats.get(ctx);
  if (!m) { m = new Map(); pats.set(ctx, m); }
  const key = name + scale;
  let p = m.get(key);
  if (!p) {
    p = ctx.createPattern(canvasFor(name), 'repeat');
    if (p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix().scale(scale / DENS));
    m.set(key, p);
  }
  return p;
}

/** Fill the current path / a rect with a texture at the given strength. */
export function texRect(ctx, name, x, y, w, h, alpha = 1, scale = 1) {
  const ga = ctx.globalAlpha;
  ctx.globalAlpha = ga * alpha;
  ctx.fillStyle = pat(ctx, name, scale);
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = ga;
}

const blobs = new Map();

/** A soft round sprite (opaque centre fading to nothing) in the given colour. */
export function blob(col) {
  let c = blobs.get(col);
  if (!c) {
    c = mk(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      const n = col.charCodeAt(0) === 35 ? parseInt(col.slice(1), 16) : 0xffffff;
      const rgb = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
      gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.25, `rgba(${rgb},0.62)`);
      gr.addColorStop(0.55, `rgba(${rgb},0.2)`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    blobs.set(col, c);
  }
  return c;
}

/** Draw a soft blob centred on (x,y) with radii rx, ry. */
export function soft(ctx, col, x, y, rx, ry = rx, alpha = 1) {
  if (alpha <= 0) return;
  const ga = ctx.globalAlpha;
  ctx.globalAlpha = ga * alpha;
  ctx.drawImage(blob(col), x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = ga;
}
