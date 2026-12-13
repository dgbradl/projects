// Puts the whole scene on screen: camera, cached static layers, depth-sorted
// furniture and characters, soft shadows, night lighting, bloom and colour
// grade, weather, and the little overlays (emotes, floating cash).

import { P, unP, HW, HH, diamond, poly, rr, onGround, onFaceY, onFaceX } from './iso.js';
import { ITEMS } from './defs.js';
import { itemCells, cellsFor, PAD, DX, DY } from './grid.js';
import { grid } from './game.js';
import { drawChar, charHeight, drawGlass, drawFrog } from './chars.js';
import { style, fitDensity, Pixelator, SpriteCache } from './pixel.js';
import { expr } from './charkit.js';
import { drawItemCell, drawFlat, cellHasFront, seatLift, BAR_H } from './items.js';
import { drawWallItem } from './items.js';
import * as S from './scene.js';
import { soft } from './tex.js';
import { genLook } from './gen.js';
import { RNG, hash2, hashStr, clamp } from './rng.js';

const TAU = Math.PI * 2;
const WALL_H = S.WALL_H;
const U = 32;
// sprite box for one character, in world px around the feet
const SPR = { x: 48, top: 108, bot: 14 };
// Milliseconds a frame may spend re-posing pixel-art figures before the rest wait their turn.
const POSE_BUDGET = 5;
const TILE = 192;   // the street is baked in square tiles this many art pixels across
const CHUNK = 320;  // ...and the far skyline in strips this many wide
const EVERYWHERE = [-Infinity, -Infinity, Infinity, Infinity];
let SCENES = 0;
// Streets and buildings are big and plain next to a face: unless the pixels
// are coarse, one sample for each is enough, and they are the costly ones.
const citySamples = () => (style.px >= 1.4 ? 1 : 2);

const mkCanvas = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    [this.fg, this.fgx] = mkCanvas();   // everything on the block, lit as one
    [this.bg, this.bgx] = mkCanvas();   // cached: skyline + buildings
    [this.gd, this.gdx] = mkCanvas();   // cached: street, floor, back walls
    [this.lm, this.lmx] = mkCanvas();   // low-res light map
    [this.sh, this.shx] = mkCanvas();   // low-res shadow buffer
    [this.b1, this.b1x] = mkCanvas();   // bloom chain
    [this.b2, this.b2x] = mkCanvas();
    [this.b3, this.b3x] = mkCanvas();
    [this.sp, this.spx] = mkCanvas();   // one character, shaded
    [this.so, this.sox] = mkCanvas();   // its silhouette, for the outline
    this.keys = {};
    this.cam = { x: 0, y: 90, zoom: 1.4 };
    this.view = { x: 0, y: 0, w: 800, h: 600 };
    this.W = 0; this.H = 0; this.dpr = 1;
    this.picks = [];
    this._band = null;
    this.fx = true;
    this.sprites = new WeakMap(); // look -> its last finished frame
    this.world = new SpriteCache(); // pixel-art sprites of the bar and its furniture
    this.wz = 1; this.wex = 0; this.wey = 0; // the world transform, in device pixels
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = this.cv.clientWidth || 800, H = this.cv.clientHeight || 600;
    if (W === this.W && H === this.H && dpr === this.dpr) return;
    this.W = W; this.H = H; this.dpr = dpr;
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    for (const c of [this.cv, this.fg, this.bg, this.gd]) { c.width = pw; c.height = ph; }
    this.lm.width = Math.ceil(W / 3); this.lm.height = Math.ceil(H / 3);
    this.sh.width = Math.ceil(pw / 4); this.sh.height = Math.ceil(ph / 4);
    this.b1.width = Math.ceil(pw / 4); this.b1.height = Math.ceil(ph / 4);
    this.b2.width = Math.ceil(pw / 8); this.b2.height = Math.ceil(ph / 8);
    this.b3.width = Math.ceil(pw / 16); this.b3.height = Math.ceil(ph / 16);
    this.keys = {};
  }

  /** The part of the canvas not hidden behind UI panels (CSS pixels). */
  setView(x, y, w, h) { this.view = { x, y, w: Math.max(50, w), h: Math.max(50, h) }; }
  get cx() { return this.view.x + this.view.w / 2; }
  get cy() { return this.view.y + this.view.h / 2; }

  /**
   * Frame the whole bar. `lazy` is for a window being dragged to a new size:
   * the pixel art keeps its density until the dragging stops, so it is not
   * all redrawn at every step.
   */
  fit(g, lazy = false) {
    const { w, h } = g.room;
    const left = -h * HW - 70, right = w * HW + 70, top = -WALL_H - 70, bottom = (w + h) * HH + 96;
    this.cam.zoom = clamp(Math.min(this.view.w / (right - left), this.view.h / (bottom - top)), 0.45, 2.6);
    this.cam.x = (left + right) / 2;
    this.cam.y = (top + bottom) / 2;
    const first = !this.fitS;
    this.fitS = this.cam.zoom * this.dpr;
    if (lazy && !first) this.refitAt = performance.now() + 250;
    else this.restyle();
  }

  /** The art style changed (or the view has settled): pick the sprite density again for the fitted view. */
  restyle() {
    if (!this.fitS) return;
    this.refitAt = 0;
    fitDensity(this.fitS, this.dpr);
    this.artS = this.fitS;   // the view the pixel grid was laid out for
  }

  /** The part of the world on screen, and `m` beyond: [x0, y0, x1, y1] in world units. */
  seen(m = 0) {
    const z = this.cam.zoom, x0 = this.cam.x - this.cx / z, y0 = this.cam.y - this.cy / z;
    return [x0 - m, y0 - m, x0 + this.W / z + m, y0 + this.H / z + m];
  }

  w2s(wx, wy) { return [this.cx + (wx - this.cam.x) * this.cam.zoom, this.cy + (wy - this.cam.y) * this.cam.zoom]; }
  s2w(sx, sy) { return [(sx - this.cx) / this.cam.zoom + this.cam.x, (sy - this.cy) / this.cam.zoom + this.cam.y]; }

  zoomAt(sx, sy, f) {
    const [wx, wy] = this.s2w(sx, sy);
    this.cam.zoom = clamp(this.cam.zoom * f, 0.45, 3.2);
    this.cam.x = wx - (sx - this.cx) / this.cam.zoom;
    this.cam.y = wy - (sy - this.cy) / this.cam.zoom;
  }

  pan(dx, dy, g) {
    this.cam.x -= dx / this.cam.zoom;
    this.cam.y -= dy / this.cam.zoom;
    if (g) {
      const { w, h } = g.room;
      this.cam.x = clamp(this.cam.x, -(h + PAD) * HW, (w + PAD) * HW);
      this.cam.y = clamp(this.cam.y, -260, (w + h + PAD) * HH + 120);
    }
  }

  // ───────────── picking ─────────────

  tileAt(sx, sy) {
    const [wx, wy] = this.s2w(sx, sy);
    const [fx, fy] = unP(wx, wy);
    return { x: Math.floor(fx), y: Math.floor(fy), fx, fy };
  }

  /** Which back-wall slot is under the cursor, if any. */
  wallAt(g, sx, sy) {
    const { w, h } = g.room;
    const [wx, wy] = this.s2w(sx, sy);
    const nx = wx / HW, nz = nx * HH - wy;
    if (nx >= 0 && nx < w && nz > 0 && nz <= WALL_H + 6) return { wall: 'N', pos: Math.floor(nx) };
    const my = -wx / HW, mz = my * HH - wy;
    if (my >= 0 && my < h && mz > 0 && mz <= WALL_H + 6) return { wall: 'W', pos: Math.floor(my) };
    const t = this.tileAt(sx, sy);
    if (t.y === 0 && t.x >= 0 && t.x < w && t.fy < 0.5) return { wall: 'N', pos: t.x };
    if (t.x === 0 && t.y >= 0 && t.y < h && t.fx < 0.5) return { wall: 'W', pos: t.y };
    return null;
  }

  itemAt(g, sx, sy) {
    const t = this.tileAt(sx, sy);
    const { w, h } = g.room;
    if (t.x >= 0 && t.y >= 0 && t.x < w && t.y < h) {
      // prefer solid furniture over rugs
      let flat = null;
      for (const it of g.items) {
        for (const c of itemCells(it)) {
          if (c.x === t.x && c.y === t.y) { if (c.t === 'f') flat = it; else return { kind: 'item', it }; }
        }
      }
      if (flat) return { kind: 'item', it: flat };
    }
    const ws = this.wallAt(g, sx, sy);
    if (ws) {
      const wi = g.wallItems.find((o) => o.wall === ws.wall && o.pos === ws.pos);
      if (wi) return { kind: 'wall', it: wi };
    }
    return null;
  }

  actorAt(sx, sy) {
    const [wx, wy] = this.s2w(sx, sy);
    let best = null;
    for (const p of this.picks) {
      if (Math.abs(wx - p.sx) < 12 && wy < p.sy + 5 && wy > p.sy - p.h - 6) { if (!best || p.k > best.k) best = p; }
    }
    return best ? best.a : null;
  }

  // ───────────── helpers ─────────────

  setWorld(ctx, q = 1) {
    const z = this.cam.zoom * this.dpr * q;
    let ex = (this.cx - this.cam.x * this.cam.zoom) * this.dpr * q, ey = (this.cy - this.cam.y * this.cam.zoom) * this.dpr * q;
    // pixel art wants the world to start on a whole device pixel
    if (q === 1 && style.pixel) { ex = Math.round(ex); ey = Math.round(ey); }
    ctx.setTransform(z, 0, 0, z, ex, ey);
  }

  // ───────────── the bar as pixel art ─────────────

  /**
   * Draw a piece of the world as a pixel sprite (see SpriteCache.get) onto a
   * context that has the world transform. False if there is no sprite to show
   * this frame, in which case the caller draws the piece the smooth way.
   */
  sprite(ctx, id, sig, box, paint, opts) {
    const e = this.world.get(id, sig, box, paint, opts);
    if (!e) return false;
    this.world.blit(ctx, e, this.wz, this.wex, this.wey);
    ctx.setTransform(this.wz, 0, 0, this.wz, this.wex, this.wey);
    return true;
  }

  /** The floor and back walls as one pixel layer; only the tiles whose grime changed are redone. */
  shellLayer(g, sc) {
    const { w, h, grime } = g.room;
    const paint = (c) => { S.drawFloor(c, g, sc); S.drawBackWalls(c, g, sc); };
    const sig = `${w}x${h}|${g.floor}|${g.wall}|${sc.seed}|${g.problems.sticky ? 1 : 0}${g.problems.flicker ? 1 : 0}${g.problems.leak ? 1 : 0}${g.problems.smell ? 1 : 0}`;
    const box = [-(h + 0.22) * HW - 2, -WALL_H - 0.44 * HH - 3, (w + 0.22) * HW + 2, (w + h) * HH + 2];
    const had = this.world.map.get('shell');
    if (!had || had.sig !== sig) this.world.rush();   // a room not drawn before: build all of it now
    const e = this.world.get('shell', sig, box, paint, { whole: true });
    if (!e) return null;
    const lv = (v) => Math.round(v * 12);
    if (e.ver !== this._shellVer || !this._grime || this._grime.length !== grime.length) this._grime = Int8Array.from(grime, lv);
    else if (e.px === style.px) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < grime.length; i++) {
        const v = lv(grime[i]);
        if (v === this._grime[i]) continue;
        this._grime[i] = v;
        const tx = i % w, ty = (i - tx) / w, m = 0.6;   // a stain spills a little past its tile
        x0 = Math.min(x0, (tx - ty - 1 - 2 * m) * HW); x1 = Math.max(x1, (tx - ty + 1 + 2 * m) * HW);
        y0 = Math.min(y0, (tx + ty - 2 * m) * HH); y1 = Math.max(y1, (tx + ty + 2 + 2 * m) * HH);
      }
      if (x1 > x0) this.world.patch('shell', [x0, y0, x1, y1], paint);
    }
    this._shellVer = e.ver;
    return e;
  }

  /** A rug, dance floor or other flat piece. */
  flat(ctx, def, it, env, pre = 'f') {
    if (style.pixel) {
      const cells = cellsFor(it.type, it.rot);
      const ew = Math.max(...cells.map((c) => c.dx)) + 1, eh = Math.max(...cells.map((c) => c.dy)) + 1;
      const box = [(it.x - it.y - eh) * HW - 4, (it.x + it.y) * HH - 4, (it.x + ew - it.y) * HW + 4, (it.x + it.y + ew + eh) * HH + 4];
      if (this.sprite(ctx, `${pre}${it.uid}`, `${it.type}|${it.x}|${it.y}|${it.rot}`, box, (c, e) => drawFlat(c, def, it, e))) return;
    }
    drawFlat(ctx, def, it, env);
  }

  /** One cell of a piece of furniture (pass 1 is the part that stands in front of whoever uses it). */
  itemCell(ctx, def, it, c, env, pass, id, sig) {
    if (style.pixel) {
      const [x, y] = P(c.x, c.y);
      if (this.sprite(ctx, id, sig, [x - HW - 14, y - 112, x + HW + 14, y + 2 * HH + 8], (q, e) => drawItemCell(q, def, it, c, e, pass))) return;
    }
    drawItemCell(ctx, def, it, c, env, pass);
  }

  /** Something hanging on a back wall. */
  wallItem(ctx, wi, env, pre = 'w') {
    const def = ITEMS[wi.type];
    const N = wi.wall === 'N';
    const paint = (c, e) => (N ? onFaceY(c, wi.pos + 0.5, 0, (q) => drawWallItem(q, def, wi, e)) : onFaceX(c, 0, wi.pos + 0.5, (q) => drawWallItem(q, def, wi, e)));
    if (style.pixel) {
      const [x, y] = N ? P(wi.pos + 0.5, 0) : P(0, wi.pos + 0.5);
      if (this.sprite(ctx, `${pre}${wi.uid}`, `${wi.type}|${wi.wall}|${wi.pos}`, [x - 22, y - WALL_H - 14, x + 22, y + 14], paint)) return;
    }
    paint(ctx, env);
  }

  /** A pendant lamp. */
  bulb(ctx, b, i, env, tier) {
    if (style.pixel) {
      const [x, y] = P(b.x, b.y, 84);
      if (this.sprite(ctx, `b${i}`, `${b.x}|${b.y}|${tier}`, [x - 13, y - (WALL_H - 78) - 4, x + 13, y + 8], (c, e) => this.drawBulb(c, b, e, tier))) return;
    }
    this.drawBulb(ctx, b, env, tier);
  }

  // ───────────── the street and the city as pixel art ─────────────

  /**
   * The sprite of a piece of the city or street that stands still. If it is
   * on screen (`view`, from seen()) it is painted at once. If it is not — or
   * there is no view, because the piece is only being got ready — it waits
   * for a quiet frame, one piece at a time, and null is returned. That way
   * most of the block is ready before the camera gets to it.
   */
  piece(id, sig, box, paint, opts, view) {
    const wd = this.world;
    if (view && box[2] >= view[0] && box[0] <= view[2] && box[3] >= view[1] && box[1] <= view[3]) return wd.get(id, sig, box, paint, { ...opts, must: true });
    if (!this._ahead && wd.spent < 1 && !wd.fresh(id, sig, opts)) { this._ahead = true; wd.get(id, sig, box, paint, opts); }
    return null;
  }

  /**
   * Something too big for one sprite, as a mosaic of square ones on the art
   * grid. `rect` is what it covers in world units and `has(x0, y0, x1, y1)`
   * says whether a tile holds any of it. Returns the tiles on screen.
   */
  mosaic(id, sig, rect, paint, has, opts, view, tag = '') {
    const px = style.px, T = TILE / px, m = 0.01 / px, out = [];
    for (let j = Math.floor(rect[1] / T); j * T < rect[3]; j++) {
      for (let i = Math.floor(rect[0] / T); i * T < rect[2]; i++) {
        const x0 = i * T, y0 = j * T;
        if (!has(x0, y0, x0 + T, y0 + T)) continue;
        const e = this.piece(`${id}:${i}:${j}${tag}`, `${sig}|${px}`, [x0 + m, y0 + m, x0 + T - m, y0 + T - m], paint, { ...opts, whole: true }, view);
        if (e) out.push(e);
      }
    }
    return out;
  }

  /**
   * Everything behind the bar — far towers, the block, the buildings — as
   * pixel sprites. Returns the steps that put it down, back to front, and a
   * key that changes when any of it does. Haze stays a soft gradient, laid
   * over the sprites.
   *
   * Each piece is kept in two versions, day and night. The one not on show
   * is painted in quiet frames, so that when night falls (or lifts) the
   * whole city does not have to be repainted in one go.
   */
  cityLayer(sc, env, hz, view) {
    const { W, dpr } = this, wd = this.world, z = this.cam.zoom;
    const zf = this.artS / dpr, u = zf / style.px;   // the fitted zoom, and an art pixel in CSS pixels at that zoom
    const ss = citySamples();
    const steps = [], vers = [];
    const sl = sc.slab, T = S.SLAB_T;
    const faces = (x0, y0, x1, y1) => {
      const c = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
      const a = c.map(([sx, sy]) => { const fx = sx / HW + sl.y1; return [fx, sy - (fx + sl.y1) * HH]; });   // along the left face, and how far down it
      const b = c.map(([sx, sy]) => { const fy = sl.x1 - sx / HW; return [fy, sy - (sl.x1 + fy) * HH]; });   // the same for the right one
      const off = (q, lo, hi) => q.every((v) => v[0] < lo) || q.every((v) => v[0] > hi) || q.every((v) => v[1] < -3) || q.every((v) => v[1] > T + 5);
      return !off(a, sl.x0, sl.x1) || !off(b, sl.y0, sl.y1);
    };
    const fr = [(sl.x0 - sl.y1) * HW, Math.min(sl.x0 + sl.y1, sl.x1 + sl.y0) * HH - 3, (sl.x1 - sl.y0) * HW, (sl.x1 + sl.y1) * HH + T + 5];
    const bx0 = sc.w + 3.2, bx1 = sc.w + PAD - 0.4;
    const pass = (N, live) => {
      const tag = N ? '@n' : '@d', as = { night: N }, vw = live ? view : null, all = live ? EVERYWHERE : null;
      const put = (e, zz = this.wz, ex = this.wex, ey = this.wey) => { if (e && live) { vers.push(e.ver); steps.push((x) => wd.blit(x, e, zz, ex, ey)); } };
      const smooth = (f) => { if (live) steps.push(f); };
      // The far towers are three flat layers that slide past each other, so
      // each is drawn in strips, in its own units (CSS pixels at the fitted
      // zoom, with every edge on the art grid), and placed where the layer is.
      for (let L = 0; L < 3; L++) {
        const kf = S.SKY_SIZE[L] * Math.sqrt(zf), kk = S.SKY_SIZE[L] * Math.sqrt(z);
        const sd = dpr * Math.sqrt(z / zf), ex = (W / 2 - this.cam.x * z * S.SKY_PAR[L]) * dpr, ey = hz * dpr, cw = CHUNK * u;
        for (let i = Math.floor(-ex / sd / cw); i * cw * sd + ex < W * dpr; i++) {
          const lo = i * cw, hi = lo + cw, rise = S.skylineRise(sc, L, kf, lo, hi);
          if (!rise) continue;
          const paint = (c, e) => S.skylineLayer(c, sc, e, L, kf, 0, 0, hi, u, lo);
          put(this.piece(`far${L}:${i}${tag}`, `${sc._id}|${u}|${zf}`, [lo + 0.01 * u, -rise - 4 * u, hi - 0.01 * u, 2 * u], paint, { scale: 1 / zf, ss: 1, whole: true, as }, all), sd, ex, ey);
        }
        smooth((x) => { x.setTransform(dpr, 0, 0, dpr, 0, 0); S.skylineHaze(x, env, L, kk, hz, W); });
      }
      // the block's cut faces, then its top (which the street covers)
      for (const e of this.mosaic('slab', `${sc._id}`, fr, (c, e) => S.drawSlabFaces(c, sc, e), faces, { ss, as }, vw, tag)) put(e);
      smooth((x) => { this.setWorld(x); S.drawSlabTop(x, sc, env); });
      // Buildings, one sprite each. Which windows are lit moves on now and
      // then, a building at a time, so it never costs more than one repaint.
      const building = (b) => {
        const stamp = N ? Math.floor((env.t + b.i * 4.7) / (S.EPOCH * 3)) : 0;
        const box = [(b.x0 - b.y1) * HW - 6, (b.x0 + b.y0) * HH - b.h - 64, (b.x1 - b.y0) * HW + 6, (b.x1 + b.y1) * HH + 8];
        put(this.piece(`bd${b.i}${tag}`, `${sc._id}`, box, (c, e) => S.drawBuilding(c, b, e, sc, stamp), { stamp, ss, line: 1, as }, vw));
      };
      for (const b of sc.back) building(b);
      for (let i = 0; i + 1 < sc.back.length; i++) put(this.piece(`wire${i}${tag}`, `${sc._id}`, S.wireBox(sc, i), (c, e) => S.drawWire(c, sc, e, i), { line: 1, as }, vw));
      smooth((x) => { this.setWorld(x); S.backHaze(x, sc, env); });
      put(this.piece(`billboard${tag}`, `${sc._id}`, [(bx0 - 0.45) * HW - 8, (bx0 + 0.45) * HH - 132, (bx1 - 0.45) * HW + 12, (bx1 + 0.45) * HH + 12], (c, e) => S.drawBillboard(c, sc, e), { ss, line: 1, as }, vw));
      for (const b of sc.left) building(b);
    };
    pass(env.night, true);
    pass(!env.night, false);
    S.backdropGlows(sc, env);
    return { steps, key: `${style.px}|${this.artS}|${vers.join(',')}` };
  }

  /** The street's ground as a mosaic of pixel tiles (the ones on screen). */
  streetTiles(sc, g, view) {
    const sl = sc.slab, lift = 70, e = 0.4;
    const r1 = [sc.w - e, sl.x1 + e, -e, sc.h + e], r2 = [sl.x0 - e, sl.x1 + e, sc.h - e, sl.y1 + e];   // alley and lot; pavement and road
    const has = (x0, y0, x1, y1) => {
      const q = [unP(x0, y0), unP(x1, y0), unP(x0, y1 + lift), unP(x1, y1 + lift)];
      const off = (r) => q.every((v) => v[0] < r[0]) || q.every((v) => v[0] > r[1]) || q.every((v) => v[1] < r[2]) || q.every((v) => v[1] > r[3]);
      return !off(r1) || !off(r2);
    };
    const rect = [(sl.x0 - sl.y1) * HW, (sl.x0 + sl.y0) * HH - lift, (sl.x1 - sl.y0) * HW, (sl.x1 + sl.y1) * HH + 2];
    return this.mosaic('street', `${sc._id}`, rect, (c, en) => S.drawStreet(c, sc, g, en), has, { ss: citySamples(), line: 1 }, view);
  }

  /** Something standing on the street: a sprite if it can be one, and its smoke either way. */
  prop(ctx, o, env) {
    let done = false;
    if (style.pixel && o.id && o.f) {
      const e = this.world.get(`p:${o.id}`, o.sig, o.box, o.f, { stamp: o.stamp, outline: !!o.outline, line: 1 });
      if (e) {
        // one that moves is drawn once, standing still, and slid along the art grid
        const dx = o.dx ? Math.round(o.dx * e.px) / e.px : 0, dy = o.dy ? Math.round(o.dy * e.px) / e.px : 0;
        ctx.globalAlpha = o.alpha ?? 1;
        this.world.blit(ctx, e, this.wz, this.wex + dx * this.wz, this.wey + dy * this.wz);
        ctx.globalAlpha = 1;
        ctx.setTransform(this.wz, 0, 0, this.wz, this.wex, this.wey);
        done = true;
      }
    }
    S.drawProp(ctx, o, env, !done);
  }

  /** Repaint a static layer only when what it shows has changed. */
  cached(name, cv, cx, key, paint) {
    if (this.keys[name] === key) return;
    this.keys[name] = key;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, cv.width, cv.height);
    paint(cx);
  }

  dayActors(g) {
    const G = grid(g);
    const lanes = [];
    for (const bar of G.bars) for (const l of bar.lanes) lanes.push({ x: l.x, y: l.y, dir: bar.counters[0].dir });
    const free = [];
    for (let y = 0; y < G.h; y++) {
      for (let x = 0; x < G.w; x++) if (G.reach[y * G.w + x] && !(x === G.doorX && y >= G.h - 2)) free.push({ x, y });
    }
    let li = 0;
    const out = [];
    for (const st of g.staff) {
      let x, y, dir;
      if (st.role === 'bartender' && lanes[li]) { const l = lanes[li++]; x = l.x; y = l.y; dir = l.dir; }
      else if (free.length) {
        const f = free[Math.floor(hash2(st.id, 7, free.length) * free.length)];
        x = f.x; y = f.y; dir = hash2(st.id, 3, 5) > 0.5 ? 0 : 1;
      } else continue;
      out.push({ id: 5000 + st.id, isStaff: true, st, role: st.role, name: st.name, look: st.look, x: x + 0.5, y: y + 0.5, dir, cdir: st.role === 'bartender' ? dir : null, walk: 0, state: 'idle', day: true });
    }
    return out;
  }

  bandActors(g, n) {
    if (!n.band) return [];
    const st = g.items.find((it) => it.type === 'stage');
    if (!st) return [];
    if (!this._band || this._band.name !== n.band) {
      const rng = new RNG(hashStr(n.band) || 3);
      this._band = { name: n.band, looks: [0, 1, 2].map(() => genLook(rng, rng.pick(['punk', 'skeleton', 'robot', 'alien', 'wizard', 'hipster', 'werewolf', 'ghost', 'dino']))) };
    }
    const cells = cellsFor(st.type, st.rot);
    const W = Math.max(...cells.map((c) => c.dx)) + 1, H = Math.max(...cells.map((c) => c.dy)) + 1;
    return this._band.looks.map((look, i) => ({
      id: 7000 + i, band: true, name: n.band, look, dir: W >= H ? 1 : 0, walk: 0, state: 'band', lift: 8,
      x: W >= H ? st.x + ((i + 0.5) * W) / 3 : st.x + W / 2 - 0.1,
      y: W >= H ? st.y + H / 2 - 0.1 : st.y + ((i + 0.5) * H) / 3,
    }));
  }

  /** Where an actor is drawn (bartenders tuck in behind the counter). */
  actorPos(a) {
    let ax = a.x, ay = a.y;
    if (a.role === 'bartender') {
      const d = a.bar ? a.bar.counters[0].dir : a.cdir;
      if (d != null) { ax += DX[d] * 0.3; ay += DY[d] * 0.3; }
    }
    return [ax, ay];
  }

  /**
   * Draw one character. It is rendered to a small sprite first so the whole
   * figure can be shaded as one object and given a clean dark outline.
   */
  drawActor(ctx, a, env, slab) {
    const [ax, ay] = this.actorPos(a);
    const [sx, sy] = P(ax, ay);
    const o = { dir: a.dir, moving: !!(a.path && a.path.length) || a.state === 'move', walk: a.walk, t: env.t, seed: a.id, mood: a.mood ?? 62, shadow: false };
    if (a.isPatron) {
      if (a.sitting && a.seat) { o.sit = true; o.lift = seatLift(a.seat.def); }
      if (a.drink) { o.drink = a.drink; o.left = a.left; o.sipping = a.state === 'drink' && (env.t * 0.33 + a.id * 0.37) % 1 < 0.22; }
      if (a.state === 'brawl') o.anim = 'brawl';
      else if (a.state === 'fun') o.anim = a.fun && a.fun.f.def.fun.on ? 'dance' : 'work';
    } else if (a.band) {
      o.anim = 'dance'; o.lift = a.lift; o.mood = 90;
    } else {
      if (a.state === 'make' || a.state === 'scrub') o.anim = 'work';
      if (a.carry) o.carry = a.carry;
      if (a.day && a.cdir == null) o.dir = (Math.floor(env.t * 0.13 + a.id * 0.61) % 5 === 0) ? (a.dir + 1) % 2 : a.dir;
    }
    o.blink = (env.t * 0.9 + a.id * 1.7) % 4.2 < 0.13;
    const edge = Math.min(a.x - slab.x0, slab.x1 - a.x);
    const alpha = edge < 1 ? clamp(edge, 0, 1) : 1;

    // Figures are re-posed a dozen times a second, like any hand-drawn sprite,
    // and each one keeps its finished frame; between poses a figure is one blit.
    const s = this.cam.zoom * this.dpr;
    const ww = SPR.x * 2, wh = SPR.top + SPR.bot;
    // As pixel art a figure is kept at a whole number of screen pixels per art
    // pixel and scaled the last little bit when drawn, which keeps every art
    // pixel the same size at any zoom. It is also animated on fewer frames.
    const pixel = style.pixel;
    const up = pixel ? clamp(Math.ceil(s / style.px - 1e-3), 1, 6) : 0;
    const pw = pixel ? Math.ceil(ww * style.px - 1e-6) * up : Math.ceil(ww * s);
    const ph = pixel ? Math.ceil(wh * style.px - 1e-6) * up : Math.ceil(wh * s);
    let e = this.sprites.get(a.look);
    if (!e) { e = { cv: document.createElement('canvas') }; e.cx = e.cv.getContext('2d'); this.sprites.set(a.look, e); }
    const busy = o.moving || o.anim;
    const slot = Math.floor((env.t + (a.id % 23) * 0.043) * (pixel ? (busy ? 8 : 4) : (busy ? 15 : 10)));
    const sig = `${o.dir}${o.sit ? 's' : ''}${o.moving ? 'm' : ''}|${o.drink || ''}${o.drink ? Math.round((o.left ?? 1) * 6) : ''}${o.sipping ? 'p' : ''}|${o.carry || ''}|${o.anim || ''}|${expr(o)}${o.blink ? 'b' : ''}|${o.lift || 0}`;
    const px = pixel ? style.px : 0;
    const unfit = e.pw !== pw || e.ph !== ph || e.px !== px;
    const stale = unfit || e.sig !== sig || e.slot !== slot;
    // Pixel art is made on the CPU, so a frame only gets to spend so long on
    // it (figures and furniture share the allowance); a figure that misses
    // out holds its last pose for a frame or few (never many), which costs
    // the crowd some animation, not the game its frame rate.
    if (stale && pixel && !unfit && this.world.spent > POSE_BUDGET && (e.late || 0) < 5) e.late = (e.late || 0) + 1;
    else if (stale) {
      if (pixel) {
        const t0 = performance.now();
        this.posePixel(a.look, o, up, pw, ph, e);
        this.world.spent += performance.now() - t0;
      } else this.pose(a.look, o, s, pw, ph, e);
      e.sig = sig; e.slot = slot; e.px = px; e.late = 0;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    if (!pixel) ctx.drawImage(e.cv, 0, 0, pw, ph, sx - SPR.x, sy - SPR.top, ww, wh);
    else if (Math.abs(s / style.px - up) < 0.01) {
      // the view the density was fitted to: art pixels sit exactly on device
      // pixels, and on the same grid as the furniture's
      const m = ctx.getTransform();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(e.cv, m.e + Math.round((m.a * (sx - SPR.x)) / up) * up, m.f + Math.round((m.d * (sy - SPR.top)) / up) * up);
    } else ctx.drawImage(e.cv, 0, 0, pw, ph, sx - SPR.x, sy - SPR.top, pw / up / style.px, ph / up / style.px);
    ctx.restore();
    return { a, sx, sy, h: charHeight(a.look) + (o.lift || 0), k: a.x + a.y };
  }

  /** Render one finished character frame (shaded, outlined) into the cache entry `e`. */
  pose(look, o, s, pw, ph, e) {
    const { sp, spx, so, sox } = this;
    if (sp.width < pw || sp.height < ph) { sp.width = so.width = pw + 8; sp.height = so.height = ph + 8; this._sg = null; }
    spx.setTransform(1, 0, 0, 1, 0, 0);
    spx.globalCompositeOperation = 'source-over';
    spx.clearRect(0, 0, pw, ph);
    spx.setTransform(s, 0, 0, s, SPR.x * s, SPR.top * s);
    drawChar(spx, look, o);
    // one light for the whole figure: warm from the upper left, cool shade to the right and at the feet
    spx.setTransform(1, 0, 0, 1, 0, 0);
    spx.globalCompositeOperation = 'source-atop';
    if (!this._sg || this._sgw !== pw) {
      const gx = spx.createLinearGradient(pw * 0.26, 0, pw * 0.74, 0);
      gx.addColorStop(0, 'rgba(255,240,214,0.16)'); gx.addColorStop(0.46, 'rgba(255,240,214,0)'); gx.addColorStop(0.56, 'rgba(14,10,48,0)'); gx.addColorStop(1, 'rgba(14,10,48,0.3)');
      const gy = spx.createLinearGradient(0, ph * 0.5, 0, ph * 0.92);
      gy.addColorStop(0, 'rgba(14,10,48,0)'); gy.addColorStop(1, 'rgba(14,10,48,0.24)');
      this._sg = [gx, gy]; this._sgw = pw;
    }
    spx.fillStyle = this._sg[0]; spx.fillRect(0, 0, pw, ph);
    spx.fillStyle = this._sg[1]; spx.fillRect(0, 0, pw, ph);
    spx.globalCompositeOperation = 'source-over';
    // silhouette for the outline
    sox.setTransform(1, 0, 0, 1, 0, 0);
    sox.globalCompositeOperation = 'copy';
    sox.drawImage(sp, 0, 0, pw, ph, 0, 0, pw, ph);
    sox.globalCompositeOperation = 'source-in';
    sox.fillStyle = '#100c22'; sox.fillRect(0, 0, pw, ph);

    const { cv, cx } = e;
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } else cx.clearRect(0, 0, pw, ph);
    e.pw = pw; e.ph = ph;
    const r = 0.72 * s;
    cx.imageSmoothingEnabled = true;
    cx.globalAlpha = 0.9;
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) cx.drawImage(so, 0, 0, pw, ph, dx, dy, pw, ph);
    cx.globalAlpha = 1;
    cx.drawImage(sp, 0, 0, pw, ph, 0, 0, pw, ph);
  }

  /** The same frame as pixel art: see pixel.js. */
  posePixel(look, o, up, pw, ph, e) {
    if (!this.pixelator) this.pixelator = new Pixelator();
    if (!e.memo) e.memo = {};
    const pix = this.pixelator;
    const art = pix.figure(SPR.x * 2, SPR.top + SPR.bot, SPR.x, SPR.top, style.px, (c) => drawChar(c, look, o), { light: true, memo: e.memo });
    const { cv, cx } = e;
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } else cx.clearRect(0, 0, pw, ph);
    e.pw = pw; e.ph = ph;
    const b = e.memo.box;
    if (!b) return;
    // blow up just the part with the figure in it (and its outline)
    const x = Math.max(0, b[0] - 1), y = Math.max(0, b[1] - 1), w = Math.min(pix.W, b[2] + 2) - x, h = Math.min(pix.H, b[3] + 2) - y;
    cx.globalAlpha = 1;
    cx.imageSmoothingEnabled = false;
    cx.drawImage(art, x, y, w, h, x * up, y * up, w * up, h * up);
  }

  // ───────────── the frame ─────────────

  draw(g, ui = {}, t = 0) {
    this.resize();
    if (this.refitAt && performance.now() >= this.refitAt) this.restyle();
    const { ctx, fgx, W, H, dpr } = this;
    const z = this.cam.zoom;
    const pix = style.pixel;
    const n = g.night;
    const night = g.phase === 'night' && !!n;
    const sc = S.sceneFor(g);
    const { w, h } = g.room;
    const env = {
      t, night, music: night && n.music, flicker: !!g.problems.flicker, weather: g.forecast ? g.forecast.weather : 'clear',
      special: g.forecast ? g.forecast.special : null, flash: 0, tier: g.tier,
    };
    const wet = env.wet = env.weather === 'rain' || env.weather === 'storm';
    if (env.weather === 'storm') {
      const lap = Math.floor(t / 7.3), ph = t - lap * 7.3, off = hash2(lap, 1, 9) * 4;
      env.flash = ph > off && ph < off + 0.1 ? 1 : ph > off + 0.16 && ph < off + 0.3 ? 0.55 : 0;
    }
    this.picks = [];
    if (!sc._id) sc._id = ++SCENES;
    if (!this.artS) this.artS = this.fitS || z * dpr;
    this.world.begin(env);
    this._ahead = false;
    // A block not drawn before, or one that has just changed from end to end
    // (night fell, the weather turned, the pixels changed size): all its
    // sprites are painted now, in one slow frame, not a few at a time.
    const look = `${sc._id}|${night ? 1 : 0}|${env.weather}|${style.px}|${this.artS}`;
    if (pix && look !== this._look) this.world.rush();
    this._look = pix ? look : '';
    this.wz = z * dpr;
    this.wex = Math.round((this.cx - this.cam.x * z) * dpr);
    this.wey = Math.round((this.cy - this.cam.y * z) * dpr);
    const camKey = `${this.cam.x.toFixed(2)}|${this.cam.y.toFixed(2)}|${z.toFixed(4)}|${this.cx}|${this.cy}|${sc.key}|${sc._id}|${night ? 1 : 0}|${env.weather}`;
    const view = pix ? this.seen(48) : null;

    // ── sky, then the cached city behind the bar ──
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const hz = this.cy + (-80 - this.cam.y * 0.55) * z;
    const zf = this.artS / dpr;
    S.drawSky(ctx, W, H, env, hz, pix ? {
      u: zf / style.px,
      sprite: (id, sig, box, paint, x, y) => {
        const e = this.world.get(`sky:${id}`, sig, box, paint, { scale: 1 / zf });
        if (!e) return false;
        this.world.blit(ctx, e, dpr, Math.round(x * dpr), Math.round(y * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return true;
      },
    } : null);
    if (pix) {
      const city = this.cityLayer(sc, env, hz, view);
      this.cached('bg', this.bg, this.bgx, `${camKey}|${city.key}`, (x) => { for (const step of city.steps) step(x); });
    } else {
      this.cached('bg', this.bg, this.bgx, `${camKey}|${night ? Math.floor(t / S.EPOCH) : 0}`, (x) => {
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        S.drawSkyline(x, sc, env, W, hz, this.cam.x * z, Math.sqrt(z));
        this.setWorld(x);
        S.drawSlab(x, sc, env);
        S.drawBackdrop(x, sc, env);
      });
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.bg, 0, 0);
    this.setWorld(ctx);
    S.backdropFx(ctx, sc, env);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.drawFlash(ctx, W, H, env, hz);

    // ── cached ground: street, floor, back walls ──
    let gk = 0;
    const grime = g.room.grime;
    for (let i = 0; i < grime.length; i++) gk = (gk * 31 + Math.round(grime[i] * 12)) | 0;
    const shell = pix ? this.shellLayer(g, sc) : null;
    const tiles = pix ? this.streetTiles(sc, g, view) : null;
    this.cached('gd', this.gd, this.gdx, `${camKey}|${g.floor}|${g.wall}|${gk}|${g.problems.sticky ? 1 : 0}${g.problems.flicker ? 1 : 0}|${shell ? `${shell.ver}@${shell.px}` : pix ? 'wait' : 'smooth'}|${tiles ? `${style.px}:${tiles.map((e) => e.ver).join(',')}` : ''}`, (x) => {
      if (tiles) for (const e of tiles) this.world.blit(x, e, this.wz, this.wex, this.wey);
      this.setWorld(x);
      if (!tiles) S.drawStreet(x, sc, g, env);
      if (shell) this.world.blit(x, shell, this.wz, this.wex, this.wey);
      else { S.drawFloor(x, g, sc); S.drawBackWalls(x, g, sc); }
    });

    // ── foreground layer ──
    fgx.setTransform(1, 0, 0, 1, 0, 0);
    fgx.globalAlpha = 1; fgx.globalCompositeOperation = 'source-over';
    fgx.clearRect(0, 0, this.fg.width, this.fg.height);
    fgx.drawImage(this.gd, 0, 0);
    this.setWorld(fgx);
    S.streetFx(fgx, sc, g, env, !pix);
    if (pix && S.eyesOpen(env) && !this.sprite(fgx, 'eyes', `${sc._id}`, S.eyesBox(sc), (c) => S.drawEyes(c, sc))) S.drawEyes(fgx, sc);

    // gather everything that gets depth-sorted
    const moving = ui.ghost && ui.ghost.uid != null ? ui.ghost.uid : -1;
    const D = [], O = S.streetProps(sc, g, env);
    const pushCells = (it, alpha, pre = 'i') => {
      const def = ITEMS[it.type];
      const sig = `${it.type}|${it.x}|${it.y}|${it.rot}`;
      itemCells(it).forEach((c, ci) => {
        const wrap = (pass) => () => { if (alpha < 1) fgx.globalAlpha = alpha; this.itemCell(fgx, def, it, c, env, pass, `${pre}${it.uid}:${ci}:${pass}`, sig); fgx.globalAlpha = 1; };
        if (c.t !== 'f') D.push({ k: c.x + c.y + 1, f: wrap(0) });
        if (cellHasFront(def, it, c)) D.push({ k: c.x + c.y + (c.t === 'l' ? 1.6 : c.t === 'f' ? 1.5 : 1.03), f: wrap(1) });
      });
    };
    for (const it of g.items) if (it.uid !== moving) pushCells(it, 1);
    if (ui.ghost && !ui.ghost.wall && ui.ghost.x != null) {
      const gh = ui.ghost;
      const it = { uid: gh.uid ?? 0, type: gh.type, x: gh.x, y: gh.y, rot: gh.rot };
      if (ITEMS[gh.type].cells[0].t === 'f') D.push({ k: -1, f: () => { fgx.globalAlpha = 0.75; this.flat(fgx, ITEMS[gh.type], it, env, 'gf'); fgx.globalAlpha = 1; } });
      pushCells(it, 0.75, 'gi');
    }
    sc.bulbs.forEach((b, i) => D.push({ k: b.x + b.y + 1.2, f: () => this.bulb(fgx, b, i, env, g.tier) }));
    if (g.problems.leak && g.leak) D.push({ k: g.leak.x + g.leak.y + 1.1, f: () => this.drawLeak(fgx, g, env) });

    const actors = night ? [...n.staff, ...n.patrons, ...this.bandActors(g, n)] : g.phase === 'over' ? [] : this.dayActors(g);
    const shown = [], inRoom = [], outRoom = [];
    for (const a of actors) {
      if (a.hidden || a.gone) continue;
      const inside = a.y < h && a.y >= 0 && a.x >= 0 && a.x < w;
      const rec = { k: a.x + a.y + (a.band ? 1.45 : 0.02), a };
      rec.f = () => { const p = this.drawActor(fgx, a, env, sc.slab); this.picks.push(p); shown.push(p); };
      (inside ? D : O).push(rec);
      (inside ? inRoom : outRoom).push(a);
    }
    if (night) {
      for (const d of n.decals) {
        if (d.type === 'frog') {
          D.push({ k: d.x + d.y, f: () => {
            const [sx, sy] = P(d.x, d.y);
            const paint = (c, e) => { c.save(); c.translate(sx, sy); drawFrog(c, e.t, d.seed); c.restore(); };
            if (!pix || !this.sprite(fgx, `fr${d.seed}`, `${d.x}|${d.y}`, [sx - 14, sy - 24, sx + 14, sy + 8], paint, { outline: true })) paint(fgx, env);
          } });
        }
      }
      for (const o of n.orders) {
        if (o.state === 'ready' && o.cx != null) {
          D.push({ k: o.cx + o.cy + 1.05, f: () => {
            const [sx, sy] = P(o.cx + 0.5, o.cy + 0.5, BAR_H);
            const paint = (c, e) => drawGlass(c, sx, sy, o.drink, 1, e.t);
            if (!pix || !this.sprite(fgx, `gl${o.cx}:${o.cy}`, o.drink, [sx - 9, sy - 18, sx + 9, sy + 5], paint, { outline: true })) paint(fgx, env);
          } });
        }
      }
      for (const br of n.brawls) D.push({ k: br.x + br.y + 0.5, f: () => this.drawBrawl(fgx, br, env) });
    }

    // ── soft shadows, all cast into one low-res buffer so overlaps do not stack ──
    this.shadows(g, sc, env, O, inRoom, outRoom, moving);
    fgx.setTransform(1, 0, 0, 1, 0, 0);
    fgx.globalCompositeOperation = 'source-atop';
    fgx.globalAlpha = night ? 0.4 : 0.36;
    fgx.imageSmoothingEnabled = true;
    fgx.drawImage(this.sh, 0, 0, this.fg.width, this.fg.height);
    fgx.globalAlpha = 1; fgx.globalCompositeOperation = 'source-over';
    this.setWorld(fgx);

    const lights = night ? this.lights(g, sc, env, O) : null;
    if (night) this.reflections(fgx, lights, sc, wet);

    for (const it of g.items) {
      if (it.uid === moving) continue;
      const def = ITEMS[it.type];
      if (def.cells[0].t === 'f') this.flat(fgx, def, it, env);
    }
    if (night) this.drawDecals(fgx, n, env);
    if (ui.build) this.drawBuildFloor(fgx, g, ui);

    if (pix) { for (const wi of g.wallItems) this.wallItem(fgx, wi, env); S.drawWallPests(fgx, g, sc, env); }
    else S.drawWallStuff(fgx, g, sc, env);
    if (!pix || !this.sprite(fgx, 'sign', `${g.sign}|${g.barName}|${w}`, [-8, -WALL_H - 66, w * HW + 8, w * HH - WALL_H + 8], (c, e) => S.drawSign(c, g, e))) S.drawSign(fgx, g, env);
    if (ui.ghost && ui.ghost.wall) this.drawWallGhost(fgx, g, ui.ghost, env);
    if (ui.sel && ui.sel.kind === 'wall') this.wallOutline(fgx, ui.sel.it.wall, ui.sel.it.pos, '#ffe36a');

    D.sort((a, b) => a.k - b.k);
    for (const d of D) d.f(fgx);
    if (!pix || !this.sprite(fgx, 'stubs', `${w}x${h}|${g.room.doorX}|${g.wall}|${sc.winX}|${g.problems.window ? 1 : 0}|${sc.seed}`, [-(h + 0.5) * HW, Math.min((w - 0.5) * HH - 24, h * HH - 84), (w + 0.5) * HW, (w + h + 0.5) * HH + 4], (c, e) => S.drawStubs(c, g, sc, e))) S.drawStubs(fgx, g, sc, env);
    O.sort((a, b) => a.k - b.k);
    for (const d of O) { if (d.a) d.f(fgx); else this.prop(fgx, d, env); }

    // ── lighting ──
    if (night) {
      const lx = this.lmx, s = this.lm.width / W;
      lx.setTransform(1, 0, 0, 1, 0, 0);
      lx.globalCompositeOperation = 'source-over';
      lx.clearRect(0, 0, this.lm.width, this.lm.height);
      lx.fillStyle = `rgba(8,7,32,${0.74 * (1 - 0.65 * env.flash)})`;
      lx.fillRect(0, 0, this.lm.width, this.lm.height);
      // punch the dark away around each light...
      lx.globalCompositeOperation = 'destination-out';
      const place = (l) => {
        const [px, py] = P(l.x, l.y, l.z || 0);
        const [qx, qy] = this.w2s(px, py + (l.dy || 0));
        lx.save();
        lx.translate(qx * s, qy * s);
        lx.scale(l.sx || 1, l.sy || 0.72);
        return l.r * z * s;
      };
      for (const l of lights) {
        const r = place(l);
        const gr = lx.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, `rgba(0,0,0,${l.a})`); gr.addColorStop(0.5, `rgba(0,0,0,${l.a * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        lx.fillStyle = gr; lx.beginPath(); lx.arc(0, 0, r, 0, TAU); lx.fill();
        lx.restore();
      }
      // ...then let each coloured light stain what it falls on
      lx.globalCompositeOperation = 'source-over';
      for (const l of lights) {
        if (!l.col || !l.tint) continue;
        const r = place(l) * 0.85;
        const gr = lx.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, hexA(l.col, l.tint)); gr.addColorStop(0.6, hexA(l.col, l.tint * 0.4)); gr.addColorStop(1, hexA(l.col, 0));
        lx.fillStyle = gr; lx.beginPath(); lx.arc(0, 0, r, 0, TAU); lx.fill();
        lx.restore();
      }
      fgx.setTransform(1, 0, 0, 1, 0, 0);
      fgx.globalCompositeOperation = 'source-atop';
      fgx.imageSmoothingEnabled = true;
      fgx.drawImage(this.lm, 0, 0, this.fg.width, this.fg.height);
      fgx.globalCompositeOperation = 'source-over';
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.fg, 0, 0);

    if (night) {
      this.setWorld(ctx);
      this.glows(ctx, g, sc, env, lights, O);
    }

    if (this.fx) this.bloom(night ? 0.85 : 0.3, 2);
    this.drawWeather(ctx, g, env);
    if (this.fx) this.grade(env);

    // ── overlays (never darkened) ──
    this.setWorld(ctx);
    this.drawOverlays(ctx, g, ui, env, shown);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return env;
  }

  /** Paint every shadow caster, opaque, into the low-res buffer. */
  shadows(g, sc, env, O, inRoom, outRoom, moving) {
    const x = this.shx;
    const { w, h } = g.room;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, this.sh.width, this.sh.height);
    this.setWorld(x, this.sh.width / this.fg.width);
    x.fillStyle = x.strokeStyle = '#06051c';
    S.staticShadows(x, sc, env);
    for (const o of O) if (o.sh) o.sh(x);
    for (const a of outRoom) S.castShadow(x, env, a.x, a.y, 0.2, charHeight(a.look) * 0.9);
    onGround(x, (c) => {
      c.beginPath(); c.rect(0, 0, w * U, h * U); c.clip();
      for (const it of g.items) {
        if (it.uid === moving) continue;
        for (const cl of itemCells(it)) {
          if (cl.t === 'f' || cl.t === 'l') continue;
          if (cl.t === 's') { c.beginPath(); c.arc((cl.x + 0.54) * U, (cl.y + 0.54) * U, 11, 0, TAU); c.fill(); }
          else c.fillRect((cl.x - 0.03) * U, (cl.y - 0.03) * U, 1.16 * U, 1.16 * U);
        }
      }
      for (const a of inRoom) {
        if (a.sitting || a.band) continue;
        const [ax, ay] = this.actorPos(a);
        c.beginPath(); c.arc((ax + 0.03) * U, (ay + 0.03) * U, 8.6, 0, TAU); c.fill();
      }
    });
  }

  lights(g, sc, env, O) {
    const { w, h, doorX } = g.room;
    const L = [];
    const step = hash2(Math.floor(env.t * 13), 3, 1);
    const amb = env.flicker ? (step > 0.86 ? 0.4 : step > 0.7 ? 0.8 : 1) : 1;
    // the room's own glow
    L.push({ x: w / 2, y: h / 2, z: 10, r: (w + h) * 24, a: 0.56 * amb, sx: 1.25, sy: 0.75, col: '#ffb070', tint: 0.07 });
    sc.bulbs.forEach((b, i) => {
      const s2 = hash2(Math.floor(env.t * 11), i, 7);
      const f = env.flicker ? (s2 > 0.8 ? 0.2 : 1) : 1;
      L.push({ x: b.x, y: b.y, z: 4, r: 96, a: 0.5 * f, col: '#ffd9a0', tint: 0.06 * f, bulb: b, f });
    });
    for (const it of g.items) {
      const def = ITEMS[it.type];
      if (!def.light) continue;
      const cells = itemCells(it);
      const mx = cells.reduce((s, c) => s + c.x, 0) / cells.length + 0.5, my = cells.reduce((s, c) => s + c.y, 0) / cells.length + 0.5;
      const on = def.fun && def.fun.on ? (env.music ? 1 : 0.35) : 1;
      const big = def.id === 'disco' || def.id === 'dance';
      L.push({ x: mx, y: my, z: def.id === 'disco' ? 60 : 16, r: big ? 124 : 82, a: 0.5 * on, col: def.light, tint: 0.2 * on, halo: 0.3 * on, hr: big ? 46 : 30 });
    }
    for (const wi of g.wallItems) {
      const def = ITEMS[wi.type];
      if (!def.light) continue;
      L.push({ x: wi.wall === 'N' ? wi.pos + 0.5 : 0.15, y: wi.wall === 'N' ? 0.15 : wi.pos + 0.5, z: 56, r: 92, a: 0.55, col: def.light, tint: 0.22, halo: 0.34, hr: 34 });
    }
    const sg = g.sign === 'flicker' ? { col: '#ff4a3a', tint: 0.12, a: 0.42, halo: 0.22 } : g.sign === 'neon' ? { col: '#ff5fa2', tint: 0.2, a: 0.8, halo: 0.4 } : { col: '#ffe36a', tint: 0.16, a: 0.85, halo: 0.36 };
    L.push({ x: w / 2, y: 0, z: WALL_H + 24, r: g.sign === 'flicker' ? 84 : 170, a: sg.a, col: sg.col, tint: sg.tint, halo: sg.halo, hr: g.sign === 'flicker' ? 70 : 120, hry: 44, sx: 1.4 });
    // spill out of the door and the front window
    L.push({ x: doorX + 0.5, y: h + 0.6, z: 0, r: 92, a: 0.56, col: '#ffc88a', tint: 0.1, refl: 0.5 });
    L.push({ x: doorX + 0.5, y: h + 0.2, z: 68, r: 34, a: 0.6, col: '#7dff9a', tint: 0.2, halo: 0.5, hr: 20, refl: 0.5 });
    if (!g.problems.window) L.push({ x: sc.winX + 1, y: h + 0.7, z: 0, r: 80, a: 0.4, col: '#ffc88a', tint: 0.08 });
    const lx = doorX + 1.36 < w ? doorX + 1.36 : doorX - 0.36;
    L.push({ x: lx, y: h + 0.24, z: 42, r: 40, a: 0.5, col: '#ffdc9a', tint: 0.1, halo: 0.55, hr: 16 });
    // street lamp: the pool on the ground and the head itself
    const lampOn = !(Math.sin(env.t * 0.37 + 2) > 0.985);
    if (lampOn) {
      L.push({ x: sc.lampX - 0.5, y: h + 1.72, z: 0, r: 160, a: 0.66, col: '#ffd98a', tint: 0.1, refl: 1 });
      L.push({ x: sc.lampX - 0.62, y: h + 1.72, z: 109, r: 46, a: 0.7, col: '#ffe9b8', tint: 0.1, halo: 0.9, hr: 30 });
    }
    // the neighbours' shop signs, the billboard's lamps, the oil-drum fire
    for (const b of sc.left) L.push({ x: (b.x0 + b.x1) / 2, y: h + 0.5, z: 20, r: 110, a: 0.36, col: b.shop.col, tint: 0.12, refl: b.shop.shut ? 0.3 : 0.6 });
    const fl = 0.8 + 0.2 * Math.sin(env.t * 17) * Math.sin(env.t * 7.3);
    L.push({ x: sc.barrel.x, y: sc.barrel.y, z: 12, r: 120 * fl, a: 0.62, col: '#ff9a3a', tint: 0.2, halo: 0.6 * fl, hr: 34, hz: 26 });
    for (const o of O) {
      if (o.car) L.push({ x: o.car.x + o.car.dir * 1.5, y: o.car.y, z: 2, r: 96, a: 0.52 * o.car.a, col: '#fff6c0', tint: 0.08, beam: o.car });
    }
    return L;
  }

  /** Streaks of light lying on the road and pavement. Stronger in the wet. */
  reflections(ctx, lights, sc, wet) {
    const k = wet ? 1 : 0.34;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      if (!l.refl || !l.col) continue;
      const [px, py] = P(l.x, l.y, 0);
      soft(ctx, l.col, px, py + 46, 9 + (wet ? 4 : 0), 62, 0.34 * l.refl * k);
      soft(ctx, l.col, px, py + 22, 5, 26, 0.3 * l.refl * k);
    }
    ctx.restore();
    void sc;
  }

  /** Additive light on top of the lit scene: halos, cones, beams. */
  glows(ctx, g, sc, env, lights, O) {
    const { h, doorX } = g.room;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      if (l.bulb) {
        // a cone of dusty light under each pendant
        const [bx, by] = P(l.bulb.x, l.bulb.y, 83), fy = P(l.bulb.x, l.bulb.y, 0)[1];
        const gr = ctx.createLinearGradient(0, by, 0, fy + 10);
        gr.addColorStop(0, `rgba(255,222,165,${0.085 * l.f})`); gr.addColorStop(1, 'rgba(255,222,165,0)');
        ctx.fillStyle = gr;
        for (const k of [1.12, 0.66]) {
          ctx.beginPath(); ctx.moveTo(bx - 3, by); ctx.lineTo(bx + 3, by); ctx.lineTo(bx + 44 * k, fy + 4); ctx.quadraticCurveTo(bx, fy + 4 + 22 * k, bx - 44 * k, fy + 4); ctx.closePath(); ctx.fill();
        }
        soft(ctx, '#ffdca0', bx, by + 1, 17, 17, 0.7 * l.f);
        for (let k = 0; k < 4; k++) {
          const u = (env.t * 0.05 + hash2(k, Math.round(l.bulb.x * 7 + l.bulb.y * 13), 5)) % 1;
          const mx = bx + Math.sin(u * 9 + k * 2.1) * (8 + u * 24), my = by + 8 + u * (fy - by - 10);
          ctx.fillStyle = `rgba(255,236,200,${0.5 * Math.sin(u * Math.PI) * l.f})`; ctx.fillRect(mx, my, 1, 1);
        }
      } else if (l.halo) {
        const [px, py] = P(l.x, l.y, l.hz ?? l.z ?? 0);
        soft(ctx, l.col, px, py, l.hr || 30, l.hry || l.hr || 30, l.halo);
      }
      if (l.beam) {
        // headlights raking the road
        const c = l.beam;
        onGround(ctx, (q) => {
          const X = c.x * U, Y = (c.y - 0.5) * U, len = 3.4 * U * c.dir;
          const gr = q.createLinearGradient(X, 0, X + len, 0);
          gr.addColorStop(0, `rgba(255,246,200,${0.13 * c.a})`); gr.addColorStop(0.75, `rgba(255,246,200,${0.03 * c.a})`); gr.addColorStop(1, 'rgba(255,246,200,0)');
          q.fillStyle = gr;
          // three nested wedges: a feathered edge instead of a hard-sided trapezoid
          for (const k of [1.3, 0.85, 0.5]) {
            q.beginPath(); q.moveTo(X, Y + 16 - 12 * k); q.lineTo(X + len, Y + 16 - 28 * k); q.lineTo(X + len, Y + 16 + 28 * k); q.lineTo(X, Y + 16 + 12 * k); q.fill();
          }
        });
      }
    }
    for (const o of O) if (o.glow) o.glow(ctx);
    // street-lamp cone
    if (!(Math.sin(env.t * 0.37 + 2) > 0.985)) {
      const [sx, sy] = P(sc.lampX, h + 1.72);
      const gr = ctx.createLinearGradient(0, sy - 108, 0, sy + 16);
      gr.addColorStop(0, 'rgba(255,226,150,0.125)'); gr.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = gr;
      for (const k of [1.18, 0.82, 0.5]) {
        ctx.beginPath(); ctx.moveTo(sx - 20 - 6 * k, sy - 108); ctx.lineTo(sx - 20 + 6 * k, sy - 108); ctx.lineTo(sx - 20 + 54 * k, sy + 8); ctx.quadraticCurveTo(sx - 20, sy + 8 + 28 * k, sx - 20 - 54 * k, sy + 8); ctx.closePath(); ctx.fill();
      }
    }
    // warm wedge spilling out of the doorway
    onGround(ctx, (q) => {
      const gr = q.createLinearGradient(0, (h + 0.2) * U, 0, (h + 2) * U);
      gr.addColorStop(0, 'rgba(255,200,130,0.24)'); gr.addColorStop(1, 'rgba(255,200,130,0)');
      q.fillStyle = gr;
      q.beginPath(); q.moveTo(doorX * U + 3, (h + 0.2) * U); q.lineTo((doorX + 1) * U - 3, (h + 0.2) * U); q.lineTo((doorX + 1.5) * U, (h + 2) * U); q.lineTo((doorX - 0.5) * U, (h + 2) * U); q.fill();
    });
    ctx.restore();
  }

  /** Bright things bleed: threshold a small copy of the frame, blur by resampling, add it back. */
  bloom(strength, passes) {
    const { ctx, cv, b1, b1x, b2, b2x, b3, b3x } = this;
    for (const x of [b1x, b2x, b3x]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingEnabled = true; }
    b1x.globalCompositeOperation = 'copy';
    b1x.drawImage(cv, 0, 0, b1.width, b1.height);
    b1x.globalCompositeOperation = 'multiply';
    for (let i = 0; i < passes; i++) b1x.drawImage(b1, 0, 0);
    b2x.globalCompositeOperation = 'copy'; b2x.drawImage(b1, 0, 0, b2.width, b2.height);
    b3x.globalCompositeOperation = 'copy'; b3x.drawImage(b2, 0, 0, b3.width, b3.height);
    b2x.globalCompositeOperation = 'lighter'; b2x.drawImage(b3, 0, 0, b2.width, b2.height);
    b1x.globalCompositeOperation = 'lighter'; b1x.globalAlpha = 0.9; b1x.drawImage(b2, 0, 0, b1.width, b1.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = strength;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(b1, 0, 0, cv.width, cv.height);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  /** Final colour grade: split-tone the frame and darken the corners. */
  grade(env) {
    const { ctx, W, H, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'soft-light';
    let gr;
    if (env.night) {
      gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(40,90,200,0.4)'); gr.addColorStop(0.55, 'rgba(120,60,160,0.16)'); gr.addColorStop(1, 'rgba(220,70,150,0.3)');
    } else {
      gr = ctx.createLinearGradient(0, 0, W, H * 0.4);
      const clear = env.weather === 'clear' || env.weather === 'heat';
      gr.addColorStop(0, clear ? 'rgba(255,170,90,0.36)' : 'rgba(170,190,220,0.2)'); gr.addColorStop(0.55, 'rgba(255,200,150,0.06)'); gr.addColorStop(1, clear ? 'rgba(70,90,200,0.3)' : 'rgba(60,70,110,0.26)');
    }
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    const cx = this.cx, cy = this.cy, R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
    const vg = ctx.createRadialGradient(cx, cy, R * 0.45, cx, cy, R);
    vg.addColorStop(0, 'rgba(6,4,20,0)'); vg.addColorStop(1, `rgba(6,4,20,${env.night ? 0.62 : 0.34})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  drawBulb(ctx, b, env, tier) {
    const [sx, sy] = P(b.x, b.y, 84);
    const top = P(b.x, b.y, WALL_H + 6);
    ctx.strokeStyle = 'rgba(16,16,22,0.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(sx, sy - 4); ctx.stroke();
    const dim = env.flicker && hash2(Math.floor(env.t * 11), Math.round(b.x * 3 + b.y * 7), 7) > 0.8;
    const lit = env.night && !dim;
    if (tier >= 2) {
      const sh = tier >= 3 ? ['#f0d070', '#a8842a'] : ['#48705e', '#243c32'];
      const gr = ctx.createLinearGradient(sx - 10, 0, sx + 10, 0);
      gr.addColorStop(0, sh[0]); gr.addColorStop(1, sh[1]);
      poly(ctx, [[sx - 10, sy + 1], [sx + 10, sy + 1], [sx + 4, sy - 9], [sx - 4, sy - 9]], gr, 'rgba(0,0,0,0.5)', 0.8);
      ctx.fillStyle = lit ? '#fff3cf' : '#c8bc98'; ctx.beginPath(); ctx.ellipse(sx, sy + 1, 9, 2.4, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#24242a'; ctx.fillRect(sx - 2.2, sy - 6.4, 4.4, 4.4);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(sx - 2.2, sy - 6.4, 1.2, 4.4);
    }
    ctx.fillStyle = lit ? '#fffbe6' : dim ? '#8a7a5a' : '#e8dcb8';
    ctx.beginPath(); ctx.arc(sx, sy + 1.2, 3.3, 0, TAU); ctx.fill();
    if (!lit) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(sx - 1, sy + 0.2, 1, 0, TAU); ctx.fill(); }
  }

  drawLeak(ctx, g, env) {
    const { x, y } = g.leak;
    const bucket = g.items.some((it) => it.type === 'bucket' && it.x === x && it.y === y);
    const floor = bucket ? 9 : 0;
    for (let k = 0; k < 2; k++) {
      const u = (env.t * 0.9 + k * 0.5) % 1;
      const zz = (WALL_H + 20) * (1 - u * u);
      if (zz < floor) continue;
      const [sx, sy] = P(x + 0.5, y + 0.5, zz);
      ctx.fillStyle = 'rgba(150,200,255,0.85)';
      ctx.beginPath(); ctx.ellipse(sx, sy, 1.2, 2.6, 0, 0, TAU); ctx.fill();
    }
    const ring = (env.t * 0.9) % 1;
    const [px, py] = P(x + 0.5, y + 0.5, floor);
    ctx.strokeStyle = `rgba(190,220,255,${0.6 * (1 - ring)})`; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(px, py, 2 + ring * (bucket ? 4 : 9), 1 + ring * (bucket ? 2 : 4.5), 0, 0, TAU); ctx.stroke();
  }

  drawDecals(ctx, n, env) {
    for (const d of n.decals) {
      const [sx, sy] = P(d.x, d.y);
      const r = d.r * 32;
      if (d.type === 'puddle') {
        ctx.fillStyle = 'rgba(190,150,70,0.4)';
        ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.5, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(sx + r * 0.7, sy + r * 0.2, r * 0.45, r * 0.22, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(sx - r * 0.3, sy - r * 0.12, r * 0.25, r * 0.08, -0.3, 0, TAU); ctx.fill();
      } else if (d.type === 'slime') {
        ctx.fillStyle = 'rgba(120,220,90,0.42)';
        ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(200,255,170,0.35)'; ctx.beginPath(); ctx.ellipse(sx - r * 0.25, sy - r * 0.12, r * 0.3, r * 0.1, 0, 0, TAU); ctx.fill();
      } else if (d.type === 'glass') {
        for (let k = 0; k < 7; k++) {
          const a = hash2(k, d.seed, 3) * TAU, rr2 = hash2(k, d.seed, 5) * r;
          const gx = sx + Math.cos(a) * rr2, gy = sy + Math.sin(a) * rr2 * 0.5;
          ctx.fillStyle = k % 2 ? 'rgba(210,235,255,0.8)' : 'rgba(160,200,230,0.6)';
          ctx.beginPath(); ctx.moveTo(gx, gy - 2); ctx.lineTo(gx + 2.4, gy + 1); ctx.lineTo(gx - 1.6, gy + 1.2); ctx.fill();
        }
        if (Math.sin(env.t * 3 + d.seed) > 0.9) { ctx.fillStyle = '#fff'; ctx.fillRect(sx - 1, sy - 2, 1.5, 1.5); }
      }
    }
  }

  drawBrawl(ctx, br, env) {
    const [sx, sy] = P(br.x, br.y);
    const cy = sy - 20;
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7 + env.t * 3.1, rad = 9 + 6 * Math.sin(env.t * 7 + k * 2.3);
      const px = sx + Math.cos(a) * 13, py = cy + Math.sin(a) * 8;
      ctx.fillStyle = k % 2 ? 'rgba(232,224,204,0.88)' : 'rgba(205,196,176,0.88)';
      ctx.beginPath(); ctx.arc(px, py, rad, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#3a3040'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const a = Math.floor(env.t * 9 + k) * 2.4 + k, r1 = 22, r2 = 31;
      ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.7); ctx.lineTo(sx + Math.cos(a) * r2, cy + Math.sin(a) * r2 * 0.7); ctx.stroke();
    }
    const words = ['POW', 'BIFF', 'OOF', 'WHAM', 'HEY'];
    const wi = Math.floor(env.t * 2.2 + br.x * 3);
    const u = (env.t * 2.2 + br.x * 3) % 1;
    ctx.save();
    ctx.translate(sx + (hash2(wi, 1, 4) - 0.5) * 30, cy - 14 - u * 8);
    ctx.rotate((hash2(wi, 2, 4) - 0.5) * 0.6);
    ctx.font = 'bold 12px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a20'; ctx.strokeText(words[wi % words.length] + '!', 0, 0);
    ctx.fillStyle = ['#ffe36a', '#ff8a5a', '#fff'][wi % 3]; ctx.fillText(words[wi % words.length] + '!', 0, 0);
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const a = env.t * 4 + k * 2.1;
      star(ctx, sx + Math.cos(a) * 24, cy - 6 + Math.sin(a) * 12, 3.2, '#ffe36a');
    }
  }

  drawBuildFloor(ctx, g, ui) {
    const { w, h } = g.room;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let x = 0; x <= w; x++) { const a = P(x, 0), b = P(x, h); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    for (let y = 0; y <= h; y++) { const a = P(0, y), b = P(w, y); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
    const G = grid(g);
    for (const bar of G.bars) for (const c of bar.counters) {
      if (c.fx >= 0 && c.fy >= 0 && c.fx < w && c.fy < h) diamond(ctx, c.fx + 0.12, c.fy + 0.12, 0.76, 0.76, 'rgba(86,224,255,0.1)', 0, 'rgba(86,224,255,0.55)');
    }
    diamond(ctx, g.room.doorX + 0.1, h - 0.9, 0.8, 0.8, 'rgba(255,227,106,0.12)', 0, 'rgba(255,227,106,0.6)');
    const gh = ui.ghost;
    if (gh && !gh.wall && gh.x != null) {
      const col = gh.ok ? 'rgba(125,255,154,0.4)' : 'rgba(255,90,90,0.45)';
      for (const c of cellsFor(gh.type, gh.rot)) diamond(ctx, gh.x + c.dx, gh.y + c.dy, 1, 1, col, 0, gh.ok ? '#7dff9a' : '#ff5a5a');
    }
    if (ui.sel && ui.sel.kind === 'item' && (!gh || gh.uid !== ui.sel.it.uid)) {
      for (const c of itemCells(ui.sel.it)) diamond(ctx, c.x, c.y, 1, 1, 'rgba(255,227,106,0.2)', 0, '#ffe36a');
    }
  }

  wallOutline(ctx, wall, pos, col, fill) {
    const pts = wall === 'N' ? [P(pos, 0), P(pos + 1, 0), P(pos + 1, 0, WALL_H), P(pos, 0, WALL_H)] : [P(0, pos + 1), P(0, pos), P(0, pos, WALL_H), P(0, pos + 1, WALL_H)];
    poly(ctx, pts, fill || null, col, 1.4);
  }

  drawWallGhost(ctx, g, gh, env) {
    this.wallOutline(ctx, gh.wall, gh.pos, gh.ok ? '#7dff9a' : '#ff5a5a', gh.ok ? 'rgba(125,255,154,0.18)' : 'rgba(255,90,90,0.25)');
    const wi = { uid: gh.uid ?? 0, type: gh.type, wall: gh.wall, pos: gh.pos };
    ctx.globalAlpha = 0.8;
    this.wallItem(ctx, wi, env, 'gw');
    ctx.globalAlpha = 1;
  }

  drawWeather(ctx, g, env) {
    const wth = env.weather;
    if (wth !== 'rain' && wth !== 'storm' && wth !== 'fog') return;
    const { W, H, dpr } = this;
    const { w, h } = g.room;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    const pts = [P(0, h, WALL_H), P(0, 0, WALL_H), P(w, 0, WALL_H), P(w, 0), P(w, h), P(0, h)].map(([x, y]) => this.w2s(x, y));
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.clip('evenodd');
    if (wth === 'fog') {
      ctx.fillStyle = env.night ? 'rgba(150,155,175,0.16)' : 'rgba(225,228,230,0.3)';
      ctx.fillRect(0, 0, W, H);
      for (let k = 0; k < 7; k++) {
        const fx = ((hash2(k, 1, 6) * (W + 600) + env.t * (6 + k * 2)) % (W + 600)) - 300, fy = H * (0.25 + hash2(k, 2, 6) * 0.7);
        const gr = ctx.createRadialGradient(fx, fy, 0, fx, fy, 260);
        gr.addColorStop(0, env.night ? 'rgba(170,175,195,0.14)' : 'rgba(240,242,244,0.3)'); gr.addColorStop(1, 'rgba(200,200,210,0)');
        ctx.fillStyle = gr; ctx.fillRect(fx - 260, fy - 130, 520, 260);
      }
    } else {
      const N = wth === 'storm' ? 300 : 170;
      ctx.strokeStyle = env.night ? 'rgba(175,195,255,0.34)' : 'rgba(220,230,245,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const sp = 620 + hash2(i, 3, 3) * 380;
        const y = (hash2(i, 2, 3) * H + env.t * sp) % (H + 30) - 20;
        const x = ((hash2(i, 1, 3) * (W + 160) - env.t * sp * 0.3) % (W + 160) + W + 160) % (W + 160) - 40;
        ctx.moveTo(x, y); ctx.lineTo(x - 5.4, y + 18);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawOverlays(ctx, g, ui, env, shown) {
    const n = g.night;
    for (const p of shown) {
      const a = p.a;
      const top = p.sy - p.h - 6;
      if (ui.selActor && ui.selActor === a.id) {
        ctx.strokeStyle = '#ffe36a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(p.sx, p.sy, 13, 6.5, 0, 0, TAU); ctx.stroke();
        nameTag(ctx, a.name, p.sx, top - (a.emote || a.state === 'wait' ? 26 : 4), '#ffe36a');
      } else if (ui.hoverActor && ui.hoverActor === a.id) {
        nameTag(ctx, a.name, p.sx, top - (a.emote || a.state === 'wait' ? 26 : 4), '#fff');
      }
      if (a.isPatron) {
        if (a.state === 'wait') {
          const want = a.order ? a.order.drink : a.wantDrink;
          bubble(ctx, p.sx, top);
          if (want) drawGlass(ctx, p.sx, top - 6.5, want, 1, env.t);
          const u = clamp(a.wait / a.patience, 0, 1);
          ctx.strokeStyle = u > 0.7 ? '#e0453a' : u > 0.4 ? '#e8a23a' : '#5fbf6a'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(p.sx, top - 12, 11.5, -Math.PI / 2, -Math.PI / 2 + TAU * u); ctx.stroke();
        } else if (a.emote) {
          bubble(ctx, p.sx, top);
          emoteIcon(ctx, a.emote, p.sx, top - 12, env.t, a.wantDrink);
        }
      } else if (a.state === 'make' && a.t0) {
        const u = clamp(1 - a.t / a.t0, 0, 1);
        ctx.fillStyle = 'rgba(10,10,20,0.7)'; ctx.fillRect(p.sx - 9, top - 3, 18, 4);
        ctx.fillStyle = '#56e0ff'; ctx.fillRect(p.sx - 8, top - 2, 16 * u, 2);
      }
    }
    if (n) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px system-ui, sans-serif';
      for (const f of n.floats) {
        const [sx, sy] = P(f.x, f.y);
        const u = f.t / 1.4;
        ctx.globalAlpha = clamp(1.6 - u * 1.6, 0, 1);
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,24,0.85)';
        ctx.strokeText(f.text, sx, sy - 52 - u * 26);
        ctx.fillStyle = f.color; ctx.fillText(f.text, sx, sy - 52 - u * 26);
      }
      ctx.globalAlpha = 1;
    }
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function star(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2, rr2 = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
  }
  ctx.closePath(); ctx.fill();
}

function bubble(ctx, x, y) {
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = 'rgba(20,16,40,0.55)'; ctx.lineWidth = 0.8;
  rr(ctx, x - 9.5, y - 22, 19, 19, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 3, y - 3.4); ctx.lineTo(x, y + 1.5); ctx.lineTo(x + 3, y - 3.4); ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
}

function emoteIcon(ctx, e, x, y, t, want) {
  if (e === 'love') {
    const s = 1 + Math.sin(t * 6) * 0.08;
    ctx.fillStyle = '#ff5f8f';
    ctx.beginPath();
    ctx.moveTo(x, y + 5 * s);
    ctx.bezierCurveTo(x - 9 * s, y - 2 * s, x - 4 * s, y - 8 * s, x, y - 3 * s);
    ctx.bezierCurveTo(x + 4 * s, y - 8 * s, x + 9 * s, y - 2 * s, x, y + 5 * s);
    ctx.fill();
  } else if (e === 'angry') {
    ctx.strokeStyle = '#e0352b'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    const j = Math.sin(t * 30) * 0.6;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath(); ctx.arc(x + dx * 5.2 + j, y + dy * 5.2, 3.6, Math.atan2(-dy, -dx) - 0.75, Math.atan2(-dy, -dx) + 0.75); ctx.stroke();
    }
  } else if (e === 'sad') {
    ctx.fillStyle = '#4a9ae0';
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.bezierCurveTo(x + 6, y + 1, x + 4, y + 6, x, y + 6); ctx.bezierCurveTo(x - 4, y + 6, x - 6, y + 1, x, y - 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(x - 1.4, y + 2, 1, 1.8, 0.4, 0, TAU); ctx.fill();
  } else if (e === 'order' && want) {
    drawGlass(ctx, x, y + 5.5, want, 1, t);
  } else {
    ctx.fillStyle = '#3a3040'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(e === 'order' ? '?' : '!', x, y + 4);
  }
}

function nameTag(ctx, text, x, y, col) {
  ctx.font = '600 9px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 8;
  ctx.fillStyle = 'rgba(12,10,28,0.82)'; rr(ctx, x - w / 2, y - 11, w, 13, 4); ctx.fill();
  ctx.fillStyle = col; ctx.fillText(text, x, y - 1.5);
}
