// Procedural character art. Every patron and staff member is drawn from a
// `look` description with canvas primitives — no sprites, no images.
//
// drawChar(ctx, look, o) draws with the feet at (0,0). The art faces screen-right;
// `o.dir` (0 +x, 1 +y, 2 -x, 3 -y) picks mirroring and front/back views.

import { TAU } from './charkit.js';
import { human } from './people.js';
import { CRITTERS, HEIGHTS } from './critters.js';

export { drawGlass } from './charkit.js';
export { drawFrog } from './critters.js';

/** Everyone is drawn a little larger than their design size. */
const K = 1.1;
const KINDS = { human, ...CRITTERS };

/** How tall (px) a kind stands, for bubbles and picking. */
export function charHeight(look) {
  return (HEIGHTS[look.kind] || 47) * K * (look.scale || 1);
}

/**
 * Draw a character with feet at the current origin.
 * o: { dir, moving, walk, sit, drink, left, sipping, carry, anim, mood, blink, t, seed, shadow, lift }
 */
export function drawChar(ctx, look, o = {}) {
  const fn = KINDS[look.kind] || human;
  const s = (look.scale || 1) * K;
  const dir = o.dir ?? 0;
  const flip = dir === 1 || dir === 2;
  const back = dir >= 2;
  ctx.save();
  if (o.shadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 * s, 4.2 * s, 0, 0, TAU);
    ctx.fill();
  }
  if (o.lift) ctx.translate(0, -o.lift);
  ctx.scale(flip ? -s : s, s);
  fn(ctx, look, { t: 0, ...o, back, flip });
  ctx.restore();
}
