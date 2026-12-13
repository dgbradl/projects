import { describe, it, expect, afterEach } from 'vitest';
import { style, fitDensity, samplesFor, snapColour, pixelate, outline, SpriteCache } from '../../src/pixel.js';

// Pixels the way a little-endian Uint32 view of canvas bytes holds them.
const rgba = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const parts = (v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];

/** A drawing of W×H art pixels at ss samples each way, painted by paint(sampleX, sampleY). */
function drawing(W, H, ss, paint) {
  const src = new Uint32Array(W * ss * H * ss);
  for (let y = 0; y < H * ss; y++) for (let x = 0; x < W * ss; x++) src[y * W * ss + x] = paint(x, y) >>> 0;
  return src;
}

describe('sprite palette', () => {
  it('leaves black, white and mid grey alone', () => {
    expect(snapColour(0, 0, 0)).toEqual([0, 0, 0]);
    expect(snapColour(255, 255, 255)).toEqual([255, 255, 255]);
    const [r, g, b] = snapColour(128, 128, 128);
    expect(r).toBe(g); expect(g).toBe(b);
  });

  it('is stable: a snapped colour snaps to itself', () => {
    for (const c of [[200, 40, 60], [12, 90, 160], [250, 220, 40], [90, 200, 120], [70, 60, 90], [33, 33, 40]]) {
      const once = snapColour(...c);
      // allow the rounding of one 8-bit step on the way back through HSL
      const twice = snapColour(...once);
      twice.forEach((v, i) => expect(Math.abs(v - once[i])).toBeLessThanOrEqual(2));
    }
  });

  it('folds near-identical shades into one colour', () => {
    expect(snapColour(201, 41, 60)).toEqual(snapColour(203, 42, 61));
  });

  it('keeps a colour recognisable', () => {
    const [r, g, b] = snapColour(210, 50, 40);
    expect(r).toBeGreaterThan(160); expect(g).toBeLessThan(100); expect(b).toBeLessThan(100);
  });
});

describe('pixelate', () => {
  it('fills exactly the art pixels a solid block covers, and reports its box', () => {
    const W = 5, H = 4, ss = 3;
    const src = drawing(W, H, ss, (x, y) => (x >= 3 && x < 9 && y >= 3 && y < 9 ? rgba(255, 0, 0) : 0));
    const out = new Uint32Array(W * H);
    expect(pixelate(src, W, H, out, ss)).toEqual([1, 1, 2, 2]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const inside = x >= 1 && x <= 2 && y >= 1 && y <= 2;
      expect(out[y * W + x] >>> 24, `${x},${y}`).toBe(inside ? 255 : 0);
    }
    expect(parts(out[1 * W + 1])).toEqual([...snapColour(255, 0, 0), 255]);
  });

  it('returns null and clears the output when nothing is drawn', () => {
    const out = new Uint32Array(6).fill(0xffffffff);
    expect(pixelate(new Uint32Array(6 * 9), 3, 2, out, 3)).toBeNull();
    expect([...out]).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('needs at least half of a pixel covered', () => {
    // one art pixel, 3×3 samples: 4 covered is not enough, 5 is
    const cover = (n) => { const s = new Uint32Array(9); for (let i = 0; i < n; i++) s[i] = rgba(0, 0, 255); return s; };
    const out = new Uint32Array(1);
    expect(pixelate(cover(4), 1, 1, out, 3)).toBeNull();
    expect(pixelate(cover(5), 1, 1, out, 3)).toEqual([0, 0, 0, 0]);
    // 2×2 samples: 1 is not enough, 2 is
    const two = (n) => { const s = new Uint32Array(4); for (let i = 0; i < n; i++) s[i] = rgba(0, 0, 255); return s; };
    expect(pixelate(two(1), 1, 1, out, 2)).toBeNull();
    expect(pixelate(two(2), 1, 1, out, 2)).toEqual([0, 0, 0, 0]);
  });

  it('takes the colour most of the pixel is covered by, never a blend', () => {
    const red = rgba(255, 0, 0), blue = rgba(0, 0, 255);
    const out = new Uint32Array(1);
    pixelate(Uint32Array.from([blue, red, red, blue, red, red, blue, red, red]), 1, 1, out, 3);
    expect(parts(out[0])).toEqual([...snapColour(255, 0, 0), 255]);
    pixelate(Uint32Array.from([blue, blue, red, blue, blue, red, blue, red, red]), 1, 1, out, 3);
    expect(parts(out[0])).toEqual([...snapColour(0, 0, 255), 255]);
  });

  it('keeps see-through things see-through, in flat steps', () => {
    const out = new Uint32Array(1);
    pixelate(new Uint32Array(9).fill(rgba(200, 220, 255, 120)), 1, 1, out, 3);
    expect(out[0] >>> 24).toBe(128);
    pixelate(new Uint32Array(9).fill(rgba(200, 220, 255, 230)), 1, 1, out, 3);
    expect(out[0] >>> 24).toBe(255);
    // too faint to count as drawn at all
    expect(pixelate(new Uint32Array(9).fill(rgba(200, 220, 255, 30)), 1, 1, out, 3)).toBeNull();
  });
});

describe('outline', () => {
  it('rings a filled pixel on its four sides and leaves the corners', () => {
    const W = 3, H = 3, px = new Uint32Array(9);
    px[4] = rgba(240, 200, 60);
    outline(px, W, H, new Uint32Array(9));
    expect(px[4]).toBe(rgba(240, 200, 60));
    for (const i of [1, 3, 5, 7]) {
      const [r, g, b, a] = parts(px[i]);
      expect(a).toBe(255);
      expect(r + g + b).toBeLessThan(240 + 200 + 60);   // darker than what it outlines
      expect(r).toBeLessThan(90);
    }
    for (const i of [0, 2, 6, 8]) expect(px[i]).toBe(0);
  });

  it('gives a see-through shape a see-through outline, and a faint one none', () => {
    const glass = new Uint32Array(3); glass[1] = rgba(200, 220, 255, 128);
    outline(glass, 3, 1, new Uint32Array(3));
    expect(glass[0] >>> 24).toBe(128); expect(glass[2] >>> 24).toBe(128);
    const mist = new Uint32Array(3); mist[1] = rgba(200, 220, 255, 64);
    outline(mist, 3, 1, new Uint32Array(3));
    expect(mist[0]).toBe(0); expect(mist[2]).toBe(0);
  });

  it('does not outline an outline', () => {
    const px = new Uint32Array(5); px[2] = rgba(10, 200, 10);
    outline(px, 5, 1, new Uint32Array(5));
    expect(px[0]).toBe(0); expect(px[4]).toBe(0);
    expect(px[1] >>> 24).toBe(255); expect(px[3] >>> 24).toBe(255);
  });
});

describe('density', () => {
  const saved = { ...style };
  afterEach(() => Object.assign(style, saved));

  it('puts each art pixel on a whole number of device pixels', () => {
    for (const grain of [1, 2]) for (const dpr of [1, 1.25, 1.5, 2, 3]) for (const zoom of [0.45, 0.8, 1.28, 1.7, 2.6]) {
      style.grain = grain;
      const s = zoom * dpr;
      fitDensity(s, dpr);
      const k = s / style.px;
      expect(Math.abs(k - Math.round(k)), `grain ${grain} dpr ${dpr} zoom ${zoom}`).toBeLessThan(1e-9);
      expect(k).toBeGreaterThanOrEqual(1);
    }
  });

  it('makes fine pixels about one CSS pixel and chunky ones about two', () => {
    style.grain = 1; fitDensity(1.7 * 2, 2); expect(style.px).toBeCloseTo(1.7);
    style.grain = 2; fitDensity(1.7 * 2, 2); expect(style.px).toBeCloseTo(0.85);
    style.grain = 1; fitDensity(1.7, 1); expect(style.px).toBeCloseTo(1.7);
  });

  it('will not make sprites too coarse to have a face', () => {
    style.grain = 2; fitDensity(0.6 * 3, 3);   // a phone, zoomed well out
    expect(style.px).toBeGreaterThanOrEqual(0.8);
  });

  it('leaves a pinned density alone', () => {
    style.px = 1.5; style.locked = true;
    fitDensity(9, 2);
    expect(style.px).toBe(1.5);
  });

  it('samples coarse sprites more finely than fine ones', () => {
    expect(samplesFor(0.85)).toBeGreaterThan(samplesFor(1.7));
    expect(samplesFor(1.7)).toBeGreaterThanOrEqual(2);
  });
});

describe('world sprites', () => {
  afterEach(() => { style.px = 1; style.locked = false; });

  // Stands in for the canvas work: runs the painting, reports nothing drawn.
  const stub = () => ({ box: null, small: null, render(W, H, tx, ty, density, draw) { draw({}); } });
  const BOX = [0, 0, 10, 10];
  const setup = (env) => {
    const cache = new SpriteCache(stub());
    const frame = (patch = {}) => { Object.assign(env, patch); cache.begin(env); };
    return { cache, frame };
  };

  it('paints a still thing once, however many frames pass', () => {
    const { cache, frame } = setup({ t: 0, night: false });
    let n = 0;
    for (let i = 0; i < 30; i++) { frame({ t: i / 60 }); cache.get('stool', 'a', BOX, () => { n++; }); }
    expect(n).toBe(1);
  });

  it('repaints when something the painting read has changed, and only then', () => {
    const { cache, frame } = setup({ t: 0, night: false, music: false });
    let n = 0;
    const paint = (c, env) => { n++; return env.night; };
    frame(); cache.get('lamp', 'a', BOX, paint);
    frame({ music: true }); cache.get('lamp', 'a', BOX, paint);
    expect(n).toBe(1);
    frame({ night: true }); cache.get('lamp', 'a', BOX, paint);
    expect(n).toBe(2);
    frame(); cache.get('lamp', 'a', BOX, paint);
    expect(n).toBe(2);
  });

  it('runs animated things at a few frames a second, not sixty', () => {
    const { cache, frame } = setup({ t: 0 });
    let n = 0;
    const seen = new Set();
    for (let i = 0; i < 120; i++) { frame({ t: i / 60 }); cache.get('jukebox', 'a', BOX, (c, env) => { n++; seen.add(env.t); }); }
    expect(n).toBeGreaterThanOrEqual(10);
    expect(n).toBeLessThanOrEqual(14);
    expect(seen.size).toBe(n);
  });

  it('starts over when the thing itself changes or the pixel size does', () => {
    const { cache, frame } = setup({ t: 0 });
    let n = 0;
    const paint = () => { n++; };
    frame(); cache.get('table', 'at 1,1', BOX, paint);
    frame(); cache.get('table', 'at 2,1', BOX, paint);
    expect(n).toBe(2);
    style.px = 2;
    frame(); cache.get('table', 'at 2,1', BOX, paint);
    expect(n).toBe(3);
  });

  it('puts refreshes off when a frame is over budget, but never for long', () => {
    const { cache, frame } = setup({ t: 0, night: false });
    let n = 0;
    const paint = (c, env) => { n++; return env.night; };
    frame(); cache.get('sign', 'a', BOX, paint);
    let waited = 0;
    for (; waited < 20 && n === 1; waited++) { frame({ night: true }); cache.spent = cache.budget + 1; cache.get('sign', 'a', BOX, paint); }
    expect(waited).toBeGreaterThan(1);
    expect(waited).toBeLessThan(10);
    expect(n).toBe(2);
  });

  it('hands back nothing for a new sprite when the frame is badly over, so the caller can draw it plain', () => {
    const { cache, frame } = setup({ t: 0 });
    let n = 0;
    frame(); cache.spent = cache.hard + 1;
    expect(cache.get('booth', 'a', BOX, () => { n++; })).toBe(null);
    expect(n).toBe(0);
    frame();
    expect(cache.get('booth', 'a', BOX, () => { n++; })).not.toBe(null);
    expect(n).toBe(1);
  });

  it('paints everything at once when asked to rush, for that frame only', () => {
    const { cache, frame } = setup({ t: 0 });
    frame(); cache.rush(); cache.spent = 500;
    expect(cache.get('wall', 'a', BOX, () => {})).not.toBe(null);
    frame(); cache.spent = 500;
    expect(cache.get('door', 'a', BOX, () => {})).toBe(null);
  });

  it('repaints in its turn when its stamp changes (state that does not come from env)', () => {
    const { cache, frame } = setup({ t: 0 });
    let n = 0;
    const paint = () => { n++; };
    frame(); cache.get('meter', 'a', BOX, paint, { stamp: false });
    frame(); cache.get('meter', 'a', BOX, paint, { stamp: false });
    expect(n).toBe(1);
    frame(); cache.get('meter', 'a', BOX, paint, { stamp: true });
    frame(); cache.get('meter', 'a', BOX, paint, { stamp: true });
    expect(n).toBe(2);
  });

  it('paints a new sprite however late the frame is, if it must', () => {
    const { cache, frame } = setup({ t: 0 });
    let n = 0;
    frame(); cache.spent = cache.hard + 1;
    expect(cache.get('road', 'a', BOX, () => { n++; }, { must: true })).not.toBe(null);
    expect(n).toBe(1);
  });

  it('draws at a density of its own when given a scale', () => {
    const seen = [];
    const cache = new SpriteCache({ box: null, small: null, render(W, H, tx, ty, density, draw) { seen.push(density); draw({}); } });
    style.px = 1.5;
    cache.begin({ t: 0 }); cache.get('tower', 'a', BOX, () => {}, { scale: 0.5 });
    cache.begin({ t: 0 }); cache.get('tower', 'a', BOX, () => {}, { scale: 0.5 });
    expect(seen).toEqual([0.75]);
    style.px = 3;
    cache.begin({ t: 0 }); cache.get('tower', 'a', BOX, () => {}, { scale: 0.5 });
    expect(seen).toEqual([0.75, 1.5]);
  });

  it('can paint a thing as it would look under other conditions, and keeps that version apart', () => {
    const { cache, frame } = setup({ t: 0, night: false, weather: 'clear' });
    const saw = [];
    const paint = (c, env) => { saw.push(`${env.night}/${env.weather}`); };
    frame(); cache.get('shop@n', 'a', BOX, paint, { as: { night: true } });
    expect(saw).toEqual(['true/clear']);
    // night falling for real changes nothing for it: it never depended on the frame's night
    frame({ night: true }); cache.get('shop@n', 'a', BOX, paint, { as: { night: true } });
    expect(saw.length).toBe(1);
    // ...but what it read from the frame itself still counts
    frame({ weather: 'rain' }); cache.get('shop@n', 'a', BOX, paint, { as: { night: true } });
    expect(saw).toEqual(['true/clear', 'true/rain']);
  });

  it('says whether a sprite is ready without painting it', () => {
    const { cache, frame } = setup({ t: 0, night: false });
    let n = 0;
    const paint = (c, env) => { n++; return env.night; };
    frame();
    expect(cache.fresh('roof', 'a')).toBe(false);
    expect(n).toBe(0);
    cache.get('roof', 'a', BOX, paint);
    expect(cache.fresh('roof', 'a')).toBe(true);
    expect(cache.fresh('roof', 'b')).toBe(false);
    frame({ night: true });
    expect(cache.fresh('roof', 'a')).toBe(false);
    expect(n).toBe(1);
  });

  it('keeps a sprite that is only asked after from being forgotten', () => {
    const { cache, frame } = setup({ t: 0 });
    frame(); cache.get('spare', 'a', BOX, () => {});
    for (let i = 0; i < 1300; i++) { frame(); cache.fresh('spare', 'a'); }
    expect(cache.map.has('spare')).toBe(true);
  });

  it('lets only one overdue refresh through in a frame that is over budget', () => {
    const { cache, frame } = setup({ t: 0, night: false });
    let n = 0;
    const paint = (c, env) => { n++; return env.night; };
    const ids = ['a', 'b', 'c', 'd'];
    frame(); for (const id of ids) cache.get(id, 's', BOX, paint);
    expect(n).toBe(4);
    const per = [];
    for (let i = 0; i < 12; i++) {
      frame({ night: true });
      const before = n;
      for (const id of ids) { cache.spent = cache.budget + 1; cache.get(id, 's', BOX, paint); }
      per.push(n - before);
    }
    expect(Math.max(...per)).toBe(1);
    expect(n).toBe(8);
  });

  it('forgets sprites that have not been drawn for a long while', () => {
    const { cache, frame } = setup({ t: 0 });
    frame(); cache.get('sold', 'a', BOX, () => {}); cache.get('kept', 'a', BOX, () => {});
    for (let i = 0; i < 1300; i++) { frame(); cache.get('kept', 'a', BOX, () => {}); }
    expect(cache.map.has('kept')).toBe(true);
    expect(cache.map.has('sold')).toBe(false);
  });
});
