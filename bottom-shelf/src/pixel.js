// Pixel-art pass for characters.
//
// Figures are still posed and drawn by the vector rig; this turns a finished
// drawing into a sprite the way a pixel artist would have put it down: it is
// resampled onto a coarse grid (each art pixel takes the colour most of it is
// covered by, so edges stay hard instead of blurring), its colours are snapped
// to a small set of shades, and the silhouette is ringed with a one-pixel
// outline. Nothing here is an image file; it is the same code-drawn art,
// re-rasterised.
//
// The two functions that do the work, `pixelate` and `outline`, are plain
// loops over typed arrays so they can be tested without a canvas.

/** Shared switch and density, read by the renderer and the portrait code. */
export const style = {
  pixel: true,
  grain: 1,       // how big an art pixel is, in CSS pixels: 1 is fine, 2 is chunky
  px: 1,          // art pixels per world unit in the scene (set by fitDensity)
  locked: false,  // set to pin `px` (dev pages do, to compare densities)
};

/**
 * Pick the scene's density for a view where one world unit covers `s` device
 * pixels. Pixel art only looks crisp when each art pixel lands on a whole
 * number of device pixels, so the density is chosen to make that true for
 * this view: `style.grain` CSS pixels to the art pixel, or finer if that
 * would leave a figure too few pixels to have a face.
 */
export function fitDensity(s, dpr = 1) {
  if (style.locked) return;
  let k = Math.max(1, Math.round(style.grain * dpr));
  while (k > 1 && s / k < 0.8) k--;
  style.px = s / k;
}

/**
 * Samples taken per art pixel, each way, from the vector drawing. Coarse
 * sprites get more, because each of their pixels stands for more of the
 * drawing; fine ones need fewer and are the expensive ones to draw.
 */
export function samplesFor(density) { return density >= 1.4 ? 2 : 3; }

// ───────────── colour ─────────────

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h;
  if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hue2rgb(p, q, t) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hsl2rgb(h, s, l) {
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [Math.round(hue2rgb(p, q, h + 1 / 3) * 255), Math.round(hue2rgb(p, q, h) * 255), Math.round(hue2rgb(p, q, h - 1 / 3) * 255)];
}

// Shades step coarsely, which is what gives the banded, hand-shaded look;
// hue and saturation step finely, so a ramp keeps its colour as it darkens.
const HUES = 48, SATS = 12, LIGHTS = 16;

/** Snap a colour to the sprite palette: a fixed grid of hues, saturations and shades. */
export function snapColour(r, g, b) {
  const [h, s, l] = rgb2hsl(r, g, b);
  const qs = Math.round(s * SATS) / SATS;
  const ql = Math.round(l * LIGHTS) / LIGHTS;
  const qh = (Math.round(h * HUES) % HUES) / HUES;
  return hsl2rgb(qh, qs, ql);
}

// 15-bit colour → snapped colour, packed the way a little-endian Uint32 view of
// canvas pixels wants it (0x00BBGGRR). Built once, on first use.
let LUT = null;
function lut() {
  if (LUT) return LUT;
  LUT = new Uint32Array(32768);
  for (let r = 0; r < 32; r++) {
    for (let g = 0; g < 32; g++) {
      for (let b = 0; b < 32; b++) {
        const [R, G, B] = snapColour((r << 3) | (r >> 2), (g << 3) | (g >> 2), (b << 3) | (b >> 2));
        LUT[(r << 10) | (g << 5) | b] = (B << 16) | (G << 8) | R;
      }
    }
  }
  return LUT;
}

// ───────────── resampling ─────────────

const keys = new Uint32Array(16);

/**
 * Resample a drawing onto the art grid.
 *
 * src is W·ss × H·ss pixels (ss is 1 to 4) and out is W × H, both as
 * little-endian Uint32 views of RGBA bytes. An art pixel is filled when at
 * least half of its samples are; it takes the snapped colour that most of
 * those samples share, and is either solid or (for ghosts and glass) one of a
 * few flat levels of see-through. Returns the bounding box [x0, y0, x1, y1]
 * of what was filled, or null if nothing was.
 */
export function pixelate(src, W, H, out, ss = 3) {
  const L = lut();
  const sw = W * ss, need = (ss * ss + 1) >> 1;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) {
    const row = y * ss * sw;
    for (let x = 0; x < W; x++) {
      const base = row + x * ss;
      let n = 0, sumA = 0;
      for (let j = 0; j < ss; j++) {
        const o = base + j * sw;
        for (let i = 0; i < ss; i++) {
          const v = src[o + i], a = v >>> 24;
          if (a < 40) continue;
          sumA += a;
          keys[n++] = L[((v & 0xf8) << 7) | ((v >> 6) & 0x3e0) | ((v >> 19) & 0x1f)];
        }
      }
      if (n < need) { out[y * W + x] = 0; continue; }
      // the colour most samples agree on
      let best = keys[0], bc = 1;
      for (let i = 1; i < n; i++) if (keys[i] === best) bc++;
      if (bc !== n) {
        for (let i = 1; i < n && bc <= n >> 1; i++) {
          const k = keys[i];
          if (k === best) continue;
          let c = 0;
          for (let j = 0; j < n; j++) if (keys[j] === k) c++;
          if (c > bc) { bc = c; best = k; }
        }
      }
      const a = sumA / n;
      const alpha = a >= 200 ? 255 : Math.max(64, Math.min(192, Math.round(a / 64) * 64));
      out[y * W + x] = ((alpha << 24) | best) >>> 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}

/**
 * Ring the silhouette with a one-pixel outline: every empty pixel that touches
 * a filled one (up, down, left or right) becomes a dark shade of its
 * neighbour. `px` is edited in place; `scratch` must be at least as long.
 */
export function outline(px, W, H, scratch) {
  scratch.set(px.subarray(0, W * H));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (scratch[i] >>> 24) continue;
      let nb = 0;
      if (x > 0 && scratch[i - 1] >>> 24 > nb >>> 24) nb = scratch[i - 1];
      if (x < W - 1 && scratch[i + 1] >>> 24 > nb >>> 24) nb = scratch[i + 1];
      if (y > 0 && scratch[i - W] >>> 24 > nb >>> 24) nb = scratch[i - W];
      if (y < H - 1 && scratch[i + W] >>> 24 > nb >>> 24) nb = scratch[i + W];
      const na = nb >>> 24;
      if (na < 96) continue;
      const r = ((nb & 255) * 0.2 + 14) | 0, g = (((nb >> 8) & 255) * 0.17 + 9) | 0, b = (((nb >> 16) & 255) * 0.24 + 26) | 0;
      px[i] = (((na >= 200 ? 255 : na) << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
  }
}

// ───────────── canvas plumbing ─────────────

/**
 * Draws figures as pixel art. One of these owns the scratch canvases, so make
 * one and keep it.
 */
export class Pixelator {
  constructor() {
    this.big = document.createElement('canvas');
    this.bx = this.big.getContext('2d', { willReadFrequently: true });
    this.small = document.createElement('canvas');
    this.sx = this.small.getContext('2d');
    this.buf = null;
    this.scratch = null;
    this.grad = null;
  }

  /**
   * Draw one figure and return a W×H canvas holding it as pixel art (valid
   * until the next call).
   *
   *   wUnits, hUnits  size of the box, in the drawing's own units
   *   ox, oy          where the drawing's origin sits in that box
   *   density         art pixels per unit
   *   draw(ctx)       paints the figure
   *   light           shade the whole figure from the upper left
   *   memo            an object to keep between frames of the same figure.
   *                   It remembers where the figure was (memo.box, in art
   *                   pixels, null if nothing was drawn), so the next frame
   *                   only has to look there.
   */
  render(wUnits, hUnits, ox, oy, density, draw, light = false, memo = null) {
    const W = Math.ceil(wUnits * density - 1e-6), H = Math.ceil(hUnits * density - 1e-6);
    const ss = samplesFor(density), bw = W * ss, bh = H * ss;
    const { big, bx, small, sx } = this;
    if (big.width !== bw || big.height !== bh) { big.width = bw; big.height = bh; this.grad = null; }
    bx.setTransform(1, 0, 0, 1, 0, 0);
    bx.globalCompositeOperation = 'source-over';
    bx.clearRect(0, 0, bw, bh);
    const k = density * ss;
    bx.setTransform(k, 0, 0, k, ox * k, oy * k);
    draw(bx);
    bx.setTransform(1, 0, 0, 1, 0, 0);
    if (light) {
      // warm from the upper left, cool shade to the right and at the feet
      if (!this.grad) {
        const gx = bx.createLinearGradient(bw * 0.26, 0, bw * 0.74, 0);
        gx.addColorStop(0, 'rgba(255,240,214,0.16)'); gx.addColorStop(0.46, 'rgba(255,240,214,0)'); gx.addColorStop(0.56, 'rgba(14,10,48,0)'); gx.addColorStop(1, 'rgba(14,10,48,0.3)');
        const gy = bx.createLinearGradient(0, bh * 0.5, 0, bh * 0.92);
        gy.addColorStop(0, 'rgba(14,10,48,0)'); gy.addColorStop(1, 'rgba(14,10,48,0.24)');
        this.grad = [gx, gy];
      }
      bx.globalCompositeOperation = 'source-atop';
      bx.fillStyle = this.grad[0]; bx.fillRect(0, 0, bw, bh);
      bx.fillStyle = this.grad[1]; bx.fillRect(0, 0, bw, bh);
      bx.globalCompositeOperation = 'source-over';
    }
    if (small.width !== W || small.height !== H) { small.width = W; small.height = H; } else sx.clearRect(0, 0, W, H);
    if (!this.buf || this.buf.length < W * H) { this.buf = new Uint32Array(W * H); this.scratch = new Uint32Array(W * H); }
    // A figure fills a fraction of its frame and moves little between poses,
    // so look only around where it was last time...
    const last = memo && memo.W === W && memo.H === H ? memo.box : null;
    let box = null, all = true;
    if (last) {
      const pad = Math.ceil(5 * density) + 1;
      const r = [Math.max(0, last[0] - pad), Math.max(0, last[1] - pad), Math.min(W - 1, last[2] + pad), Math.min(H - 1, last[3] + pad)];
      box = this.resample(r, ss);
      // ...unless it turns out to reach the edge of that, and may carry on past it.
      all = !box || (box[0] === r[0] && r[0] > 0) || (box[1] === r[1] && r[1] > 0) || (box[2] === r[2] && r[2] < W - 1) || (box[3] === r[3] && r[3] < H - 1);
      if (all) sx.clearRect(0, 0, W, H);
    }
    if (all) box = this.resample([0, 0, W - 1, H - 1], ss);
    if (memo) { memo.W = W; memo.H = H; memo.box = box; }
    return small;
  }

  /** Turn the region r = [x0, y0, x1, y1] (art pixels) of the drawing into pixel art; returns what was filled. */
  resample(r, ss) {
    const rw = r[2] - r[0] + 1, rh = r[3] - r[1] + 1;
    const src = new Uint32Array(this.bx.getImageData(r[0] * ss, r[1] * ss, rw * ss, rh * ss).data.buffer);
    const out = this.buf.subarray(0, rw * rh);
    const b = pixelate(src, rw, rh, out, ss);
    if (!b) return null;
    outline(out, rw, rh, this.scratch);
    this.sx.putImageData(new ImageData(new Uint8ClampedArray(this.buf.buffer, 0, rw * rh * 4), rw, rh), r[0], r[1]);
    return [b[0] + r[0], b[1] + r[1], b[2] + r[0], b[3] + r[1]];
  }
}
