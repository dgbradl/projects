// The stranger kinds: everyone who is not, strictly speaking, a person.

import { shade } from './iso.js';
import { DRINKS } from './defs.js';
import {
  TAU, OUT, blob, dot, oval, line, arc3, shape, paint, label, vg, rg, halo, limb, ik, pose, expr, eyes, mouth, blush,
  humanoid, clipTorso, shoe, reach, heldGlass, heldTray,
} from './charkit.js';
import { hat, vNeck, lapels } from './people.js';

const PI = Math.PI;

function whiskers(ctx, x, y, col = 'rgba(255,255,255,0.8)', len = 5) {
  line(ctx, x, y, x + len, y - 1.2, col, 0.45);
  line(ctx, x, y + 0.7, x + len + 0.4, y + 0.9, col, 0.45);
  line(ctx, x - 4.2, y, x - 4.2 - len, y - 1.2, col, 0.45);
}

// ───────────────────────── three raccoons in a trench coat ─────────────────────────

function raccoonHead(ctx, hy, o, fur = '#8e8f96') {
  const hr = 7.6, dk = '#25252d', fx = 2;
  for (const ex of [-5.6, 5.2]) { dot(ctx, ex, hy - 5.8, 3.1, fur, true); if (!o.back) dot(ctx, ex + 0.2, hy - 5.5, 1.5, dk); }
  shape(ctx, [-hr - 0.2, hy + 0.4, -hr - 2.8, hy + 3.4, -hr + 1.4, hy + 4.6], fur);
  shape(ctx, [hr + 0.2, hy + 0.4, hr + 2.8, hy + 3.4, hr - 1.4, hy + 4.6], fur);
  oval(ctx, 0, hy, hr + 0.6, hr, rg(ctx, fur, 0, hy, hr), true);
  if (o.back) { arc3(ctx, -4, hy - 4.4, 0, hy - 6, 4, hy - 4.4, shade(fur, -0.3), 1.1); return; }
  oval(ctx, fx - 3.3, hy - 0.2, 3.7, 2.8, dk, false, 0.36);
  oval(ctx, fx + 3.5, hy - 0.2, 3.4, 2.8, dk, false, -0.36);
  arc3(ctx, fx - 6.4, hy - 3.2, fx - 3.2, hy - 4.8, fx - 0.6, hy - 3.2, '#e9e6de', 1.1);
  arc3(ctx, fx + 6.4, hy - 3.2, fx + 3.6, hy - 4.8, fx + 1.2, hy - 3.2, '#e9e6de', 1.1);
  oval(ctx, fx + 0.8, hy + 3.7, 4.5, 3.2, '#f1eee8');
  if (o.blink) { line(ctx, fx - 4.2, hy - 0.1, fx - 2, hy - 0.1, '#e9e6de', 0.7); line(ctx, fx + 2.4, hy - 0.1, fx + 4.6, hy - 0.1, '#e9e6de', 0.7); }
  else for (const ex of [fx - 3.1, fx + 3.4]) { dot(ctx, ex, hy - 0.3, 1.45, '#fff'); dot(ctx, ex + 0.3, hy - 0.2, 0.8, '#0c0c12'); dot(ctx, ex, hy - 0.7, 0.32, '#fff'); }
  oval(ctx, fx + 1.6, hy + 2.3, 1.8, 1.25, '#17171c'); dot(ctx, fx + 1.1, hy + 1.9, 0.4, 'rgba(255,255,255,0.6)');
  const e = expr(o);
  if (e === 'joy') { ctx.beginPath(); ctx.moveTo(fx - 0.6, hy + 4); ctx.quadraticCurveTo(fx + 1.6, hy + 7.4, fx + 3.8, hy + 4); ctx.closePath(); paint(ctx, '#5b1a26', 'rgba(20,14,38,0.7)'); }
  else { arc3(ctx, fx + 1.6, hy + 3.5, fx + 0.4, hy + 5.4, fx - 1, hy + 4.5, '#3a2a2a', 0.7); arc3(ctx, fx + 1.6, hy + 3.5, fx + 2.8, hy + 5.4, fx + 4.2, hy + 4.5, '#3a2a2a', 0.7); }
  whiskers(ctx, fx + 4.6, hy + 3.4, 'rgba(255,255,255,0.75)', 4.2);
}

function raccoons(ctx, l, o) {
  const p = pose(o), t = o.t || 0, sd = o.seed || 0;
  const coat = l.coat, dk = shade(coat, -0.28), lt = shade(coat, 0.16);
  ctx.translate(p.jx, 0);
  const by = -2.5 + p.dip * 0.4 + (o.sit ? 3 : 0);
  // the bottom raccoon's tail and feet
  ctx.save();
  ctx.translate(-8.5, by - 1.5); ctx.rotate(-0.55 + Math.sin(t * 2 + sd) * 0.14);
  for (let i = 0; i < 6; i++) oval(ctx, -i * 2.5, 0, 2.8, 3.4 - i * 0.32, i % 2 ? '#2a2a32' : '#9a9ba3', true);
  ctx.restore();
  if (!o.sit) {
    oval(ctx, -3.4 + p.s1 * 0.6, -1.6 - p.l1 * 0.5, 3.7, 2.1, '#33333b', true);
    oval(ctx, 3.6 + p.s0 * 0.6, -1.6 - p.l0 * 0.5, 3.7, 2.1, '#41414a', true);
  }
  // the stack sways: it is, after all, a stack
  ctx.rotate(Math.sin(t * 1.6 + sd) * 0.022 + (p.moving ? p.s * 0.03 : 0));
  const top = by - 31;
  // far sleeve: suspiciously empty
  limb(ctx, [-6.4, top + 4, -9.8, top + 11, -9.4 + Math.sin(t * 2.4 + sd) * 1.3, top + 17.5], 4.7, dk);
  ctx.beginPath();
  ctx.moveTo(-7.4, top + 1.2); ctx.quadraticCurveTo(0, top - 1.6, 7.4, top + 1.2);
  ctx.lineTo(10.8, by - 1); ctx.quadraticCurveTo(5.4, by + 1.8, 0, by); ctx.quadraticCurveTo(-5.4, by + 1.8, -10.8, by - 1);
  ctx.closePath();
  paint(ctx, vg(ctx, coat, top, by, 0.15, -0.22));
  if (!o.back) {
    line(ctx, 2, top + 7, 2.9, by - 0.4, dk, 0.9);
    if (Math.sin(t * 1.3 + sd * 3) > 0.2) { // the middle raccoon checks how it's going
      oval(ctx, 2.3, by - 20.4, 2.6, 1.7, '#15111a');
      dot(ctx, 1.4, by - 20.5, 0.75, '#ffe9a8'); dot(ctx, 3.2, by - 20.5, 0.75, '#ffe9a8');
    }
    for (let i = 0; i < 3; i++) { dot(ctx, -0.6, top + 12 + i * 6.6, 0.95, '#2c2418'); dot(ctx, 5.2, top + 12 + i * 6.6, 0.95, '#2c2418'); }
    blob(ctx, -9.6, by - 15.6, 19.4, 2.9, dk, 1.1);
    blob(ctx, 0.8, by - 16.1, 3.4, 3.9, '#c9a84a', 0.7);
    shape(ctx, [-2.8, top + 0.4, -5, top + 7, 2, top + 9.2, 0.2, top + 3], lt);
    shape(ctx, [6.2, top + 0.6, 7, top + 7, 2, top + 9.2, 3.9, top + 3], lt);
    blob(ctx, -8, by - 9.6, 5.2, 1.9, dk, 0.7, false);
  } else {
    line(ctx, 0, top + 3, 0, by - 16, dk, 0.7);
    blob(ctx, -9.6, by - 15.6, 19.4, 2.9, dk, 1.1);
    line(ctx, 0, by - 9, 0, by - 0.6, dk, 1);
    arc3(ctx, -6.6, top + 2.4, 0, top + 5.4, 6.6, top + 2.4, dk, 0.7);
  }
  // near sleeve, operated by the top raccoon with visible effort
  let hx = 10 + (p.moving ? p.a0 * 0.5 : 0), hY = top + 16.4;
  if (o.drink || o.anim) { hx = 12.4; hY = top + 12.4; }
  if (o.anim === 'dance') { hx = 10.6 + p.beat * 1.5; hY = top - 6 - Math.abs(p.beat) * 2; }
  if (o.anim === 'brawl') { hx = 13 + Math.sin(t * 30) * 3; hY = top + 7; }
  if (o.sipping) { hx = 9.6; hY = top - 0.4; }
  const [ex, ey, ax, ay] = ik(6.4, top + 4, hx, hY, 7, 7, 1);
  limb(ctx, [6.4, top + 4, ex, ey, ax, ay], 4.9, coat);
  if (o.sipping) heldGlass(ctx, ax + 0.2, ay + 1, o, -0.85); else heldGlass(ctx, ax + 1.4, ay + 2.6, o);
  dot(ctx, ax, ay, 2, '#3a3a42', true);
  const hy = top - 6 + Math.sin(t * 1.6 + sd + 1) * 0.5;
  raccoonHead(ctx, hy, o);
  hat(ctx, { hy: hy - 0.4, hr: 7.6 }, o, 'fedora', l.hatCol);
}

// ───────────────────────── the inspector ─────────────────────────

function possum(ctx, l, o) {
  const fur = '#8a8a92';
  const s = {
    body: '#f2d21a', legs: '#6e6e76', skin: '#ecebe8', arm: fur, hand: '#f0a8b8', bw: 13.5, waist: 13, bh: 15, legH: 9, hr: 7.6, shoe: '#d98a9a', shoeK: 0.85, legW: 4.4,
    behind: (c, m) => {
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(-5, m.by - 2); c.bezierCurveTo(-17, m.by + 3, -19, m.by - 9, -13, m.by - 11);
      c.strokeStyle = OUT; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#f0a8b8'; c.lineWidth = 2.1; c.stroke();
    },
    torso: (c, m, oo) => {
      const { y0, by, bw } = m;
      clipTorso(c, m, () => {
        c.fillStyle = '#ff8a2a'; c.fillRect(-bw, by - 2, bw * 2, 3.4);
        c.fillStyle = '#e9edf2'; c.fillRect(-bw, y0 + 5.4, bw * 2, 1.9); c.fillRect(-bw, y0 + 9.6, bw * 2, 1.9);
        c.fillRect(-4.4, y0 - 1, 1.9, 7); c.fillRect(4.4, y0 - 1, 1.9, 7);
      });
      if (!oo.back) { line(c, 1.6, y0 + 1, 1.6, by, 'rgba(0,0,0,0.3)', 0.6); blob(c, -5.4, y0 + 11.6, 4, 2.4, '#f6f6f2', 0.4, 'rgba(0,0,0,0.3)'); }
    },
    head: (c, m, oo) => {
      const { hy } = m;
      for (const [ex, ey] of [[-5.2, hy - 5.8], [3.4, hy - 6.6]]) { dot(c, ex, ey, 2.9, '#2a2a30', true); if (!oo.back) dot(c, ex + 0.2, ey + 0.3, 1.5, '#f0a8b8'); }
      const helmet = () => {
        c.beginPath(); c.arc(-0.6, hy - 5, 6.4, PI * 1.04, PI * 1.96); c.closePath(); paint(c, vg(c, '#f6f6f2', hy - 12, hy - 5));
        blob(c, -7.6, hy - 6.2, 15.6, 2, '#e4e4e0', 0.9);
      };
      if (oo.back) { oval(c, 0, hy, 7.8, 7.2, vg(c, '#a9a9b2', hy - 7, hy + 7, 0.1, -0.2), true); helmet(); return; }
      c.beginPath();
      c.moveTo(-7.6, hy + 1.4);
      c.bezierCurveTo(-8, hy - 6, -1, hy - 8.4, 5, hy - 5.4);
      c.quadraticCurveTo(10.5, hy - 2, 15, hy + 2.4);
      c.quadraticCurveTo(10, hy + 6.8, 2, hy + 7.2);
      c.quadraticCurveTo(-7, hy + 7.6, -7.6, hy + 1.4);
      c.closePath();
      paint(c, vg(c, '#f4f3f0', hy - 8, hy + 7, 0, -0.12));
      c.save(); c.clip(); oval(c, -4.4, hy - 5, 7.4, 4.6, 'rgba(120,120,130,0.55)'); c.restore();
      helmet(); // a small hard hat: this is an official visit
      dot(c, 14.6, hy + 2.3, 1.7, '#f08aa0', true);
      if (oo.blink) { line(c, 0.8, hy - 0.4, 3.2, hy - 0.4, '#111', 0.8); line(c, 5.6, hy, 7.8, hy, '#111', 0.8); }
      else { dot(c, 2, hy - 0.6, 1.5, '#111'); dot(c, 6.8, hy - 0.2, 1.4, '#111'); dot(c, 1.6, hy - 1.1, 0.4, '#fff'); dot(c, 6.4, hy - 0.7, 0.4, '#fff'); }
      line(c, 0.2, hy - 2.9, 3.6, hy - 2.3, '#55555e', 0.8); line(c, 5.6, hy - 2.1, 8.6, hy - 1.9, '#55555e', 0.8);
      arc3(c, 13.6, hy + 4.2, 9.6, hy + 5.4, 6.2, hy + 4.6, '#6a5a5e', 0.7);
      shape(c, [10.6, hy + 4.7, 11.2, hy + 6, 11.8, hy + 4.6], '#fff', false);
      line(c, 10, hy + 2.6, 14.4, hy + 6.2, '#9a9aa0', 0.4); line(c, 10, hy + 1.6, 15.4, hy - 0.6, '#9a9aa0', 0.4);
    },
    front: (c, m, oo, hx, hy) => {
      if (oo.back) return;
      blob(c, hx - 2, hy - 8.4, 8, 10.4, '#b9905c', 1);
      c.fillStyle = '#fbfbf6'; c.fillRect(hx - 1, hy - 6.6, 6, 7.8);
      blob(c, hx + 0.6, hy - 9.2, 2.8, 1.8, '#8a8f9a', 0.5, false);
      for (let i = 0; i < 4; i++) line(c, hx, hy - 5 + i * 1.7, hx + (i === 3 ? 2 : 4), hy - 5 + i * 1.7, i === 1 ? '#c0392b' : '#666', 0.45);
    },
  };
  humanoid(ctx, s, { ...o, hold: true });
}

// ───────────────────────── pigeon ─────────────────────────

function pigeon(ctx, l, o) {
  const p = pose(o), t = o.t || 0, sd = o.seed || 0;
  const c = l.body;
  const by = -6.5 - (p.moving ? Math.abs(p.s) * 1.6 : 0);
  for (const [lx, sw] of [[-1.6, p.s1 * 0.5], [2.6, p.s0 * 0.5]]) {
    line(ctx, lx, by + 3, lx + sw, -0.7, '#e2742f', 1.3);
    line(ctx, lx + sw, -0.7, lx + sw + 2.6, -0.3, '#e2742f', 1); line(ctx, lx + sw, -0.7, lx + sw - 1.5, -0.3, '#e2742f', 1);
  }
  shape(ctx, [-5.6, by - 3.8, -14.4, by - 1.4, -13.6, by + 2.6, -5.6, by + 2.2], vg(ctx, shade(c, -0.28), by - 4, by + 3));
  line(ctx, -12.9, by - 0.9, -12.5, by + 2, '#2a2a32', 1.3);
  oval(ctx, 0, by - 2.6, 8.9, 6.7, rg(ctx, c, 0, by - 2.6, 8), true, -0.12);
  if (!o.back) oval(ctx, 3.6, by - 0.4, 4, 3.6, 'rgba(255,255,255,0.14)');
  ctx.beginPath(); ctx.ellipse(-2.2, by - 3.3, 6.3, 3.9, -0.22, 0, TAU);
  paint(ctx, vg(ctx, shade(c, -0.14), by - 7, by + 1), 'rgba(0,0,0,0.3)');
  arc3(ctx, -5.6, by - 1.3, -2.6, by - 0.1, 1, by - 1.7, '#34343e', 1.2);
  arc3(ctx, -4.6, by - 3.6, -2, by - 2.6, 1.8, by - 4, '#34343e', 1);
  const peck = o.sipping;
  const bob = p.moving ? (Math.sin(p.ph * 2) > 0 ? 1.9 : 0) : (Math.sin(t * 5 + sd) > 0.75 ? 1.2 : 0);
  const hx = peck ? 10 : 5.6 + bob, hy = peck ? by - 2.4 : by - 11.8;
  limb(ctx, [3.6, by - 5.2, hx - 0.6, hy + 1.8], 5.6, '#4f8a6a', 0);
  oval(ctx, (3.6 + hx) / 2 + 0.7, (by - 5.2 + hy) / 2 + 1, 2.4, 1.5, '#8e5aa8', false, -0.7);
  dot(ctx, hx, hy, 4.5, rg(ctx, c, hx, hy, 4.5), true);
  if (!o.back) {
    shape(ctx, [hx + 3.6, hy - 0.6, hx + 8.2, hy + 1.3, hx + 3.4, hy + 2.4], '#e8b23a');
    dot(ctx, hx + 4, hy - 0.5, 1.05, '#f4f2ec');
    if (o.blink) line(ctx, hx + 0.2, hy - 1, hx + 2.6, hy - 1, '#111', 0.8);
    else { dot(ctx, hx + 1.3, hy - 1, 1.85, '#ff8a2a', 'rgba(20,14,38,0.6)'); dot(ctx, hx + 1.5, hy - 1, 0.9, '#111'); dot(ctx, hx + 1.1, hy - 1.5, 0.35, '#fff'); }
  }
  blob(ctx, hx - 3, hy - 8.8, 6, 5, vg(ctx, l.hatCol, hy - 9, hy - 4, 0.25, -0.1), 1.7);
  blob(ctx, hx - 5.1, hy - 4.7, 10.2, 1.9, l.hatCol, 0.9);
  line(ctx, hx - 2.6, hy - 5.4, hx + 2.6, hy - 5.4, 'rgba(255,255,255,0.3)', 0.7);
  heldGlass(ctx, 14, -0.4, o);
}

// ───────────────────────── ghost ─────────────────────────

function ghost(ctx, l, o) {
  const t = o.t || 0, sd = o.seed || 0;
  const by = -5 + Math.sin(t * 2.2 + sd) * 2 + (o.sit ? 2 : 0);
  const top = by - 36, w = 10.6, k = Math.sin(t * 5 + sd) * 1.3;
  const e = expr(o);
  const rim = 'rgba(110,140,225,0.8)';
  halo(ctx, 0, by - 18, 26, 'rgba(170,200,255,0.5)', 0.4);
  const nub = (x0, y0, x1, y1) => { line(ctx, x0, y0, x1, y1, rim, 5.4); line(ctx, x0, y0, x1, y1, l.tint, 4); };
  const holding = o.drink || o.carry;
  nub(-w + 2, by - 17, -w - 2.6, by - 14 + k * 0.6);
  ctx.save();
  ctx.globalAlpha *= 0.88;
  const g = ctx.createLinearGradient(0, top, 0, by + 2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, l.tint); g.addColorStop(1, 'rgba(170,200,255,0.28)');
  ctx.beginPath();
  ctx.moveTo(-w, by - 2);
  ctx.bezierCurveTo(-w - 1, by - 22, -w + 0.5, top, 0, top);
  ctx.bezierCurveTo(w - 0.5, top, w + 1, by - 22, w, by - 2);
  for (let i = 0; i < 3; i++) { const x0 = w - (i * w * 2) / 3, x1 = x0 - (w * 2) / 3; ctx.quadraticCurveTo((x0 + x1) / 2, by + 3.6 + (i % 2 ? -k : k), x1, by - 2); }
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 0.9; ctx.stroke();
  if (o.drink && DRINKS[o.drink] && (o.left ?? 1) < 0.95) { // you can see where the drink went
    ctx.clip();
    ctx.globalAlpha *= 0.42;
    ctx.fillStyle = DRINKS[o.drink].color;
    const lv = by - 3 - (1 - (o.left ?? 1)) * 10;
    ctx.beginPath(); ctx.moveTo(-w - 2, by + 5); ctx.lineTo(-w - 2, lv);
    ctx.quadraticCurveTo(-w / 2, lv - k, 0, lv); ctx.quadraticCurveTo(w / 2, lv + k, w + 2, lv); ctx.lineTo(w + 2, by + 5); ctx.fill();
  }
  ctx.restore();
  oval(ctx, -4.8, top + 7.4, 2.2, 4.6, 'rgba(255,255,255,0.55)', false, 0.3);
  const hy = top + 12, fx = 2;
  if (!o.back) {
    const dk = '#1a1a2e';
    if (o.blink || e === 'joy') {
      for (const ex of [fx - 3.2, fx + 3.2]) { ctx.beginPath(); if (o.blink) { ctx.moveTo(ex - 2, hy); ctx.lineTo(ex + 2, hy); } else ctx.arc(ex, hy + 1.6, 2.2, PI * 1.12, PI * 1.88); ctx.strokeStyle = dk; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.stroke(); }
    } else for (const ex of [fx - 3.2, fx + 3.2]) { oval(ctx, ex, hy, 2, 3, dk); dot(ctx, ex - 0.5, hy - 1.1, 0.7, '#fff'); dot(ctx, ex + 0.6, hy + 1, 0.35, 'rgba(255,255,255,0.7)'); }
    oval(ctx, fx - 6, hy + 4, 1.8, 1.1, 'rgba(255,120,150,0.4)'); oval(ctx, fx + 6, hy + 4, 1.6, 1.1, 'rgba(255,120,150,0.4)');
    if (e === 'joy' || e === 'happy') { ctx.beginPath(); ctx.moveTo(fx - 2.4, hy + 5); ctx.quadraticCurveTo(fx, hy + 9.4, fx + 2.4, hy + 5); ctx.closePath(); paint(ctx, dk, false); }
    else if (e === 'sad') { ctx.beginPath(); ctx.moveTo(fx - 2.6, hy + 7); ctx.quadraticCurveTo(fx - 1.3, hy + 5.4, fx, hy + 7); ctx.quadraticCurveTo(fx + 1.3, hy + 8.4, fx + 2.6, hy + 6.8); ctx.strokeStyle = dk; ctx.lineWidth = 1; ctx.stroke(); }
    else oval(ctx, fx, hy + 6.6, 1.4, e === 'sip' ? 1.9 : 1.5, dk);
    if (l.hat === 'bow') { shape(ctx, [fx - 4.4, by - 17.6, fx, by - 15.4, fx - 4.4, by - 13.2], '#c0392b'); shape(ctx, [fx + 4.4, by - 17.6, fx, by - 15.4, fx + 4.4, by - 13.2], '#c0392b'); dot(ctx, fx, by - 15.4, 1.3, '#8a1f2a', true); }
  }
  if (l.hat === 'top') hat(ctx, { hy: top + 7.6, hr: 8 }, o, 'top', '#2a2a35');
  let hx = w + 2.6, hY = by - 14 - k * 0.6;
  if (holding) { hx = w + 4; hY = by - 16; }
  if (o.sipping) { hx = fx + 8; hY = hy + 10; }
  if (o.anim === 'dance') { hx = w + 3; hY = by - 26 + k; }
  nub(w - 2, by - 17, hx, hY);
  if (o.sipping) heldGlass(ctx, hx + 0.4, hY + 1, o, -0.85); else heldGlass(ctx, hx + 1.4, hY + 2.4, o);
  heldTray(ctx, hx + 1.5, hY - 1.6, o);
}

// ───────────────────────── wizard ─────────────────────────

function wizard(ctx, l, o) {
  const robe = l.robe, dk = shade(robe, -0.28), gold = '#e0b83a';
  const t = o.t || 0, sd = o.seed || 0;
  const s = {
    body: robe, legs: robe, skin: l.skin, hand: l.skin, noLegs: true, bh: 18, legH: 11, bw: 14, waist: 14.6, arm: robe, armW: 5.3, cuffArm: gold,
    brow: l.beard, noMouth: true,
    aimFar: (m, oo) => (oo.sit || oo.anim ? null : [-11, m.sy + 6.5]),
    behind: (c, m, oo) => {
      const { by, bw, hy } = m;
      const sway = m.p.moving ? m.p.s * 1.6 : 0;
      if (!oo.sit) {
        line(c, -10.4, -0.6, -11.6, hy - 6, '#2c1c10', 2.7); line(c, -10.4, -0.6, -11.6, hy - 6, '#8a5c34', 1.6);
        const pulse = 0.6 + 0.4 * Math.sin(t * 3 + sd);
        halo(c, -11.8, hy - 10, 9 + pulse * 3, '#8af0ff', 0.6);
        shape(c, [-11.8, hy - 14.4, -9, hy - 10, -11.8, hy - 6, -14.6, hy - 10], '#8af0ff', 'rgba(20,60,90,0.8)');
        line(c, -12.8, hy - 11.6, -11.4, hy - 13, '#fff', 0.7);
        shoe(c, -4.4 + m.p.s1 * 0.5, -0.2 - m.p.l1 * 0.5, '#3a2616', 0.95); shoe(c, 2 + m.p.s0 * 0.5, -0.2 - m.p.l0 * 0.5, '#4a321e', 0.95);
        c.beginPath();
        c.moveTo(-bw / 2 - 0.2, by - 6); c.lineTo(bw / 2 + 0.4, by - 6);
        c.quadraticCurveTo(bw / 2 + 2.6, by + 2, 10.6 + sway, -2);
        c.quadraticCurveTo(5, 0.2, 0 + sway, -1.4); c.quadraticCurveTo(-5, 0.2, -10.6 + sway, -2);
        c.quadraticCurveTo(-bw / 2 - 2.4, by + 2, -bw / 2 - 0.2, by - 6);
        c.closePath(); paint(c, vg(c, robe, by - 6, 0, 0.02, -0.26));
        arc3(c, -9.8 + sway, -3.4, 0 + sway, -2.6, 9.8 + sway, -3.4, gold, 0.9);
      } else if (!oo.back) {
        shape(c, [-6, by - 5, 9, by - 4.4, 11, by + 9, 3.4, by + 9.6, 1.4, by + 1.4, -6.4, by + 1.2], vg(c, robe, by - 5, by + 10, 0.02, -0.24));
        shoe(c, 6.4, by + 12.4, '#4a321e', 0.95);
      }
    },
    torso: (c, m, oo) => {
      const { y0, by, bw } = m;
      clipTorso(c, m, () => {
        for (let i = 0; i < 5; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 2.1 + sd); dot(c, -5 + ((i * 4.7) % 11), y0 + 4 + ((i * 6.3) % 12), 0.4 + tw * 0.5, `rgba(255,227,106,${0.4 + tw * 0.5})`); }
      });
      blob(c, -bw / 2 - 0.2, by - 6.4, bw + 0.6, 2.4, gold, 1, 'rgba(60,40,0,0.5)');
      if (!oo.back) { line(c, -2.6, by - 4.4, -3, by + 1.4, gold, 1); dot(c, -3, by + 2, 1.1, gold); }
      else shape(c, [-4.6, y0 + 0.4, 4.6, y0 + 0.4, 0, y0 + 8.4], dk, false);
    },
    hair: (c, m, oo) => {
      const { hy, hr } = m;
      if (oo.back) {
        c.beginPath(); c.moveTo(-hr - 0.6, hy - 3); c.quadraticCurveTo(-hr - 1.8, hy + 8, -2.4, hy + hr + 6);
        c.quadraticCurveTo(0, hy + hr + 9.4, 2.4, hy + hr + 6); c.quadraticCurveTo(hr + 1.8, hy + 8, hr + 0.6, hy - 3); c.closePath();
        paint(c, vg(c, l.beard, hy - 3, hy + hr + 8, 0.1, -0.22));
        for (let i = -1; i <= 1; i++) arc3(c, i * 3, hy + 3, i * 2.6, hy + 9, i * 1.2, hy + hr + 5, shade(l.beard, -0.25), 0.5);
      }
      else blob(c, -hr - 0.8, hy - 3, 4, 10.5, vg(c, l.beard, hy - 3, hy + 8, 0.1, -0.2), 2);
    },
    face: (c, m, oo) => {
      const { hy, hr, fx } = m;
      if (oo.back) return;
      c.beginPath();
      c.moveTo(-hr + 1.6, hy + 2.2);
      c.quadraticCurveTo(-hr + 0.4, hy + 9, -2.6, hy + 12.4);
      c.quadraticCurveTo(-1, hy + 15.6, fx + 0.6, hy + 18.4);
      c.quadraticCurveTo(fx + 2.2, hy + 14.6, fx + 4.6, hy + 12);
      c.quadraticCurveTo(hr + 0.8, hy + 8.6, hr - 0.6, hy + 2.6);
      c.quadraticCurveTo(fx + 1, hy + 5.4, -hr + 1.6, hy + 2.2);
      c.closePath(); paint(c, vg(c, l.beard, hy + 2, hy + 18, 0.12, -0.2));
      arc3(c, fx - 2.4, hy + 7.4, fx - 1.6, hy + 11.6, fx - 0.4, hy + 14.6, shade(l.beard, -0.25), 0.5);
      arc3(c, fx + 2.6, hy + 7.4, fx + 2.2, hy + 10.6, fx + 1.4, hy + 13.4, shade(l.beard, -0.25), 0.5);
      arc3(c, fx + 0.6, hy + 4.4, fx - 2, hy + 3.6, fx - 4.4, hy + 6, shade(l.beard, 0.12), 1.9);
      arc3(c, fx + 0.6, hy + 4.4, fx + 3, hy + 3.6, fx + 5, hy + 6, shade(l.beard, 0.12), 1.9);
      dot(c, fx + 1.2, hy + 3, 1.75, shade(l.skin, -0.1), true);
    },
    hat: (c, m) => {
      const { hy, hr } = m, top = hy - hr;
      c.beginPath();
      c.moveTo(-hr + 0.4, top + 2.6); c.lineTo(hr - 0.2, top + 2.6);
      c.quadraticCurveTo(4.6, top - 7, 1.6, top - 12.4);
      c.quadraticCurveTo(-1, top - 16.4, -6.6, top - 17.6);
      c.quadraticCurveTo(-4.6, top - 13.4, -5, top - 9);
      c.quadraticCurveTo(-5.6, top - 3, -hr + 0.4, top + 2.6);
      c.closePath(); paint(c, vg(c, robe, top - 17, top + 3, 0.2, -0.12));
      dot(c, -0.8, top - 5.4, 0.9, '#ffe36a'); dot(c, 2.4, top - 1.6, 0.6, '#ffe36a'); dot(c, -3.4, top - 10.6, 0.6, '#ffe36a');
      oval(c, 0.2, top + 2.6, hr + 5.6, 2.7, vg(c, robe, top, top + 5.4, 0.1, -0.3), true);
      blob(c, -hr + 0.6, top - 0.4, hr * 2 - 1, 2.4, gold, 0.8, 'rgba(60,40,0,0.5)');
    },
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── alien ─────────────────────────

function alien(ctx, l, o) {
  const t = o.t || 0, sd = o.seed || 0;
  const s = {
    body: l.suit, legs: shade(l.suit, -0.16), skin: l.skin, bw: 10.4, waist: 9, bh: 14, legH: 11.5, hr: 9.4, neck: 0.4, arm: l.suit, hand: l.skin,
    shoe: shade(l.suit, -0.42), legW: 3.9, armW: 3.3, armL: 6.4, cuffArm: shade(l.suit, -0.3),
    torso: (c, m, oo) => {
      const { y0, by, bw } = m;
      clipTorso(c, m, () => { c.fillStyle = shade(l.suit, -0.3); c.fillRect(-bw, by - 2.4, bw * 2, 1.6); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-bw, y0 - 1, bw * 2, 3); });
      if (oo.back) return;
      dot(c, 1.2, y0 + 6.4, 2.1, '#ff5a8a', true);
      c.strokeStyle = '#ffe36a'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(1.2, y0 + 6.4, 3.4, 1.1, -0.4, 0, TAU); c.stroke();
    },
    head: (c, m, oo) => {
      const hy = m.hy - 2.6, fx = m.fx;
      const bob = Math.sin(t * 3 + sd) * 1.2;
      for (const [ax, tx, ty] of [[-3, -5.8 - bob * 0.4, hy - 16 + bob * 0.6], [3.2, 6.2 + bob * 0.4, hy - 16 - bob * 0.6]]) {
        arc3(c, ax, hy - 9, ax * 1.6, hy - 13, tx, ty, OUT, 2); arc3(c, ax, hy - 9, ax * 1.6, hy - 13, tx, ty, l.skin, 1);
        halo(c, tx, ty, 5, '#ffe36a', 0.6); dot(c, tx, ty, 1.5, '#ffe36a', true);
      }
      c.beginPath();
      c.moveTo(0.6, hy + 10.6);
      c.bezierCurveTo(-13.6, hy + 3, -12.6, hy - 10.6, 0, hy - 10.6);
      c.bezierCurveTo(12.6, hy - 10.6, 13.6, hy + 3, 0.6, hy + 10.6);
      c.closePath(); paint(c, rg(c, l.skin, 0, hy - 2, 11));
      if (oo.back) return;
      if (oo.blink) { line(c, fx - 6, hy - 0.4, fx - 2.4, hy + 0.8, '#0d0d18', 1); line(c, fx + 2, hy + 0.8, fx + 5.4, hy - 0.4, '#0d0d18', 1); }
      else {
        oval(c, fx - 4, hy - 0.4, 3.1, 4.7, '#0d0d18', false, 0.42); oval(c, fx + 3.7, hy - 0.4, 2.8, 4.7, '#0d0d18', false, -0.42);
        oval(c, fx - 4.9, hy - 2.2, 1, 1.6, 'rgba(255,255,255,0.85)', false, 0.42); oval(c, fx + 2.9, hy - 2.2, 0.9, 1.5, 'rgba(255,255,255,0.85)', false, -0.42);
        dot(c, fx - 3, hy + 1.6, 0.5, 'rgba(160,220,255,0.7)'); dot(c, fx + 4.6, hy + 1.6, 0.5, 'rgba(160,220,255,0.7)');
        if (l.eyes === 3) { oval(c, fx - 0.2, hy - 6.4, 1.7, 2.3, '#0d0d18'); dot(c, fx - 0.7, hy - 7.2, 0.5, 'rgba(255,255,255,0.85)'); }
      }
      dot(c, fx - 0.2, hy + 4, 0.35, shade(l.skin, -0.4)); dot(c, fx + 0.9, hy + 4, 0.35, shade(l.skin, -0.4));
      mouth(c, fx + 0.4, hy + 6.2, oo, { w: 1.9, ink: shade(l.skin, -0.6) });
    },
    collar: (c, m) => oval(c, 0.4, m.y0 + 0.2, 4.6, 1.9, shade(l.suit, 0.25), true),
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── robot ─────────────────────────

function robot(ctx, l, o) {
  const body = l.body, grey = '#6a707c';
  const t = o.t || 0, sd = o.seed || 0;
  const key = (c, x, y) => {
    const a = t * 2.4 + sd;
    line(c, x, y, x - 3, y, '#8a6a2a', 1.6);
    c.save(); c.translate(x - 4.4, y);
    oval(c, 0, -2.4 * Math.cos(a), 1.5, 2.3 * Math.abs(Math.cos(a)) + 0.5, '#d9b23a', true);
    oval(c, 0, 2.4 * Math.cos(a), 1.5, 2.3 * Math.abs(Math.cos(a)) + 0.5, '#d9b23a', true);
    c.restore();
  };
  const s = {
    body, legs: grey, skin: body, bw: 15, waist: 15, bh: 15.5, legH: 10.5, hr: 8, round: 1.8, arm: '#7a808c', hand: '#3a3f4a', shoe: '#3a3f4a', shoeK: 1.12,
    legW: 4.1, armW: 3.6, neck: -0.6,
    behind: (c, m, oo) => { if (!oo.back) key(c, -m.bw / 2 - 0.4, m.y0 + 8); },
    torso: (c, m, oo) => {
      const { y0, by, bw } = m, L = -bw / 2;
      clipTorso(c, m, () => { c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(L + 1.4, y0, 2.6, m.bh); c.fillStyle = 'rgba(0,0,0,0.14)'; c.fillRect(-bw, by - 2.6, bw * 2, 4); });
      for (const [rx, ry] of [[L + 1.6, y0 + 1.6], [bw / 2 - 1.6, y0 + 1.6], [L + 1.6, by - 1.4], [bw / 2 - 1.6, by - 1.4]]) dot(c, rx, ry, 0.6, 'rgba(0,0,0,0.35)');
      if (oo.back) { for (let i = 0; i < 4; i++) line(c, -3.6, y0 + 4 + i * 2, 3.6, y0 + 4 + i * 2, 'rgba(0,0,0,0.35)', 0.8); key(c, 4.4, y0 + 11); return; }
      blob(c, L + 3, y0 + 3, bw - 6, 8.4, '#14161e', 1.3, 'rgba(0,0,0,0.5)');
      const on = Math.floor(t * 3 + sd) % 3;
      ['#ff4a4a', '#ffd24a', '#4aff8a'].forEach((col, i) => { dot(c, 0.4 + i * 2.6, y0 + 5.4, 0.95, i === on ? col : shade(col, -0.62)); if (i === on) halo(c, 0.4 + i * 2.6, y0 + 5.4, 3.4, col, 0.7); });
      dot(c, -2.6, y0 + 7.4, 2.3, '#e8e8ee', 'rgba(0,0,0,0.5)');
      line(c, -2.6, y0 + 7.4, -2.6 + Math.cos(t * 2 + sd) * 1.7, y0 + 7.4 - Math.abs(Math.sin(t * 2 + sd)) * 1.7, '#c0392b', 0.6);
      for (let i = 0; i < 3; i++) line(c, 0.4 + i * 2.2, y0 + 8.4, 0.4 + i * 2.2, y0 + 10, 'rgba(255,255,255,0.3)', 0.7);
    },
    collar: (c, m) => blob(c, -2.6, m.y0 - 2.2, 5.2, 3, grey, 0.8),
    head: (c, m, oo) => {
      const hy = m.hy, fx = m.fx;
      const lit = Math.sin(t * 6 + sd) > 0;
      line(c, 0, hy - 6.5, 0, hy - 11.4, '#3a3f4a', 1.6); line(c, 0, hy - 6.5, 0, hy - 11.4, '#9aa0ac', 0.7);
      if (lit) halo(c, 0, hy - 12.6, 6, l.eye, 0.8);
      dot(c, 0, hy - 12.6, 1.8, lit ? l.eye : shade(l.eye, -0.55), true);
      blob(c, -9.8, hy - 2.4, 2.6, 5, grey, 1); blob(c, 7.2, hy - 2.4, 2.6, 5, grey, 1);
      blob(c, -8.2, hy - 7, 16.4, 13.6, vg(c, body, hy - 7, hy + 6.6, 0.2, -0.16), 2.6);
      line(c, -6.4, hy - 5.4, -6.4, hy + 4.6, 'rgba(255,255,255,0.24)', 1.2);
      if (oo.back) { for (let i = 0; i < 3; i++) line(c, -3, hy - 3 + i * 2.4, 3, hy - 3 + i * 2.4, 'rgba(0,0,0,0.3)', 0.8); return; }
      blob(c, fx - 6.4, hy - 4.6, 12.8, 6.2, '#12141c', 1.9, 'rgba(0,0,0,0.6)');
      const e = expr(oo);
      c.strokeStyle = l.eye; c.lineWidth = 1.3; c.lineCap = 'round';
      for (const [ex, d] of [[fx - 3, -1], [fx + 3, 1]]) {
        halo(c, ex, hy - 1.5, 3.6, l.eye, 0.55);
        c.beginPath();
        if (oo.blink) { c.moveTo(ex - 1.3, hy - 1.5); c.lineTo(ex + 1.3, hy - 1.5); c.stroke(); }
        else if (e === 'joy') { c.arc(ex, hy - 0.6, 1.5, PI * 1.1, PI * 1.9); c.stroke(); }
        else if (e === 'sad') { c.moveTo(ex + d * 1.4, hy - 0.6); c.lineTo(ex - d * 1.2, hy - 2.2); c.stroke(); }
        else if (e === 'angry') { c.moveTo(ex + d * 1.4, hy - 2.4); c.lineTo(ex - d * 1.2, hy - 0.8); c.stroke(); }
        else blob(c, ex - 1.2, hy - 2.8, 2.4, 2.6, l.eye, 0.7, false);
      }
      for (let i = 0; i < 5; i++) { const h = e === 'joy' || e === 'happy' ? 0.8 + Math.abs(Math.sin(t * 9 + i * 1.3)) * 1.6 : 1.3; c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(fx - 3.4 + i * 1.5, hy + 4.6 - h, 1, h); }
    },
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── vampire ─────────────────────────

function vampire(ctx, l, o) {
  const t = o.t || 0, sd = o.seed || 0;
  const night = '#17141f';
  const s = {
    body: '#221f2b', legs: '#15131c', skin: '#e9e4f2', arm: '#1c1a24', hand: '#e9e4f2', shoe: '#0e0d13', cuffArm: '#f4f4f4', brow: '#1a1420',
    eyes: { iris: '#c0182a', pr: 1.25 }, bh: 16.6, legH: 12.6, bw: 13.4, waist: 11.4,
    behind: (c, m, oo) => {
      const { y0, bw, hy, hr } = m;
      const fl = oo.moving ? 3 + Math.sin(m.p.ph * 2) : Math.sin(t * 1.5 + sd) * 0.7;
      if (!oo.back) {
        shape(c, [-bw / 2 - 2.6, y0 + 1, bw / 2 + 1.6, y0 + 1, bw / 2 + 4.4 - fl * 0.4, -2.4, -bw / 2 - 7.6 - fl, -1.4], vg(c, l.lining, y0, 0, 0.1, -0.35));
        shape(c, [-bw / 2 - 2.6, y0 + 1, -bw / 2 + 0.4, y0 + 1, -bw / 2 - 3.6 - fl, -1.6, -bw / 2 - 7.6 - fl, -1.4], night, false);
      }
      shape(c, [-bw / 2 - 0.6, y0 + 3.4, -hr - 4, hy - 2.6, -bw / 2 + 4, y0 + 0.4], night);
      shape(c, [bw / 2 + 0.6, y0 + 3.4, hr + 4, hy - 2.6, bw / 2 - 4, y0 + 0.4], night);
      if (!oo.back) { shape(c, [-bw / 2 + 0.4, y0 + 2.4, -hr - 2.4, hy - 0.6, -bw / 2 + 3.4, y0 + 0.8], l.lining, false); shape(c, [bw / 2 - 0.4, y0 + 2.4, hr + 2.4, hy - 0.6, bw / 2 - 3.4, y0 + 0.8], l.lining, false); }
    },
    torso: (c, m, oo) => {
      const { y0, bw } = m;
      if (oo.back) {
        const fl = oo.moving ? 2.4 : 0;
        shape(c, [-bw / 2 - 2, y0 + 0.4, bw / 2 + 2, y0 + 0.4, bw / 2 + 5.4 + fl, -2, -bw / 2 - 5.4 - fl, -2], vg(c, night, y0, 0, 0.14, -0.1));
        for (const fx of [-3.4, 0.4, 4]) arc3(c, fx * 0.7, y0 + 4, fx, -12, fx * 1.4, -2.6, 'rgba(255,255,255,0.07)', 0.9);
        return;
      }
      vNeck(c, m, '#f4f4f4', 7.4);
      lapels(c, m, '#2f2b3a', 7.6);
      shape(c, [0.2, y0 + 0.4, 4, y0 + 0.4, 3.4, y0 + 3.4, 2.1, y0 + 4.6, 0.8, y0 + 3.4], l.lining, OUT);
      dot(c, 2.1, y0 + 6.4, 1.5, '#e6c14a', true); dot(c, 2.1, y0 + 6.4, 0.7, '#c0182a');
      line(c, -bw / 2 + 1, y0 + 1.6, bw / 2 - 1, y0 + 1.6, '#e6c14a', 0.5);
    },
    hair: (c, m, oo) => {
      const { hy, hr } = m, top = hy - hr, g = vg(c, l.hair, top - 2, hy + 4, 0.22, -0.1);
      if (oo.back) { c.beginPath(); c.arc(0, hy, hr + 0.6, PI * 0.15, PI * 0.85, true); c.closePath(); paint(c, g); return; }
      c.beginPath();
      c.arc(0, hy, hr + 0.6, PI * 0.96, PI * 1.9);
      c.quadraticCurveTo(6.4, hy - 4.6, 4.6, hy - 5.4);
      c.lineTo(2.3, hy - 2.4); c.lineTo(-0.4, hy - 5.6);
      c.quadraticCurveTo(-5, hy - 5, (hr + 0.6) * Math.cos(PI * 0.96), hy + (hr + 0.6) * Math.sin(PI * 0.96));
      c.closePath(); paint(c, g);
      arc3(c, -4.6, top + 2.6, -1, top + 0.6, 3, top + 1.6, shade(l.hair, 0.4), 0.9);
    },
    face: (c, m, oo) => {
      if (oo.back) return;
      const { hy, fx } = m;
      shape(c, [fx - 1.4, hy + 5.6, fx - 0.7, hy + 7.8, fx, hy + 5.6], '#fff', 'rgba(20,14,38,0.5)');
      shape(c, [fx + 0.8, hy + 5.6, fx + 1.5, hy + 7.8, fx + 2.2, hy + 5.6], '#fff', 'rgba(20,14,38,0.5)');
    },
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── slime ─────────────────────────

function slime(ctx, l, o) {
  const t = o.t || 0, sd = o.seed || 0, p = pose(o);
  const hp = (o.walk || 0) * 6;
  const sq = p.moving ? Math.sin(hp) * 0.16 : Math.sin(t * 2.4 + sd) * 0.05;
  const hop = p.moving ? Math.max(0, Math.sin(hp)) * 3 : 0;
  const w = 12.6 * (1 - sq * 0.8), h = 19.5 * (1 + sq) + (o.anim === 'dance' ? Math.abs(p.beat) * 5 : 0);
  const c = l.col || '#7bd96a', dk = shade(c, -0.5);
  ctx.save(); ctx.globalAlpha *= 0.5; oval(ctx, 0, 0.2, w + 3.4, 2.7, shade(c, -0.2)); ctx.restore();
  ctx.translate(p.jx, -hop);
  ctx.save();
  ctx.globalAlpha *= 0.92;
  ctx.beginPath();
  ctx.moveTo(-w - 1.5, 0);
  ctx.bezierCurveTo(-w - 2.6, -h * 0.62, -w * 0.72, -h, 0, -h);
  ctx.bezierCurveTo(w * 0.72, -h, w + 2.6, -h * 0.62, w + 1.5, 0);
  ctx.quadraticCurveTo(0, 2.8, -w - 1.5, 0);
  ctx.closePath();
  const g = ctx.createRadialGradient(-w * 0.3, -h * 0.72, 1, 0, -h * 0.45, h * 0.95);
  g.addColorStop(0, shade(c, 0.5)); g.addColorStop(0.45, c); g.addColorStop(1, shade(c, -0.34));
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = dk; ctx.lineWidth = 1; ctx.stroke();
  ctx.clip();
  oval(ctx, 1, 1, w, h * 0.26, 'rgba(0,0,30,0.16)');
  for (let i = 0; i < 5; i++) dot(ctx, Math.sin(i * 2.1 + sd) * w * 0.6, -2 - ((t * 3.2 + i * 4.7 + sd) % (h - 5)), 0.6 + (i % 3) * 0.35, 'rgba(255,255,255,0.4)');
  // something it absorbed earlier
  ctx.save(); ctx.translate(-w * 0.35, -h * 0.26); ctx.rotate(Math.sin(t + sd) * 0.4); blob(ctx, -2, -1.2, 4, 2.4, 'rgba(255,255,255,0.3)', 0.6, 'rgba(0,0,30,0.3)'); ctx.restore();
  ctx.restore();
  oval(ctx, -w * 0.46, -h * 0.74, 3.2, 1.6, 'rgba(255,255,255,0.75)', false, -0.5);
  dot(ctx, -w * 0.66, -h * 0.52, 0.85, 'rgba(255,255,255,0.65)');
  if (o.back) return;
  eyes(ctx, 2.6, -h * 0.53, o, { gap: 3.5, rx: 2.4, ry: 2.9, pr: 1.5, brow: false });
  blush(ctx, 2.6, -h * 0.36, o, 6.4, 0.34);
  mouth(ctx, 2.9, -h * 0.3, { ...o, mood: (o.mood ?? 50) + 10 }, { w: 2.7 });
  if (o.drink) {
    const hx = o.sipping ? 9.4 : w + 4, hY = o.sipping ? -h * 0.16 : -h * 0.42;
    line(ctx, w - 2.5, -h * 0.36, hx, hY, dk, 5.2); line(ctx, w - 2.5, -h * 0.36, hx, hY, c, 3.8);
    if (o.sipping) heldGlass(ctx, hx + 0.4, hY + 1, o, -0.85); else heldGlass(ctx, hx + 1.4, hY + 2.4, o);
    dot(ctx, hx, hY, 2.1, c, dk);
  }
}

// ───────────────────────── skeleton ─────────────────────────

function skeleton(ctx, l, o) {
  const p = pose(o), t = o.t || 0;
  const bone = '#f0eadb', dk = '#1c1a22';
  ctx.translate(p.jx, 0);
  const by = (o.sit ? -9 : -13) + p.dip;
  const y0 = by - 15.5 - p.breath;
  const hr = 7.7, hy = y0 - hr + 0.4, fx = 2.2;
  const m = { bw: 13, sy: y0 + 1.6, hy, p, fx };
  const bones = (pts, w = 2.2) => limb(ctx, pts, w, bone, 0);
  const joint = (x, y, r = 1.55) => dot(ctx, x, y, r, bone, true);
  if (o.sit) {
    if (!o.back) for (const near of [0, 1]) { const hx = near ? 1.6 : -1.8, kx = hx + 7.4, ky = by - 0.6 + (near ? 0.5 : -0.6); bones([hx, by - 1, kx, ky, kx + 0.5, ky + 8]); joint(kx, ky); bones([kx + 0.5, ky + 8.6, kx + 4.4, ky + 8.8], 1.9); }
  } else for (const [hx, sw, lift] of [[-2.6, p.s1, p.l1], [2.6, p.s0, p.l0]]) {
    const [kx, ky, ex, ey] = ik(hx, by, hx + sw, -1.4 - lift, 6.3, 6.3, -1);
    bones([hx, by, kx, ky, ex, ey]); joint(kx, ky); bones([ex, ey + 0.2, ex + 4, ey + 0.4], 1.9);
  }
  const [near, far] = reach(m, o);
  const arm = (x0, tg) => { const [ex, ey, hx, hY] = ik(x0, m.sy, tg[0], tg[1], 6.1, 6.1, 1); bones([x0, m.sy, ex, ey, hx, hY], 2); joint(ex, ey, 1.4); return [hx, hY]; };
  const [fhx, fhy] = arm(-5.6, far); joint(fhx, fhy, 1.8);
  bones([0, by - 1, 0, y0 + 1], 2.1);
  blob(ctx, -5.2, by - 3.2, 10.4, 4.6, bone, 2.1);
  if (!o.back) { dot(ctx, -2, by - 1.2, 0.9, dk); dot(ctx, 2.4, by - 1.2, 0.9, dk); }
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(0.4, y0 + 3.6 + i * 2.8, 6.1 - i * 0.5, 1.5, 0, 0, TAU);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke(); ctx.strokeStyle = bone; ctx.lineWidth = 1.5; ctx.stroke();
  }
  bones([-5.8, y0 + 1.2, 5.8, y0 + 1.2], 2);
  if (o.sipping && o.drink && DRINKS[o.drink] && !o.back) for (let i = 0; i < 3; i++) dot(ctx, 1.6 + i * 0.9, y0 + 2 + ((t * 16 + i * 4.4) % 13), 0.75, DRINKS[o.drink].color); // it goes straight through
  // skull
  const e = expr(o);
  const open = !o.back && (e === 'joy' || e === 'angry') ? 1.6 : 0;
  blob(ctx, (o.back ? -4.6 : fx - 4.8), hy + 2.6 + open, 9.6, 5.6, shade(bone, -0.06), 2.1);
  if (open) blob(ctx, fx - 3.6, hy + 4.2, 7.2, 2.6, dk, 1, false);
  oval(ctx, 0, hy - 0.8, hr, hr * 0.94, rg(ctx, bone, 0, hy - 0.8, hr), true);
  if (!o.back) {
    oval(ctx, fx - 3, hy - 0.2, 2.3, 2.7, dk); oval(ctx, fx + 3, hy - 0.2, 2.1, 2.7, dk);
    if (!o.blink) { const gl = e === 'angry' ? '#ff6a5a' : '#bfe8ff'; dot(ctx, fx - 2.7, hy, 0.75, gl); dot(ctx, fx + 3.3, hy, 0.75, gl); }
    if (e === 'sad') { line(ctx, fx - 5.2, hy - 2.2, fx - 1.4, hy - 3.6, bone, 1.4); line(ctx, fx + 5, hy - 2.2, fx + 1.6, hy - 3.6, bone, 1.4); }
    shape(ctx, [fx - 0.2, hy + 2.4, fx + 1.2, hy + 2.4, fx + 0.5, hy + 4.2], dk, false);
    blob(ctx, fx - 3.7, hy + 4.4, 7.8, 2.3, '#fffdf4', 0.7, 'rgba(20,14,38,0.7)');
    for (let i = 0; i < 3; i++) line(ctx, fx - 1.7 + i * 1.95, hy + 4.7, fx - 1.7 + i * 1.95, hy + 6.4, 'rgba(20,14,38,0.55)', 0.45);
    if (open) blob(ctx, fx - 3.2, hy + 6.4 + open * 0.5, 6.8, 1.5, '#fffdf4', 0.5, 'rgba(20,14,38,0.6)');
    arc3(ctx, -hr + 1.6, hy + 1.6, -hr + 2.6, hy + 4, -hr + 4.2, hy + 4.4, shade(bone, -0.3), 0.6);
  } else arc3(ctx, -2, hy - 5, 0.6, hy - 2, -1, hy + 2, shade(bone, -0.25), 0.5);
  if (l.hat === 'top') hat(ctx, { hy: hy - 0.6, hr }, o, 'top', '#2a2a35');
  if (l.hat === 'cap') hat(ctx, { hy: hy - 0.6, hr }, o, 'cap', '#a02a2a');
  const [hx, hY] = arm(5.6, near);
  if (o.sipping) heldGlass(ctx, hx + 0.4, hY + 1, o, -0.85); else heldGlass(ctx, hx + 1.4, hY + 2.6, o);
  heldTray(ctx, hx + 1.5, hY - 1.6, o);
  joint(hx, hY, 1.9);
}

// ───────────────────────── dinosaur (and the gator on the door) ─────────────────────────

function dino(ctx, l, o) {
  const p = pose(o), t = o.t || 0, sd = o.seed || 0;
  const gator = l.variant === 'gator';
  const skin = l.skin, dk = shade(skin, -0.27), belly = shade(skin, 0.36);
  const e = expr(o);
  ctx.translate(p.jx, 0);
  const by = (o.sit ? -6 : -9.5) + p.dip;
  const wag = Math.sin(t * 2 + sd) * 1.6;
  // tail
  ctx.beginPath();
  ctx.moveTo(-4, by - 12);
  ctx.quadraticCurveTo(-17, by - 8.6, -23.6 + wag, -1.6);
  ctx.quadraticCurveTo(-13, by + 6, -3, by + 2);
  ctx.closePath(); paint(ctx, vg(ctx, skin, by - 12, by + 6, 0.1, -0.24));
  for (let i = 0; i < 4; i++) { const u = 0.2 + i * 0.19, x = -4 - u * 19, y = by - 11 + u * 9; if (gator) shape(ctx, [x - 1.5, y + 0.6, x - 0.4, y - 2.6 + u * 1.6, x + 1.5, y - 0.2], dk); else arc3(ctx, x, y - 0.2, x - 1.2, y + 2.6 - u, x - 1.6, y + 5.4 - u * 3.4, dk, 1.1); }
  // legs
  if (!o.sit) {
    for (const [hx, sw, lift, col] of [[-3.6, p.s1, p.l1, dk], [2.2, p.s0, p.l0, skin]]) {
      const fx = hx + sw * 0.9 + 0.6, fy = -3.2 - lift;
      oval(ctx, hx + sw * 0.25, by - 0.6, 4.7, 5.8, col, true);
      limb(ctx, [hx + sw * 0.4 - 0.6, by + 2.4, fx - 1.2, fy], 4.1, col, 0);
      blob(ctx, fx - 3.4, fy - 0.4, 10, 3.6, col, 1.7);
      for (let i = 0; i < 3; i++) shape(ctx, [fx + 2.4 + i * 1.7, fy + 3, fx + 3.2 + i * 1.7, fy + 0.6, fx + 4 + i * 1.7, fy + 3], '#f4efe2', 'rgba(20,14,38,0.5)');
    }
  } else if (!o.back) { blob(ctx, -1, by - 4.6, 12.4, 6.6, skin, 3); blob(ctx, 8, by + 0.6, 9.6, 3.6, skin, 1.7); }
  // torso
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0.5, by - 12.4, 10.2, 13.2, 0.12, 0, TAU);
  paint(ctx, rg(ctx, skin, 0, by - 13, 12.5));
  ctx.clip();
  if (!o.back && !l.shirt) { oval(ctx, 4, by - 9.6, 5.4, 9.6, belly); for (let i = 0; i < 4; i++) arc3(ctx, 0.4, by - 15 + i * 3.4, 4.4, by - 14 + i * 3.4, 8.6, by - 15 + i * 3.4, 'rgba(0,0,0,0.12)', 0.6); }
  if (l.shirt) {
    ctx.fillStyle = vg(ctx, l.shirt, by - 26, by - 7, 0.12, -0.16); ctx.fillRect(-12, by - 27, 24, 19.4);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-12, by - 8.4, 24, 0.9);
    if (l.flower) for (let i = 0; i < 7; i++) {
      const x = -7 + (i % 3) * 5.6 + (i > 2 ? 2.6 : 0), y = by - 21.4 + Math.floor(i / 3) * 5.6;
      for (let k = 0; k < 5; k++) dot(ctx, x + Math.cos(k * 1.257) * 1.3, y + Math.sin(k * 1.257) * 1.3, 0.85, l.flower);
      dot(ctx, x, y, 0.6, '#f2b632');
    }
    if (!o.back) {
      shape(ctx, [1, by - 26, 7.6, by - 26, 4.4, by - 20.4], belly, false);
      shape(ctx, [-0.6, by - 26.4, 4.4, by - 20.4, 1.6, by - 19], shade(l.shirt, 0.18), OUT); shape(ctx, [9, by - 26.4, 4.4, by - 20.4, 7.4, by - 19], shade(l.shirt, 0.18), OUT);
      line(ctx, 4.4, by - 20, 4.6, by - 8.6, 'rgba(0,0,0,0.3)', 0.6);
      if (l.role || gator) label(ctx, gator ? 'DOOR' : 'STAFF', -3.4, by - 14, o, 'bold 3px sans-serif', '#e8e8e8');
    } else if (l.role || gator) label(ctx, gator ? 'SECURITY' : 'STAFF', 0.5, by - 15, o, `bold ${gator ? 2.7 : 3.2}px sans-serif`, '#e8e8e8');
  }
  ctx.restore();
  // head: lowered to the glass when sipping, because those arms are not going to make it
  const hy = by - 30 + (o.sipping ? 5.5 : 0) - (o.anim === 'dance' ? Math.abs(p.beat) : 0);
  const open = !o.back && (e === 'joy' || e === 'angry') ? 2 : 0.3;
  limb(ctx, [1.5, by - 22, 0.6, hy + 3], 9, skin, 0);
  if (gator) {
    blob(ctx, 1.5, hy + 2.4 + open, 19, 3.2, dk, 1.5);
    dot(ctx, -1, hy, 6.4, rg(ctx, skin, -1, hy, 6.4), true);
    blob(ctx, 0, hy - 2.6, 21.6, 6.6, vg(ctx, skin, hy - 3, hy + 4, 0.12, -0.2), 3);
    for (let i = 0; i < 4; i++) dot(ctx, 5 + i * 3.6, hy - 2, 0.7, dk);
    if (!o.back) {
      dot(ctx, 5.6, hy - 3.6, 3, skin, true); dot(ctx, 20.2, hy - 2.6, 1.4, skin, true); dot(ctx, 20.4, hy - 2.8, 0.5, '#1a1a1a');
      if (o.blink) line(ctx, 4.4, hy - 3.6, 7, hy - 3.6, '#111', 0.8); else { dot(ctx, 6, hy - 3.8, 1.7, '#ffe36a'); oval(ctx, 6.2, hy - 3.8, 0.55, 1.5, '#111'); }
      if (e === 'angry') line(ctx, 3.4, hy - 6.4, 8.4, hy - 5, dk, 1.2);
      for (let i = 0; i < 7; i++) shape(ctx, [4.6 + i * 2.3, hy + 3.8, 5.6 + i * 2.3, hy + 5.8, 6.6 + i * 2.3, hy + 3.8], '#fff', 'rgba(20,14,38,0.4)');
    }
    ctx.save(); ctx.translate(-2.4, 0); ctx.rotate(-0.12); hat(ctx, { hy: hy + 1.4, hr: 5.6 }, o, 'fedora', '#2a2a35'); ctx.restore();
  } else {
    blob(ctx, 2, hy + 2.8 + open, 13.4, 3.8, dk, 1.9);
    for (let i = 0; i < 3; i++) shape(ctx, [-6.4 + i * 2.2, hy - 3 - i * 1.4, -5 + i * 2.4, hy - 7.4 - i * 1, -3.4 + i * 2.2, hy - 4.4 - i * 1], dk);
    dot(ctx, -1, hy, 7.5, rg(ctx, skin, -1, hy, 7.5), true);
    blob(ctx, -0.6, hy - 4.8, 17.4, 9.8, vg(ctx, skin, hy - 5, hy + 5, 0.14, -0.2), 4.2);
    if (!o.back) {
      dot(ctx, 3.4, hy - 4.8, 2.8, skin, true);
      if (o.blink) line(ctx, 2.2, hy - 3.4, 5.2, hy - 3.4, '#111', 0.9);
      else { dot(ctx, 3.8, hy - 3.6, 2.1, '#fff', 'rgba(20,14,38,0.6)'); dot(ctx, 4.4, hy - 3.5, 1.05, '#111'); dot(ctx, 4, hy - 4, 0.4, '#fff'); }
      if (e === 'angry') line(ctx, 1.4, hy - 6.6, 6.4, hy - 5, dk, 1.2);
      dot(ctx, 14.6, hy - 2.4, 0.75, dk);
      arc3(ctx, 2.6, hy + 2.4, 9, hy + 3.6, 16, hy + 2.6, dk, 0.7);
      for (let i = 0; i < 5; i++) shape(ctx, [4.6 + i * 2.3, hy + 3.2, 5.5 + i * 2.3, hy + 5.4, 6.4 + i * 2.3, hy + 3.2], '#fff', 'rgba(20,14,38,0.4)');
    }
  }
  // the famous arms
  let hx = 11.4, hY = by - 13.4;
  if (o.drink || o.carry) { hx = 12.6; hY = by - 15; }
  if (o.anim === 'dance') { hx = 11.6 + p.beat; hY = by - 19 - Math.abs(p.beat) * 1.5; }
  if (o.anim === 'brawl') { hx = 12.4 + Math.sin(t * 30) * 1.6; hY = by - 16; }
  const [ex, ey, ax, ay] = ik(6.2, by - 16.4, hx, hY, 3.6, 3.6, 1);
  limb(ctx, [6.2, by - 16.4, ex, ey, ax, ay], 2.9, skin, 0);
  if (o.sipping) heldGlass(ctx, ax + 0.6, ay + 1.4, o, -0.5); else heldGlass(ctx, ax + 1.4, ay + 2.4, o);
  heldTray(ctx, ax + 1.5, ay - 1.6, o);
  dot(ctx, ax, ay, 1.7, dk, true);
  line(ctx, ax + 1, ay - 0.6, ax + 2.4, ay - 1, '#f4efe2', 0.7); line(ctx, ax + 1.2, ay + 0.6, ax + 2.6, ay + 0.6, '#f4efe2', 0.7);
}

// ───────────────────────── business cat ─────────────────────────

function cat(ctx, l, o) {
  const fur = l.fur, dk = shade(fur, -0.3), lt = shade(fur, 0.4);
  const t = o.t || 0, sd = o.seed || 0;
  const s = {
    body: l.suit, legs: shade(l.suit, -0.16), skin: fur, arm: l.suit, hand: fur, bh: 16, legH: 11, hr: 8, shoe: '#15151b', cuffArm: '#f4f4f4', belt: shade(l.suit, -0.4),
    behind: (c, m) => {
      const tipX = -11 + Math.sin(t * 2.5 + sd) * 2.4;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(-5, m.by - 3); c.bezierCurveTo(-15, m.by - 2, -16, m.by - 14, tipX, m.by - 20);
      c.strokeStyle = OUT; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = fur; c.lineWidth = 3.2; c.stroke();
      dot(c, tipX, m.by - 20, 1.7, lt);
    },
    torso: (c, m, oo) => {
      if (oo.back) { line(c, 0, m.by - 6, 0, m.by, 'rgba(0,0,0,0.35)', 0.6); return; }
      vNeck(c, m, '#f6f6f2', 8.4, '#b02a3a');
      lapels(c, m, shade(l.suit, 0.16), 8.6);
      shape(c, [-m.bw / 2 + 2, m.y0 + 5.6, -m.bw / 2 + 4.6, m.y0 + 5.6, -m.bw / 2 + 3.9, m.y0 + 7.2], '#f6f6f2', false);
    },
    head: (c, m, oo) => {
      const { hy, hr, fx } = m;
      shape(c, [-7.4, hy - 3, -7, hy - 13, -0.8, hy - 6.6], fur);
      shape(c, [1.6, hy - 6.6, 7, hy - 13.2, 8.4, hy - 3], fur);
      shape(c, [-hr - 1, hy + 1, -hr - 3.4, hy + 3.8, -hr + 1, hy + 4.6], fur); shape(c, [hr + 1, hy + 1, hr + 3.4, hy + 3.8, hr - 1, hy + 4.6], fur);
      oval(c, 0, hy, hr + 1.4, hr - 0.2, rg(c, fur, 0, hy, hr), true);
      if (oo.back) { for (let i = -1; i <= 1; i++) arc3(c, i * 3 - 1.4, hy - 5.4, i * 3, hy - 3.6, i * 3 + 1.4, hy - 5.4, dk, 1); return; }
      shape(c, [-5.8, hy - 5.6, -5.8, hy - 10.4, -2.6, hy - 6.8], '#f0a8b8', false);
      shape(c, [3.4, hy - 6.8, 6, hy - 10.6, 6.9, hy - 5.6], '#f0a8b8', false);
      for (let i = -1; i <= 1; i++) line(c, fx + i * 1.7, hy - 7.2, fx + i * 1.9, hy - 5 + Math.abs(i) * 0.6, dk, 0.9);
      oval(c, fx + 0.4, hy + 3.6, 4.4, 2.9, lt);
      const e = expr(oo);
      if (oo.blink || e === 'joy') for (const ex of [fx - 3.3, fx + 3.3]) { c.beginPath(); c.arc(ex, hy + (oo.blink ? -1.6 : 0.8), 2.1, oo.blink ? PI * 0.15 : PI * 1.12, oo.blink ? PI * 0.85 : PI * 1.88); c.strokeStyle = '#1a1426'; c.lineWidth = 1; c.stroke(); }
      else for (const ex of [fx - 3.3, fx + 3.3]) {
        oval(c, ex, hy - 0.4, 2.2, 2.3, '#d6ea52', 'rgba(20,14,38,0.7)');
        oval(c, ex + 0.2, hy - 0.4, e === 'sad' || e === 'angry' ? 0.45 : 0.9, 1.9, '#111');
        dot(c, ex - 0.6, hy - 1.2, 0.45, '#fff');
      }
      if (e === 'angry') { line(c, fx - 5.6, hy - 3.6, fx - 1.4, hy - 2.2, dk, 1.1); line(c, fx + 5.6, hy - 3.6, fx + 1.6, hy - 2.2, dk, 1.1); }
      shape(c, [fx - 0.7, hy + 2.1, fx + 1.5, hy + 2.1, fx + 0.4, hy + 3.4], '#f08aa0', 'rgba(20,14,38,0.5)');
      arc3(c, fx + 0.4, hy + 3.4, fx - 0.6, hy + 5.4, fx - 2, hy + 4.4, '#3a2a2a', 0.7); arc3(c, fx + 0.4, hy + 3.4, fx + 1.4, hy + 5.4, fx + 2.8, hy + 4.4, '#3a2a2a', 0.7);
      whiskers(c, fx + 3.6, hy + 3.4, 'rgba(255,255,255,0.85)', 5.4);
    },
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── werewolf ─────────────────────────

function werewolf(ctx, l, o) {
  const fur = l.fur, dk = shade(fur, -0.28), lt = shade(fur, 0.3);
  const t = o.t || 0, sd = o.seed || 0;
  const s = {
    body: l.shirt, legs: '#3a4256', skin: fur, arm: fur, hand: fur, sleeve: 'none', bw: 15.6, waist: 12.6, bh: 17, legH: 12, hr: 8, shoe: dk, shoeK: 1.16, armW: 5, armL: 6.6, cuff: fur,
    behind: (c, m) => {
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(-5, m.by - 4); c.quadraticCurveTo(-18, m.by - 8 + Math.sin(t * 4 + sd) * 2.4, -15, m.by - 18.4);
      c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = fur; c.lineWidth = 5.4; c.stroke();
      dot(c, -15, m.by - 18.4, 2.2, lt);
    },
    torso: (c, m, oo) => {
      const { y0, by, bw } = m;
      clipTorso(c, m, () => { for (let i = 0; i < 7; i++) shape(c, [-bw / 2 - 1 + i * 2.6, by + 2, -bw / 2 + 0.4 + i * 2.6, by - 4.4 - (i % 2) * 1.4, -bw / 2 + 1.8 + i * 2.6, by + 2], fur, false); });
      shape(c, [-bw / 2 - 0.6, y0 + 2.4, -bw / 2 - 2.8, y0 + 1, -bw / 2 - 1.4, y0 + 4.2, -bw / 2 - 3, y0 + 5], fur, OUT);
      shape(c, [bw / 2 + 0.6, y0 + 2.4, bw / 2 + 2.8, y0 + 1, bw / 2 + 1.4, y0 + 4.2, bw / 2 + 3, y0 + 5], fur, OUT);
      if (oo.back) return;
      shape(c, [-1.6, y0 - 0.4, 5.6, y0 - 0.4, 4.6, y0 + 3, 3.2, y0 + 1.8, 2, y0 + 4.6, 0.8, y0 + 1.8, -0.6, y0 + 3], lt, OUT);
      for (let i = 0; i < 3; i++) line(c, -4.6 + i * 1.6, y0 + 8, -3 + i * 1.6, y0 + 12.4, dk, 0.8);
    },
    head: (c, m, oo) => {
      const { hy, fx } = m;
      shape(c, [-6.6, hy - 3, -7.4, hy - 13, -1.6, hy - 6.6], fur); shape(c, [1, hy - 6.6, 5, hy - 13.6, 7.2, hy - 3.6], fur);
      shape(c, [-8, hy + 1, -11, hy + 3.4, -7.6, hy + 4, -9.6, hy + 6.6, -5.4, hy + 6.4], fur);
      dot(c, 0, hy, 8, rg(c, fur, 0, hy, 8), true);
      if (oo.back) { for (let i = -1; i <= 1; i++) shape(c, [i * 3.4 - 1.6, hy + 4, i * 3.4, hy + 8.4, i * 3.4 + 1.6, hy + 4], dk, false); return; }
      shape(c, [-5.4, hy - 5.4, -6, hy - 10.4, -2.8, hy - 7], dk, false);
      const e = expr(oo), open = e === 'joy' || e === 'angry' ? 1.8 : 0;
      if (open) blob(c, 3.6, hy + 4.4, 9.6, 2.4 + open, '#5b1a26', 1.4);
      blob(c, 2, hy - 0.8, 12.4, 6.6, vg(c, fur, hy - 1, hy + 6, 0.1, -0.16), 2.8);
      oval(c, 8.6, hy + 3.9, 4.6, 1.7, lt);
      oval(c, 13.4, hy + 0.5, 1.8, 1.4, '#15151a'); dot(c, 12.9, hy + 0.1, 0.4, 'rgba(255,255,255,0.6)');
      eyes(c, fx + 0.4, hy - 2.4, oo, { gap: 2.6, rx: 1.7, ry: 1.6, white: '#ffd23a', pr: 0.75, brow: dk, browW: 1.3, squint: false, expr: e === 'joy' || e === 'happy' ? 'ok' : e === 'sip' ? 'ok' : 'angry' });
      shape(c, [6, hy + 5.6, 7, hy + 8, 8, hy + 5.6], '#fff', 'rgba(20,14,38,0.5)'); shape(c, [10.4, hy + 5.6, 11.4, hy + 7.8, 12.4, hy + 5.6], '#fff', 'rgba(20,14,38,0.5)');
    },
    frontTop: (c, m, oo, hx, hy) => { if (!oo.back) for (let i = -1; i <= 1; i++) line(c, hx + 1.2 + i * 0.4, hy + i * 1.3, hx + 3, hy + i * 1.7, '#f4efe2', 0.7); },
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── octopus ─────────────────────────

function octopus(ctx, l, o) {
  const col = l.col || '#b05ad0', dk = shade(col, -0.28), lt = shade(col, 0.34);
  const t = (o.t || 0) + (o.seed || 0), p = pose(o);
  const busy = o.anim === 'work', party = o.anim === 'dance';
  ctx.translate(p.jx, 0);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1, k = i % 3;
    const up = (busy && (i === 1 || i === 4 || i === 5)) || (party && (i === 2 || i === 5)) || (o.carry && i === 5);
    const bx = side * (3 + k * 3);
    const ex = side * (10 + k * 4.4) + Math.sin(t * 3 + i) * 2.5 + (p.moving ? Math.sin(p.ph + i * 1.3) * 2.4 : 0);
    const ey = up ? -27 - k * 3 + (o.carry && i === 5 ? 3 : Math.sin(t * 9 + i) * 3) : -1.8 - Math.abs(Math.sin(t * 2 + i)) * 2.6;
    const cx = side * (13.4 + k * 3.4), cy = up ? -13 : -9.6;
    ctx.beginPath(); ctx.moveTo(bx, -13.4); ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.strokeStyle = OUT; ctx.lineWidth = 5.6; ctx.stroke();
    ctx.strokeStyle = i % 2 ? col : dk; ctx.lineWidth = 4.1; ctx.stroke();
    for (const u of [0.42, 0.6, 0.78]) dot(ctx, (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * cx + u * u * ex, (1 - u) * (1 - u) * -13.4 + 2 * (1 - u) * u * cy + u * u * ey + 1.1, 0.7, lt);
    if (up && !o.back) {
      if (o.carry && i === 5) heldTray(ctx, ex + 1, ey - 2.4, o);
      else if (busy) {
        if (k === 1) { blob(ctx, ex - 1.9, ey - 9, 3.8, 8.4, vg(ctx, '#c8ccd6', ey - 9, ey, 0.3, -0.2), 1.2); blob(ctx, ex - 1.3, ey - 10.6, 2.6, 2, '#9aa0ac', 0.6); }
        else { blob(ctx, ex - 1.6, ey - 7, 3.2, 7, ['#4f9a3c', '#c98a2a', '#7a3a2a'][k], 1); blob(ctx, ex - 0.7, ey - 10, 1.4, 3.4, ['#4f9a3c', '#c98a2a', '#7a3a2a'][k], 0.5); ctx.fillStyle = '#f2efe6'; ctx.fillRect(ex - 1.5, ey - 5, 3, 2.4); }
      }
    }
  }
  const hy = -26 + Math.sin(t * 2) * 0.8 + p.dip * 0.5;
  blob(ctx, -9, -18.4, 18, 7.4, col, 3.6);
  ctx.beginPath();
  ctx.moveTo(-9.4, hy + 8.6);
  ctx.bezierCurveTo(-15.6, hy - 2, -11, hy - 14.6, 0, hy - 14.6);
  ctx.bezierCurveTo(11, hy - 14.6, 15.6, hy - 2, 9.4, hy + 8.6);
  ctx.quadraticCurveTo(0, hy + 12, -9.4, hy + 8.6);
  ctx.closePath(); paint(ctx, rg(ctx, col, 0, hy - 3, 14));
  oval(ctx, -5, hy - 9.4, 3.8, 2.2, 'rgba(255,255,255,0.45)', false, -0.5);
  for (const [sx, sy, r] of [[5.4, hy - 10.4, 1.3], [8.4, hy - 6.6, 1], [2.4, hy - 12.4, 0.8], [-8.6, hy - 3.4, 1.1]]) dot(ctx, sx, sy, r, dk);
  if (o.back) return;
  eyes(ctx, 2.6, hy + 1.6, o, { gap: 3.7, rx: 2.6, ry: 3.1, pr: 1.55, brow: false });
  blush(ctx, 2.6, hy + 5.4, o, 6.8, 0.32);
  mouth(ctx, 2.9, hy + 7.4, { ...o, mood: (o.mood ?? 60) + 8 }, { w: 2.5 });
  shape(ctx, [-1.6, -13.4, 2.9, -11.2, -1.6, -9], '#15151c'); shape(ctx, [7.4, -13.4, 2.9, -11.2, 7.4, -9], '#15151c'); dot(ctx, 2.9, -11.2, 1.3, '#2c2c36', true);
}

// ───────────────────────── the loan shark ─────────────────────────

function shark(ctx, l, o) {
  const grey = '#8e9aaa', dkg = '#6a7686';
  const s = {
    body: '#2a2a3a', legs: '#22222e', skin: grey, arm: '#2a2a3a', hand: grey, bw: 15, waist: 13, bh: 17.5, hr: 8, shoe: '#101016', cuffArm: '#f4f4f4', belt: '#15151d',
    behind: (c, m, oo) => { if (!oo.back) shape(c, [-m.bw / 2 + 1, m.by - 6, -m.bw / 2 - 6.6, m.by - 9.6, -m.bw / 2 - 4, m.by - 4.4, -m.bw / 2 - 6, m.by + 0.6, -m.bw / 2 + 1, m.by - 2], dkg); },
    torso: (c, m, oo) => {
      const { y0, bw } = m;
      clipTorso(c, m, () => { c.fillStyle = 'rgba(255,255,255,0.17)'; for (let i = 0; i < 8; i++) c.fillRect(-bw / 2 + 0.8 + i * 2.1, y0 - 1, 0.45, m.bh + 3); });
      if (oo.back) { shape(c, [-1.4, m.by - 5, 1.4, m.by - 5, 4.6, m.by - 9.4, 3.4, m.by - 3, 5, m.by + 1, 0, m.by - 1.4], dkg); return; }
      vNeck(c, m, '#f6f6f2', 8.6, '#c0392b');
      lapels(c, m, '#3a3a4c', 8.8);
      shape(c, [-bw / 2 + 2, y0 + 5.6, -bw / 2 + 4.8, y0 + 5.6, -bw / 2 + 4, y0 + 7.4], '#c0392b', false);
      dot(c, 2.3, y0 + 11.4, 0.7, '#e6c14a'); dot(c, 2.4, y0 + 13.8, 0.7, '#e6c14a');
    },
    head: (c, m, oo) => {
      const { hy } = m;
      if (oo.back) {
        shape(c, [-3, hy - 6, -0.6, hy - 17.4, 3.6, hy - 6], vg(c, dkg, hy - 17, hy - 5, 0.12, -0.14));
        oval(c, 0, hy - 0.4, 8.9, 8.7, vg(c, grey, hy - 9, hy + 8, 0.16, -0.16), true);
        for (const d of [-1, 1]) for (let i = 0; i < 3; i++) arc3(c, d * (4.6 + i * 1.3), hy - 0.6, d * (5.4 + i * 1.3), hy + 1.6, d * (4.6 + i * 1.3), hy + 3.8, 'rgba(0,0,0,0.3)', 0.6);
        return;
      }
      shape(c, [-5.6, hy - 4.6, -8.8, hy - 16.4, 0.6, hy - 7.8], vg(c, dkg, hy - 16, hy - 4, 0.12, -0.14));
      c.beginPath();
      c.moveTo(-8.2, hy + 6.8);
      c.quadraticCurveTo(-9.8, hy - 5.6, 1, hy - 9);
      c.quadraticCurveTo(12, hy - 8.6, 18.4, hy - 2.6);
      c.quadraticCurveTo(13, hy + 5.4, 6.4, hy + 7.8);
      c.quadraticCurveTo(-2, hy + 9.2, -8.2, hy + 6.8);
      c.closePath(); paint(c, vg(c, grey, hy - 9, hy + 8, 0.16, -0.16));
      const e = expr(oo), open = e === 'joy' || e === 'angry' ? 2 : 0.5;
      c.save(); c.clip();
      c.beginPath(); c.moveTo(-9, hy + 4.4); c.quadraticCurveTo(4, hy + 3.4, 19, hy - 2); c.lineTo(19, hy + 10); c.lineTo(-9, hy + 10); c.closePath(); c.fillStyle = '#eef0f2'; c.fill();
      c.beginPath(); c.moveTo(3.6, hy + 3.2); c.quadraticCurveTo(10, hy + 2, 16.4, hy - 1); c.quadraticCurveTo(11, hy + 3 + open * 1.6, 4, hy + 3.6 + open); c.closePath(); c.fillStyle = '#4a1620'; c.fill();
      for (let i = 0; i < 6; i++) { const x = 4.4 + i * 2.1, y = hy + 3.1 - i * 0.66; shape(c, [x, y, x + 0.9, y + 2.1, x + 1.9, y - 0.5], '#fff', 'rgba(20,14,38,0.4)'); }
      c.restore();
      if (oo.blink) line(c, 6.2, hy - 3.6, 8.8, hy - 3.6, '#0a0a10', 0.9); else { dot(c, 7.5, hy - 3.6, 1.6, '#0a0a10'); dot(c, 7, hy - 4.1, 0.5, '#fff'); }
      line(c, 5.2, hy - 6.2, 9.8, hy - 5 + (e === 'sad' ? -1 : 0), dkg, 1.1);
      dot(c, 15.6, hy - 3.4, 0.5, '#2a2a34');
      for (let i = 0; i < 3; i++) arc3(c, -4.4 + i * 1.8, hy - 1.4, -5.2 + i * 1.8, hy + 1, -4.4 + i * 1.8, hy + 3.4, 'rgba(0,0,0,0.32)', 0.6);
    },
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── the mascot ─────────────────────────

function mascot(ctx, l, o) {
  const p = pose(o), t = o.t || 0;
  const by = -9.5 + p.dip;
  const wing = '#d9822b';
  ctx.translate(p.jx, 0);
  for (const [hx, sw, lift, col] of [[-3, p.s1, p.l1, '#d9a81e'], [3, p.s0, p.l0, '#f2c230']]) {
    const [kx, ky, ex, ey] = ik(hx, by, hx + sw, -2 - lift, 4.2, 4.2, -1);
    limb(ctx, [hx, by, kx, ky, ex, ey], 3.2, col);
    shoe(ctx, ex + 0.3, ey + 2, '#e8552a', 1.25);
  }
  limb(ctx, [-9.6, by - 15, -13.6, by - 11, -15, by - 7], 3, shade(wing, -0.16));
  dot(ctx, -15, by - 7, 2.9, '#f4f4f4', true);
  blob(ctx, -0.6, by - 50.6, 6.4, 10, vg(ctx, '#f4efe2', by - 51, by - 41, 0.1, -0.2), 2.6);
  dot(ctx, 0.6, by - 50.6, 2.5, '#f4efe2', true); dot(ctx, 4.6, by - 50.6, 2.5, '#f4efe2', true);
  ctx.beginPath();
  ctx.moveTo(-10.6, by - 5);
  ctx.bezierCurveTo(-17.4, by - 24, -8, by - 43.4, 2.6, by - 42);
  ctx.bezierCurveTo(15.4, by - 40.4, 16, by - 17, 10.6, by - 3);
  ctx.quadraticCurveTo(0, by + 4.8, -10.6, by - 5);
  ctx.closePath(); paint(ctx, rg(ctx, wing, 0, by - 24, 21, 0.26, -0.3));
  for (const [x, y, r] of [[-9, by - 14, 2.2], [-10.4, by - 26, 1.8], [-4, by - 37, 2], [9.6, by - 31, 1.9], [10.6, by - 12, 2.2], [-2, by - 4.4, 2.4], [5, by - 6, 1.7]]) { arc3(ctx, x - r, y, x, y - r * 0.9, x + r, y, 'rgba(255,220,150,0.5)', 0.8); arc3(ctx, x - r, y + 0.7, x, y + r * 0.7, x + r, y + 0.7, 'rgba(90,40,0,0.3)', 0.7); }
  if (!o.back) {
    const wob = (k) => Math.sin(t * 5 + k) * 1.3;
    dot(ctx, -1, by - 27, 4.1, '#fff', true); dot(ctx, 7.6, by - 27, 3.9, '#fff', true);
    dot(ctx, 0 + wob(0), by - 26.2 + Math.cos(t * 5) * 0.8, 1.8, '#111'); dot(ctx, 8.6 + wob(1), by - 26.2 + Math.cos(t * 5 + 1) * 0.8, 1.8, '#111');
    ctx.beginPath(); ctx.moveTo(-3.6, by - 19); ctx.quadraticCurveTo(3.4, by - 17.6, 10.6, by - 19); ctx.quadraticCurveTo(3.4, by - 8.6, -3.6, by - 19); ctx.closePath();
    paint(ctx, '#5b1a26', 'rgba(20,14,38,0.7)');
    ctx.fillStyle = '#fff'; ctx.fillRect(-1.6, by - 18.4, 10.4, 1.5);
    oval(ctx, 3.6, by - 13.4, 2.6, 1.4, '#e2707e');
  }
  const wave = Math.sin(t * 6) * 3;
  limb(ctx, [9.6, by - 16, 13.4, by - 19, 15.4, by - 22.4 + wave], 3, wing);
  dot(ctx, 15.4, by - 22.4 + wave, 3, '#fff', true);
  for (let i = -1; i <= 1; i++) line(ctx, 15.4 + i * 1.5, by - 24.6 + wave, 15.4 + i * 2.2, by - 26.4 + wave, '#fff', 1.3);
}

// ───────────────────────── the critic ─────────────────────────

function critic(ctx, l, o) {
  const p = pose(o), t = o.t || 0, sd = o.seed || 0;
  if (p.moving) { shoe(ctx, -3.4 + p.s1 * 0.5, -p.l1 * 0.5, '#2a2018', 0.7); shoe(ctx, 2.4 + p.s0 * 0.5, -p.l0 * 0.5, '#2a2018', 0.7); ctx.translate(0, -2.4 - Math.abs(p.s) * 1.2); }
  const leaves = [[-10, -22, -0.75], [-5, -31, -0.35], [3, -35, 0.08], [10, -29, 0.5], [13, -20, 0.9], [-13, -16, -1.05], [-8, -36, -0.55], [8, -38, 0.42], [0, -27, 0]];
  const leaf = (x, y, r, col, k = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r + Math.sin(t * 1.8 + x) * 0.05);
    ctx.beginPath(); ctx.moveTo(0, 9 * k); ctx.quadraticCurveTo(-5.4 * k, 0, 0, -9.4 * k); ctx.quadraticCurveTo(5.4 * k, 0, 0, 9 * k); ctx.closePath();
    paint(ctx, vg(ctx, col, -9 * k, 9 * k, 0.22, -0.2));
    line(ctx, 0, 7.4 * k, 0, -7 * k, 'rgba(0,40,0,0.3)', 0.6);
    ctx.restore();
  };
  for (const [x, y, r] of leaves.slice(5)) leaf(x, y, r, '#2f7340');
  shape(ctx, [-7.8, -12.4, 7.8, -12.4, 6.2, 0, -6.2, 0], vg(ctx, '#b5633a', -12, 0, 0.12, -0.24));
  line(ctx, -6.9, -6.4, 6.9, -6.4, 'rgba(255,255,255,0.14)', 1.2);
  blob(ctx, -9.2, -15, 18.4, 3.8, vg(ctx, '#cf7a4c', -15, -11, 0.16, -0.14), 1.4);
  for (const [x, y, r] of leaves.slice(0, 5)) leaf(x, y, r, '#3f9150');
  leaf(...leaves[8], '#55a862', 0.9);
  if (o.back) return;
  // someone is in there
  oval(ctx, 2, -25.4, 6.4, 3.4, 'rgba(8,24,12,0.72)');
  if (o.blink) { line(ctx, -1.6, -25.6, 0.8, -25.6, '#fff', 0.7); line(ctx, 3.4, -25.6, 5.8, -25.6, '#fff', 0.7); }
  else for (const ex of [-0.4, 4.6]) { dot(ctx, ex, -25.6, 1.6, '#fff'); dot(ctx, ex + 0.4 + Math.sin(t * 0.7 + sd) * 0.4, -25.5, 0.8, '#111'); }
  ctx.strokeStyle = '#e6c14a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(4.6, -25.6, 2.6, 0, TAU); ctx.stroke();
  arc3(ctx, 6.6, -23.8, 8.4, -20, 7, -16.4, '#e6c14a', 0.5);
  limb(ctx, [8, -19, 13.6, -16.4], 2.6, '#e8b990', 0);
  blob(ctx, 11.6, -22.4, 7, 9, '#fbfbf6', 0.8);
  for (let i = 0; i < 4; i++) line(ctx, 12.8, -20.4 + i * 1.7, 12.8 + (i === 3 ? 2 : 4.6), -20.4 + i * 1.7, '#777', 0.45);
  const sc = Math.sin(t * 11 + sd) * 1.2;
  line(ctx, 15 + sc, -15.6, 18.4 + sc, -21.6, '#e6b422', 1.2); dot(ctx, 15 + sc, -15.6, 0.5, '#222');
  dot(ctx, 13.8, -16.2, 1.7, '#e8b990', true);
}

export const CRITTERS = { raccoons, possum, pigeon, ghost, wizard, alien, robot, vampire, slime, skeleton, dino, cat, werewolf, octopus, shark, mascot, critic };

/** Design heights (px before scaling), for bubbles and picking. */
export const HEIGHTS = { raccoons: 55, possum: 42, pigeon: 27, ghost: 42, wizard: 62, alien: 52, robot: 50, vampire: 48, slime: 22, skeleton: 46, dino: 48, cat: 50, werewolf: 51, octopus: 42, shark: 54, mascot: 60, critic: 46 };

export function drawFrog(ctx, t, seed) {
  const hop = Math.max(0, Math.sin(t * 3 + seed)) * 5;
  ctx.save();
  ctx.translate(0, -hop);
  line(ctx, -4, -1.4, -6.6, 0, '#2f7a34', 1.7); line(ctx, 4, -1.4, 6.6, 0, '#2f7a34', 1.7);
  oval(ctx, 0, -3.2, 4.9, 3.5, rg(ctx, '#56b84e', 0, -3.2, 4.6), true);
  oval(ctx, 0.4, -2, 3, 1.7, 'rgba(255,255,220,0.35)');
  dot(ctx, -2.4, -6.3, 1.8, '#56b84e', true); dot(ctx, 2.4, -6.3, 1.8, '#56b84e', true);
  dot(ctx, -2.2, -6.5, 0.85, '#111'); dot(ctx, 2.6, -6.5, 0.85, '#111');
  arc3(ctx, -1.6, -2.8, 0.4, -2, 2.4, -2.8, '#1f4a22', 0.5);
  ctx.restore();
}
