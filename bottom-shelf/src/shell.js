// The bar's own shell: floor, the two tall back walls, the rooftop sign, and
// the cut-away front walls with the door and window.

import { P, box, poly, shade, rgba, onFaceX, onFaceY, onGround } from './iso.js';
import { hash2 } from './rng.js';
import { ITEMS } from './defs.js';
import { drawWallItem } from './items.js';
import { texRect, soft, pat } from './tex.js';
import { WALL_H, FONT } from './scenedata.js';

const TAU = Math.PI * 2;
const U = 32;

// ───────────────────────── floor ─────────────────────────

function floorBase(c, id, w, h, seed) {
  if (id === 'checker') {
    for (let y = 0; y < h * 2; y++) {
      for (let x = 0; x < w * 2; x++) {
        const hv = hash2(x, y, seed);
        const dark = (x + y) % 2;
        c.fillStyle = dark ? ['#26262e', '#2c2c35', '#222229'][Math.floor(hv * 3)] : ['#ebe3cf', '#e2d9c3', '#f0e9d8'][Math.floor(hv * 3)];
        c.fillRect(x * 16, y * 16, 16, 16);
        c.fillStyle = dark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.5)'; c.fillRect(x * 16, y * 16, 16, 1); c.fillRect(x * 16, y * 16, 1, 16);
        c.fillStyle = 'rgba(0,0,0,0.26)'; c.fillRect(x * 16, y * 16 + 15.2, 16, 0.8); c.fillRect(x * 16 + 15.2, y * 16, 0.8, 16);
        if (hv > 0.93) { c.fillStyle = '#5a5248'; c.beginPath(); c.moveTo(x * 16, y * 16); c.lineTo(x * 16 + 5, y * 16); c.lineTo(x * 16, y * 16 + 4); c.fill(); }
      }
    }
    texRect(c, 'scuff', 0, 0, w * U, h * U, 1);
    texRect(c, 'grit', 0, 0, w * U, h * U, 0.6);
    return 0.1;
  }
  if (id === 'wood') {
    for (let r = 0; r < h * 4; r++) {
      let x = -hash2(r, 1, seed) * 60;
      for (let k = 0; x < w * U; k++) {
        const len = 44 + hash2(r, k + 2, seed) * 52;
        const hv = hash2(r * 13 + k, 3, seed);
        c.fillStyle = ['#8f5e36', '#80532f', '#9a683c', '#875834', '#774c2b', '#a06f42'][Math.floor(hv * 6)];
        c.fillRect(Math.max(0, x), r * 8, Math.min(len, w * U - Math.max(0, x)) + (x < 0 ? x : 0), 8);
        c.fillStyle = 'rgba(30,14,4,0.5)'; c.fillRect(x + len - 0.8, r * 8, 0.8, 8);
        c.fillStyle = 'rgba(20,10,4,0.55)'; c.fillRect(x + len - 4, r * 8 + 2.4, 0.9, 0.9); c.fillRect(x + len - 4, r * 8 + 5, 0.9, 0.9);
        x += len;
      }
      c.fillStyle = 'rgba(30,14,4,0.42)'; c.fillRect(0, r * 8 + 7.3, w * U, 0.7);
      c.fillStyle = 'rgba(255,225,180,0.1)'; c.fillRect(0, r * 8, w * U, 0.8);
    }
    texRect(c, 'grain', 0, 0, w * U, h * U, 1);
    texRect(c, 'scuff', 0, 0, w * U, h * U, 0.7);
    return 0.12;
  }
  if (id === 'marble') {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const hv = hash2(x, y, seed);
        c.fillStyle = (x + y) % 2 ? '#f1ece4' : '#e2ddd4';
        c.fillRect(x * U, y * U, U, U);
        c.save(); c.beginPath(); c.rect(x * U, y * U, U, U); c.clip();
        c.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const a = hash2(x * 5 + k, y, seed), b = hash2(x, y * 5 + k, seed);
          c.strokeStyle = `rgba(110,112,130,${0.14 + a * 0.2})`; c.lineWidth = 0.5 + b * 1.4;
          c.beginPath(); c.moveTo(x * U + a * 32, y * U - 2); c.bezierCurveTo(x * U + b * 32, y * U + 10, x * U + 32 - a * 30, y * U + 20, x * U + (hv + k * 0.3) % 1 * 32, y * U + 34); c.stroke();
        }
        c.restore();
      }
    }
    texRect(c, 'blotch', 0, 0, w * U, h * U, 0.5);
    c.fillStyle = '#c9a84a';
    for (let x = 0; x <= w; x++) c.fillRect(x * U - 0.7, 0, 1.4, h * U);
    for (let y = 0; y <= h; y++) c.fillRect(0, y * U - 0.7, w * U, 1.4);
    c.fillStyle = '#2a2a32';
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { c.save(); c.translate(x * U, y * U); c.rotate(Math.PI / 4); c.fillRect(-2.4, -2.4, 4.8, 4.8); c.restore(); }
    return 0.2;
  }
  // bare concrete: big slabs, cracks, things that were spilled in 1987
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      c.fillStyle = ['#77777c', '#707076', '#7c7c80', '#6c6c72', '#7a7a7f'][Math.floor(hash2(x >> 1, y >> 1, seed) * 5)];
      c.fillRect(x * U, y * U, U, U);
    }
  }
  texRect(c, 'blotch', 0, 0, w * U, h * U, 1);
  texRect(c, 'speckle', 0, 0, w * U, h * U, 0.5);
  texRect(c, 'grit', 0, 0, w * U, h * U, 1);
  texRect(c, 'scuff', 0, 0, w * U, h * U, 0.8);
  c.fillStyle = 'rgba(20,20,26,0.4)';
  for (let x = 2; x < w; x += 2) c.fillRect(x * U - 0.6, 0, 1.2, h * U);
  for (let y = 2; y < h; y += 2) c.fillRect(0, y * U - 0.6, w * U, 1.2);
  c.fillStyle = 'rgba(255,255,255,0.1)';
  for (let x = 2; x < w; x += 2) c.fillRect(x * U + 0.6, 0, 0.8, h * U);
  for (let y = 2; y < h; y += 2) c.fillRect(0, y * U + 0.6, w * U, 0.8);
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (let k = 0; k < Math.ceil((w * h) / 18); k++) {
    let x = hash2(k, 1, seed + 5) * w * U, y = hash2(k, 2, seed + 5) * h * U, a = hash2(k, 3, seed + 5) * TAU;
    const pts = [[x, y]];
    for (let s = 0; s < 7; s++) { a += (hash2(k, 10 + s, seed) - 0.5) * 1.3; x += Math.cos(a) * (6 + hash2(k, 20 + s, seed) * 9); y += Math.sin(a) * (6 + hash2(k, 30 + s, seed) * 9); pts.push([x, y]); }
    for (const [off, col, lw] of [[0.9, 'rgba(255,255,255,0.14)', 0.7], [0, 'rgba(14,14,18,0.6)', 0.9]]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0][0] + off, pts[0][1] + off);
      for (const p of pts) c.lineTo(p[0] + off, p[1] + off);
      c.stroke();
    }
  }
  for (let k = 0; k < Math.ceil((w * h) / 9); k++) {
    const x = hash2(k, 4, seed + 9) * w * U, y = hash2(k, 5, seed + 9) * h * U;
    soft(c, k % 3 ? '#2c2820' : '#3a2a20', x, y, 8 + hash2(k, 6, seed) * 14, 6 + hash2(k, 7, seed) * 10, 0.4);
  }
  return 0.05;
}

export function drawFloor(ctx, g, sc) {
  const { w, h, grime } = g.room;
  onGround(ctx, (c) => {
    c.save(); c.beginPath(); c.rect(0, 0, w * U, h * U); c.clip();
    const gloss = floorBase(c, g.floor, w, h, sc.seed);
    // grime builds up in soft patches where people tread
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const gr = grime[y * w + x];
        if (gr <= 0.03) continue;
        const cx = (x + 0.5) * U, cy = (y + 0.5) * U;
        soft(c, '#3a2c0e', cx + (hash2(x, y, 41) - 0.5) * 10, cy + (hash2(y, x, 43) - 0.5) * 10, 27, 27, Math.min(0.85, gr * 0.95));
        const nb = Math.floor(gr * 6);
        for (let k = 0; k < nb; k++) {
          c.fillStyle = k % 3 === 0 ? 'rgba(70,56,20,0.5)' : 'rgba(26,20,8,0.45)';
          c.beginPath(); c.ellipse(x * U + 4 + hash2(x * 7 + k, y, 41) * 24, y * U + 4 + hash2(x, y * 7 + k, 43) * 24, 1.4 + hash2(x + k, y + k, 47) * 3.4, 1.2 + hash2(x + k, y - k, 49) * 2.6, hash2(k, x, y) * 3, 0, TAU); c.fill();
        }
        if (gr > 0.55) { c.fillStyle = 'rgba(190,170,90,0.14)'; c.beginPath(); c.ellipse(cx - 4, cy - 3, 9, 5, 0.5, 0, TAU); c.fill(); }
      }
    }
    // polish: a hint of the room above in the shinier floors
    if (gloss > 0.06) {
      for (let k = 0; k < Math.ceil((w * h) / 10); k++) soft(c, '#ffffff', hash2(k, 1, 71) * w * U, hash2(k, 2, 71) * h * U, 46, 30, gloss);
    }
    if (g.problems.sticky) {
      const sx = sc.shoe.x * U, sy = sc.shoe.y * U;
      soft(c, '#c8be78', sx, sy, 20, 18, 0.4);
      c.fillStyle = '#5a2f2a'; c.beginPath(); c.ellipse(sx, sy, 7, 3.2, 0.5, 0, TAU); c.fill();
      c.fillStyle = '#3a1f1c'; c.beginPath(); c.ellipse(sx - 4, sy - 2, 3.4, 2.6, 0.5, 0, TAU); c.fill();
      c.fillStyle = '#e8e0c8'; c.fillRect(sx - 1, sy - 0.6, 5, 1);
    }
    // ambient occlusion where floor meets wall
    let ao = c.createLinearGradient(0, 0, 0, 26);
    ao.addColorStop(0, 'rgba(6,5,20,0.6)'); ao.addColorStop(0.4, 'rgba(6,5,20,0.24)'); ao.addColorStop(1, 'rgba(6,5,20,0)');
    c.fillStyle = ao; c.fillRect(0, 0, w * U, 26);
    ao = c.createLinearGradient(0, 0, 26, 0);
    ao.addColorStop(0, 'rgba(6,5,20,0.6)'); ao.addColorStop(0.4, 'rgba(6,5,20,0.24)'); ao.addColorStop(1, 'rgba(6,5,20,0)');
    c.fillStyle = ao; c.fillRect(0, 0, 26, h * U);
    ao = c.createLinearGradient(0, h * U, 0, h * U - 12);
    ao.addColorStop(0, 'rgba(6,5,20,0.34)'); ao.addColorStop(1, 'rgba(6,5,20,0)');
    c.fillStyle = ao; c.fillRect(0, h * U - 12, w * U, 12);
    ao = c.createLinearGradient(w * U, 0, w * U - 12, 0);
    ao.addColorStop(0, 'rgba(6,5,20,0.34)'); ao.addColorStop(1, 'rgba(6,5,20,0)');
    c.fillStyle = ao; c.fillRect(w * U - 12, 0, 12, h * U);
    c.restore();
  });
}

// ───────────────────────── back walls ─────────────────────────

function crack(c, x, y, seed, k, n = 6) {
  const pts = [[x, y]];
  for (let s = 0; s < n; s++) { x += (hash2(k, 12 + s, seed) - 0.5) * 13; y += 5 + hash2(k, 20 + s, seed) * 10; pts.push([x, y]); }
  for (const [off, col, lw] of [[0.8, 'rgba(255,255,255,0.16)', 0.7], [0, 'rgba(24,22,14,0.62)', 0.9]]) {
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0][0] + off, pts[0][1]);
    for (const p of pts) c.lineTo(p[0] + off, p[1]);
    c.stroke();
  }
  // a little branch
  const m = pts[Math.floor(n / 2)];
  c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(m[0] + (hash2(k, 40, seed) - 0.5) * 22, m[1] + 9); c.stroke();
}

function wallFinish(c, id, wpx, face, seed, problems) {
  const H = WALL_H;
  const hs = (a, b) => hash2(a + face * 100, b, seed);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (id === 'brick') {
    c.fillStyle = '#8c4a38'; c.fillRect(0, -H, wpx, H);
    texRect(c, 'brick', 0, -H, wpx, H, 1, 1);
    texRect(c, 'blotch', 0, -H, wpx, H, 1);
    texRect(c, 'grit', 0, -H, wpx, H, 0.8);
    for (let k = 0; k < wpx / 70; k++) soft(c, '#eadfce', hs(k, 1) * wpx, -H + hs(k, 2) * H * 0.8, 22, 14, 0.14);
    // timber rail and skirting
    c.fillStyle = '#4a2f1c'; c.fillRect(0, -7, wpx, 7);
    c.fillStyle = 'rgba(255,220,170,0.2)'; c.fillRect(0, -7, wpx, 1);
    c.fillStyle = '#5a3a22'; c.fillRect(0, -H + 12, wpx, 3.5);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, -H + 15.5, wpx, 2);
  } else if (id === 'panel') {
    c.fillStyle = '#31503f'; c.fillRect(0, -H, wpx, H);
    c.fillStyle = 'rgba(0,0,0,0.07)'; for (let x = 0; x < wpx; x += 8) c.fillRect(x, -H, 4, H - 46);
    for (let y = -H + 10; y < -52; y += 14) {
      for (let x = ((Math.round(y / 14)) & 1) * 9 + 5; x < wpx; x += 18) {
        c.fillStyle = 'rgba(214,190,120,0.2)';
        c.beginPath(); c.moveTo(x, y - 4.5); c.quadraticCurveTo(x + 4, y, x, y + 4.5); c.quadraticCurveTo(x - 4, y, x, y - 4.5); c.fill();
        c.fillRect(x - 0.4, y - 6.5, 0.8, 13);
      }
    }
    texRect(c, 'blotch', 0, -H, wpx, H, 0.6);
    // wainscot with raised panels
    c.fillStyle = '#6e4628'; c.fillRect(0, -46, wpx, 46);
    texRect(c, 'grain', 0, -46, wpx, 46, 0.9);
    for (let x = 3; x < wpx - 6; x += 24) {
      const pw = Math.min(18, wpx - x - 3);
      c.fillStyle = 'rgba(0,0,0,0.14)'; c.fillRect(x, -38, pw, 28);
      c.fillStyle = 'rgba(20,8,0,0.5)'; c.fillRect(x, -38, pw, 1.2); c.fillRect(x, -38, 1.2, 28);
      c.fillStyle = 'rgba(255,220,170,0.22)'; c.fillRect(x, -11.2, pw, 1.2); c.fillRect(x + pw - 1.2, -38, 1.2, 28);
    }
    c.fillStyle = '#93623a'; c.fillRect(0, -50, wpx, 5);
    c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(0, -50, wpx, 1.2);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, -45, wpx, 2);
    c.fillStyle = '#4a2f1a'; c.fillRect(0, -6, wpx, 6);
    c.fillStyle = '#8a5a34'; c.fillRect(0, -H + 9, wpx, 2.4);
  } else if (id === 'deco') {
    const gr = c.createLinearGradient(0, -H, 0, 0);
    gr.addColorStop(0, '#226464'); gr.addColorStop(1, '#174a4c');
    c.fillStyle = gr; c.fillRect(0, -H, wpx, H);
    c.strokeStyle = 'rgba(226,190,90,0.8)'; c.lineWidth = 1;
    for (let x = 16; x < wpx + 16; x += 32) {
      for (const r of [7, 12, 17, 22]) { c.beginPath(); c.arc(x, -34, r, Math.PI, 0); c.stroke(); }
      c.beginPath();
      for (const a of [-2.6, -2.1, -1.57, -1.04, -0.54]) { c.moveTo(x + Math.cos(a) * 7, -34 + Math.sin(a) * 7); c.lineTo(x + Math.cos(a) * 22, -34 + Math.sin(a) * 22); }
      c.moveTo(x - 16, -34); c.lineTo(x - 16, -H + 8); c.moveTo(x, -58); c.lineTo(x, -H + 14);
      c.stroke();
      c.fillStyle = '#e2be5a'; c.save(); c.translate(x, -H + 12); c.rotate(Math.PI / 4); c.fillRect(-2.2, -2.2, 4.4, 4.4); c.restore();
    }
    for (let k = 0; k < wpx / 60; k++) { c.fillStyle = 'rgba(255,255,255,0.045)'; c.beginPath(); c.moveTo(k * 60 + 10, 0); c.lineTo(k * 60 + 50, -H); c.lineTo(k * 60 + 66, -H); c.lineTo(k * 60 + 26, 0); c.fill(); }
    c.fillStyle = '#e2be5a'; c.fillRect(0, -H, wpx, 4); c.fillRect(0, -34, wpx, 1.6);
    c.fillStyle = '#123638'; c.fillRect(0, -32, wpx, 32);
    c.fillStyle = 'rgba(226,190,90,0.5)'; for (let x = 8; x < wpx; x += 16) c.fillRect(x, -28, 0.8, 22);
    c.fillStyle = '#e2be5a'; c.fillRect(0, -5, wpx, 1.6);
    c.fillStyle = '#0c2628'; c.fillRect(0, -3.4, wpx, 3.4);
  } else {
    // tired plaster over brick, institutional green below the line
    c.fillStyle = '#9d9a7c'; c.fillRect(0, -H, wpx, H);
    c.fillStyle = '#627058'; c.fillRect(0, -36, wpx, 36);
    c.fillStyle = '#4c5846'; c.fillRect(0, -38.5, wpx, 2.5);
    texRect(c, 'blotch', 0, -H, wpx, H, 1);
    texRect(c, 'grit', 0, -H, wpx, H, 1);
    texRect(c, 'streak', 0, -H, wpx, H, 1);
    for (let k = 0; k < wpx / 34; k++) {
      const x = hs(k, 1) * wpx, y = -H + hs(k, 2) * (H - 20);
      soft(c, '#4a3c18', x, y, 10 + hs(k, 4) * 16, 8 + hs(k, 5) * 14, 0.2 + hs(k, 3) * 0.2);
    }
    // places where the plaster let go
    for (let k = 0; k < Math.max(1, wpx / 110); k++) {
      const x = 14 + hs(k, 31) * (wpx - 28), y = -H + 16 + hs(k, 32) * (H - 62), r = 7 + hs(k, 33) * 9;
      c.save();
      c.beginPath();
      for (let a = 0; a < 9; a++) { const rr = r * (0.6 + hs(k * 9 + a, 34) * 0.7), an = (a / 9) * TAU; c.lineTo(x + Math.cos(an) * rr * 1.4, y + Math.sin(an) * rr); }
      c.closePath();
      c.fillStyle = '#8a4a38'; c.fill();
      c.save(); c.clip(); c.fillStyle = pat(c, 'brick', 1); c.fillRect(x - 30, y - 30, 60, 60); c.restore();
      c.strokeStyle = 'rgba(30,24,14,0.6)'; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = 'rgba(255,255,240,0.3)'; c.lineWidth = 0.8; c.translate(0.8, 1); c.stroke();
      c.restore();
    }
    for (let k = 0; k < wpx / 80; k++) crack(c, hs(k, 11) * wpx, -H, seed + face * 7, k);
    // a pipe that somebody painted over, twice
    if (face === 0) {
      c.fillStyle = '#7d7a62'; c.fillRect(0, -H + 12, wpx, 3.6);
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, -H + 12, wpx, 1);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, -H + 15.6, wpx, 1.8);
      c.fillStyle = '#5c5a48'; for (let x = 20; x < wpx; x += 52) c.fillRect(x, -H + 10.6, 3, 6.4);
      const vx = 30 + hs(1, 51) * (wpx - 60);
      c.fillStyle = 'rgba(60,70,40,0.3)'; c.fillRect(vx - 1.5, -H + 16, 3, 26);
      c.fillStyle = '#b8463a'; c.beginPath(); c.arc(vx, -H + 13.8, 4, 0, TAU); c.fill();
      c.fillStyle = '#7a2a22'; c.beginPath(); c.arc(vx, -H + 13.8, 1.4, 0, TAU); c.fill();
    } else {
      // wall wisdom
      c.save(); c.translate(wpx * 0.3, -50); c.rotate(-0.06);
      c.font = 'italic 7px Georgia, serif'; c.fillStyle = 'rgba(40,40,60,0.55)';
      c.fillText(['GARY OWES ME $5', 'THE RAT IS LYING', 'FOR A GOOD TIME: LEAVE', 'I WAS HERE. SORRY.'][Math.floor(hs(2, 61) * 4)], 0, 0);
      c.restore();
      c.strokeStyle = 'rgba(40,40,60,0.5)'; c.lineWidth = 0.8;
      c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(wpx * 0.72 + k * 3, -58); c.lineTo(wpx * 0.72 + k * 3, -50); } c.moveTo(wpx * 0.72 - 2, -51); c.lineTo(wpx * 0.72 + 11, -57); c.stroke();
    }
    // scuffs along the dado, skirting, a socket
    for (let k = 0; k < wpx / 40; k++) { c.fillStyle = 'rgba(20,24,18,0.25)'; c.fillRect(hs(k, 41) * wpx, -30 + hs(k, 42) * 20, 8 + hs(k, 43) * 16, 1.2); }
    c.fillStyle = '#3c4438'; c.fillRect(0, -6, wpx, 6);
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(0, -6, wpx, 1);
    const ox = 18 + hs(3, 71) * (wpx - 40);
    c.fillStyle = '#d8d2bc'; c.fillRect(ox, -19, 6, 8); c.fillStyle = '#3a3a30'; c.fillRect(ox + 1.6, -17, 0.9, 2.4); c.fillRect(ox + 3.6, -17, 0.9, 2.4);
  }
  if (problems.flicker) { c.fillStyle = 'rgba(0,0,0,0.05)'; c.fillRect(0, -H, wpx, H); }
  // gloom gathers up top, grime at the skirting, and in the corner
  const gr = c.createLinearGradient(0, -H, 0, 0);
  gr.addColorStop(0, 'rgba(4,4,18,0.36)'); gr.addColorStop(0.32, 'rgba(4,4,18,0.04)'); gr.addColorStop(0.8, 'rgba(4,4,18,0)'); gr.addColorStop(1, 'rgba(4,4,18,0.26)');
  c.fillStyle = gr; c.fillRect(0, -H, wpx, H);
  const cx = face === 0 ? 0 : wpx, cg = c.createLinearGradient(cx, 0, cx + (face === 0 ? 26 : -26), 0);
  cg.addColorStop(0, 'rgba(4,4,18,0.4)'); cg.addColorStop(1, 'rgba(4,4,18,0)');
  c.fillStyle = cg; c.fillRect(face === 0 ? 0 : wpx - 26, -H, 26, H);
}

/** The tall back walls: finish, thickness, and the cut edge on top. */
export function drawBackWalls(ctx, g, sc) {
  const { w, h } = g.room;
  const H = WALL_H, T = 0.22;
  const cap = { plaster: '#b4b09a', brick: '#a4604c', panel: '#7a5234', deco: '#e2be5a' }[g.wall] || '#b4b09a';
  onFaceY(ctx, 0, 0, (c) => wallFinish(c, g.wall, w * U, 0, sc.seed, g.problems));
  onFaceX(ctx, 0, h, (c) => { wallFinish(c, g.wall, h * U, 1, sc.seed, g.problems); c.fillStyle = 'rgba(0,0,24,0.18)'; c.fillRect(0, -H, h * U, H); });
  poly(ctx, [P(-T, -T, H), P(w, -T, H), P(w, 0, H), P(0, 0, H), P(0, h, H), P(-T, h, H)], '#2c2832');
  ctx.save();
  ctx.beginPath();
  for (const [i, p] of [P(-T, -T, H), P(w, -T, H), P(w, 0, H), P(0, 0, H), P(0, h, H), P(-T, h, H)].entries()) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
  ctx.closePath(); ctx.clip();
  ctx.translate(0, -H);
  onGround(ctx, (c) => { c.fillStyle = pat(c, 'hatch'); c.fillRect(-20, -20, w * U + 40, h * U + 40); });
  ctx.restore();
  poly(ctx, [P(w, -T), P(w, 0), P(w, 0, H), P(w, -T, H)], shade(cap, -0.45));
  poly(ctx, [P(-T, h), P(0, h), P(0, h, H), P(-T, h, H)], shade(cap, -0.3));
  // lit inner lip of the cut
  ctx.strokeStyle = rgba(cap, 0.9); ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
  const a = P(w, 0, H), b = P(0, 0, H), d = P(0, h, H);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
  const [cx, cy] = P(0, 0);
  ctx.strokeStyle = 'rgba(0,0,10,0.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - H); ctx.stroke();
}

/** Everything hanging on the back walls, plus the things that move along them. */
export function drawWallStuff(ctx, g, sc, env) {
  for (const wi of g.wallItems) {
    const def = ITEMS[wi.type];
    if (wi.wall === 'N') onFaceY(ctx, wi.pos + 0.5, 0, (c) => drawWallItem(c, def, wi, env));
    else onFaceX(ctx, 0, wi.pos + 0.5, (c) => drawWallItem(c, def, wi, env));
  }
  drawWallPests(ctx, g, sc, env);
}

/** What moves along the back walls: a bad smell, and whoever is causing it. */
export function drawWallPests(ctx, g, sc, env) {
  const { w } = g.room;
  if (g.problems.smell) {
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const u = (env.t * 0.25 + k / 3) % 1;
      const [sx, sy] = P(sc.smell.x + (k - 1) * 0.22, sc.smell.y, 6 + u * 46);
      ctx.globalAlpha = Math.sin(u * Math.PI);
      for (const [lw, col] of [[3.4, 'rgba(120,170,60,0.25)'], [1.4, 'rgba(170,220,90,0.6)']]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.bezierCurveTo(sx + 5, sy - 5, sx - 5, sy - 10, sx, sy - 15); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  if (g.problems.rats) {
    const ph = (env.t * 0.11 + sc.rat) % 1;
    if (ph < 0.5) {
      const u = ph * 2, rx = u * w, [sx, sy] = P(rx, 0.12);
      const bob = Math.abs(Math.sin(env.t * 14)) * 0.8;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sx, sy, 6, 2, 0.45, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#a07a84'; ctx.lineWidth = 1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx - 4.5, sy - 4.5); ctx.quadraticCurveTo(sx - 9, sy - 9 + Math.sin(env.t * 9) * 1.5, sx - 12, sy - 6.5); ctx.stroke();
      ctx.fillStyle = '#4a4248'; ctx.beginPath(); ctx.ellipse(sx, sy - 3 - bob, 5.2, 3, 0.45, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 4.6, sy - 1.6 - bob, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6a5a62'; ctx.beginPath(); ctx.arc(sx + 3.6, sy - 3.6 - bob, 1.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(sx + 5.4, sy - 2.2 - bob, 0.9, 0.9);
    }
  }
}

// ───────────────────────── rooftop sign ─────────────────────────

/** Text as a neon tube: wide soft halo, coloured glass, hot core. */
function neonText(c, text, x, y, col, lit, night) {
  c.lineJoin = 'round';
  if (lit) {
    if (night) { c.strokeStyle = rgba(col, 0.16); c.lineWidth = 7; c.strokeText(text, x, y); c.strokeStyle = rgba(col, 0.3); c.lineWidth = 4; c.strokeText(text, x, y); }
    c.strokeStyle = col; c.lineWidth = 2; c.strokeText(text, x, y);
    c.strokeStyle = night ? '#fff6fa' : 'rgba(255,255,255,0.5)'; c.lineWidth = 0.7; c.strokeText(text, x, y);
  } else {
    c.strokeStyle = 'rgba(120,96,100,0.75)'; c.lineWidth = 1.6; c.strokeText(text, x, y);
  }
}

/** Rooftop sign, standing on top of the back wall. */
export function drawSign(ctx, g, env) {
  const { w } = g.room;
  const N = env.night;
  const name = g.sign === 'flicker' ? 'BAR' : g.barName.toUpperCase();
  onFaceY(ctx, 0, 0, (c) => {
    const full = w * U;
    const fs0 = g.sign === 'flicker' ? 26 : g.sign === 'marquee' ? 22 : 24;
    let fs = fs0;
    c.font = `${fs}px ${FONT}`;
    while (c.measureText(name).width > full - 64 && fs > 9) { fs--; c.font = `${fs}px ${FONT}`; }
    const tw = c.measureText(name).width;
    const bw = tw + (g.sign === 'marquee' ? 46 : 30), bh = fs + (g.sign === 'marquee' ? 22 : 14);
    const x0 = full / 2 - bw / 2, y0 = -bh - 13;
    // steel legs with cross-bracing
    c.strokeStyle = '#17171d'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath();
    for (const px of [x0 + 12, x0 + bw - 12]) { c.moveTo(px - 5, 0); c.lineTo(px - 5, -14); c.moveTo(px + 5, 0); c.lineTo(px + 5, -14); }
    c.stroke();
    c.lineWidth = 1; c.beginPath();
    for (const px of [x0 + 12, x0 + bw - 12]) { c.moveTo(px - 5, 0); c.lineTo(px + 5, -13); c.moveTo(px + 5, 0); c.lineTo(px - 5, -13); }
    c.moveTo(x0 + 17, -6); c.lineTo(x0 + bw - 17, -6);
    c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const cy = y0 + bh / 2 + 1;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x0 + 3, y0 + 3, bw, bh);
    if (g.sign === 'flicker') {
      const bg = c.createLinearGradient(0, y0, 0, y0 + bh);
      bg.addColorStop(0, '#3a2c28'); bg.addColorStop(1, '#221a18');
      c.fillStyle = bg; c.fillRect(x0, y0, bw, bh);
      c.save(); c.beginPath(); c.rect(x0, y0, bw, bh); c.clip();
      texRect(c, 'blotch', x0, y0, bw, bh, 1); texRect(c, 'streak', x0, y0, bw, bh, 1);
      c.fillStyle = 'rgba(160,80,30,0.4)'; c.fillRect(x0 + 3, y0 + bh - 8, bw * 0.4, 5); c.fillRect(x0 + bw * 0.7, y0 + 2, bw * 0.2, 3);
      c.restore();
      c.strokeStyle = '#5a463a'; c.lineWidth = 2; c.strokeRect(x0, y0, bw, bh);
      c.fillStyle = '#8a7a6a'; for (const [bx, by] of [[3, 3], [bw - 4.5, 3], [3, bh - 4.5], [bw - 4.5, bh - 4.5]]) c.fillRect(x0 + bx, y0 + by, 1.6, 1.6);
      let lx = full / 2 - tw / 2;
      c.textAlign = 'left';
      for (let k = 0; k < name.length; k++) {
        const ch = name[k], cw = c.measureText(ch).width;
        const dead = k === 1;
        const lit = dead ? (N && Math.sin(env.t * 23) > 0.93 && Math.sin(env.t * 2.1) > 0.5) : !(Math.sin(env.t * 31 + k * 9) > 0.96);
        if (lit && !dead) { c.fillStyle = N ? 'rgba(255,90,60,0.22)' : 'rgba(255,90,60,0.1)'; c.fillText(ch, lx, cy); }
        neonText(c, ch, lx, cy, dead ? '#c85a48' : '#ff6a4a', lit, N);
        lx += cw;
      }
    } else if (g.sign === 'neon') {
      c.fillStyle = '#15121f'; c.fillRect(x0, y0, bw, bh);
      c.strokeStyle = '#2c2838'; c.lineWidth = 2; c.strokeRect(x0, y0, bw, bh);
      c.lineJoin = 'round';
      if (N) { c.strokeStyle = 'rgba(86,224,255,0.25)'; c.lineWidth = 5; c.strokeRect(x0 + 4, y0 + 4, bw - 8, bh - 8); }
      c.strokeStyle = '#56e0ff'; c.lineWidth = 1.8; c.strokeRect(x0 + 4, y0 + 4, bw - 8, bh - 8);
      c.strokeStyle = N ? '#f0fdff' : 'rgba(255,255,255,0.5)'; c.lineWidth = 0.6; c.strokeRect(x0 + 4, y0 + 4, bw - 8, bh - 8);
      c.fillStyle = N ? 'rgba(255,95,162,0.25)' : 'rgba(255,95,162,0.12)'; c.fillText(name, full / 2, cy);
      neonText(c, name, full / 2, cy, '#ff5fa2', true, N);
    } else {
      const bg = c.createLinearGradient(0, y0, 0, y0 + bh);
      bg.addColorStop(0, '#9a2a2a'); bg.addColorStop(1, '#5e1616');
      c.fillStyle = bg; c.fillRect(x0, y0, bw, bh);
      c.fillStyle = N ? '#fff6dc' : '#f6eed6'; c.fillRect(x0 + 8, y0 + 8, bw - 16, bh - 16);
      c.fillStyle = 'rgba(0,0,0,0.06)'; for (let yy = y0 + 10; yy < y0 + bh - 8; yy += 3) c.fillRect(x0 + 8, yy, bw - 16, 1);
      c.fillStyle = '#b8322a'; c.fillText(name, full / 2, cy);
      const per = 2 * (bw + bh) - 16, nb = Math.floor(per / 9);
      for (let k = 0; k < nb; k++) {
        let d = (k / nb) * per, bx, by;
        const iw = bw - 8, ih = bh - 8;
        if (d < iw) { bx = x0 + 4 + d; by = y0 + 4; } else if ((d -= iw) < ih) { bx = x0 + 4 + iw; by = y0 + 4 + d; } else if ((d -= ih) < iw) { bx = x0 + 4 + iw - d; by = y0 + 4 + ih; } else { d -= iw; bx = x0 + 4; by = y0 + 4 + ih - d; }
        const on = (k + Math.floor(env.t * 6)) % 3 === 0;
        if (on && N) soft(c, '#ffe36a', bx, by, 7, 7, 0.7);
        c.fillStyle = on ? '#fffbd0' : '#c9a23a';
        c.beginPath(); c.arc(bx, by, 2.1, 0, TAU); c.fill();
      }
    }
  }, WALL_H);
}

// ───────────────────────── front walls ─────────────────────────

function cutWall(ctx, x, y, w, d, S, col) {
  box(ctx, x, y, 0, w, d, S, '#2c2832', col, shade(col, -0.22));
  ctx.save();
  const pts = [P(x, y, S), P(x + w, y, S), P(x + w, y + d, S), P(x, y + d, S)];
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.clip();
  ctx.translate(0, -S);
  onGround(ctx, (c) => { c.fillStyle = pat(c, 'hatch'); c.fillRect(x * U - 4, y * U - 4, w * U + 8, d * U + 8); });
  ctx.restore();
}

/** The cut-away front and side walls, the door frame, and the front window. */
export function drawStubs(ctx, g, sc, env) {
  const { w, h, doorX } = g.room;
  const N = env.night;
  const S = 13, T = 0.2;
  const col = { plaster: '#8a8870', brick: '#8a4a38', panel: '#6e4628', deco: '#1f5052' }[g.wall] || '#8a8870';
  cutWall(ctx, w, -0.22, T, h + 0.22 + T, S, col);
  if (doorX > 0) cutWall(ctx, -0.22, h, doorX + 0.22, T, S, col);
  if (doorX < w - 1) cutWall(ctx, doorX + 1, h, w - doorX - 1, T, S, col);
  if (g.wall === 'brick') {
    onFaceY(ctx, -0.22, h + T, (c) => { c.save(); c.beginPath(); c.rect(0, -S, (doorX + 0.22) * U, S); c.rect((doorX + 1.22) * U, -S, (w - doorX - 1) * U, S); c.clip(); texRect(c, 'brick', 0, -S, (w + 0.3) * U, S, 1, 1); c.restore(); });
  }
  // window in the front wall
  const wx = sc.winX;
  onFaceY(ctx, wx, h + T, (c) => {
    const top = -50, ht = 50 - S;
    if (N) { const gg = c.createLinearGradient(0, top, 0, -S); gg.addColorStop(0, 'rgba(255,214,150,0.2)'); gg.addColorStop(1, 'rgba(255,190,120,0.1)'); c.fillStyle = gg; }
    else { const gg = c.createLinearGradient(0, top, 0, -S); gg.addColorStop(0, 'rgba(190,225,245,0.3)'); gg.addColorStop(1, 'rgba(150,190,215,0.12)'); c.fillStyle = gg; }
    c.fillRect(2, top, 60, ht);
    if (g.problems.window) {
      // star of cracks behind the boards
      c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 0.7; c.beginPath();
      for (const a of [0.2, 1.1, 2.0, 2.9, 3.8, 4.9, 5.7]) { c.moveTo(40, -30); c.lineTo(40 + Math.cos(a) * 22, -30 + Math.sin(a) * 14); }
      c.stroke();
      for (const [ty, rot, hh] of [[-31, -0.09, 9], [-21, 0.07, 8], [-40, 0.03, 7]]) {
        c.save(); c.translate(32, ty); c.rotate(rot);
        c.fillStyle = '#93714a'; c.fillRect(-34, -hh / 2, 68, hh);
        c.fillStyle = 'rgba(255,230,180,0.2)'; c.fillRect(-34, -hh / 2, 68, 1.2);
        c.fillStyle = 'rgba(40,20,6,0.35)'; c.fillRect(-34, hh / 2 - 1.4, 68, 1.4); c.fillRect(-12, -hh / 2, 0.8, hh); c.fillRect(15, -hh / 2, 0.8, hh);
        c.fillStyle = '#2a2420'; c.fillRect(-31, -1, 1.8, 1.8); c.fillRect(29, -1, 1.8, 1.8);
        c.restore();
      }
    } else {
      c.fillStyle = 'rgba(255,255,255,0.22)';
      c.beginPath(); c.moveTo(8, -S); c.lineTo(22, top); c.lineTo(30, top); c.lineTo(16, -S); c.fill();
      c.beginPath(); c.moveTo(36, -S); c.lineTo(44, top + 12); c.lineTo(47, top + 12); c.lineTo(39, -S); c.fill();
    }
    c.strokeStyle = '#3a2c24'; c.lineWidth = 2.8; c.strokeRect(2, top, 60, ht);
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(32, top); c.lineTo(32, -S); c.stroke();
    c.strokeStyle = 'rgba(255,230,190,0.25)'; c.lineWidth = 0.7; c.strokeRect(1.2, top - 0.8, 61.6, ht + 0.8);
    c.fillStyle = '#4a382c'; c.fillRect(-1, -S - 2.6, 66, 3.4);
    c.fillStyle = 'rgba(255,230,190,0.3)'; c.fillRect(-1, -S - 2.6, 66, 0.9);
  });
  // door frame + lintel with the OPEN sign
  box(ctx, doorX - 0.08, h, 0, 0.11, T, 64, '#4a3628');
  box(ctx, doorX + 0.97, h, 0, 0.11, T, 64, '#4a3628');
  box(ctx, doorX - 0.1, h - 0.02, 64, 1.2, T + 0.04, 9, '#5a4230');
  onFaceY(ctx, doorX, h + T + 0.02, (c) => {
    c.fillStyle = '#100e16'; c.fillRect(3.4, -8, 25.2, 7);
    c.strokeStyle = '#2c2838'; c.lineWidth = 0.6; c.strokeRect(3.4, -8, 25.2, 7);
    c.font = `6.4px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (N) { c.fillStyle = 'rgba(125,255,154,0.25)'; c.fillRect(4.4, -7.2, 23.2, 5.4); c.fillStyle = '#d6ffe0'; }
    else c.fillStyle = '#8a4a44';
    c.fillText(N ? 'OPEN' : 'SHUT', 16, -4.2);
  }, 64);
  // a lantern by the door
  {
    const lx = doorX + 1.36 < w ? doorX + 1.36 : doorX - 0.36;
    const [sx, sy] = P(lx, h + T, 46);
    ctx.fillStyle = '#23201c'; ctx.fillRect(sx - 1, sy - 6, 2, 6); ctx.fillRect(sx - 3.4, sy - 1, 6.8, 1.6);
    ctx.fillStyle = N ? '#fff0c0' : '#c8c0a0'; ctx.fillRect(sx - 2.6, sy + 0.6, 5.2, 6.4);
    ctx.fillStyle = '#23201c'; ctx.fillRect(sx - 3.4, sy + 7, 6.8, 1.4); ctx.fillRect(sx - 0.4, sy + 0.6, 0.8, 6.4);
  }
}
