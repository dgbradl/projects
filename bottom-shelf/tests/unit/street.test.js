import { describe, it, expect } from 'vitest';
import * as Game from '../../src/game.js';
import { sceneFor } from '../../src/scenedata.js';
import { streetProps, eyesOpen, eyesBox } from '../../src/street.js';

const props = (env) => { const g = Game.newGame('demo'); const sc = sceneFor(g); return { sc, list: streetProps(sc, g, env) }; };

describe('street props', () => {
  it('gives every solid prop what a sprite needs: an id, a signature and room to paint in', () => {
    for (const night of [false, true]) {
      const { list } = props({ t: 1, night });
      const solid = list.filter((o) => o.f);
      expect(solid.length).toBeGreaterThan(8);
      const ids = new Set();
      for (const o of solid) {
        expect(typeof o.id).toBe('string');
        expect(ids.has(o.id)).toBe(false);
        ids.add(o.id);
        expect(typeof o.sig).toBe('string');
        expect(o.box.length).toBe(4);
        expect(o.box[2]).toBeGreaterThan(o.box[0]);
        expect(o.box[3]).toBeGreaterThan(o.box[1]);
        expect(o.box.every(Number.isFinite)).toBe(true);
        expect(Number.isFinite(o.k)).toBe(true);
      }
    }
  });

  it('has pigeons by day and none at night', () => {
    expect(props({ t: 1, night: false }).list.filter((o) => /^pigeon/.test(o.id || '')).length).toBe(3);
    expect(props({ t: 1, night: true }).list.filter((o) => /^pigeon/.test(o.id || '')).length).toBe(0);
  });

  it('paints the passing car in one place and slides it along the road', () => {
    const at = (t) => props({ t, night: true }).list.find((o) => o.id === 'car');
    const a = at(1), b = at(2);
    expect(a && b).toBeTruthy();
    expect(a.box).toEqual(b.box);          // the same sprite...
    expect(a.sig).toBe(b.sig);
    expect(a.dx).not.toBe(b.dx);           // ...somewhere else
    expect(a.dy * 2).toBeCloseTo(a.dx);    // along the iso x axis
    expect(a.alpha).toBeGreaterThan(0);
    expect(a.alpha).toBeLessThanOrEqual(1);
    expect(at(16)).toBeUndefined();        // and the road is empty between cars
  });

  it('keeps the soft stuff (smoke, steam) out of the sprites', () => {
    const { list } = props({ t: 1, night: false });
    expect(list.some((o) => o.fx && !o.f)).toBe(true);                 // manhole steam is nothing but
    expect(list.find((o) => o.id === 'barrel').fx).toBeTruthy();       // the drum smokes by day
    expect(props({ t: 1, night: true }).list.find((o) => o.id === 'barrel').fx).toBeFalsy();
  });

  it('opens the eyes in the dumpster only at night', () => {
    expect(eyesOpen({ t: 1, night: false })).toBeFalsy();
    expect(eyesOpen({ t: 1, night: true })).toBe(true);
    const { sc } = props({ t: 1, night: true });
    const b = eyesBox(sc);
    expect(b[2] - b[0]).toBeGreaterThan(10);
  });
});
