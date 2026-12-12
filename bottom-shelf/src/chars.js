// Procedural character art. Every patron and staff member is drawn from a
// `look` description with canvas primitives — no sprites, no images.
//
// drawChar(ctx, look, o) draws with the feet at (0,0). The art faces screen-right;
// `o.dir` (0 +x, 1 +y, 2 -x, 3 -y) picks mirroring and front/back views.

import { rr, shade } from './iso.js';
import { DRINKS } from './defs.js';

const OUT = 'rgba(12,10,24,0.5)';
const TAU = Math.PI * 2;

function blob(ctx, x, y, w, h, col, r = 3, outline = true) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = col;
  ctx.fill();
  if (outline) { ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke(); }
}
function dot(ctx, x, y, r, col, outline) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  if (outline) { ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke(); }
}
function oval(ctx, x, y, rx, ry, col, outline, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  if (outline) { ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, col, w = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function label(ctx, text, x, y, o, font, col) {
  ctx.save();
  ctx.translate(x, y);
  if (o.flip) ctx.scale(-1, 1);
  ctx.fillStyle = col; ctx.font = font; ctx.textAlign = 'center';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
function shape(ctx, pts, col, outline = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  if (outline) { ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.lineJoin = 'round'; ctx.stroke(); }
}

/** A little glass, bottom-centre at (x,y). `left` is how full it is. */
export function drawGlass(ctx, x, y, id, left = 1, t = 0) {
  const d = DRINKS[id];
  if (!d) return;
  const col = d.color;
  const glass = 'rgba(220,235,255,0.55)';
  const fill = Math.max(0.12, left);
  switch (d.glass) {
    case 'pint':
      ctx.fillStyle = glass; ctx.fillRect(x - 2.2, y - 7.5, 4.4, 7.5);
      ctx.fillStyle = col; ctx.fillRect(x - 1.8, y - 0.6 - 6 * fill, 3.6, 6 * fill);
      if (left > 0.5) { ctx.fillStyle = '#fff8e6'; ctx.fillRect(x - 2.2, y - 8.2, 4.4, 1.6); }
      break;
    case 'shot':
      ctx.fillStyle = glass; ctx.fillRect(x - 1.6, y - 4, 3.2, 4);
      ctx.fillStyle = col; ctx.fillRect(x - 1.2, y - 0.5 - 3 * fill, 2.4, 3 * fill);
      break;
    case 'rocks':
      ctx.fillStyle = glass; ctx.fillRect(x - 2.4, y - 4.6, 4.8, 4.6);
      ctx.fillStyle = col; ctx.fillRect(x - 2, y - 0.5 - 3.4 * fill, 4, 3.4 * fill);
      break;
    case 'wine':
      line(ctx, x, y, x, y - 4, glass, 0.9);
      line(ctx, x - 1.8, y, x + 1.8, y, glass, 0.9);
      ctx.beginPath(); ctx.ellipse(x, y - 6, 2.6, 3, 0, 0, TAU); ctx.fillStyle = glass; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y - 5.4, 2.1, 2.2 * fill, 0, 0, TAU); ctx.fillStyle = col; ctx.fill();
      break;
    case 'cocktail':
      line(ctx, x, y, x, y - 4, glass, 0.9);
      line(ctx, x - 1.8, y, x + 1.8, y, glass, 0.9);
      shape(ctx, [x - 3.4, y - 8, x + 3.4, y - 8, x, y - 3.8], glass, false);
      shape(ctx, [x - 2.6 * fill - 0.4, y - 7.2, x + 2.6 * fill + 0.4, y - 7.2, x, y - 4.2], col, false);
      dot(ctx, x + 2.2, y - 8.4, 0.9, '#7dbb3c');
      break;
    case 'flute':
      line(ctx, x, y, x, y - 3, glass, 0.9);
      line(ctx, x - 1.5, y, x + 1.5, y, glass, 0.9);
      ctx.fillStyle = glass; ctx.fillRect(x - 1.5, y - 9.5, 3, 6.5);
      ctx.fillStyle = col; ctx.fillRect(x - 1.1, y - 3.4 - 5.4 * fill, 2.2, 5.4 * fill);
      break;
    default: { // weird
      const pulse = 0.5 + 0.5 * Math.sin(t * 4 + x);
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 5 + pulse * 4;
      dot(ctx, x, y - 3.4, 3.2, col);
      ctx.restore();
      ctx.fillStyle = glass; ctx.fillRect(x - 1, y - 8, 2, 2.4);
      dot(ctx, x - 1, y - 4.2, 0.8, 'rgba(255,255,255,0.8)');
    }
  }
}

function pose(o) {
  const ph = (o.walk || 0) * 5.2;
  const m = o.moving;
  let bob = m ? Math.abs(Math.sin(ph)) * 1.6 : 0;
  let jx = 0;
  if (o.anim === 'dance') bob = Math.abs(Math.sin(o.t * 7 + (o.seed || 0))) * 3.2;
  if (o.anim === 'brawl') { jx = Math.sin(o.t * 37 + (o.seed || 0)) * 2.2; bob = Math.abs(Math.sin(o.t * 23)) * 2; }
  if (o.anim === 'work') bob = Math.abs(Math.sin(o.t * 9)) * 1.2;
  return { ph, bob, jx, la: m ? Math.max(0, Math.sin(ph)) * 3 : 0, lb: m ? Math.max(0, -Math.sin(ph)) * 3 : 0, swing: m ? Math.sin(ph) * 2.2 : 0 };
}

function mouth(ctx, x, y, mood) {
  ctx.beginPath();
  if (mood >= 66) ctx.arc(x, y - 0.6, 2, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood < 36) ctx.arc(x, y + 1.6, 2, 1.15 * Math.PI, 1.85 * Math.PI);
  else { ctx.moveTo(x - 1.4, y + 0.4); ctx.lineTo(x + 1.4, y + 0.4); }
  ctx.strokeStyle = 'rgba(40,20,20,0.85)';
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function eyes(ctx, hy, o, col = '#1a1420', r = 0.95) {
  if (o.back) return;
  if (o.blink) { line(ctx, 0.2, hy - 1, 2.2, hy - 1, col, 0.8); line(ctx, 3.8, hy - 1, 5.8, hy - 1, col, 0.8); return; }
  dot(ctx, 1.2, hy - 1, r, col);
  dot(ctx, 4.8, hy - 1, r, col);
}

/**
 * Shared two-legged body. `s` describes colours/sizes and may supply hooks:
 * behind(ctx, m), torso(ctx, m), head(ctx, m), front(ctx, m) — m holds layout metrics.
 */
function humanoid(ctx, s, o) {
  const p = pose(o);
  const legH = s.legH ?? 11, bw = s.bw ?? 13, bh = s.bh ?? 17, hr = s.hr ?? 7.5;
  ctx.translate(p.jx, 0);
  const by = -legH - p.bob + (o.sit ? 2 : 0);
  const hy = by - bh - hr + 3;
  const m = { by, bw, bh, hr, hy, p, legH };
  if (s.behind) s.behind(ctx, m, o);

  // legs
  if (!s.noLegs) {
    const lc = s.legs, shoe = s.shoe || '#1c1a22';
    if (o.sit) {
      if (!o.back) {
        blob(ctx, -3, by - 3.5, 10, 4.6, lc, 2);
        blob(ctx, 4.5, by - 3, 4, 8.5, lc, 1.5);
        blob(ctx, 4, by + 4.5, 6, 2.6, shoe, 1, false);
      }
    } else {
      blob(ctx, -4.6, by - 2, 4.2, legH + 2 - p.la, lc, 1.5);
      blob(ctx, -5, -2.6 - p.la, 6, 2.6, shoe, 1, false);
      blob(ctx, 0.6, by - 2, 4.2, legH + 2 - p.lb, lc, 1.5);
      blob(ctx, 0.2, -2.6 - p.lb, 6, 2.6, shoe, 1, false);
    }
  }
  // back arm
  const armC = s.arm || shade(s.body.startsWith('#') ? s.body : '#888888', -0.12);
  const sy = by - bh + 4.5;
  if (!s.noArms) line(ctx, -bw / 2 + 1.5, sy, -bw / 2 + 0.5 - p.swing * 0.6, sy + 9, armC, 3.6);

  // torso
  blob(ctx, -bw / 2, by - bh, bw, bh, s.body, 4);
  if (s.torso) s.torso(ctx, m, o);

  // head
  if (s.head) s.head(ctx, m, o);
  else {
    dot(ctx, 0, hy, hr, s.skin, true);
    if (s.hairFn) s.hairFn(ctx, m, o);
    eyes(ctx, hy, o);
    if (!o.back) mouth(ctx, 3, hy + 3, o.mood ?? 50);
    if (s.face) s.face(ctx, m, o);
  }

  // front arm (+ whatever it is holding)
  if (!s.noArms) {
    const hand = s.hand || s.skin || '#ddd';
    const hx0 = bw / 2 - 1.5;
    let hx = hx0 + p.swing * 0.6 + 0.5, hY = sy + 9;
    const holding = o.drink || o.carry || o.anim === 'dance' || o.anim === 'brawl' || o.anim === 'work' || o.hold;
    if (holding) { hx = bw / 2 + 4; hY = sy + 4; }
    if (o.sipping) { hx = 5; hY = hy + 5; }
    if (o.anim === 'dance') { hx = bw / 2 + 3; hY = hy - 4 - p.bob; line(ctx, -bw / 2 + 1.5, sy, -bw / 2 - 3, hy - 4 - p.bob, armC, 3.4); }
    if (o.anim === 'brawl') { hx = bw / 2 + 6 + Math.sin(o.t * 30) * 3; hY = sy + 1; }
    if (o.anim === 'work') { hx = bw / 2 + 3; hY = sy + 3 + Math.sin(o.t * 16) * 2.5; }
    line(ctx, hx0, sy, hx, hY, armC, 3.6);
    dot(ctx, hx, hY, 1.9, hand);
    if (!o.back) {
      if (o.drink) drawGlass(ctx, hx + 1.5, hY + 1, o.drink, o.left ?? 1, o.t);
      if (o.carry) {
        oval(ctx, hx + 2, hY - 1, 6.5, 2.2, '#b9bdc8', true);
        drawGlass(ctx, hx + 2, hY - 2, o.carry, 1, o.t);
      }
    }
    if (s.front) s.front(ctx, m, o, hx, hY);
  }
}

// ───────────────────────── humans ─────────────────────────

function hair(ctx, m, o, l) {
  const { hy, hr } = m;
  const c = l.hair;
  if (l.hat === 'bandana' || l.hairStyle === 'bald') { if (o.back && l.hairStyle !== 'bald') dot(ctx, 0, hy, hr - 0.4, c); return; }
  if (o.back) dot(ctx, 0, hy, hr + 0.2, c, true);
  switch (l.hairStyle) {
    case 'afro':
      dot(ctx, -0.5, hy - 2.5, hr + 3.2, c, true);
      if (!o.back) { dot(ctx, 0.8, hy + 0.6, hr - 0.6, l.skin); }
      break;
    case 'mohawk':
      shape(ctx, [-5, hy - hr + 2, -3.5, hy - hr - 6.5, -1, hy - hr - 2, 0.5, hy - hr - 7.5, 2.5, hy - hr - 2, 4.5, hy - hr - 5.5, 4.5, hy - hr + 2.5], c);
      break;
    case 'long':
      if (!o.back) {
        ctx.beginPath(); ctx.arc(0, hy, hr + 0.5, Math.PI * 1.02, Math.PI * 1.9); ctx.lineTo(1, hy - 2.5); ctx.closePath();
        ctx.fillStyle = c; ctx.fill();
        blob(ctx, -hr - 0.8, hy - 2, 4.4, 12.5, c, 2, false);
      } else blob(ctx, -hr - 0.2, hy - 2, hr * 2 + 0.4, 12.5, c, 3, false);
      break;
    case 'bun':
      dot(ctx, -3.5, hy - hr - 1, 3.4, c, true);
      if (!o.back) { ctx.beginPath(); ctx.arc(0, hy, hr + 0.4, Math.PI * 1.02, Math.PI * 1.85); ctx.lineTo(0, hy - 3); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
      break;
    case 'slick':
      if (!o.back) { ctx.beginPath(); ctx.arc(0, hy, hr + 0.3, Math.PI * 1.0, Math.PI * 1.8); ctx.lineTo(2, hy - 4.4); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
      break;
    default: // short
      if (!o.back) { ctx.beginPath(); ctx.arc(0, hy, hr + 0.5, Math.PI * 0.98, Math.PI * 1.88); ctx.lineTo(1.5, hy - 3.2); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
  }
}

function hat(ctx, m, o, kind, col) {
  const { hy, hr } = m;
  const top = hy - hr;
  switch (kind) {
    case 'cap':
      ctx.beginPath(); ctx.arc(0, hy - 1.5, hr + 0.6, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke();
      if (!o.back) blob(ctx, 2, hy - 3, hr + 3, 2.4, shade(col, -0.2), 1.2);
      break;
    case 'beanie':
      ctx.beginPath(); ctx.arc(0, hy - 2, hr + 0.7, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke();
      blob(ctx, -hr - 1, hy - 4, hr * 2 + 2, 3, shade(col, -0.18), 1.4);
      dot(ctx, 0, top - 3.4, 1.8, shade(col, 0.25));
      break;
    case 'fedora':
      blob(ctx, -hr + 1, top - 5.5, hr * 2 - 2, 8, col, 2.5);
      blob(ctx, -hr - 3.5, top + 1.2, hr * 2 + 7, 2.6, col, 1.3);
      ctx.fillStyle = shade(col, -0.35); ctx.fillRect(-hr + 1.4, top - 0.6, hr * 2 - 2.8, 1.8);
      break;
    case 'bandana':
      ctx.beginPath(); ctx.arc(0, hy - 1, hr + 0.4, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke();
      shape(ctx, [-hr, hy - 2, -hr - 4, hy + 1, -hr - 1.5, hy + 2.5], col);
      break;
    case 'top':
      blob(ctx, -5, top - 10, 10, 11, col, 1.5);
      blob(ctx, -8, top + 0.2, 16, 2.4, col, 1.2);
      ctx.fillStyle = '#a02a3a'; ctx.fillRect(-4.6, top - 2, 9.2, 1.8);
      break;
    case 'bow':
      shape(ctx, [-5, top - 3, 0, top, -5, top + 3], col);
      shape(ctx, [5, top - 3, 0, top, 5, top + 3], col);
      dot(ctx, 0, top, 1.4, shade(col, -0.3));
      break;
    default:
  }
}

function accessory(ctx, m, o, l) {
  if (o.back) return;
  const { hy, hr } = m;
  switch (l.acc) {
    case 'glasses':
      ctx.strokeStyle = '#1a1a22'; ctx.lineWidth = 0.9;
      ctx.strokeRect(-0.6, hy - 2.6, 3.4, 3); ctx.strokeRect(3.4, hy - 2.6, 3.4, 3);
      break;
    case 'shades':
      blob(ctx, -1.2, hy - 2.8, 8.8, 3.2, '#111118', 1.2, false);
      break;
    case 'beard':
      ctx.beginPath(); ctx.arc(0.6, hy + 0.6, hr - 0.2, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath(); ctx.fillStyle = l.hair; ctx.fill();
      mouth(ctx, 3, hy + 3, o.mood ?? 50);
      break;
    case 'mustache':
      blob(ctx, 0.6, hy + 1.2, 5.6, 1.8, l.hair, 0.9, false);
      break;
    case 'monocle':
      ctx.strokeStyle = '#e6c14a'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(4.8, hy - 1, 2.2, 0, TAU); ctx.stroke();
      line(ctx, 6.4, hy + 0.8, 7, hy + 7, '#e6c14a', 0.6);
      break;
    default:
  }
}

function human(ctx, l, o) {
  const s = {
    body: l.top, legs: l.bottom, skin: l.skin,
    bw: l.extra === 'security' ? 15.5 : 13,
    hairFn: (c, m, oo) => { hair(c, m, oo, l); if (l.hat) hat(c, m, oo, l.hat, l.hatCol); },
    face: (c, m, oo) => {
      accessory(c, m, oo, l);
      if (l.extra === 'clown' && !oo.back) dot(c, 5.6, m.hy + 1, 1.9, '#e02a2a', true);
      if (l.extra === 'goggles') { blob(c, -m.hr + 0.5, m.hy - 5.6, m.hr * 2 - 1, 3.2, '#3a3f4a', 1.4); if (!oo.back) { dot(c, 1, m.hy - 4, 1.5, '#7ef0ff'); dot(c, 5, m.hy - 4, 1.5, '#7ef0ff'); } }
      if (l.extra === 'cape' && !oo.back) blob(c, -1.5, m.hy - 2.8, 9, 3.4, '#1a1a22', 1.4, false), dot(c, 1.2, m.hy - 1.1, 0.8, '#fff'), dot(c, 4.8, m.hy - 1.1, 0.8, '#fff');
    },
    behind: (c, m, oo) => {
      if (l.extra === 'cape') shape(c, [-m.bw / 2 - 1, m.by - m.bh + 2, m.bw / 2 - 2, m.by - m.bh + 2, m.bw / 2 + (oo.moving ? -6 : -1), m.by + 6, -m.bw / 2 - 5 - (oo.moving ? 3 : 0), m.by + 7], l.capeCol);
    },
    torso: (c, m, oo) => {
      const { by, bw, bh } = m;
      const x0 = -bw / 2, y0 = by - bh;
      switch (l.extra) {
        case 'vest':
          blob(c, x0, y0, 4, bh, '#1f1a18', 3, false); blob(c, x0 + bw - 4, y0, 4, bh, '#1f1a18', 3, false);
          if (oo.back) { blob(c, x0, y0, bw, bh, '#1f1a18', 4); dot(c, 0, y0 + 8, 3, '#c9c0a8'); }
          break;
        case 'studs':
          for (let i = 0; i < 3; i++) dot(c, x0 + 2.5 + i * 4, y0 + 3.5, 0.7, '#c8ccd6');
          if (!oo.back) line(c, 0, y0 + 2, 1.5, by - 1, '#c8ccd6', 0.7);
          break;
        case 'flannel':
          c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 0.8;
          for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x0 + i * (bw / 4), y0 + 1); c.lineTo(x0 + i * (bw / 4), by - 1); c.stroke(); }
          for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x0 + 1, y0 + i * (bh / 4)); c.lineTo(x0 + bw - 1, y0 + i * (bh / 4)); c.stroke(); }
          break;
        case 'tie':
          if (!oo.back) { shape(c, [0.5, y0 + 0.5, 6, y0 + 0.5, 3.2, y0 + 7], '#f4f4f4', false); shape(c, [2.6, y0 + 1.5, 4, y0 + 1.5, 4.4, y0 + 9, 3.3, y0 + 11, 2.2, y0 + 9], l.tieCol || '#c0392b', false); }
          break;
        case 'apron':
          if (!oo.back) blob(c, x0 + 2.5, y0 + 5, bw - 3.5, bh - 4, '#2b2b33', 2, false);
          else { line(c, x0 + 2, y0 + 8, x0 + bw - 2, y0 + 8, '#2b2b33', 1.2); }
          break;
        case 'tray':
          if (!oo.back) blob(c, x0 + 2.5, y0 + 8, bw - 3.5, bh - 7, '#8a2a2a', 2, false);
          break;
        case 'security':
          if (oo.back) label(c, 'SECURITY', 0, y0 + 7.5, oo, 'bold 3.6px sans-serif', '#e8e8e8');
          else { c.fillStyle = '#e8e8e8'; c.fillRect(1.5, y0 + 4, 4, 1.4); }
          break;
        case 'mop':
          if (!oo.back) { blob(c, x0 + 2.5, y0 + 6, bw - 5, bh - 5, shade(l.top, -0.2), 2, false); line(c, x0 + 3.5, y0, x0 + 3.5, y0 + 6, shade(l.top, -0.2), 1.4); line(c, x0 + bw - 3.5, y0, x0 + bw - 3.5, y0 + 6, shade(l.top, -0.2), 1.4); }
          break;
        case 'clown':
          for (let i = 0; i < 3; i++) dot(c, 3 * (oo.back ? 0 : 1), y0 + 4 + i * 4.2, 1.4, ['#e03a3a', '#3a9ae0', '#f2d024'][i]);
          for (let i = -2; i <= 2; i++) dot(c, i * 2.8, y0 + 0.6, 2, '#fff', true);
          break;
        case 'goggles':
          line(c, x0 + 1, y0 + 6, x0 + bw - 1, y0 + 6, '#7ef0ff', 0.8);
          line(c, x0 + 1, y0 + 11, x0 + bw - 1, y0 + 11, 'rgba(0,0,0,0.2)', 0.8);
          break;
        case 'cape':
          if (!oo.back) label(c, '★', 1.5, y0 + 9, oo, 'bold 6px sans-serif', '#ffe36a');
          else blob(c, x0 - 1, y0 + 1, bw + 2, bh + 3, l.capeCol, 3);
          break;
        case 'gold': {
          const tw = 0.5 + 0.5 * Math.sin(oo.t * 5 + (oo.seed || 0));
          dot(c, x0 + 3, y0 + 4, 0.6 + tw, '#fff');
          dot(c, x0 + 9, y0 + 11, 1.4 - tw, '#fff');
          break;
        }
        default:
      }
    },
    front: (c, m, oo, hx, hy) => {
      if (l.extra === 'phone' && !oo.drink && !oo.back) blob(c, hx - 0.5, hy - 6, 3.4, 6, '#15151c', 0.8);
      if (l.extra === 'mop' && (oo.anim === 'work' || oo.moving)) {
        line(c, hx, hy - 12, hx + 5, 0, '#b89a6a', 1.3);
        blob(c, hx + 1, -3, 9, 3.4, '#d9d9e0', 1.5);
      }
    },
  };
  humanoid(ctx, s, o);
}

// ───────────────────────── the stranger kinds ─────────────────────────

function raccoonFace(ctx, hy, hr, o, fur = '#8e8f96', maskCol = '#23232b') {
  dot(ctx, -hr + 1.5, hy - hr + 1.5, 2.8, fur, true);
  dot(ctx, hr - 2, hy - hr + 1.2, 2.8, fur, true);
  dot(ctx, 0, hy, hr, fur, true);
  if (o.back) return;
  blob(ctx, -hr + 1.4, hy - 3.2, hr * 2 - 1.4, 4.6, maskCol, 2.2, false);
  oval(ctx, 4, hy + 2.6, 4.4, 3.2, '#e9e6e0');
  dot(ctx, 1.4, hy - 1, 1.15, '#fff'); dot(ctx, 5, hy - 1, 1.15, '#fff');
  dot(ctx, 1.7, hy - 0.9, 0.6, '#000'); dot(ctx, 5.3, hy - 0.9, 0.6, '#000');
  dot(ctx, 7, hy + 1.6, 1.2, '#15151a');
}

function raccoons(ctx, l, o) {
  const p = pose(o);
  const by = -3 - p.bob + (o.sit ? 3 : 0);
  ctx.translate(p.jx, 0);
  const coat = l.coat, dark = shade(coat, -0.25);
  // tail
  ctx.save();
  ctx.translate(-9, by - 2);
  ctx.rotate(-0.5 + Math.sin(o.t * 2 + (o.seed || 0)) * 0.12);
  for (let i = 0; i < 5; i++) oval(ctx, -i * 2.6, 0, 2.6, 3 - i * 0.25, i % 2 ? '#2a2a32' : '#8e8f96');
  ctx.restore();
  // feet
  if (!o.sit) { oval(ctx, -3 + (o.moving ? Math.sin(p.ph) * 2 : 0), -1.4, 3.2, 1.8, '#3a3a42'); oval(ctx, 3.5 - (o.moving ? Math.sin(p.ph) * 2 : 0), -1.4, 3.2, 1.8, '#3a3a42'); }
  // coat
  shape(ctx, [-6.5, by - 29, 6.5, by - 29, 9.5, by, -9.5, by], coat);
  if (!o.back) {
    line(ctx, 1.5, by - 27, 2.5, by - 1, dark, 0.9);
    for (let i = 0; i < 3; i++) dot(ctx, 4.3, by - 22 + i * 7, 0.9, '#2a241c');
    blob(ctx, -8, by - 14, 16.5, 2.6, dark, 1, false);
    // the middle raccoon, peeking
    const peek = 0.5 + 0.5 * Math.sin(o.t * 1.3 + (o.seed || 0) * 3);
    if (peek > 0.55) { dot(ctx, -1.6, by - 18.5, 0.9, '#ffe9a8'); dot(ctx, 0.9, by - 18.5, 0.9, '#ffe9a8'); }
    shape(ctx, [-2, by - 29, 3, by - 24, 6.5, by - 29], dark, false);
  } else line(ctx, 0, by - 27, 0, by - 1, dark, 0.9);
  // sleeves
  const hx = 9.5 + (o.drink || o.anim ? 3 : 0), hY = by - 15 + (o.drink ? -3 : 0);
  line(ctx, -6, by - 26, -9.5, by - 14, coat, 4.4);
  line(ctx, 6, by - 26, o.sipping ? 6 : hx, o.sipping ? by - 33 : hY, coat, 4.4);
  dot(ctx, o.sipping ? 6 : hx, o.sipping ? by - 33 : hY, 1.8, '#3a3a42');
  if (o.drink && !o.back) drawGlass(ctx, (o.sipping ? 6 : hx) + 1.5, (o.sipping ? by - 33 : hY) + 1, o.drink, o.left ?? 1, o.t);
  // head + hat
  const hy = by - 35;
  raccoonFace(ctx, hy, 7, o);
  hat(ctx, { hy, hr: 7 }, o, 'fedora', l.hatCol);
}

function possum(ctx, l, o) {
  const s = {
    body: '#f2d21a', legs: '#6e6e76', skin: '#d9d6d2', arm: '#8a8a92', hand: '#f0a8b8', bw: 13, bh: 15, legH: 8,
    torso: (c, m) => {
      const y0 = m.by - m.bh;
      c.fillStyle = '#e8e8ee'; c.fillRect(-m.bw / 2 + 0.5, y0 + 5, m.bw - 1, 1.8); c.fillRect(-m.bw / 2 + 0.5, y0 + 10, m.bw - 1, 1.8);
    },
    head: (c, m, oo) => {
      const { hy } = m;
      dot(c, -5, hy - 5.5, 2.6, '#2a2a30', true); dot(c, 3.5, hy - 6, 2.6, '#2a2a30', true);
      shape(c, [-7, hy - 3, 0, hy - 7, 6, hy - 4, 13, hy + 2.5, 5, hy + 6, -5, hy + 6], '#ecebe8');
      if (oo.back) return;
      dot(c, 13, hy + 2.2, 1.5, '#f08aa0');
      dot(c, 2, hy - 1, 1.1, '#111'); dot(c, 6.5, hy - 0.5, 1.1, '#111');
      line(c, 9, hy + 3, 13, hy + 5.5, '#9a9aa0', 0.5); line(c, 9, hy + 2, 14, hy + 0, '#9a9aa0', 0.5);
    },
    front: (c, m, oo, hx, hy) => { blob(c, hx - 2, hy - 7, 7, 9, '#c9a878', 1); c.fillStyle = '#fff'; c.fillRect(hx - 1, hy - 5.5, 5, 6.5); line(c, hx, hy - 4, hx + 3, hy - 4, '#555', 0.5); line(c, hx, hy - 2, hx + 3, hy - 2, '#555', 0.5); },
    behind: (c, m) => { c.beginPath(); c.moveTo(-5, m.by - 2); c.quadraticCurveTo(-16, m.by + 2, -13, m.by - 10); c.strokeStyle = '#f0a8b8'; c.lineWidth = 2; c.lineCap = 'round'; c.stroke(); },
  };
  humanoid(ctx, s, { ...o, hold: true });
}

function pigeon(ctx, l, o) {
  const p = pose(o);
  const hop = o.moving ? Math.abs(Math.sin(p.ph * 1.4)) * 3 : 0;
  const by = -5 - hop;
  const bodyC = l.body;
  // legs
  line(ctx, -1.5, by + 1, -2 + (o.moving ? Math.sin(p.ph) * 1.5 : 0), 0, '#e8873a', 1.1);
  line(ctx, 2, by + 1, 2.5 - (o.moving ? Math.sin(p.ph) * 1.5 : 0), 0, '#e8873a', 1.1);
  // tail + body
  shape(ctx, [-6, by - 3, -12, by - 1, -11.5, by + 2.5, -5, by + 1], shade(bodyC, -0.25));
  oval(ctx, 0, by - 3, 7.6, 5.6, bodyC, true);
  oval(ctx, -1.5, by - 3, 5, 3.2, shade(bodyC, -0.18), false, -0.2);
  line(ctx, -5, by - 2.2, 1, by - 1, 'rgba(0,0,0,0.3)', 0.8);
  // neck + head
  const bobH = Math.sin(o.t * 6 + (o.seed || 0)) > 0.6 ? 1.6 : 0;
  const hx = 5.5 + bobH, hy = by - 10;
  shape(ctx, [2, by - 7, 7, by - 5, hx + 2.5, hy + 1, hx - 3, hy + 1], '#5a8a6a');
  oval(ctx, 4.6, by - 7, 2.6, 1.6, '#8a5aa0', false, -0.6);
  dot(ctx, hx, hy, 3.8, bodyC, true);
  if (!o.back) {
    shape(ctx, [hx + 3.2, hy - 0.4, hx + 7, hy + 0.9, hx + 3, hy + 2], '#e8b23a');
    dot(ctx, hx + 1.2, hy - 0.8, 1.2, '#ff8a2a'); dot(ctx, hx + 1.3, hy - 0.8, 0.55, '#111');
  }
  // tiny hat
  blob(ctx, hx - 2.6, hy - 7.4, 5.2, 4.2, l.hatCol, 1.2);
  blob(ctx, hx - 4.4, hy - 4, 8.8, 1.6, l.hatCol, 0.8);
  if (o.drink && !o.back) drawGlass(ctx, 11, by + 4, o.drink, o.left ?? 1, o.t);
}

function ghost(ctx, l, o) {
  const fl = Math.sin(o.t * 2.2 + (o.seed || 0)) * 2;
  const by = -7 + fl + (o.sit ? 2 : 0);
  ctx.save();
  ctx.globalAlpha *= 0.78;
  const g = ctx.createLinearGradient(0, by - 34, 0, by);
  g.addColorStop(0, l.tint); g.addColorStop(1, 'rgba(200,220,255,0.35)');
  ctx.beginPath();
  ctx.moveTo(-9, by);
  ctx.lineTo(-9, by - 24);
  ctx.arc(0, by - 24, 9, Math.PI, 0);
  ctx.lineTo(9, by);
  const w = Math.sin(o.t * 5 + (o.seed || 0)) * 1.2;
  ctx.quadraticCurveTo(6, by - 4 + w, 3, by);
  ctx.quadraticCurveTo(0, by - 4 - w, -3, by);
  ctx.quadraticCurveTo(-6, by - 4 + w, -9, by);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(160,190,255,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.restore();
  const hy = by - 25;
  if (!o.back) {
    oval(ctx, 1, hy, 1.5, 2.3, '#1a1a2a'); oval(ctx, 5.2, hy, 1.5, 2.3, '#1a1a2a');
    if ((o.mood ?? 50) >= 66) { ctx.beginPath(); ctx.arc(3.2, hy + 4, 2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 1; ctx.stroke(); } else oval(ctx, 3.2, hy + 5.4, 1.3, (o.mood ?? 50) < 36 ? 2.2 : 1.3, '#1a1a2a');
  }
  if (l.hat === 'top') hat(ctx, { hy: hy - 1, hr: 8 }, o, 'top', '#2a2a35');
  if (l.hat === 'bow' && !o.back) { shape(ctx, [-1, by - 15, 3, by - 13, -1, by - 11], '#c0392b'); shape(ctx, [7, by - 15, 3, by - 13, 7, by - 11], '#c0392b'); }
  // stubby arm + drink
  const hx = o.sipping ? 6 : 11, hY = o.sipping ? hy + 6 : by - 13;
  if (o.drink || o.carry) {
    ctx.save(); ctx.globalAlpha *= 0.8; line(ctx, 7, by - 13, hx, hY, l.tint, 3.6); ctx.restore();
    if (!o.back && o.drink) drawGlass(ctx, hx + 1.5, hY + 1, o.drink, o.left ?? 1, o.t);
    if (!o.back && o.carry) { oval(ctx, hx + 2, hY - 1, 6.5, 2.2, '#b9bdc8', true); drawGlass(ctx, hx + 2, hY - 2, o.carry, 1, o.t); }
  }
}

function wizard(ctx, l, o) {
  const robe = l.robe;
  const s = {
    body: robe, legs: robe, skin: l.skin, noLegs: true, bh: 19, legH: 9, arm: shade(robe, -0.1), shoe: '#3a2a1a',
    behind: (c, m, oo) => {
      // robe skirt
      const sway = oo.moving ? Math.sin(m.p.ph) * 1.5 : 0;
      shape(c, [-6.5, m.by - 4, 6.5, m.by - 4, 9.5 + sway, -0.5, -9.5 + sway, -0.5], robe);
      if (!oo.sit) { blob(c, -5 + sway, -2.4, 5, 2.6, '#3a2a1a', 1.2, false); blob(c, 1.5 - sway, -2.4, 5, 2.6, '#3a2a1a', 1.2, false); }
      // staff
      if (!oo.back && !oo.sit) { line(c, -10, -1, -9, m.hy - 6, '#6a4a2a', 1.6); c.save(); c.shadowColor = '#8af0ff'; c.shadowBlur = 6; dot(c, -9, m.hy - 8, 2.3, '#8af0ff'); c.restore(); }
    },
    torso: (c, m, oo) => {
      blob(c, -m.bw / 2, m.by - 6, m.bw, 2.4, '#d9b23a', 1, false);
      if (!oo.back) { dot(c, -3, m.by - 13, 0.8, '#ffe36a'); dot(c, 3.5, m.by - 10, 0.8, '#ffe36a'); }
    },
    head: (c, m, oo) => {
      const { hy, hr } = m;
      dot(c, 0, hy, hr, l.skin, true);
      if (oo.back) dot(c, 0, hy, hr, l.beard, true);
      else {
        shape(c, [-5.5, hy + 1, 8, hy + 1, 5.5, hy + 9, 2.5, hy + 15, -1.5, hy + 9], l.beard);
        eyes(c, hy, oo);
        dot(c, 6.2, hy + 0.8, 1.4, shade(l.skin, -0.12));
        line(c, -0.5, hy - 3, 2.5, hy - 2.4, l.beard, 1.2); line(c, 3.6, hy - 2.4, 6.6, hy - 3, l.beard, 1.2);
      }
      // hat
      blob(c, -hr - 4, hy - hr + 0.6, hr * 2 + 8, 3, robe, 1.5);
      shape(c, [-hr + 0.5, hy - hr + 1.2, hr - 0.5, hy - hr + 1.2, 2.5, hy - hr - 9, -3.5, hy - hr - 16, -6.5, hy - hr - 15], robe);
      dot(c, -1, hy - hr - 4, 1, '#ffe36a'); dot(c, 2.2, hy - hr - 1.2, 0.7, '#ffe36a'); dot(c, -3, hy - hr - 10, 0.7, '#ffe36a');
    },
  };
  humanoid(ctx, s, o);
}

function alien(ctx, l, o) {
  const s = {
    body: l.suit, legs: shade(l.suit, -0.15), skin: l.skin, bw: 9.5, bh: 14, legH: 10, hr: 8, arm: l.suit, hand: l.skin, shoe: shade(l.suit, -0.4),
    torso: (c, m, oo) => { if (!oo.back) { dot(c, 1, m.by - m.bh + 5, 1.5, '#ff5a8a'); line(c, -m.bw / 2 + 1, m.by - 3.5, m.bw / 2 - 1, m.by - 3.5, 'rgba(0,0,0,0.25)', 1); } },
    head: (c, m, oo) => {
      const hy = m.hy - 3;
      const bob = Math.sin(oo.t * 3 + (oo.seed || 0)) * 1.2;
      line(c, -3, hy - 7, -5, hy - 14 + bob, l.skin, 0.9); dot(c, -5, hy - 14 + bob, 1.3, '#ffe36a');
      line(c, 3, hy - 7, 5.5, hy - 14 - bob, l.skin, 0.9); dot(c, 5.5, hy - 14 - bob, 1.3, '#ffe36a');
      c.beginPath();
      c.moveTo(0, hy + 9.5);
      c.bezierCurveTo(-12, hy + 2, -11, hy - 10, 0, hy - 10);
      c.bezierCurveTo(11, hy - 10, 12, hy + 2, 0, hy + 9.5);
      c.fillStyle = l.skin; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.8; c.stroke();
      if (oo.back) return;
      oval(c, -0.8, hy - 0.5, 2.4, 3.8, '#0d0d18', false, 0.35);
      oval(c, 5.4, hy - 0.5, 2.4, 3.8, '#0d0d18', false, -0.35);
      dot(c, -1.4, hy - 2, 0.7, 'rgba(255,255,255,0.8)'); dot(c, 4.8, hy - 2, 0.7, 'rgba(255,255,255,0.8)');
      if (l.eyes === 3) { oval(c, 2.4, hy - 6, 1.6, 2.2, '#0d0d18'); }
      mouth(c, 2.6, hy + 5.2, oo.mood ?? 50);
    },
  };
  humanoid(ctx, s, o);
}

function robot(ctx, l, o) {
  const body = l.body;
  const s = {
    body, legs: '#5a606c', skin: body, bw: 14.5, bh: 16, legH: 9, arm: '#6a707c', hand: '#3a3f4a', shoe: '#3a3f4a',
    torso: (c, m, oo) => {
      const y0 = m.by - m.bh;
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.7; c.strokeRect(-m.bw / 2 + 2, y0 + 3, m.bw - 4, 8);
      if (!oo.back) {
        const on = Math.floor(oo.t * 3 + (oo.seed || 0)) % 3;
        ['#ff4a4a', '#ffd24a', '#4aff8a'].forEach((col, i) => dot(c, -3 + i * 3.2, y0 + 6, 1.1, i === on ? col : shade(col, -0.6)));
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-3.5, y0 + 9, 8, 1);
      }
    },
    head: (c, m, oo) => {
      const hy = m.hy;
      line(c, 0, hy - 6, 0, hy - 11, '#6a707c', 1);
      const blink = Math.sin(oo.t * 6 + (oo.seed || 0)) > 0;
      c.save(); if (blink) { c.shadowColor = l.eye; c.shadowBlur = 5; } dot(c, 0, hy - 12, 1.6, blink ? l.eye : shade(l.eye, -0.5)); c.restore();
      blob(c, -7, hy - 6.5, 14, 12, body, 2.2);
      blob(c, -8.4, hy - 2, 2, 4, '#6a707c', 0.8, false); blob(c, 6.4, hy - 2, 2, 4, '#6a707c', 0.8, false);
      if (oo.back) return;
      blob(c, -4, hy - 4, 11, 5.2, '#14161e', 1.4, false);
      c.save(); c.shadowColor = l.eye; c.shadowBlur = 4;
      const mood = oo.mood ?? 50;
      if (mood < 36) { line(c, -1.5, hy - 2.6, 1, hy - 1.2, l.eye, 1.2); line(c, 5.5, hy - 2.6, 3, hy - 1.2, l.eye, 1.2); } else { dot(c, -0.4, hy - 1.5, 1.3, l.eye); dot(c, 4.2, hy - 1.5, 1.3, l.eye); }
      c.restore();
      for (let i = 0; i < 4; i++) c.fillStyle = 'rgba(0,0,0,0.35)', c.fillRect(-2 + i * 2.3, hy + 2.6, 1.2, 1.6);
    },
  };
  humanoid(ctx, s, o);
}

function vampire(ctx, l, o) {
  const s = {
    body: '#1c1a24', legs: '#15131c', skin: '#e9e4f2', arm: '#1c1a24', hand: '#e9e4f2',
    behind: (c, m, oo) => {
      const fl = oo.moving ? 3 : 0;
      shape(c, [-m.bw / 2 - 2, m.by - m.bh + 1, m.bw / 2 + 1, m.by - m.bh + 1, m.bw / 2 + 3 - fl, m.by + 8, -m.bw / 2 - 5 - fl, m.by + 9], oo.back ? '#15131c' : l.lining);
      shape(c, [-m.bw / 2 - 1, m.by - m.bh + 3, -m.bw / 2 - 4, m.hy - 3, -m.bw / 2 + 3, m.by - m.bh + 1], '#15131c');
      shape(c, [m.bw / 2 + 1, m.by - m.bh + 3, m.bw / 2 + 4, m.hy - 3, m.bw / 2 - 3, m.by - m.bh + 1], '#15131c');
    },
    torso: (c, m, oo) => {
      const y0 = m.by - m.bh;
      if (oo.back) { blob(c, -m.bw / 2 - 1.5, y0 + 1, m.bw + 3, m.bh + 6, '#15131c', 3); return; }
      shape(c, [0, y0 + 0.5, 6, y0 + 0.5, 3.2, y0 + 8], '#f4f4f4', false);
      dot(c, 3.1, y0 + 2.6, 1.4, l.lining);
    },
    hairFn: (c, m, oo) => {
      const { hy, hr } = m;
      if (oo.back) { dot(c, 0, hy, hr + 0.2, l.hair, true); return; }
      c.beginPath(); c.arc(0, hy, hr + 0.3, Math.PI * 0.98, Math.PI * 1.9); c.lineTo(5, hy - 4.5); c.lineTo(3, hy - 2.2); c.lineTo(0.5, hy - 4.8); c.closePath(); c.fillStyle = l.hair; c.fill();
    },
    face: (c, m, oo) => {
      if (oo.back) return;
      dot(c, 1.2, m.hy - 1, 1, '#c0182a'); dot(c, 4.8, m.hy - 1, 1, '#c0182a');
      shape(c, [1.8, m.hy + 3.4, 2.6, m.hy + 5.4, 3.2, m.hy + 3.4], '#fff', false);
      shape(c, [3.8, m.hy + 3.4, 4.4, m.hy + 5.4, 5, m.hy + 3.4], '#fff', false);
    },
  };
  humanoid(ctx, s, o);
}

function slime(ctx, l, o) {
  const sq = o.moving ? Math.sin((o.walk || 0) * 6) * 0.14 : Math.sin(o.t * 2.4 + (o.seed || 0)) * 0.05;
  const w = 11 * (1 + sq), h = 17 * (1 - sq) + (o.anim === 'dance' ? Math.abs(Math.sin(o.t * 7)) * 5 : 0);
  ctx.save();
  ctx.globalAlpha *= 0.88;
  const g = ctx.createLinearGradient(0, -h, 0, 0);
  g.addColorStop(0, shade(l.col, 0.3)); g.addColorStop(1, shade(l.col, -0.2));
  ctx.beginPath();
  ctx.moveTo(-w - 1, 0);
  ctx.bezierCurveTo(-w - 2, -h * 0.6, -w * 0.7, -h, 0, -h);
  ctx.bezierCurveTo(w * 0.7, -h, w + 2, -h * 0.6, w + 1, 0);
  ctx.quadraticCurveTo(0, 2.5, -w - 1, 0);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = shade(l.col, -0.45); ctx.lineWidth = 0.9; ctx.stroke();
  ctx.restore();
  oval(ctx, -w * 0.45, -h * 0.7, 2.6, 1.4, 'rgba(255,255,255,0.55)', false, -0.5);
  dot(ctx, -3, -4, 1, 'rgba(255,255,255,0.35)'); dot(ctx, 5, -7, 0.8, 'rgba(255,255,255,0.35)');
  if (!o.back) {
    dot(ctx, 0, -h * 0.55, 2.6, '#fff'); dot(ctx, 6, -h * 0.55, 2.6, '#fff');
    dot(ctx, 0.8, -h * 0.55, 1.2, '#111'); dot(ctx, 6.8, -h * 0.55, 1.2, '#111');
    mouth(ctx, 3.4, -h * 0.3, (o.mood ?? 50) + 12);
    if (o.drink) {
      const hx = o.sipping ? 5 : w + 3, hY = o.sipping ? -h * 0.3 : -h * 0.45;
      line(ctx, w - 2, -h * 0.4, hx, hY, l.col, 3.4);
      drawGlass(ctx, hx + 1.5, hY + 1, o.drink, o.left ?? 1, o.t);
    }
  }
}

function skeleton(ctx, l, o) {
  const p = pose(o);
  const bone = '#ece8dc', dk = '#1c1a22';
  ctx.translate(p.jx, 0);
  const by = -11 - p.bob + (o.sit ? 2 : 0);
  const lw = 2;
  if (o.sit) {
    if (!o.back) { line(ctx, 0, by, 7, by, bone, lw); line(ctx, 7, by, 7, by + 8, bone, lw); line(ctx, 7, by + 8, 10, by + 8, bone, lw); }
  } else {
    line(ctx, -2.5, by, -2.5, -1 - p.la, bone, lw); line(ctx, -2.5, -1 - p.la, 0.5, -1 - p.la, bone, lw);
    line(ctx, 2.5, by, 2.5, -1 - p.lb, bone, lw); line(ctx, 2.5, -1 - p.lb, 5.5, -1 - p.lb, bone, lw);
  }
  blob(ctx, -4.5, by - 2.5, 9, 3.6, bone, 1.5);
  line(ctx, 0, by - 2, 0, by - 17, bone, 1.8);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, by - 7 - i * 3.4, 5.4 - i * 0.3, 1.6, 0, 0, TAU); ctx.strokeStyle = bone; ctx.lineWidth = 1.5; ctx.stroke(); }
  // arms
  const sy = by - 15;
  line(ctx, -5, sy, -6.5 - p.swing * 0.5, sy + 9, bone, 1.7);
  let hx = 6.5 + p.swing * 0.5, hY = sy + 9;
  if (o.drink || o.carry || o.anim) { hx = 10; hY = sy + 3; }
  if (o.sipping) { hx = 5; hY = by - 22; }
  if (o.anim === 'dance') { hY = by - 30; hx = 8; }
  line(ctx, 5, sy, hx, hY, bone, 1.7);
  dot(ctx, hx, hY, 1.5, bone);
  if (!o.back && o.drink) drawGlass(ctx, hx + 1.5, hY + 1, o.drink, o.left ?? 1, o.t);
  if (!o.back && o.carry) { oval(ctx, hx + 2, hY - 1, 6.5, 2.2, '#b9bdc8', true); drawGlass(ctx, hx + 2, hY - 2, o.carry, 1, o.t); }
  // skull
  const hy = by - 23;
  dot(ctx, 0, hy, 7, bone, true);
  blob(ctx, -3.4, hy + 3.5, 8, 5, bone, 1.5);
  if (!o.back) {
    oval(ctx, 0.6, hy - 0.5, 1.9, 2.3, dk); oval(ctx, 5, hy - 0.5, 1.9, 2.3, dk);
    shape(ctx, [2.6, hy + 2.2, 3.6, hy + 2.2, 3.1, hy + 3.6], dk, false);
    for (let i = 0; i < 4; i++) line(ctx, -1.4 + i * 1.9, hy + 5.4, -1.4 + i * 1.9, hy + 7.6, dk, 0.6);
  }
  if (l.hat === 'top') hat(ctx, { hy, hr: 7 }, o, 'top', '#2a2a35');
  if (l.hat === 'cap') hat(ctx, { hy, hr: 7 }, o, 'cap', '#a02a2a');
}

function dino(ctx, l, o) {
  const p = pose(o);
  const gator = l.variant === 'gator';
  const skin = l.skin, dk = shade(skin, -0.25), belly = shade(skin, 0.35);
  ctx.translate(p.jx, 0);
  const by = -9 - p.bob + (o.sit ? 3 : 0);
  // tail
  ctx.beginPath();
  ctx.moveTo(-5, by - 10);
  ctx.quadraticCurveTo(-17, by - 6, -21 + Math.sin(o.t * 2 + (o.seed || 0)) * 1.5, -1);
  ctx.quadraticCurveTo(-13, by + 5, -4, by + 1);
  ctx.closePath(); ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke();
  // legs
  if (!o.sit) {
    blob(ctx, -6, by - 3, 6, 12 - p.la, dk, 2.5); blob(ctx, -6.5, -3 - p.la, 9, 3, dk, 1.4);
    blob(ctx, 1, by - 3, 6, 12 - p.lb, skin, 2.5); blob(ctx, 0.5, -3 - p.lb, 9, 3, skin, 1.4);
  } else if (!o.back) { blob(ctx, -1, by - 4, 11, 6, skin, 2.5); blob(ctx, 7, by, 8, 3, skin, 1.4); }
  // torso
  oval(ctx, 0, by - 11, 9.5, 12.5, skin, true);
  if (!o.back && !l.shirt) oval(ctx, 3, by - 9, 5, 9, belly);
  // shirt
  if (l.shirt) {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, by - 11, 9.5, 12.5, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = l.shirt; ctx.fillRect(-11, by - 25, 22, 18);
    if (l.flower) for (let i = 0; i < 6; i++) dot(ctx, -6 + (i % 3) * 5.5 + (i > 2 ? 2.5 : 0), by - 19 + Math.floor(i / 3) * 6, 1.5, l.flower);
    if (!o.back && l.role) label(ctx, 'STAFF', 2, by - 13, o, 'bold 3px sans-serif', '#e8e8e8');
    ctx.restore();
  }
  // head
  const hy = by - 28;
  if (gator) {
    dot(ctx, -1, hy, 6, skin, true);
    blob(ctx, 0, hy - 2, 19, 6.5, skin, 2.5);
    if (!o.back) {
      dot(ctx, 1, hy - 4.5, 2.4, skin, true); dot(ctx, 1.4, hy - 4.8, 1.1, '#ffe36a'); dot(ctx, 1.6, hy - 4.8, 0.5, '#111');
      for (let i = 0; i < 6; i++) shape(ctx, [5 + i * 2.2, hy + 4.4, 6 + i * 2.2, hy + 6.2, 7 + i * 2.2, hy + 4.4], '#fff', false);
      dot(ctx, 17.5, hy - 1, 0.7, dk);
    }
    hat(ctx, { hy: hy - 1.5, hr: 5.4 }, o, 'fedora', '#2a2a35');
  } else {
    dot(ctx, 0, hy, 7, skin, true);
    blob(ctx, 0, hy - 4, 15, 9.5, skin, 3.5);
    if (!o.back) {
      dot(ctx, 3, hy - 2.8, 1.8, '#fff'); dot(ctx, 3.5, hy - 2.8, 0.9, '#111');
      dot(ctx, 12.5, hy - 2.2, 0.7, dk);
      line(ctx, 3, hy + 2.6, 14, hy + 2.6, dk, 0.8);
      for (let i = 0; i < 4; i++) shape(ctx, [5 + i * 2.4, hy + 2.8, 5.8 + i * 2.4, hy + 4.6, 6.6 + i * 2.4, hy + 2.8], '#fff', false);
    }
  }
  // tiny arm
  let hx = 11, hY = by - 14;
  if (o.sipping) { hx = 9; hY = hy + 7; }
  if (o.anim === 'dance') hY = by - 20 - p.bob;
  line(ctx, 6, by - 15, hx, hY, skin, 2.6);
  dot(ctx, hx, hY, 1.5, dk);
  if (!o.back && o.drink) drawGlass(ctx, hx + 1.5, hY + 1, o.drink, o.left ?? 1, o.t);
}

function cat(ctx, l, o) {
  const fur = l.fur;
  const s = {
    body: l.suit, legs: shade(l.suit, -0.15), skin: fur, arm: l.suit, hand: fur, bh: 16, legH: 10, hr: 7.5,
    behind: (c, m, oo) => {
      c.beginPath(); c.moveTo(-5, m.by - 3);
      c.bezierCurveTo(-14, m.by - 2, -15, m.by - 14, -10 + Math.sin(oo.t * 2.5 + (oo.seed || 0)) * 2, m.by - 19);
      c.strokeStyle = fur; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
    },
    torso: (c, m, oo) => {
      if (oo.back) return;
      const y0 = m.by - m.bh;
      shape(c, [0.5, y0 + 0.5, 6, y0 + 0.5, 3.2, y0 + 7], '#f4f4f4', false);
      shape(c, [2.6, y0 + 1.5, 4, y0 + 1.5, 4.3, y0 + 8.5, 3.3, y0 + 10, 2.3, y0 + 8.5], '#b02a3a', false);
    },
    head: (c, m, oo) => {
      const { hy, hr } = m;
      shape(c, [-6.5, hy - 2.5, -5.5, hy - 11.5, -0.5, hy - 5.5], fur);
      shape(c, [1.5, hy - 5.5, 5.5, hy - 11.5, 7, hy - 2.5], fur);
      oval(c, 0, hy, hr + 0.8, hr - 0.4, fur, true);
      if (oo.back) return;
      shape(c, [-4.8, hy - 5, -4.6, hy - 9, -2.2, hy - 6], '#f0a8b8', false);
      const slit = (oo.mood ?? 50) < 36;
      oval(c, 0.6, hy - 1, 1.8, slit ? 0.7 : 1.7, '#c8e04a'); oval(c, 5.2, hy - 1, 1.8, slit ? 0.7 : 1.7, '#c8e04a');
      oval(c, 0.6, hy - 1, 0.5, slit ? 0.7 : 1.5, '#111'); oval(c, 5.2, hy - 1, 0.5, slit ? 0.7 : 1.5, '#111');
      shape(c, [2.2, hy + 1.6, 3.8, hy + 1.6, 3, hy + 2.8], '#f08aa0', false);
      line(c, 5, hy + 2.6, 10.5, hy + 1.6, 'rgba(255,255,255,0.8)', 0.5); line(c, 5, hy + 3.2, 10.5, hy + 4, 'rgba(255,255,255,0.8)', 0.5);
      line(c, 1, hy + 2.6, -4, hy + 1.6, 'rgba(255,255,255,0.8)', 0.5);
    },
  };
  humanoid(ctx, s, o);
}

function werewolf(ctx, l, o) {
  const fur = l.fur, dk = shade(fur, -0.25);
  const s = {
    body: l.shirt, legs: dk, skin: fur, arm: fur, hand: dk, bw: 14.5, bh: 17, legH: 11, shoe: dk,
    behind: (c, m, oo) => {
      c.beginPath(); c.moveTo(-5, m.by - 4);
      c.quadraticCurveTo(-17, m.by - 8 + Math.sin(oo.t * 4 + (oo.seed || 0)) * 2, -14, m.by - 17);
      c.strokeStyle = fur; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
    },
    torso: (c, m) => {
      // torn hem: fur shows through
      for (let i = 0; i < 5; i++) shape(c, [-m.bw / 2 + i * 3, m.by, -m.bw / 2 + i * 3 + 1.5, m.by - 4.5, -m.bw / 2 + i * 3 + 3, m.by], fur, false);
    },
    head: (c, m, oo) => {
      const { hy } = m;
      shape(c, [-6, hy - 3, -6.5, hy - 12, -1.5, hy - 6], fur);
      shape(c, [1, hy - 6, 4.5, hy - 12.5, 6.5, hy - 3.5], fur);
      dot(c, 0, hy, 7.6, fur, true);
      if (oo.back) return;
      blob(c, 2, hy - 0.5, 11.5, 6.4, fur, 2.6);
      dot(c, 13, hy + 0.6, 1.4, '#15151a');
      dot(c, 1.2, hy - 2.2, 1.3, '#ffd23a'); dot(c, 5.2, hy - 2.2, 1.3, '#ffd23a');
      dot(c, 1.4, hy - 2.2, 0.55, '#111'); dot(c, 5.4, hy - 2.2, 0.55, '#111');
      shape(c, [6, hy + 5.6, 7, hy + 7.8, 8, hy + 5.6], '#fff', false);
      shape(c, [10, hy + 5.6, 11, hy + 7.6, 12, hy + 5.6], '#fff', false);
    },
  };
  humanoid(ctx, s, o);
}

function octopus(ctx, l, o) {
  const col = l.col, dk = shade(col, -0.25), lt = shade(col, 0.3);
  const t = o.t + (o.seed || 0);
  const busy = o.anim === 'work';
  // tentacles
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const k = i % 3;
    const up = busy && (i === 1 || i === 4 || i === 5);
    const bx = side * (3 + k * 3);
    const ex = side * (9 + k * 4) + Math.sin(t * 3 + i) * 2.5;
    const ey = up ? -26 - k * 3 + Math.sin(t * 9 + i) * 3 : -2 - Math.abs(Math.sin(t * 2 + i)) * 3;
    ctx.beginPath(); ctx.moveTo(bx, -12);
    ctx.quadraticCurveTo(side * (12 + k * 3), up ? -12 : -9, ex, ey);
    ctx.strokeStyle = i % 2 ? col : dk; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.stroke();
    if (up && !o.back) { ctx.fillStyle = ['#7dbb3c', '#c8ccd6', '#d6a13a'][k]; ctx.fillRect(ex - 1.5, ey - 7, 3, 7); }
  }
  // head
  oval(ctx, 0, -24, 11, 13, col, true);
  oval(ctx, -4, -30, 3.5, 2.2, lt, false, -0.5);
  blob(ctx, -8, -15, 16, 6, col, 3, false);
  if (!o.back) {
    dot(ctx, -0.5, -21, 2.6, '#fff'); dot(ctx, 6, -21, 2.6, '#fff');
    dot(ctx, 0.3, -21, 1.2, '#111'); dot(ctx, 6.8, -21, 1.2, '#111');
    mouth(ctx, 3, -15.5, (o.mood ?? 60));
    shape(ctx, [-1.5, -11.5, 3, -9.5, -1.5, -7.5], '#15151c', false); shape(ctx, [7.5, -11.5, 3, -9.5, 7.5, -7.5], '#15151c', false);
  }
}

function shark(ctx, l, o) {
  const s = {
    body: '#2a2a3a', legs: '#22222e', skin: '#8e9aaa', arm: '#2a2a3a', hand: '#8e9aaa', bw: 15, bh: 18,
    torso: (c, m) => {
      const y0 = m.by - m.bh;
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.6;
      for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-m.bw / 2 + i * 2.5, y0 + 1); c.lineTo(-m.bw / 2 + i * 2.5, m.by - 1); c.stroke(); }
      shape(c, [0.5, y0 + 0.5, 6, y0 + 0.5, 3.2, y0 + 7], '#f4f4f4', false);
      shape(c, [2.6, y0 + 1.5, 4, y0 + 1.5, 4.3, y0 + 9, 3.3, y0 + 10.5, 2.3, y0 + 9], '#c0392b', false);
    },
    head: (c, m) => {
      const { hy } = m;
      shape(c, [-6, hy - 4, -9, hy - 15, -1, hy - 7], '#7e8a9a');
      shape(c, [-8, hy + 6, -7, hy - 5, 2, hy - 9, 15, hy - 5, 17, hy - 1, 8, hy + 7], '#8e9aaa');
      shape(c, [-6, hy + 6, 16, hy - 0.5, 8, hy + 7], '#eef0f2', false);
      dot(c, 6.5, hy - 3.4, 1.3, '#0a0a10');
      for (let i = 0; i < 5; i++) shape(c, [4 + i * 2.2, hy + 2.6 - i * 0.6, 5 + i * 2.2, hy + 4.8 - i * 0.6, 6 + i * 2.2, hy + 2.2 - i * 0.6], '#fff', false);
      line(c, -1, hy - 1, -1, hy + 3, 'rgba(0,0,0,0.3)', 0.6); line(c, -3, hy - 1, -3, hy + 3, 'rgba(0,0,0,0.3)', 0.6);
    },
  };
  humanoid(ctx, s, o);
}

function mascot(ctx, l, o) {
  const p = pose(o);
  const by = -9 - p.bob;
  blob(ctx, -5, by - 1, 4, 10 - p.la, '#f2c230', 1.5); blob(ctx, 1, by - 1, 4, 10 - p.lb, '#f2c230', 1.5);
  blob(ctx, -6, -2.6 - p.la, 7, 2.8, '#e8552a', 1.2); blob(ctx, 0, -2.6 - p.lb, 7, 2.8, '#e8552a', 1.2);
  // the wing
  ctx.beginPath();
  ctx.moveTo(-9, by - 4);
  ctx.bezierCurveTo(-16, by - 22, -8, by - 42, 3, by - 40);
  ctx.bezierCurveTo(15, by - 38, 14, by - 16, 9, by - 2);
  ctx.quadraticCurveTo(0, by + 4, -9, by - 4);
  ctx.fillStyle = '#d9822b'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.9; ctx.stroke();
  oval(ctx, -3, by - 30, 4, 7, '#eba04a', false, 0.3);
  blob(ctx, -3, by - 46, 6, 8, '#f4efe2', 2.5);
  if (!o.back) {
    dot(ctx, 0, by - 25, 3.6, '#fff', true); dot(ctx, 7.5, by - 25, 3.6, '#fff', true);
    dot(ctx, 1 + Math.sin(o.t * 5) * 1.2, by - 24.4, 1.6, '#111'); dot(ctx, 8.5 + Math.sin(o.t * 5 + 1) * 1.2, by - 24.4, 1.6, '#111');
    ctx.beginPath(); ctx.arc(4, by - 17, 6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  line(ctx, 9, by - 16, 15, by - 20 + Math.sin(o.t * 6) * 3, '#d9822b', 3); dot(ctx, 15, by - 20 + Math.sin(o.t * 6) * 3, 2.6, '#fff', true);
  line(ctx, -9, by - 14, -14, by - 8, '#d9822b', 3); dot(ctx, -14, by - 8, 2.6, '#fff', true);
}

function critic(ctx, l, o) {
  shape(ctx, [-8, -12, 8, -12, 6, 0, -6, 0], '#b5633a');
  blob(ctx, -9, -14, 18, 3.4, '#c9744a', 1.2);
  const leaves = [[-9, -22, -0.6], [-4, -30, -0.3], [3, -33, 0.1], [9, -27, 0.5], [0, -22, 0], [-7, -34, -0.5], [7, -36, 0.4], [12, -19, 0.8], [-12, -16, -0.9]];
  for (const [x, y, r] of leaves) oval(ctx, x, y, 4.2, 8, '#3f8a4a', true, r);
  for (const [x, y, r] of leaves.slice(0, 5)) oval(ctx, x + 1, y + 2, 2.4, 5.5, '#57a85e', false, r);
  // someone is in there
  dot(ctx, -1, -26, 1.2, '#fff'); dot(ctx, -0.8, -26, 0.6, '#111');
  dot(ctx, 4.5, -26, 1.2, '#fff'); dot(ctx, 4.7, -26, 0.6, '#111');
  ctx.strokeStyle = '#e6c14a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(4.5, -26, 2.5, 0, TAU); ctx.stroke();
  line(ctx, 6.4, -24, 7.5, -17, '#e6c14a', 0.6);
  line(ctx, 8, -18, 14, -15, '#e8b990', 2.4);
  blob(ctx, 12, -20, 6, 8, '#fff', 0.8);
  line(ctx, 13.2, -18, 16.8, -18, '#777', 0.5); line(ctx, 13.2, -16, 16.8, -16, '#777', 0.5);
}

const KINDS = { human, raccoons, possum, pigeon, ghost, wizard, alien, robot, vampire, slime, skeleton, dino, cat, werewolf, octopus, shark, mascot, critic };

/** How tall (px) a kind stands, for bubbles and picking. */
export function charHeight(look) {
  const k = look.kind;
  const base = k === 'pigeon' ? 22 : k === 'slime' ? 22 : k === 'dino' ? 44 : k === 'wizard' ? 56 : k === 'raccoons' ? 50 : k === 'octopus' ? 40 : 44;
  return base * (look.scale || 1);
}

/**
 * Draw a character with feet at the current origin.
 * o: { dir, moving, walk, sit, drink, left, sipping, carry, anim, mood, t, seed, shadow }
 */
export function drawChar(ctx, look, o = {}) {
  const fn = KINDS[look.kind] || human;
  const s = look.scale || 1;
  const dir = o.dir ?? 0;
  const flip = dir === 1 || dir === 2;
  const back = dir >= 2;
  ctx.save();
  if (o.shadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9 * s, 4 * s, 0, 0, TAU);
    ctx.fill();
  }
  if (o.lift) ctx.translate(0, -o.lift);
  ctx.scale(flip ? -s : s, s);
  fn(ctx, look, { t: 0, ...o, back, flip });
  ctx.restore();
}

export function drawFrog(ctx, t, seed) {
  const hop = Math.max(0, Math.sin(t * 3 + seed)) * 5;
  ctx.save();
  ctx.translate(0, -hop);
  oval(ctx, 0, -3, 4.5, 3.2, '#4fae4a', true);
  dot(ctx, -2.2, -6, 1.6, '#4fae4a', true); dot(ctx, 2.2, -6, 1.6, '#4fae4a', true);
  dot(ctx, -2.2, -6.2, 0.7, '#111'); dot(ctx, 2.2, -6.2, 0.7, '#111');
  line(ctx, -4, -1, -6, 0, '#3a8a3a', 1.4); line(ctx, 4, -1, 6, 0, '#3a8a3a', 1.4);
  ctx.restore();
}
