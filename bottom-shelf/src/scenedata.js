// Everything about the block that depends only on the seed and the room size:
// which buildings stand where, what the shops are called, where the street
// furniture goes. Pure data — the drawing lives in city.js, street.js, shell.js.

import { RNG, hash2, hashStr } from './rng.js';
import { PAD } from './grid.js';

export const WALL_H = 92;
export const ROAD = 6.6; // tiles of street in front of the bar (sidewalk + road)
export const SLAB_T = 54; // thickness of the floating city block
export const FONT = 'Impact, "Arial Black", "DejaVu Sans", sans-serif';

const ADS = [
  { a: 'INJURED BY A WIZARD?', b: 'CALL 555-FROG', bg: '#2c5f8a', fg: '#fff6d6', art: 'frog' },
  { a: 'PIGEON & PIGEON LAW', b: 'WE NEVER FORGET A FACE', bg: '#efe6cf', fg: '#1c1a22', art: 'bird' },
  { a: 'THE MOON', b: 'NOW 20% FULLER', bg: '#1b1b3a', fg: '#fbf3d6', art: 'moon' },
  { a: 'TIME TRAVEL INSURANCE', b: 'YOU ALREADY BOUGHT IT', bg: '#d9a441', fg: '#2a1a10', art: 'clock' },
  { a: 'GHOSTS BUY HOUSES', b: 'YOURS, SPECIFICALLY', bg: '#5b4a8a', fg: '#f4efff', art: 'ghost' },
  { a: 'SLIME-B-GONE', b: 'IT IS NOT GONE', bg: '#3f8a4a', fg: '#f4ffe6', art: 'slime' },
  { a: 'RACCOON COAT CO.', b: 'ONE SIZE FITS THREE', bg: '#8a4a3a', fg: '#fff0dc', art: 'coat' },
  { a: 'VISIT THE VOID', b: 'IT VISITS YOU BACK', bg: '#0f0d18', fg: '#ff5fa2', art: 'void' },
];
const SHOPS = [
  { name: 'PAWN', col: '#e0b040', art: 'pawn' }, { name: 'LAUNDRY', col: '#4ab8e0', art: 'wash' }, { name: 'VAPES', col: '#b06ae0', art: 'cloud' },
  { name: 'BAIL BONDS', col: '#e05a5a', art: 'bars' }, { name: 'KEYS CUT', col: '#5ae09a', art: 'key' }, { name: 'PSYCHIC', col: '#e06ac0', art: 'eye' },
];
const BLADES = ['HOTEL', 'LOANS', 'DINER', 'TAROT', 'LIQUOR', 'MOTEL'];
const FACADES = ['#8a6a5c', '#6f7684', '#94806a', '#7a6c86', '#66786c', '#8c7068', '#6a7280', '#9a6a52', '#75604e'];
const MATS = ['brick', 'brick', 'stucco', 'brick', 'panel'];

export function sceneFor(g) {
  const { w, h, doorX } = g.room;
  const key = `${g.seedStr}:${w}:${h}:${doorX}`;
  if (g._scene && g._scene.key === key) return g._scene;
  const seed = hashStr(g.seedStr + ':block');
  const rng = new RNG(seed || 7);
  const sc = { key, seed, w, h, doorX };
  sc.slab = { x0: -PAD, x1: w + PAD, y0: -3, y1: h + ROAD };

  const mk = (x0, x1, y0, y1, ht, i) => ({
    i, x0, x1, y0, y1, h: ht, col: FACADES[Math.floor(hash2(i, 3, seed) * FACADES.length)], seed: seed + i * 31,
    roof: Math.floor(hash2(i, 5, seed) * 5), mat: MATS[Math.floor(hash2(i, 6, seed) * MATS.length)],
    escape: hash2(i, 7, seed) > 0.45 && ht > 120, pipe: hash2(i, 8, seed) > 0.4,
  });
  // row of buildings behind the bar
  sc.back = [];
  let x = -PAD, i = 0;
  while (x < w + PAD) {
    let bw = Math.min(w + PAD - x, 3 + Math.floor(hash2(i, 1, seed) * 3));
    if (w + PAD - x - bw < 2) bw = w + PAD - x;
    sc.back.push(mk(x, x + bw, -3, 0, 136 + Math.floor(hash2(i, 2, seed) * 6) * 22, i));
    x += bw; i++;
  }
  // one of them carries a vertical neon sign that shows above the bar's wall
  const tall = sc.back.filter((b) => b.x0 >= 0 && b.x1 <= w + 3 && b.h >= 180);
  const bl = tall.length ? tall[Math.floor(rng.next() * tall.length)] : sc.back[Math.floor(sc.back.length / 2)];
  bl.blade = { text: rng.pick(BLADES), col: rng.pick(['#ff5a6a', '#56e0ff', '#ffd45a', '#9dff8a']), dead: 1 + Math.floor(rng.next() * 3) };
  bl.escape = false;
  // next-door neighbours on the left, flush with the bar's front
  sc.left = [mk(-PAD, -5, 0, h, 112 + Math.floor(rng.next() * 3) * 22, 40), mk(-5, 0, 0, h, 136 + Math.floor(rng.next() * 3) * 22, 41)];
  sc.left[0].shop = { ...rng.pick(SHOPS), shut: rng.next() > 0.55, awn: rng.pick(['#b8423a', '#3a7a5a', '#3a5a9a', '#c9903a']) };
  sc.left[1].shop = { ...rng.pick(SHOPS.filter((s) => s.name !== sc.left[0].shop.name)), shut: false, awn: rng.pick(['#b8423a', '#3a7a5a', '#3a5a9a', '#c9903a']) };
  sc.ad = rng.pick(ADS);
  sc.lampX = doorX + 4.4 < w + 3 ? doorX + 4.4 : doorX - 2.2;
  sc.hydrantX = doorX - 2.6;
  sc.car = { x: doorX >= w / 2 ? 0.2 : w - 2.6, col: rng.pick(['#9a3f3a', '#3a5f96', '#73737c', '#3f7450', '#c99a34', '#6a4a8a']) };
  sc.winX = doorX >= w / 2 ? 1 : w - 3;
  sc.shoe = { x: 1.3 + rng.next() * (w - 3), y: 1.3 + rng.next() * (h - 3) };
  sc.smell = { x: 0.5 + Math.floor(rng.next() * (w - 1)), y: 0.4 };
  sc.rat = rng.next();
  sc.bulbs = [];
  for (let by = 1.5; by < h - 0.4; by += 3) for (let bx = 1.5; bx < w - 0.4; bx += 3) sc.bulbs.push({ x: bx, y: by });
  // street furniture
  sc.tree = { x: -5.1, y: h + 1.42, seed: Math.floor(rng.next() * 1000) };
  sc.bin = { x: -1.4, y: h + 1.5 };
  sc.meter = { x: sc.car.x + 2.9, y: h + 1.78 };
  sc.pole = { x: w + 7.6, y: h + 1.7 };
  sc.barrel = { x: w + 5.3, y: h - 2.3 };
  sc.manhole = { x: doorX + 4.2, y: h + 3.3 };
  sc.cross = { x0: -PAD + 1.1, x1: -PAD + 2.9 };
  sc.cart = { x: w + 6.9, y: 2.3 };
  // far skyline in three depth layers
  sc.skyline = [];
  for (let L = 0; L < 3; L++) {
    for (let k = 0; k < 44; k++) {
      const s = seed + L * 977;
      sc.skyline.push({
        L, x: -1600 + k * 74 + hash2(k, 1, s) * 40, w: 30 + hash2(k, 2, s) * 56, h: 70 + hash2(k, 3, s) * (150 + L * 70),
        spire: hash2(k, 4, s) > 0.8, top: hash2(k, 5, s) > 0.55 ? 10 + hash2(k, 6, s) * 26 : 0, id: k + L * 100,
      });
    }
  }
  sc.tv = [];
  g._scene = sc;
  return sc;
}
