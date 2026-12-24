/* Atlas procedural de petalos, hojas y follaje (canvas 2D, sin recursos externos).
   Disposicion: 4 columnas (variantes de color) x ROWS filas, celdas de CS px. Las filas "sin variante" se repiten identicas
   en las 4 columnas para que el desplazamiento de variante en el shader no las altere. */
import * as THREE from 'three';

export const CS = 128, COLS = 4;
export const ROW = { daisy: 0, tulip: 1, poppy: 2, lavender: 3, rose: 4, cosmos: 5, azalea: 6, iris: 7, lily: 8, hydra: 9, blade: 10, broad: 11, compound: 12, fern: 13, maple: 14, cherry: 15, bamboo: 16, moss: 17, fine: 18, shrub: 19, solid: 20 };
export const ROWS = 21, ATLAS_W = CS * COLS, ATLAS_H = CS * ROWS;
/* filas cuyo color depende de la variante */
const VARIANT_ROWS = new Set([ROW.daisy, ROW.tulip, ROW.poppy, ROW.lavender, ROW.rose, ROW.cosmos, ROW.azalea, ROW.iris, ROW.lily, ROW.hydra, ROW.maple, ROW.cherry, ROW.moss]);

const rngOf = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + [0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(lerp(A[i], B[i], t)))).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const lg = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => q.addColorStop(t, c)); return q; };
const rg = (g, x0, y0, r0, x1, y1, r1, stops) => { const q = g.createRadialGradient(x0, y0, r0, x1, y1, r1); stops.forEach(([t, c]) => q.addColorStop(t, c)); return q; };

/* hoja generica con borde aserrado: eje de (0,0) a (0,-len), anchura max wid */
function leafPath(g, len, wid, tooth, R, tipPow = .9) {
  const N = 26; g.beginPath();
  for (let side = 0; side < 2; side++) for (let i = 0; i <= N; i++) { const t = side ? 1 - i / N : i / N, s = side ? 1 : -1, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, tipPow)), .85) * .5, tt = tooth && (i % 2) ? 1 + tooth : 1, x = s * w * tt, y = -len * t; (side === 0 && i === 0) ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.closePath();
}
function drawLeaf(g, x, y, ang, len, wid, c0, c1, tooth, R, veins = true) {
  g.save(); g.translate(x, y); g.rotate(ang); leafPath(g, len, wid, tooth, R);
  g.fillStyle = lg(g, 0, 0, 0, -len, [[0, c0], [1, c1]]); g.fill();
  g.save(); g.clip(); g.fillStyle = lg(g, -wid / 2, 0, wid / 2, 0, [[0, 'rgba(0,0,0,.22)'], [.5, 'rgba(255,255,255,.06)'], [1, 'rgba(0,0,0,.18)']]); g.fillRect(-wid, -len, wid * 2, len); g.restore();
  if (veins) { g.strokeStyle = 'rgba(210,235,170,.45)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * .95); g.stroke(); g.lineWidth = .7; g.strokeStyle = 'rgba(200,230,160,.3)';
    for (let k = 1; k < 7; k++) { const yy = -len * k / 7.2, l = wid * .5 * Math.sin(Math.PI * k / 7.4) * .9; g.beginPath(); g.moveTo(0, yy); g.lineTo(-l, yy - l * .8); g.moveTo(0, yy); g.lineTo(l, yy - l * .8); g.stroke(); } }
  g.restore();
}

const PAINT = {};

PAINT[ROW.daisy] = (g, v, R) => {
  const P = [['#f8f7f0', '#dedbc9'], ['#f7eaee', '#e7a5bb'], ['#f6efc8', '#e2cf7c'], ['#f0e8f7', '#b79bd8']][v], CEN = ['#e9b81f', '#e9b81f', '#c97b10', '#f0c030'][v];
  for (let layer = 0; layer < 2; layer++) { const N = 22; for (let i = 0; i < N; i++) { const a = i / N * TAU + layer * Math.PI / N + (R() - .5) * .12, len = 46 + R() * 11 - layer * 3, w = 5.2 + R() * 1.6;
    g.save(); g.translate(64, 64); g.rotate(a); g.fillStyle = lg(g, 8, 0, len + 8, 0, [[0, layer ? '#cfc99a' : '#dcd7aa'], [.28, P[0]], [1, mix(P[0], P[1], .75 + layer * .1)]]); g.beginPath(); g.ellipse(len / 2 + 9, 0, len / 2, w, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(110,100,80,.22)'; g.lineWidth = .6; for (const o of [-1.8, 0, 1.8]) { g.beginPath(); g.moveTo(14, o); g.lineTo(len * .92, o * .4); g.stroke(); } g.restore(); } }
  g.fillStyle = rg(g, 61, 61, 1, 64, 64, 14, [[0, '#fbe27a'], [.55, CEN], [1, mix(CEN, '#6a3d08', .55)]]); g.beginPath(); g.arc(64, 64, 13, 0, TAU); g.fill();
  for (let i = 0; i < 46; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 12; g.fillStyle = R() < .5 ? 'rgba(120,70,10,.5)' : 'rgba(255,240,150,.55)'; g.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.6, 1.6); }
};

PAINT[ROW.tulip] = (g, v, R) => {
  const C = [['#d2352c', '#8f1a1d', '#ecdcae'], ['#efcb38', '#d4402b', '#f2e8a4'], ['#e99fb8', '#cf5f88', '#f6e8e8'], ['#ec963c', '#c2412a', '#f2d9a0']][v];
  const path = () => { g.beginPath(); g.moveTo(64, 121); g.bezierCurveTo(28, 108, 12, 70, 28, 40); g.bezierCurveTo(38, 22, 54, 12, 64, 4); g.bezierCurveTo(74, 12, 90, 22, 100, 40); g.bezierCurveTo(116, 70, 100, 108, 64, 121); g.closePath(); };
  path(); g.fillStyle = lg(g, 0, 121, 0, 8, [[0, C[2]], [.22, mix(C[2], C[0], .6)], [.5, C[0]], [1, mix(C[0], '#ffffff', .12)]]); g.fill(); g.save(); path(); g.clip();
  g.fillStyle = lg(g, 10, 0, 118, 0, [[0, 'rgba(0,0,0,.3)'], [.3, 'rgba(255,255,255,.08)'], [.6, 'rgba(255,255,255,.12)'], [1, 'rgba(0,0,0,.28)']]); g.fillRect(0, 0, 128, 128);
  if (v === 1 || v === 3) { g.strokeStyle = rgba(C[1], .55); for (let i = 0; i < 16; i++) { const x = 30 + R() * 68, y0 = 8 + R() * 14, y1 = y0 + 20 + R() * 55; g.lineWidth = 1.2 + R() * 2.4; g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + (R() - .5) * 8, y0 + 18, x + (R() - .5) * 10, y1 - 10, x + (R() - .5) * 6, y1); g.stroke(); } }
  g.strokeStyle = rgba(C[1], .22); g.lineWidth = 1; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(64 + i * 2, 118); g.bezierCurveTo(64 + i * 7, 80, 64 + i * 6, 40, 64 + i * 1.2, 8); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 112); g.lineTo(64, 18); g.stroke(); g.restore();
  path(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.stroke();
};

PAINT[ROW.poppy] = (g, v, R) => {
  const C = [['#d33a22', '#8d1d12'], ['#e86d3c', '#b13d1b'], ['#ebaabc', '#c46d88'], ['#f0c944', '#c98f1d']][v], blot = v < 2 ? '#1c0d0d' : v === 2 ? '#7a3a4a' : '#b4691a';
  const blob = (cx, cy, r) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = r * (1 + .07 * Math.sin(a * 7 + cx) + .05 * Math.sin(a * 13 + cy) + (R() - .5) * .03); const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  const offs = [[-15, -12, 34], [15, -13, 33], [-14, 15, 33], [16, 14, 34]]; for (const [ox, oy, r] of offs) { const cx = 64 + ox, cy = 64 + oy; blob(cx, cy, r); g.fillStyle = rg(g, 64, 64, 4, cx, cy, r * 1.15, [[0, mix(C[1], '#000000', .35)], [.28, C[1]], [.7, C[0]], [1, mix(C[0], '#ffffff', .12)]]); g.fill();
    g.save(); blob(cx, cy, r); g.clip(); g.strokeStyle = rgba(C[1], .35); g.lineWidth = .8; for (let i = 0; i < 26; i++) { const a = R() * TAU, l0 = 8 + R() * 8; g.beginPath(); g.moveTo(64 + Math.cos(a) * l0, 64 + Math.sin(a) * l0); g.lineTo(64 + Math.cos(a + (R() - .5) * .3) * (30 + R() * 36), 64 + Math.sin(a + (R() - .5) * .3) * (30 + R() * 36)); g.stroke(); }
    g.restore(); }
  g.fillStyle = rg(g, 64, 64, 0, 64, 64, 22, [[0, blot], [.6, rgba(blot, .85)], [1, rgba(blot, 0)]]); g.beginPath(); g.arc(64, 64, 22, 0, TAU); g.fill();
  g.fillStyle = '#7f8c4e'; g.beginPath(); g.arc(64, 64, 8, 0, TAU); g.fill(); g.strokeStyle = '#4a5a30'; g.lineWidth = 1; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(i * .785) * 8, 64 + Math.sin(i * .785) * 8); g.stroke(); }
  for (let i = 0; i < 34; i++) { const a = R() * TAU, r = 11 + R() * 7; g.fillStyle = R() < .8 ? '#241622' : '#d8c36a'; g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.5, 0, TAU); g.fill(); }
};

PAINT[ROW.lavender] = (g, v, R) => {
  const C = [['#8b69b6', '#654595', '#b79fd4'], ['#a58dd0', '#8770bd', '#cabbe4'], ['#7d87c6', '#5b66a5', '#aab1dc'], ['#e8e2f2', '#c8c0dc', '#f6f3fa']][v];
  g.strokeStyle = '#6f8b58'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(64, 127); g.lineTo(64, 6); g.stroke();
  for (let y = 112, k = 0; y > 8; y -= 4.4, k++) { const t = (112 - y) / 104, wr = 13 - t * 6, n = t > .88 ? 3 : 6;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + k * .9 + R() * .4, x = 64 + Math.sin(a) * wr * .75, yy = y + Math.cos(a) * 1.6, bud = t > .86;
      g.save(); g.translate(x, yy); g.rotate((x - 64) * .045 + (R() - .5) * .5); g.fillStyle = '#8a9a7e'; g.beginPath(); g.ellipse(0, 2.2, 2.2, 3.1, 0, 0, TAU); g.fill();
      g.fillStyle = bud ? mix(C[1], '#8a9a7e', .5) : mix(C[0], C[2], R() * .8); g.beginPath(); g.ellipse(0, -1.2, 3.1, 4.9 - t * 1.4, 0, 0, TAU); g.fill(); g.fillStyle = rgba(C[1], .5); g.beginPath(); g.ellipse(.4, 0, 1.2, 2.6, 0, 0, TAU); g.fill(); g.restore(); } }
};

PAINT[ROW.rose] = (g, v, R) => {
  const C = [['#f1acc0', '#c25376', '#fde8ee'], ['#b3182f', '#6a0b1b', '#dc4e60'], ['#f6ecd8', '#d1bf96', '#fffbf2'], ['#f6bf96', '#d4804d', '#fde6d0']][v];
  const petal = (cx, cy, r, dark) => { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = rg(g, 64 + (cx - 64) * .35, 64 + (cy - 64) * .35, 2, cx, cy, r * 1.05, [[0, mix(C[1], '#000000', .25 + dark)], [.45, C[1]], [.85, C[0]], [1, mix(C[0], C[2], .6)]]); g.fill(); g.strokeStyle = rgba(C[2], .5); g.lineWidth = 1.3; g.stroke(); g.restore(); };
  const rings = [[5, 29, 36, 0], [6, 20, 26, .08], [5, 11, 18, .16], [4, 5, 12, .24]];
  for (const [n, off, r, d] of rings) { const a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + (R() - .5) * .25, cx = 64 + Math.cos(a) * off, cy = 64 + Math.sin(a) * off; g.save(); g.shadowColor = 'rgba(30,0,10,.45)'; g.shadowBlur = 5; petal(cx, cy, r * (.9 + R() * .15), d); g.restore(); } }
  g.strokeStyle = rgba(C[1], .55); g.lineWidth = 1.5; g.beginPath(); for (let t = 0; t < 9; t += .2) { const r = 1.5 + t * 1.4, a = t * 2.1 + 1; const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
};

PAINT[ROW.cosmos] = (g, v, R) => {
  const C = [['#ea96b8', '#bb487a', '#f7d3e0'], ['#d65a96', '#962562', '#eaa2c4'], ['#f7f0f2', '#cdbfc7', '#ffffff'], ['#ea9a52', '#be5a24', '#f6c488']][v];
  const N = 8, a0 = R() * .5; for (let i = 0; i < N; i++) { g.save(); g.translate(64, 64); g.rotate(a0 + i / N * TAU);
    g.beginPath(); g.moveTo(8, -4); g.bezierCurveTo(26, -10, 46, -20, 54, -19); g.lineTo(60, -14); g.lineTo(55, -8); g.lineTo(61, -1); g.lineTo(55, 6); g.lineTo(60, 13); g.lineTo(54, 18); g.bezierCurveTo(46, 20, 26, 10, 8, 4); g.closePath();
    g.fillStyle = lg(g, 8, 0, 60, 0, [[0, mix(C[1], '#000000', .15)], [.3, C[0]], [1, C[2]]]); g.fill(); g.strokeStyle = rgba(C[1], .35); g.lineWidth = .8; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(10, k * .8); g.lineTo(54, k * 5.2); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(56, 0); g.stroke(); g.restore(); }
  g.fillStyle = rg(g, 62, 62, 1, 64, 64, 10, [[0, '#f3d24e'], [.7, '#d19a1e'], [1, '#7a4a0c']]); g.beginPath(); g.arc(64, 64, 9, 0, TAU); g.fill(); for (let i = 0; i < 24; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 8; g.fillStyle = 'rgba(90,50,10,.55)'; g.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.5, 1.5); }
};

PAINT[ROW.azalea] = (g, v, R) => {
  const C = [['#e775a5', '#b23e78', '#f6b8d0'], ['#f8f5ef', '#cdd8c2', '#ffffff'], ['#f29b7e', '#cd5b43', '#f8c8b2'], ['#c26eb4', '#85357e', '#e2a8d8']][v];
  const N = 5, a0 = -Math.PI / 2 + R() * .2; for (let i = 0; i < N; i++) { const a = a0 + i / N * TAU; g.save(); g.translate(64, 64); g.rotate(a);
    g.beginPath(); g.moveTo(4, -6); g.bezierCurveTo(24, -30, 52, -30, 58, -10); g.bezierCurveTo(62, 0, 62, 0, 58, 10); g.bezierCurveTo(52, 30, 24, 30, 4, 6); g.closePath();
    g.fillStyle = rg(g, 0, 0, 2, 20, 0, 60, [[0, mix(C[1], '#000000', .15)], [.35, C[0]], [1, mix(C[0], C[2], .7)]]); g.fill(); g.strokeStyle = rgba(C[2], .5); g.lineWidth = 1; g.stroke();
    g.strokeStyle = rgba(C[1], .3); g.lineWidth = .8; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(8, 0); g.lineTo(54, k * 6); g.stroke(); }
    if (i < 3) for (let k = 0; k < 9; k++) { g.fillStyle = rgba(v === 1 ? '#5a7a3a' : '#7a1a3a', .75); g.beginPath(); g.arc(20 + R() * 20, (R() - .5) * 16, 1.2 + R() * .9, 0, TAU); g.fill(); }
    g.restore(); }
  g.strokeStyle = rgba(C[2], .9); g.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = a0 + i * 1.3 + R() * .4; g.beginPath(); g.moveTo(64, 64); g.quadraticCurveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14, 64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28); g.stroke(); g.fillStyle = '#3a1a2a'; g.beginPath(); g.arc(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28, 1.6, 0, TAU); g.fill(); }
  g.fillStyle = v === 1 ? '#a8c070' : '#f0d9a0'; g.beginPath(); g.arc(64, 64, 3, 0, TAU); g.fill();
};

PAINT[ROW.iris] = (g, v, R) => {
  const C = [['#7d5ab0', '#47297f', '#f2d46a'], ['#7391d2', '#3f549a', '#f3e6aa'], ['#efce48', '#a57a10', '#f8eaa6'], ['#f3f1f7', '#aea8cc', '#f0c24a']][v];
  const path = () => { g.beginPath(); g.moveTo(58, 124); g.bezierCurveTo(54, 100, 46, 92, 26, 74); g.bezierCurveTo(6, 52, 18, 12, 50, 7); g.bezierCurveTo(60, 4, 68, 4, 78, 7); g.bezierCurveTo(110, 12, 122, 52, 102, 74); g.bezierCurveTo(82, 92, 74, 100, 70, 124); g.closePath(); };
  path(); g.fillStyle = lg(g, 0, 124, 0, 6, [[0, mix(C[2], C[0], .4)], [.3, mix(C[0], C[1], .25)], [.7, C[0]], [1, mix(C[0], '#ffffff', .15)]]); g.fill(); g.save(); path(); g.clip();
  g.strokeStyle = rgba(C[1], .35); g.lineWidth = 1; for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(64 + i * .9, 118); g.bezierCurveTo(64 + i * 4, 90, 64 + i * 6.5, 50, 64 + i * 5, 12); g.stroke(); }
  g.fillStyle = lg(g, 0, 104, 0, 50, [[0, rgba(C[2], .9)], [1, rgba(C[2], 0)]]); g.beginPath(); g.moveTo(64, 108); g.lineTo(54, 60); g.lineTo(74, 60); g.closePath(); g.fill();
  for (let i = 0; i < 60; i++) { const y = 56 + R() * 50; g.strokeStyle = rgba(C[2], .75); g.lineWidth = 1.1; g.beginPath(); g.moveTo(64 + (R() - .5) * 8, y); g.lineTo(64 + (R() - .5) * 11, y - 5); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 118); g.lineTo(64, 20); g.stroke(); g.restore();
  path(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.4; g.stroke();
};

PAINT[ROW.lily] = (g, v, R) => {
  const C = [['#ea8630', '#b53f1d', '#c4c04a'], ['#f2c93e', '#d68e25', '#b6c24c'], ['#f1998a', '#c64f68', '#d8c862'], ['#8f2e4c', '#4a1126', '#b3a240']][v];
  const path = () => { g.beginPath(); g.moveTo(64, 124); const N = 20; for (let i = 0; i <= N; i++) { const t = i / N, w = 30 * Math.pow(Math.sin(Math.PI * Math.pow(t, .75)), .9) * (1 + .06 * Math.sin(t * 40)); g.lineTo(64 - w, 124 - 118 * t); } for (let i = N; i >= 0; i--) { const t = i / N, w = 30 * Math.pow(Math.sin(Math.PI * Math.pow(t, .75)), .9) * (1 + .06 * Math.sin(t * 40 + 2)); g.lineTo(64 + w, 124 - 118 * t); } g.closePath(); };
  path(); g.fillStyle = lg(g, 0, 124, 0, 6, [[0, C[2]], [.2, mix(C[2], C[0], .55)], [.38, mix(C[0], C[1], .55)], [.55, C[0]], [1, mix(C[0], '#ffffff', .12)]]); g.fill(); g.save(); path(); g.clip();
  g.strokeStyle = rgba(C[1], .3); g.lineWidth = .9; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(64 + i * .6, 120); g.bezierCurveTo(64 + i * 4, 90, 64 + i * 3, 40, 64, 8); g.stroke(); }
  g.strokeStyle = rgba(v === 3 ? '#d8a0b0' : '#fff4c0', .55); g.lineWidth = 2.4; g.beginPath(); g.moveTo(64, 116); g.lineTo(64, 14); g.stroke(); g.restore();
};

PAINT[ROW.hydra] = (g, v, R) => {
  const C = [['#86a2dc', '#4c6cb4', '#e2e9f7'], ['#eea6c1', '#c4608a', '#faeaf0'], ['#b6a2da', '#7a60b0', '#e9e2f6'], ['#eef2e2', '#b6c89c', '#ffffff']][v];
  g.fillStyle = mix(C[1], '#2a3a2a', .35); g.beginPath(); g.arc(64, 64, 44, 0, TAU); g.fill();
  const fl = []; for (let i = 0; i < 92; i++) { const a = R() * TAU, r = Math.pow(R(), .6) * 49; fl.push([64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 6.5 + R() * 3.5, R() * TAU, R()]); }
  fl.sort((a, b) => a[1] - b[1]);
  for (const [x, y, s, ro, k] of fl) { g.save(); g.translate(x, y); g.rotate(ro); const col = mix(C[0], k < .5 ? C[1] : C[2], k * .9);
    for (let p = 0; p < 4; p++) { g.save(); g.rotate(p * Math.PI / 2); g.fillStyle = rg(g, 0, -s * .2, 0, 0, -s * .7, s * .85, [[0, mix(col, '#000000', .2)], [.6, col], [1, mix(col, '#ffffff', .25)]]); g.beginPath(); g.ellipse(0, -s * .55, s * .5, s * .62, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .5; g.stroke(); g.restore(); }
    g.fillStyle = v === 3 ? '#9ab06a' : '#d9d58a'; g.beginPath(); g.arc(0, 0, 1.3, 0, TAU); g.fill(); g.restore(); }
};

PAINT[ROW.blade] = (g, v, R) => {
  const path = () => { g.beginPath(); g.moveTo(64, 126); g.bezierCurveTo(44, 100, 40, 52, 64, 3); g.bezierCurveTo(88, 52, 84, 100, 64, 126); g.closePath(); };
  path(); g.fillStyle = lg(g, 40, 0, 88, 0, [[0, '#3f6e2e'], [.5, '#6a9f48'], [1, '#3a652b']]); g.fill(); g.save(); path(); g.clip();
  g.fillStyle = lg(g, 0, 126, 0, 70, [[0, 'rgba(235,245,200,.75)'], [1, 'rgba(235,245,200,0)']]); g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(20,50,15,.22)'; g.lineWidth = 1; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(64 + i * 2, 124); g.bezierCurveTo(64 + i * 5.5, 90, 64 + i * 5.5, 50, 64 + i * .6, 8); g.stroke(); }
  g.strokeStyle = 'rgba(190,225,140,.7)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(64, 124); g.lineTo(64, 10); g.stroke(); g.restore();
};

PAINT[ROW.broad] = (g, v, R) => { drawLeaf(g, 64, 124, 0, 118, 92, '#2c5b28', '#5f9c40', .06, R); };

PAINT[ROW.compound] = (g, v, R) => {
  g.strokeStyle = '#4b6a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 126); g.lineTo(64, 40); g.stroke();
  const lf = (x, y, a, l, w) => drawLeaf(g, x, y, a, l, w, '#37602a', '#6a9a3a', .12, R);
  lf(64, 108, -1.05, 46, 30); lf(64, 108, 1.05, 46, 30); lf(64, 80, -.9, 42, 28); lf(64, 80, .9, 42, 28); lf(64, 56, 0, 54, 34);
  g.fillStyle = 'rgba(120,50,40,.0)';
};

PAINT[ROW.fern] = (g, v, R) => {
  g.strokeStyle = '#4a7a38'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(64, 127); g.quadraticCurveTo(66, 70, 64, 4); g.stroke();
  for (let i = 0; i < 30; i++) { const t = .06 + i / 30 * .92, y = 124 - 120 * t, L = 50 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t * 1.05), .6)), .9) * (1 - t * .55) + 3; for (const s of [-1, 1]) {
    g.save(); g.translate(64 + (t - .5) * .5, y); g.rotate(s * (1.2 - t * .35)); g.fillStyle = lg(g, 0, 0, L, 0, [[0, '#3e7434'], [1, '#78ae52']]); g.beginPath(); g.moveTo(0, 0);
    const M = 8; for (let k = 0; k <= M; k++) { const u = k / M, w = 4.2 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (k % 2 ? 1 : .62) + .6; g.lineTo(u * L, -w); } for (let k = M; k >= 0; k--) { const u = k / M, w = 4.2 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (k % 2 ? 1 : .62) + .6; g.lineTo(u * L, w); } g.closePath(); g.fill(); g.restore(); } }
};

PAINT[ROW.maple] = (g, v, R) => {
  const C = [['#3e7c38', '#6fa44c'], ['#b3321c', '#e8632b'], ['#7d1b2c', '#b83a3c'], ['#bf9a28', '#e6d460']][v];
  const palm = (cx, cy, s, rot) => { g.save(); g.translate(cx, cy); g.rotate(rot); g.strokeStyle = rgba(C[0], .9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, s * .5); g.lineTo(0, 0); g.stroke();
    g.beginPath(); const L = 7; for (let i = 0; i < L; i++) { const a = -Math.PI * .5 + (i - (L - 1) / 2) * .52, len = s * (i % 2 ? .82 : 1) * (1 - Math.abs(i - 3) * .06), a0 = a - .2, a1 = a + .2; g.moveTo(0, 0); g.lineTo(Math.cos(a0) * len * .45, Math.sin(a0) * len * .45); g.lineTo(Math.cos(a - .05) * len * .8, Math.sin(a - .05) * len * .8); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.lineTo(Math.cos(a + .05) * len * .8, Math.sin(a + .05) * len * .8); g.lineTo(Math.cos(a1) * len * .45, Math.sin(a1) * len * .45); g.closePath(); }
    g.fillStyle = rg(g, 0, 0, 1, 0, -s * .3, s * 1.1, [[0, C[0]], [1, C[1]]]); g.fill(); g.strokeStyle = rgba(mix(C[0], '#000000', .35), .5); g.lineWidth = .7; for (let i = 0; i < L; i++) { const a = -Math.PI * .5 + (i - (L - 1) / 2) * .52; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * s * .9, Math.sin(a) * s * .9); g.stroke(); } g.restore(); };
  for (const [x, y, s, r] of [[64, 66, 34, 0], [30, 40, 26, -.8], [98, 42, 26, .8], [34, 98, 24, -2.2], [94, 98, 24, 2.2], [64, 112, 20, 3.14]]) palm(x, y, s * (.9 + R() * .2), r + (R() - .5) * .4);
};

PAINT[ROW.cherry] = (g, v, R) => {
  const C = [['#fdf0f4', '#f0a8bf'], ['#ffffff', '#f2c3d1'], ['#f7bdd0', '#e2799b'], ['#fff9fb', '#e6a1b8']][v];
  g.strokeStyle = '#4e3226'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(64, 126); g.quadraticCurveTo(70, 80, 58, 50); g.moveTo(64, 96); g.quadraticCurveTo(30, 80, 18, 56); g.moveTo(66, 84); g.quadraticCurveTo(100, 70, 112, 44); g.stroke();
  const flower = (cx, cy, s, rot) => { g.save(); g.translate(cx, cy); g.rotate(rot); for (let p = 0; p < 5; p++) { g.save(); g.rotate(p * TAU / 5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-s * .62, -s * .35, -s * .6, -s * .95, -s * .12, -s); g.lineTo(0, -s * .86); g.lineTo(s * .12, -s); g.bezierCurveTo(s * .6, -s * .95, s * .62, -s * .35, 0, 0); g.closePath(); g.fillStyle = rg(g, 0, 0, 1, 0, -s * .5, s, [[0, C[1]], [.45, mix(C[1], C[0], .6)], [1, C[0]]]); g.fill(); g.strokeStyle = rgba(C[1], .5); g.lineWidth = .6; g.stroke(); g.restore(); }
    g.fillStyle = '#b3243e'; g.beginPath(); g.arc(0, 0, s * .09, 0, TAU); g.fill(); g.strokeStyle = '#e8d48a'; g.lineWidth = .6; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * s * .38, Math.sin(a) * s * .38); g.stroke(); g.fillStyle = '#d8a030'; g.fillRect(Math.cos(a) * s * .38 - .6, Math.sin(a) * s * .38 - .6, 1.2, 1.2); } g.restore(); };
  for (let i = 0; i < 3; i++) drawLeaf(g, 40 + R() * 50, 50 + R() * 60, (R() - .5) * 3, 16, 8, '#6a6a34', '#8a9a4c', .1, R, false);
  const pts = [[58, 50, 17], [18, 56, 15], [112, 44, 15], [40, 70, 16], [86, 62, 17], [64, 26, 16], [30, 30, 14], [98, 20, 14], [50, 92, 13], [96, 92, 13], [22, 84, 12], [108, 70, 12], [68, 8, 11]];
  for (const [x, y, s] of pts) flower(x, y, s, R() * TAU);
};

PAINT[ROW.bamboo] = (g, v, R) => {
  const n = 9; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2.3 + (R() - .5) * .16, len = 84 + R() * 36, w = 11 + R() * 3; g.save(); g.translate(64, 126); g.rotate(a); leafPath(g, len, w, 0, R, 1.15);
    g.fillStyle = lg(g, 0, 0, 0, -len, [[0, '#5a8f36'], [.6, '#6fa840'], [1, '#9ac45a']]); g.fill(); g.strokeStyle = 'rgba(210,235,150,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * .96); g.stroke(); g.strokeStyle = 'rgba(30,70,20,.25)'; for (const o of [-2.6, 2.6]) { g.beginPath(); g.moveTo(o * .5, -2); g.lineTo(o * .2, -len * .9); g.stroke(); } g.restore(); }
};

PAINT[ROW.moss] = (g, v, R) => {
  const C = [['#47782d', '#7aa83e', '#2d5320'], ['#6a8c2c', '#9cba44', '#46661f'], ['#3b7650', '#6aaa7c', '#275a3a'], ['#58772a', '#8aa24a', '#3a5a1c']][v];
  const blob = (r) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, k = r * (1 + .09 * Math.sin(a * 5 + 1) + .06 * Math.sin(a * 11 + 3) + .05 * Math.sin(a * 17)); const x = 64 + Math.cos(a) * k, y = 64 + Math.sin(a) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  blob(55); g.fillStyle = rg(g, 64, 64, 4, 64, 64, 58, [[0, C[2]], [1, mix(C[2], C[0], .6)]]); g.fill(); g.save(); blob(55); g.clip();
  for (let i = 0; i < 520; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 58, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, s = 2.2 + R() * 4; g.strokeStyle = R() < .65 ? mix(C[0], C[1], R()) : C[2]; g.lineWidth = 1.1; g.beginPath(); for (let k = 0; k < 6; k++) { const aa = k / 6 * TAU + R(); g.moveTo(x, y); g.lineTo(x + Math.cos(aa) * s, y + Math.sin(aa) * s); } g.stroke(); }
  g.restore();
};

PAINT[ROW.fine] = (g, v, R) => {
  g.strokeStyle = '#5c8a42'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 127); g.lineTo(64, 6); g.stroke();
  for (let i = 0; i < 11; i++) { const y = 118 - i * 10.5, s = i % 2 ? 1 : -1, L = 38 * (1 - i / 14); g.save(); g.translate(64, y); g.rotate(s * (.95 - i * .03)); g.lineWidth = 1.5; g.strokeStyle = '#628f46'; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke();
    for (let k = 1; k <= 5; k++) { const x = L * k / 5.4, l = 13 * (1 - k * .1); g.lineWidth = 1.6; g.strokeStyle = mix('#5a8a40', '#8ab75a', R()); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, -l); g.moveTo(x, 0); g.lineTo(x + 4, l); g.stroke(); } g.restore(); }
};

PAINT[ROW.shrub] = (g, v, R) => {
  g.strokeStyle = '#4a3a28'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(64, 127); g.quadraticCurveTo(62, 90, 64, 56); g.moveTo(63, 96); g.quadraticCurveTo(36, 84, 24, 62); g.moveTo(64, 84); g.quadraticCurveTo(92, 76, 106, 52); g.stroke();
  for (let i = 0; i < 26; i++) { const t = i / 26, x = 64 + (R() - .5) * (30 + t * 60), y = 112 - t * 100 + (R() - .5) * 18; drawLeaf(g, x, y, (R() - .5) * 4, 20 + R() * 8, 10 + R() * 4, '#27502a', '#4e8a3a', 0, R, false); }
  g.fillStyle = 'rgba(180,230,140,.12)'; for (let i = 0; i < 40; i++) g.fillRect(R() * 128, R() * 128, 2, 1);
};

PAINT[ROW.solid] = (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, CS, CS); };

/* rellena el color RGB de los texeles transparentes con el del vecino opaco mas cercano (evita halos oscuros en los mipmaps) */
function dilate(img, passes = 7) {
  const W = img.width, H = img.height, d = img.data;
  for (let p = 0; p < passes; p++) { const src = new Uint8ClampedArray(d);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (src[i + 3] > 8) continue; let r = 0, g = 0, b = 0, n = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = (yy * W + xx) * 4; if (src[j + 3] > 8) { r += src[j]; g += src[j + 1]; b += src[j + 2]; n++; } }
      if (n) { d[i] = r / n; d[i + 1] = g / n; d[i + 2] = b / n; if (d[i + 3] === 0) d[i + 3] = 1; } } }
}

/* geometria de uv de una fila (columna 0). Con 3 px de margen para que el filtrado no sangre entre celdas. */
export function cellUV(row, pad = 3) { return { u0: pad / ATLAS_W, u1: (CS - pad) / ATLAS_W, v0: 1 - ((row + 1) * CS - pad) / ATLAS_H, v1: 1 - (row * CS + pad) / ATLAS_H }; }

export function makeAtlas() {
  /* Se compone en un buffer RGBA sin premultiplicar (un canvas premultiplica y destruiria el color de los texeles dilatados). */
  const data = new Uint8Array(ATLAS_W * ATLAS_H * 4), cell = document.createElement('canvas'); cell.width = cell.height = CS; const g = cell.getContext('2d', { willReadFrequently: true });
  const put = (img, col, row) => { for (let y = 0; y < CS; y++) { const ty = ATLAS_H - 1 - (row * CS + y); for (let x = 0; x < CS; x++) { const s = (y * CS + x) * 4, d = (ty * ATLAS_W + col * CS + x) * 4; data[d] = img.data[s]; data[d + 1] = img.data[s + 1]; data[d + 2] = img.data[s + 2]; data[d + 3] = img.data[s + 3]; } } };
  for (let row = 0; row < ROWS; row++) { let img0 = null;
    for (let col = 0; col < COLS; col++) { const vr = VARIANT_ROWS.has(row); if (!vr && img0) { put(img0, col, row); continue; }
      g.clearRect(0, 0, CS, CS); g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; PAINT[row](g, vr ? col : 0, rngOf(row * 977 + (vr ? col : 0) * 131 + 7)); g.restore();
      const img = g.getImageData(0, 0, CS, CS);
      if (row !== ROW.solid) { for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++) if (x < 3 || y < 3 || x >= CS - 3 || y >= CS - 3) img.data[(y * CS + x) * 4 + 3] = 0; dilate(img); }
      put(img, col, row); if (!vr) img0 = img; } }
  const t = new THREE.DataTexture(data, ATLAS_W, ATLAS_H, THREE.RGBAFormat, THREE.UnsignedByteType); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return t;
}
