// Game state and simulation. No DOM, no canvas — the whole night can run
// headless, which is how the unit tests and balance checks use it.

import { RNG, hashStr, clamp } from './rng.js';
import {
  NIGHT_LEN, LAST_ENTRY, LAST_CALL, DOW_MULT, TIERS, DRINKS, DRINK_IDS, ITEMS, EXPANSIONS, FLOORS, WALLS, SIGNS,
  PROBLEMS, ARCH, WEATHER, SPECIALS, BOOKINGS, GOALS,
} from './defs.js';
import * as Gen from './gen.js';
import { buildGrid, findPath, canPlace, canPlaceWall, PAD } from './grid.js';
import { EVENTS, EVENT_BY_ID } from './events.js';

export const SAVE_VERSION = 1;
const RENT_TIER = [1, 1.4, 2.0, 2.9, 4.0];
const EVENT_TIER = [1, 1.6, 2.6, 4, 6];   // event costs and rewards keep pace with the till
const MAKE_TIME = { shot: 2.2, pint: 3.0, rocks: 2.8, wine: 3.0, cocktail: 4.4, flute: 3.2, weird: 4.0 };
const speedMult = (s) => 0.55 + 0.15 * s;

// ───────────────────────── lifecycle ─────────────────────────

export function newGame(seedStr) {
  const rng = new RNG(hashStr(String(seedStr)) || 1);
  const barName = Gen.genBarName(rng);
  const hood = Gen.genHood(rng);
  const L = Gen.genLayout(rng);
  const g = {
    v: SAVE_VERSION, seedStr: String(seedStr), barName, hood,
    day: 1, phase: 'day', cash: 450, rep: 6, tier: 0,
    room: L.room, items: L.items, wallItems: L.wallItems, nextUid: L.nextUid,
    problems: L.problems, leak: L.leak,
    floor: 'concrete', wall: 'plaster', sign: 'flicker', expansion: 0,
    stock: {}, prices: {}, menu: {},
    staff: [Gen.genOwner(rng)], nextStaffId: 2, candidates: [], pendingCands: [],
    regulars: [], forecast: null, booking: 'none',
    night: null, summary: null, history: [], goals: {}, flags: {}, loan: null,
    eventSeen: {}, opex: 0, best: { take: 0 }, won: false, over: null, notice: null, autoPrice: true,
  };
  for (const id of DRINK_IDS) { g.stock[id] = 0; g.prices[id] = DRINKS[id].base; g.menu[id] = true; }
  g.stock.swill = 30; g.stock.shot = 12; g.stock.whiskey = 8;
  for (let i = 0; i < 3; i++) g.regulars.push(makeRegular(rng, Gen.pickArch(rng, 0)));
  g.forecast = { dow: 0, weather: 'clear', special: null };
  g.candidates = Gen.genCandidates(rng, 0);
  g.rng = rng;
  syncPrices(g);
  return g;
}

function makeRegular(rng, archId, name) {
  const t = Gen.genPatron(rng, archId);
  if (name) t.name = name;
  const a = ARCH[archId];
  const fav = rng.weighted(DRINK_IDS.filter((id) => DRINKS[id].tier <= 1), (id) => a.prefs[DRINKS[id].kind]);
  return { ...t, fav, visits: 0, strikes: 0 };
}

export function serialize(g) {
  return JSON.stringify({ ...g, rngState: g.rng.s }, (k, v) => (k === 'rng' || k === 'night' || k[0] === '_' ? undefined : v));
}

export function deserialize(str) {
  const g = JSON.parse(str);
  if (!g || g.v !== SAVE_VERSION) return null;
  g.rng = new RNG(1);
  g.rng.s = g.rngState | 0;
  delete g.rngState;
  g.night = null;
  if (g.phase === 'night') g.phase = 'day';
  return g;
}

export function grid(g) {
  return g._grid || (g._grid = buildGrid(g));
}
function dirty(g) { g._grid = null; }

// ───────────────────────── derived stats ─────────────────────────

export function hasItem(g, type) {
  return g.items.some((i) => i.type === type) || g.wallItems.some((i) => i.type === type);
}

export function avgGrime(g) {
  const gr = g.room.grime;
  let s = 0;
  for (let i = 0; i < gr.length; i++) s += gr[i];
  return s / gr.length;
}

export function derived(g) {
  let decor = 0, vibe = 0, tidy = 0;
  const counts = {};
  const add = (def) => {
    const k = (counts[def.id] = (counts[def.id] || 0) + 1);
    const f = Math.pow(0.5, k - 1);
    decor += def.decor < 0 ? def.decor : def.decor * f;
    vibe += (def.vibe || 0) * f;
    if (def.tidy) tidy += def.tidy;
  };
  for (const it of g.items) add(ITEMS[it.type]);
  for (const wi of g.wallItems) add(ITEMS[wi.type]);
  const fl = FLOORS[g.floor], wl = WALLS[g.wall], sg = SIGNS[g.sign];
  decor += fl.decor + wl.decor + sg.decor;
  vibe += fl.vibe + wl.vibe + sg.vibe;
  const nProb = Object.keys(g.problems).length;
  decor -= nProb * 3;
  if (g.problems.flicker) vibe -= 4;
  if (g.flags.jukeDeal === 'paid') vibe += 4;
  if (g.flags.jukeDeal === 'partner') vibe += 6;
  const G = grid(g);
  const clean = 1 - avgGrime(g);
  let freeTiles = 0;
  for (let i = 0; i < G.reach.length; i++) freeTiles += G.reach[i];
  const seats = G.seats.length;
  const standing = Math.floor(freeTiles / 6);
  const lanes = G.bars.reduce((s, b) => s + b.lanes.length, 0);
  return {
    decor: Math.round(decor), vibe: clamp(Math.round(vibe), 0, 100), clean, cls: Math.max(0, Math.round(decor + clean * 20)),
    seats, standing, capacity: seats + standing, lanes, tidy: Math.min(0.5, tidy),
    music: hasItem(g, 'jukebox'), stage: hasItem(g, 'stage'), dance: hasItem(g, 'dance'), tv: hasItem(g, 'tv'), mop: hasItem(g, 'mop'),
    wcs: G.wcs.length, barSeats: G.seats.filter((s) => s.kind === 'bar').length,
    blocked: G.blocked, unstaffed: G.bars.filter((b) => !b.lanes.length).length,
  };
}

export function tierFor(g, d = derived(g)) {
  let t = 0;
  for (let i = 0; i < TIERS.length; i++) if (g.rep >= TIERS[i].rep && d.cls >= TIERS[i].cls) t = i;
  return t;
}

export function rentOf(g) {
  if (g.flags.rentFree && g.day < g.flags.rentFree) return 0;
  return Math.round((20 + g.room.w * g.room.h * 0.35) * RENT_TIER[g.tier]);
}

export function wagesOf(g) {
  return g.staff.reduce((s, m) => s + m.wage, 0);
}

export function scrubCost(g) {
  return Math.round(20 + g.room.w * g.room.h * 0.6);
}

export function bookingOk(g, id, d = derived(g)) {
  const b = BOOKINGS[id];
  if (!b) return { ok: false, why: '?' };
  if ((b.tier || 0) > g.tier) return { ok: false, why: `Needs ${TIERS[b.tier].name}` };
  if (b.needs === 'music' && !d.music && !d.stage) return { ok: false, why: 'Needs a jukebox or stage' };
  if (b.needs === 'stage' && !d.stage) return { ok: false, why: 'Needs a stage' };
  if (b.needs === 'dance' && !d.dance) return { ok: false, why: 'Needs a dance floor' };
  if (b.cost > g.cash) return { ok: false, why: 'Can\'t afford it' };
  return { ok: true };
}

/** The crowd modifiers for tonight, and how many guests to expect. */
export function nightMods(g, d = derived(g)) {
  const f = g.forecast;
  const mod = { arrivals: 1, rowdy: 1, budget: 1, mood: 0, vibe: 0, arch: {}, kind: {} };
  const apply = (src) => {
    if (!src) return;
    if (src.arrivals) mod.arrivals *= src.arrivals;
    if (src.rowdy) mod.rowdy *= src.rowdy;
    if (src.budget) mod.budget *= src.budget;
    if (src.mood) mod.mood += src.mood;
    if (src.vibe) mod.vibe += src.vibe;
    for (const k in src.arch || {}) mod.arch[k] = (mod.arch[k] || 0) + src.arch[k];
    for (const k in src.kind || {}) mod.kind[k] = (mod.kind[k] || 1) * src.kind[k];
  };
  apply(WEATHER[f.weather]);
  const sp = f.special ? SPECIALS[f.special] : null;
  if (sp) {
    if (sp.needs === 'tv' && !d.tv) mod.arrivals *= sp.miss;
    else apply(sp);
  }
  const bk = bookingOk(g, g.booking, d).ok ? BOOKINGS[g.booking] : BOOKINGS.none;
  apply(bk);
  mod.arrivals *= DOW_MULT[f.dow] * SIGNS[g.sign].draw * (g.problems.window ? 0.88 : 1);
  const expected = (7 + g.rep * 0.85) * mod.arrivals;
  return { mod, expected, booking: bk === BOOKINGS.none ? 'none' : g.booking };
}

// ───────────────────────── day actions ─────────────────────────

const fail = (why) => ({ ok: false, why });
const OK = { ok: true };

export function buyStock(g, id, n) {
  const d = DRINKS[id];
  if (d.tier > g.tier) return fail('Not unlocked yet');
  const cost = Math.ceil(d.cost * n);
  if (g.cash < cost) return fail('Not enough cash');
  g.cash -= cost; g.opex += cost; g.stock[id] += n;
  return OK;
}

/** Setting a price by hand takes the menu off the going rate. */
export function setPrice(g, id, p) {
  g.prices[id] = clamp(Math.round(p), 1, 99);
  g.autoPrice = false;
}

/** What a guest of ordinary means thinks a drink is worth in this room. */
export function fairPrice(g, id, d = derived(g)) {
  return clamp(Math.round(DRINKS[id].base * TIERS[g.tier].will * (1 + d.vibe / 300)), 1, 99);
}

/** While the menu follows the going rate, prices track the room as it improves. */
export function syncPrices(g, d) {
  if (!g.autoPrice) return;
  d = d || derived(g);
  for (const id of DRINK_IDS) g.prices[id] = fairPrice(g, id, d);
}

export function setAutoPrice(g, on) {
  g.autoPrice = !!on;
  syncPrices(g);
}

export function placeItem(g, type, x, y, rot) {
  const def = ITEMS[type];
  if (def.tier > g.tier) return fail('Not unlocked yet');
  if (g.cash < def.cost) return fail('Not enough cash');
  const c = canPlace(g, type, x, y, rot);
  if (!c.ok) return c;
  const it = { uid: g.nextUid++, type, x, y, rot };
  g.items.push(it); g.cash -= def.cost; dirty(g);
  return { ok: true, it };
}

export function placeWallItem(g, type, wall, pos) {
  const def = ITEMS[type];
  if (def.tier > g.tier) return fail('Not unlocked yet');
  if (g.cash < def.cost) return fail('Not enough cash');
  const c = canPlaceWall(g, type, wall, pos);
  if (!c.ok) return c;
  const it = { uid: g.nextUid++, type, wall, pos };
  g.wallItems.push(it); g.cash -= def.cost; dirty(g);
  return { ok: true, it };
}

export function moveItem(g, uid, x, y, rot) {
  const it = g.items.find((i) => i.uid === uid);
  if (!it) return fail('Gone');
  const c = canPlace(g, it.type, x, y, rot, uid);
  if (!c.ok) return c;
  it.x = x; it.y = y; it.rot = rot; dirty(g);
  return OK;
}

export function moveWallItem(g, uid, wall, pos) {
  const it = g.wallItems.find((i) => i.uid === uid);
  if (!it) return fail('Gone');
  const c = canPlaceWall(g, it.type, wall, pos, uid);
  if (!c.ok) return c;
  it.wall = wall; it.pos = pos; dirty(g);
  return OK;
}

export function sellValue(type) {
  return Math.floor(ITEMS[type].cost * 0.5);
}

export function sellItem(g, uid) {
  let i = g.items.findIndex((it) => it.uid === uid);
  if (i >= 0) {
    const it = g.items[i];
    if (ITEMS[it.type].cat === 'bar' && g.items.filter((o) => ITEMS[o.type].cat === 'bar').length <= 1) {
      return fail('You need at least one bar. It is sort of the point.');
    }
    g.items.splice(i, 1); g.cash += sellValue(it.type); dirty(g);
    if (g.leak && it.type === 'bucket') { /* the leak stays; the bucket does not */ }
    return OK;
  }
  i = g.wallItems.findIndex((it) => it.uid === uid);
  if (i >= 0) {
    const it = g.wallItems[i];
    g.wallItems.splice(i, 1); g.cash += sellValue(it.type); dirty(g);
    return OK;
  }
  return fail('Gone');
}

export function hire(g, idx) {
  const c = g.candidates[idx];
  if (!c) return fail('Gone');
  if (c.role === 'bartender') {
    const hired = g.staff.filter((s) => s.role === 'bartender' && !s.owner).length;
    if (hired >= derived(g).lanes) return fail('No room behind the bar — buy a longer one');
  }
  g.candidates.splice(idx, 1);
  g.staff.push({ ...c, id: g.nextStaffId++ });
  return OK;
}

export function fire(g, id) {
  const i = g.staff.findIndex((s) => s.id === id && !s.owner);
  if (i < 0) return fail('Nope');
  g.staff.splice(i, 1);
  return OK;
}

export function fixProblem(g, id) {
  const p = PROBLEMS[id];
  if (!g.problems[id]) return fail('Already fixed');
  if (g.cash < p.cost) return fail('Not enough cash');
  g.cash -= p.cost;
  delete g.problems[id];
  if (id === 'leak') g.leak = null;
  g.flags.fixed = (g.flags.fixed || 0) + 1;
  return OK;
}

export function scrub(g) {
  const cost = scrubCost(g);
  if (g.cash < cost) return fail('Not enough cash');
  g.cash -= cost; g.opex += cost;
  const gr = g.room.grime;
  const floor = g.problems.sticky ? 0.15 : 0;
  for (let i = 0; i < gr.length; i++) gr[i] = Math.max(floor, gr[i] * 0.4);
  return OK;
}

export function buyFinish(g, kind, id) {
  const table = kind === 'floor' ? FLOORS : kind === 'wall' ? WALLS : SIGNS;
  const def = table[id];
  if (!def) return fail('?');
  if (g[kind] === id) return fail('Already installed');
  if (def.tier > g.tier) return fail('Not unlocked yet');
  if (g.cash < def.cost) return fail('Not enough cash');
  g.cash -= def.cost;
  g[kind] = id;
  return OK;
}

export function expand(g) {
  const next = EXPANSIONS[g.expansion + 1];
  if (!next) return fail('Already as big as it gets');
  if (next.tier > g.tier) return fail(`Needs ${TIERS[next.tier].name}`);
  if (g.cash < next.cost) return fail('Not enough cash');
  g.cash -= next.cost;
  const { w, h } = g.room;
  const grime = [];
  for (let y = 0; y < next.h; y++) {
    for (let x = 0; x < next.w; x++) {
      grime.push(x < w && y < h ? g.room.grime[y * w + x] : +(0.3 + g.rng.float(0, 0.25)).toFixed(3));
    }
  }
  g.room = { ...g.room, w: next.w, h: next.h, grime };
  g.expansion++;
  dirty(g);
  return OK;
}

export function setBooking(g, id) {
  const c = bookingOk(g, id);
  if (!c.ok) return c;
  g.booking = id;
  return OK;
}

export function repayLoan(g) {
  if (!g.loan) return fail('No loan');
  if (g.cash < g.loan.owed) return fail('Not enough cash');
  g.cash -= g.loan.owed;
  g.loan = null;
  return OK;
}

// ───────────────────────── goals ─────────────────────────

const GOAL_CHECK = {
  first: (g) => g.history.length >= 1,
  earn100: (g) => g.best.take >= 100,
  fix1: (g) => (g.flags.fixed || 0) >= 1,
  hire: (g) => g.staff.length >= 2,
  music: (g, d) => d.music,
  clean: (g, d) => d.clean >= 0.7,
  tier1: (g) => g.tier >= 1,
  expand: (g) => g.expansion >= 1,
  regulars: (g) => g.regulars.length >= 6,
  earn500: (g) => g.best.take >= 500,
  tier2: (g) => g.tier >= 2,
  staff4: (g) => g.staff.length >= 5,
  tier3: (g) => g.tier >= 3,
  earn2000: (g) => g.best.take >= 2000,
  tier4: (g) => g.tier >= 4,
};

/** Award any newly completed goals. Returns the list of goals just finished. */
export function checkGoals(g) {
  const d = derived(g);
  const done = [];
  for (const goal of GOALS) {
    if (g.goals[goal.id]) continue;
    if (GOAL_CHECK[goal.id](g, d)) {
      g.goals[goal.id] = true;
      g.cash += goal.reward;
      done.push(goal);
    }
  }
  return done;
}

// ───────────────────────── night: setup ─────────────────────────

const arrivalCurve = (t) => Math.pow(Math.sin(Math.PI * clamp(t / LAST_ENTRY, 0, 1)), 1.2) + 0.25;

export function startNight(g) {
  dirty(g);
  const G = grid(g);
  const d = derived(g);
  syncPrices(g, d);
  const { mod, expected, booking } = nightMods(g, d);
  const bk = BOOKINGS[booking];
  g.cash -= bk.cost; g.opex += bk.cost;
  g.booking = booking;
  const rng = g.rng;
  let curveNorm = 0;
  for (let t = 0; t < LAST_ENTRY; t++) curveNorm += arrivalCurve(t + 0.5);

  const n = {
    t: 0, G, mod, expected, curveNorm, booking,
    patrons: [], staff: [], orders: [], brawls: [], decals: [], floats: [], log: [], queue: [],
    nextId: 1, spawnAcc: rng.float(0.2, 0.9), acc: 0, tickN: 0, standing: new Set(), reserved: new Set(),
    stats: { revenue: 0, tips: 0, fees: 0, eventCash: 0, drinks: 0, guests: 0, served: 0, turned: 0, full: 0, walked: 0,
      moodSum: 0, moodN: 0, brawls: 0, damages: 0, peak: 0, byDrink: {}, newRegulars: [], lostRegulars: [], outOf: {}, gripes: {}, rounds: 0 },
    repStart: g.rep, event: null, eventTimes: [], closing: false, lastCalled: false, flags: {},
    band: booking === 'band' ? Gen.genBandName(rng) : null,
    music: d.music || booking === 'band' || booking === 'dj' || booking === 'karaoke',
    d, cap: d.capacity, dirt: FLOORS[g.floor].dirt * (1 - d.tidy) * (g.forecast.weather === 'rain' || g.forecast.weather === 'storm' ? 1.7 : 1),
    lastAntic: -10, charm: 1, servers: 0, bouncer: null,
  };
  g.night = n;
  g.phase = 'night';

  // tiles nobody should loiter on
  const key = (x, y) => y * G.w + x;
  n.reserved.add(key(G.doorX, G.h - 1));
  if (G.h > 2) n.reserved.add(key(G.doorX, G.h - 2));
  for (const s of G.spots) n.reserved.add(key(s.x, s.y));
  for (const f of G.funs) for (const t of f.tiles) n.reserved.add(key(t.x, t.y));
  for (const w of G.wcs) n.reserved.add(key(w.tile.x, w.tile.y));

  // staff
  for (const bar of G.bars) bar.tenders = [];
  const lanes = [];
  const maxL = Math.max(0, ...G.bars.map((b) => b.lanes.length));
  for (let i = 0; i < maxL; i++) for (const bar of G.bars) if (bar.lanes[i]) lanes.push({ bar, lane: bar.lanes[i] });
  const tenders = g.staff.filter((s) => s.role === 'bartender').sort((a, b) => (a.owner ? 1 : 0) - (b.owner ? 1 : 0));
  let charmSum = 0, charmN = 0;
  tenders.forEach((st, i) => {
    const slot = lanes[i];
    if (!slot) return;
    const a = staffActor(n, st, slot.lane.x, slot.lane.y);
    a.bar = slot.bar; a.dir = slot.bar.counters[0].dir; a.speed = 3.2;
    slot.bar.tenders.push(a);
    charmSum += st.charm; charmN++;
  });
  for (const bar of G.bars) bar.staffed = bar.tenders.length > 0;
  for (const st of g.staff) {
    if (st.role === 'bartender') continue;
    let tile = randomFloorTile(g, n);
    if (st.role === 'bouncer') {
      const opts = [[G.doorX - 1, G.h - 1], [G.doorX + 1, G.h - 1]].filter(([x, y]) => G.free(x, y) && G.nearReach(x, y));
      tile = opts.length ? { x: opts[0][0], y: opts[0][1] } : { x: G.doorX + 1, y: G.h };
    }
    if (!tile) tile = { x: G.doorX, y: G.h - 1 };
    const a = staffActor(n, st, tile.x, tile.y);
    a.post = tile; a.speed = 2.3 * (0.8 + st.speed * 0.1);
    if (st.role === 'server') { n.servers++; charmSum += st.charm; charmN++; }
    if (st.role === 'bouncer') { n.bouncer = a; a.dir = 1; n.standing.add(key(tile.x, tile.y)); }
  }
  n.charm = (charmN ? 0.8 + (charmSum / charmN) * 0.1 : 1) * (g.flags.catSec ? 1.05 : 1);

  // regulars who feel like coming tonight
  for (const reg of g.regulars) {
    if (rng.chance(0.62)) n.queue.push({ at: rng.float(3, 105), tmpl: reg, reg, group: null });
  }

  // choice events
  const nEvents = (g.day === 1 ? 1 : 1 + (rng.chance(0.6) ? 1 : 0)) + (g.tier >= 2 && rng.chance(0.4) ? 1 : 0);
  const slots = rng.shuffle([28, 55, 82, 108, 132]).slice(0, nEvents).sort((a, b) => a - b);
  n.eventTimes = slots.map((s) => s + rng.float(-8, 8));

  const fc = WEATHER[g.forecast.weather];
  log(g, `Doors open at ${g.barName}. ${fc.text}`, 'info');
  if (n.band) log(g, `Tonight, live on your tiny stage: ${n.band}.`, 'good');
  if (booking === 'happy') log(g, 'Happy Hour until 10 PM: drinks 30% off.', 'info');
  return n;
}

function staffActor(n, st, tx, ty) {
  const a = { id: n.nextId++, isStaff: true, st, role: st.role, name: st.name, look: st.look, x: tx + 0.5, y: ty + 0.5,
    dir: 1, walk: 0, path: null, state: 'idle', t: 0, speed: 2.4, order: null, carry: null };
  n.staff.push(a);
  return a;
}

function randomFloorTile(g, n) {
  const G = n.G;
  const opts = [];
  for (let y = 0; y < G.h; y++) {
    for (let x = 0; x < G.w; x++) {
      const k = y * G.w + x;
      if (G.reach[k] && !n.reserved.has(k) && !n.standing.has(k)) opts.push({ x, y });
    }
  }
  return opts.length ? g.rng.pick(opts) : null;
}

// ───────────────────────── night: helpers ─────────────────────────

export function log(g, text, kind = 'info') {
  const n = g.night;
  if (!n) return;
  n.log.push({ t: n.t, text, kind });
  if (n.log.length > 250) n.log.shift();
}

function float(n, x, y, text, color = '#ffe36a') {
  n.floats.push({ x, y, text, color, t: 0 });
}

function bump(p, d) {
  p.bias += d;
  p.mood = clamp(p.mood + d, 0, 100);
}

/** Remember what a guest is unhappy about, so the summary can say why. One-off
 *  annoyances add up; standing ones (no seat, the smell) count at their worst. */
function gripe(p, key, amt, standing = false) {
  if (!(amt > 0)) return;
  const gr = p.gr || (p.gr = {});
  gr[key] = standing ? Math.max(gr[key] || 0, amt) : (gr[key] || 0) + amt;
}

function addRep(g, d) {
  g.rep = clamp(g.rep + d, 0, 100);
}

function grimeAt(g, x, y, amt, r = 0) {
  const { w, h, grime } = g.room;
  for (let yy = Math.floor(y - r); yy <= Math.floor(y + r); yy++) {
    for (let xx = Math.floor(x - r); xx <= Math.floor(x + r); xx++) {
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      grime[yy * w + xx] = clamp(grime[yy * w + xx] + amt, 0, 1);
    }
  }
}

function decal(n, x, y, type, r = 0.3) {
  n.decals.push({ x, y, type, r, seed: n.decals.length * 7 + 3, t: n.t });
  if (n.decals.length > 70) n.decals.shift();
}

function priceNow(g, id) {
  const n = g.night;
  let p = g.prices[id];
  if (n.booking === 'happy' && n.t < 60) p *= 0.7;
  if (n.flags.half) p *= 0.5;
  return Math.max(1, Math.round(p));
}

function willing(g, p, id) {
  return DRINKS[id].base * p.wealth * TIERS[g.tier].will * (1 + g.night.d.vibe / 300);
}

function setPath(G, a, tx, ty) {
  a.path = findPath(G, Math.floor(a.x), Math.floor(a.y), tx, ty);
  return !!a.path;
}

function walk(g, a, dt) {
  if (!a.path || !a.path.length) return true;
  const [tx, ty] = a.path[0];
  const cx = tx + 0.5, cy = ty + 0.5;
  const dx = cx - a.x, dy = cy - a.y;
  const d = Math.hypot(dx, dy);
  const s = a.speed * dt;
  if (d > 1e-6) a.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
  a.walk += s;
  if (d <= s) {
    a.x = cx; a.y = cy;
    a.path.shift();
    if (a.isPatron) tread(g, a, tx, ty);
    return a.path.length === 0;
  }
  a.x += (dx / d) * s; a.y += (dy / d) * s;
  return false;
}

function tread(g, p, x, y) {
  const { w, h, grime } = g.room;
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const n = g.night;
  let amt = 0.003 * n.dirt;
  if (p.arch === 'slime') {
    amt += 0.02;
    if (g.rng.chance(0.25)) decal(n, x + 0.5, y + 0.5, 'slime', 0.28);
  }
  grime[y * w + x] = Math.min(1, grime[y * w + x] + amt);
}

const insideList = (n) => n.patrons.filter((p) => p.inside && !p.gone);

// ───────────────────────── night: arrivals ─────────────────────────

function spawnGroup(g) {
  const n = g.night, rng = g.rng;
  const r = rng.next();
  const size = r < 0.55 ? 1 : r < 0.85 ? 2 : r < 0.97 ? 3 : 4;
  const archId = Gen.pickArch(rng, g.tier, n.mod.arch);
  const group = size > 1 ? { id: n.nextId++, size, table: null } : null;
  const fromLeft = rng.chance(0.5);
  for (let i = 0; i < size; i++) {
    // friends are usually, but not always, the same sort of creature
    const id = i === 0 || rng.chance(0.65) ? archId : Gen.pickArch(rng, g.tier, n.mod.arch);
    n.queue.push({ at: n.t + i * 0.7, tmpl: Gen.genPatron(rng, id), group, opts: { fromLeft } });
  }
  return size;
}

const NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

function spawnPatron(g, q) {
  const n = g.night, G = n.G, rng = g.rng;
  const tmpl = q.tmpl, a = ARCH[tmpl.arch], o = q.opts || {};
  const fromLeft = o.fromLeft ?? rng.chance(0.5);
  const sx = fromLeft ? -PAD : G.w + PAD - 1;
  const sy = G.h + (rng.chance(0.5) ? 0 : 1);
  // two Glorbos in one room is one Glorbo too many: a walk-in who shares a
  // name with a regular, or with someone already here, gets a numeral
  let name = tmpl.name;
  if (!q.reg) {
    const taken = (nm) => g.regulars.some((r) => r.name === nm) || n.patrons.some((o) => o.name === nm);
    if (taken(name)) {
      let k = 2;
      while (k < NUMERALS.length - 1 && taken(`${name} ${NUMERALS[k]}`)) k++;
      name = `${name} ${NUMERALS[k]}`;
    }
  }
  const p = {
    id: n.nextId++, isPatron: true, arch: tmpl.arch, name, look: tmpl.look, bio: tmpl.bio, reg: q.reg || null,
    x: sx + 0.5, y: sy + 0.5, dir: fromLeft ? 0 : 2, walk: 0, path: null,
    state: 'arrive', t: 0, delay: 0,
    mood: clamp(56 + rng.float(-8, 8) + n.mod.mood, 5, 95), bias: 0,
    wealth: tmpl.wealth,
    budget: Math.round(tmpl.wealth * rng.float(16, 34) * TIERS[g.tier].will * n.mod.budget * (o.budget || 1)),
    want: rng.int(a.drinks[0], a.drinks[1]), had: 0, spent: 0, wait: 0, patience: a.patience * rng.float(0.85, 1.2),
    seat: null, spot: null, stand: null, sitting: false, hidden: false,
    drink: null, left: 0, drinkTime: 1, wantDrink: null, order: null,
    wc: rng.float(0, 0.3), group: q.group || null, fun: null, funs: 0,
    speed: (a.big ? 1.8 : 2.3) * (g.problems.sticky ? 0.8 : 1) * rng.float(0.9, 1.1),
    rowdy: a.rowdy, inside: false, gone: false, settled: false, emote: null, emoteT: 0, why: null,
    exit: rng.chance(0.5) ? -PAD : G.w + PAD - 1,
  };
  p.path = findPath(G, sx, sy, G.doorX, G.h);
  n.patrons.push(p);
  return p;
}

function emote(p, e, t = 2.5) { p.emote = e; p.emoteT = t; }

function walkOff(g, p) {
  const G = g.night.G;
  p.state = 'leave';
  p.sitting = false;
  if (!setPath(G, p, p.exit, G.h + 1)) p.gone = true;
}

function tryEnter(g, p) {
  const n = g.night, G = n.G, rng = g.rng;
  if (n.t > LAST_CALL || n.closing) return walkOff(g, p);
  if (n.bouncer && p.rowdy > 0.5 && rng.chance(0.15 + n.bouncer.st.grit * 0.11)) {
    n.stats.turned++;
    emote(p, 'angry');
    if (rng.chance(0.5)) log(g, `${n.bouncer.name} takes one look at ${p.name} and points down the street.`, 'info');
    return walkOff(g, p);
  }
  const inside = insideList(n).length;
  if (inside >= n.cap) {
    n.stats.full++;
    emote(p, 'sad');
    if (n.stats.full === 1 || n.stats.full % 6 === 0) log(g, `${p.name} peeks in, sees a wall of backs, and keeps walking. You are full.`, 'bad');
    return walkOff(g, p);
  }
  p.inside = true;
  n.stats.guests++;
  n.stats.peak = Math.max(n.stats.peak, inside + 1);
  p.path = [[G.doorX, G.h - 1]];
  p.state = 'enter';
  if (p.reg && rng.chance(0.5)) log(g, `${p.name} is here. ${rng.pick(['The usual stool creaks in anticipation.', 'Same time as always.', 'They nod at you like a co-conspirator.', 'A regular, being regular.'])}`, 'info');
}

function chooseSeat(g, p) {
  const n = g.night, G = n.G, rng = g.rng;
  const free = G.seats.filter((s) => !s.by);
  if (!free.length) return null;
  if (p.group && p.group.table != null) {
    const s = free.find((f) => f.group === p.group.table && f.kind !== 'bar');
    if (s) return s;
  }
  const grouped = p.group && p.group.size > 1;
  let best = null, bestScore = -1e9;
  for (const s of free) {
    let score = rng.float(0, 4) + s.comfort * 0.5;
    if (s.kind === 'bar') score += s.bar.staffed ? (grouped ? 4 : 10) : 1;
    else if (s.kind === 'solo') score += 2;
    else {
      score += grouped ? 10 : 5;
      if (grouped) {
        const open = free.filter((f) => f.group === s.group).length;
        if (open >= p.group.size) score += 5;
      }
    }
    if (score > bestScore) { bestScore = score; best = s; }
  }
  if (best && grouped && best.kind !== 'bar' && best.kind !== 'solo') p.group.table = best.group;
  return best;
}

function findSeat(g, p) {
  const n = g.night, G = n.G;
  const seat = chooseSeat(g, p);
  if (seat && setPath(G, p, seat.x, seat.y)) {
    seat.by = p.id; p.seat = seat; p.state = 'toSeat';
    return;
  }
  const tile = randomFloorTile(g, n);
  if (tile && setPath(G, p, tile.x, tile.y)) {
    p.stand = tile; n.standing.add(tile.y * G.w + tile.x); p.state = 'toSeat';
    return;
  }
  bump(p, -10); gripe(p, 'seat', 10);
  leave(g, p, 'full');
}

// ───────────────────────── night: patron brain ─────────────────────────

function chooseDrink(g, p) {
  const n = g.night, a = ARCH[p.arch];
  const ids = DRINK_IDS.filter((id) => g.menu[id] && g.stock[id] > 0 && priceNow(g, id) <= p.budget);
  return g.rng.weighted(ids, (id) => {
    const d = DRINKS[id];
    const r = priceNow(g, id) / willing(g, p, id);
    const pf = r <= 1 ? 1 + (1 - r) * 0.6 : Math.max(0, 1 - (r - 1) * 2.5);
    let w = a.prefs[d.kind] * pf * (n.mod.kind[d.kind] || 1);
    if (p.reg && p.reg.fav === id) w *= 3;
    return w;
  });
}

function decide(g, p) {
  const n = g.night, G = n.G, rng = g.rng;
  if (p.mood < 18) return leave(g, p, 'angry');
  if (p.wc > 0.75) return goWC(g, p);
  if (n.t > LAST_CALL || n.closing) return leave(g, p, 'closing');
  if (p.had >= p.want) return leave(g, p, 'done');
  if (p.had >= 1 && p.funs < 2 && rng.chance(0.32) && startFun(g, p)) return;

  const drink = chooseDrink(g, p);
  if (!drink) {
    if (p.had === 0) {
      bump(p, -12);
      const anyStock = DRINK_IDS.some((id) => g.menu[id] && g.stock[id] > 0);
      gripe(p, anyStock ? 'price' : 'stock', 12);
      p.why = anyStock ? 'Nothing on the menu they wanted at that price.' : 'You had nothing to sell them.';
      if (!anyStock && !n.flags.dryLogged) { n.flags.dryLogged = true; log(g, 'You are completely out of drinks. People are staring at the empty shelves.', 'bad'); }
    }
    return leave(g, p, p.had ? 'done' : 'nothing');
  }
  p.wantDrink = drink;
  if (p.seat && p.seat.kind === 'bar' && p.seat.bar.staffed) return placeOrder(g, p, p.seat.bar, p.seat.ci, false);
  const bars = G.bars.filter((b) => b.staffed);
  if (!bars.length) return leave(g, p, 'nothing');
  // Table service, but only while the servers can keep up: with their hands
  // full, a seated guest walks up to the bar like anyone else.
  if (p.seat && n.servers > 0 && n.orders.filter((o) => o.remote).length < n.servers * 2) {
    const bar = bars.reduce((a, b) => (queueLen(n, a) <= queueLen(n, b) ? a : b));
    return placeOrder(g, p, bar, -1, true);
  }
  // walk up to the bar
  let best = null, bd = 1e9;
  for (const s of G.spots) {
    if (s.by || !s.bar.staffed) continue;
    const d = Math.abs(s.x + 0.5 - p.x) + Math.abs(s.y + 0.5 - p.y) + (s.back ? 1.5 : 0);
    if (d < bd) { bd = d; best = s; }
  }
  if (best && setPath(G, p, best.x, best.y)) {
    best.by = p.id; p.spot = best; p.sitting = false; p.state = 'toBar';
    return;
  }
  // bar is mobbed: hover and try again
  p.wait += 1.5;
  if (p.wait > p.patience) return giveUp(g, p);
  p.state = 'think'; p.t = 0; p.delay = 1.5;
  emote(p, 'order', 1.5);
}

const queueLen = (n, bar) => n.orders.filter((o) => o.bar === bar && o.state === 'queued').length;

function placeOrder(g, p, bar, ci, remote) {
  const n = g.night;
  const o = { id: n.nextId++, p, drink: p.wantDrink, bar, ci, remote, state: 'queued', t: n.t, bt: null, sv: null };
  n.orders.push(o);
  p.order = o; p.state = 'wait';
  emote(p, 'order', 60);
}

function cancelOrder(g, p) {
  const o = p.order;
  if (!o) return;
  o.state = 'cancelled';
  const n = g.night;
  const i = n.orders.indexOf(o);
  if (i >= 0) n.orders.splice(i, 1);
  p.order = null;
}

function giveUp(g, p) {
  const n = g.night;
  cancelOrder(g, p);
  bump(p, -14); gripe(p, 'wait', 14);
  emote(p, 'angry');
  if (p.had === 0) {
    n.stats.walked++;
    p.why = 'Waited too long for a drink and walked out.';
    if (n.stats.walked === 1 || n.stats.walked % 5 === 0) log(g, `${p.name} gives up waiting and leaves dry. You need faster hands behind the bar.`, 'bad');
  }
  leave(g, p, 'waited');
}

function releaseSpot(p) {
  if (p.spot) { p.spot.by = null; p.spot = null; }
}

function goBack(g, p) {
  const n = g.night, G = n.G;
  if (p.seat) {
    if (setPath(G, p, p.seat.x, p.seat.y)) { p.state = 'toSeat'; return; }
  } else if (p.stand) {
    if (setPath(G, p, p.stand.x, p.stand.y)) { p.state = 'toSeat'; return; }
  }
  if (p.seat) { p.seat.by = null; p.seat = null; }
  findSeat(g, p);
}

function serve(g, o) {
  const n = g.night, p = o.p, rng = g.rng;
  const i = n.orders.indexOf(o);
  if (i >= 0) n.orders.splice(i, 1);
  o.state = 'done';
  p.order = null;
  const d = DRINKS[o.drink];
  const price = priceNow(g, o.drink);
  g.cash += price; n.stats.revenue += price; n.stats.drinks++;
  n.stats.byDrink[o.drink] = (n.stats.byDrink[o.drink] || 0) + 1;
  if (p.had === 0) n.stats.served++;
  p.spent += price; p.budget -= price; p.had++;
  p.drink = o.drink; p.left = 1;
  p.drinkTime = d.time * rng.float(0.8, 1.25) * (ARCH[p.arch].big ? 0.6 : 1);
  p.wc += 0.28;
  const w = p.wait;
  bump(p, w < 6 ? 5 : w < 14 ? 1 : -Math.min(18, (w - 14) * 0.9));
  if (w >= 14) gripe(p, 'wait', Math.min(18, (w - 14) * 0.9) + 3);
  const r = price / willing(g, p, o.drink);
  if (r < 0.8) bump(p, 3);
  else if (r > 1.05) { bump(p, -Math.min(15, (r - 1) * 35)); gripe(p, 'price', Math.min(15, (r - 1) * 35)); }
  p.wait = 0;
  p.emote = null;
  float(n, p.x, p.y, `+$${price}`);
  if (p.spot) {
    releaseSpot(p);
    goBack(g, p);
  } else {
    p.state = 'drink';
  }
}

function finishDrink(g, p) {
  const n = g.night, rng = g.rng;
  p.drink = null;
  if (p.arch === 'skeleton' && rng.chance(0.5)) {
    grimeAt(g, p.x, p.y, 0.1);
    decal(n, p.x + rng.float(-0.2, 0.2), p.y + rng.float(-0.2, 0.2), 'puddle', 0.22);
  }
  p.state = 'think'; p.t = 0; p.delay = rng.float(1, 3.5);
}

function startFun(g, p) {
  const n = g.night, G = n.G, rng = g.rng;
  const opts = G.funs.filter((f) => {
    const fn = f.def.fun;
    if (f.users.length >= Math.min(fn.users, f.tiles.length)) return false;
    if (fn.on && !n.music) return false;
    if (fn.fee > p.budget) return false;
    if (fn.atm && p.budget > 12) return false;
    if (f.def.id === 'jukebox' && g.flags.jukeDeal === 'partner') return true;
    return true;
  });
  if (!opts.length) return false;
  const f = rng.pick(opts);
  const used = f.users.map((u) => u.tile);
  const tile = f.tiles.find((t) => !used.includes(t));
  if (!tile || !setPath(G, p, tile.x, tile.y)) return false;
  const u = { p, tile };
  f.users.push(u);
  p.fun = { f, tile, u };
  p.sitting = false; p.state = 'toFun';
  return true;
}

function endFun(g, p) {
  const n = g.night;
  const { f, u } = p.fun;
  const fn = f.def.fun;
  const i = f.users.indexOf(u);
  if (i >= 0) f.users.splice(i, 1);
  let fee = fn.fee;
  if (f.def.id === 'jukebox' && g.flags.jukeDeal === 'partner') fee = 0;
  if (fee) {
    g.cash += fee; n.stats.fees += fee; p.budget -= fee;
    float(n, p.x, p.y, `+$${fee}`, '#9be36b');
  }
  if (fn.atm) p.budget += fn.atm;
  if (fn.rep) addRep(g, fn.rep);
  bump(p, fn.mood);
  p.fun = null; p.funs++;
  goBack(g, p);
}

function goWC(g, p) {
  const n = g.night, G = n.G;
  p.wc = 0;
  if (!G.wcs.length) {
    bump(p, -8); gripe(p, 'wc', 8);
    if (!n.flags.noWcLogged) { n.flags.noWcLogged = true; log(g, 'With no restroom, patrons are "stepping out to the alley". The alley is filing a complaint.', 'bad'); }
    p.state = 'think'; p.t = 0; p.delay = 1;
    return;
  }
  const wc = G.wcs.reduce((a, b) => (a.users <= b.users ? a : b));
  if (!setPath(G, p, wc.tile.x, wc.tile.y)) { p.state = 'think'; p.t = 0; p.delay = 1; return; }
  wc.users++;
  p.wcAt = wc; p.sitting = false; p.state = 'toWC';
}

function leave(g, p, why) {
  if (p.state === 'leave' || p.gone) return;
  const n = g.night, G = n.G;
  cancelOrder(g, p);
  releaseSpot(p);
  if (p.seat) { p.seat.by = null; p.seat = null; }
  if (p.stand) { n.standing.delete(p.stand.y * G.w + p.stand.x); p.stand = null; }
  if (p.fun) { const i = p.fun.f.users.indexOf(p.fun.u); if (i >= 0) p.fun.f.users.splice(i, 1); p.fun = null; }
  if (p.wcAt) { p.wcAt.users = Math.max(0, p.wcAt.users - 1); p.wcAt = null; }
  p.sitting = false; p.hidden = false; p.drink = null;
  if (p.inside && !p.settled) settle(g, p, why);
  p.state = 'leave';
  if (!setPath(G, p, p.exit, G.h + (p.id % 2))) p.gone = true;
}

function settle(g, p, why) {
  const n = g.night, a = ARCH[p.arch], rng = g.rng;
  p.settled = true;
  if (p.spent > 0 && p.mood > 50) {
    const tip = Math.round(p.spent * (0.05 + ((p.mood - 50) / 50) * 0.3) * a.tip * n.charm);
    if (tip > 0) { g.cash += tip; n.stats.tips += tip; float(n, p.x, p.y, `tip $${tip}`, '#7dffb0'); }
  }
  // The bar a guest holds you to rises with your reputation, but word of a
  // good night travels a little further than word of a bad one.
  const thr = 38 + g.rep * 0.28;
  let d = ((p.mood - thr) / 50) * 0.5 * (a.repMult || 1);
  if (d > 0) d *= 1.2;
  if (p.had === 0 && why !== 'closing') d = Math.min(d, -0.15);
  addRep(g, d);
  n.stats.moodSum += p.mood; n.stats.moodN++;
  if (p.gr && p.mood < 62) {
    let top = null, worst = 4.4;
    for (const k in p.gr) if (p.gr[k] > worst) { worst = p.gr[k]; top = k; }
    if (top) n.stats.gripes[top] = (n.stats.gripes[top] || 0) + 1;
  }
  if (p.mood >= 72) emote(p, 'love', 3);
  else if (p.mood < 35) emote(p, 'angry', 3);

  if (p.reg) {
    p.reg.visits++;
    if (p.mood < 30) {
      p.reg.strikes++;
      if (p.reg.strikes >= 2) {
        const i = g.regulars.indexOf(p.reg);
        if (i >= 0) g.regulars.splice(i, 1);
        n.stats.lostRegulars.push(p.name);
        log(g, `${p.name} says they are "taking a break from this place". You have lost a regular.`, 'bad');
      }
    } else if (p.mood > 60) p.reg.strikes = 0;
  } else if (p.mood > 78 && p.had >= 2 && g.regulars.length < 4 + g.tier * 3 && rng.chance(0.3)) {
    const fav = DRINK_IDS.includes(p.lastDrink) ? p.lastDrink : 'swill';
    g.regulars.push({ arch: p.arch, name: p.name, look: p.look, wealth: p.wealth, bio: p.bio, fav, visits: 1, strikes: 0 });
    n.stats.newRegulars.push(p.name);
    log(g, `${p.name} has decided they are a regular now. Nobody asked. Welcome.`, 'good');
  }
}

function patronTick(g, n, p, dt) {
  p.t += dt;
  if (p.emoteT > 0) { p.emoteT -= dt; if (p.emoteT <= 0) p.emote = null; }
  switch (p.state) {
    case 'arrive':
      if (walk(g, p, dt)) tryEnter(g, p);
      break;
    case 'enter':
      if (walk(g, p, dt)) findSeat(g, p);
      break;
    case 'toSeat':
      if (walk(g, p, dt)) {
        if (p.seat) { p.sitting = true; p.dir = p.seat.dir; } else p.dir = 1;
        p.state = p.drink ? 'drink' : 'think';
        p.t = 0; p.delay = g.rng.float(0.5, 2);
      }
      break;
    case 'think':
      if (p.t >= p.delay) decide(g, p);
      break;
    case 'toBar':
      if (walk(g, p, dt)) { p.dir = p.spot.dir; placeOrder(g, p, p.spot.bar, p.spot.ci, false); }
      break;
    case 'wait':
      p.wait += dt;
      if (p.wait > p.patience) giveUp(g, p);
      break;
    case 'drink':
      p.lastDrink = p.drink;
      p.left -= dt / p.drinkTime;
      if (p.left <= 0) finishDrink(g, p);
      break;
    case 'toFun':
      if (walk(g, p, dt)) { p.state = 'fun'; p.t = 0; p.dir = p.fun.tile.dir; }
      break;
    case 'fun':
      if (p.t >= p.fun.f.def.fun.time) endFun(g, p);
      break;
    case 'toWC':
      if (walk(g, p, dt)) { p.state = 'wc'; p.t = 0; p.hidden = true; }
      break;
    case 'wc':
      if (p.t >= 4) {
        const q = p.wcAt.def.wc;
        const a = ARCH[p.arch];
        bump(p, q < 0 ? (a.grime > 0.5 ? 2 : -6) : q > 0 ? 4 : 0);
        if (q < 0 && a.grime <= 0.5) gripe(p, 'wc', 6);
        p.wcAt.users = Math.max(0, p.wcAt.users - 1);
        p.wcAt = null; p.hidden = false;
        goBack(g, p);
      }
      break;
    case 'leave':
      if (walk(g, p, dt)) p.gone = true;
      break;
    default:
      break;
  }
}

// ───────────────────────── night: staff ─────────────────────────

function bartenderTick(g, n, b, dt) {
  switch (b.state) {
    case 'idle': {
      if (b.away > 0) { b.away -= dt; return; }
      const o = n.orders.find((q) => q.state === 'queued' && q.bar === b.bar);
      if (!o) return;
      o.state = 'making'; o.bt = b; b.order = o;
      const cs = b.bar.counters;
      let ci = o.ci;
      if (ci < 0) {
        let bd = 1e9;
        cs.forEach((c, i) => { const d = Math.abs(c.lx + 0.5 - b.x) + Math.abs(c.ly + 0.5 - b.y); if (d < bd) { bd = d; ci = i; } });
        o.ci2 = ci;
      }
      b.tx = cs[ci].lx + 0.5; b.ty = cs[ci].ly + 0.5;
      b.state = 'move';
      break;
    }
    case 'move': {
      const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), s = b.speed * dt;
      b.walk += s;
      if (d <= s) {
        b.x = b.tx; b.y = b.ty;
        b.dir = b.bar.counters[0].dir;
        b.state = 'make';
        const dk = DRINKS[b.order.drink];
        b.t = MAKE_TIME[dk.glass] / (speedMult(b.st.speed) * b.bar.def.speed);
        b.t0 = b.t;
      } else { b.x += (dx / d) * s; b.y += (dy / d) * s; }
      break;
    }
    case 'make': {
      b.t -= dt;
      if (b.t > 0) return;
      const o = b.order;
      b.order = null; b.state = 'idle';
      if (o.state === 'cancelled') return;
      if (g.stock[o.drink] <= 0) {
        const i = n.orders.indexOf(o);
        if (i >= 0) n.orders.splice(i, 1);
        const p = o.p;
        p.order = null; bump(p, -5); gripe(p, 'stock', 5); emote(p, 'sad');
        if (!n.stats.outOf[o.drink]) { n.stats.outOf[o.drink] = true; log(g, `You have run out of ${DRINKS[o.drink].name}.`, 'bad'); }
        if (p.spot) { p.state = 'think'; p.t = 0; p.delay = 0.8; releaseSpot(p); goBackThink(g, p); } else { p.state = 'think'; p.t = 0; p.delay = 0.8; }
        return;
      }
      g.stock[o.drink]--;
      if (o.remote) {
        o.state = 'ready'; o.readyAt = n.t;
        const c = b.bar.counters[o.ci2 ?? 0];
        o.cx = c.x; o.cy = c.y;
      } else serve(g, o);
      break;
    }
    default:
      break;
  }
}

/** A patron at a standing spot whose drink ran out: step aside, then rethink. */
function goBackThink(g, p) {
  goBack(g, p);
}

function serverTick(g, n, s, dt) {
  const G = n.G;
  switch (s.state) {
    case 'idle': {
      const o = n.orders.find((q) => q.state === 'ready' && !q.sv);
      if (!o) {
        if (s.post && (Math.floor(s.x) !== s.post.x || Math.floor(s.y) !== s.post.y) && setPath(G, s, s.post.x, s.post.y)) s.state = 'home';
        return;
      }
      const c = o.bar.counters[o.ci2 ?? 0];
      const path = findPath(G, Math.floor(s.x), Math.floor(s.y), c.fx, c.fy);
      if (!path) { serve(g, o); return; } // can't reach the bar: the drink teleports. It's that kind of bar.
      if (path.length && !G.free(c.fx, c.fy)) path.pop();
      o.sv = s; s.order = o; s.path = path; s.state = 'pickup';
      break;
    }
    case 'home':
      if (walk(g, s, dt)) s.state = 'idle';
      else if (n.orders.some((q) => q.state === 'ready' && !q.sv)) { s.state = 'idle'; }
      break;
    case 'pickup':
      if (walk(g, s, dt)) {
        const o = s.order;
        if (o.state === 'cancelled') { s.order = null; s.state = 'idle'; return; }
        o.state = 'carried'; s.carry = o.drink;
        const p = o.p;
        const path = findPath(G, Math.floor(s.x), Math.floor(s.y), Math.floor(p.x), Math.floor(p.y));
        if (!path) { s.carry = null; s.order = null; s.state = 'idle'; serve(g, o); return; }
        if (path.length) path.pop();
        s.path = path; s.state = 'deliver';
      }
      break;
    case 'deliver':
      if (walk(g, s, dt)) {
        const o = s.order;
        s.carry = null; s.order = null; s.state = 'idle';
        if (o.state !== 'cancelled' && !o.p.gone && o.p.state === 'wait') serve(g, o);
      }
      break;
    default:
      break;
  }
}

function janitorTick(g, n, j, dt) {
  const G = n.G, rng = g.rng, gr = g.room.grime;
  switch (j.state) {
    case 'idle': {
      j.t -= dt;
      if (j.t > 0) return;
      let best = null, bv = 0.12;
      for (let i = 0; i < 14; i++) {
        const x = rng.int(0, G.w - 1), y = rng.int(0, G.h - 1), k = y * G.w + x;
        if (!G.reach[k]) continue;
        if (gr[k] > bv) { bv = gr[k]; best = { x, y }; }
      }
      if (best && setPath(G, j, best.x, best.y)) { j.state = 'go'; j.target = best; } else j.t = 2;
      break;
    }
    case 'go':
      if (walk(g, j, dt)) {
        j.state = 'scrub';
        j.t = 2.4 / (speedMult(j.st.speed) * (n.d.mop ? 1.3 : 1));
      }
      break;
    case 'scrub':
      j.t -= dt;
      if (j.t <= 0) {
        const { x, y } = j.target;
        grimeAt(g, x, y, -0.35);
        grimeAt(g, x, y, -0.07, 1);
        n.decals = n.decals.filter((d) => d.type === 'frog' || Math.hypot(d.x - x - 0.5, d.y - y - 0.5) > 1.1);
        j.state = 'idle'; j.t = 0.3;
      }
      break;
    default:
      break;
  }
}

function bouncerTick(g, n, b, dt) {
  const G = n.G;
  switch (b.state) {
    case 'idle': {
      const br = n.brawls.find((q) => !q.bouncer && !q.hero);
      if (!br) return;
      const path = findPath(G, Math.floor(b.x), Math.floor(b.y), Math.floor(br.x), Math.floor(br.y));
      if (!path) return;
      if (path.length) path.pop();
      br.bouncer = b; b.brawl = br; b.path = path; b.state = 'rush'; b.speedWas = b.speed; b.speed *= 1.5;
      break;
    }
    case 'rush':
      if (walk(g, b, dt) || !n.brawls.includes(b.brawl)) {
        const br = b.brawl;
        if (n.brawls.includes(br)) {
          br.stopped = true;
          br.dur = Math.min(br.dur, br.t + 1.6 / (0.6 + b.st.grit * 0.2));
          log(g, `${b.name} wades in and separates them${g.rng.chance(0.5) ? ' with one hand each' : ', sighing'}.`, 'good');
        }
        b.speed = b.speedWas; b.brawl = null;
        if (setPath(G, b, b.post.x, b.post.y)) b.state = 'home'; else b.state = 'idle';
      }
      break;
    case 'home':
      if (walk(g, b, dt)) { b.state = 'idle'; b.dir = 1; }
      break;
    default:
      break;
  }
}

function staffTick(g, n, s, dt) {
  if (s.role === 'bartender') bartenderTick(g, n, s, dt);
  else if (s.role === 'server') serverTick(g, n, s, dt);
  else if (s.role === 'janitor') janitorTick(g, n, s, dt);
  else if (s.role === 'bouncer') bouncerTick(g, n, s, dt);
}

// ───────────────────────── night: brawls & antics ─────────────────────────

const CALM = ['drink', 'think', 'wait'];

function startBrawl(g, a, b) {
  const n = g.night, rng = g.rng;
  for (const p of [a, b]) {
    cancelOrder(g, p); releaseSpot(p);
    p.sitting = false; p.drink = null; p.state = 'brawl';
    emote(p, 'angry', 20);
  }
  const br = { a, b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t: 0, dur: rng.float(7, 11), bouncer: null, hero: null, stopped: false };
  a.x = br.x - 0.22; a.y = br.y; b.x = br.x + 0.22; b.y = br.y;
  a.dir = 0; b.dir = 2;
  n.brawls.push(br);
  n.stats.brawls++;
  log(g, `${a.name} and ${b.name} are having ${rng.pick(['a disagreement. With furniture', 'words. The words are fists', 'a robust exchange of views and stools', 'what the police would call "an incident"'])}.`, 'bad');
  for (const p of insideList(n)) {
    if (p === a || p === b) continue;
    if (Math.hypot(p.x - br.x, p.y - br.y) < 3.5) {
      bump(p, ARCH[p.arch].likesBrawl ? 4 : -6);
      if (!ARCH[p.arch].likesBrawl) gripe(p, 'brawl', 6);
    }
  }
  const hero = insideList(n).find((p) => ARCH[p.arch].hero && p !== a && p !== b);
  if (hero && rng.chance(0.75)) {
    br.hero = hero; br.dur = 0.9;
    log(g, `${hero.name} sighs, puts down their drink, and ends the fight in 0.4 seconds. Then picks the drink back up.`, 'good');
    for (const p of insideList(n)) bump(p, 3);
  }
}

function endBrawl(g, br) {
  const n = g.night, rng = g.rng;
  const i = n.brawls.indexOf(br);
  if (i >= 0) n.brawls.splice(i, 1);
  if (!br.stopped && !br.hero && rng.chance(0.45)) {
    const dmg = Math.round(rng.int(10, 35) * (1 + g.tier * 0.6));
    n.stats.damages += dmg;
    log(g, `The fight burns itself out. A ${rng.pick(['stool', 'window', 'table leg', 'shelf', 'light fitting', 'load-bearing coaster'])} did not survive. ($${dmg} in repairs)`, 'bad');
  }
  grimeAt(g, br.x, br.y, 0.12, 1);
  decal(n, br.x, br.y, 'glass', 0.3);
  for (const p of [br.a, br.b]) {
    if (p.gone) continue;
    bump(p, -18);
    p.state = 'think';
    leave(g, p, 'ejected');
  }
}

function maybeBrawl(g, n) {
  if (n.brawls.length >= 2) return;
  const rng = g.rng;
  const cands = insideList(n).filter((p) => !p.hidden && CALM.includes(p.state));
  for (const p of cands) {
    const score = p.rowdy * (0.3 + p.had * 0.3) * (p.mood < 40 ? 2 : 1) * n.mod.rowdy;
    if (!rng.chance(score * 0.0035 * (n.bouncer ? 0.6 : 1))) continue;
    let q = null, bd = 3.6;
    for (const o of cands) {
      if (o === p) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bd) { bd = d; q = o; }
    }
    if (q) { startBrawl(g, p, q); return; }
  }
}

function forceBrawl(g) {
  const n = g.night;
  const cands = g.rng.shuffle(insideList(n).filter((p) => !p.hidden && CALM.includes(p.state)));
  if (cands.length >= 2) startBrawl(g, cands[0], cands[1]);
}

/** Start a fight on demand (tests and the debug console). Returns it, or null if nobody is free to brawl. */
export function debugBrawl(g) {
  const n = g.night;
  if (!n) return null;
  const had = n.brawls.length;
  forceBrawl(g);
  return n.brawls.length > had ? n.brawls[n.brawls.length - 1] : null;
}

const ANTICS = {
  wizard(g, n, p) {
    const rng = g.rng;
    const others = insideList(n).filter((q) => q !== p);
    const r = rng.next();
    if (r < 0.35) {
      const q = others.find((o) => o.drink && o.left < 0.6);
      if (!q) return null;
      q.left = 1; bump(q, 4);
      return [`${p.name} refills ${q.name}'s glass with a lazy wave. It is on the house, apparently. Which house is unclear.`, 'weird'];
    }
    if (r < 0.55) {
      const q = others.find((o) => o.drink);
      if (!q) return null;
      q.left = 0.01; bump(q, -5);
      decal(n, q.x + 0.2, q.y + 0.2, 'frog', 0.2);
      return [`${p.name} sneezes mid-incantation. ${q.name}'s drink is now a frog. The frog is unbothered.`, 'weird'];
    }
    if (r < 0.8) {
      grimeAt(g, p.x, p.y, -0.3, 1);
      return [`${p.name} mutters "oh, for heaven's sake" and magics the floor around them clean.`, 'weird'];
    }
    for (const q of others) bump(q, 1.5);
    return [`${p.name} makes the lights swirl like fireflies for a minute. Nobody asked. Everybody liked it.`, 'weird'];
  },
  ghost(g, n, p) {
    const q = insideList(n).find((o) => o !== p && o.drink && DRINKS[o.drink].kind === 'beer' && Math.hypot(o.x - p.x, o.y - p.y) < 3);
    if (!q) return null;
    bump(q, 3);
    return [`${p.name} chills ${q.name}'s beer by sighing near it. Best pint of the night.`, 'weird'];
  },
  cat(g, n, p) {
    if (!p.seat || p.seat.kind !== 'bar') return null;
    grimeAt(g, p.x, p.y, 0.08);
    decal(n, p.x + 0.25, p.y + 0.25, 'glass', 0.2);
    n.stats.damages += 2;
    return [`${p.name} makes eye contact with you and pushes a glass off the bar. ($2)`, 'weird'];
  },
  alien(g, n, p) {
    addRep(g, 0.06);
    float(n, p.x, p.y, '*flash*', '#bfe9ff');
    return [`${p.name} photographs ${g.rng.pick(['the ceiling stain', 'a coaster', 'the restroom door', 'a completely ordinary stool', 'you, without asking'])} from nine angles.`, 'weird'];
  },
  raccoons(g, n, p) {
    if (g.rng.chance(0.4) && g.stock.swill > 2) {
      g.stock.swill--;
      return [`A small hand emerges from ${p.name}'s coat, takes a beer from behind the bar, and withdraws. (−1 beer)`, 'weird'];
    }
    return [`${p.name}'s coat sneezes. Three times. In three different voices.`, 'weird'];
  },
  pigeon(g, n, p) {
    return [`${p.name} ${g.rng.pick(['pockets a coaster. Somewhere, a nest is being furnished', 'asks if you have "seen anything". You have not. This earns a slow nod', 'leaves a single french fry on the bar as a warning'])}.`, 'weird'];
  },
  dino(g, n, p) {
    for (const q of insideList(n)) if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 3) bump(q, 1);
    return [`${p.name} laughs so hard the glasses rattle${g.rng.chance(0.4) ? ' and one tail-swipes a chair across the room' : ''}.`, 'weird'];
  },
  clown(g, n, p) {
    for (const q of insideList(n)) if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 3) bump(q, 1.5);
    return [`${p.name} pulls a coin from behind someone's ear, then pays for a drink with it. *honk*`, 'weird'];
  },
  robot(g, n, p) {
    return [`${p.name} ${g.rng.pick(['attempts small talk about "the weather subroutine"', 'laughs exactly 2.0 seconds after every joke', 'has been "sipping" the same drink at a constant rate of 4ml/min'])}.`, 'weird'];
  },
  influencer(g, n, p) {
    const good = p.mood > 58;
    addRep(g, good ? 0.25 : -0.25);
    return [`${p.name} posts about the bar: ${good ? '"hidden gem!! 💎"' : '"would not recommend 😬"'}. (${good ? '+' : '−'}reputation)`, good ? 'good' : 'bad'];
  },
  vampire(g, n, p) {
    if (!hasItem(g, 'mirror')) return [`${p.name} asks whether the garnish contains garlic. Twice. Casually.`, 'weird'];
    return [`${p.name} checks their hair in the back-bar mirror for a full minute. Nothing checks back.`, 'weird'];
  },
  werewolf(g, n, p) {
    for (const q of insideList(n)) if (q !== p) bump(q, ARCH[q.arch].likesBrawl ? 1.5 : -1);
    return [`${p.name} howls at the ${g.rng.pick(['moon', 'jukebox', 'ceiling fan', 'disco ball'])}. Three patrons join in. One is not a werewolf.`, 'weird'];
  },
  timetraveler(g, n, p) {
    return [`${p.name} ${g.rng.pick(['thanks you for the drink they are about to order', 'warns a stranger not to take the 11:15 bus. There is no 11:15 bus. Yet', 'pays, then un-pays, then pays again. The till is confused'])}.`, 'weird'];
  },
  slime(g, n, p) {
    grimeAt(g, p.x, p.y, 0.05);
    return [`${p.name} absorbs a coaster, considers it, and returns it slightly cleaner.`, 'weird'];
  },
  skeleton(g, n, p) {
    return [`${p.name} ${g.rng.pick(['plays a quick xylophone solo on their own ribs', 'tells a joke that is, admittedly, humerus', 'drops a finger in their drink and fishes it out, unbothered'])}.`, 'weird'];
  },
  superhero(g, n, p) {
    return [`${p.name} is asked to open a stuck jar of olives. They do it with visible resentment.`, 'weird'];
  },
  celebrity(g, n, p) {
    addRep(g, 0.3);
    return [`${p.name} signs a coaster. It is now the most valuable thing in the building. (+reputation)`, 'good'];
  },
  suit(g, n, p) {
    return [`${p.name} ${g.rng.pick(['says "synergy" to a ghost, who leaves the conversation through a wall', 'tries to expense the jukebox', 'offers to "take this bar public". Nobody knows what that means'])}.`, 'weird'];
  },
  hipster(g, n, p) {
    return [`${p.name} ${g.rng.pick(['asks if the ice is "small batch"', 'takes a photo of their beer on film. Actual film', 'says the bar reminds them of a place you would not have heard of'])}.`, 'weird'];
  },
  punk(g, n, p) {
    grimeAt(g, p.x, p.y, 0.03);
    return [`${p.name} ${g.rng.pick(['carves a small anarchy symbol into the bar, then apologises', 'starts a one-person mosh pit', 'declares the jukebox "a tool of the system" and puts in another dollar'])}.`, 'weird'];
  },
  biker(g, n, p) {
    return [`${p.name} ${g.rng.pick(['shows someone a photo of their motorcycle. Then eleven more', 'arm-wrestles a stranger and they both seem to enjoy it', 'is knitting. Nobody is going to say anything'])}.`, 'weird'];
  },
  regular(g, n, p) {
    return [`${p.name} ${g.rng.pick(['tells the story about the time the bar flooded. It gets wetter every year', 'argues with the TV, which is off', 'declares this "the last one", for the third time', 'gives you unsolicited business advice. It is not terrible'])}.`, 'info'];
  },
};

function anticTick(g, n) {
  const rng = g.rng;
  if (n.t - n.lastAntic < 5) return;
  const pool = insideList(n).filter((p) => !p.hidden && (p.state === 'drink' || p.state === 'think'));
  if (!pool.length || !rng.chance(0.07 + pool.length * 0.006)) return;
  const p = rng.pick(pool);
  const fn = ANTICS[p.arch];
  if (!fn) return;
  const out = fn(g, n, p);
  if (!out) return;
  n.lastAntic = n.t;
  log(g, out[0], out[1]);
}

// ───────────────────────── night: events ─────────────────────────

// Event money is written for the dive-bar days and grows with the bar.
const eventScale = (g) => EVENT_TIER[g.tier];
const scaleMoney = (g, s) => (eventScale(g) === 1 ? s : String(s).replace(/\$(\d+)/g, (m, d) => '$' + Math.round(+d * eventScale(g))));

function makeApi(g) {
  const n = g.night, rng = g.rng;
  return {
    g, n, rng, mod: n.mod,
    cash(amt) { const v = Math.round(amt * eventScale(g)); g.cash += v; n.stats.eventCash += v; },
    rep(d) { addRep(g, d); },
    moodAll(d, filter) { for (const p of insideList(n)) if (!filter || filter(p)) bump(p, d); },
    grime(amt) { const gr = g.room.grime; for (let i = 0; i < gr.length; i++) gr[i] = clamp(gr[i] + amt, 0, 1); },
    clean(frac) { const gr = g.room.grime; for (let i = 0; i < gr.length; i++) gr[i] *= 1 - frac; },
    clean01() { return 1 - avgGrime(g); },
    avgMood() { const l = insideList(n); return l.length ? l.reduce((s, p) => s + p.mood, 0) / l.length : 50; },
    inside() { return insideList(n); },
    count(arch) { return insideList(n).filter((p) => p.arch === arch).length; },
    pickPatron() { const l = insideList(n); return l.length ? rng.pick(l) : null; },
    genPatron(arch) { return Gen.genPatron(rng, arch); },
    has(type) { return hasItem(g, type); },
    staff(role) { return n.staff.find((s) => s.role === role) || null; },
    stock(id, d) { g.stock[id] = Math.max(0, g.stock[id] + d); },
    stockOfKind(kind) { return DRINK_IDS.filter((id) => DRINKS[id].kind === kind).reduce((s, id) => s + g.stock[id], 0); },
    loseKind(kind, frac) {
      let lost = 0;
      for (const id of DRINK_IDS) {
        if (DRINKS[id].kind !== kind) continue;
        const k = Math.ceil(g.stock[id] * frac);
        g.stock[id] -= k; lost += k;
      }
      return lost;
    },
    frogs(k) { for (let i = 0; i < k; i++) { const t = randomFloorTile(g, n); if (t) decal(n, t.x + 0.5, t.y + 0.5, 'frog', 0.2); } },
    damage(amt) { n.stats.damages += Math.round(amt * eventScale(g)); },
    brawl() { forceBrawl(g); },
    spawn(arch, count, o = {}) {
      const group = count > 1 ? { id: n.nextId++, size: count, table: null } : null;
      for (let i = 0; i < count; i++) {
        const tmpl = Gen.genPatron(rng, arch);
        if (o.name && i === 0) tmpl.name = o.name;
        if (o.look === 'gator') tmpl.look = { kind: 'dino', variant: 'gator', skin: '#4a7a3a', shirt: '#2a2a35', flower: null, scale: 1.2 };
        n.queue.push({ at: n.t + 1.5 + i * 0.8, tmpl, group, opts: { budget: o.budget, fromLeft: true } });
      }
    },
    offerStaff(role, species, over = {}) {
      const c = Gen.genCandidate(rng, role, g.tier, species);
      Object.assign(c, over);
      g.pendingCands.push(c);
    },
    addRegular(arch, name) {
      const r = makeRegular(rng, arch, name);
      g.regulars.push(r);
      n.stats.newRegulars.push(r.name);
    },
  };
}

function fireEvent(g) {
  const n = g.night, rng = g.rng;
  const api = makeApi(g);
  const pool = EVENTS.filter((e) => (e.tier || 0) <= g.tier && (e.maxTier ?? 9) >= g.tier
    && g.day - (g.eventSeen[e.id] ?? -99) >= (e.cooldown ?? 5) && (!e.cond || e.cond(api)));
  const def = rng.weighted(pool, (e) => e.w);
  if (!def) return;
  const ctx = def.setup ? def.setup(api) : {};
  const choices = def.choices.filter((c) => !c.cond || c.cond(api));
  n.event = buildEvent(g, def, ctx, choices, api);
  g.eventSeen[def.id] = g.day;
}

function buildEvent(g, def, ctx, choices, api) {
  return {
    id: def.id, title: def.title, text: scaleMoney(g, def.text(ctx, api)), portrait: def.portrait,
    look: ctx.who ? ctx.who.look : ctx.a ? ctx.a.look : null,
    choices: choices.map((c) => ({ label: c.label, hint: scaleMoney(g, c.hint || ''), cost: Math.round((c.cost || 0) * eventScale(g)) })),
    result: null, _ctx: ctx, _choices: choices,
  };
}

export function resolveEvent(g, i) {
  const n = g.night;
  const ev = n && n.event;
  if (!ev || ev.result) return fail('No event');
  const c = ev._choices[i];
  if (!c) return fail('?');
  const cost = ev.choices[i].cost;
  if (cost && g.cash < cost) return fail('Not enough cash');
  if (cost) { g.cash -= cost; n.stats.eventCash -= cost; }
  ev.result = scaleMoney(g, c.run(makeApi(g), ev._ctx));
  ev.picked = i;
  log(g, `${ev.title}: ${ev.result}`, 'weird');
  return OK;
}

// ───────────────────────── night: the owner's hand ─────────────────────────
// The night mostly runs itself, but it is your bar: you can stand a round,
// wade into a fight, slide someone a free one, or show someone the door.

const openNight = (g) => (g.phase === 'night' && g.night && !g.night.closing && !g.night.event ? g.night : null);

export function roundCost(g) {
  const n = g.night;
  return n ? Math.max(5, Math.round(insideList(n).length * 2 * eventScale(g))) : 0;
}

/** Seconds until the next round can be bought (0 when ready). */
export function roundWait(g) {
  const n = g.night;
  return n ? Math.max(0, (n.roundAt || 0) - n.t) : 0;
}

export function buyRound(g) {
  const n = openNight(g);
  if (!n) return fail('The bar is not open');
  const inside = insideList(n).filter((p) => p.state !== 'brawl');
  if (inside.length < 2) return fail('Nobody here to treat');
  if (roundWait(g) > 0) return fail('They are still on the last one');
  const cost = roundCost(g);
  if (g.cash < cost) return fail('Not enough cash');
  g.cash -= cost; n.stats.eventCash -= cost; n.stats.rounds++;
  n.roundAt = n.t + 45;
  for (const p of inside) { bump(p, 8); emote(p, 'love', 2.2); if (p.state === 'wait') p.wait = Math.max(0, p.wait - 6); }
  const ow = n.staff.find((a) => a.st.owner);
  if (ow) float(n, ow.x, ow.y, `-$${cost}`, '#ff9c8a');
  log(g, g.rng.pick([
    `"This one is on the house!" The room cheers. Your wallet does not. (-$${cost})`,
    `You ring the bell and stand a round. For ninety seconds, everyone loves you. (-$${cost})`,
    `A round on the house. Someone starts a chant with your name in it, slightly wrong. (-$${cost})`,
  ]), 'good');
  return OK;
}

/** Step in personally. Quick, and nothing gets broken, but nobody is pouring while you do it. */
export function breakUp(g, br) {
  const n = openNight(g);
  if (!n || !n.brawls.includes(br)) return fail('No fight to stop');
  if (br.stopped || br.hero) return fail('Already being handled');
  br.stopped = true; br.owner = true;
  br.dur = Math.min(br.dur, br.t + 1.2);
  const ow = n.staff.find((a) => a.st.owner);
  if (ow) { ow.away = 5; float(n, ow.x, ow.y, 'OI!', '#ffb36a'); }
  for (const p of insideList(n)) if (p !== br.a && p !== br.b && Math.hypot(p.x - br.x, p.y - br.y) < 3.5) bump(p, 2);
  log(g, g.rng.pick([
    'You vault the bar, more or less, and get between them. "Not in my bar. Outside is right there."',
    'You wade in with the house voice. The fight remembers it has somewhere else to be.',
    'You separate them with a bar towel and a look. Nothing got broken, except the mood.',
  ]), 'good');
  return OK;
}

const compDrink = (g) => DRINK_IDS.filter((id) => g.menu[id] && g.stock[id] > 0).sort((a, b) => DRINKS[a].cost - DRINKS[b].cost)[0];

/** Can this guest be offered one on the house, and what would it be? */
export function compFor(g, p) {
  const n = openNight(g);
  if (!n || !p || p.gone || !p.inside || p.comped || p.state === 'leave' || p.state === 'brawl') return null;
  return compDrink(g) || null;
}

export function comp(g, p) {
  const id = compFor(g, p);
  if (!id) return fail(p && p.comped ? 'One freebie per guest' : 'Nothing to give them');
  g.stock[id]--;
  p.comped = true;
  bump(p, 12); emote(p, 'love', 3);
  if (p.state === 'wait') p.wait = Math.max(0, p.wait - 10);
  if (p.gr) for (const k of ['wait', 'price', 'stock']) if (p.gr[k]) p.gr[k] *= 0.4;
  float(g.night, p.x, p.y, 'on the house', '#ffd27a');
  log(g, `You slide ${p.name} a ${DRINKS[id].name} on the house. ${g.rng.pick(['Grudges are suspended.', 'They decide you are all right.', 'It is received like a peace treaty.', 'They raise it at you across the room.'])}`, 'good');
  return OK;
}

export function eject(g, p) {
  const n = openNight(g);
  if (!n || !p || p.gone || !p.inside || p.state === 'leave') return fail('They are already gone');
  if (p.state === 'brawl') return fail('Break up the fight first');
  const trouble = p.mood < 35 || (p.rowdy > 0.5 && p.had >= 2);
  bump(p, n.bouncer ? -10 : -16);
  for (const q of insideList(n)) {
    if (q === p || Math.hypot(q.x - p.x, q.y - p.y) > 3.5) continue;
    bump(q, trouble ? 2 : -3);
  }
  log(g, `${n.bouncer ? `${n.bouncer.name} walks` : 'You walk'} ${p.name} to the door. ${trouble ? g.rng.pick(['The room exhales.', 'Nobody argues.', 'Somebody claps, once.']) : g.rng.pick(['People wonder what they did.', 'It was not a popular decision.', 'The room goes a little quiet.'])}`, trouble ? 'info' : 'bad');
  leave(g, p, 'ejected');
  return OK;
}

export function dismissEvent(g) {
  if (g.night && g.night.event && g.night.event.result) g.night.event = null;
}

/** Test hook: force a specific event to fire right now. */
export function debugFireEvent(g, id) {
  const n = g.night;
  const api = makeApi(g);
  const def = EVENT_BY_ID[id];
  const ctx = def.setup ? def.setup(api) : {};
  const choices = def.choices.filter((c) => !c.cond || c.cond(api));
  n.event = buildEvent(g, def, ctx, choices, api);
}

// ───────────────────────── night: main tick ─────────────────────────

function moodTick(g, n, p) {
  const a = ARCH[p.arch], d = n.d;
  let target = 51 + clamp((d.vibe + n.mod.vibe - a.expect) * 0.5, -25, 20) + n.mod.mood + p.bias;
  const { w, grime } = g.room;
  const tx = clamp(Math.floor(p.x), 0, w - 1), ty = clamp(Math.floor(p.y), 0, g.room.h - 1);
  const gl = grime[ty * w + tx] * 0.6 + n.avgGrime * 0.4;
  target += a.grime >= 0 ? gl * a.grime * 15 : gl * a.grime * 45;
  if (a.grime < 0) gripe(p, 'grime', -gl * a.grime * 45, true);
  const short = a.expect - (d.vibe + n.mod.vibe);
  if (short > 0) gripe(p, 'vibe', Math.min(25, short * 0.5), true);
  if (p.seat && p.sitting) target += 4 + p.seat.comfort;
  else if (!p.seat) { target -= 6; gripe(p, 'seat', 6, true); }
  if (p.drink) target += 8;
  if (g.problems.smell && a.grime < 0.25) { target -= 6; gripe(p, 'smell', 6, true); }
  if (n.music) target += 3;
  if (p.state === 'wait' && p.wait > 8) target -= (p.wait - 8) * 1.2;
  if (n.crowded) { target += a.likesBrawl ? 2 : -4; if (!a.likesBrawl) gripe(p, 'crowd', 4.5, true); }
  p.mood = clamp(p.mood + (target - p.mood) * 0.06, 0, 100);
  p.bias *= 0.996;
}

function halfSecond(g, n) {
  n.tickN++;
  n.avgGrime = avgGrime(g);
  const ins = insideList(n);
  n.crowded = ins.length > n.cap * 0.9;
  for (const p of ins) moodTick(g, n, p);
  if (n.tickN % 2) return;
  // once a second
  // a drink left sitting on the bar gets collected by whoever ordered it
  for (const o of n.orders.slice()) {
    if (o.state === 'ready' && !o.sv && n.t - o.readyAt > 5 && !o.p.gone && o.p.state === 'wait') serve(g, o);
  }
  n.d = derived(g);
  const rng = g.rng;
  if (!n.closing) { maybeBrawl(g, n); anticTick(g, n); }
  if (g.problems.leak && g.leak) {
    const bucket = g.items.some((it) => it.type === 'bucket' && it.x === g.leak.x && it.y === g.leak.y);
    grimeAt(g, g.leak.x, g.leak.y, bucket ? 0.0015 : 0.005);
    if (!bucket) grimeAt(g, g.leak.x, g.leak.y, 0.0012, 1);
  }
  // the odd spilled drink
  for (const p of ins) {
    if (p.state === 'drink' && rng.chance(0.004 * (p.had + 1) * 0.5)) {
      grimeAt(g, p.x, p.y, 0.18);
      decal(n, p.x + rng.float(-0.3, 0.3), p.y + rng.float(-0.3, 0.3), 'puddle', rng.float(0.18, 0.3));
    }
  }
}

export function tick(g, dt) {
  const n = g.night;
  if (!n || n.event || g.phase !== 'night') return;
  n.t += dt;

  if (n.t < LAST_ENTRY) {
    n.spawnAcc += ((n.expected * arrivalCurve(n.t)) / n.curveNorm) * dt;
    while (n.spawnAcc >= 1) n.spawnAcc -= spawnGroup(g);
  }
  for (let i = n.queue.length - 1; i >= 0; i--) {
    if (n.queue[i].at <= n.t) {
      const q = n.queue.splice(i, 1)[0];
      if (n.t < LAST_CALL) spawnPatron(g, q);
    }
  }

  for (const s of n.staff) staffTick(g, n, s, dt);
  for (const p of n.patrons) patronTick(g, n, p, dt);
  for (const br of n.brawls.slice()) {
    br.t += dt;
    if (br.t >= br.dur) endBrawl(g, br);
  }

  n.acc += dt;
  while (n.acc >= 0.5) { n.acc -= 0.5; halfSecond(g, n); }

  if (!n.closing && n.eventTimes.length && n.t >= n.eventTimes[0]) {
    n.eventTimes.shift();
    if (insideList(n).length > 0) fireEvent(g);
  }

  if (!n.lastCalled && n.t >= LAST_CALL) {
    n.lastCalled = true;
    log(g, 'LAST CALL! Finish up, you do not have to go home but you cannot stay here.', 'info');
  }
  if (!n.closing && n.t >= NIGHT_LEN) {
    n.closing = true;
    for (const br of n.brawls.slice()) endBrawl(g, br);
    for (const p of n.patrons) {
      if (p.gone || p.state === 'leave') continue;
      if (p.inside) leave(g, p, 'closing'); else walkOff(g, p);
    }
  }

  let alive = 0;
  for (const p of n.patrons) if (!p.gone) alive++;
  if (alive !== n.patrons.length) n.patrons = n.patrons.filter((p) => !p.gone);
  for (const f of n.floats) f.t += dt;
  if (n.floats.length && n.floats[0].t > 1.4) n.floats = n.floats.filter((f) => f.t <= 1.4);

  if (n.closing && (n.patrons.length === 0 || n.t > NIGHT_LEN + 16)) finishNight(g);
}

// ───────────────────────── end of night ─────────────────────────

function finishNight(g) {
  const n = g.night, s = n.stats, rng = g.rng;
  for (const p of n.patrons) if (p.inside && !p.settled) settle(g, p, 'closing');
  const wages = wagesOf(g);
  const rent = rentOf(g);
  const dmg = Math.round(s.damages);
  g.cash -= wages + rent + dmg;
  const notes = [];

  // overnight
  const gr = g.room.grime;
  const d = derived(g);
  const janitors = g.staff.filter((m) => m.role === 'janitor').length;
  let mopF = 1;
  if (d.mop) mopF *= 0.88;
  if (janitors) mopF *= Math.pow(0.9, janitors);
  if (mopF < 1) { for (let i = 0; i < gr.length; i++) gr[i] *= mopF; }
  if (g.problems.sticky) for (let i = 0; i < gr.length; i++) gr[i] = Math.max(0.15, gr[i]);
  if (g.problems.rats) {
    const ids = DRINK_IDS.filter((id) => g.stock[id] > 0);
    if (ids.length) {
      const id = rng.pick(ids);
      const k = Math.min(g.stock[id], rng.int(2, 4));
      g.stock[id] -= k;
      notes.push(`The rats took ${k} × ${DRINKS[id].name}. They left a thank-you dropping.`);
    }
  }
  if (g.problems.leak) notes.push('The ceiling dripped all night. The puddle is developing an ecosystem.');

  const take = Math.round(s.revenue + s.tips + s.fees);
  const net = take + Math.round(s.eventCash) - wages - rent - dmg - Math.round(g.opex);
  if (take > g.best.take) g.best.take = take;
  const oldTier = g.tier;
  const newTier = Math.max(g.tier, tierFor(g, derived(g)));
  g.tier = newTier;
  if (newTier === TIERS.length - 1 && !g.won) g.won = true;
  g.history.push({ day: g.day, take, net, rep: +g.rep.toFixed(1), guests: s.guests });
  if (g.history.length > 60) g.history.shift();

  const highlights = n.log.filter((l) => l.kind === 'weird' || l.kind === 'bad' || l.kind === 'good').slice(-40);
  const picks = rng.shuffle(highlights).slice(0, 4).sort((a, b) => a.t - b.t).map((l) => l.text);

  g.summary = {
    day: g.day, revenue: Math.round(s.revenue), tips: Math.round(s.tips), fees: Math.round(s.fees), eventCash: Math.round(s.eventCash),
    wages, rent, damages: dmg, opex: Math.round(g.opex), take, net,
    guests: s.guests, served: s.served, drinks: s.drinks, turned: s.turned, full: s.full, walked: s.walked, brawls: s.brawls, peak: s.peak,
    avgMood: s.moodN ? Math.round(s.moodSum / s.moodN) : 0,
    repStart: +n.repStart.toFixed(1), rep: +g.rep.toFixed(1),
    newRegulars: s.newRegulars, lostRegulars: s.lostRegulars, notes, highlights: picks,
    tierUp: newTier > oldTier ? newTier : null, won: newTier > oldTier && newTier === TIERS.length - 1,
    byDrink: s.byDrink, band: n.band,
    gripes: Object.entries(s.full ? { ...s.gripes, full: s.full } : s.gripes).sort((a, b) => b[1] - a[1]).slice(0, 4),
    goals: [],
  };
  g.night = null;
  g.phase = 'summary';
  dirty(g);
  syncPrices(g);
  g.summary.goals = checkGoals(g).map((gl) => ({ text: gl.text, reward: gl.reward }));
}

/** Skip straight to closing time (used by tests and the "skip night" debug key). */
export function runNight(g, choose = () => 0, maxSteps = 200000) {
  if (g.phase !== 'night') startNight(g);
  let steps = 0;
  while (g.phase === 'night' && steps++ < maxSteps) {
    if (g.night.event) {
      if (!g.night.event.result) {
        const ev = g.night.event;
        let i = choose(ev, g);
        if (!(i >= 0 && i < ev.choices.length) || ev.choices[i].cost > g.cash) i = ev.choices.findIndex((c) => c.cost <= g.cash);
        if (i < 0) { ev.result = 'You do nothing.'; } else resolveEvent(g, i);
      }
      dismissEvent(g);
      continue;
    }
    tick(g, 0.05);
  }
  return g.summary;
}

export function nextDay(g) {
  g.day++;
  g.phase = 'day';
  g.summary = null;
  g.opex = 0;
  g.booking = 'none';
  g.notice = null;
  const rng = g.rng;
  g.forecast = Gen.genForecast(rng, g.day, g.tier);
  g.candidates = [...g.pendingCands, ...Gen.genCandidates(rng, g.tier, 4)].slice(0, 6);
  g.pendingCands = [];

  if (g.loan && g.day > g.loan.due) {
    if (g.cash >= g.loan.owed) {
      g.cash -= g.loan.owed;
      g.notice = { title: 'The Shark Collects', portrait: 'shark', text: `Finley "The Fin" Carcharias glides in at dawn, takes his $${g.loan.owed}, and leaves a business card that is slightly damp. Your debt is cleared.` };
      g.loan = null;
    } else {
      g.over = { reason: 'shark', day: g.day };
      g.phase = 'over';
      return;
    }
  }
  if (g.cash < 0) {
    if (!g.loan) {
      g.loan = { owed: 850, due: g.day + 10 };
      g.cash += 700;
      g.notice = { title: 'A Loan Shark', portrait: 'shark', text: 'You are broke. As you stare at the empty till, a great white shark in a pinstripe suit lets himself in. "Finley Carcharias. Friends call me The Fin." He puts $700 on the bar. "Eight-fifty back, ten days from today. I do not do extensions. I do do aquariums." You have the money before you have agreed to anything.' };
    } else {
      g.over = { reason: 'broke', day: g.day };
      g.phase = 'over';
    }
  }
}
