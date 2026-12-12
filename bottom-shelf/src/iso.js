// Isometric drawing primitives. World units are tiles on the ground plane and
// pixels on the vertical axis. +x runs down-right on screen, +y runs down-left.

export const HW = 32; // half tile width
export const HH = 16; // half tile height

/** World -> screen. */
export const P = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z];

/** Screen -> world on the ground plane. */
export const unP = (sx, sy) => [(sx / HW + sy / HH) / 2, (sy / HH - sx / HW) / 2];

const shadeCache = new Map();

function parseHex(hex) {
  if (hex.charCodeAt(0) !== 35) {
    const m = hex.match(/[\d.]+/g);
    return [+m[0], +m[1], +m[2]];
  }
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Lighten (f > 0) or darken (f < 0) a #hex colour. */
export function shade(hex, f) {
  const key = hex + f;
  let v = shadeCache.get(key);
  if (v) return v;
  const [r, g, b] = parseHex(hex);
  const t = f < 0 ? 0 : 255;
  const a = Math.abs(f);
  const m = (c) => Math.round(c + (t - c) * a);
  v = `rgb(${m(r)},${m(g)},${m(b)})`;
  shadeCache.set(key, v);
  return v;
}

export function mix(hexA, hexB, t) {
  const a = parseHex(hexA), b = parseHex(hexB);
  const m = (i) => Math.round(a[i] + (b[i] - a[i]) * t);
  return `rgb(${m(0)},${m(1)},${m(2)})`;
}

export function rgba(hex, alpha) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function poly(ctx, pts, fill, stroke, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

/** Flat quad on a horizontal plane at height z. */
export function diamond(ctx, x, y, w, d, fill, z = 0, stroke) {
  poly(ctx, [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], fill, stroke, 0.6);
}

/**
 * Solid box from (x,y,z) spanning w tiles, d tiles and h pixels.
 * `col` is the top colour; side faces are shaded from it unless given.
 * Sides get a soft top-to-bottom falloff and the top gets a lit front rim, so
 * plain boxes read as solid objects rather than flat diamonds.
 */
export function box(ctx, x, y, z, w, d, h, col, left, right) {
  const L = left || shade(col, -0.2);
  const R = right || shade(col, -0.38);
  const a = P(x, y, z + h), b = P(x + w, y, z + h), c = P(x + w, y + d, z + h), e = P(x, y + d, z + h);
  if (h > 0) {
    poly(ctx, [e, c, [c[0], c[1] + h], [e[0], e[1] + h]], L, L, 0.6);
    poly(ctx, [c, b, [b[0], b[1] + h], [c[0], c[1] + h]], R, R, 0.6);
    if (h >= 7) {
      // ambient falloff toward the floor
      const top = Math.min(e[1], b[1]), bot = c[1] + h;
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,6,24,0.3)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(e[0], e[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(b[0], b[1]);
      ctx.lineTo(b[0], b[1] + h); ctx.lineTo(c[0], c[1] + h); ctx.lineTo(e[0], e[1] + h);
      ctx.closePath(); ctx.fill();
    }
  }
  poly(ctx, [a, b, c, e], col, col, 0.6);
  if (h >= 3) {
    ctx.lineWidth = 0.7; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    if (h >= 7) {
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + h); ctx.stroke();
      ctx.strokeStyle = 'rgba(6,4,18,0.4)';
      ctx.beginPath(); ctx.moveTo(e[0], e[1] + h); ctx.lineTo(c[0], c[1] + h); ctx.lineTo(b[0], b[1] + h); ctx.stroke();
    }
  }
}

/** Circle lying on a horizontal plane (radius in tiles). */
export function ell(ctx, x, y, z, r, fill, stroke, lw = 1) {
  const [sx, sy] = P(x, y, z);
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * HW * 1.414, r * HH * 1.414, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

/** Upright cylinder centred on (x,y), radius in tiles, height in px. */
export function cyl(ctx, x, y, z, r, h, col, side) {
  const [sx, sy] = P(x, y, z);
  const rx = r * HW * 1.414, ry = r * HH * 1.414;
  const s = side || shade(col, -0.18);
  const g = ctx.createLinearGradient(sx - rx, 0, sx + rx, 0);
  g.addColorStop(0, shade(s, -0.12));
  g.addColorStop(0.22, shade(col, 0.16));
  g.addColorStop(0.5, s);
  g.addColorStop(1, shade(col, -0.52));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI);
  ctx.lineTo(sx - rx, sy - h);
  ctx.ellipse(sx, sy - h, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  if (h >= 7) {
    const v = ctx.createLinearGradient(0, sy - h, 0, sy + ry);
    v.addColorStop(0.4, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,6,24,0.28)');
    ctx.fillStyle = v; ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(sx, sy - h, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (rx > 3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.24)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.ellipse(sx, sy - h, rx, ry, 0, 0.1, Math.PI - 0.1); ctx.stroke();
  }
}

/**
 * Draw on the ground plane in flat 2D: local units are 32 per tile, local x
 * along world +x and local y along world +y. Good for textures and decals.
 */
export function onGround(ctx, fn, z = 0) {
  ctx.save();
  ctx.transform(1, 0.5, -1, 0.5, 0, -z);
  fn(ctx);
  ctx.restore();
}

/**
 * Draw in the local 2D space of a vertical face of constant y (runs along +x,
 * drawn down-right). Local x: 32 units per tile from x0; local y: px, negative is up.
 */
export function onFaceY(ctx, x0, y, fn, z = 0) {
  const [ox, oy] = P(x0, y, z);
  ctx.save();
  ctx.transform(1, 0.5, 0, 1, ox, oy);
  fn(ctx);
  ctx.restore();
}

/**
 * Draw in the local 2D space of a vertical face of constant x. Local x starts
 * at y = y1 (the screen-left end) and runs toward smaller y, so text reads
 * left-to-right on screen.
 */
export function onFaceX(ctx, x, y1, fn, z = 0) {
  const [ox, oy] = P(x, y1, z);
  ctx.save();
  ctx.transform(1, -0.5, 0, 1, ox, oy);
  fn(ctx);
  ctx.restore();
}

export function rr(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}
