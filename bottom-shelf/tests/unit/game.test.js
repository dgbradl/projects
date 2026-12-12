// Headless tests over the simulation: generation is deterministic and valid,
// the bar can be edited, nights run to completion, and saves round-trip.
import { describe, it, expect } from 'vitest';
import * as Game from '../../src/game.js';
import { RNG, hashStr } from '../../src/rng.js';
import { ITEMS, DRINK_IDS, ARCH_IDS } from '../../src/defs.js';
import { itemCells, canPlace, findPath } from '../../src/grid.js';
import { genLook, genBarName } from '../../src/gen.js';

const SEEDS = ['demo', 'greasy-otter-42', 'haunted-teapot-17', 'neon-moth-88', 'x'];

/** A sensible owner: keeps the cheap stuff stocked, takes the first option. */
function restock(g) {
  for (const id of DRINK_IDS) {
    if (g.stock[id] < 20 && g.menu[id]) Game.buyStock(g, id, 12);
  }
}

describe('rng', () => {
  it('is deterministic per seed', () => {
    const a = new RNG(1234), b = new RNG(1234), c = new RNG(1235);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    const seqC = Array.from({ length: 50 }, () => c.next());
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });

  it('hashes strings stably', () => {
    expect(hashStr('bottom shelf')).toBe(hashStr('bottom shelf'));
    expect(hashStr('bottom shelf')).not.toBe(hashStr('top shelf'));
  });
});

describe('generation', () => {
  it('builds the same bar from the same seed', () => {
    for (const seed of SEEDS) {
      expect(Game.serialize(Game.newGame(seed))).toBe(Game.serialize(Game.newGame(seed)));
    }
    expect(Game.serialize(Game.newGame('demo'))).not.toBe(Game.serialize(Game.newGame('demo2')));
  });

  it('names things', () => {
    const rng = new RNG(7);
    for (let i = 0; i < 40; i++) expect(genBarName(rng).length).toBeGreaterThan(3);
  });

  it('lays out a usable dive: in bounds, no overlaps, bar and seats reachable', () => {
    for (let n = 0; n < 60; n++) {
      const g = Game.newGame(`layout-${n}`);
      const { w, h, doorX } = g.room;
      const seen = new Set();
      for (const item of g.items) {
        expect(ITEMS[item.type], item.type).toBeTruthy();
        for (const c of itemCells(item)) {
          expect(c.x).toBeGreaterThanOrEqual(0);
          expect(c.y).toBeGreaterThanOrEqual(0);
          expect(c.x).toBeLessThan(w);
          expect(c.y).toBeLessThan(h);
          const key = `${c.x},${c.y}`;
          expect(seen.has(key), `overlap at ${key} in layout-${n}`).toBe(false);
          seen.add(key);
        }
      }
      const G = Game.grid(g);
      expect(G.bars.length).toBeGreaterThan(0);
      expect(G.seats.length).toBeGreaterThan(0);
      expect(G.free(doorX, h - 1)).toBe(true);
      for (const seat of G.seats) {
        expect(findPath(G, doorX, h, seat.x, seat.y), `no path to seat in layout-${n}`).toBeTruthy();
      }
    }
  });

  it('gives every archetype a look the renderer knows how to draw', async () => {
    const { drawChar, charHeight } = await import('../../src/chars.js');
    // A canvas context that accepts anything: enough to prove no pose throws.
    const sink = () => new Proxy(function () {}, {
      get: (t, k) => (k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : sink()),
      set: () => true,
      apply: () => sink(),
    });
    const poses = [
      { dir: 0 }, { dir: 1, moving: true, walk: 1.3 }, { dir: 2 }, { dir: 3, moving: true, walk: 2.1 },
      { dir: 0, sit: true, drink: 'swill', left: 0.6, lift: 14 }, { dir: 1, drink: 'cocktail', sipping: true },
      { dir: 2, sit: true, drink: 'wine', left: 0.2 }, { dir: 0, anim: 'dance' }, { dir: 3, anim: 'brawl' },
      { dir: 0, carry: 'whiskey' }, { dir: 1, mood: 5 }, { dir: 0, mood: 99, blink: true },
    ];
    const rng = new RNG(99);
    const looks = [];
    for (const id of ARCH_IDS) for (let i = 0; i < 6; i++) looks.push(genLook(rng, id));
    for (const g of [Game.newGame('demo'), Game.newGame('crew')]) {
      looks.push(...g.staff.map((s) => s.look), ...g.candidates.map((c) => c.look));
    }
    for (const kind of ['possum', 'octopus', 'shark', 'mascot', 'critic']) looks.push({ kind });
    looks.push({ kind: 'dino', variant: 'gator', skin: '#4a7a3a', shirt: '#18181c', flower: null, scale: 1.2 });
    for (const look of looks) {
      expect(charHeight(look)).toBeGreaterThan(10);
      for (const p of poses) {
        expect(() => drawChar(sink(), look, { t: 1.7, seed: 3, mood: 60, ...p }), `${look.kind}/${look.extra || ''} ${JSON.stringify(p)}`).not.toThrow();
      }
    }
  });
});

describe('running the bar by day', () => {
  it('buys stock and refuses what it cannot afford', () => {
    const g = Game.newGame('demo');
    const cash = g.cash, had = g.stock.swill;
    expect(Game.buyStock(g, 'swill', 12).ok).toBe(true);
    expect(g.stock.swill).toBe(had + 12);
    expect(g.cash).toBeLessThan(cash);
    g.cash = 0;
    expect(Game.buyStock(g, 'swill', 12).ok).toBe(false);
    expect(g.stock.swill).toBe(had + 12);
  });

  it('places furniture on free tiles only, and sells it back', () => {
    const g = Game.newGame('demo');
    const { w, h } = g.room;
    let spot = null;
    for (let y = 0; y < h && !spot; y++) for (let x = 0; x < w && !spot; x++) if (canPlace(g, 'crate', x, y, 0).ok) spot = { x, y };
    expect(spot).toBeTruthy();
    const cash = g.cash, seats = Game.grid(g).seats.length;
    const r = Game.placeItem(g, 'crate', spot.x, spot.y, 0);
    expect(r.ok).toBe(true);
    expect(g.cash).toBe(cash - ITEMS.crate.cost);
    expect(Game.grid(g).seats.length).toBeGreaterThanOrEqual(seats);
    expect(Game.placeItem(g, 'crate', spot.x, spot.y, 0).ok).toBe(false);   // occupied now
    expect(Game.placeItem(g, 'crate', -3, 0, 0).ok).toBe(false);            // off the floor
    expect(Game.sellItem(g, r.it.uid).ok).toBe(true);
    expect(g.cash).toBe(cash - ITEMS.crate.cost + Game.sellValue('crate'));
  });

  it('will not let you sell the only bar', () => {
    const g = Game.newGame('demo');
    const bars = g.items.filter((item) => ITEMS[item.type].cat === 'bar');
    for (const b of bars.slice(1)) Game.sellItem(g, b.uid);
    expect(Game.sellItem(g, bars[0].uid).ok).toBe(false);
  });
});

describe('nights', () => {
  it('run to closing time with sane books', () => {
    for (const seed of SEEDS) {
      const g = Game.newGame(seed);
      restock(g);
      const s = Game.runNight(g);
      expect(g.phase, seed).toBe('summary');
      expect(s).toBeTruthy();
      expect(s.guests).toBeGreaterThan(0);
      expect(s.served).toBeLessThanOrEqual(s.guests);
      expect(s.drinks).toBeGreaterThanOrEqual(s.served);
      expect(s.revenue).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(g.cash)).toBe(true);
      expect(g.rep).toBeGreaterThanOrEqual(0);
      expect(g.rep).toBeLessThanOrEqual(100);
      for (const id of DRINK_IDS) expect(g.stock[id]).toBeGreaterThanOrEqual(0);
    }
  });

  it('are deterministic for a given seed and the same choices', () => {
    const play = () => {
      const g = Game.newGame('greasy-otter-42');
      for (let d = 0; d < 3; d++) { restock(g); Game.runNight(g, () => 1); Game.nextDay(g); }
      return Game.serialize(g);
    };
    expect(play()).toBe(play());
  });

  it('survive a fortnight on every seed without the sim falling over', () => {
    for (const seed of SEEDS) {
      const g = Game.newGame(seed);
      for (let d = 0; d < 14 && g.phase !== 'over'; d++) {
        restock(g);
        Game.runNight(g, (ev) => d % ev.choices.length);
        expect(g.phase).toBe('summary');
        Game.nextDay(g);
        expect(['day', 'over']).toContain(g.phase);
        expect(Number.isFinite(g.cash)).toBe(true);
        expect(Number.isFinite(g.rep)).toBe(true);
      }
      expect(g.history.length).toBeGreaterThan(0);
    }
  });
});

/** Open the doors and run until at least `k` guests are inside, waving events through. */
function openUntil(g, k) {
  Game.startNight(g);
  for (let i = 0; i < 4000 && g.phase === 'night'; i++) {
    const n = g.night;
    if (n.event) { if (!n.event.result) Game.resolveEvent(g, 0); Game.dismissEvent(g); }
    Game.tick(g, 0.05);
    if (g.phase === 'night' && g.night.patrons.filter((p) => p.inside && !p.gone && p.state !== 'leave').length >= k) return g.night;
  }
  return null;
}
const inside = (n) => n.patrons.filter((p) => p.inside && !p.gone && p.state !== 'leave');

describe('balance and fairness', () => {
  it('never generates a room where furniture walls off part of the floor', () => {
    for (let i = 0; i < 300; i++) {
      const g = Game.newGame(`walls-${i}`);
      const G = Game.grid(g);
      for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) if (G.free(x, y)) expect(G.reach[y * G.w + x], `walls-${i} @${x},${y}`).toBe(1);
      expect(Game.derived(g).blocked).toBe(0);
      expect(Game.derived(g).capacity).toBeGreaterThanOrEqual(8);
    }
  });

  it('hiring a server does not make service slower', () => {
    const pour = (withServer) => {
      let drinks = 0, walked = 0;
      for (const seed of ['demo', 'neon-moth-88', 'x', 'busy-1', 'busy-2', 'busy-3']) {
        const g = Game.newGame(seed);
        g.cash = 5000; g.rep = 30;
        if (withServer) {
          const i = g.candidates.findIndex((c) => c.role === 'server');
          expect(i).toBeGreaterThanOrEqual(0);
          expect(Game.hire(g, i).ok).toBe(true);
        }
        for (let d = 0; d < 2; d++) {
          for (const id of DRINK_IDS) if (g.menu[id] && g.stock[id] < 60) Game.buyStock(g, id, 48);
          const s = Game.runNight(g);
          drinks += s.drinks; walked += s.walked;
          Game.nextDay(g);
        }
      }
      return { drinks, walked };
    };
    const solo = pour(false), helped = pour(true);
    expect(helped.drinks).toBeGreaterThanOrEqual(solo.drinks * 0.95);
    expect(helped.walked).toBeLessThanOrEqual(solo.walked + 4);
  });

  it('prices follow the going rate until the owner sets one by hand', () => {
    const g = Game.newGame('demo');
    expect(g.autoPrice).toBe(true);
    for (const id of DRINK_IDS) expect(g.prices[id]).toBe(Game.fairPrice(g, id));
    g.tier = 2;
    Game.syncPrices(g);
    expect(g.prices.swill).toBe(Game.fairPrice(g, 'swill'));
    Game.setPrice(g, 'swill', 1);
    expect(g.autoPrice).toBe(false);
    Game.syncPrices(g);
    expect(g.prices.swill).toBe(1);
    Game.setAutoPrice(g, true);
    expect(g.prices.swill).toBe(Game.fairPrice(g, 'swill'));
  });

  it('warns about seats nobody can reach', () => {
    const g = Game.newGame('corner-2');              // a seed whose back corner starts empty
    expect(Game.derived(g).blocked).toBe(0);
    g.cash = 999;
    // a stool in the corner, boxed in by crates
    expect(Game.placeItem(g, 'stool', 0, 0, 0).ok).toBe(true);
    for (const [x, y] of [[1, 0], [0, 1], [1, 1]]) expect(Game.placeItem(g, 'crate', x, y, 0).ok).toBe(true);
    expect(Game.derived(g).blocked).toBeGreaterThan(0);
  });
});

describe('the owner at night', () => {
  it('can stand the room a round: costs cash, lifts moods, then needs a breather', () => {
    const g = Game.newGame('demo');
    restock(g);
    const n = openUntil(g, 3);
    expect(n).toBeTruthy();
    const guests = inside(n);
    for (const p of guests) p.mood = 40;
    const cash = g.cash, cost = Game.roundCost(g);
    expect(cost).toBeGreaterThan(0);
    expect(Game.buyRound(g).ok).toBe(true);
    expect(g.cash).toBe(cash - cost);
    for (const p of guests) expect(p.mood).toBeGreaterThan(40);
    expect(Game.roundWait(g)).toBeGreaterThan(0);
    expect(Game.buyRound(g).ok).toBe(false);
    g.cash = 0;
    n.roundAt = 0;
    expect(Game.buyRound(g).ok).toBe(false);
  });

  it('can comp a guest exactly once, out of real stock', () => {
    const g = Game.newGame('demo');
    restock(g);
    const n = openUntil(g, 2);
    const p = inside(n).find((q) => q.state !== 'brawl');
    p.mood = 30;
    const id = Game.compFor(g, p);
    expect(id).toBeTruthy();
    const stock = g.stock[id];
    expect(Game.comp(g, p).ok).toBe(true);
    expect(g.stock[id]).toBe(stock - 1);
    expect(p.mood).toBeGreaterThan(30);
    expect(Game.compFor(g, p)).toBeNull();
    expect(Game.comp(g, p).ok).toBe(false);
    for (const k of DRINK_IDS) g.stock[k] = 0;
    const q = inside(n).find((o) => o !== p);
    if (q) expect(Game.comp(g, q).ok).toBe(false);
  });

  it('can show a guest the door', () => {
    const g = Game.newGame('demo');
    restock(g);
    const n = openUntil(g, 2);
    const p = inside(n)[0];
    expect(Game.eject(g, p).ok).toBe(true);
    expect(p.state).toBe('leave');
    expect(p.settled).toBe(true);
    expect(Game.eject(g, p).ok).toBe(false);
  });

  it('can break up a fight before anything gets broken', () => {
    const g = Game.newGame('demo');
    restock(g);
    const n = openUntil(g, 3);
    let br = null;
    for (let i = 0; i < 400 && !br; i++) { br = Game.debugBrawl(g); if (!br) Game.tick(g, 0.05); }
    expect(br).toBeTruthy();
    if (br.hero) return;                       // a guest got there first; nothing for the owner to do
    expect(Game.breakUp(g, br).ok).toBe(true);
    expect(br.stopped).toBe(true);
    expect(Game.breakUp(g, br).ok).toBe(false);
    const dmg = n.stats.damages;
    for (let i = 0; i < 200 && n.brawls.includes(br); i++) {
      if (n.event) { if (!n.event.result) Game.resolveEvent(g, 0); Game.dismissEvent(g); }
      Game.tick(g, 0.05);
    }
    expect(n.brawls.includes(br)).toBe(false);
    expect(n.stats.damages).toBe(dmg);
  });

  it('does nothing once the bar is shut', () => {
    const g = Game.newGame('demo');
    expect(Game.buyRound(g).ok).toBe(false);
    expect(Game.compFor(g, null)).toBeNull();
    expect(Game.breakUp(g, {}).ok).toBe(false);
  });
});

describe('guests', () => {
  it('never share a name with someone else in the room', () => {
    for (const seed of SEEDS) {
      const g = Game.newGame(seed);
      g.rep = 40;
      restock(g);
      Game.startNight(g);
      for (let i = 0; i < 3600 && g.phase === 'night'; i++) {
        const n = g.night;
        if (n.event) { if (!n.event.result) Game.resolveEvent(g, 0); Game.dismissEvent(g); }
        Game.tick(g, 0.05);
        if (g.phase !== 'night' || i % 40) continue;
        const names = g.night.patrons.map((p) => p.name);
        expect(new Set(names).size, `${seed}: ${names.join(', ')}`).toBe(names.length);
      }
    }
  });
});

describe('closing summary', () => {
  it('says what guests grumbled about', () => {
    const g = Game.newGame('demo');
    for (const id of DRINK_IDS) g.stock[id] = 0;     // open with a bare shelf
    const s = Game.runNight(g);
    expect(Array.isArray(s.gripes)).toBe(true);
    expect(s.gripes.length).toBeGreaterThan(0);
    expect(s.gripes[0][0]).toBe('stock');
    expect(s.gripes[0][1]).toBeGreaterThan(0);
    for (let i = 1; i < s.gripes.length; i++) expect(s.gripes[i][1]).toBeLessThanOrEqual(s.gripes[i - 1][1]);
  });

  it('has little to report after a well-run night', () => {
    const g = Game.newGame('demo');
    restock(g);
    const s = Game.runNight(g);
    const total = s.gripes.reduce((a, [, c]) => a + c, 0);
    expect(total).toBeLessThanOrEqual(s.guests);
    expect(s.gripes.find(([k]) => k === 'stock')).toBeUndefined();
  });
});

describe('saves', () => {
  it('round-trip, and the loaded game plays on exactly like the original', () => {
    const a = Game.newGame('haunted-teapot-17');
    restock(a); Game.runNight(a); Game.nextDay(a);
    const saved = Game.serialize(a);
    const b = Game.deserialize(saved);
    expect(b).toBeTruthy();
    expect(Game.serialize(b)).toBe(saved);
    for (const g of [a, b]) { restock(g); Game.runNight(g); Game.nextDay(g); }
    expect(Game.serialize(b)).toBe(Game.serialize(a));
  });

  it('reject saves from another version', () => {
    const g = Game.newGame('demo');
    const old = JSON.stringify({ ...JSON.parse(Game.serialize(g)), v: Game.SAVE_VERSION + 1 });
    expect(Game.deserialize(old)).toBeNull();
  });
});
