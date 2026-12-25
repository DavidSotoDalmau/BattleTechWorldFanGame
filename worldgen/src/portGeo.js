/* Pulido 55 · geometria del puerto maritimo (procedural, solo escritorio). Entrada: world.port (ver port.js). Salida: THREE.Group + api { set(win), update(dt,t), tris, ... }.
   Todo se funde por tipo de material del viewer (como airfieldGeo) salvo lo que se anima (grúas, barcos, faro, boyas), que va en grupos propios. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SM } from './mat.js';
import { mk } from './buildingGeo.js';
import { FACTIONS } from './factions.js';
import { PORT_SPEC } from './port.js';

const col = new THREE.Color();
const paintG = (g, hex) => { col.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const ni = (g) => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); return g; };
const solid = (g, color, kind = 'plain') => ({ geo: paintG(ni(g), color), kind });
const bx = (w, h, d, x, y, z, color, kind = 'plain', ry = 0, rz = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return solid(g, color, kind); };
const cy = (r, h, x, y, z, color, kind = 'plain', seg = 10, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, seg); g.translate(x, y + h / 2, z); return solid(g, color, kind); };
const cyZ = (r, len, x, y, z, color, kind = 'metal', seg = 8) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return solid(g, color, kind); };
const mat4 = (x, y, z, rot) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(rot));
const xf = (parts, M) => parts.map((p) => { const g = p.geo.clone(); g.applyMatrix4(M); return { geo: g, kind: p.kind }; });
const trisOf = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- superficies planas (hormigon, asfalto, marcas) en coordenadas (a,v) ---------- */
function makeFlat(port) {
  const pos = [], cl = [], idx = [], c = new THREE.Color(), W = port.W, y0 = port.level;
  const quad = (p, color, dy) => { c.set(color); const b = pos.length / 3; for (const q of p) { pos.push(q[0], y0 + dy, q[1]); cl.push(c.r, c.g, c.b); } idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
  return { rect(a0, a1, v0, v1, color, dy) { quad([W(a0, v0), W(a1, v0), W(a1, v1), W(a0, v1)], color, dy); }, /* orden: (a0,v0) (a1,v0) (a1,v1) (a0,v1) */
    strip(a0, v0, a1, v1, wid, color, dy) { const dx = a1 - a0, dz = v1 - v0, L = Math.hypot(dx, dz) || 1, nx = -dz / L * wid / 2, nz = dx / L * wid / 2; quad([W(a0 + nx, v0 + nz), W(a1 + nx, v1 + nz), W(a1 - nx, v1 - nz), W(a0 - nx, v0 - nz)], color, dy); },
    geo() { if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; } };
}
function portSurfaces(port) {
  const base = makeFlat(port), marks = makeFlat(port), A0 = -port.F / 2, A1 = port.F / 2, D = port.D, CONC = '#8f8d86', APH = '#44464b', Y = '#e1b81c', Wh = '#ecebe4';
  base.rect(A0 - 1, A1 + 1, -D, 0, '#7b7a75', .03); base.rect(A0, A1, -26, 0, CONC, .06); /* explanada del cantil */
  base.rect(A0, A1, -D + 10, -26, APH, .06); base.rect(A0, A1, -D, -D + 10, APH, .06); /* patio de maniobras y carril trasero */
  for (const p of port.piers) base.rect(p.a - p.w / 2, p.a + p.w / 2, 0, p.len, '#8a8984', .0); /* las cubiertas llevan su propia losa; esta capa evita huecos en la raiz */
  /* marcas: borde del cantil, carriles, cruces de calles entre pilas, plazas de grua */
  marks.strip(A0, -.9, A1, -.9, .35, Y, .1);
  for (const r of port.rails) { if (r.track) { base.rect(r.a0, r.a1, r.v - 2.2, r.v + 2.2, '#6b645b', .08); marks.strip(r.a0, r.v - .75, r.a1, r.v - .75, .16, '#5c5f64', .12); marks.strip(r.a0, r.v + .75, r.a1, r.v + .75, .16, '#5c5f64', .12); }
    else { marks.strip(r.a0, r.v - .3, r.a1, r.v - .3, .3, '#4a4d52', .12); marks.strip(r.a0, r.v + .3, r.a1, r.v + .3, .3, '#4a4d52', .12); } }
  for (let a = A0 + 4; a < A1 - 8; a += 9) marks.strip(a, -D + 5, a + 4.5, -D + 5, .22, Wh, .11);
  for (const b of port.blocks) { marks.strip(b.a0 - 1, b.v0 + .6, b.a1 + 1, b.v0 + .6, .2, Wh, .11); marks.strip(b.a0 - 1, b.v1 - .6, b.a1 + 1, b.v1 - .6, .2, Wh, .11); }
  for (const c of port.cranes) if (c.kind === 'gantry') for (const s of [-1, 1]) marks.strip(c.a + s * 11, -1.5, c.a + s * 11, -21, .25, Y, .11);
  for (const p of port.piers) { marks.strip(p.a - p.w / 2 + .5, 4, p.a - p.w / 2 + .5, p.len - .5, .25, Y, .1); marks.strip(p.a + p.w / 2 - .5, 4, p.a + p.w / 2 - .5, p.len - .5, .25, Y, .1); }
  /* carretera de acceso (ribbon sobre su rasante) */
  const A = port.access, T = null, g1 = ribbon(A.pts, A.ys, A.width + 1.6, '#8a877f', .06), g2 = ribbon(A.pts, A.ys, A.width, '#4a4c52', .1), g3 = ribbon(A.pts, A.ys, .18, '#d8d2a6', .13);
  return { base: base.geo(), marks: marks.geo(), roads: [g1, g2, g3] };
}
function ribbon(pts, ys, wid, color, dy) {
  const pos = [], cl = [], idx = [], c = new THREE.Color(color);
  for (let k = 0; k < pts.length; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * wid / 2, nz = (b[0] - a[0]) / L * wid / 2;
    pos.push(pts[k][0] + nx, ys[k] + dy, pts[k][1] + nz, pts[k][0] - nx, ys[k] + dy, pts[k][1] - nz); cl.push(c.r, c.g, c.b, c.r, c.g, c.b); if (k) { const i = (k - 1) * 2; idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- cantiles, cubiertas de muelles y rompeolas ---------- */
function quayParts(port) {
  const W = port.W, A0 = -port.F / 2, A1 = port.F / 2, Lq = port.level, out = [], Xf = port.Xf, zc = port.zc, ycen = (-10 + Lq) / 2, hgt = Lq + 10;
  const box = (x0, x1, z0, z1, y0, y1, color, kind = 'plain') => out.push(bx(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, color, kind));
  box(Xf, port.Xg + 7, zc + A0 - 3, zc + A1 + 3, -10, Lq, '#76756f'); box(Xf - .15, Xf + 1, zc + A0 - 3, zc + A1 + 3, Lq - .4, Lq + .35, '#a8a69e'); /* muro y coronacion */
  const xs = Math.min(port.xb, -548); for (const z of [zc + A0, zc + A1]) box(Xf, xs, z - (z < zc ? 3 : -1), z + (z < zc ? 1 : 3), -10, Lq, '#76756f');
  for (const p of port.piers) { const d = p.deck; box(d.x0, d.x1, d.z0, d.z1, Lq - PORT_SPEC.deckT, Lq, '#8a8984'); box(d.x0 - .01, d.x1, d.z0 - .1, d.z0 + .35, Lq, Lq + .28, '#a8a69e'); box(d.x0 - .01, d.x1, d.z1 - .35, d.z1 + .1, Lq, Lq + .28, '#a8a69e'); box(d.x0 - .3, d.x0 + .3, d.z0, d.z1, Lq, Lq + .28, '#a8a69e'); }
  return out;
}
function pileMatrices(port) { const out = [], Lq = port.level; for (const p of port.piers) { const d = p.deck; for (let x = d.x0 + 2; x <= d.x1 - 1; x += 6) for (const z of [d.z0 + .8, (d.z0 + d.z1) / 2, d.z1 - .8]) out.push([x, z]); } return out; }
function fenderBollards(port) {
  const W = port.W, A0 = -port.F / 2, Lq = port.level, fend = [], boll = [], pierLen = port.pierLen;
  for (let a = A0 + 4; a <= port.F / 2 - 2; a += 8) { const near = port.piers.some((p) => Math.abs(a - p.a) < p.w / 2 + 3); if (!near) { const [x, z] = W(a, 0); fend.push([x + .4, Lq - 1.4, z, 0]); } }
  for (let a = A0 + 6; a <= port.F / 2 - 4; a += 14) { const near = port.piers.some((p) => Math.abs(a - p.a) < p.w / 2 + 2); if (!near) { const [x, z] = W(a, 1.6); boll.push([x, Lq, z]); } }
  for (const p of port.piers) for (const sd of [-1, 1]) { for (let v = 8; v <= p.len - 3; v += 9) { const [x, z] = W(p.a + sd * (p.w / 2), v); fend.push([x, Lq - 1.4, z + sd * .35, 1]); } for (let v = 10; v <= p.len - 2; v += 14) { const [x, z] = W(p.a + sd * (p.w / 2 - 1), v); boll.push([x, Lq, z]); } }
  return { fend, boll };
}
function breakwaterGeo(bw, port) {
  const pts = bw.pts, w = bw.width, top = bw.top, pos = [], cl = [], idx = [], c = new THREE.Color();
  const prof = [[-w / 2 - 6, -8, 0], [-w / 2 - 1, top - .8, 1], [-w / 2 + 1.5, top, 2], [w / 2 - 1.5, top, 3], [w / 2 + 1, top - .8, 1], [w / 2 + 6, -8, 0]], cols = ['#6f6d68', '#7c7a74', '#a9a79f', '#a9a79f', '#7c7a74', '#6f6d68'];
  for (let k = 0; k < pts.length; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    prof.forEach(([o, y, ci], i) => { const j = (hash(k * 7 + i * 3 + bw.pts.length) - .5) * (ci === 2 || ci === 3 ? .15 : 1.3); c.set(cols[i]).multiplyScalar(.88 + hash(k * 3 + i) * .2); pos.push(pts[k][0] + nx * (o + (ci === 1 ? j * .5 : 0)), y + (ci === 1 ? j * .4 : 0), pts[k][1] + nz * (o + (ci === 1 ? j * .5 : 0))); cl.push(c.r, c.g, c.b); }); if (k) { const n = prof.length, i0 = (k - 1) * n, i1 = k * n; for (let i = 0; i < n - 1; i++) idx.push(i0 + i, i1 + i, i0 + i + 1, i0 + i + 1, i1 + i, i1 + i + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- gruas ---------- */
function gantryParts(color) { /* local: +z hacia el mar, x a lo largo del cantil; raices en y=0 */
  const P = [], D = '#4b4f55', G = '#9aa0a8', H = 27;
  for (const sx of [-7, 7]) for (const sz of [-8, 8]) { P.push(bx(1.3, H, 1.3, sx, H / 2, sz, color, 'metal')); P.push(bx(2.2, .9, 2.2, sx, .45, sz, D, 'metal')); }
  for (const sz of [-8, 8]) { P.push(bx(15.4, 1.6, 1.3, 0, H + .8, sz, color, 'metal')); P.push(bx(.5, H * .55, .5, 0, H * .33, sz, G, 'metal', 0, 0, .0)); for (const lvl of [9, 18]) P.push(bx(14.4, .5, .5, 0, lvl, sz, G, 'metal')); }
  for (const sx of [-7, 7]) { P.push(bx(1.3, 1.6, 17.3, sx, H + .8, 0, color, 'metal')); for (const lvl of [9, 18]) P.push(bx(.5, .5, 15.4, sx, lvl, 0, G, 'metal')); }
  P.push(bx(5, 3.4, 6, 0, H + 1.6, -3, '#d8dce0', 'plain')); /* sala de maquinas */
  P.push(bx(.8, 9, .8, 0, H + 1.6 + 4.5, 7, color, 'metal')); /* mastil */
  /* pluma: dos cordones y montantes (en reposo, horizontal) */
  const z0 = -14, z1 = 46, mid = (z0 + z1) / 2, Lb = z1 - z0, y1 = H + 3.6, y2 = H + 1.8;
  for (const sx of [-1.4, 1.4]) { P.push(bx(.5, .5, Lb, sx, y1, mid, color, 'metal')); P.push(bx(.5, .5, Lb, sx, y2, mid, color, 'metal')); }
  for (let z = z0 + 3; z < z1; z += 5) { P.push(bx(.25, 1.9, .25, -1.4, (y1 + y2) / 2, z, G, 'metal')); P.push(bx(.25, 1.9, .25, 1.4, (y1 + y2) / 2, z, G, 'metal')); P.push(bx(2.8, .22, .22, 0, y1, z, G, 'metal')); }
  P.push(bx(.28, .28, Math.hypot(39, 7), 0, (H + 10.6 + y1) / 2, 26.5, '#c8ccd0', 'metal', 0, 0, Math.atan2(7, 39)));
  return P;
}
function gantryTrolley(color) { const P = []; P.push(bx(2.6, 1.4, 3.6, 0, 0, 0, '#3a3d44', 'metal'), bx(2.2, 2, 2.4, 0, -1.7, 1.6, '#e0b020', 'plain'), bx(2.2, 1.1, .2, 0, -1.4, 2.8, '#1a2530', 'glass')); for (const sx of [-1, 1]) P.push(bx(.06, 12, .06, sx * .9, -6.5, 0, '#222', 'metal')); P.push(bx(3.2, .35, 12.4 * .5, 0, -12.6, 0, '#4a4d54', 'metal'));
  return P; }
function jibParts(color) { const P = [bx(3.2, 1.6, 3.2, 0, .8, 0, '#4b4f55', 'metal'), cy(1.1, 8, 0, 1.6, 0, color, 'metal', 10)]; P.push(bx(2.4, 2.2, 2.8, 1.6, 9.2, 0, '#d8dce0', 'plain'), bx(.1, 1.2, 2.2, 2.85, 9.4, 0, '#1a2530', 'glass'));
  P.push(bx(.7, .7, 24, 0, 13, 9.5, color, 'metal', 0, 0, .55), bx(.3, 7, .3, 0, 7, 14, '#222', 'metal')); P.push(bx(2.2, 1.4, 2.6, 0, 9.8, -3, '#3a3d44', 'metal')); return P; }
function mobileCraneParts(color) { const P = [bx(3.2, 1.1, 11, 0, 1.3, 0, '#3a3d44', 'metal'), bx(3, 2.4, 3.4, 0, 2.9, 3.8, color, 'plain'), bx(.1, 1, 2.6, 1.55, 3.3, 3.8, '#1a2530', 'glass'), bx(3, 1.6, 4.2, 0, 2.4, -3.6, color, 'metal')];
  for (const sz of [-4, -1.5, 3.4, 5.8]) for (const sx of [-1.6, 1.6]) P.push(solid((() => { const g = new THREE.CylinderGeometry(.62, .62, .55, 10); g.rotateZ(Math.PI / 2); g.translate(sx, .62, sz); return g; })(), '#1b1b1f', 'plain'));
  P.push(bx(.9, .9, 24, 0, 11, -.5, '#e0b020', 'metal', 0, 0, .75), bx(.3, 6, .3, 0, 21, -17, '#222', 'metal')); return P; }

/* ---------- estructuras ---------- */
function structureParts(s, F, pal) {
  const A = mk({ seed: s.id.length * 13 + Math.floor(s.a) }), WALL = F.palette.wall[3] || '#d8d4c8';
  if (s.type === 'tower') { A.box(0, 0, 0, s.w + 3, 4, s.d + 3, '#a9aaa4', 'plain'); A.cyl(0, 4, 0, 2.3, s.h - 10, '#b8b9b2', 'plain', 12, 2.1); A.box(0, s.h - 6, 0, 8.4, 4.4, 8.4, '#14232e', 'glass'); A.box(0, s.h - 1.6, 0, 9.6, .8, 9.6, '#5c5f63', 'plain'); A.cyl(0, s.h - .8, 0, .22, 6, '#c0c3c8', 'metal', 6); A.box(0, s.h + 2.4, 0, .4, .4, .4, '#ff3a2a', 'plain'); }
  else if (s.type === 'harbourmaster') { A.box(0, 0, 0, s.w, 5.2, s.d, WALL, 'win'); A.box(0, 5.2, 0, s.w * .94, 3.6, s.d * .94, WALL, 'win'); A.hip(0, 8.8, 0, s.w * 1.06, 3.4, s.d * 1.1, F.palette.roof[0] || '#6b4a3a'); A.box(s.w * .22, 8.8, 0, 3, 3.2, 3, '#14232e', 'glass'); A.cyl(-s.w * .4, 0, s.d / 2 + 2.5, .12, 14, '#d8dce0', 'metal', 6); A.box(-s.w * .4 + .7, 11.4, s.d / 2 + 2.5, 1.4, .9, .06, F.palette.banner[0], 'plain'); }
  else if (s.type === 'customs') { A.box(0, 0, 0, s.w, 5.2, s.d, WALL, 'win'); A.box(0, 5.2, 0, s.w * 1.04, .6, s.d * 1.1, '#5c5f63', 'plain'); A.box(0, 0, s.d / 2 + 3, s.w * .5, .4, 6, '#6d6a64', 'plain'); for (const sx of [-1, 1]) A.cyl(sx * s.w * .22, 0, s.d / 2 + 5.5, .3, 4.8, '#b8b3a6', 'plain', 8); A.box(0, 4.8, s.d / 2 + 3, s.w * .54, .5, 6.4, F.palette.accent || '#b3262a', 'plain'); }
  else if (s.type === 'gatehouse') { A.box(0, 0, 0, s.w, 3, s.d, '#c9c4b4', 'win'); A.box(0, 3, 0, s.w + 1, .4, s.d + 1, '#4a4d52', 'plain'); }
  return A.parts;
}
function tankParts(t) { const P = [cy(t.r, t.h, 0, 0, 0, '#d8d6cf', 'plain', 20), cy(t.r * 1.012, .5, 0, t.h * .5, 0, '#b8b6ae', 'plain', 20), cy(t.r * .92, 1.4, 0, t.h, 0, '#a9a8a0', 'plain', 20, t.r * .04), bx(.8, t.h, .4, t.r * .98, t.h / 2, 0, '#3a3d44', 'metal'), bx(1.4, .3, 1.4, 0, t.h + 1.45, 0, '#c0c3c8', 'metal')]; const g = new THREE.TorusGeometry(t.r + .5, .22, 4, 20); g.rotateX(Math.PI / 2); g.translate(0, .6, 0); P.push(solid(g, '#8a877f')); return P; }
function siloParts(t) { const P = [cy(t.r, t.h, 0, 0, 0, '#c9c6bd', 'plain', 16)]; const g = new THREE.SphereGeometry(t.r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.translate(0, t.h, 0); P.push(solid(g, '#a8a69e')); P.push(bx(.6, t.h + 3, .6, t.r * .9, (t.h + 3) / 2, 0, '#6d6a64', 'metal')); return P; }
function lighthouseParts(h) { const P = [cy(4.4, 2.4, 0, 0, 0, '#a9a79f', 'plain', 14), cy(2.9, 5, 0, 2.4, 0, '#e8e6df', 'plain', 14, 3.2), cy(2.7, 4, 0, 7.4, 0, '#b3262a', 'plain', 14, 2.9), cy(2.5, 3.4, 0, 11.4, 0, '#e8e6df', 'plain', 14, 2.7)];
  P.push(cy(3.4, .5, 0, 14.6, 0, '#3a3d44', 'metal', 14), cy(1.7, 2.2, 0, 15.1, 0, '#2a3c4a', 'glass', 12), cy(2.2, .4, 0, 17.3, 0, '#3a3d44', 'metal', 12), cy(2.0, 1.9, 0, 17.7, 0, '#b3262a', 'plain', 12, .3)); return P; }

/* ---------- barcos ---------- */
function hullGeo(L, B, up, down, bowK = .82) { const s = new THREE.Shape(), hb = B / 2, z = L / 2, pts = [[-hb, -z], [-hb * .94, -z + 1.2], [-hb, -z + 3], [-hb, z * .22], [-hb * .9, z * .56], [-hb * .55, z * bowK + L * .08], [0, z], [hb * .55, z * bowK + L * .08], [hb * .9, z * .56], [hb, z * .22], [hb, -z + 3], [hb * .94, -z + 1.2], [hb, -z]];
  s.moveTo(pts[0][0], -pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], -pts[i][1]);
  const mkE = (depth, y0, color) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, steps: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return solid(g, color); };
  return { upper: (color) => mkE(up, 0, color), lower: (color) => mkE(down, -down, color) }; }
const HULL = ['#1d2b3a', '#6b1f1f', '#2c3e2f', '#2b2e33', '#3a4a64', '#52575f'], SUPER = '#e8e6df';
export function shipParts(sh, F, pal) {
  const L = sh.length, B = sh.beam, P = [], hc = HULL[sh.seed % HULL.length], ac = pal[sh.color % pal.length], flag = F.palette.banner[0], H = (u, d, k, color = hc, down = d) => { const h = hullGeo(L, B, u, down, k); P.push(h.lower('#7a1f1b'), h.upper(color)); };
  const deck = (y, color = '#6d675d') => P.push(bx(B * .86, .16, L * .8, 0, y, 0, color)), pole = (x, y, z, h) => bx(.12, h, .12, x, y + h / 2, z, '#c0c3c8', 'metal');
  const ensign = (z, y) => P.push(bx(.06, .7, 1.1, 0, y, z, flag, 'plain'));
  switch (sh.model) {
    case 'containership': { H(5.4, 6.4, .8); deck(5.5); const zs = -L / 2 + 17; P.push(bx(B * .72, 13, 13, 0, 5.5 + 6.5, zs, SUPER), bx(B * .74, 2.4, 11, 0, 5.5 + 9, zs, '#1a2530', 'glass'), bx(B * .78, 1.2, 4, 0, 5.5 + 13.4, zs + 4, '#1a2530', 'glass'), cy(2.4, 6, 0, 5.5 + 13, zs - 3, ac, 'plain', 8), pole(0, 5.5 + 13, zs + 3, 7));
      const bays = Math.floor((L - 56) / 12.4); for (let i = 0; i < bays; i++) { const z = -L / 2 + 30 + 6.2 + i * 12.4, t = 2 + Math.floor(hash(sh.seed + i) * 3); for (let k = 0; k < t; k++) P.push(bx(B * .8, 2.45, 12.1, 0, 5.5 + 1.3 + k * 2.6, z, pal[(sh.seed + i * 2 + k * 3) % pal.length])); }
      P.push(bx(2.4, 3.2, 8, 0, 5.5 + 1.6, L / 2 - 8, '#6d675d'), pole(0, 8.7, L / 2 - 4, 8)); ensign(-L / 2 + 2, 5.5 + 3); break; }
    case 'cargo': { H(4.6, 5.4, .78); deck(4.7); const zs = -L / 2 + 13; P.push(bx(B * .66, 9.5, 11, 0, 4.7 + 4.75, zs, SUPER), bx(B * .68, 2, 9, 0, 4.7 + 6.2, zs, '#1a2530', 'glass'), cy(1.7, 4.4, 0, 4.7 + 9.5, zs - 3, ac, 'plain', 8)); for (let i = 0; i < 4; i++) P.push(bx(B * .62, 1.1, 10.2, 0, 4.8 + .55, -L / 2 + 28 + i * 13.5, i % 2 ? '#6e7a68' : '#7a6e58'));
      for (const z of [-L / 2 + 36, L / 2 - 26]) { P.push(bx(.6, 12, .6, 0, 4.7 + 6, z, '#c0c3c8', 'metal'), bx(.35, .35, 15, B * .3, 4.7 + 12, z + 6, '#c0c3c8', 'metal', 0, 0, .35)); } P.push(bx(B * .45, 2.2, 7, 0, 4.7 + 1.1, L / 2 - 9, '#6d675d')); ensign(-L / 2 + 1.5, 4.7 + 3); break; }
    case 'tanker': { H(3.8, 7, .85, '#2b2e33'); deck(3.9, '#7b7467'); const zs = -L / 2 + 11; P.push(bx(B * .6, 10, 10, 0, 3.9 + 5, zs, SUPER), bx(B * .62, 1.8, 8, 0, 3.9 + 6.5, zs, '#1a2530', 'glass'), cy(1.6, 3.6, 0, 3.9 + 10, zs - 2.5, ac, 'plain', 8));
      for (let i = 0; i < 6; i++) P.push(bx(1.8, .5, 5, 0, 3.9 + .5, -L / 2 + 26 + i * 8.5, '#3a3d44', 'metal')); P.push(bx(.5, .6, L * .66, 0, 3.9 + .9, 2, '#c8461c', 'metal'), bx(B * .6, .35, 1.2, 0, 3.9 + .5, 0, '#c8461c', 'metal'), bx(B * .5, 2.2, 5, 0, 3.9 + 1.1, L / 2 - 6, '#6d675d')); ensign(-L / 2 + 1.5, 3.9 + 3); break; }
    case 'tug': { H(2.2, 2.6, .8, ac); deck(2.3, '#3a3d44'); P.push(bx(B * .72, 3.2, 6.4, 0, 2.3 + 1.6, -L * .06, SUPER), bx(B * .74, 1, 5.6, 0, 2.3 + 2.2, -L * .06, '#1a2530', 'glass'), bx(B * .5, 1.8, 3, 0, 2.3 + 4.1, -L * .06, SUPER), cy(.8, 2.6, 0, 2.3 + 3.2, -L * .22, '#222', 'plain', 8), bx(B * 1.05, .5, L * .9, 0, 1.2, 0, '#15151a', 'plain')); break; }
    case 'fishing': { H(2.4, 2.4, .78, ac); deck(2.5, '#5c564c'); P.push(bx(B * .6, 2.8, 5, 0, 2.5 + 1.4, L * .16, SUPER), bx(B * .62, .8, 4.2, 0, 2.5 + 1.9, L * .16, '#1a2530', 'glass'), bx(.2, 7, .2, 0, 2.5 + 3.5, -L * .12, '#4a4034', 'wood'), bx(.14, .14, 9, 0, 2.5 + 5.5, -L * .12 - 3, '#4a4034', 'wood', 0, 0, .4), bx(B * .7, .3, L * .5, 0, 2.5 + .2, -L * .22, '#c0b080')); ensign(-L / 2 + 1.2, 2.5 + 2); break; }
    case 'junk': { H(2.6, 2.2, .72, '#5b3a22'); deck(2.7, '#8a6a42'); P.push(bx(B * .8, 2.4, 5.5, 0, 2.7 + 1.2, -L / 2 + 3.2, '#6b4426'), bx(B * .8, .3, 6, 0, 2.7 + 2.5, -L / 2 + 3.2, '#3a2412')); for (const [z, h] of [[-L * .16, 11], [L * .2, 9]]) { P.push(bx(.28, h, .28, 0, 2.7 + h / 2, z, '#4a3322', 'wood')); const sc = sh.seed % 2 ? '#b3262a' : '#c9a04a'; P.push(bx(.08, h * .78, 5.4, 0, 2.7 + h * .48, z - 2.8, sc, 'plain', 0, 0, 0)); for (let k = 1; k < 5; k++) P.push(bx(.12, .1, 5.5, 0, 2.7 + k * h * .15, z - 2.8, '#3a2412', 'wood')); } ensign(-L / 2 + .5, 2.7 + 4.5); break; }
    case 'sampan': { H(.9, .8, .7, '#7a5a38'); P.push(solid((() => { const g = new THREE.CylinderGeometry(B * .5, B * .5, L * .4, 8, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2 * 0); g.rotateX(Math.PI / 2); g.translate(0, .9, -L * .08); return g; })(), '#8a6a42')); break; }
    case 'sailboat': { H(.9, 1.1, .8, '#e8e6df'); deck(1, '#b09a72'); P.push(bx(B * .5, .6, 3, 0, 1.3, -.4, SUPER), bx(.09, 11, .09, 0, 1 + 5.5, L * .08, '#c0c3c8', 'metal')); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.6, L * .08 - .2, 0, 10.5, L * .08 - .2, 0, 1.6, -L * .38, 0, 1.6, L * .08 + .2, 0, 10.2, L * .08 + .25, 0, 1.6, L * .42], 3)); sg.computeVertexNormals(); P.push(solid(sg, '#f3efe4')); break; }
    default: { H(1.2, 1, .8, ac); deck(1.2, '#8a8478'); P.push(bx(B * .6, 1.5, L * .4, 0, 1.2 + .75, -L * .1, SUPER), bx(B * .62, .5, L * .3, 0, 1.2 + 1.1, -L * .1, '#1a2530', 'glass')); }
  }
  return P;
}

/* ---------- ensamblado ---------- */
export function buildPortGroup(viewer, w) {
  const port = w.port, F = FACTIONS[w.faction], grp = new THREE.Group(), pal = port.palette, Lq = port.level, W = port.W, st = { tris: 0, meshes: 0, draws: 0 }, animated = { cranes: [], ships: [], boats: [], buoys: [], beams: [], blink: [] }, lightMeshes = [];
  grp.name = 'port';
  const surfMat = (po) => new SM({ vertexColors: true, roughness: .93, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: po, polygonOffsetUnits: po });
  const mBase = surfMat(-3), mMarks = surfMat(-7), mRoad = surfMat(-5); mMarks.roughness = .7;
  const addMesh = (geo, mat, name, shadow = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.name = 'port:' + name; m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); st.tris += trisOf(geo); st.meshes++; return m; };
  const S = portSurfaces(port); if (S.base) addMesh(S.base, mBase, 'base', false); if (S.marks) addMesh(S.marks, mMarks, 'marks', false); for (const g of S.roads) addMesh(g, mRoad, 'road', false);
  /* estaticos fundidos por kind */
  const parts = [], bulbs = []; /* bulbs: [x,y,z,color,size] luces estaticas */
  parts.push(...quayParts(port));
  for (const s of port.structures) parts.push(...xf(structureParts(s, F, pal), mat4(s.x, Lq, s.z, s.rot)));
  for (const t of port.tanks) { parts.push(...xf(tankParts(t), mat4(t.x, Lq, t.z, 0))); bulbs.push([t.x, Lq + t.h + 1.9, t.z, '#ff3a2a', .5]); }
  if (port.bund) { const b = port.bund, ring = (a0, a1, v0, v1) => { const p0 = W(a0, v0), p1 = W(a1, v1); parts.push(bx(Math.abs(p1[0] - p0[0]) + .8, 1.0, Math.abs(p1[1] - p0[1]) + .8, (p0[0] + p1[0]) / 2, Lq + .5, (p0[1] + p1[1]) / 2, '#8a877f')); }; ring(b.a0, b.a1, b.v0, b.v0 + .8); ring(b.a0, b.a1, b.v1 - .8, b.v1); ring(b.a0, b.a0 + .8, b.v0, b.v1); ring(b.a1 - .8, b.a1, b.v0, b.v1); }
  for (const t of port.silos) parts.push(...xf(siloParts(t), mat4(t.x, Lq, t.z, 0)));
  if (port.silos.length) { const a = port.silos, p0 = W(a[0].a, a[0].v + 9), p1 = W(a[a.length - 1].a, a[0].v + 9); parts.push(bx(Math.abs(p1[0] - p0[0]) + 3, 2.4, Math.abs(p1[1] - p0[1]) + 3, (p0[0] + p1[0]) / 2, Lq + 25, (p0[1] + p1[1]) / 2, '#9a978f', 'metal')); }
  for (const m of port.mobileCranes) parts.push(...xf(mobileCraneParts(pal[1]), mat4(m.x, Lq, m.z, m.heading)));
  for (const t of port.trucks) { const M = mat4(t.x, Lq, t.z, t.heading), tr = [bx(2.5, 2.6, 2.4, 0, 1.9, 3.8, pal[t.col % pal.length], 'plain'), bx(.1, 1, 2.1, 1.27, 2.5, 4.4, '#1a2530', 'glass'), bx(2.5, .5, 11, 0, .9, -2, '#3a3d44', 'metal')]; if (t.load) tr.push(bx(2.44, 2.6, 12, 0, 2.5, -2.2, pal[(t.col + 2) % pal.length], 'plain')); for (const z of [3.6, -3, -5.6]) for (const sx of [-1.1, 1.1]) tr.push(solid((() => { const g = new THREE.CylinderGeometry(.5, .5, .4, 8); g.rotateZ(Math.PI / 2); g.translate(sx, .5, z); return g; })(), '#1b1b1f')); parts.push(...xf(tr, M)); }
  for (const wg of port.wagons) { const M = mat4(wg.x, Lq, wg.z, Math.PI / 2), tr = [bx(2.9, .5, wg.len, 0, 1.1, 0, '#3a3d44', 'metal'), bx(2.6, .5, wg.len - 1.5, 0, .75, 0, '#2a2c30', 'metal')]; for (const z of [-5, 5]) for (const sx of [-1, 1]) tr.push(bx(.2, .9, .9, sx * 1.05, .55, z, '#1b1b1f')); if (wg.load) tr.push(bx(2.44, 2.6, 12.2, 0, 2.6, 0, pal[wg.col % pal.length], 'plain')); parts.push(...xf(tr, M)); }
  /* valla trasera/laterales */
  const posts = []; for (const [p0, p1] of port.fence) { const A = W(p0[0], p0[1]), B2 = W(p1[0], p1[1]), L = Math.hypot(B2[0] - A[0], B2[1] - A[1]), n = Math.max(1, Math.round(L / 6)); for (let i = 0; i <= n; i++) posts.push([A[0] + (B2[0] - A[0]) * i / n, Lq, A[1] + (B2[1] - A[1]) * i / n]); for (const hy of [.6, 1.4, 2.2]) { const g = new THREE.BoxGeometry(Math.abs(B2[0] - A[0]) + .06, .06, Math.abs(B2[1] - A[1]) + .06); g.translate((A[0] + B2[0]) / 2, Lq + hy, (A[1] + B2[1]) / 2); parts.push(solid(g, '#8d9298', 'metal')); } }
  /* rompeolas: malla propia + bloques de escollera instanciados + faro, balizas */
  for (const bw of port.breakwaters) addMesh(breakwaterGeo(bw, port), new SM({ vertexColors: true, roughness: 1 }), bw.id, true, true);
  const rocks = []; for (const bw of port.breakwaters) for (let k = 2; k < bw.pts.length - 1; k++) { const a = bw.pts[k - 1], b = bw.pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (const sd of [-1, 1]) { const o = sd * (bw.width / 2 + 1.2 + hash(k + sd) * 2.2); rocks.push([bw.pts[k][0] + nx * o, bw.top - .6 - hash(k * 3 + sd) * 1.2, bw.pts[k][1] + nz * o, hash(k * 5 + sd) * 6, 1.5 + hash(k * 7 + sd) * 1.4]); } }
  const lh = port.lighthouse; parts.push(...xf(lighthouseParts(lh), mat4(lh.x, lh.y, lh.z, 0)));
  for (const b of port.beacons) { parts.push(bx(.5, 4.2, .5, b.x, b.y + 2.1, b.z, b.color === 'red' ? '#b3262a' : '#2f7a46'), bx(1.2, .5, 1.2, b.x, b.y + 4.4, b.z, '#2a2c30', 'metal')); }
  /* luces: [x,y,z,hex,size]. De dia se atenuan; de noche brillan (sin luces dinamicas) */
  const cranesLights = (c) => c.kind === 'gantry' ? [[-7, 28.6, -8], [7, 28.6, -8], [-7, 28.6, 8], [7, 28.6, 8], [0, 34, -14], [0, 34.8, 46], [0, 41, 7]] : [[0, 22, 9.5], [0, 12, 0]];
  for (const s of port.structures) if (s.type === 'tower') bulbs.push([s.x, Lq + s.h - 3.4, s.z, '#ffd9a0', 2.2], [s.x, Lq + s.h + 2.6, s.z, '#ff3a2a', .5]);
  bulbs.push([lh.x, lh.y + 16.7, lh.z, '#fff2c2', 1.5]); for (const b of port.beacons) bulbs.push([b.x, b.y + 4.9, b.z, b.color === 'red' ? '#ff3a2a' : '#35e070', .9]);
  for (const p of port.piers) bulbs.push([W(p.a, p.len)[0] - .2, Lq + 2.4, W(p.a, p.len)[1], '#ff3a2a', .5]);
  /* materiales por kind */
  const by = {}; for (const p of parts) (by[p.kind] || (by[p.kind] = [])).push(ni(p.geo));
  for (const k of Object.keys(by)) { const g = mergeGeometries(by[k], false); if (g) addMesh(g, viewer.mats[k] || viewer.mats.plain, 'static_' + k); }
  /* instanciados */
  const IM = (geo, mat, list, setM, shadow = true, name) => { const im = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(); list.forEach((p, i) => { setM(M, p, i); im.setMatrixAt(i, M); }); im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; im.name = 'port:' + name; grp.add(im); st.tris += trisOf(geo) * list.length; st.meshes++; return im; };
  { const cl = port.containers; if (cl.length) { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); const im = IM(g, new SM({ roughness: .55, metalness: .35 }), cl, (M, c) => { M.compose(new THREE.Vector3(c[0], c[2], c[1]), new THREE.Quaternion(), new THREE.Vector3(PORT_SPEC.boxW, PORT_SPEC.boxH * .985, c[3] * .985)); }, true, 'containers'); const cc = new THREE.Color(); cl.forEach((c, i) => { cc.set(pal[c[4] % pal.length]).multiplyScalar(.82 + hash(i) * .3); im.setColorAt(i, cc); }); } }
  { const pl = pileMatrices(port), hp = Lq - PORT_SPEC.deckT + 6.5; if (pl.length) IM(new THREE.CylinderGeometry(.34, .38, hp, 6).translate(0, hp / 2, 0), new SM({ color: '#4a4034', roughness: .9 }), pl, (M, p) => { M.makeTranslation(p[0], -6.5, p[1]); }, false, 'piles'); }
  { const fb = fenderBollards(port); if (fb.fend.length) IM(new THREE.CylinderGeometry(.42, .42, .9, 8), new SM({ color: '#16161a', roughness: .95 }), fb.fend, (M, p) => { M.makeTranslation(p[0], p[1], p[2]); }, false, 'fenders'); if (fb.boll.length) IM(new THREE.CylinderGeometry(.3, .4, .55, 8).translate(0, .27, 0), new SM({ color: '#2a2c30', roughness: .6, metalness: .6 }), fb.boll, (M, p) => { M.makeTranslation(p[0], p[1], p[2]); }, false, 'bollards'); }
  if (posts.length) IM(new THREE.BoxGeometry(.12, 2.4, .12).translate(0, 1.2, 0), new SM({ color: '#6d7278', roughness: .8, metalness: .3 }), posts, (M, p) => { M.makeTranslation(p[0], p[1], p[2]); }, false, 'fence_posts');
  if (rocks.length) IM(new THREE.BoxGeometry(1, 1, 1), new SM({ color: '#8a8780', roughness: 1 }), rocks, (M, p) => { M.compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(p[3] * .3, p[3], p[3] * .17)), new THREE.Vector3(p[4], p[4] * .9, p[4])); }, true, 'armor');
  { const sl = []; for (const r of port.rails) if (r.track) for (let a = r.a0; a <= r.a1; a += 1.0) sl.push([W(a, r.v)[0], Lq + .1, W(a, r.v)[1]]); if (sl.length) IM(new THREE.BoxGeometry(3, .14, .26), new SM({ color: '#4a3c2e', roughness: 1 }), sl, (M, p) => { M.makeTranslation(p[0], p[1], p[2]); }, false, 'sleepers'); }
  /* boyas (instanciadas, animadas) */
  const buoys = port.buoys.concat(port.ships.filter((s) => s.slot === 'outer').map((s) => ({ x: s.x + Math.sin(s.heading) * (s.length / 2 + 7), z: s.z + Math.cos(s.heading) * (s.length / 2 + 7), color: 'yellow', kind: 'moor' })));
  const bGeo = mergeGeometries([paintG(ni(new THREE.CylinderGeometry(.9, 1.1, 1.4, 8).translate(0, .6, 0)), '#ffffff'), paintG(ni(new THREE.ConeGeometry(.5, 1.6, 8).translate(0, 2.1, 0)), '#ffffff'), paintG(ni(new THREE.BoxGeometry(.12, 1.6, .12).translate(0, 3.4, 0)), '#444')], false);
  const bm = new THREE.InstancedMesh(bGeo, new SM({ vertexColors: true, roughness: .6 }), buoys.length), bc = new THREE.Color(); buoys.forEach((b, i) => { bc.set(b.color === 'red' ? '#c8261c' : b.color === 'green' ? '#1f9a46' : '#e0b020'); bm.setColorAt(i, bc); }); bm.castShadow = false; bm.frustumCulled = false; bm.name = 'port:buoys'; grp.add(bm); st.tris += trisOf(bGeo) * buoys.length; st.meshes++;
  const bulbsB = buoys.filter((b) => b.kind === 'channel').map((b) => [b.x, 4.4, b.z, b.color === 'red' ? '#ff3a2a' : '#35e070', .6]); bulbs.push(...bulbsB);
  /* luces estaticas fundidas */
  const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const bulbGeo = (list) => { const gs = list.map(([x, y, z, hex, s]) => paintG(ni(new THREE.BoxGeometry(s * .5, s * .5, s * .5).translate(x, y, z)), hex)); return gs.length ? mergeGeometries(gs, false) : null; };
  { const g = bulbGeo(bulbs); if (g) { const m = addMesh(g, lightMat, 'lights', false, false); m.frustumCulled = false; } }
  /* grupos animados */
  const waterY = 0, objGroups = [];
  const mkGroup = (parts2, matKind, x, y, z, rot, name, lights = []) => { const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = rot; gr.name = 'port:' + name; const by2 = {}; for (const p of parts2) (by2[p.kind] || (by2[p.kind] = [])).push(ni(p.geo)); for (const k of Object.keys(by2)) { const g = mergeGeometries(by2[k], false); if (!g) continue; const m = new THREE.Mesh(g, viewer.mats[matKind || k] || viewer.mats.plain); m.castShadow = true; m.receiveShadow = true; gr.add(m); st.tris += trisOf(g); st.meshes++; }
    if (lights.length) { const g = bulbGeo(lights); const m = new THREE.Mesh(g, lightMat); m.frustumCulled = false; gr.add(m); st.tris += trisOf(g); } grp.add(gr); return gr; };
  for (const c of port.cranes) { const lights = cranesLights(c).map(([x, y, z]) => [x, y, z, '#ffe9b0', 1.2]); if (c.kind === 'gantry') { const gr = mkGroup(gantryParts(c.color), 'metal', c.x, Lq, c.z, c.heading, c.id, lights), tr = new THREE.Group(); tr.name = 'trolley'; tr.position.set(0, 30.8, 20); const by3 = {}; for (const p of gantryTrolley(c.color)) (by3[p.kind] || (by3[p.kind] = [])).push(ni(p.geo)); for (const k of Object.keys(by3)) { const g = mergeGeometries(by3[k], false); const m = new THREE.Mesh(g, viewer.mats[k] || viewer.mats.plain); m.castShadow = true; tr.add(m); st.tris += trisOf(g); st.meshes++; } gr.add(tr); animated.cranes.push({ g: gr, tr, c, a0: c.a, kind: 'gantry' }); }
    else { const gr = mkGroup(jibParts(c.color), 'metal', c.x, Lq, c.z, c.heading, c.id, lights); animated.cranes.push({ g: gr, c, kind: 'jib', yaw0: c.heading }); } }
  const flagCol = F.palette.banner[0];
  const shipLights = (sh) => { const L = sh.length, top = sh.model === 'containership' ? 19 : sh.model === 'cargo' ? 15 : sh.model === 'tanker' ? 15 : 6; return [[0, top, -L / 2 + 12, '#fff6dc', .6], [-sh.beam / 2 + .3, 3.2, 0, '#ff3a2a', .4], [sh.beam / 2 - .3, 3.2, 0, '#35e070', .4]]; };
  for (const sh of port.ships) { const gr = mkGroup(shipParts(sh, F, pal), 'metal', sh.x, waterY, sh.z, sh.heading, sh.id, shipLights(sh)); animated.ships.push({ g: gr, s: sh }); }
  for (const bt of port.boats) { const gr = mkGroup(shipParts(bt, F, pal), 'metal', bt.x, waterY, bt.z, bt.heading, bt.id, []); animated.boats.push({ g: gr, s: bt }); }
  /* faro: haz giratorio (solo noche) */
  const beamGeo = new THREE.ConeGeometry(7, 90, 12, 1, true); beamGeo.rotateX(-Math.PI / 2); beamGeo.translate(0, 0, 45);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2c2', transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), beam = new THREE.Group(); beam.position.set(lh.x, lh.y + 16.7, lh.z); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(beamGeo, beamMat); m.rotation.y = s; m.frustumCulled = false; beam.add(m); } beam.visible = false; beam.name = 'port:beam'; grp.add(beam);
  const lightColors = lightMat; let night = 0;
  const api = { group: grp, tris: () => st.tris, stats: st, animated, beam,
    set(win) { const k = Math.max(0, Math.min(1, (win - .1) / .6)); night = k; lightMat.color.setScalar(.28 + .72 * k); beam.visible = k > .3; beamMat.opacity = .16 * k; },
    /* solo escritorio: grua portico (carrera + carro), cabria, cabeceo de barcos y boyas, haz del faro */
    update(dt, t) {
      for (const a of animated.cranes) { if (a.kind === 'gantry') { const c = a.c, lo = c.rail[0], hi = c.rail[1], span = Math.min(10, (hi - lo) / 6), aa = Math.max(lo, Math.min(hi, a.a0 + Math.sin(t * .05 + c.phase) * span)), [x, z] = W(aa, c.v); a.g.position.x = x; a.g.position.z = z; a.tr.position.z = 22 + Math.sin(t * .13 + c.phase * 2) * 14; a.tr.position.y = 30.8; }
        else a.g.rotation.y = a.yaw0 + Math.sin(t * .08 + a.c.phase) * .6; }
      for (const o of animated.ships.concat(animated.boats)) { const s = o.s, k = s.model.length > 6 ? 1 : 1.6; o.g.position.y = Math.sin(t * .8 + s.bob) * .1 * k; o.g.rotation.z = Math.sin(t * .6 + s.bob) * .012 * k; o.g.rotation.x = Math.sin(t * .45 + s.bob * 1.3) * .008 * k; }
      bm.rotation.z = 0; if (night > .3) beam.rotation.y = t * .9;
    } };
  /* boyas: cabeceo suave mediante matrices (por frame solo cada 3er cuadro) */
  api.buoyUpdate = (t) => { const M = new THREE.Matrix4(); buoys.forEach((b, i) => { M.makeTranslation(b.x, Math.sin(t * .9 + i * 1.7) * .12 - .05, b.z); bm.setMatrixAt(i, M); }); bm.instanceMatrix.needsUpdate = true; }; api.buoyUpdate(0);
  { let q = 0; const u0 = api.update; api.update = (dt, t) => { u0(dt, t); if ((q = (q + 1) % 3) === 0) api.buoyUpdate(t); }; }
  api.update(0, 0); api.set(0);
  port.render = { tris: Math.round(st.tris), meshes: st.meshes };
  Object.defineProperty(port, 'render', { enumerable: false, writable: true });
  return api;
}
