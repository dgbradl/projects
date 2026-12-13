// Entry point: boots the renderer and UI, runs the game loop, and turns mouse
// and keyboard input into game actions.

import { Renderer } from './render.js';
import * as Game from './game.js';
import { createUI, money } from './ui.js';
import { ITEMS, DRINK_IDS, DRINKS } from './defs.js';
import { cellsFor, canPlace, canPlaceWall } from './grid.js';
import { hashStr } from './rng.js';
import * as Sound from './audio.js';
import { style as charStyle } from './pixel.js';

const SAVE_KEY = 'bottom-shelf-save-v1';
const MUTE_KEY = 'bottom-shelf-muted';
const FX_KEY = 'bottom-shelf-fx';
const CHARS_KEY = 'bottom-shelf-chars';
/** How the cast is drawn: 'pixel' (fine pixel art, the default), 'chunky' (bigger pixels) or 'smooth'. */
function setChars(mode) {
  charStyle.pixel = mode !== 'smooth';
  charStyle.grain = mode === 'chunky' ? 2 : 1;
}
const STEP = 0.05;

const cv = document.getElementById('scene');
const app = {
  g: null, R: new Renderer(cv), ui: null, t: 0, acc: 0, ghost: null, attract: null,
  state: { inGame: false, tab: 'tonight', cat: 'seat', place: null, sel: null, selActor: null, hoverActor: null, speed: 1, paused: false },
  mouse: { x: -1, y: -1 }, eventShown: false, lastDrinks: 0, lastBrawls: 0, uiAcc: 0,
};
window.__game = { app, Game };

const WORDS_A = ['greasy', 'sticky', 'lucky', 'crooked', 'velvet', 'rusty', 'thirsty', 'haunted', 'neon', 'damp', 'golden', 'wobbly', 'midnight', 'salty'];
const WORDS_B = ['otter', 'pigeon', 'raccoon', 'wizard', 'goblet', 'anchor', 'possum', 'lantern', 'kraken', 'badger', 'comet', 'teapot', 'gargoyle', 'moth'];
app.randomSeed = () => `${WORDS_A[Math.floor(Math.random() * WORDS_A.length)]}-${WORDS_B[Math.floor(Math.random() * WORDS_B.length)]}-${Math.floor(Math.random() * 90 + 10)}`;

app.findActor = (id) => {
  const g = app.g;
  if (!g) return null;
  if (g.phase === 'night' && g.night) {
    return g.night.patrons.find((p) => p.id === id && !p.gone) || g.night.staff.find((s) => s.id === id) || app.R.picks.map((p) => p.a).find((a) => a.id === id) || null;
  }
  return app.R.picks.map((p) => p.a).find((a) => a.id === id) || null;
};

const ui = createUI(app);
app.ui = ui;

// ───────────── persistence ─────────────

function save() {
  if (!app.g || app.g.phase === 'night') return;
  try { localStorage.setItem(SAVE_KEY, Game.serialize(app.g)); } catch { /* storage full or blocked: carry on unsaved */ }
}
function loadSave() {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    return s ? Game.deserialize(s) : null;
  } catch { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing to clear */ } }

// ───────────── layout ─────────────

function layout() {
  const R = app.R;
  R.resize();
  if (!app.state.inGame) { R.setView(Math.min(R.W * 0.34, 460), 0, R.W - Math.min(R.W * 0.34, 460), R.H); return; }
  const wide = R.W > 860;
  const pw = wide ? ui.el.panel.offsetWidth : 0;
  const ph = wide ? 0 : ui.el.panel.offsetHeight;
  const hh = ui.el.hud.offsetHeight || 56;
  R.setView(0, hh, R.W - pw, R.H - hh - ph);
}
function recenter() { layout(); app.R.fit(app.g || app.attract); }
// The pixel art is re-cut for the new size once the window stops moving.
window.addEventListener('resize', () => { const g = app.g || app.attract; layout(); if (g) app.R.fit(g, true); });

// ───────────── attract mode behind the title ─────────────

function makeAttract() {
  const g = Game.newGame(app.randomSeed());
  g.rep = 26; g.cash = 5000; g.forecast.weather = Math.random() < 0.3 ? 'rain' : 'clear';
  for (const id of DRINK_IDS) if (DRINKS[id].tier === 0) g.stock[id] = 80;
  const tryPut = (type) => {
    for (let k = 0; k < 60; k++) {
      const x = Math.floor(Math.random() * g.room.w), y = Math.floor(Math.random() * g.room.h), rot = Math.floor(Math.random() * 4);
      if (Game.placeItem(g, type, x, y, rot).ok) {
        if (Game.grid(g).reach[(g.room.h - 1) * g.room.w + g.room.doorX]) return;
      }
    }
  };
  for (const t of ['jukebox', 'table2', 'stool', 'stool', 'pool', 'plant']) tryPut(t);
  for (let pos = 0; pos < g.room.w; pos++) if (Game.placeWallItem(g, 'lights', 'N', pos).ok) break;
  Game.startNight(g);
  return g;
}

function showTitle() {
  app.state.inGame = false;
  app.g = null; app.ghost = null;
  app.state.place = null; app.state.sel = null; app.state.selActor = null;
  document.body.classList.remove('night', 'placing');
  app.attract = makeAttract();
  ui.showTitle(loadSave());
  recenter();
}

// ───────────── game flow ─────────────

function enterGame(g) {
  app.g = g; app.attract = null;
  Object.assign(app.state, { inGame: true, tab: 'tonight', place: null, sel: null, selActor: null, speed: 1, paused: false });
  app.eventShown = false;
  ui.enter();
  recenter();
  Sound.setAmbience({ music: false, crowd: 0 });
}

function changed() { Game.syncPrices(app.g); save(); ui.refresh(); }

function openDoors(force) {
  const g = app.g;
  if (!g || g.phase !== 'day') return;
  if (!force && DRINK_IDS.every((id) => g.stock[id] <= 0)) { ui.showConfirmOpen(); return; }
  save();
  Object.assign(app.state, { place: null, sel: null, selActor: null, speed: 1, paused: false });
  app.ghost = null; app.acc = 0; app.eventShown = false; app.lastDrinks = 0; app.lastBrawls = 0;
  Game.startNight(g);
  Sound.sfx('open');
  ui.closeModal();
  ui.refresh();
  layout();
}

function endOfNight() {
  const g = app.g;
  app.state.selActor = null;
  save();
  ui.refresh();
  layout();
  Sound.setAmbience({ music: false, crowd: 0 });
  Sound.sfx(g.summary && g.summary.tierUp != null ? 'tier' : 'close');
  ui.showSummary();
}

function nextDay() {
  const g = app.g;
  Game.nextDay(g);
  ui.closeModal();
  app.state.tab = 'tonight';
  if (g.phase === 'over') { clearSave(); ui.refresh(); ui.showOver(); return; }
  save();
  ui.refresh();
  if (g.notice) ui.showNotice(g.notice);
}

// ───────────── UI actions ─────────────

const fail = (r) => { if (!r.ok) { ui.toast(r.why || 'Nope', 'bad'); Sound.sfx('error'); } return r.ok; };

const ACTS = {
  new() {
    const seed = (document.getElementById('seed').value || '').trim() || app.randomSeed();
    clearSave();
    enterGame(Game.newGame(seed));
    save();
    ui.showIntro();
  },
  continue() {
    const g = loadSave();
    if (!g) { ui.toast('That save would not load. Sorry — the rats may have got to it.', 'bad'); return; }
    enterGame(g);
    if (g.phase === 'summary') ui.showSummary();
    else if (g.phase === 'over') ui.showOver();
  },
  reroll() { document.getElementById('seed').value = app.randomSeed(); },
  tab(d) { app.state.tab = d.id; if (d.id !== 'build') { app.state.place = null; app.ghost = null; } ui.refresh(); },
  cat(d) { app.state.cat = d.id; ui.refresh(); },
  booking(d) { if (fail(Game.setBooking(app.g, d.id))) changed(); },
  fix(d) { if (fail(Game.fixProblem(app.g, d.id))) { Sound.sfx('good'); ui.toast('Fixed. One fewer thing to be ashamed of.', 'good'); changed(); } },
  scrub() { if (fail(Game.scrub(app.g))) { Sound.sfx('place'); ui.toast('Scrubbed. It will not last.', 'good'); changed(); } },
  repay() { if (fail(Game.repayLoan(app.g))) { Sound.sfx('cash'); ui.toast('The Fin nods. You are square.', 'good'); changed(); } },
  open() { openDoors(false); },
  'open-anyway'() { openDoors(true); },
  'goto-drinks'() { ui.closeModal(); app.state.tab = 'drinks'; ui.refresh(); },
  buy(d) { if (fail(Game.buyStock(app.g, d.id, +d.n))) { Sound.sfx('cash'); changed(); } },
  price(d) { Game.setPrice(app.g, d.id, app.g.prices[d.id] + +d.d); changed(); },
  'menu-toggle'(d) { app.g.menu[d.id] = !app.g.menu[d.id]; changed(); },
  'auto-price'() {
    Game.setAutoPrice(app.g, !app.g.autoPrice);
    ui.toast(app.g.autoPrice ? 'Prices now follow the going rate.' : 'Prices are yours to set. Try not to get greedy.', 'info');
    changed();
  },
  round() { if (fail(Game.buyRound(app.g))) { Sound.sfx('cash'); ui.tick(); } },
  breakup() { breakUpFight(); },
  comp() {
    const a = app.findActor(app.state.selActor);
    if (a && a.isPatron && fail(Game.comp(app.g, a))) { Sound.sfx('good'); ui.tick(); }
  },
  eject() {
    const a = app.findActor(app.state.selActor);
    if (a && a.isPatron && fail(Game.eject(app.g, a))) { Sound.sfx('place'); ui.tick(); }
  },
  hire(d) { if (fail(Game.hire(app.g, +d.i))) { Sound.sfx('good'); changed(); } },
  fire(d) { if (fail(Game.fire(app.g, +d.id))) changed(); },
  pick(d) {
    const cur = app.state.place;
    app.state.place = cur && cur.type === d.id && cur.uid == null ? null : { type: d.id, rot: 0 };
    app.state.sel = null; app.ghost = null;
    ui.refresh();
  },
  finish(d) { if (fail(Game.buyFinish(app.g, d.kind, d.id))) { Sound.sfx('place'); changed(); } },
  expand() { if (fail(Game.expand(app.g))) { Sound.sfx('tier'); ui.toast('The wall comes down. So does some of the ceiling. Worth it.', 'good'); changed(); recenter(); } },
  'card-close'() { app.state.sel = null; app.state.selActor = null; ui.refresh(); },
  'card-move'() { moveSelected(); },
  'card-rot'() { rotateSelected(); },
  'card-sell'() { sellSelected(); },
  speed(d) { app.state.speed = +d.v; app.state.paused = false; ui.tick(); },
  pause() { app.state.paused = !app.state.paused; ui.tick(); },
  mute() { Sound.setMuted(!Sound.isMuted()); try { localStorage.setItem(MUTE_KEY, Sound.isMuted() ? '1' : '0'); } catch { /* fine */ } ui.tick(); },
  fx() {
    app.R.fx = !app.R.fx;
    gov.auto = false;
    try { localStorage.setItem(FX_KEY, app.R.fx ? '1' : '0'); } catch { /* fine */ }
    ui.toast(app.R.fx ? 'Fancy lighting on. Bloom, grade, the works.' : 'Fancy lighting off. Faster, flatter, still filthy.', 'info');
    ui.tick();
  },
  chars() {
    // fine pixels → chunky pixels → smooth → …
    setChars(!charStyle.pixel ? 'pixel' : charStyle.grain === 1 ? 'chunky' : 'smooth');
    app.R.restyle();
    try { localStorage.setItem(CHARS_KEY, !charStyle.pixel ? 'smooth' : charStyle.grain === 1 ? 'pixel' : 'chunky'); } catch { /* fine */ }
    ui.refresh();
    ui.showMenu();
  },
  help() { ui.showHelp(); },
  menu() { ui.showMenu(); },
  close() { ui.closeModal(); },
  quit() { save(); showTitle(); },
  restart() { clearSave(); showTitle(); },
  ev(d) {
    if (fail(Game.resolveEvent(app.g, +d.i))) { Sound.sfx('click'); ui.showEvent(); ui.tick(); }
  },
  'ev-ok'() { Game.dismissEvent(app.g); app.eventShown = false; ui.closeModal(); },
  next() { nextDay(); },
};

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t || t.disabled) return;
  Sound.unlock();
  const fn = ACTS[t.dataset.act];
  if (fn) { if (!['buy', 'price', 'ev'].includes(t.dataset.act)) Sound.sfx('click'); fn(t.dataset, t); }
});

/** Wade into a fight: the one a clicked guest is in, or else the first one nobody is handling. */
function breakUpFight(actor) {
  const n = app.g && app.g.night;
  if (!n) return false;
  const br = actor ? n.brawls.find((b) => b.a === actor || b.b === actor) : n.brawls.find((b) => !b.stopped && !b.hero);
  if (!br || br.stopped || br.hero) return false;
  if (!fail(Game.breakUp(app.g, br))) return false;
  Sound.sfx('good');
  ui.tick();
  return true;
}

function moveSelected() {
  const s = app.state.sel;
  if (!s || app.g.phase !== 'day') return;
  app.state.place = { type: s.it.type, rot: s.it.rot || 0, uid: s.it.uid };
  app.state.sel = null;
  updateGhost();
  ui.refresh();
}
function rotateSelected() {
  const s = app.state.sel;
  if (!s || s.kind !== 'item' || app.g.phase !== 'day') return;
  if (fail(Game.moveItem(app.g, s.it.uid, s.it.x, s.it.y, (s.it.rot + 1) % 4))) { Sound.sfx('place'); changed(); }
}
function sellSelected() {
  const s = app.state.sel;
  if (!s || app.g.phase !== 'day') return;
  if (fail(Game.sellItem(app.g, s.it.uid))) {
    Sound.sfx('sell');
    ui.toast(`Sold the ${ITEMS[s.it.type].name} for ${money(Game.sellValue(s.it.type))}.`, 'info');
    app.state.sel = null;
    changed();
  }
}

// ───────────── scene input ─────────────

function updateGhost() {
  const g = app.g, pl = app.state.place;
  app.ghost = null;
  if (!g || !pl || g.phase !== 'day' || app.mouse.x < 0) return;
  const def = ITEMS[pl.type];
  const moving = pl.uid != null;
  if (def.wall) {
    const ws = app.R.wallAt(g, app.mouse.x, app.mouse.y);
    if (!ws) return;
    const c = canPlaceWall(g, pl.type, ws.wall, ws.pos, pl.uid);
    const cash = moving || g.cash >= def.cost;
    app.ghost = { type: pl.type, wall: ws.wall, pos: ws.pos, uid: pl.uid, ok: c.ok && cash, why: c.why || (cash ? '' : 'Not enough cash') };
  } else {
    const t = app.R.tileAt(app.mouse.x, app.mouse.y);
    const cells = cellsFor(pl.type, pl.rot);
    const W = Math.max(...cells.map((c) => c.dx)) + 1, H = Math.max(...cells.map((c) => c.dy)) + 1;
    const x = t.x - Math.floor((W - 1) / 2), y = t.y - Math.floor((H - 1) / 2);
    if (x < -4 || y < -4 || x > g.room.w + 3 || y > g.room.h + 3) return;
    const c = canPlace(g, pl.type, x, y, pl.rot, pl.uid);
    const cash = moving || g.cash >= def.cost;
    app.ghost = { type: pl.type, x, y, rot: pl.rot, uid: pl.uid, ok: c.ok && cash, why: c.why || (cash ? '' : 'Not enough cash') };
  }
}

function cancelPlace() {
  if (!app.state.place) return false;
  app.state.place = null; app.ghost = null;
  ui.refresh();
  return true;
}

function clickScene() {
  const g = app.g, st = app.state;
  if (!g || !st.inGame || ui.modalKind) return;
  if (st.place && g.phase === 'day') {
    updateGhost();
    const gh = app.ghost;
    if (!gh) return;
    if (!gh.ok) { ui.toast(gh.why || 'Cannot go there', 'bad'); Sound.sfx('error'); return; }
    const def = ITEMS[gh.type];
    let r;
    if (gh.uid != null) r = def.wall ? Game.moveWallItem(g, gh.uid, gh.wall, gh.pos) : Game.moveItem(g, gh.uid, gh.x, gh.y, gh.rot);
    else r = def.wall ? Game.placeWallItem(g, gh.type, gh.wall, gh.pos) : Game.placeItem(g, gh.type, gh.x, gh.y, gh.rot);
    if (fail(r)) {
      Sound.sfx('place');
      if (gh.uid != null || g.cash < def.cost) st.place = null;
      updateGhost();
      changed();
    }
    return;
  }
  const a = app.R.actorAt(app.mouse.x, app.mouse.y);
  if (a && a.isPatron && a.state === 'brawl' && breakUpFight(a)) return;
  if (a) { st.selActor = a.id; st.sel = null; ui.refresh(); return; }
  const hit = g.phase === 'day' ? app.R.itemAt(g, app.mouse.x, app.mouse.y) : null;
  st.selActor = null;
  st.sel = hit;
  ui.refresh();
}

const pointers = new Map();
let drag = null, pinch = 0;
cv.addEventListener('pointerdown', (e) => {
  Sound.unlock();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capture */ }
  if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false, button: e.button };
  else { drag = null; const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
});
cv.addEventListener('pointermove', (e) => {
  app.mouse.x = e.clientX; app.mouse.y = e.clientY;
  const prev = pointers.get(e.pointerId);
  if (prev) {
    if (pointers.size === 2) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0 && d > 0) app.R.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch);
      pinch = d;
      return;
    }
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
      if (drag.moved) app.R.pan(e.clientX - prev.x, e.clientY - prev.y, app.g || app.attract);
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  if (app.g && app.state.inGame) {
    if (app.state.place) updateGhost();
    const a = drag && drag.moved ? null : app.R.actorAt(e.clientX, e.clientY);
    app.state.hoverActor = a ? a.id : null;
    cv.style.cursor = app.state.place ? 'crosshair' : a ? 'pointer' : drag && drag.moved ? 'grabbing' : '';
  }
});
const endPointer = (e) => {
  const was = drag;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = 0;
  drag = null;
  if (e.type === 'pointerup' && was && !was.moved && was.button === 0) { app.mouse.x = e.clientX; app.mouse.y = e.clientY; clickScene(); }
};
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('pointerleave', () => { app.state.hoverActor = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); app.R.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
cv.addEventListener('contextmenu', (e) => { e.preventDefault(); cancelPlace(); });

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
  const g = app.g, st = app.state;
  if (!g || !st.inGame) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (cancelPlace()) return;
    if (ui.modalKind && !(g.night && g.night.event) && g.phase !== 'summary' && g.phase !== 'over') { ui.closeModal(); return; }
    if (st.sel || st.selActor != null) { st.sel = null; st.selActor = null; ui.refresh(); }
    return;
  }
  if (ui.modalKind) return;
  if (k === 'f') { recenter(); return; }
  if (g.phase === 'night') {
    if (k === ' ') { e.preventDefault(); ACTS.pause(); }
    else if (k === '1') ACTS.speed({ v: 1 });
    else if (k === '2') ACTS.speed({ v: 2 });
    else if (k === '3') ACTS.speed({ v: 4 });
    else if (k === 'b') breakUpFight();
    else if (k === 'h') ACTS.round();
    return;
  }
  if (g.phase !== 'day') return;
  if (k === 'r') {
    if (st.place && !ITEMS[st.place.type].wall) { st.place.rot = (st.place.rot + 1) % 4; updateGhost(); ui.refresh(); }
    else if (st.sel) rotateSelected();
  } else if (k === 'm') moveSelected();
  else if (k === 'delete' || k === 'backspace') { e.preventDefault(); sellSelected(); }
});

// ───────────── main loop ─────────────

function stepNight(g, dt) {
  const n = g.night;
  if (n.event) {
    if (!app.eventShown) { app.eventShown = true; Sound.sfx('event'); ui.showEvent(); }
    return;
  }
  if (app.state.paused || ui.modalKind) return;
  app.acc += dt * app.state.speed;
  let steps = 0;
  while (app.acc >= STEP && steps++ < 60) {
    Game.tick(g, STEP);
    app.acc -= STEP;
    if (g.phase !== 'night' || g.night.event) { app.acc = 0; break; }
  }
  if (g.phase !== 'night') { endOfNight(); return; }
  if (n.stats.drinks !== app.lastDrinks) { app.lastDrinks = n.stats.drinks; Sound.sfx('cash'); }
  if (n.stats.brawls !== app.lastBrawls) { app.lastBrawls = n.stats.brawls; Sound.sfx('brawl'); }
}

// Quality governor: bloom and colour grading are the expensive part of a
// frame. Until the player picks a setting themselves, drop them if the frame
// rate stays poor for a couple of seconds.
const gov = { auto: true, ema: 16, slow: 0 };
function govern(ms) {
  if (!gov.auto || !app.R.fx || ms > 250) return;      // a hidden tab is not a slow one
  gov.ema += (ms - gov.ema) * 0.08;
  gov.slow = gov.ema > 30 ? gov.slow + ms : 0;
  if (gov.slow > 2200) {
    app.R.fx = false;
    gov.auto = false;
    if (app.state.inGame) { ui.toast('Fancy lighting switched off to keep things smooth. The ✨ button brings it back.', 'info'); ui.tick(); }
  }
}

let last = performance.now();
function frame(now) {
  govern(now - last);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  app.t += dt;
  const g = app.g;
  if (g && app.state.inGame) {
    if (g.phase === 'night' && g.night) stepNight(g, dt);
    const n = g.phase === 'night' ? g.night : null;
    Sound.setAmbience({ music: !!(n && n.music && !app.state.paused), crowd: n ? Math.min(1, n.patrons.filter((p) => p.inside).length / 18) : 0, tune: hashStr(g.barName) % 97 });
    app.R.draw(g, {
      build: g.phase === 'day' && (app.state.tab === 'build' || !!app.state.place),
      ghost: app.ghost, sel: g.phase === 'day' ? app.state.sel : null, selActor: app.state.selActor, hoverActor: app.state.hoverActor,
    }, app.t);
    app.uiAcc += dt;
    if (app.uiAcc > 0.2) { app.uiAcc = 0; ui.tick(); }
  } else if (app.attract) {
    const a = app.attract;
    if (a.phase === 'night' && a.night) {
      if (a.night.event) { if (!a.night.event.result) Game.resolveEvent(a, 0); Game.dismissEvent(a); }
      app.acc += dt;
      let steps = 0;
      while (app.acc >= STEP && steps++ < 20 && a.phase === 'night') { Game.tick(a, STEP); app.acc -= STEP; }
      if (a.phase !== 'night' || a.night.t > 150) { app.attract = makeAttract(); app.R.fit(app.attract); }
    }
    app.R.draw(app.attract, {}, app.t);
  }
  requestAnimationFrame(frame);
}

try { Sound.setMuted(localStorage.getItem(MUTE_KEY) === '1'); } catch { /* default: sound on */ }
try { setChars(localStorage.getItem(CHARS_KEY)); } catch { /* default: fine pixel art */ }
app.R.restyle();
try {
  const v = localStorage.getItem(FX_KEY);
  if (v !== null) { app.R.fx = v === '1'; gov.auto = false; }
} catch { /* default: fancy, governed */ }
showTitle();
requestAnimationFrame(frame);
