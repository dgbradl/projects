// Puts the whole scene on screen: camera, depth-sorted furniture and characters,
// night lighting, weather, and the little overlays (emotes, floating cash).

import { P, unP, HW, HH, diamond, poly, rr } from './iso.js';
import { ITEMS } from './defs.js';
import { itemCells, cellsFor, PAD, DX, DY } from './grid.js';
import { grid } from './game.js';
import { drawChar, charHeight, drawGlass, drawFrog } from './chars.js';
import { drawItemCell, drawFlat, cellHasFront, seatLift, BAR_H } from './items.js';
import { drawWallItem } from './items.js';
import * as S from './scene.js';
import { genLook } from './gen.js';
import { RNG, hash2, hashStr, clamp } from './rng.js';

const TAU = Math.PI * 2;
const WALL_H = S.WALL_H;

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.fg = document.createElement('canvas');
    this.fgx = this.fg.getContext('2d');
    this.lm = document.createElement('canvas');
    this.lmx = this.lm.getContext('2d');
    this.cam = { x: 0, y: 90, zoom: 1.4 };
    this.view = { x: 0, y: 0, w: 800, h: 600 };
    this.W = 0; this.H = 0; this.dpr = 1;
    this.picks = [];
    this._band = null;
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = this.cv.clientWidth || 800, H = this.cv.clientHeight || 600;
    if (W === this.W && H === this.H && dpr === this.dpr) return;
    this.W = W; this.H = H; this.dpr = dpr;
    for (const c of [this.cv, this.fg]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    this.lm.width = Math.ceil(W / 3); this.lm.height = Math.ceil(H / 3);
  }

  /** The part of the canvas not hidden behind UI panels (CSS pixels). */
  setView(x, y, w, h) { this.view = { x, y, w: Math.max(50, w), h: Math.max(50, h) }; }
  get cx() { return this.view.x + this.view.w / 2; }
  get cy() { return this.view.y + this.view.h / 2; }

  fit(g) {
    const { w, h } = g.room;
    const left = -h * HW - 70, right = w * HW + 70, top = -WALL_H - 70, bottom = (w + h) * HH + 96;
    this.cam.zoom = clamp(Math.min(this.view.w / (right - left), this.view.h / (bottom - top)), 0.45, 2.6);
    this.cam.x = (left + right) / 2;
    this.cam.y = (top + bottom) / 2;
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

  setWorld(ctx) {
    const z = this.cam.zoom * this.dpr;
    ctx.setTransform(z, 0, 0, z, (this.cx - this.cam.x * this.cam.zoom) * this.dpr, (this.cy - this.cam.y * this.cam.zoom) * this.dpr);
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

  drawActor(ctx, a, env, slab) {
    let ax = a.x, ay = a.y;
    if (a.role === 'bartender') {
      // tuck bartenders in behind the counter so it hides their legs
      const d = a.bar ? a.bar.counters[0].dir : a.cdir;
      if (d != null) { ax += DX[d] * 0.3; ay += DY[d] * 0.3; }
    }
    const [sx, sy] = P(ax, ay);
    const o = { dir: a.dir, moving: !!(a.path && a.path.length) || a.state === 'move', walk: a.walk, t: env.t, seed: a.id, mood: a.mood ?? 62 };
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
    ctx.save();
    if (edge < 1) ctx.globalAlpha = clamp(edge, 0, 1);
    ctx.translate(sx, sy);
    drawChar(ctx, a.look, o);
    ctx.restore();
    return { a, sx, sy, h: charHeight(a.look) + (o.lift || 0), k: a.x + a.y };
  }

  // ───────────── the frame ─────────────

  draw(g, ui = {}, t = 0) {
    this.resize();
    const { ctx, fgx, W, H, dpr } = this;
    const z = this.cam.zoom;
    const n = g.night;
    const night = g.phase === 'night' && !!n;
    const sc = S.sceneFor(g);
    const { w, h, doorX } = g.room;
    const env = {
      t, night, music: night && n.music, flicker: !!g.problems.flicker, weather: g.forecast ? g.forecast.weather : 'clear',
      special: g.forecast ? g.forecast.special : null, flash: 0, tier: g.tier,
    };
    if (env.weather === 'storm') {
      const lap = Math.floor(t / 7.3), ph = t - lap * 7.3, off = hash2(lap, 1, 9) * 4;
      env.flash = ph > off && ph < off + 0.1 ? 1 : ph > off + 0.16 && ph < off + 0.3 ? 0.55 : 0;
    }
    this.picks = [];

    // sky + far skyline (screen space)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const hz = this.cy + (-80 - this.cam.y * 0.55) * z;
    S.drawSky(ctx, W, H, env, hz);
    S.drawSkyline(ctx, sc, env, W, hz, this.cam.x * 0.3 * z, 0.62 * Math.sqrt(z));

    // the block and the buildings behind the bar
    this.setWorld(ctx);
    S.drawSlab(ctx, sc, env);
    S.drawBackdrop(ctx, sc, env);

    // ── foreground layer ──
    fgx.setTransform(1, 0, 0, 1, 0, 0);
    fgx.globalAlpha = 1; fgx.globalCompositeOperation = 'source-over';
    fgx.clearRect(0, 0, this.fg.width, this.fg.height);
    this.setWorld(fgx);
    S.drawStreet(fgx, sc, g, env);
    S.drawFloor(fgx, g, sc);

    const moving = ui.ghost && ui.ghost.uid != null ? ui.ghost.uid : -1;
    for (const it of g.items) {
      if (it.uid === moving) continue;
      const def = ITEMS[it.type];
      if (def.cells[0].t === 'f') drawFlat(fgx, def, it, env);
    }
    if (night) this.drawDecals(fgx, n, env);
    if (ui.build) this.drawBuildFloor(fgx, g, ui);

    S.drawBackWalls(fgx, g, sc, env);
    S.drawSign(fgx, g, env);
    if (ui.ghost && ui.ghost.wall) this.drawWallGhost(fgx, g, ui.ghost, env);
    if (ui.sel && ui.sel.kind === 'wall') this.wallOutline(fgx, ui.sel.it.wall, ui.sel.it.pos, '#ffe36a');

    // depth-sorted contents
    const D = [], O = S.streetProps(sc, g, env);
    const pushCells = (it, alpha) => {
      const def = ITEMS[it.type];
      for (const c of itemCells(it)) {
        const wrap = (pass) => () => { if (alpha < 1) fgx.globalAlpha = alpha; drawItemCell(fgx, def, it, c, env, pass); fgx.globalAlpha = 1; };
        if (c.t !== 'f') D.push({ k: c.x + c.y + 1, f: wrap(0) });
        if (cellHasFront(def, it, c)) D.push({ k: c.x + c.y + (c.t === 'l' ? 1.6 : c.t === 'f' ? 1.5 : 1.03), f: wrap(1) });
      }
    };
    for (const it of g.items) if (it.uid !== moving) pushCells(it, 1);
    if (ui.ghost && !ui.ghost.wall && ui.ghost.x != null) {
      const gh = ui.ghost;
      const it = { uid: gh.uid ?? 0, type: gh.type, x: gh.x, y: gh.y, rot: gh.rot };
      if (ITEMS[gh.type].cells[0].t === 'f') D.push({ k: -1, f: () => { fgx.globalAlpha = 0.75; drawFlat(fgx, ITEMS[gh.type], it, env); fgx.globalAlpha = 1; } });
      pushCells(it, 0.75);
    }
    for (const b of sc.bulbs) D.push({ k: b.x + b.y + 1.2, f: () => this.drawBulb(fgx, b, env, g.tier) });
    if (g.problems.leak && g.leak) D.push({ k: g.leak.x + g.leak.y + 1.1, f: () => this.drawLeak(fgx, g, env) });

    const actors = night ? [...n.staff, ...n.patrons, ...this.bandActors(g, n)] : g.phase === 'over' ? [] : this.dayActors(g);
    const shown = [];
    for (const a of actors) {
      if (a.hidden || a.gone) continue;
      const inside = a.y < h && a.y >= 0 && a.x >= 0 && a.x < w;
      const rec = { k: a.x + a.y + (a.band ? 1.45 : 0.02), a };
      rec.f = () => { const p = this.drawActor(fgx, a, env, sc.slab); this.picks.push(p); shown.push(p); };
      (inside ? D : O).push(rec);
    }
    if (night) {
      for (const d of n.decals) {
        if (d.type === 'frog') D.push({ k: d.x + d.y, f: () => { const [sx, sy] = P(d.x, d.y); fgx.save(); fgx.translate(sx, sy); drawFrog(fgx, env.t, d.seed); fgx.restore(); } });
      }
      for (const o of n.orders) {
        if (o.state === 'ready' && o.cx != null) D.push({ k: o.cx + o.cy + 1.05, f: () => { const [sx, sy] = P(o.cx + 0.5, o.cy + 0.5, BAR_H); drawGlass(fgx, sx, sy, o.drink, 1, env.t); } });
      }
      for (const br of n.brawls) D.push({ k: br.x + br.y + 0.5, f: () => this.drawBrawl(fgx, br, env) });
    }
    D.sort((a, b) => a.k - b.k);
    for (const d of D) d.f(fgx);
    S.drawStubs(fgx, g, sc, env);
    O.sort((a, b) => a.k - b.k);
    for (const d of O) d.f(fgx);

    // ── lighting ──
    const lights = night ? this.lights(g, sc, env, O) : null;
    if (night) {
      const lx = this.lmx, s = this.lm.width / W;
      lx.setTransform(1, 0, 0, 1, 0, 0);
      lx.globalCompositeOperation = 'source-over';
      lx.clearRect(0, 0, this.lm.width, this.lm.height);
      lx.fillStyle = `rgba(9,7,30,${0.64 * (1 - 0.65 * env.flash)})`;
      lx.fillRect(0, 0, this.lm.width, this.lm.height);
      lx.globalCompositeOperation = 'destination-out';
      for (const l of lights) {
        const [px, py] = P(l.x, l.y, l.z || 0);
        const [qx, qy] = this.w2s(px, py);
        const r = l.r * z * s;
        lx.save();
        lx.translate(qx * s, qy * s);
        lx.scale(l.sx || 1, l.sy || 0.72);
        const gr = lx.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, `rgba(0,0,0,${l.a})`); gr.addColorStop(0.55, `rgba(0,0,0,${l.a * 0.55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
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
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        if (!l.col || !l.ga) continue;
        const [px, py] = P(l.x, l.y, l.z || 0);
        const [qx, qy] = this.w2s(px, py);
        const r = l.r * z * 0.8;
        const gr = ctx.createRadialGradient(qx, qy, 0, qx, qy, r);
        gr.addColorStop(0, hexA(l.col, l.ga)); gr.addColorStop(1, hexA(l.col, 0));
        ctx.fillStyle = gr; ctx.fillRect(qx - r, qy - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    this.drawWeather(ctx, g, env);

    // ── overlays (never darkened) ──
    this.setWorld(ctx);
    this.drawOverlays(ctx, g, ui, env, shown);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return env;
  }

  lights(g, sc, env, O) {
    const { w, h, doorX } = g.room;
    const L = [];
    const step = hash2(Math.floor(env.t * 13), 3, 1);
    const amb = env.flicker ? (step > 0.86 ? 0.4 : step > 0.7 ? 0.8 : 1) : 1;
    L.push({ x: w / 2, y: h / 2, z: 10, r: (w + h) * 24, a: 0.62 * amb, sx: 1.25, sy: 0.75 });
    sc.bulbs.forEach((b, i) => {
      const s2 = hash2(Math.floor(env.t * 11), i, 7);
      const f = env.flicker ? (s2 > 0.8 ? 0.2 : 1) : 1;
      L.push({ x: b.x, y: b.y, z: 26, r: 92, a: 0.42 * f, col: '#ffd9a0', ga: 0.07 * f });
    });
    for (const it of g.items) {
      const def = ITEMS[it.type];
      if (!def.light) continue;
      const cells = itemCells(it);
      const mx = cells.reduce((s, c) => s + c.x, 0) / cells.length + 0.5, my = cells.reduce((s, c) => s + c.y, 0) / cells.length + 0.5;
      const on = def.fun && def.fun.on ? (env.music ? 1 : 0.35) : 1;
      L.push({ x: mx, y: my, z: def.id === 'disco' ? 60 : 22, r: def.id === 'disco' || def.id === 'dance' ? 120 : 78, a: 0.5 * on, col: def.light, ga: 0.2 * on });
    }
    for (const wi of g.wallItems) {
      const def = ITEMS[wi.type];
      if (!def.light) continue;
      L.push({ x: wi.wall === 'N' ? wi.pos + 0.5 : 0.15, y: wi.wall === 'N' ? 0.15 : wi.pos + 0.5, z: 58, r: 84, a: 0.55, col: def.light, ga: 0.22 });
    }
    const sg = g.sign === 'flicker' ? { col: '#ff4a3a', ga: 0.1, a: 0.4 } : g.sign === 'neon' ? { col: '#ff5fa2', ga: 0.3, a: 0.8 } : { col: '#ffe36a', ga: 0.3, a: 0.85 };
    L.push({ x: w / 2, y: 0, z: WALL_H + 22, r: g.sign === 'flicker' ? 80 : 170, a: sg.a, col: sg.col, ga: sg.ga, sx: 1.4 });
    L.push({ x: doorX + 0.5, y: h + 0.5, z: 8, r: 84, a: 0.5, col: '#ffd9a0', ga: 0.1 });
    L.push({ x: doorX + 0.5, y: h + 0.18, z: 66, r: 30, a: 0.6, col: '#7dff9a', ga: 0.2 });
    L.push({ x: sc.lampX - 0.4, y: h + 1.7, z: 0, r: 150, a: 0.62, col: '#ffd98a', ga: 0.1 });
    L.push({ x: sc.lampX - 0.5, y: h + 1.72, z: 104, r: 46, a: 0.7, col: '#ffe9b8', ga: 0.3 });
    for (const o of O) {
      if (o.car) L.push({ x: o.car.x + o.car.dir * 1.3, y: o.car.y, z: 4, r: 86, a: 0.5, col: '#fff6c0', ga: 0.14 });
    }
    return L;
  }

  drawBulb(ctx, b, env, tier) {
    const [sx, sy] = P(b.x, b.y, 74);
    const top = P(b.x, b.y, WALL_H + 6);
    ctx.strokeStyle = 'rgba(20,20,26,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(sx, sy - 4); ctx.stroke();
    const dim = env.flicker && hash2(Math.floor(env.t * 11), Math.round(b.x * 3 + b.y * 7), 7) > 0.8;
    const lit = env.night && !dim;
    if (tier >= 2) {
      poly(ctx, [[sx - 9, sy], [sx + 9, sy], [sx + 4, sy - 9], [sx - 4, sy - 9]], tier >= 3 ? '#d8b24a' : '#2f4a3f', 'rgba(0,0,0,0.5)', 0.8);
    } else {
      ctx.fillStyle = '#2a2a30'; ctx.fillRect(sx - 2, sy - 6, 4, 4);
    }
    if (lit) { ctx.shadowColor = '#ffd9a0'; ctx.shadowBlur = 12; }
    ctx.fillStyle = lit ? '#fff3cf' : dim ? '#8a7a5a' : '#e8dcb8';
    ctx.beginPath(); ctx.arc(sx, sy + 1, 3.2, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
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
    const def = ITEMS[gh.type];
    const wi = { uid: gh.uid ?? 0, type: gh.type, wall: gh.wall, pos: gh.pos };
    ctx.globalAlpha = 0.8;
    const [fx, fy] = gh.wall === 'N' ? P(gh.pos + 0.5, 0) : P(0, gh.pos + 0.5);
    ctx.save();
    ctx.transform(1, gh.wall === 'N' ? 0.5 : -0.5, 0, 1, fx, fy);
    drawWallItem(ctx, def, wi, env);
    ctx.restore();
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
