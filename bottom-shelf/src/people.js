// Humans: the regulars, the archetypes that are really just people in outfits,
// and the staff. Variety beyond what `gen.js` rolls (build, cut of the top,
// shoes) is derived from a hash of the look, so old saves pick it up for free.

import { shade } from './iso.js';
import { hashStr } from './rng.js';
import { TAU, OUT, blob, dot, oval, line, arc3, shape, paint, label, vg, halo, humanoid, clipTorso, eyes, mouth } from './charkit.js';

const PI = Math.PI;
const V = new WeakMap();
const STYLES = ['tee', 'tee', 'long', 'hoodie', 'jacket', 'stripe', 'shirt', 'jacket'];
const SHOES = ['#1c1a22', '#2c2118', '#e9e6df', '#7a2a2a', '#28364f', '#3a3a3a'];
const INNER = ['#f2efe6', '#2a2a32', '#d9b23a', '#c0483a', '#3a7a8a', '#e8e2d0'];
const BUILD = {
  avg: { bw: 13.5, waist: 12, belly: 0, legH: 12, bh: 16 },
  slim: { bw: 12.2, waist: 10.4, belly: 0, legH: 12.6, bh: 15.8 },
  stocky: { bw: 15, waist: 15, belly: 1.5, legH: 11.2, bh: 16.4 },
  tall: { bw: 13.6, waist: 11.8, belly: 0, legH: 13.6, bh: 16.6 },
  big: { bw: 17, waist: 14.6, belly: 0.4, legH: 12, bh: 17.2, armW: 5.3, legW: 5.6, armL: 6.6 },
};

function variant(l) {
  let v = V.get(l);
  if (v) return v;
  const h = hashStr(`${l.skin}|${l.hair}|${l.top}|${l.bottom}|${l.hairStyle}|${l.acc}|${l.hatCol}`);
  const pick = (arr, sh) => arr[(h >>> sh) % arr.length];
  v = {
    h,
    build: pick(['avg', 'avg', 'avg', 'slim', 'stocky', 'tall'], 0),
    style: pick(STYLES, 3),
    shoe: pick(SHOES, 7),
    inner: pick(INNER, 10),
    print: (h >>> 13) % 5,
    lash: (h >>> 16) % 5 < 2,
    cuff: (h >>> 19) % 4 === 0,
  };
  V.set(l, v);
  return v;
}

// ───────────────────────── hair ─────────────────────────

/** A cap of hair: an arc round the skull closed by a curved hairline. */
function cap(ctx, m, a0, a1, cx, cy, grow = 0.7) {
  const R = m.hr + grow;
  ctx.beginPath();
  ctx.arc(0, m.hy, R, a0 * PI, a1 * PI);
  ctx.quadraticCurveTo(cx, m.hy + cy, R * Math.cos(a0 * PI), m.hy + R * Math.sin(a0 * PI));
  ctx.closePath();
}

function shine(ctx, m, c, k = 1) {
  const top = m.hy - m.hr;
  arc3(ctx, -4.6 * k, top + 2.6, -1.2, top + 0.5, 2.8 * k, top + 1.5, shade(c, 0.34), 1.1);
}

const hatted = (l) => !!l.hat && l.hat !== 'bow';

function hairBehind(ctx, m, o, l) {
  const { hy, hr } = m, c = l.hair;
  if (l.hairStyle === 'afro') dot(ctx, -0.8, hy - 1.8, hr + (hatted(l) ? 2.4 : 4.3), vg(ctx, c, hy - hr - 6, hy + hr, 0.16, -0.22), true);
  if (l.hairStyle === 'long' && !o.back) blob(ctx, -hr - 1.2, hy - 4, hr * 2 - 0.5, hr + 9, vg(ctx, shade(c, -0.14), hy - 4, hy + hr + 7, 0.05, -0.2), 4.5);
}

function hairFront(ctx, m, o, l) {
  const { hy, hr } = m, c = l.hair, top = hy - hr;
  const g = vg(ctx, c, top - 3, hy + 4, 0.2, -0.14);
  const style = hatted(l) && ['afro', 'mohawk', 'bun'].includes(l.hairStyle) ? 'short' : l.hairStyle;
  switch (style) {
    case 'bald':
      oval(ctx, -2.4, top + 3.4, 3.2, 1.5, 'rgba(255,255,255,0.24)', false, -0.4);
      return;
    case 'afro':
      cap(ctx, m, 0.86, 1.9, 2, -5.4, 4.1); paint(ctx, g, false);
      for (let i = 0; i < 6; i++) arc3(ctx, -9 + i * 3.4, top - 1 + Math.abs(i - 2.5) * 1.3, -7.6 + i * 3.4, top - 3.2 + Math.abs(i - 2.5) * 1.3, -6 + i * 3.4, top - 1 + Math.abs(i - 2.5) * 1.3, shade(c, 0.22), 0.7);
      return;
    case 'mohawk':
      ctx.save(); ctx.globalAlpha *= 0.3; cap(ctx, m, 0.92, 1.86, 0.8, -9.6, 0.1); paint(ctx, '#1a1420', false); ctx.restore();
      shape(ctx, [-6.4, top + 3.4, -6.6, top - 4.4, -3.8, top - 0.8, -2.6, top - 7.4, -0.2, top - 1.6, 1.6, top - 8, 3.2, top - 1.2, 5.6, top - 5.4, 5.8, top + 2.8, 1, top + 1], vg(ctx, c, top - 8, top + 3, 0.25, -0.15));
      return;
    case 'slick':
      cap(ctx, m, 0.95, 1.84, 3.2, -8.8, 0.6); paint(ctx, g);
      arc3(ctx, -6, top + 4.2, -1.5, top + 1, 4.6, top + 2.4, shade(c, -0.3), 0.55);
      arc3(ctx, -7.2, top + 6.4, -3, top + 2.6, 2.4, top + 3.6, shade(c, -0.3), 0.5);
      break;
    case 'long':
      cap(ctx, m, 0.88, 1.9, 1.4, -9.6, 0.9); paint(ctx, g);
      blob(ctx, -hr - 1, hy - 2.6, 3.9, 12, g, 2, OUT);
      break;
    case 'bun':
      dot(ctx, -4.4, top - 1.4, 3.7, vg(ctx, c, top - 5, top + 2.4, 0.2, -0.16), true);
      cap(ctx, m, 0.9, 1.88, 0.8, -10, 0.8); paint(ctx, g);
      arc3(ctx, -6.2, top + 0.6, -4.4, top + 1.6, -2.6, top + 0.9, shade(c, -0.35), 0.8);
      break;
    default:
      cap(ctx, m, 0.9, 1.88, 0.8, -10, 0.8); paint(ctx, g);
      blob(ctx, -hr + 0.4, hy - 1.6, 2.2, 3.6, g, 1, false);
  }
  shine(ctx, m, c);
}

function hairBack(ctx, m, o, l) {
  const { hy, hr } = m, c = l.hair, top = hy - hr;
  const g = vg(ctx, c, top - 3, hy + hr, 0.18, -0.2);
  const style = hatted(l) && ['afro', 'mohawk', 'bun'].includes(l.hairStyle) ? (l.hairStyle === 'afro' ? 'puff' : 'short') : l.hairStyle;
  switch (style) {
    case 'bald':
      oval(ctx, -2.4, top + 3.4, 3.2, 1.5, 'rgba(255,255,255,0.2)', false, -0.4);
      return;
    case 'afro':
      dot(ctx, 0, hy - 1.8, hr + 4.3, vg(ctx, c, top - 6, hy + hr, 0.16, -0.22), true);
      return;
    case 'puff':
      dot(ctx, 0, hy - 1, hr + 2.4, g, true);
      return;
    case 'mohawk':
      ctx.save(); ctx.globalAlpha *= 0.3; ctx.beginPath(); ctx.arc(0, hy, hr, PI * 0.1, PI * 0.9, true); ctx.closePath(); paint(ctx, '#1a1420', false); ctx.restore();
      shape(ctx, [-2, hy + 4, -2.4, top - 5.5, 0, top - 8, 2.4, top - 5.5, 2, hy + 4], vg(ctx, c, top - 8, hy + 4, 0.25, -0.2));
      return;
    case 'long':
      // one sheet of hair from the crown down past the shoulders
      ctx.beginPath();
      ctx.arc(0, hy, hr + 0.9, PI, TAU);
      ctx.lineTo(hr + 1.1, hy + hr + 3);
      ctx.quadraticCurveTo(hr + 0.9, hy + hr + 6.6, hr - 3.4, hy + hr + 6.6);
      ctx.lineTo(-hr + 3.4, hy + hr + 6.6);
      ctx.quadraticCurveTo(-hr - 0.9, hy + hr + 6.6, -hr - 1.1, hy + hr + 3);
      ctx.closePath();
      paint(ctx, g);
      for (let i = -1; i <= 1; i++) arc3(ctx, i * 3.1, hy - 1, i * 3.8, hy + 6, i * 3.2, hy + hr + 5, shade(c, -0.22), 0.55);
      break;
    case 'bun':
      dot(ctx, 0, top - 1.2, 3.8, g, true);
    // falls through
    default:
      ctx.beginPath(); ctx.arc(0, hy, hr + 0.7, PI * 0.15, PI * 0.85, true); ctx.closePath(); paint(ctx, g);
  }
  shine(ctx, m, c);
}

// ───────────────────────── hats ─────────────────────────

export function hat(ctx, m, o, kind, col) {
  const { hy, hr } = m;
  const top = hy - hr;
  const g = vg(ctx, col, top - 8, hy, 0.2, -0.18);
  const dk = shade(col, -0.3);
  switch (kind) {
    case 'cap':
      ctx.beginPath(); ctx.arc(0, hy - 1.4, hr + 0.9, PI, TAU); ctx.closePath(); paint(ctx, g);
      arc3(ctx, -hr * 0.5, top - 0.2, 0, top - 1.6, hr * 0.5, top - 0.2, dk, 0.55);
      dot(ctx, 0, top - 0.7, 0.9, dk);
      if (!o.back) { blob(ctx, hr - 4.2, hy - 3, 10, 2.7, dk, 1.3); line(ctx, hr - 3, hy - 2.4, hr + 4.6, hy - 2.4, 'rgba(255,255,255,0.22)', 0.5); }
      else blob(ctx, -3, hy - 2.4, 6, 1.9, shade(col, -0.45), 0.9, false);
      break;
    case 'beanie':
      ctx.beginPath(); ctx.arc(0, hy - 2.2, hr + 1, PI, TAU); ctx.closePath(); paint(ctx, g);
      for (let i = -2; i <= 2; i++) arc3(ctx, i * 3.2, hy - 3.6, i * 2.7, top - 1.4, i * 1.2, top - 2.6, dk, 0.45);
      blob(ctx, -hr - 1.3, hy - 4.8, hr * 2 + 2.6, 3.8, shade(col, -0.14), 1.6);
      for (let i = -3; i <= 3; i++) line(ctx, i * 2.6, hy - 4.2, i * 2.6, hy - 1.7, 'rgba(0,0,0,0.2)', 0.5);
      dot(ctx, 0, top - 3.7, 2.1, shade(col, 0.3), true);
      break;
    case 'fedora':
      shape(ctx, [-hr + 1.4, top + 2, -hr + 2.4, top - 5.6, -1.4, top - 6.6, 0.6, top - 5.4, 3, top - 6.6, hr - 2.2, top - 5.4, hr - 1.2, top + 2], g);
      blob(ctx, -hr - 3.8, top + 1.2, hr * 2 + 7.6, 2.8, vg(ctx, col, top + 1, top + 4, 0.1, -0.25), 1.4);
      ctx.fillStyle = shade(col, -0.42); ctx.fillRect(-hr + 1.5, top - 0.9, hr * 2 - 2.9, 2.1);
      break;
    case 'bandana':
      ctx.beginPath(); ctx.arc(0, hy - 1.2, hr + 0.6, PI * 1.02, PI * 1.98); ctx.closePath(); paint(ctx, g);
      for (let i = 0; i < 5; i++) dot(ctx, -5.6 + i * 2.8, top + 2.2 + (i % 2) * 2, 0.5, 'rgba(255,255,255,0.75)');
      shape(ctx, [-hr + 0.6, hy - 2.6, -hr - 4.6, hy + 0.2, -hr - 1.8, hy + 1], col);
      shape(ctx, [-hr + 0.6, hy - 2, -hr - 3.2, hy + 3.4, -hr - 0.6, hy + 1.6], dk);
      dot(ctx, -hr + 0.6, hy - 1.8, 1.4, col, true);
      break;
    case 'top':
      blob(ctx, -5.4, top - 11, 10.8, 12.4, g, 1.4);
      blob(ctx, -8.6, top + 0.4, 17.2, 2.6, vg(ctx, col, top, top + 3, 0.1, -0.25), 1.3);
      ctx.fillStyle = '#a02a3a'; ctx.fillRect(-5, top - 2, 10, 2);
      line(ctx, -3.6, top - 9.6, -3.6, top - 3.2, 'rgba(255,255,255,0.16)', 1);
      break;
    case 'bow':
      shape(ctx, [-5.4, top - 3.4, 0, top - 0.2, -5.4, top + 2.8], col);
      shape(ctx, [5.4, top - 3.4, 0, top - 0.2, 5.4, top + 2.8], col);
      dot(ctx, 0, top - 0.2, 1.6, dk, true);
      break;
    default:
  }
}

function accessory(ctx, m, o, l) {
  if (o.back) return;
  const { hy, hr, fx } = m;
  const ey = hy + 0.5;
  switch (l.acc) {
    case 'glasses':
      for (const ex of [fx - 2.9, fx + 2.9]) { dot(ctx, ex, ey, 2.75, 'rgba(190,225,255,0.22)'); ctx.strokeStyle = '#1a1a22'; ctx.lineWidth = 0.8; ctx.stroke(); }
      line(ctx, fx - 0.4, ey - 0.4, fx + 0.4, ey - 0.4, '#1a1a22', 0.7);
      line(ctx, fx - 5.6, ey - 0.4, -hr + 3.2, ey - 0.2, '#1a1a22', 0.7);
      break;
    case 'shades':
      blob(ctx, fx - 5.6, ey - 2.3, 5.3, 4.2, '#14141c', 1.5, '#000');
      blob(ctx, fx + 0.3, ey - 2.3, 5, 4.2, '#14141c', 1.5, '#000');
      line(ctx, fx - 0.5, ey - 1.2, fx + 0.5, ey - 1.2, '#14141c', 0.9);
      line(ctx, fx - 5.4, ey - 1.2, -hr + 3.2, ey - 0.4, '#14141c', 0.8);
      line(ctx, fx - 4.6, ey - 1.2, fx - 3, ey + 0.6, 'rgba(255,255,255,0.4)', 0.55);
      line(ctx, fx + 1.3, ey - 1.2, fx + 2.9, ey + 0.6, 'rgba(255,255,255,0.4)', 0.55);
      break;
    case 'beard': {
      const g = vg(ctx, l.hair, hy, hy + hr + 2, 0.08, -0.2);
      ctx.beginPath();
      ctx.arc(0, hy + 0.4, hr + 0.3, PI * 0.04, PI * 0.92);
      ctx.quadraticCurveTo(-3.4, hy + 3, fx - 1.6, hy + 3.9);
      ctx.quadraticCurveTo(fx + 1.4, hy + 3.2, fx + 3.6, hy + 4.1);
      ctx.quadraticCurveTo(hr - 1, hy + 3.4, (hr + 0.3) * Math.cos(PI * 0.04), hy + 0.4 + (hr + 0.3) * Math.sin(PI * 0.04));
      ctx.closePath(); paint(ctx, g);
      mouth(ctx, fx + 0.3, hy + 5.4, o, { w: 2.1, ink: 'rgba(30,12,16,0.9)' });
      break;
    }
    case 'mustache':
      arc3(ctx, fx + 0.6, hy + 4.1, fx - 1.6, hy + 3.6, fx - 3, hy + 5, l.hair, 1.5);
      arc3(ctx, fx + 0.6, hy + 4.1, fx + 2.6, hy + 3.6, fx + 3.8, hy + 5, l.hair, 1.5);
      break;
    case 'monocle':
      ctx.strokeStyle = '#e6c14a'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(fx + 2.9, ey, 2.9, 0, TAU); ctx.stroke();
      arc3(ctx, fx + 4.8, ey + 2.2, fx + 6.4, hy + 6, fx + 4, hy + 9, '#e6c14a', 0.5);
      break;
    default:
  }
}

// ───────────────────────── outfits ─────────────────────────

/** Shirt-and-collar opening: a V of `inner` down the chest, optionally with a tie. */
export function vNeck(ctx, m, inner, depth = 8, tie) {
  const { y0 } = m;
  clipTorso(ctx, m, () => {
    shape(ctx, [-1.8, y0 - 1, 5.6, y0 - 1, 2.1, y0 + depth], inner, false);
    if (tie) shape(ctx, [1.2, y0 + 1.2, 3, y0 + 1.2, 3.5, y0 + depth + 1.5, 2.1, y0 + depth + 3.6, 0.7, y0 + depth + 1.5], tie, false);
  });
  if (tie) dot(ctx, 2.1, y0 + 1.5, 1.2, shade(tie, -0.2));
}

export function lapels(ctx, m, col, depth = 8) {
  const { y0 } = m;
  shape(ctx, [-2.4, y0 - 0.2, -3.6, y0 + 3.4, 2.1, y0 + depth, -0.6, y0 + 2], col, OUT);
  shape(ctx, [6.2, y0 - 0.2, 6.4, y0 + 3.6, 2.1, y0 + depth, 4.4, y0 + 2], col, OUT);
}

function buttons(ctx, x, ya, yb, n, col) {
  for (let i = 0; i < n; i++) dot(ctx, x, ya + ((yb - ya) * i) / Math.max(1, n - 1), 0.6, col);
}

function plain(ctx, m, o, l, v, style) {
  const { y0, by, bw } = m;
  const top = l.top, dk = shade(top, -0.26), lt = shade(top, 0.24);
  switch (style) {
    case 'hoodie':
      if (!o.back) {
        blob(ctx, -3.6, by - 7.4, 10.4, 5, shade(top, -0.1), 2, dk);
        line(ctx, 0.2, y0 + 1.4, -0.2, y0 + 6.4, '#f0ece0', 0.6); line(ctx, 3.6, y0 + 1.4, 4, y0 + 6, '#f0ece0', 0.6);
      } else oval(ctx, 0, y0 + 3.2, bw * 0.4, 4.2, shade(top, -0.14), dk);
      clipTorso(ctx, m, () => { ctx.fillStyle = shade(top, -0.16); ctx.fillRect(-bw, by - 1.5, bw * 2, 3); });
      break;
    case 'jacket':
      if (!o.back) {
        clipTorso(ctx, m, () => {
          shape(ctx, [-1.2, y0 - 1, 5.2, y0 - 1, 4.4, by + 2, -0.2, by + 2], v.inner, false);
          line(ctx, -1.2, y0, -0.2, by + 1, dk, 0.8); line(ctx, 5.2, y0, 4.4, by + 1, dk, 0.8);
        });
        blob(ctx, -bw / 2 + 1.6, by - 6.6, 3.4, 0.9, dk, 0.4, false);
      } else line(ctx, 0, y0 + 2, 0, by - 1, dk, 0.6);
      break;
    case 'stripe':
      clipTorso(ctx, m, () => { ctx.fillStyle = lt; for (let y = y0 + 3.2; y < by; y += 4) ctx.fillRect(-bw, y, bw * 2, 1.7); });
      break;
    case 'shirt':
      if (!o.back) { line(ctx, 2.1, y0 + 2, 2.1, by, dk, 0.6); buttons(ctx, 2.1, y0 + 4, by - 3, 4, 'rgba(255,255,255,0.75)'); blob(ctx, -bw / 2 + 1.8, y0 + 5, 3.2, 3.4, shade(top, -0.07), 0.6, dk); }
      break;
    case 'long':
      clipTorso(ctx, m, () => { ctx.fillStyle = dk; ctx.fillRect(-bw, by - 1.4, bw * 2, 3); });
      break;
    default: // tee
      if (o.back) break;
      if (v.print === 1) { dot(ctx, 1.6, y0 + 8.2, 2.7, lt); dot(ctx, 1.6, y0 + 8.2, 1.4, top); }
      else if (v.print === 2) clipTorso(ctx, m, () => { ctx.fillStyle = lt; ctx.fillRect(-bw, y0 + 6.2, bw * 2, 2.6); });
      else if (v.print === 3) label(ctx, '★', 1.6, y0 + 10.6, o, 'bold 6.5px sans-serif', lt);
      else if (v.print === 4) label(ctx, String(7 + (v.h % 80)), 1.6, y0 + 10.4, o, 'bold 5.6px sans-serif', lt);
  }
}

function neckline(ctx, m, o, skin, trim) {
  if (o.back) return;
  clipTorso(ctx, m, () => {
    oval(ctx, 1.4, m.y0 - 0.3, 3.5, 2.7, shade(skin, -0.14));
    ctx.strokeStyle = trim; ctx.lineWidth = 0.9; ctx.stroke();
  });
}

function collarPoints(ctx, m, o, col) {
  if (o.back) { blob(ctx, -4, m.y0 - 0.6, 8, 2, col, 1); return; }
  shape(ctx, [-2.2, m.y0 - 0.8, 1.8, m.y0 + 0.4, -0.4, m.y0 + 3.4], col);
  shape(ctx, [6, m.y0 - 0.8, 2.4, m.y0 + 0.4, 4.6, m.y0 + 3.4], col);
}

export function human(ctx, l, o) {
  const v = variant(l);
  const x = l.extra;
  const b = BUILD[x === 'security' ? 'big' : x === 'vest' ? 'stocky' : v.build];
  const style = x ? null : v.style;
  const sleeve = { tee: 'short', stripe: 'short', shirt: 'short', vest: 'short', apron: 'short', security: 'short', phone: 'short' }[x || style] || 'long';
  const t = o.t || 0, sd = o.seed || 0;
  const s = {
    ...b,
    body: l.top, legs: l.bottom, skin: l.skin, hand: l.skin, sleeve,
    shoe: v.shoe, brow: shade(l.hair, -0.3),
    eyes: v.lash ? { lash: true } : null,
    cuff: v.cuff || x === 'flannel' ? shade(l.bottom, 0.3) : null,
    belt: style === 'shirt' || x === 'tie' || x === 'security' ? shade(l.bottom, -0.35) : null,
    behind: (c, m, oo) => {
      const { y0, by, bw } = m;
      if (x === 'cape' && !oo.back) {
        const fl = oo.moving ? 3.6 + Math.sin(m.p.ph * 2) * 1.2 : Math.sin(t * 1.7 + sd) * 0.8;
        shape(c, [-bw / 2 - 0.6, y0 + 1, bw / 2 - 2, y0 + 1, bw / 2 - 1 - fl * 0.4, by + 8, -bw / 2 - 5.5 - fl, by + 9.5], vg(c, l.capeCol, y0, by + 9, 0.1, -0.3));
      }
      if (style === 'hoodie' && !oo.back) oval(c, -2.4, y0 - 0.6, bw * 0.5, 4.4, shade(l.top, -0.16), true);
      hairBehind(c, m, oo, l);
    },
    hair: (c, m, oo) => (oo.back ? hairBack : hairFront)(c, m, oo, l),
    hat: l.hat ? (c, m, oo) => hat(c, m, oo, l.hat, l.hatCol) : null,
    torso: (c, m, oo) => {
      const { y0, by, bw } = m;
      const L = -bw / 2;
      switch (x) {
        case 'vest': {
          const lea = '#221c1a';
          if (oo.back) {
            clipTorso(c, m, () => { c.fillStyle = vg(c, lea, y0, by, 0.12, -0.1); c.fillRect(-bw, y0 - 1, bw * 2, m.bh + 3); });
            dot(c, 0, y0 + 8.4, 3.2, '#d9d0b8'); dot(c, -1.1, y0 + 7.8, 0.75, lea); dot(c, 1.1, y0 + 7.8, 0.75, lea);
            line(c, -1, y0 + 9.9, 1, y0 + 9.9, lea, 0.6);
            arc3(c, -4.6, y0 + 4.6, 0, y0 + 2, 4.6, y0 + 4.6, '#d9d0b8', 0.9);
            arc3(c, -4.4, y0 + 12.4, 0, y0 + 14.4, 4.4, y0 + 12.4, '#d9d0b8', 0.9);
          } else {
            clipTorso(c, m, () => {
              shape(c, [-bw, y0 - 1, -1.6, y0 - 1, -2.2, by + 2, -bw, by + 2], lea, false);
              shape(c, [5.4, y0 - 1, bw, y0 - 1, bw, by + 2, 6.2, by + 2], lea, false);
              line(c, -1.6, y0, -2.2, by + 1, '#4a403a', 0.8); line(c, 5.4, y0, 6.2, by + 1, '#4a403a', 0.8);
            });
            dot(c, -4.2, y0 + 5, 0.7, '#c8ccd6'); dot(c, -4.4, y0 + 8, 0.7, '#c8ccd6');
          }
          break;
        }
        case 'studs':
          if (oo.back) { for (let i = 0; i < 5; i++) dot(c, -4.4 + i * 2.2, y0 + 3.2, 0.7, '#c8ccd6'); label(c, '☠', 0, y0 + 11.6, oo, '7px sans-serif', '#c8ccd6'); break; }
          vNeck(c, m, '#a02a3a', 5.4);
          lapels(c, m, '#2c2c36', 6.4);
          line(c, 2.4, y0 + 6.6, -0.6, by, '#c8ccd6', 0.8);
          for (let i = 0; i < 3; i++) { dot(c, L + 1.8 + i * 1.7, y0 + 1.7, 0.6, '#d8dce6'); dot(c, bw / 2 - 1.8 - i * 1.7, y0 + 1.7, 0.6, '#d8dce6'); }
          for (let i = 0; i < 5; i++) dot(c, L + 2.4 + i * 2.2, by - 1.2, 0.55, '#d8dce6');
          break;
        case 'flannel':
          clipTorso(c, m, () => {
            c.fillStyle = 'rgba(0,0,0,0.26)';
            for (let i = 0; i < 5; i++) c.fillRect(L + 1.4 + i * 3.2, y0 - 1, 1.1, m.bh + 3);
            for (let j = 0; j < 5; j++) c.fillRect(-bw, y0 + 2 + j * 3.4, bw * 2, 1.1);
            c.fillStyle = 'rgba(255,255,255,0.16)';
            for (let i = 0; i < 5; i++) c.fillRect(L + 3 + i * 3.2, y0 - 1, 0.5, m.bh + 3);
          });
          if (!oo.back) { line(c, 2.1, y0 + 2, 2.1, by, 'rgba(0,0,0,0.4)', 0.6); buttons(c, 2.1, y0 + 4.4, by - 2.4, 4, '#f0e8d8'); }
          break;
        case 'tie':
          if (oo.back) { line(c, 0, by - 5, 0, by + 0.4, 'rgba(0,0,0,0.35)', 0.6); break; }
          vNeck(c, m, '#f6f6f2', 8.6, l.tieCol || '#c0392b');
          lapels(c, m, shade(l.top, 0.14), 8.8);
          buttons(c, 2.3, y0 + 10.6, y0 + 13.4, 2, shade(l.top, -0.5));
          shape(c, [L + 2, y0 + 5.6, L + 4.6, y0 + 5.6, L + 3.9, y0 + 7.2], '#f6f6f2', false);
          break;
        case 'apron':
          if (oo.back) { line(c, L + 1, by - 6, bw / 2 - 1, by - 6, '#2b2b33', 1.1); shape(c, [-1.4, by - 6, 1.4, by - 6, 2.4, by - 2.4, -2.4, by - 2.4], '#2b2b33', false); line(c, -3, y0 + 0.4, 3, y0 + 0.4, '#2b2b33', 1); break; }
          vNeck(c, m, shade(l.top, l.top === '#222' ? 0.25 : -0.12), 3.4);
          line(c, -1.6, y0 + 0.4, L + 3.4, y0 + 5.4, '#22222a', 1); line(c, 5.2, y0 + 0.4, bw / 2 - 2.6, y0 + 5.4, '#22222a', 1);
          blob(c, L + 2.2, y0 + 5, bw - 3.6, m.bh + 2.4, vg(c, '#2e2e38', y0 + 5, by + 7, 0.14, -0.14), 1.6);
          blob(c, L + 4, by - 5, bw - 7.4, 4, '#26262e', 1, 'rgba(255,255,255,0.14)');
          shape(c, [0.4, y0 + 0.2, 2.1, y0 + 1.5, 0.4, y0 + 2.8], '#b02a3a', OUT); shape(c, [3.8, y0 + 0.2, 2.1, y0 + 1.5, 3.8, y0 + 2.8], '#b02a3a', OUT);
          blob(c, L - 0.4, y0 + 0.2, 4, 6.4, '#f2efe6', 1.4);
          break;
        case 'tray':
          if (oo.back) { line(c, L + 1, by - 4, bw / 2 - 1, by - 4, '#8a2a2a', 1.1); shape(c, [-1.6, by - 4, 1.6, by - 4, 2.6, by, -2.6, by], '#8a2a2a', false); break; }
          vNeck(c, m, '#f6f6f2', 5);
          blob(c, L + 1, by - 4.6, bw - 1.6, 9, vg(c, '#8a2a2a', by - 5, by + 5, 0.14, -0.18), 1.8);
          blob(c, L + 3.4, by - 2, 4, 3.4, '#7a2424', 0.8, 'rgba(0,0,0,0.3)');
          blob(c, 3.6, y0 + 4.4, 3.6, 2.2, '#f2efe6', 0.5, false); line(c, 4.2, y0 + 5.5, 6.4, y0 + 5.5, '#555', 0.4);
          break;
        case 'security':
          if (oo.back) label(c, 'SECURITY', 0, y0 + 8.6, oo, 'bold 3.7px sans-serif', '#f2f2f2');
          else { label(c, 'SECURITY', 1.4, y0 + 8, oo, 'bold 2.9px sans-serif', '#f2f2f2'); arc3(c, -m.hr + 2.6, m.hy + 3.6, -m.hr - 0.6, y0 - 0.4, -3.4, y0 + 1.4, '#d8d8e0', 0.5); }
          break;
        case 'mop': {
          const bib = shade(l.top, -0.24);
          if (oo.back) { line(c, -3.6, y0, -1.4, by - 6.4, bib, 1.5); line(c, 3.6, y0, 1.4, by - 6.4, bib, 1.5); clipTorso(c, m, () => { c.fillStyle = bib; c.fillRect(-bw, by - 6.4, bw * 2, 9); }); break; }
          neckline(c, m, oo, l.skin, shade(l.top, -0.3));
          line(c, -2.4, y0, L + 3.4, y0 + 6.4, bib, 1.6); line(c, 6, y0, bw / 2 - 3.4, y0 + 6.4, bib, 1.6);
          blob(c, L + 2.4, y0 + 6, bw - 4.6, m.bh - 5, vg(c, bib, y0 + 6, by + 1, 0.12, -0.12), 1.6);
          dot(c, L + 3.6, y0 + 7.2, 0.7, '#e6c14a'); dot(c, bw / 2 - 3.6, y0 + 7.2, 0.7, '#e6c14a');
          blob(c, -1.4, y0 + 9.4, 5.4, 3.4, shade(bib, -0.12), 0.7, 'rgba(0,0,0,0.3)');
          break;
        }
        case 'clown':
          clipTorso(c, m, () => { for (let i = 0; i < 9; i++) dot(c, L + 2 + (i % 3) * 4.6 + (Math.floor(i / 3) % 2) * 2.2, y0 + 3.4 + Math.floor(i / 3) * 4.6, 1.15, 'rgba(255,255,255,0.5)'); });
          if (!oo.back) ['#e03a3a', '#3a9ae0', '#3bd16f'].forEach((col, i) => { dot(c, 2.1, y0 + 5.4 + i * 3.9, 1.7, col, true); dot(c, 1.6, y0 + 4.9 + i * 3.9, 0.5, 'rgba(255,255,255,0.7)'); });
          break;
        case 'goggles': {
          const glow = 0.6 + 0.4 * Math.sin(t * 4 + sd);
          clipTorso(c, m, () => {
            c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-bw, y0 - 1, bw * 2, 3.4);
            c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-bw, by - 2.4, bw * 2, 1.2);
            c.fillStyle = `rgba(126,240,255,${0.5 + glow * 0.5})`; c.fillRect(-bw, y0 + 9.6, bw * 2, 0.8);
          });
          if (!oo.back) { line(c, 2.1, y0 + 3, 2.1, by - 2.6, 'rgba(0,0,0,0.25)', 0.6); dot(c, -1.8, y0 + 6, 1.9, '#2a3040', true); dot(c, -1.8, y0 + 6, 1.1, `rgba(126,240,255,${glow})`); halo(c, -1.8, y0 + 6, 5, '#7ef0ff', glow * 0.5); }
          else blob(c, -3.4, y0 + 3.4, 6.8, 7, '#8a90a0', 1.4);
          break;
        }
        case 'cape':
          if (oo.back) {
            const fl = oo.moving ? 2.4 : 0;
            shape(c, [L - 0.8, y0 + 0.6, bw / 2 + 0.8, y0 + 0.6, bw / 2 + 3 + fl, by + 9.4, L - 3 - fl, by + 9.4], vg(c, l.capeCol, y0, by + 9, 0.14, -0.26));
            arc3(c, -2.6, y0 + 3, -3.6, by, -4.6, by + 8.4, 'rgba(0,0,0,0.2)', 0.7); arc3(c, 2.6, y0 + 3, 3.6, by, 4.6, by + 8.4, 'rgba(0,0,0,0.2)', 0.7);
            break;
          }
          clipTorso(c, m, () => { c.fillStyle = shade(l.bottom, 0.1); c.fillRect(-bw, by - 3.6, bw * 2, 6); c.fillStyle = l.capeCol; c.fillRect(-bw, by - 4.4, bw * 2, 1.5); });
          shape(c, [-1.9, y0 + 5, 2.1, y0 + 3.4, 6.1, y0 + 5, 5, y0 + 9.4, 2.1, y0 + 11.6, -0.8, y0 + 9.4], l.capeCol, OUT);
          label(c, '★', 2.1, y0 + 9.6, oo, 'bold 5.4px sans-serif', '#fff');
          shape(c, [-3.2, y0 - 0.4, 2.1, y0 + 2.6, 7, y0 - 0.4, 7, y0 + 1, 2.1, y0 + 4, -3.2, y0 + 1], l.capeCol, false);
          break;
        case 'gold': {
          if (!oo.back) { vNeck(c, m, '#16161c', 7.4); lapels(c, m, shade(l.top, -0.16), 7.6); arc3(c, -0.4, y0 + 1.6, 2.1, y0 + 5.6, 4.4, y0 + 1.6, '#fff3b0', 0.7); }
          clipTorso(c, m, () => {
            for (let i = 0; i < 7; i++) {
              const tw = 0.5 + 0.5 * Math.sin(t * 5 + sd + i * 1.9);
              dot(c, L + 2 + ((i * 5.3) % (bw - 3)), y0 + 3.4 + ((i * 7.1) % (m.bh - 5)), 0.35 + tw * 0.7, `rgba(255,255,255,${0.35 + tw * 0.6})`);
            }
          });
          break;
        }
        case 'phone':
          neckline(c, m, oo, l.skin, shade(l.top, -0.3));
          if (!oo.back) {
            label(c, '♥', 1.6, y0 + 10.4, oo, 'bold 6px sans-serif', shade(l.top, 0.5));
            arc3(c, -1, y0 + 1.6, 1.4, y0 + 4.6, 4, y0 + 1.6, '#e6c14a', 0.5);
          }
          clipTorso(c, m, () => { c.fillStyle = shade(l.top, -0.2); c.fillRect(-bw, by - 1.4, bw * 2, 3); });
          break;
        default:
          if (style === 'tee' || style === 'stripe' || style === 'long' || style === 'hoodie') neckline(c, m, oo, l.skin, shade(l.top, -0.3));
          plain(c, m, oo, l, v, style);
      }
    },
    collar: (c, m, oo) => {
      const { y0, bw } = m;
      if (style === 'shirt' || x === 'flannel') collarPoints(c, m, oo, shade(l.top, 0.12));
      if (x === 'tie' || x === 'tray') collarPoints(c, m, oo, '#f6f6f2');
      if (x === 'clown') for (let i = -3; i <= 3; i++) dot(c, 0.6 + i * 2.6, y0 + 0.6 + Math.abs(i) * 0.25, 2.3, i % 2 ? '#fff' : '#f4e9f0', true);
      if (x === 'studs' && !oo.back) { line(c, -2, y0 - 0.2, 5.4, y0 - 0.2, '#16161c', 1.5); for (let i = 0; i < 4; i++) dot(c, -1 + i * 2, y0 - 0.2, 0.45, '#d8dce6'); }
      if (x === 'gold' && !oo.back) { const tw = Math.sin(t * 3 + sd); if (tw > 0.2) halo(c, -bw / 2 + 2, y0 + 3, 5 * tw, '#fff6c8', 0.8); }
    },
    face: (c, m, oo) => {
      const { hy, hr, fx } = m;
      const ey = hy + 0.5;
      accessory(c, m, oo, l);
      if (x === 'clown' && !oo.back) {
        arc3(c, fx - 4, hy + 4.4, fx + 0.3, hy + 9.4, fx + 4.4, hy + 4.4, '#e02a2a', 1.5);
        for (const ex of [fx - 2.9, fx + 2.9]) { line(c, ex, ey - 4.6, ex, ey - 3.3, '#3a6ad0', 0.9); line(c, ex, ey + 2.9, ex, ey + 3.9, '#3a6ad0', 0.9); }
        dot(c, fx + 1.5, hy + 2.7, 2.3, '#e02a2a', true); dot(c, fx + 0.8, hy + 2, 0.7, 'rgba(255,255,255,0.75)');
      }
      if (x === 'goggles') {
        blob(c, -hr + 0.2, hy - 6.6, hr * 2 - 0.4, 3, '#3a3f4a', 1.4);
        if (!oo.back) for (const ex of [fx - 2.9, fx + 2.9]) { dot(c, ex, hy - 5.2, 2.4, '#2a3040', true); dot(c, ex, hy - 5.2, 1.5, '#7ef0ff'); dot(c, ex - 0.5, hy - 5.7, 0.5, '#fff'); }
      }
      if (x === 'cape' && !oo.back) {
        blob(c, fx - 5.8, ey - 2.7, 11.4, 5, '#1a1a22', 2.3, false);
        eyes(c, fx, ey, oo, { rx: 1.6, ry: 1.5, pr: 0, brow: false, squint: false, expr: 'ok' });
      }
      if (x === 'studs' && !oo.back) dot(c, fx + 2.2, hy + 3.3, 0.5, '#d8dce6');
      if (x === 'security' && !oo.back) dot(c, -hr + 2.5, hy + 1.7, 1, '#d8d8e0');
    },
    aim: (m, oo) => (x === 'phone' && !oo.drink && !oo.anim && !oo.sit ? [m.bw / 2 + 4.4, m.hy + 4.6] : null),
    front: (c, m, oo, hx, hy, ex, ey) => {
      if (x === 'phone' && !oo.drink && !oo.back) {
        c.save(); c.translate(hx + 0.6, hy - 1.4); c.rotate(-0.16);
        blob(c, -2, -6.6, 4.3, 7.8, '#15151c', 0.9);
        c.fillStyle = '#9fe6ff'; c.fillRect(-1.5, -5.9, 3.3, 6);
        c.restore();
        halo(c, hx - 1, hy - 4.6, 7, '#9fe6ff', 0.45);
      }
      if (x === 'vest' && !oo.back) { arc3(c, ex + (hx - ex) * 0.25, ey + (hy - ey) * 0.25 - 0.9, ex + (hx - ex) * 0.5 + 0.9, ey + (hy - ey) * 0.5, ex + (hx - ex) * 0.7, ey + (hy - ey) * 0.7 - 0.9, '#3a5a7a', 0.9); }
      if (x === 'goggles' && !oo.back) { const mx = ex + (hx - ex) * 0.62, my = ey + (hy - ey) * 0.62; blob(c, mx - 1.7, my - 1.7, 3.4, 3.4, '#2a3040', 0.8); dot(c, mx, my, 0.8, Math.sin(t * 6 + sd) > 0 ? '#ff5a5a' : '#5a2a2a'); }
      if (x === 'mop') {
        const busy = oo.anim === 'work' || oo.moving;
        const bx = busy ? hx + 6 + (oo.anim === 'work' ? Math.sin(t * 8 + sd) * 2.4 : 0) : hx + 2.4, topY = hy - (busy ? 13 : 17);
        line(c, hx + (busy ? -2.2 : 0), topY, bx, -1.6, '#3a2a1a', 2.3); line(c, hx + (busy ? -2.2 : 0), topY, bx, -1.6, '#c9a56c', 1.4);
        blob(c, bx - 5, -4, 10, 4, vg(c, '#e4e4ea', -4, 0, 0.1, -0.25), 1.6);
        for (let i = 0; i < 4; i++) line(c, bx - 3.4 + i * 2.2, -3.2, bx - 3.6 + i * 2.3, -0.6, 'rgba(0,0,0,0.22)', 0.5);
      }
    },
  };
  if (x === 'clown') Object.assign(s, { shoe: '#d8322e', shoeK: 1.42, hand: '#fbfbfb', legW: 5.8, noNose: true, brow: '#3a6ad0' });
  if (x === 'cape') Object.assign(s, { shoe: l.capeCol, hand: l.capeCol, noNose: false });
  if (x === 'mop') Object.assign(s, { hand: '#e8d44a', shoe: '#2c2118', shoeK: 1.08 });
  if (x === 'vest') Object.assign(s, { shoe: '#2a2018', shoeK: 1.12 });
  if (x === 'studs') Object.assign(s, { shoe: '#17171d', shoeK: 1.14, eyes: { ...(s.eyes || {}), liner: true } });
  if (x === 'tie') Object.assign(s, { shoe: '#15151b', cuffArm: '#f6f6f2' });
  if (x === 'gold') Object.assign(s, { shoe: '#f2efe6', cuffArm: '#16161c' });
  if (x === 'goggles') Object.assign(s, { shoe: '#5a6070', cuffArm: '#7a8090', belt: null });
  if (x === 'phone') Object.assign(s, { shoe: l.top });
  if (x === 'security') Object.assign(s, { shoe: '#121216', shoeK: 1.15 });
  if (x === 'tray') Object.assign(s, { body: shade(l.top, -0.35), arm: '#f6f6f2', shoe: '#17171d' });
  if (x === 'apron') Object.assign(s, { shoe: '#17171d' });
  humanoid(ctx, s, { ...o, hold: o.hold || (x === 'phone' && !o.drink) });
}
