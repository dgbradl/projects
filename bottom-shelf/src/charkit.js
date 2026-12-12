// The character construction kit: outlined primitives, soft shading, a small
// IK solver, shared faces, glasses and the two-legged rig most kinds stand on.
//
// Everything is drawn with the feet at (0,0), y up = negative, facing screen
// right in a three-quarter view. Shading is top-to-bottom only, so a mirrored
// figure is still lit correctly; the renderer adds the directional light.

import { rr, shade } from './iso.js';
import { DRINKS } from './defs.js';

export const TAU = Math.PI * 2;
export const OUT = 'rgba(20,14,38,0.66)';
const LW = 0.85;

function edge(ctx, outline) {
  if (!outline) return;
  ctx.strokeStyle = typeof outline === 'string' ? outline : OUT;
  ctx.lineWidth = LW;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function blob(ctx, x, y, w, h, col, r = 3, outline = true) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = col;
  ctx.fill();
  edge(ctx, outline);
}
export function dot(ctx, x, y, r, col, outline = false) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  edge(ctx, outline);
}
export function oval(ctx, x, y, rx, ry, col, outline = false, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  edge(ctx, outline);
}
export function line(ctx, x1, y1, x2, y2, col, w = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}
/** A stroked quadratic: start, control, end. */
export function arc3(ctx, x1, y1, cx, cy, x2, y2, col, w = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}
export function shape(ctx, pts, col, outline = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  edge(ctx, outline);
}
/** Fill (and outline) whatever path is current. */
export function paint(ctx, col, outline = true) {
  ctx.fillStyle = col;
  ctx.fill();
  edge(ctx, outline);
}
/** Text that stays readable when the figure is mirrored. */
export function label(ctx, text, x, y, o, font, col) {
  ctx.save();
  ctx.translate(x, y);
  if (o.flip) ctx.scale(-1, 1);
  ctx.fillStyle = col; ctx.font = font; ctx.textAlign = 'center';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** Top-lit vertical gradient of one colour. */
export function vg(ctx, col, y0, y1, a = 0.13, b = -0.2) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, shade(col, a));
  g.addColorStop(1, shade(col, b));
  return g;
}
/** Ball shading: a highlight high on the form, falling off to the rim. */
export function rg(ctx, col, x, y, r, a = 0.16, b = -0.2) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.5, r * 0.1, x, y, r * 1.2);
  g.addColorStop(0, shade(col, a));
  g.addColorStop(0.5, col);
  g.addColorStop(1, shade(col, b));
  return g;
}
/** A soft glow that costs one gradient instead of a blur. */
export function halo(ctx, x, y, r, col, a = 0.7) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** An outlined, round-jointed tube through the given points, with a sheen along its lit side. */
export function limb(ctx, pts, w, col, hi = 0.13) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = (ox, oy) => {
    ctx.beginPath();
    ctx.moveTo(pts[0] + ox, pts[1] + oy);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] + ox, pts[i + 1] + oy);
  };
  path(0, 0);
  ctx.strokeStyle = OUT; ctx.lineWidth = w + LW * 1.9; ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  if (hi) {
    path(-w * 0.16, -w * 0.08);
    ctx.strokeStyle = `rgba(255,255,255,${hi})`; ctx.lineWidth = w * 0.34; ctx.stroke();
  }
}

/** Two-bone IK. Returns [jointX, jointY, endX, endY]; `bend` (±1) picks the side the joint folds to. */
export function ik(x0, y0, x1, y1, l1, l2, bend) {
  let dx = x1 - x0, dy = y1 - y0;
  let d = Math.hypot(dx, dy) || 0.001;
  const max = l1 + l2 - 0.02;
  if (d > max) { x1 = x0 + (dx / d) * max; y1 = y0 + (dy / d) * max; dx = x1 - x0; dy = y1 - y0; d = max; }
  const a = Math.atan2(dy, dx);
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [x0 + Math.cos(a + bend * A) * l1, y0 + Math.sin(a + bend * A) * l1, x1, y1];
}

// ───────────────────────── glasses ─────────────────────────

const GLASS = 'rgba(214,232,255,0.5)';
const RIM = 'rgba(240,248,255,0.85)';

/** A little glass, bottom-centre at (x,y). `left` is how full it is. */
export function drawGlass(ctx, x, y, id, left = 1, t = 0) {
  const d = DRINKS[id];
  if (!d) return;
  const col = d.color;
  const fill = Math.max(0.12, left);
  ctx.lineCap = 'round';
  switch (d.glass) {
    case 'pint': {
      const taper = (yy) => 1.75 + ((y - yy) / 8) * 0.75;
      const lv = y - 0.7 - 6.4 * fill;
      shape(ctx, [x - taper(lv), lv, x + taper(lv), lv, x + 1.75, y - 0.6, x - 1.75, y - 0.6], col, false);
      shape(ctx, [x - 2.5, y - 8, x + 2.5, y - 8, x + 1.9, y, x - 1.9, y], GLASS, false);
      if (left > 0.45) { blob(ctx, x - 2.7, lv - 1.5, 5.4, 2.3, '#fff8e6', 1.1, false); dot(ctx, x - 1.4, lv - 1.5, 1, '#fff8e6'); dot(ctx, x + 1, lv - 1.7, 1.1, '#fff8e6'); }
      line(ctx, x - 1.5, y - 6.4, x - 1.2, y - 1.6, 'rgba(255,255,255,0.6)', 0.6);
      break;
    }
    case 'shot':
      shape(ctx, [x - 1.25, y - 0.5 - 3 * fill, x + 1.25, y - 0.5 - 3 * fill, x + 1.05, y - 0.5, x - 1.05, y - 0.5], col, false);
      shape(ctx, [x - 1.7, y - 4.2, x + 1.7, y - 4.2, x + 1.3, y, x - 1.3, y], GLASS, false);
      line(ctx, x - 1.7, y - 4.2, x + 1.7, y - 4.2, RIM, 0.5);
      break;
    case 'rocks':
      ctx.fillStyle = col; ctx.fillRect(x - 2.1, y - 0.6 - 3.3 * fill, 4.2, 3.3 * fill);
      if (left > 0.3) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x - 1.4, y - 3.4, 1.7, 1.7); ctx.fillRect(x + 0.1, y - 2.5, 1.5, 1.5); }
      blob(ctx, x - 2.5, y - 4.8, 5, 4.8, GLASS, 0.7, false);
      line(ctx, x - 2.5, y - 4.8, x + 2.5, y - 4.8, RIM, 0.5);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 2.5, y - 0.9, 5, 0.9);
      break;
    case 'wine':
      line(ctx, x, y, x, y - 4, RIM, 0.8);
      line(ctx, x - 1.9, y, x + 1.9, y, RIM, 0.9);
      ctx.beginPath(); ctx.ellipse(x, y - 6.2, 2.5 * Math.min(1, 0.55 + fill * 0.6), 2.9 * fill, 0, 0, Math.PI); ctx.fillStyle = col; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y - 6.2, 2.7, 3.1, 0, 0, TAU); ctx.fillStyle = GLASS; ctx.fill();
      arc3(ctx, x - 1.7, y - 7.6, x - 2.2, y - 6, x - 1.5, y - 4.6, 'rgba(255,255,255,0.7)', 0.5);
      break;
    case 'cocktail':
      line(ctx, x, y, x, y - 4, RIM, 0.8);
      line(ctx, x - 1.9, y, x + 1.9, y, RIM, 0.9);
      shape(ctx, [x - 3 * fill - 0.4, y - 4.2 - 3.2 * fill, x + 3 * fill + 0.4, y - 4.2 - 3.2 * fill, x, y - 4.1], col, false);
      shape(ctx, [x - 3.6, y - 8, x + 3.6, y - 8, x, y - 3.8], GLASS, false);
      line(ctx, x - 3.6, y - 8, x + 3.6, y - 8, RIM, 0.5);
      line(ctx, x + 0.4, y - 5.4, x + 2.9, y - 9.6, '#e8d9b0', 0.5);
      dot(ctx, x + 2.2, y - 8.4, 1, '#7dbb3c'); dot(ctx, x + 2.5, y - 8.6, 0.35, '#c0392b');
      break;
    case 'flute':
      line(ctx, x, y, x, y - 3, RIM, 0.8);
      line(ctx, x - 1.6, y, x + 1.6, y, RIM, 0.9);
      shape(ctx, [x - 1.15, y - 3.4 - 5.6 * fill, x + 1.15, y - 3.4 - 5.6 * fill, x + 0.6, y - 3.3, x - 0.6, y - 3.3], col, false);
      shape(ctx, [x - 1.6, y - 9.6, x + 1.6, y - 9.6, x + 0.8, y - 3, x - 0.8, y - 3], GLASS, false);
      for (let i = 0; i < 3; i++) dot(ctx, x - 0.5 + i * 0.5, y - 4.4 - ((t * 3 + i * 1.7) % 4.4) * fill, 0.3, 'rgba(255,255,255,0.8)');
      break;
    default: { // weird: a stoppered flask of something that glows
      const pulse = 0.5 + 0.5 * Math.sin(t * 4 + x);
      halo(ctx, x, y - 3.4, 7 + pulse * 2.5, col, 0.55);
      dot(ctx, x, y - 3.4, 3.3, col);
      dot(ctx, x, y - 3.4, 3.3, GLASS);
      ctx.fillStyle = GLASS; ctx.fillRect(x - 1, y - 8.2, 2, 2.6);
      ctx.fillStyle = '#9a6a3a'; ctx.fillRect(x - 1.1, y - 9.2, 2.2, 1.2);
      dot(ctx, x - 1.1, y - 4.4, 0.9, 'rgba(255,255,255,0.85)');
      dot(ctx, x + 1, y - 2.4 - pulse, 0.5, 'rgba(255,255,255,0.6)');
    }
  }
}

/** A drink in a hand: slightly larger than the bar's glasses, tipped when sipped. */
export function heldGlass(ctx, x, y, o, tip = 0) {
  if (o.back || !o.drink) return;
  ctx.save();
  ctx.translate(x, y);
  if (tip) ctx.rotate(tip);
  ctx.scale(1.18, 1.18);
  drawGlass(ctx, 0, 0, o.drink, o.left ?? 1, o.t);
  ctx.restore();
}

/** A server's tray with one drink on it. */
export function heldTray(ctx, x, y, o) {
  if (o.back || !o.carry) return;
  oval(ctx, x, y, 7.2, 2.4, '#8f95a3', true);
  oval(ctx, x, y - 0.7, 7.2, 2.4, '#c9cedb', true);
  ctx.save();
  ctx.translate(x, y - 1.2);
  ctx.scale(1.12, 1.12);
  drawGlass(ctx, 0, 0, o.carry, 1, o.t);
  ctx.restore();
}

// ───────────────────────── motion ─────────────────────────

/** Everything about how a body is moving this instant. */
export function pose(o) {
  const sd = o.seed || 0, t = o.t || 0;
  const ph = (o.walk || 0) * 5.2;
  const m = !!o.moving && !o.sit;
  const s = m ? Math.sin(ph) : 0, c = m ? Math.cos(ph) : 0;
  let dip = m ? Math.abs(s) * 0.5 : 0;
  let jx = 0;
  let breath = m ? 0 : (0.5 + 0.5 * Math.sin(t * 2.2 + sd * 1.7)) * 0.6;
  let beat = 0;
  if (o.anim === 'dance') { beat = Math.sin(t * 7 + sd); dip = Math.abs(beat) * 2.4; jx = Math.sin(t * 3.5 + sd) * 1.4; breath = 0; }
  if (o.anim === 'brawl') { jx = Math.sin(t * 37 + sd) * 2.2; dip = Math.abs(Math.sin(t * 23 + sd)) * 1.8; breath = 0; }
  if (o.anim === 'work') { dip = Math.abs(Math.sin(t * 9 + sd)) * 0.9; breath = 0; }
  return {
    ph, s, c, dip, jx, breath, beat, moving: m,
    s0: s * 3.8, s1: -s * 3.8,                           // near / far foot swing
    l0: Math.max(0, c) * 1.9, l1: Math.max(0, -c) * 1.9, // a foot lifts while it swings forward
    a0: -s * 3.2, a1: s * 3.2,                           // hands swing against the legs
  };
}

// ───────────────────────── faces ─────────────────────────

/** One word for how someone feels, from mood and what they are doing. */
export function expr(o) {
  if (o.anim === 'brawl') return 'angry';
  if (o.sipping) return 'sip';
  const m = o.mood ?? 50;
  if (o.anim === 'dance' || m >= 82) return 'joy';
  if (m >= 60) return 'happy';
  if (m >= 36) return 'ok';
  return 'sad';
}

/**
 * A pair of eyes centred on (x,y). q: gap, rx, ry, white, iris, pr (pupil r),
 * lid (skin colour for heavy lids), brow (colour, or false), expr, glow.
 */
export function eyes(ctx, x, y, o, q = {}) {
  if (o.back) return;
  const e = q.expr || expr(o);
  const gap = q.gap ?? 2.9, rx = q.rx ?? 1.8, ry = q.ry ?? 2.3;
  const dk = q.ink || '#1a1426';
  const xs = [x - gap, x + gap];
  ctx.lineCap = 'round';
  if (o.blink || (e === 'joy' && q.squint !== false)) {
    ctx.strokeStyle = dk; ctx.lineWidth = 1;
    for (const ex of xs) {
      ctx.beginPath();
      if (o.blink) { ctx.moveTo(ex - rx, y + 0.2); ctx.quadraticCurveTo(ex, y + 1.3, ex + rx, y + 0.2); }
      else ctx.arc(ex, y + 1.3, rx + 0.1, Math.PI * 1.13, Math.PI * 1.87);
      ctx.stroke();
    }
  } else {
    xs.forEach((ex, i) => {
      const w = i ? rx * 0.92 : rx;
      oval(ctx, ex, y, w, ry, q.white || '#fff');
      ctx.strokeStyle = 'rgba(20,14,38,0.6)'; ctx.lineWidth = 0.5; ctx.stroke();
      const px = ex + 0.4, py = y + (e === 'sad' ? 0.55 : 0.2);
      dot(ctx, px, py, q.pr ?? 1.2, q.iris || dk);
      if (q.iris) dot(ctx, px, py, (q.pr ?? 1.2) * 0.5, dk);
      dot(ctx, px - 0.42, py - 0.55, 0.42, '#fff');
      if (q.liner) { ctx.beginPath(); ctx.ellipse(ex, y, w + 0.3, ry + 0.3, 0, 0, TAU); ctx.strokeStyle = '#0c0a14'; ctx.lineWidth = 0.9; ctx.stroke(); }
      if (q.lash) { const d = i ? 1 : -1; line(ctx, ex + d * w * 0.75, y - ry * 0.7, ex + d * (w + 1), y - ry - 0.5, dk, 0.6); }
      if (e === 'sad' && q.lid) {
        ctx.beginPath(); ctx.ellipse(ex, y, w + 0.25, ry + 0.25, 0, Math.PI * 1.07, Math.PI * 1.93); ctx.closePath();
        ctx.fillStyle = q.lid; ctx.fill();
        ctx.strokeStyle = dk; ctx.lineWidth = 0.5; ctx.stroke();
      }
    });
  }
  if (q.brow === false) return;
  const tilt = e === 'sad' ? -1 : e === 'angry' ? 1.25 : 0;
  const up = e === 'joy' || e === 'happy' ? -0.55 : e === 'angry' ? 0.7 : 0;
  const by = y - ry - 1.3 + up;
  ctx.strokeStyle = q.brow || dk; ctx.lineWidth = q.browW ?? 0.95;
  ctx.beginPath();
  ctx.moveTo(xs[0] - rx - 0.1, by - tilt * 0.45); ctx.quadraticCurveTo(xs[0], by - 0.5, xs[0] + rx * 0.9, by + tilt * 0.75);
  ctx.moveTo(xs[1] + rx - 0.1, by - tilt * 0.45); ctx.quadraticCurveTo(xs[1], by - 0.5, xs[1] - rx * 0.9, by + tilt * 0.75);
  ctx.stroke();
}

/** A mouth centred on (x,y). q: w, ink, expr. */
export function mouth(ctx, x, y, o, q = {}) {
  if (o.back) return;
  const e = q.expr || expr(o);
  const w = q.w ?? 2.6;
  const dk = q.ink || 'rgba(64,22,30,0.92)';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = dk; ctx.lineWidth = 0.95;
  ctx.beginPath();
  switch (e) {
    case 'joy':
      ctx.moveTo(x - w, y - 0.5); ctx.lineTo(x + w, y - 0.5);
      ctx.bezierCurveTo(x + w, y + 3.7, x - w, y + 3.7, x - w, y - 0.5);
      ctx.fillStyle = '#5b1a26'; ctx.fill();
      ctx.lineWidth = 0.6; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - w + 0.7, y - 0.35, w * 2 - 1.4, 1);
      oval(ctx, x + 0.1, y + 2.1, w * 0.5, 0.75, '#e2707e');
      return;
    case 'happy':
      ctx.moveTo(x - w, y - 0.1); ctx.quadraticCurveTo(x, y + 2.7, x + w, y - 0.1);
      break;
    case 'sad':
      ctx.moveTo(x - w * 0.8, y + 1.9); ctx.quadraticCurveTo(x, y - 0.4, x + w * 0.8, y + 1.9);
      break;
    case 'angry':
      blob(ctx, x - w, y - 0.5, w * 2, 2.5, '#fff', 0.9, dk);
      line(ctx, x - w + 0.4, y + 0.75, x + w - 0.4, y + 0.75, dk, 0.45);
      line(ctx, x, y - 0.3, x, y + 1.8, dk, 0.45);
      return;
    case 'sip':
      oval(ctx, x + 0.8, y + 0.9, 1.15, 1.35, '#4a1620');
      return;
    default:
      ctx.moveTo(x - w * 0.7, y + 0.5); ctx.quadraticCurveTo(x, y + 1.5, x + w * 0.7, y + 0.5);
  }
  ctx.stroke();
}

export function blush(ctx, x, y, o, gap = 4.9, a = 0.3) {
  if (o.back) return;
  const e = expr(o);
  if (e !== 'joy' && e !== 'happy' && !(o.left != null && o.left < 0.5)) return;
  oval(ctx, x - gap, y, 1.7, 1.1, `rgba(240,84,96,${a})`);
  oval(ctx, x + gap, y, 1.5, 1.1, `rgba(240,84,96,${a})`);
}

// ───────────────────────── the two-legged rig ─────────────────────────

/** Outline of the torso for the metrics `m` — also used to clip clothing patterns. */
export function torsoPath(ctx, m, pad = 0) {
  const { y0, by, bw, waist, belly } = m;
  const t = bw / 2 + pad, b = waist / 2 + pad, r = m.round ?? Math.min(4.4, bw / 3);
  ctx.beginPath();
  ctx.moveTo(-t + r, y0 - pad);
  ctx.lineTo(t - r, y0 - pad);
  ctx.quadraticCurveTo(t, y0 - pad, t + 0.2, y0 + r);
  ctx.quadraticCurveTo(t + 0.5 + belly * 1.6, (y0 + by) / 2 + 2.5, b + belly * 0.4, by - 1.8);
  ctx.quadraticCurveTo(b + belly * 0.3, by + 0.7 + pad, b - 2.2, by + 0.7 + pad);
  ctx.lineTo(-b + 2.2, by + 0.7 + pad);
  ctx.quadraticCurveTo(-b, by + 0.7 + pad, -b, by - 1.8);
  ctx.lineTo(-t - 0.2, y0 + r);
  ctx.quadraticCurveTo(-t, y0 - pad, -t + r, y0 - pad);
  ctx.closePath();
}

export function clipTorso(ctx, m, fn) {
  ctx.save();
  torsoPath(ctx, m);
  ctx.clip();
  fn();
  ctx.restore();
}

/** A shoe with its sole on the ground at y, toe pointing +x. */
export function shoe(ctx, x, y, col, k = 1) {
  const w = 7 * k, h = 3.3 * k;
  ctx.beginPath();
  ctx.moveTo(x - 2.5 * k, y);
  ctx.lineTo(x - 2.5 * k, y - h * 0.72);
  ctx.quadraticCurveTo(x - 2.3 * k, y - h, x - 0.3 * k, y - h);
  ctx.quadraticCurveTo(x + w * 0.42, y - h * 0.98, x + w - 2.6 * k, y - h * 0.42);
  ctx.quadraticCurveTo(x + w - 2.2 * k, y, x + w - 3.2 * k, y);
  ctx.closePath();
  paint(ctx, col);
  line(ctx, x - 2.3 * k, y - 0.15, x + w - 3 * k, y - 0.15, 'rgba(0,0,0,0.38)', 0.7);
  arc3(ctx, x + 0.6 * k, y - h * 0.8, x + w * 0.36, y - h * 0.82, x + w - 3.6 * k, y - h * 0.42, 'rgba(255,255,255,0.3)', 0.55);
}

function legs(ctx, s, m, o) {
  const { by, p, legH } = m;
  const lc = s.legs, far = shade(lc, -0.17), sh = s.shoe || '#1c1a22';
  const w = s.legW ?? 4.9;
  const k = s.shoeK ?? 1;
  if (o.sit) {
    if (o.back) return;
    const L = legH * 0.5 + 0.4;
    for (const near of [0, 1]) {
      const hx = near ? 1.4 : -1.8, kx = hx + 7.4, ky = by - 1.2 + (near ? 0.5 : -0.7);
      const fx = kx + (near ? 0.8 : -0.5), fy = ky + L + 1.6;
      limb(ctx, [hx, by - 1.8, kx, ky, fx, fy], w, near ? lc : far);
      if (s.cuff) line(ctx, fx - w / 2 + 0.2, fy - 0.2, fx + w / 2 - 0.2, fy - 0.2, s.cuff, 1.5);
      shoe(ctx, fx + 0.2, fy + 3, near ? sh : shade(sh, -0.15), k);
    }
    return;
  }
  const L = (legH - 0.6) / 2 + 0.1;
  for (const [hx, sw, lift, col, sc] of [[-2.5, p.s1, p.l1, far, shade(sh, -0.15)], [2.3, p.s0, p.l0, lc, sh]]) {
    const fx = hx + sw, fy = -2 - lift;
    const [kx, ky, ex, ey] = ik(hx, by - 1, fx, fy, L, L, -1);
    limb(ctx, [hx, by - 1, kx, ky, ex, ey], w, col);
    if (s.cuff) line(ctx, ex - w / 2 + 0.2, ey - 0.3, ex + w / 2 - 0.2, ey - 0.3, s.cuff, 1.5);
    shoe(ctx, ex + 0.3, ey + 2, sc, k);
  }
}

/** Where the two hands want to be: [near, far]. */
export function reach(m, o) {
  const { bw, sy, hy, p } = m;
  const nsx = bw / 2 - 1, fsx = -bw / 2 + 1.2;
  const sd = o.seed || 0;
  let near = [nsx + 2 + p.a0, sy + 11.9];
  let far = [fsx - 1.5 + p.a1, sy + 11.7];
  if (o.sit) { near = [nsx + 4.4, sy + 9.6]; far = [fsx + 4.6, sy + 9.2]; }
  const holding = o.drink || o.carry || o.hold;
  if (holding) near = [bw / 2 + 4.8, sy + 6.4];
  if (o.carry) near = [bw / 2 + 4.6, sy + 3.2];
  if (o.anim === 'dance') {
    near = [bw / 2 + 3.4 + p.beat * 1.6, hy - 5 - Math.abs(p.beat) * 2.2];
    far = [-bw / 2 - 3.8 + p.beat * 1.6, hy - 4 - Math.abs(Math.cos(o.t * 7 + sd)) * 2.2];
  }
  if (o.anim === 'brawl') { near = [bw / 2 + 5.4 + Math.sin(o.t * 30 + sd) * 3.6, sy + 1.2]; far = [fsx + 6.5, sy + 3.4 + Math.cos(o.t * 30 + sd) * 1.5]; }
  if (o.anim === 'work') { near = [bw / 2 + 3.6, sy + 5 + Math.sin(o.t * 16 + sd) * 2.5]; far = [fsx + 7, sy + 7.5 - Math.sin(o.t * 16 + sd) * 1.6]; }
  if (o.sipping) near = [m.fx + 7.4, hy + 9.4];
  return [near, far];
}

function arm(ctx, s, m, x0, target, isFar) {
  const L = s.armL ?? 6.2;
  const w = s.armW ?? 4.1;
  const [ex, ey, hx, hY] = ik(x0, m.sy, target[0], target[1], L, L, 1);
  const sleeve = isFar ? shade(s.arm, -0.17) : s.arm;
  const skin = isFar ? shade(s.hand, -0.1) : s.hand;
  if (s.sleeve === 'none') limb(ctx, [x0, m.sy, ex, ey, hx, hY], w - 0.5, skin);
  else if (s.sleeve === 'short') {
    limb(ctx, [x0, m.sy, ex, ey, hx, hY], w - 0.6, skin);
    limb(ctx, [x0, m.sy, x0 + (ex - x0) * 0.62, m.sy + (ey - m.sy) * 0.62], w + 0.3, sleeve);
  } else {
    limb(ctx, [x0, m.sy, ex, ey, hx, hY], w, sleeve);
    if (s.cuffArm) line(ctx, hx - (hx - ex) * 0.22, hY - (hY - ey) * 0.22, hx - (hx - ex) * 0.1, hY - (hY - ey) * 0.1, s.cuffArm, w + 0.2);
  }
  return [hx, hY, ex, ey];
}

/**
 * Shared two-legged body. `s` gives colours and sizes and may supply hooks:
 * behind, under (after legs), torso, collar, head, hair, face, hat, front —
 * each called (ctx, m, o), `front` also with the near hand's position.
 */
export function humanoid(ctx, s, o) {
  const p = pose(o);
  const legH = s.legH ?? 12, bw = s.bw ?? 13.5, bh = s.bh ?? 16, hr = s.hr ?? 8.6;
  ctx.translate(p.jx, 0);
  const by = (o.sit ? -9 : -legH) + p.dip;
  const y0 = by - bh - p.breath;
  const hy = y0 - hr + (s.neck ?? 1.7) + (o.anim === 'dance' ? -Math.abs(p.beat) * 0.6 : 0);
  const m = { by, y0, bw, bh, hr, hy, sy: y0 + 3.3, p, legH, waist: s.waist ?? bw * 0.88, belly: s.belly ?? 0, fx: s.faceX ?? 2.2, round: s.round };
  const hand = s.hand || s.skin || '#ddd';
  const rig = { ...s, hand, arm: s.arm || s.body };
  if (s.behind) s.behind(ctx, m, o);

  if (!s.noLegs) legs(ctx, s, m, o);
  if (s.under) s.under(ctx, m, o);

  let [near, far] = reach(m, o);
  const aimed = s.aim && s.aim(m, o);
  if (aimed) near = aimed;
  const aimedFar = s.aimFar && s.aimFar(m, o);
  if (aimedFar) far = aimedFar;
  if (!s.noArms) {
    const [fx, fy] = arm(ctx, rig, m, -bw / 2 + 1.2, far, true);
    dot(ctx, fx, fy, 2.1, shade(hand, -0.1), true);
  }

  // torso
  torsoPath(ctx, m);
  paint(ctx, vg(ctx, s.body, y0, by + 1));
  if (s.torso) s.torso(ctx, m, o);
  // belt line where the legs meet the top
  if (s.belt) { clipTorso(ctx, m, () => { ctx.fillStyle = s.belt; ctx.fillRect(-bw, by - 2.1, bw * 2, 2.2); }); if (!o.back) blob(ctx, 1.2, by - 2.3, 2.4, 2.2, '#d9c27a', 0.5, false); }
  // the head's shadow on the shoulders
  clipTorso(ctx, m, () => oval(ctx, 0.8, y0 + 0.6, bw * 0.42, 3, 'rgba(14,8,40,0.24)'));
  if (s.collar) s.collar(ctx, m, o);

  // head
  if (s.head) s.head(ctx, m, o);
  else {
    if (o.back) { dot(ctx, -hr + 0.4, hy + 1.4, 2, shade(s.skin, -0.1), true); dot(ctx, hr - 0.4, hy + 1.4, 2, shade(s.skin, -0.1), true); }
    oval(ctx, 0, hy, hr, hr * 1.03, rg(ctx, s.skin, 0, hy, hr), true);
    if (s.hair) s.hair(ctx, m, o);
    if (!o.back) {
      dot(ctx, -hr + 2.5, hy + 1.7, 2.15, shade(s.skin, -0.05), true);
      arc3(ctx, -hr + 2.9, hy + 0.8, -hr + 1.7, hy + 1.8, -hr + 2.9, hy + 2.7, shade(s.skin, -0.3), 0.6);
      blush(ctx, m.fx, hy + 3.5, o);
      eyes(ctx, m.fx, hy + 0.5, o, { lid: s.skin, brow: s.brow, ...s.eyes });
      if (!s.noNose) arc3(ctx, m.fx + 0.5, hy + 1.9, m.fx + 2.3, hy + 3.2, m.fx + 0.4, hy + 3.5, shade(s.skin, -0.34), 0.75);
      if (!s.noMouth) mouth(ctx, m.fx + 0.3, hy + 5.1, o);
    }
    if (s.face) s.face(ctx, m, o);
    if (s.hat) s.hat(ctx, m, o);
  }

  // near arm, and whatever it is holding
  if (!s.noArms) {
    const [hx, hY, ex, ey] = arm(ctx, rig, m, bw / 2 - 1, near, false);
    if (o.sipping) heldGlass(ctx, hx + 0.4, hY + 1, o, -0.85);
    else heldGlass(ctx, hx + 1.4, hY + 2.6, o);
    heldTray(ctx, hx + 1.5, hY - 1.6, o);
    if (s.front) s.front(ctx, m, o, hx, hY, ex, ey);
    dot(ctx, hx, hY, 2.2, hand, true);
    if (s.frontTop) s.frontTop(ctx, m, o, hx, hY);
  }
}
