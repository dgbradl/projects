// DOM user interface: HUD, the day-planning tabs, the live night panel,
// inspector card, toasts and modals. The canvas scene lives in render.js.

import * as Game from './game.js';
import {
  TIERS, DRINKS, DRINK_IDS, ITEMS, CATS, FLOORS, WALLS, SIGNS, PROBLEMS, ROLES, ARCH, WEATHER, SPECIALS,
  BOOKINGS, GOALS, EXPANSIONS, DOW, DOW_LONG, NIGHT_LEN,
} from './defs.js';
import { drawChar, drawGlass, charHeight } from './chars.js';
import { itemIcon } from './items.js';
import { genLook } from './gen.js';
import { RNG, hashStr, clamp } from './rng.js';
import { sfx, isMuted } from './audio.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');

export function clock(t) {
  const m = Math.floor(clamp(t, 0, NIGHT_LEN) * 2);
  const hr = (20 + Math.floor(m / 60)) % 24;
  return `${hr % 12 === 0 ? 12 : hr % 12}:${String(m % 60).padStart(2, '0')} ${hr >= 12 ? 'PM' : 'AM'}`;
}

// ───────────── procedural icons, cached as data URLs ─────────────

const urlCache = new Map();
const faceCache = new WeakMap();
const lookCache = new Map();

function itemImg(id, size = 52) {
  const key = `i:${id}:${size}`;
  if (!urlCache.has(key)) urlCache.set(key, itemIcon(ITEMS[id], size).toDataURL());
  return `<img class="ic" src="${urlCache.get(key)}" width="${size}" height="${size}" alt="">`;
}

function drinkImg(id, size = 30) {
  const key = `d:${id}:${size}`;
  if (!urlCache.has(key)) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size * 2;
    const c = cv.getContext('2d');
    c.translate(size, size * 1.72);
    c.scale(size / 6.2, size / 6.2);
    drawGlass(c, 0, 0, id, 1, 0.5);
    urlCache.set(key, cv.toDataURL());
  }
  return `<img class="ic" src="${urlCache.get(key)}" width="${size}" height="${size}" alt="">`;
}

// Long-faced kinds are nudged left so the business end stays in frame.
const SNOUT = { dino: 6, shark: 5, werewolf: 3, possum: 3, pigeon: 2, critic: 3 };
function faceImg(look, size = 56) {
  if (!look) return '';
  let byLook = faceCache.get(look);
  if (!byLook) { byLook = {}; faceCache.set(look, byLook); }
  if (!byLook[size]) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size * 2;
    const c = cv.getContext('2d');
    // Head-and-shoulders crop for anyone tall enough to have shoulders; the
    // small ones (slimes, pigeons) get the whole of themselves in frame.
    const H = charHeight(look);
    const span = Math.min(H + 8, Math.max(34, H * 0.6));
    const s = (size * 2 * 0.94) / span;
    c.translate(size - (1.5 + (SNOUT[look.kind] || 0)) * s, size * 2 * 0.09 + H * s);
    c.scale(s, s);
    drawChar(c, look, { dir: 0, mood: 74, t: 1, seed: 1, shadow: span > H });
    byLook[size] = cv.toDataURL();
  }
  return `<img class="face" src="${byLook[size]}" width="${size}" height="${size}" alt="">`;
}

const EXTRA_LOOKS = {
  possum: { kind: 'possum' }, mascot: { kind: 'mascot' }, critic: { kind: 'critic' }, shark: { kind: 'shark' },
  gator: { kind: 'dino', variant: 'gator', skin: '#4a7a3a', shirt: '#18181c', flower: null, scale: 1.2 },
};
function portraitLook(id) {
  if (!lookCache.has(id)) {
    lookCache.set(id, EXTRA_LOOKS[id] || genLook(new RNG(hashStr('portrait:' + id) || 5), ARCH[id] ? id : 'regular'));
  }
  return lookCache.get(id);
}

const pips = (n, max = 6) => `<span class="pips">${'●'.repeat(clamp(n, 0, max))}<i>${'●'.repeat(max - clamp(n, 0, max))}</i></span>`;
const meter = (v, max, cls = '') => `<div class="meter ${cls}"><i style="width:${clamp((v / max) * 100, 0, 100)}%"></i></div>`;

const STATE_TEXT = {
  arrive: 'Walking over', enter: 'Coming in', toSeat: 'Finding a spot', think: 'Deciding what next', toBar: 'Heading to the bar',
  wait: 'Waiting for a drink', drink: 'Drinking', toFun: 'Off to have fun', fun: 'Having fun', toWC: 'Heading to the restroom',
  wc: 'In the restroom', brawl: 'FIGHTING', leave: 'Leaving',
};
const STAFF_STATE = { idle: 'Standing by', move: 'On the move', make: 'Making a drink', pickup: 'Fetching a drink', deliver: 'Delivering a drink',
  home: 'Heading back', go: 'Off to scrub something', scrub: 'Scrubbing', rush: 'Breaking up a fight' };

export function createUI(app) {
  const $ = (id) => document.getElementById(id);
  const el = { hud: $('hud'), panel: $('panel'), card: $('card'), hint: $('hint'), toasts: $('toasts'), modal: $('modal'), title: $('title') };
  let logN = 0, lastCash = null, nightBuilt = false, modalKind = null;

  // ───────────── toasts / modals ─────────────

  function toast(text, kind = 'info') {
    const d = document.createElement('div');
    d.className = `toast ${kind}`;
    d.textContent = text;
    el.toasts.appendChild(d);
    while (el.toasts.children.length > 4) el.toasts.firstChild.remove();
    setTimeout(() => d.classList.add('out'), 3000);
    setTimeout(() => d.remove(), 3500);
  }

  function openModal(kind, html) {
    modalKind = kind;
    el.modal.innerHTML = `<div class="box ${kind}">${html}</div>`;
    el.modal.classList.remove('hidden');
  }
  function closeModal() { modalKind = null; el.modal.classList.add('hidden'); el.modal.innerHTML = ''; }

  // ───────────── title ─────────────

  function showTitle(save) {
    el.hud.classList.add('hidden'); el.panel.classList.add('hidden'); el.card.classList.add('hidden'); el.hint.classList.add('hidden');
    closeModal();
    el.title.classList.remove('hidden');
    el.title.innerHTML = `
      <div class="tbox">
        <h1 class="logo"><span>BOTTOM</span><span>SHELF</span></h1>
        <p class="tag">Buy a terrible bar. Make it slightly less terrible.<br>Repeat until legendary.</p>
        <div class="seedrow">
          <label for="seed">Seed</label>
          <input id="seed" value="${esc(app.randomSeed())}" maxlength="28" spellcheck="false" autocomplete="off">
          <button data-act="reroll" title="Roll a new seed">🎲</button>
        </div>
        <button class="go" data-act="new">Open a new bar</button>
        ${save ? `<button class="go alt" data-act="continue">Continue · ${esc(save.barName)}, day ${save.day}</button>` : ''}
        <p class="fine">Every seed is a different bar, block and cast of weirdos.<br>Everything on screen is drawn by code — no image files were harmed.</p>
      </div>`;
  }

  // ───────────── HUD ─────────────

  function buildHud() {
    el.hud.innerHTML = `
      <div class="brand"><div class="bn" id="h-name"></div><div class="bt" id="h-tier"></div></div>
      <div class="stats">
        <div class="st"><label>Day</label><b id="h-day"></b></div>
        <div class="st"><label>Cash</label><b id="h-cash"></b></div>
        <div class="st rep" title="Reputation: happy guests raise it, miserable ones lower it. More reputation, more guests."><label>Reputation</label><div class="row">${meter(0, 100)}<b id="h-rep"></b></div></div>
        <div class="st" id="h-clockbox"><label>Time</label><b id="h-clock"></b></div>
      </div>
      <div class="ctl">
        <div class="speed" id="h-speed">
          <button data-act="pause" id="h-pause" title="Pause (Space)">⏸</button>
          <button data-act="speed" data-v="1" title="Normal speed (1)">1×</button>
          <button data-act="speed" data-v="2" title="Fast (2)">2×</button>
          <button data-act="speed" data-v="4" title="Faster (3)">4×</button>
        </div>
        <button data-act="fx" id="h-fx" title="Fancy lighting on/off">✨</button>
        <button data-act="mute" id="h-mute" title="Sound on/off"></button>
        <button data-act="help" title="How to play">?</button>
        <button data-act="menu" title="Menu">☰</button>
      </div>`;
  }

  function updateHud() {
    const g = app.g;
    if (!g) return;
    $('h-name').textContent = g.barName;
    $('h-tier').textContent = `${TIERS[g.tier].name} · ${g.hood.name}`;
    $('h-day').textContent = `${g.day} · ${DOW[g.forecast.dow]}`;
    const cash = Math.round(g.cash);
    const hc = $('h-cash');
    if (lastCash !== null && cash !== lastCash) {
      hc.classList.remove('up', 'down');
      void hc.offsetWidth;
      hc.classList.add(cash > lastCash ? 'up' : 'down');
    }
    lastCash = cash;
    hc.textContent = money(cash);
    hc.classList.toggle('neg', cash < 0);
    $('h-rep').textContent = g.rep.toFixed(1);
    el.hud.querySelector('.rep .meter i').style.width = `${clamp(g.rep, 0, 100)}%`;
    const night = g.phase === 'night' && g.night;
    $('h-clockbox').classList.toggle('hidden', !night);
    $('h-speed').classList.toggle('hidden', !night);
    if (night) {
      $('h-clock').textContent = g.night.closing ? 'Closing' : clock(g.night.t);
      $('h-pause').classList.toggle('on', app.state.paused);
      for (const b of el.hud.querySelectorAll('[data-act="speed"]')) b.classList.toggle('on', !app.state.paused && +b.dataset.v === app.state.speed);
    }
    $('h-mute').textContent = isMuted() ? '🔇' : '🔊';
    $('h-fx').classList.toggle('dim', !app.R.fx);
  }

  // ───────────── day tabs ─────────────

  const TABS = [['tonight', 'Tonight', '🌙'], ['drinks', 'Drinks', '🍺'], ['staff', 'Staff', '🧑‍🍳'], ['build', 'Build', '🪑'], ['reno', 'Renovate', '🔨'], ['goals', 'Goals', '⭐']];

  const BODY = {
    tonight() {
      const g = app.g, d = Game.derived(g), nm = Game.nightMods(g, d);
      const f = g.forecast, wx = WEATHER[f.weather], sp = f.special ? SPECIALS[f.special] : null;
      const next = TIERS[g.tier + 1];
      const probs = Object.keys(g.problems);
      const totalStock = DRINK_IDS.reduce((s, id) => s + g.stock[id], 0);
      const bar = (label, v, max) => `<div class="req"><span>${label}</span>${meter(v, max, v >= max ? 'full' : '')}<b>${Math.floor(v)}/${max}</b></div>`;
      return `
        <section class="card">
          <h3>${DOW_LONG[f.dow]} night</h3>
          <div class="fc"><span class="big">${wx.icon}</span><div><b>${wx.name}</b><p>${esc(wx.text)}</p></div></div>
          ${sp ? `<div class="fc special"><span class="big">${sp.icon}</span><div><b>${esc(sp.name)}</b><p>${esc(sp.text)}</p></div></div>` : ''}
          <p class="expect">Expecting about <b>${Math.max(1, Math.round(nm.expected))}</b> guests · room for <b>${d.capacity}</b>
            <span class="muted">(${d.seats} seats + ${d.standing} standing)</span></p>
          ${totalStock < nm.expected * 2 ? `<p class="warn">Only ${totalStock} drinks in stock. Guests usually want two or three each.</p>` : ''}
          ${d.wcs === 0 ? '<p class="warn">You have no restroom. The alley is not a restroom.</p>' : ''}
        </section>
        <section class="card">
          <h3>Tonight's plan</h3>
          <div class="opts">
            ${Object.keys(BOOKINGS).map((id) => {
    const b = BOOKINGS[id], ok = id === 'none' ? { ok: true } : Game.bookingOk(g, id, d);
    return `<button class="opt ${g.booking === id ? 'sel' : ''}" data-act="booking" data-id="${id}" ${ok.ok ? '' : 'disabled'}>
                <span class="big">${b.icon}</span><span class="txt"><b>${esc(b.name)}</b>${b.cost ? ` <em>${money(b.cost)}</em>` : ''}
                <small>${ok.ok ? esc(b.text) : esc(ok.why)}</small></span></button>`;
  }).join('')}
          </div>
        </section>
        <section class="card">
          <h3>State of the place</h3>
          <div class="req"><span>Cleanliness</span>${meter(d.clean, 1, d.clean < 0.35 ? 'bad' : d.clean > 0.7 ? 'full' : '')}<b>${Math.round(d.clean * 100)}%</b></div>
          <div class="req"><span>Vibe</span>${meter(d.vibe, 100)}<b>${d.vibe}</b></div>
          <button class="btn wide" data-act="scrub" ${g.cash < Game.scrubCost(g) || d.clean > 0.97 ? 'disabled' : ''}>Scrub the whole place · ${money(Game.scrubCost(g))}</button>
          <p class="blurb">${esc(TIERS[g.tier].blurb)}</p>
          ${next ? `<h4>Next: ${esc(next.name)}</h4>${bar('Reputation', g.rep, next.rep)}${bar('Class', d.cls, next.cls)}
            <p class="muted">Reputation comes from guests leaving happy. Class comes from decor, finishes and a clean floor.</p>`
    : '<h4>You are a Legendary Institution.</h4><p class="muted">There is nowhere to go but sideways.</p>'}
        </section>
        ${probs.length ? `<section class="card"><h3>Problems</h3>${probs.map((id) => `
          <div class="line"><div><b>${esc(PROBLEMS[id].name)}</b><small>${esc(PROBLEMS[id].desc)}</small></div>
          <button class="btn" data-act="fix" data-id="${id}" ${g.cash < PROBLEMS[id].cost ? 'disabled' : ''}>Fix ${money(PROBLEMS[id].cost)}</button></div>`).join('')}</section>` : ''}
        ${g.loan ? `<section class="card loan"><h3>🦈 You owe The Fin</h3><p>${money(g.loan.owed)} due by the morning of day ${g.loan.due + 1}. He does not do extensions.</p>
          <button class="btn wide" data-act="repay" ${g.cash < g.loan.owed ? 'disabled' : ''}>Repay ${money(g.loan.owed)} now</button></section>` : ''}`;
    },

    drinks() {
      const g = app.g, d = Game.derived(g);
      const total = DRINK_IDS.reduce((s, id) => s + g.stock[id], 0);
      const rows = DRINK_IDS.map((id) => {
        const dk = DRINKS[id];
        if (dk.tier > g.tier) {
          return `<div class="drink locked">${drinkImg(id)}<div class="dn"><b>${esc(dk.name)}</b><small>🔒 Unlocks at ${esc(TIERS[dk.tier].name)}</small></div></div>`;
        }
        const fair = Math.round(dk.base * TIERS[g.tier].will * (1 + d.vibe / 300));
        const p = g.prices[id];
        const cls = p > fair * 1.05 ? 'high' : p < fair * 0.8 ? 'low' : '';
        return `<div class="drink ${g.menu[id] ? '' : 'off'}">
          ${drinkImg(id)}
          <div class="dn" title="${esc(dk.desc)}"><b>${esc(dk.name)}</b><small>${dk.kind} · costs you ${money(dk.cost)} · guests expect ~${money(fair)}</small></div>
          <div class="stock ${g.stock[id] === 0 ? 'zero' : ''}" title="In stock"><b>${g.stock[id]}</b><small>in stock</small></div>
          <div class="buy">
            <button class="btn sm" data-act="buy" data-id="${id}" data-n="6" ${g.cash < Math.ceil(dk.cost * 6) ? 'disabled' : ''}>+6<small>${money(Math.ceil(dk.cost * 6))}</small></button>
            <button class="btn sm" data-act="buy" data-id="${id}" data-n="24" ${g.cash < Math.ceil(dk.cost * 24) ? 'disabled' : ''}>+24<small>${money(Math.ceil(dk.cost * 24))}</small></button>
          </div>
          <div class="price ${cls}" title="What you charge">
            <button class="btn sm" data-act="price" data-id="${id}" data-d="-1">−</button><b>${money(p)}</b><button class="btn sm" data-act="price" data-id="${id}" data-d="1">+</button>
          </div>
          <button class="btn sm tog" data-act="menu-toggle" data-id="${id}" title="${g.menu[id] ? 'On the menu — click to stop serving it' : 'Off the menu — click to serve it'}">${g.menu[id] ? '✓' : '✕'}</button>
        </div>`;
      }).join('');
      return `<section class="card"><h3>The shelf <span class="muted">· ${total} drinks in stock</span></h3>
        <p class="muted">Charge more than guests expect and they grumble (red). Charge less and they love you (green). Fancier bars can charge more for the same swill.</p>
        ${rows}</section>`;
    },

    staff() {
      const g = app.g;
      const card = (s, btn) => `<div class="person">
        ${faceImg(s.look, 60)}
        <div class="pi"><b>${esc(s.name)}</b> <span class="role">${ROLES[s.role].icon} ${s.owner ? 'Owner' : ROLES[s.role].name}</span>
          <small>${esc(s.quirk || '')}</small>
          <div class="sts"><span title="How fast they work">Speed ${pips(s.speed)}</span><span title="Charm earns tips">Charm ${pips(s.charm)}</span><span title="Grit handles trouble">Grit ${pips(s.grit)}</span></div>
        </div>
        <div class="pa"><span class="wage">${s.wage ? `${money(s.wage)}<small>/night</small>` : '<small>works for free (it is you)</small>'}</span>${btn}</div>
      </div>`;
      return `
        <section class="card"><h3>Your crew <span class="muted">· ${money(Game.wagesOf(g))}/night in wages</span></h3>
          ${g.staff.map((s) => card(s, s.owner ? '' : `<button class="btn sm" data-act="fire" data-id="${s.id}">Let go</button>`)).join('')}
        </section>
        <section class="card"><h3>Looking for work</h3>
          ${g.candidates.length ? g.candidates.map((c, i) => card(c, `<button class="btn sm pri" data-act="hire" data-i="${i}">Hire</button>`)).join('') : '<p class="muted">Nobody is desperate enough today. Check back tomorrow.</p>'}
        </section>
        <section class="card"><h3>Who does what</h3>
          ${Object.values(ROLES).map((r) => `<p class="roleline"><b>${r.icon} ${r.name}</b> — ${esc(r.desc)}</p>`).join('')}
        </section>`;
    },

    build() {
      const g = app.g, st = app.state;
      const items = Object.values(ITEMS).filter((d) => d.cat === st.cat);
      const placing = st.place && st.place.uid == null ? ITEMS[st.place.type] : null;
      const tags = (d) => {
        const t = [];
        if (d.decor) t.push(`<span class="${d.decor < 0 ? 'neg' : ''}" title="Decor (adds Class)">✦${d.decor > 0 ? '+' : ''}${d.decor}</span>`);
        if (d.vibe) t.push(`<span title="Vibe (lifts everyone's mood)">♪+${d.vibe}</span>`);
        const seats = d.cells ? d.cells.filter((c) => c.t === 's').length : 0;
        if (seats) t.push(`<span title="Seats">🪑${seats}</span>`);
        if (d.fun && d.fun.fee) t.push(`<span title="Earns per use">$${d.fun.fee}</span>`);
        return t.join('');
      };
      return `
        <div class="chips">${CATS.map((c) => `<button class="chip ${st.cat === c.id ? 'sel' : ''}" data-act="cat" data-id="${c.id}">${c.icon} ${c.name}</button>`).join('')}</div>
        ${placing ? `<section class="card placing"><h3>Placing: ${esc(placing.name)} <span class="muted">${money(placing.cost)}</span></h3><p>${esc(placing.desc)}</p>
          <p class="muted">Click in the bar to place · <kbd>R</kbd> rotates · <kbd>Esc</kbd> or right-click cancels</p></section>`
    : '<p class="muted pad">Pick something, then click in the bar to place it. Click furniture already in the bar to move, rotate or sell it.</p>'}
        <div class="grid">
          ${items.map((d) => {
    const locked = d.tier > g.tier, poor = g.cash < d.cost;
    return `<button class="item ${locked ? 'locked' : ''} ${poor && !locked ? 'poor' : ''} ${placing === d ? 'sel' : ''}" data-act="pick" data-id="${d.id}" title="${esc(d.desc)}" ${locked ? 'disabled' : ''}>
              ${itemImg(d.id, 56)}<span class="nm">${esc(d.name)}</span><span class="cost">${money(d.cost)}</span><span class="tags">${tags(d)}</span>
              ${locked ? `<span class="lock">🔒 ${esc(TIERS[d.tier].name)}</span>` : ''}</button>`;
  }).join('')}
        </div>`;
    },

    reno() {
      const g = app.g;
      const group = (title, kind, table) => `<section class="card"><h3>${title}</h3>${Object.keys(table).map((id) => {
        const d = table[id], cur = g[kind] === id, locked = d.tier > g.tier;
        return `<div class="line ${cur ? 'cur' : ''}"><div><b>${esc(d.name)}</b><small>${esc(d.desc)}</small>
          <small class="tags">${d.decor ? `<span>✦+${d.decor}</span>` : ''}${d.vibe ? `<span>♪+${d.vibe}</span>` : ''}</small></div>
          ${cur ? '<span class="have">Installed</span>' : locked ? `<span class="have">🔒 ${esc(TIERS[d.tier].name)}</span>`
    : `<button class="btn" data-act="finish" data-kind="${kind}" data-id="${id}" ${g.cash < d.cost ? 'disabled' : ''}>${money(d.cost)}</button>`}</div>`;
      }).join('')}</section>`;
      const nx = EXPANSIONS[g.expansion + 1];
      return `
        <section class="card"><h3>Knock down a wall</h3>
          <p class="muted">Currently ${g.room.w}×${g.room.h} · ${esc(EXPANSIONS[g.expansion].name)}</p>
          ${nx ? `<div class="line"><div><b>${esc(nx.name)}</b><small>Grows the bar to ${nx.w}×${nx.h}. More floor, more seats, more rent.</small></div>
            ${nx.tier > g.tier ? `<span class="have">🔒 ${esc(TIERS[nx.tier].name)}</span>` : `<button class="btn" data-act="expand" ${g.cash < nx.cost ? 'disabled' : ''}>${money(nx.cost)}</button>`}</div>`
    : '<p class="muted">You own the whole ground floor. The upstairs neighbours are nervous.</p>'}
        </section>
        ${group('Floor', 'floor', FLOORS)}${group('Walls', 'wall', WALLS)}${group('Sign out front', 'sign', SIGNS)}`;
    },

    goals() {
      const g = app.g;
      const hist = g.history.slice(-14);
      const maxTake = Math.max(1, ...hist.map((x) => x.take));
      return `
        <section class="card"><h3>Goals</h3>
          ${GOALS.map((gl) => `<div class="goal ${g.goals[gl.id] ? 'done' : ''}"><span>${g.goals[gl.id] ? '✓' : '○'}</span><div>${esc(gl.text)}</div><em>+${money(gl.reward)}</em></div>`).join('')}
        </section>
        <section class="card"><h3>The regulars <span class="muted">· ${g.regulars.length}</span></h3>
          ${g.regulars.length ? g.regulars.map((r) => `<div class="person slim">${faceImg(r.look, 46)}<div class="pi"><b>${esc(r.name)}</b> <span class="role">${esc(ARCH[r.arch].label)}</span>
            <small>${esc(r.bio || '')}</small><small>Usual: ${esc(DRINKS[r.fav].name)} · ${r.visits} visit${r.visits === 1 ? '' : 's'}${r.strikes ? ' · getting fed up' : ''}</small></div></div>`).join('')
    : '<p class="muted">Nobody admits to coming here regularly. Yet.</p>'}
        </section>
        ${hist.length ? `<section class="card"><h3>Nightly take</h3><div class="chart">${hist.map((x) => `<div class="colm" title="Day ${x.day}: ${money(x.take)} taken, ${money(x.net)} net">
          <i style="height:${Math.max(3, (x.take / maxTake) * 100)}%" class="${x.net < 0 ? 'loss' : ''}"></i><span>${x.day}</span></div>`).join('')}</div>
          <p class="muted">Best night: ${money(g.best.take)}</p></section>` : ''}`;
    },
  };

  function renderPanel() {
    const g = app.g;
    if (!g) return;
    if (g.phase === 'night' && g.night) { renderNight(); return; }
    nightBuilt = false;
    const body = el.panel.querySelector('.body');
    const keep = body && body.dataset.tab === app.state.tab ? body.scrollTop : 0;
    el.panel.innerHTML = `
      <nav class="tabs">${TABS.map(([id, name, ic]) => `<button class="${app.state.tab === id ? 'sel' : ''}" data-act="tab" data-id="${id}"><span>${ic}</span>${name}</button>`).join('')}</nav>
      <div class="body" data-tab="${app.state.tab}">${BODY[app.state.tab]()}</div>
      <div class="foot"><button class="go" data-act="open" ${g.phase !== 'day' ? 'disabled' : ''}>Open the doors ▸</button></div>`;
    el.panel.querySelector('.body').scrollTop = keep;
  }

  // ───────────── night panel ─────────────

  function renderNight() {
    const g = app.g, n = g.night;
    if (!nightBuilt) {
      const bk = BOOKINGS[n.booking] || BOOKINGS.none;
      el.panel.innerHTML = `
        <div class="body night">
          <section class="card live">
            <h3>Tonight <span class="muted">· ${bk.icon} ${esc(bk.name)}${n.band ? ` · ${esc(n.band)}` : ''}</span></h3>
            <div class="tiles">
              <div><label>Inside</label><b id="n-in"></b></div>
              <div><label>Take so far</label><b id="n-take"></b></div>
              <div><label>Drinks poured</label><b id="n-drinks"></b></div>
              <div><label>Mood</label><b id="n-mood"></b></div>
              <div><label>Turned away</label><b id="n-full"></b></div>
              <div><label>Brawls</label><b id="n-brawl"></b></div>
            </div>
            <div class="nightbar"><i id="n-prog"></i></div>
            <p class="muted">Click anyone in the bar to see what they think of the place.</p>
          </section>
          <section class="card logcard"><h3>Bar chatter</h3><div class="log" id="n-log"></div></section>
        </div>`;
      nightBuilt = true; logN = 0;
    }
    const ins = n.patrons.filter((p) => p.inside && !p.gone);
    const mood = ins.length ? ins.reduce((s, p) => s + p.mood, 0) / ins.length : null;
    $('n-in').textContent = `${ins.length} / ${n.cap}`;
    $('n-take').textContent = money(n.stats.revenue + n.stats.tips + n.stats.fees);
    $('n-drinks').textContent = n.stats.drinks;
    $('n-mood').textContent = mood === null ? '—' : `${mood >= 66 ? '😄' : mood >= 45 ? '🙂' : mood >= 30 ? '😕' : '😠'} ${Math.round(mood)}`;
    $('n-full').textContent = n.stats.full + n.stats.turned;
    $('n-brawl').textContent = n.stats.brawls;
    $('n-prog').style.width = `${clamp((n.t / NIGHT_LEN) * 100, 0, 100)}%`;
    const lg = $('n-log');
    if (n.log.length < logN) { lg.innerHTML = ''; logN = 0; }
    for (; logN < n.log.length; logN++) {
      const l = n.log[logN];
      const d = document.createElement('div');
      d.className = `lg ${l.kind}`;
      d.innerHTML = `<time>${clock(l.t)}</time>${esc(l.text)}`;
      lg.prepend(d);
    }
    while (lg.children.length > 120) lg.lastChild.remove();
  }

  // ───────────── inspector card ─────────────

  function renderCard() {
    const g = app.g, st = app.state;
    if (!g) { el.card.classList.add('hidden'); return; }
    let html = '';
    if (st.sel) {
      const it = st.sel.it, def = ITEMS[it.type];
      const day = g.phase === 'day';
      html = `<div class="chead">${itemImg(def.id, 52)}<div><b>${esc(def.name)}</b><small>${esc(def.desc)}</small></div><button class="x" data-act="card-close">✕</button></div>
        ${day ? `<div class="cbtns"><button class="btn sm" data-act="card-move">Move <kbd>M</kbd></button>
          ${def.wall ? '' : '<button class="btn sm" data-act="card-rot">Rotate <kbd>R</kbd></button>'}
          <button class="btn sm danger" data-act="card-sell">Sell +${money(Game.sellValue(it.type))} <kbd>Del</kbd></button></div>` : ''}`;
    } else if (st.selActor != null) {
      const a = app.findActor(st.selActor);
      if (!a) { st.selActor = null; }
      else if (a.isPatron) {
        const ar = ARCH[a.arch];
        const q = a.mood >= 66 ? ar.q.hi : a.mood >= 40 ? ar.q.ok : ar.q.low;
        const want = a.order ? a.order.drink : a.wantDrink;
        let doing = STATE_TEXT[a.state] || a.state;
        if (a.state === 'wait' && want) doing = `Waiting for a ${DRINKS[want].name}`;
        if (a.state === 'drink' && a.drink) doing = `Drinking a ${DRINKS[a.drink].name}`;
        if (a.state === 'fun' && a.fun) doing = `Busy with the ${a.fun.f.def.name}`;
        html = `<div class="chead">${faceImg(a.look, 56)}<div><b>${esc(a.name)}</b> ${a.reg ? '<span class="tagreg">regular</span>' : ''}<small>${esc(ar.label)} · ${esc(a.bio || '')}</small></div><button class="x" data-act="card-close">✕</button></div>
          <div class="req"><span>Mood</span>${meter(a.mood, 100, a.mood < 35 ? 'bad' : a.mood > 66 ? 'full' : '')}<b>${Math.round(a.mood)}</b></div>
          <p class="doing">${esc(doing)} · ${a.had} drink${a.had === 1 ? '' : 's'} · spent ${money(a.spent)}</p>
          <p class="quip">${esc(q[a.id % q.length])}</p>`;
      } else if (a.band) {
        html = `<div class="chead">${faceImg(a.look, 56)}<div><b>${esc(a.name)}</b><small>Tonight's band. They insist the feedback is intentional.</small></div><button class="x" data-act="card-close">✕</button></div>`;
      } else {
        const s = a.st;
        html = `<div class="chead">${faceImg(a.look, 56)}<div><b>${esc(s.name)}</b><small>${ROLES[s.role].icon} ${s.owner ? 'Owner' : ROLES[s.role].name} · ${esc(s.quirk || '')}</small></div><button class="x" data-act="card-close">✕</button></div>
          <div class="sts"><span>Speed ${pips(s.speed)}</span><span>Charm ${pips(s.charm)}</span><span>Grit ${pips(s.grit)}</span></div>
          <p class="doing">${g.phase === 'night' ? esc(STAFF_STATE[a.state] || a.state) : 'Waiting for opening time'}</p>`;
      }
    }
    el.card.innerHTML = html;
    el.card.classList.toggle('hidden', !html);
  }

  function renderHint() {
    const st = app.state, g = app.g;
    if (!g || !st.place || g.phase !== 'day') { el.hint.classList.add('hidden'); return; }
    const def = ITEMS[st.place.type];
    const gh = app.ghost;
    const why = gh && !gh.ok ? gh.why : '';
    el.hint.innerHTML = `<b>${st.place.uid != null ? 'Moving' : 'Placing'} ${esc(def.name)}</b>${st.place.uid == null ? ` · ${money(def.cost)}` : ''}
      ${why ? `<span class="bad">${esc(why)}</span>` : `<span>${def.wall ? 'click a back wall' : 'click to place · R rotates'} · Esc cancels</span>`}`;
    el.hint.classList.remove('hidden');
  }

  // ───────────── modals ─────────────

  function showEvent() {
    const g = app.g, ev = g.night && g.night.event;
    if (!ev) return;
    const look = ev.look || portraitLook(ev.portrait);
    const head = `<div class="ev-head">${faceImg(look, 96)}<div><span class="kicker">${clock(g.night.t)} · something is happening</span><h2>${esc(ev.title)}</h2></div></div>
      <p class="ev-text">${esc(ev.text)}</p>`;
    if (ev.result) {
      openModal('event', `${head}<p class="ev-result">${esc(ev.result)}</p><div class="mbtns"><button class="go" data-act="ev-ok">Carry on</button></div>`);
    } else {
      openModal('event', `${head}<div class="choices">${ev.choices.map((c, i) => `<button data-act="ev" data-i="${i}" ${c.cost > g.cash ? 'disabled' : ''}>
        <b>${esc(c.label)}</b>${c.cost ? `<em>−${money(c.cost)}</em>` : ''}<small>${esc(c.hint)}</small></button>`).join('')}</div>`);
    }
  }

  function showSummary() {
    const g = app.g, s = g.summary;
    if (!s) return;
    const line = (label, v, cls = '') => (v ? `<div class="ml ${cls}"><span>${label}</span><b>${v > 0 ? '+' : ''}${money(v).replace('$', v > 0 ? '$' : '$')}</b></div>` : '');
    const dRep = s.rep - s.repStart;
    openModal('summary', `
      <span class="kicker">Closing time</span>
      <h2>Night ${s.day} at ${esc(g.barName)}</h2>
      ${s.tierUp != null ? `<div class="tierup"><b>★ You are now a ${esc(TIERS[s.tierUp].name)} ★</b><p>${esc(TIERS[s.tierUp].blurb)}</p><small>New drinks, furniture and trouble have been unlocked.</small></div>` : ''}
      ${s.won ? '<div class="tierup win"><b>LEGENDARY.</b><p>From a sticky floor to the stuff of myth. You can keep going — the raccoons certainly will.</p></div>' : ''}
      <div class="cols">
        <div class="col">
          <h4>The till</h4>
          ${line('Drinks sold', s.revenue)}${line('Tips', s.tips)}${line('Games & extras', s.fees)}${line('Odd occurrences', s.eventCash)}
          ${line('Stock & bookings', -s.opex, 'neg')}${line('Wages', -s.wages, 'neg')}${line('Rent', -s.rent, 'neg')}${line('Repairs', -s.damages, 'neg')}
          <div class="ml total ${s.net < 0 ? 'neg' : 'pos'}"><span>Night's profit</span><b>${s.net >= 0 ? '+' : ''}${money(s.net)}</b></div>
        </div>
        <div class="col">
          <h4>The crowd</h4>
          <div class="ml"><span>Guests</span><b>${s.guests}</b></div>
          <div class="ml"><span>Drinks poured</span><b>${s.drinks}</b></div>
          <div class="ml"><span>Average mood</span><b>${s.avgMood}</b></div>
          ${s.full ? `<div class="ml neg"><span>Turned away (full)</span><b>${s.full}</b></div>` : ''}
          ${s.turned ? `<div class="ml"><span>Bounced at the door</span><b>${s.turned}</b></div>` : ''}
          ${s.brawls ? `<div class="ml"><span>Brawls</span><b>${s.brawls}</b></div>` : ''}
          <div class="ml ${dRep < 0 ? 'neg' : 'pos'}"><span>Reputation</span><b>${s.repStart.toFixed(1)} → ${s.rep.toFixed(1)}</b></div>
        </div>
      </div>
      ${s.goals.length ? `<div class="hl good">${s.goals.map((gl) => `<p>⭐ Goal met: ${esc(gl.text)} <b>+${money(gl.reward)}</b></p>`).join('')}</div>` : ''}
      ${s.newRegulars.length ? `<div class="hl good"><p>New regular${s.newRegulars.length > 1 ? 's' : ''}: ${s.newRegulars.map(esc).join(', ')}</p></div>` : ''}
      ${s.lostRegulars.length ? `<div class="hl bad"><p>Lost regular${s.lostRegulars.length > 1 ? 's' : ''}: ${s.lostRegulars.map(esc).join(', ')}</p></div>` : ''}
      ${s.highlights.length || s.notes.length ? `<h4>Things that happened</h4><ul class="hi">${[...s.highlights, ...s.notes].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <div class="mbtns"><button class="go" data-act="next">Sleep it off · start day ${s.day + 1} ▸</button></div>`);
  }

  function showNotice(nt, act = 'close') {
    openModal('event', `<div class="ev-head">${nt.portrait ? faceImg(portraitLook(nt.portrait), 96) : ''}<div><h2>${esc(nt.title)}</h2></div></div>
      <p class="ev-text">${esc(nt.text)}</p><div class="mbtns"><button class="go" data-act="${act}">${esc(nt.button || 'Right then')}</button></div>`);
  }

  function showIntro() {
    const g = app.g;
    openModal('event', `<div class="ev-head">${faceImg(g.staff[0].look, 96)}<div><span class="kicker">${esc(g.hood.name)} · ${esc(g.hood.street)}</span><h2>Congratulations on your terrible decision</h2></div></div>
      <p class="ev-text">You are the proud new owner of <b>${esc(g.barName)}</b>: a plywood bar, a restroom of legend, and ${Object.keys(g.problems).length} outstanding problems. You have ${money(g.cash)} and a few loyal regulars who cannot find the exit.</p>
      <ul class="hi">
        <li><b>By day</b> you plan: buy drinks, set prices, hire help, fix what is broken and rearrange the furniture.</li>
        <li><b>By night</b> you watch it all play out — and deal with whatever walks, floats or oozes through the door.</li>
        <li>Happy guests build <b>reputation</b>. Reputation plus a classier room turns the dive into something better.</li>
      </ul>
      <div class="mbtns"><button class="go" data-act="close">Let's see the damage</button></div>`);
  }

  function showHelp() {
    openModal('event', `<h2>How to run a bar</h2>
      <ul class="hi">
        <li><b>Tonight</b> — check the forecast, pick a plan, fix problems, then open the doors.</li>
        <li><b>Drinks</b> — stock up (guests want 2–3 each) and set prices. Red price = too greedy for this crowd.</li>
        <li><b>Staff</b> — you tend bar yourself. Bartenders pour, servers deliver to tables, bouncers handle trouble, janitors fight grime.</li>
        <li><b>Build</b> — stools next to the counter become bar stools. Everyone needs somewhere to sit; a full bar turns people away.</li>
        <li><b>Renovate</b> — floors, walls, a better sign, and eventually knocking through to next door.</li>
        <li><b>Class + Reputation</b> unlock the next tier: new drinks, new furniture, richer (and stranger) guests.</li>
      </ul>
      <p class="muted">Drag to pan · scroll to zoom · click people and furniture · <kbd>Space</kbd> pause · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> speed · <kbd>R</kbd> rotate · <kbd>Esc</kbd> cancel · <kbd>F</kbd> re-centre</p>
      <div class="mbtns"><button class="go" data-act="close">Got it</button></div>`);
  }

  function showMenu() {
    const g = app.g;
    openModal('event', `<h2>${esc(g.barName)}</h2>
      <p class="muted">Seed “${esc(g.seedStr)}” · day ${g.day} · your game saves itself every morning and after every change.</p>
      <div class="choices">
        <button data-act="close"><b>Back to the bar</b></button>
        <button data-act="quit"><b>Save and go to the title screen</b></button>
        <button data-act="restart"><b>Abandon this bar</b><small>Deletes the save. The regulars will cope.</small></button>
      </div>`);
  }

  function showOver() {
    const g = app.g;
    const shark = g.over && g.over.reason === 'shark';
    openModal('event', `<div class="ev-head">${faceImg(portraitLook('shark'), 96)}<div><span class="kicker">Day ${g.day}</span><h2>${shark ? 'The Fin collects' : 'Last call, forever'}</h2></div></div>
      <p class="ev-text">${shark ? 'Finley Carcharias arrives at dawn. You do not have his money. He is very polite about it, and by lunchtime the bar is an aquarium supply store.'
    : 'The till is empty, the loan is unpaid, and the lights have been cut off. Somewhere, a raccoon pours one out for you.'}</p>
      <p class="ev-text">${esc(g.barName)} lasted <b>${g.day - 1}</b> night${g.day === 2 ? '' : 's'}, made it to <b>${esc(TIERS[g.tier].name)}</b>, and its best night took in <b>${money(g.best.take)}</b>.</p>
      <div class="mbtns"><button class="go" data-act="restart">Try again with a new bar</button></div>`);
  }

  function showConfirmOpen() {
    openModal('event', `<h2>Open with empty shelves?</h2><p class="ev-text">You have nothing to sell. Guests will arrive, stare at the bare shelf, and leave to tell their friends about it.</p>
      <div class="choices"><button data-act="open-anyway"><b>Open anyway</b><small>Bold. Wrong, but bold.</small></button><button data-act="goto-drinks"><b>Go buy some drinks</b></button></div>`);
  }

  // ───────────── public ─────────────

  function enter() {
    el.title.classList.add('hidden'); el.title.innerHTML = '';
    el.hud.classList.remove('hidden'); el.panel.classList.remove('hidden');
    buildHud(); lastCash = null; nightBuilt = false;
    refresh();
  }

  function refresh() {
    if (!app.g || !app.state.inGame) return;
    updateHud(); renderPanel(); renderCard(); renderHint();
    document.body.classList.toggle('placing', !!app.state.place);
    document.body.classList.toggle('night', app.g.phase === 'night');
  }

  /** Cheap periodic update while the night runs. */
  function tick() {
    if (!app.g || !app.state.inGame) return;
    updateHud();
    if (app.g.phase === 'night' && app.g.night) { renderNight(); if (app.state.selActor != null) renderCard(); }
    renderHint();
  }

  return {
    el, toast, closeModal, showTitle, enter, refresh, tick, renderCard, showEvent, showSummary, showNotice, showIntro, showHelp, showMenu, showOver, showConfirmOpen,
    get modalKind() { return modalKind; },
    sfxClick() { sfx('click'); },
  };
}
