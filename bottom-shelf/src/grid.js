// Spatial logic for the bar floor: furniture footprints, placement rules, the
// seat/bar/activity registry and pathfinding. Pure functions over plain state so
// the layout generator and the simulation can both use them.

import { ITEMS } from './defs.js';

export const DX = [1, 0, -1, 0];
export const DY = [0, 1, 0, -1];
export const PAD = 9; // sidewalk tiles either side of the room

const cellCache = new Map();

/** Footprint of an item type at a rotation (0-3), normalised to start at 0,0. */
export function cellsFor(type, rot) {
  const key = type + ':' + rot;
  let cells = cellCache.get(key);
  if (cells) return cells;
  cells = ITEMS[type].cells.map((c) => ({ ...c }));
  for (let r = 0; r < rot; r++) {
    cells = cells.map((c) => ({ ...c, dx: -c.dy, dy: c.dx, dir: c.dir == null ? undefined : (c.dir + 1) % 4 }));
  }
  const mx = Math.min(...cells.map((c) => c.dx));
  const my = Math.min(...cells.map((c) => c.dy));
  for (const c of cells) { c.dx -= mx; c.dy -= my; }
  cellCache.set(key, cells);
  return cells;
}

/** Absolute cells of a placed item (cached on the item until it moves). */
export function itemCells(it) {
  const key = it.type + ':' + it.rot + ':' + it.x + ':' + it.y;
  if (it._ck === key) return it._cells;
  it._cells = cellsFor(it.type, it.rot).map((c) => ({ ...c, x: it.x + c.dx, y: it.y + c.dy }));
  it._ck = key;
  return it._cells;
}

export function wallFront(wall, pos) {
  return wall === 'N' ? [pos, 0] : [0, pos];
}

/** Can a floor item go here? Returns { ok, why }. */
export function canPlace(g, type, x, y, rot, ignoreUid) {
  const { w, h, doorX } = g.room;
  const cells = cellsFor(type, rot);
  for (const c of cells) {
    const cx = x + c.dx, cy = y + c.dy;
    if (cx < 0 || cy < 0 || cx >= w || cy >= h) return { ok: false, why: 'Out of bounds' };
    if (cx === doorX && cy === h - 1) return { ok: false, why: 'Keep the doorway clear' };
    if (c.t !== 'f') {
      for (const wi of g.wallItems) {
        if (!ITEMS[wi.type].use) continue;
        const [fx, fy] = wallFront(wi.wall, wi.pos);
        if (fx === cx && fy === cy) return { ok: false, why: `Blocks the ${ITEMS[wi.type].name}` };
      }
    }
  }
  for (const it of g.items) {
    if (it.uid === ignoreUid) continue;
    for (const oc of itemCells(it)) {
      for (const c of cells) {
        if (oc.x === x + c.dx && oc.y === y + c.dy) return { ok: false, why: 'Something is in the way' };
      }
    }
  }
  return { ok: true };
}

export function canPlaceWall(g, type, wall, pos, ignoreUid) {
  const { w, h } = g.room;
  const def = ITEMS[type];
  const max = wall === 'N' ? w : h;
  if (pos < 0 || pos >= max) return { ok: false, why: 'Out of bounds' };
  for (const wi of g.wallItems) {
    if (wi.uid !== ignoreUid && wi.wall === wall && wi.pos === pos) return { ok: false, why: 'That bit of wall is taken' };
  }
  const [fx, fy] = wallFront(wall, pos);
  for (const it of g.items) {
    for (const c of itemCells(it)) {
      if (c.x !== fx || c.y !== fy) continue;
      if (!def.high && (c.t === 'l' || c.t === 'c')) return { ok: false, why: 'The bar is in the way' };
      if (def.use && c.t !== 'f') return { ok: false, why: 'Needs clear floor in front' };
    }
  }
  return { ok: true };
}

/**
 * Build the lookup tables the simulation needs: what occupies each tile, where
 * the seats, bar counters, standing spots, activities and restrooms are, and
 * which tiles can be reached from the door.
 */
export function buildGrid(g) {
  const { w, h, doorX } = g.room;
  const cells = new Array(w * h).fill(null);
  for (const it of g.items) {
    for (const c of itemCells(it)) {
      if (c.x >= 0 && c.y >= 0 && c.x < w && c.y < h) cells[c.y * w + c.x] = { it, c };
    }
  }
  const G = { w, h, doorX, cells, seats: [], bars: [], spots: [], funs: [], wcs: [], blocked: 0, reach: new Uint8Array(w * h) };
  const free = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (!cells[y * w + x] || cells[y * w + x].c.t === 'f');
  G.free = free;

  // reachability from the door
  const q = [];
  if (free(doorX, h - 1)) { G.reach[(h - 1) * w + doorX] = 1; q.push([doorX, h - 1]); }
  while (q.length) {
    const [x, y] = q.pop();
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (free(nx, ny) && !G.reach[ny * w + nx]) { G.reach[ny * w + nx] = 1; q.push([nx, ny]); }
    }
  }
  const reachable = (x, y) => x >= 0 && y >= 0 && x < w && y < h && G.reach[y * w + x] === 1;
  const nearReach = (x, y) => {
    if (reachable(x, y)) return true;
    for (let d = 0; d < 4; d++) if (reachable(x + DX[d], y + DY[d])) return true;
    return false;
  };
  G.nearReach = nearReach;

  // bars: counters with their customer-side tile and the lane tile behind
  const frontOf = new Map(); // tile idx -> { bar, ci }
  for (const it of g.items) {
    const def = ITEMS[it.type];
    if (def.cat !== 'bar') continue;
    const ic = itemCells(it);
    const bar = { it, def, counters: [], lanes: ic.filter((c) => c.t === 'l').map((c) => ({ x: c.x, y: c.y })) };
    for (const c of ic) {
      if (c.t !== 'c') continue;
      const fx = c.x + DX[c.dir], fy = c.y + DY[c.dir];
      const ci = bar.counters.length;
      bar.counters.push({ x: c.x, y: c.y, dir: c.dir, fx, fy, lx: c.x - DX[c.dir], ly: c.y - DY[c.dir] });
      if (fx >= 0 && fy >= 0 && fx < w && fy < h) frontOf.set(fy * w + fx, { bar, ci });
    }
    G.bars.push(bar);
  }

  // seats
  for (const it of g.items) {
    const def = ITEMS[it.type];
    for (const c of itemCells(it)) {
      if (c.t !== 's') continue;
      const seat = { id: G.seats.length, x: c.x, y: c.y, it, def, dir: c.dir, kind: 'table', group: it.uid, comfort: def.comfort || 0, bar: null, ci: -1, by: null };
      if (c.dir == null) {
        const f = frontOf.get(c.y * w + c.x);
        if (f) {
          seat.kind = 'bar'; seat.bar = f.bar; seat.ci = f.ci;
          seat.dir = (f.bar.counters[f.ci].dir + 2) % 4;
        } else {
          seat.kind = 'solo'; seat.dir = 1; seat.comfort -= 2;
        }
      } else if (def.draw === 'couch') seat.kind = 'lounge';
      seat.ok = nearReach(c.x, c.y);
      if (seat.ok) G.seats.push(seat); else G.blocked++;
    }
  }
  G.seats.forEach((s, i) => { s.id = i; });

  // standing service spots: counter fronts with open floor
  const hasSpot = (x, y) => G.spots.some((s) => s.x === x && s.y === y);
  for (const bar of G.bars) {
    bar.counters.forEach((c, ci) => {
      if (free(c.fx, c.fy) && reachable(c.fx, c.fy)) {
        G.spots.push({ x: c.fx, y: c.fy, bar, ci, dir: (c.dir + 2) % 4, by: null });
      }
    });
  }
  // second row: order over the shoulder of whoever is at the counter
  for (const bar of G.bars) {
    bar.counters.forEach((c, ci) => {
      const bx = c.fx + DX[c.dir], by = c.fy + DY[c.dir];
      if (free(bx, by) && reachable(bx, by) && !hasSpot(bx, by) && !(bx === doorX && by === h - 1)) {
        G.spots.push({ x: bx, y: by, bar, ci, dir: (c.dir + 2) % 4, by: null, back: true });
      }
    });
  }

  // activities
  const funTiles = (ic) => {
    const out = [];
    for (const c of ic) {
      for (let d = 0; d < 4; d++) {
        const nx = c.x + DX[d], ny = c.y + DY[d];
        if (reachable(nx, ny) && !out.some((o) => o.x === nx && o.y === ny) && !(nx === doorX && ny === h - 1)) {
          out.push({ x: nx, y: ny, dir: (d + 2) % 4 });
        }
      }
    }
    return out;
  };
  for (const it of g.items) {
    const def = ITEMS[it.type];
    if (!def.fun) continue;
    const ic = itemCells(it);
    const tiles = def.fun.on
      ? ic.filter((c) => reachable(c.x, c.y)).map((c) => ({ x: c.x, y: c.y, dir: 1 }))
      : funTiles(ic);
    if (tiles.length) G.funs.push({ def, it, tiles, users: [] });
  }
  for (const wi of g.wallItems) {
    const def = ITEMS[wi.type];
    const [fx, fy] = wallFront(wi.wall, wi.pos);
    const tile = { x: fx, y: fy, dir: wi.wall === 'N' ? 3 : 2 };
    if (!reachable(fx, fy)) continue;
    if (def.fun) G.funs.push({ def, it: wi, tiles: [tile], users: [] });
    if (def.wc != null) G.wcs.push({ def, it: wi, tile, users: 0 });
  }
  return G;
}

/**
 * Breadth-first path over the bar floor plus the two sidewalk rows outside.
 * The target tile is always enterable (so patrons can hop onto seats).
 * Returns the tiles to walk through (excluding the start), or null.
 */
export function findPath(G, sx, sy, tx, ty) {
  const { w, h, doorX } = G;
  const W = w + PAD * 2, H = h + 2;
  const inDom = (x, y) => x >= -PAD && x < w + PAD && y >= 0 && y < H;
  if (!inDom(sx, sy) || !inDom(tx, ty)) return null;
  if (sx === tx && sy === ty) return [];
  const idx = (x, y) => y * W + x + PAD;
  const prev = new Int32Array(W * H).fill(-1);
  const start = idx(sx, sy), goal = idx(tx, ty);
  prev[start] = start;
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi];
    if (cur === goal) break;
    const cx = (cur % W) - PAD, cy = Math.floor(cur / W);
    for (let d = 0; d < 4; d++) {
      const nx = cx + DX[d], ny = cy + DY[d];
      if (!inDom(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (prev[ni] !== -1) continue;
      // the front wall only opens at the door
      if ((cy === h - 1 && ny === h) || (cy === h && ny === h - 1)) { if (cx !== doorX) continue; }
      if (ny < h) {
        if (nx < 0 || nx >= w) continue;
        if (ni !== goal && !G.free(nx, ny)) continue;
      }
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (prev[goal] === -1) return null;
  const path = [];
  for (let cur = goal; cur !== start; cur = prev[cur]) path.push([(cur % W) - PAD, Math.floor(cur / W)]);
  return path.reverse();
}
