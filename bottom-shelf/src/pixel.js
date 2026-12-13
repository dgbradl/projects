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
 * Draws things as pixel art. One of these owns the scratch canvases, which
 * only ever grow, so make one and keep it.
 */
/**
 * Make a canvas context drop its soft glows (canvas shadows) while `when()`
 * says so: a blurred halo turns to mush once it is cut into pixels.
 */
export function muteGlow(ctx, when = () => true) {
  const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'shadowBlur');
  if (d && d.set) Object.defineProperty(ctx, 'shadowBlur', { get: () => d.get.call(ctx), set: (v) => { d.set.call(ctx, when() ? 0 : v); } });
}

export class Pixelator {
  constructor() {
    this.big = document.createElement('canvas');
    this.bx = this.big.getContext('2d', { willReadFrequently: true });
    this.small = document.createElement('canvas');
    this.sx = this.small.getContext('2d', { willReadFrequently: true });
    this.buf = null;
    this.scratch = null;
    this.grad = null;
    this.W = 0; this.H = 0;   // size of the last render, in art pixels
    this.box = null;          // what it filled: [x0, y0, x1, y1], or null
    // A render can ask for soft glows to be dropped; the scene's own lighting
    // does the glowing.
    this.glow = true;
    muteGlow(this.bx, () => !this.glow);
    // Lettering on signs is drawn with strokes thinner than an art pixel, and
    // would come out as crumbs. A render can ask for text to be inked heavier,
    // by this many art pixels.
    this.ink = 0;
    // The same goes for hairlines (wires, railings, chain-link): a render can
    // set the thinnest a stroke may be, in the drawing's own units.
    this.hair = 0;
    const bx = this.bx, fill = bx.fillText;
    const lw = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(bx), 'lineWidth');
    if (lw && lw.set) Object.defineProperty(bx, 'lineWidth', { get: () => lw.get.call(bx), set: (v) => { lw.set.call(bx, this.hair && v < this.hair ? this.hair : v); } });
    bx.fillText = (...a) => {
      fill.apply(bx, a);
      if (!this.ink) return;
      const m = bx.getTransform(), s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
      bx.save();
      bx.strokeStyle = bx.fillStyle; bx.lineJoin = 'round'; bx.lineWidth = (this.ink * this.ss) / s;
      bx.strokeText(...a);
      bx.restore();
    };
  }

  /**
   * Draw something and return a canvas whose top-left W×H pixels hold it as
   * pixel art (valid until the next call; this.box says what was filled).
   *
   *   W, H        size of the art, in art pixels
   *   tx, ty      where the drawing's origin sits in it, in art pixels
   *   density     art pixels per unit of the drawing
   *   draw(ctx)   paints it
   *   opts.light    shade the whole thing from the upper left (figures)
   *   opts.outline  ring it with a dark outline (default true)
   *   opts.glow     keep canvas shadows (default true)
   *   opts.ink      thicken text by this many art pixels (default 0)
   *   opts.line     the thinnest a stroke may be, in art pixels (default 0: as drawn)
   *   opts.ss       samples per art pixel each way (default: by density)
   *   opts.memo     an object to keep between frames of the same thing. It
   *                 remembers where the drawing was (memo.box), so the next
   *                 frame only has to look there.
   *   opts.region   [x0, y0, x1, y1] in art pixels: redo just this part and
   *                 leave the rest of the canvas alone (it must still hold
   *                 the previous render of the same thing)
   */
  render(W, H, tx, ty, density, draw, opts = {}) {
    const { light = false, outline: ring = true, glow = true, ink = 0, line = 0, memo = null, region = null } = opts;
    const ss = opts.ss || samplesFor(density), bw = W * ss, bh = H * ss;
    const { big, bx, small, sx } = this;
    if (big.width < bw || big.height < bh) { big.width = Math.max(big.width, bw); big.height = Math.max(big.height, bh); }
    if (small.width < W || small.height < H) { small.width = Math.max(small.width, W); small.height = Math.max(small.height, H); }
    if (!this.buf || this.buf.length < W * H) { this.buf = new Uint32Array(W * H); this.scratch = new Uint32Array(W * H); }
    this.W = W; this.H = H; this.ss = ss; this.ring = ring; this.glow = glow; this.ink = ink;
    bx.save();
    bx.setTransform(1, 0, 0, 1, 0, 0);
    bx.globalCompositeOperation = 'source-over';
    bx.globalAlpha = 1;
    bx.lineWidth = 1;
    this.hair = line / density;
    // nothing is painted outside the art (the scratch canvas may be bigger than it)
    bx.beginPath();
    if (region) bx.rect(region[0] * ss, region[1] * ss, (region[2] - region[0] + 1) * ss, (region[3] - region[1] + 1) * ss);
    else bx.rect(0, 0, bw, bh);
    bx.clip();
    bx.clearRect(0, 0, bw, bh);
    const k = density * ss;
    bx.setTransform(k, 0, 0, k, tx * ss, ty * ss);
    draw(bx);
    bx.setTransform(1, 0, 0, 1, 0, 0);
    if (light) {
      // warm from the upper left, cool shade to the right and at the feet
      if (!this.grad || this.grad.bw !== bw || this.grad.bh !== bh) {
        const gx = bx.createLinearGradient(bw * 0.26, 0, bw * 0.74, 0);
        gx.addColorStop(0, 'rgba(255,240,214,0.16)'); gx.addColorStop(0.46, 'rgba(255,240,214,0)'); gx.addColorStop(0.56, 'rgba(14,10,48,0)'); gx.addColorStop(1, 'rgba(14,10,48,0.3)');
        const gy = bx.createLinearGradient(0, bh * 0.5, 0, bh * 0.92);
        gy.addColorStop(0, 'rgba(14,10,48,0)'); gy.addColorStop(1, 'rgba(14,10,48,0.24)');
        this.grad = { gx, gy, bw, bh };
      }
      bx.globalCompositeOperation = 'source-atop';
      bx.fillStyle = this.grad.gx; bx.fillRect(0, 0, bw, bh);
      bx.fillStyle = this.grad.gy; bx.fillRect(0, 0, bw, bh);
    }
    bx.restore();
    this.glow = true; this.ink = 0; this.hair = 0;

    if (region) {
      const r = [Math.max(0, region[0]), Math.max(0, region[1]), Math.min(W - 1, region[2]), Math.min(H - 1, region[3])];
      sx.clearRect(r[0], r[1], r[2] - r[0] + 1, r[3] - r[1] + 1);
      this.box = this.resample(r);
      return small;
    }
    sx.clearRect(0, 0, W, H);
    // Most things fill a fraction of their frame and move little between
    // frames, so look only around where this one was last time...
    const last = memo && memo.W === W && memo.H === H ? memo.box : null;
    let box = null, all = true;
    if (last) {
      const pad = Math.ceil(5 * density) + 1;
      const r = [Math.max(0, last[0] - pad), Math.max(0, last[1] - pad), Math.min(W - 1, last[2] + pad), Math.min(H - 1, last[3] + pad)];
      box = this.resample(r);
      // ...unless it turns out to reach the edge of that, and may carry on past it.
      all = !box || (box[0] === r[0] && r[0] > 0) || (box[1] === r[1] && r[1] > 0) || (box[2] === r[2] && r[2] < W - 1) || (box[3] === r[3] && r[3] < H - 1);
      if (all) sx.clearRect(0, 0, W, H);
    }
    if (all) box = this.resample([0, 0, W - 1, H - 1]);
    if (memo) { memo.W = W; memo.H = H; memo.box = box; }
    this.box = box;
    return small;
  }

  /**
   * A figure in a box given in its own drawing units: wUnits × hUnits, with
   * the drawing's origin at (ox, oy). Same options as render.
   */
  figure(wUnits, hUnits, ox, oy, density, draw, opts) {
    return this.render(Math.ceil(wUnits * density - 1e-6), Math.ceil(hUnits * density - 1e-6), ox * density, oy * density, density, draw, opts);
  }

  /** The last render on a canvas of its own, exactly its size. */
  copy() {
    const cv = document.createElement('canvas');
    cv.width = this.W; cv.height = this.H;
    cv.getContext('2d').drawImage(this.small, 0, 0, this.W, this.H, 0, 0, this.W, this.H);
    return cv;
  }

  /** Turn the region r = [x0, y0, x1, y1] (art pixels) of the drawing into pixel art; returns what was filled. */
  resample(r) {
    const ss = this.ss, rw = r[2] - r[0] + 1, rh = r[3] - r[1] + 1;
    const src = new Uint32Array(this.bx.getImageData(r[0] * ss, r[1] * ss, rw * ss, rh * ss).data.buffer);
    const out = this.buf.subarray(0, rw * rh);
    const b = pixelate(src, rw, rh, out, ss);
    if (!b) return null;
    if (this.ring) outline(out, rw, rh, this.scratch);
    this.sx.putImageData(new ImageData(new Uint8ClampedArray(this.buf.buffer, 0, rw * rh * 4), rw, rh), r[0], r[1]);
    return [b[0] + r[0], b[1] + r[1], b[2] + r[0], b[3] + r[1]];
  }
}

// ───────────── sprites on the world's pixel grid ─────────────

/** How often a second an animated piece of the bar is redrawn as pixels. */
const WORLD_FPS = 6;
const HARD_MS = 45;
const INK = 0.55;   // how much heavier lettering is drawn, in art pixels
const BUDGET_MS = 6;

/**
 * Pixel-art sprites of things that stand still in the world: furniture, wall
 * decor, the floor and walls, the street, the buildings. Each is painted once
 * by the same vector code as ever, pixelated, and kept; all of them sit on
 * one grid of art pixels anchored to the world, so neighbouring pieces line
 * up.
 *
 * A painting is handed a stand-in for the frame's `env`. What it reads from
 * it is noted, and the sprite is redrawn only when one of those values
 * changes — so a stool is drawn once, and a jukebox that reads the clock is
 * redrawn a few times a second (the clock it sees ticks at WORLD_FPS).
 */
export class SpriteCache {
  constructor(pix = new Pixelator()) {
    this.pix = pix;
    this.map = new Map();
    this.env = null;
    this.tq = 0;
    this.spent = 0;       // ms spent painting this frame (the renderer adds its figures' time too)
    this.budget = BUDGET_MS;   // ...before refreshes wait their turn
    this.forced = false;  // a refresh has already jumped the queue this frame
    this.hard = HARD_MS;  // ...before even brand-new sprites wait (the caller draws them smooth meanwhile)
    this.frame = 0;
    const used = this.used = new Set();
    this.as = null;       // while painting: values that stand in for the frame's (see opts.as)
    this.probe = new Proxy({}, { get: (_, k) => {
      if (this.as && k in this.as) return this.as[k];
      used.add(k);
      return k === 't' ? this.tq : this.env[k];
    } });
  }

  /** Start a frame: `env` is what paintings may read this frame. */
  begin(env) {
    this.env = env;
    this.tq = Math.floor(env.t * WORLD_FPS) / WORLD_FPS;
    this.spent = 0;
    this.hard = HARD_MS;
    this.budget = BUDGET_MS;
    this.forced = false;
    if (++this.frame % 300 === 0) for (const [id, e] of this.map) if (e.seen < this.frame - 600) this.map.delete(id);
  }

  /**
   * Paint every new or out-of-date sprite this frame, however long it takes.
   * For a scene nobody has seen yet, or one that has just changed all over
   * (night falls): one slow frame beats watching it fill in piecemeal.
   */
  rush() { this.hard = Infinity; this.budget = Infinity; }

  /** Does sprite `e` still show what its painting would paint now? */
  current(e) {
    for (let i = 0; i < e.deps.length; i++) {
      const k = e.deps[i];
      if ((k === 't' ? this.tq : this.env[k]) !== e.vals[i]) return false;
    }
    return true;
  }

  /**
   * The sprite for `id`, painted if need be, or null if there is nothing to
   * show yet and no time left this frame to paint it.
   *
   *   sig     anything else the painting depends on (type, position…): a new
   *           value throws the old sprite away
   *   box     [x0, y0, x1, y1], world units: room for the painting. It is
   *           grown, and the painting redone, if the painting reaches its edge.
   *   paint(ctx, env)
   *   opts.outline  ring the sprite with a dark outline, as figures are
   *   opts.whole    keep the whole box, not just the painted part (needed for
   *                 patch, and for tiles of something bigger)
   *   opts.scale    art pixels per unit, as a multiple of the world's (for
   *                 things that are not in world units, like the far skyline)
   *   opts.stamp    one more value the painting depends on, for what does
   *                 not come from env: when it changes the sprite is redone
   *                 in its turn, the old one showing meanwhile
   *   opts.must     never answer null: paint it now if it is new
   *   opts.as       { key: value } the painting is to see in place of the
   *                 frame's env — to paint the night version of a thing by
   *                 day, say. Give such versions ids of their own.
   *   opts.line, opts.ss   as for Pixelator.render
   */
  get(id, sig, box, paint, opts = {}) {
    let e = this.map.get(id);
    if (!e) this.map.set(id, e = { sig: null, px: 0, ver: 0, late: 0, cv: null, memo: {}, deps: [], vals: [], stamp: undefined });
    e.seen = this.frame;
    if (e.sig !== sig) { e.px = 0; e.sig = sig; e.box = null; }
    const px = style.px * (opts.scale || 1);
    if (!e.px) {
      if (this.spent > this.hard && !opts.must) return null;
      this.paint(e, box, paint, opts, px);
    } else if (e.px !== px || e.stamp !== opts.stamp || !this.current(e)) {
      // Over budget, a refresh waits — but not for ever, and when its
      // patience runs out only one a frame goes ahead regardless.
      const over = this.spent > this.budget;
      if (over && (e.late < 6 || this.forced)) e.late++;
      else { if (over) this.forced = true; this.paint(e, box, paint, opts, px); }
    }
    return e;
  }

  /**
   * Is there a painted, up-to-date sprite for `id`? Asking also keeps it
   * from being forgotten — for pieces that are out of sight for now.
   */
  fresh(id, sig, opts = {}) {
    const e = this.map.get(id);
    if (!e || e.sig !== sig || !e.px) return false;
    e.seen = this.frame;
    return e.px === style.px * (opts.scale || 1) && e.stamp === opts.stamp && this.current(e);
  }

  paint(e, box, paint, opts, px = style.px) {
    const t0 = performance.now();
    let b = e.box || box, hit = null, W, H, ax, ay;
    for (let tries = 0; tries < 4; tries++) {
      ax = Math.floor(b[0] * px); ay = Math.floor(b[1] * px);
      W = Math.ceil(b[2] * px) - ax; H = Math.ceil(b[3] * px) - ay;
      this.used.clear();
      this.as = opts.as || null;
      this.pix.render(W, H, -ax, -ay, px, (c) => paint(c, this.probe), { outline: !!opts.outline, glow: false, ink: INK, line: opts.line || 0, ss: opts.ss || 0, memo: opts.whole ? null : e.memo });
      this.as = null;
      hit = this.pix.box;
      if (!hit || opts.whole) break;
      // painted right up to an edge: it probably wanted to go further, so make room
      const l = hit[0] <= 0, t = hit[1] <= 0, r = hit[2] >= W - 1, d = hit[3] >= H - 1;
      if (!(l || t || r || d)) break;
      const gx = (b[2] - b[0]) * 0.35 + 12, gy = (b[3] - b[1]) * 0.35 + 12;
      b = [b[0] - (l ? gx : 0), b[1] - (t ? gy : 0), b[2] + (r ? gx : 0), b[3] + (d ? gy : 0)];
    }
    e.box = b;
    if (opts.whole && hit) hit = [0, 0, W - 1, H - 1];
    if (hit) {
      const w = hit[2] - hit[0] + 1, h = hit[3] - hit[1] + 1;
      if (!e.cv) { e.cv = document.createElement('canvas'); e.cx = e.cv.getContext('2d'); e.cv.width = w; e.cv.height = h; }
      else if (e.cv.width < w || e.cv.height < h) { e.cv.width = Math.max(e.cv.width, w); e.cv.height = Math.max(e.cv.height, h); }
      else e.cx.clearRect(0, 0, e.w, e.h);
      e.cx.drawImage(this.pix.small, hit[0], hit[1], w, h, 0, 0, w, h);
      e.ax = ax + hit[0]; e.ay = ay + hit[1]; e.w = w; e.h = h;
    } else { e.w = 0; e.h = 0; }
    e.bx = ax; e.by = ay; e.bw = W; e.bh = H;
    e.px = px; e.late = 0; e.ver++; e.stamp = opts.stamp;
    e.deps = [...this.used];
    e.vals = e.deps.map((k) => (k === 't' ? this.tq : this.env[k]));
    this.spent += performance.now() - t0;
  }

  /**
   * Repaint just part of a `whole` sprite: rect = [x0, y0, x1, y1] in world
   * units. For big layers where a little changes (a floor getting grubbier).
   */
  patch(id, rect, paint) {
    const e = this.map.get(id);
    if (!e || !e.px || e.px !== style.px || !e.cv) return;
    const t0 = performance.now();
    const px = e.px;
    const r = [Math.max(0, Math.floor(rect[0] * px) - e.bx - 1), Math.max(0, Math.floor(rect[1] * px) - e.by - 1), Math.min(e.bw - 1, Math.ceil(rect[2] * px) - e.bx + 1), Math.min(e.bh - 1, Math.ceil(rect[3] * px) - e.by + 1)];
    if (r[2] < r[0] || r[3] < r[1]) return;
    const w = r[2] - r[0] + 1, h = r[3] - r[1] + 1;
    this.pix.render(e.bw, e.bh, -e.bx, -e.by, px, (c) => paint(c, this.probe), { outline: false, glow: false, ink: INK, region: r });
    e.cx.clearRect(r[0], r[1], w, h);
    e.cx.drawImage(this.pix.small, r[0], r[1], w, h, r[0], r[1], w, h);
    e.ver++;
    this.spent += performance.now() - t0;
  }

  /**
   * Put sprite `e` on screen. The context's transform is replaced: z is
   * device pixels per world unit and (ex, ey) where the world's origin lands,
   * in device pixels. Sprites are placed on whole device pixels, so pieces
   * that touch in the world touch on screen.
   */
  blit(ctx, e, z, ex, ey) {
    if (!e.w) return;
    const r = z / e.px;
    const x0 = Math.round(ex + e.ax * r), y0 = Math.round(ey + e.ay * r);
    const x1 = Math.round(ex + (e.ax + e.w) * r), y1 = Math.round(ey + (e.ay + e.h) * r);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = r < 0.999;   // art pixels stay hard-edged unless they are being shrunk
    ctx.drawImage(e.cv, 0, 0, e.w, e.h, x0, y0, x1 - x0, y1 - y0);
    ctx.imageSmoothingEnabled = true;
  }
}
