/* Pulido 52 · Geometria de parques, plazas y fuentes (procedural, sin texturas externas).
   buildPark(park, heightAt, opts) -> { buckets:{ground,stone,foliage,water,spray: BufferGeometry|null}, tris }
   buildParksGroup(viewer, world) -> { group, update(t), api }
   islandDecor(kind, rng) -> { parts:[{geo,bucket}], radius }  (centros de rotonda: fuente/monumento centrado en el origen, y=0; para roundabout*.js)
   Marco local del parque: +z = calle; todo se transforma a mundo al emitir. Los triangulos se orientan solos (hacia fuera del centro del primitivo o hacia arriba). */
import * as THREE from 'three';
import { SM } from './mat.js';
import { stream } from './rng.js';
import { parkToWorld } from './parks.js';

const TAU = Math.PI * 2, cc = new THREE.Color(), CCACHE = new Map();
const rgb = (hex) => { let v = CCACHE.get(hex); if (!v) { cc.set(hex); CCACHE.set(hex, v = [cc.r, cc.g, cc.b]); } return v; };
const hsh = (a, b = 0, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const BUCKETS = ['ground', 'stone', 'foliage', 'water', 'spray'];

class PB {
  constructor(park, hAt, o = {}) { this.p = park; this.hAt = hAt; this.lite = !!o.lite; this.flat = !!o.flat; this.c = park ? Math.cos(park.rotation) : 1; this.s = park ? Math.sin(park.rotation) : 0; this.B = {}; for (const k of BUCKETS) this.B[k] = { P: [], N: [], C: [] }; this.lo = !!o.lite || !!(park && park.kind === 'pocket'); this.step = o.lite ? 6 : this.lo ? 4.6 : park && park.kind === 'large' ? 4.2 : 3.5; this.tris = 0; }
  W(lx, lz) { return this.flat ? [lx, lz] : [this.p.x + lx * this.c + lz * this.s, this.p.z - lx * this.s + lz * this.c]; }
  H(lx, lz) { if (this.flat) return 0; const [x, z] = this.W(lx, lz); return this.hAt(x, z); }
  V(lx, y, lz) { const [x, z] = this.W(lx, lz); return [x, y, z]; }
  tri(a, b, c, col, bk, ctr) {
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const L = Math.hypot(nx, ny, nz); if (L < 1e-9) return; nx /= L; ny /= L; nz /= L;
    let flip = false; if (ctr === 'up') flip = ny < 0; else if (ctr) { const cx = (a[0] + b[0] + c[0]) / 3 - ctr[0], cy = (a[1] + b[1] + c[1]) / 3 - ctr[1], cz = (a[2] + b[2] + c[2]) / 3 - ctr[2]; flip = nx * cx + ny * cy + nz * cz < 0; }
    if (flip) { [b, c] = [c, b]; nx = -nx; ny = -ny; nz = -nz; } if (ctr === 'up') { nx = 0; ny = 1; nz = 0; }
    const k = this.B[bk], q = rgb(col); k.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) { k.N.push(nx, ny, nz); k.C.push(q[0], q[1], q[2]); } this.tris++; }
  quad(a, b, c, d, col, bk, ctr) { this.tri(a, b, c, col, bk, ctr); this.tri(a, c, d, col, bk, ctr); }
  /* caja: (lx,lz) centro, y0 base absoluta, ry giro local */
  box(lx, y0, lz, w, h, d, ry, col, bk = 'stone') { const c = Math.cos(ry), s = Math.sin(ry), hw = w / 2, hd = d / 2, B = [], T = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const ox = sx * hw, oz = sz * hd, x = lx + ox * c + oz * s, z = lz - ox * s + oz * c; B.push(this.V(x, y0, z)); T.push(this.V(x, y0 + h, z)); }
    const ctr = this.V(lx, y0 + h / 2, lz); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(B[i], B[j], T[j], T[i], col, bk, ctr); } this.quad(T[0], T[1], T[2], T[3], col, bk, ctr); }
  /* tronco de cono entre dos puntos locales (x,y,z): jets, postes, columnas, barandillas */
  strut(a, b, r0, r1, seg, col, bk = 'stone', caps = true, inward = false) { if (this.lo && seg > 6) seg = Math.ceil(seg * .6); const A = this.V(a[0], a[1], a[2]), Bv = this.V(b[0], b[1], b[2]); let ax = Bv[0] - A[0], ay = Bv[1] - A[1], az = Bv[2] - A[2]; const L = Math.hypot(ax, ay, az) || 1; ax /= L; ay /= L; az /= L;
    let ux, uy, uz; if (Math.abs(ay) < .9) { ux = -az; uy = 0; uz = ax; } else { ux = 1; uy = 0; uz = 0; } const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul; const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
    const ring = (P, r) => { const o = []; for (let i = 0; i < seg; i++) { const t = i / seg * TAU, cs = Math.cos(t) * r, sn = Math.sin(t) * r; o.push([P[0] + ux * cs + vx * sn, P[1] + uy * cs + vy * sn, P[2] + uz * cs + vz * sn]); } return o; };
    const R0 = ring(A, r0), R1 = ring(Bv, r1), ctr = [(A[0] + Bv[0]) / 2, (A[1] + Bv[1]) / 2, (A[2] + Bv[2]) / 2], cf = inward ? null : ctr;
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; if (inward) { const q = [R0[i], R0[j], R1[j], R1[i]], n0 = this.B[bk].P.length; this.quad(q[0], q[1], q[2], q[3], col, bk, ctr); this.flipLast(bk, n0); } else this.quad(R0[i], R0[j], R1[j], R1[i], col, bk, cf);
      if (caps && r1 > 0 && !inward) this.tri(Bv, R1[i], R1[j], col, bk, ctr); } }
  flipLast(bk, n0) { const k = this.B[bk]; for (let i = n0; i < k.P.length; i += 9) { for (let q = 0; q < 3; q++) { const t = k.P[i + 3 + q]; k.P[i + 3 + q] = k.P[i + 6 + q]; k.P[i + 6 + q] = t; } } for (let i = n0; i < k.N.length; i++) k.N[i] = -k.N[i]; }
  cyl(lx, y0, lz, r0, r1, h, seg, col, bk = 'stone', o = {}) { this.strut([lx, y0, lz], [lx, y0 + h, lz], r0, r1, seg, col, bk, o.caps !== false, !!o.inward); }
  /* disco plano horizontal (agua, hojas de loto): sube a y */
  disc(lx, y, lz, r, seg, col, bk = 'water', rx = r, rz = r, rot = 0) { if (this.lo && seg > 12) seg = 12; const c = Math.cos(rot), s = Math.sin(rot), P = (t) => this.V(lx + Math.cos(t) * rx * c + Math.sin(t) * rz * s, y, lz - Math.cos(t) * rx * s + Math.sin(t) * rz * c), C0 = this.V(lx, y, lz); for (let i = 0; i < seg; i++) this.tri(C0, P(i / seg * TAU), P((i + 1) / seg * TAU), col, bk, 'up'); }
  sph(lx, cy, lz, rx, ry, rz, seg, rings, col, bk = 'foliage') { if (this.lo) { seg = Math.min(seg, 6); rings = Math.min(rings, 3); } const P = (i, j) => { const th = i / seg * TAU, ph = j / rings * Math.PI, sp = Math.sin(ph); return this.V(lx + Math.cos(th) * sp * rx, cy + Math.cos(ph) * ry, lz + Math.sin(th) * sp * rz); }, ctr = this.V(lx, cy, lz);
    for (let i = 0; i < seg; i++) for (let j = 0; j < rings; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); if (j === 0) this.tri(a, c, d, col, bk, ctr); else if (j === rings - 1) this.tri(a, b, c, col, bk, ctr); else this.quad(a, b, c, d, col, bk, ctr); } }
  /* roca irregular: icosaedro subdividido una vez con desplazamiento determinista */
  rock(lx, lz, s, kind, yb) { const q = (1 + Math.sqrt(5)) / 2, vs = [[-1, q, 0], [1, q, 0], [-1, -q, 0], [1, -q, 0], [0, -1, q], [0, 1, q], [0, -1, -q], [0, 1, -q], [q, 0, -1], [q, 0, 1], [-q, 0, -1], [-q, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((x) => x / l); });
    const fs = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const sx = kind === 'taihu' ? .7 : kind === 'zen' ? 1.15 : 1, sy = kind === 'taihu' ? 2.1 : kind === 'zen' ? .75 : .72, sz = kind === 'taihu' ? .62 : kind === 'zen' ? .9 : .95, rot = hsh(lx, lz) * TAU, cr = Math.cos(rot), sr = Math.sin(rot), tone = kind === 'taihu' ? ['#8a8f8c', '#a7aba6', '#767c7a'] : kind === 'zen' ? ['#5f625f', '#4c504e', '#74766f'] : ['#8b8a82', '#6f6e68', '#9a978c'];
    const pt = (v, i) => { const d = 1 + (hsh(Math.round(v[0] * 9) + lx, Math.round(v[1] * 9), Math.round(v[2] * 9) + lz) - .5) * (kind === 'taihu' ? .85 : .5), x = v[0] * d * sx * s, y = v[1] * d * sy * s, z = v[2] * d * sz * s; return this.V(lx + x * cr + z * sr, yb + s * sy * .62 + y, lz - x * sr + z * cr); };
    const ctr = this.V(lx, yb + s * sy * .5, lz), mid = (a, b) => { const m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], l = Math.hypot(...m); return m.map((x) => x / l); };
    let n = 0; for (const [a, b, c] of fs) { const A = vs[a], B = vs[b], C = vs[c]; if (this.lo || s < .75) { this.tri(pt(A), pt(B), pt(C), tone[n++ % 3], 'stone', ctr); continue; } const AB = mid(A, B), BC = mid(B, C), CA = mid(C, A); for (const t of [[A, AB, CA], [AB, B, BC], [CA, BC, C], [AB, BC, CA]]) this.tri(pt(t[0]), pt(t[1]), pt(t[2]), tone[n++ % 3], 'stone', ctr); } }
  /* ---- suelo que sigue el terreno ---- */
  patch(sh, cx, cz, hw, hd, rot, col, dy, bk = 'ground') { const c = Math.cos(rot), s = Math.sin(rot), st = this.step, P = (u, v) => { const x = cx + u * c + v * s, z = cz - u * s + v * c, w = this.W(x, z); return [w[0], this.H(x, z) + dy, w[1]]; };
    if (sh === 'rect') { const nx = Math.max(1, Math.ceil(hw * 2 / st)), nz = Math.max(1, Math.ceil(hd * 2 / st)), g = []; for (let j = 0; j <= nz; j++) { g.push([]); for (let i = 0; i <= nx; i++) g[j].push(P((i / nx * 2 - 1) * hw, (j / nz * 2 - 1) * hd)); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) this.quad(g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i], col, bk, 'up'); return; }
    const rings = Math.max(1, Math.ceil(Math.max(hw, hd) / st)), seg = Math.max(10, Math.min(30, Math.ceil(TAU * Math.max(hw, hd) / (st * 1.4)))), R = (k, i) => P(Math.cos(i / seg * TAU) * hw * k / rings, Math.sin(i / seg * TAU) * hd * k / rings), C0 = P(0, 0);
    for (let i = 0; i < seg; i++) { this.tri(C0, R(1, i), R(1, i + 1), col, bk, 'up'); for (let k = 1; k < rings; k++) this.quad(R(k, i), R(k + 1, i), R(k + 1, i + 1), R(k, i + 1), col, bk, 'up'); } }
  ribbon(pts, w, col, dy, bk = 'ground') { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / (this.step * .8))); for (let k = (i ? 1 : 0); k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const E = out.map((q, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; return [[q[0] + nx * w / 2, q[1] + nz * w / 2], [q[0] - nx * w / 2, q[1] - nz * w / 2]]; });
    const V = (p) => this.V(p[0], this.H(p[0], p[1]) + dy, p[1]); for (let i = 0; i < E.length - 1; i++) this.quad(V(E[i][0]), V(E[i + 1][0]), V(E[i + 1][1]), V(E[i][1]), col, bk, 'up'); }
  finish() { const out = {}; let tris = 0; for (const k of BUCKETS) { const b = this.B[k]; if (!b.P.length) { out[k] = null; continue; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.P.length / 3 * 2), 2)); out[k] = g; tris += b.P.length / 9; } return { buckets: out, tris }; }
}

/* ======================================================= FUENTES ======================================================= */
/* Todas centradas en (x,z) con radio nominal r; y0 = cota de la base. Devuelven nada: emiten en pb. v: variante determinista (estatua/obelisco). */
function basin(pb, x, z, r, y0, yMin, h, wall, col, seg = 20) { if (pb.lo && seg > 12) seg = 12; const top = y0 + h, bot = Math.min(y0, yMin) - .08, rin = r - wall;
  pb.cyl(x, bot, z, r, r, top - bot, seg, col, 'stone', { caps: false }); /* pared exterior */
  for (let i = 0; i < seg; i++) { const a = i / seg * TAU, b = (i + 1) / seg * TAU, P = (rr, t) => pb.V(x + Math.cos(t) * rr, top, z + Math.sin(t) * rr); pb.quad(P(r, a), P(r, b), P(rin, b), P(rin, a), '#d9d3c4', 'stone', 'up'); } /* borde */
  pb.cyl(x, y0 + .02, z, rin, rin, top - y0 - .02, seg, '#aaa597', 'stone', { caps: false, inward: true }); pb.disc(x, top - .14, z, rin, seg, '#3f93ab', 'water'); return top - .14; }
const jetCone = (pb, x, y, z, h, r) => pb.strut([x, y, z], [x, y + h, z], r, r * .12, 6, '#d8f1f7', 'spray', false);
const arcJet = (pb, x0, y0, z0, x1, y1, z1, rise, r) => { const n = pb.lo ? 2 : 4; let p = [x0, y0, z0]; for (let i = 1; i <= n; i++) { const t = i / n, q = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + rise * 4 * t * (1 - t), z0 + (z1 - z0) * t]; pb.strut(p, q, r, r * .9, 4, '#d8f1f7', 'spray', false); p = q; } };
export function fountain(pb, design, x, z, r, y0, yMin, v = 0) {
  const S = '#d4cebf', S2 = '#bfb9aa', D = '#8d8a80';
  switch (design) {
    case 'tiered': { const wl = basin(pb, x, z, r, y0, yMin, .6, .34, S); pb.cyl(x, y0, z, r * .16, r * .12, 1.2, 10, S, 'stone'); const y1 = y0 + 1.2, r1 = r * .58;
      pb.cyl(x, y1, z, r * .22, r1, .42, 16, S2, 'stone'); pb.disc(x, y1 + .36, z, r1 - .08, 16, '#46a0b8', 'water'); pb.cyl(x, y1 + .42, z, r * .08, r * .06, .9, 8, S, 'stone'); const y2 = y1 + 1.3, r2 = r * .3; pb.cyl(x, y2, z, r2 * .4, r2, .32, 12, S2, 'stone'); pb.disc(x, y2 + .27, z, r2 - .05, 12, '#46a0b8', 'water'); pb.sph(x, y2 + .62, z, .18, .22, .18, 6, 4, '#c9a64a', 'stone');
      jetCone(pb, x, y2 + .3, z, 1.5, .1); pb.strut([x + r2, y2 + .3, z], [x + r1 * .96, y1 + .34, z], .12, .2, 6, '#d8f1f7', 'spray', false); pb.strut([x - r2, y2 + .3, z], [x - r1 * .96, y1 + .34, z], .12, .2, 6, '#d8f1f7', 'spray', false); pb.strut([x, y1 + .38, z + r1], [x, wl, z + r * .9], .12, .2, 6, '#d8f1f7', 'spray', false); pb.strut([x, y1 + .38, z - r1], [x, wl, z - r * .9], .12, .2, 6, '#d8f1f7', 'spray', false); break; }
    case 'bowl': { const wl = basin(pb, x, z, r, y0, yMin, .55, .36, S); pb.cyl(x, y0, z, r * .12, r * .1, .7, 8, S2, 'stone'); pb.cyl(x, y0 + .7, z, r * .08, r * .26, .2, 10, S, 'stone'); jetCone(pb, x, wl, z, 2.4 + r * .25, .13);
      const n = pb.lite ? 4 : 8; for (let i = 0; i < n; i++) { const a = i / n * TAU + .2, rr = r * .86; arcJet(pb, x + Math.cos(a) * rr, y0 + .6, z + Math.sin(a) * rr, x + Math.cos(a) * rr * .35, wl, z + Math.sin(a) * rr * .35, .7 + r * .08, .035); } break; }
    case 'statue': { const wl = basin(pb, x, z, r, y0, yMin, .55, .32, S, 8), obelisk = v < .5, ph = 1 + r * .22; pb.box(x, y0, z, r * .5, ph, r * .5, 0, S2); pb.box(x, y0 + ph, z, r * .6, .2, r * .6, 0, S);
      if (obelisk) { const h = r * 1.9 + 1.5, y = y0 + ph + .2; pb.strut([x, y, z], [x, y + h, z], r * .27, r * .13, 4, '#d8d2c2', 'stone', true); pb.cyl(x, y + h, z, r * .13, 0, r * .22, 4, '#c9a64a', 'stone'); }
      else { const y = y0 + ph + .2, br = '#6d8f7a'; pb.cyl(x, y, z, r * .1, r * .13, 1.1, 8, br, 'stone'); pb.sph(x, y + 1.3, z, r * .13, r * .15, r * .13, 8, 5, br, 'stone'); pb.sph(x, y + 1.62, z, r * .08, r * .09, r * .08, 6, 4, br, 'stone'); pb.strut([x, y + 1.15, z], [x + r * .22, y + 1.75, z + r * .1], r * .035, r * .03, 5, br, 'stone'); pb.box(x, y, z, r * .34, .1, r * .34, 0, br); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, ax = x + Math.cos(a) * r * .32, az = z + Math.sin(a) * r * .32; arcJet(pb, ax, y0 + ph * .7, az, x + Math.cos(a) * r * .75, wl, z + Math.sin(a) * r * .75, .5, .04); } break; }
    case 'jets': { const w2 = r * 1.15, d2 = Math.max(1.4, r * .42), rot = v > .5 ? Math.PI / 2 : 0, c = Math.cos(rot), s = Math.sin(rot), P = (ox, oz) => [x + ox * c + oz * s, z - ox * s + oz * c], hh = .5, col = '#7c8087', top = y0 + hh;
      const bot = Math.min(y0, yMin) - .08; for (const sg of [-1, 1]) { const [ax, az] = P(0, sg * (d2 + .17)); pb.box(ax, bot, az, w2 * 2 + .6, top - bot, .34, rot, col); const [bx, bz] = P(sg * (w2 + .17), 0); pb.box(bx, bot, bz, .34, top - bot, d2 * 2, rot, col); }
      const [wx, wz] = P(0, 0); pb.box(wx, top - .18, wz, w2 * 2, .03, d2 * 2, rot, '#3f93ab', 'water'); const n = 7; for (let i = 0; i < n; i++) { const [jx, jz] = P((i / (n - 1) * 2 - 1) * (w2 - .5), 0); jetCone(pb, jx, top - .16, jz, 1.0 + (i % 2) * .8 + (i === 3 ? .9 : 0), .06); pb.cyl(jx, top - .2, jz, .1, .1, .1, 6, '#444', 'stone'); } break; }
    case 'cross': { const arm = r, wd = r * .42, bot = Math.min(y0, yMin) - .08, top = y0 + .55; for (const rot of [0, Math.PI / 2]) { const c = Math.cos(rot), s = Math.sin(rot); for (const sg of [-1, 1]) { const ox = -s * sg * (wd + .16), oz = c * sg * (wd + .16); pb.box(x + ox, bot, z + oz, arm * 2 + .5, top - bot, .32, rot, S); } }
      pb.box(x, top - .2, z, arm * 2, .03, wd * 2, 0, '#3f93ab', 'water'); pb.box(x, top - .2, z, wd * 2, .03, arm * 2, 0, '#3f93ab', 'water'); pb.box(x, y0, z, wd * 1.6, 1.0, wd * 1.6, 0, S2); pb.box(x, y0 + 1.0, z, wd * 1.9, .16, wd * 1.9, 0, S); pb.cyl(x, y0 + 1.16, z, .22, .12, 1.2, 6, '#c9a64a', 'stone'); jetCone(pb, x, y0 + 1.3, z, 1.2, .08);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, hx = x + Math.cos(a) * (arm - .15), hz = z + Math.sin(a) * (arm - .15); pb.box(hx, y0, hz, .5, .9, .5, a, S2); arcJet(pb, hx - Math.cos(a) * .2, y0 + .75, hz - Math.sin(a) * .2, x + Math.cos(a) * arm * .45, top - .17, z + Math.sin(a) * arm * .45, .5, .05); } break; }
    case 'rock': { const seg = 18, top = y0 + .2, bot = Math.min(y0, yMin) - .1; pb.disc(x, top - .05, z, r - .3, seg, '#3a8da6', 'water');
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3; pb.rock(x + Math.cos(a) * r * .97, z + Math.sin(a) * r * .97, .62 + hsh(i, x) * .35, 'boulder', bot + .05); }
      pb.rock(x, z, r * .34, 'boulder', top - .1); pb.rock(x + r * .18, z + r * .06, r * .24, 'boulder', top + r * .22); pb.rock(x - r * .1, z - r * .12, r * .2, 'boulder', top + r * .4);
      const ty = top + r * .55; pb.strut([x - r * .05, ty, z - r * .1], [x - r * .34, top + .05, z - r * .3], r * .05, r * .12, 6, '#d8f1f7', 'spray', false); pb.strut([x + r * .1, ty - .12, z], [x + r * .4, top + .05, z + r * .2], r * .05, r * .12, 6, '#d8f1f7', 'spray', false); jetCone(pb, x, ty, z, 1.1, .07); break; }
    default: { /* tsukubai: cuenco de piedra, caño de bambu, shishi-odoshi */
      const b = '#7d7b72', yb = y0; pb.cyl(x, yb, z, r * .5, r * .42, .5, 10, b, 'stone'); pb.disc(x, yb + .44, z, r * .34, 10, '#3f93ab', 'water'); pb.cyl(x, yb + .46, z, r * .36, r * .36, .06, 10, '#5d5b54', 'stone', { caps: false, inward: true });
      pb.box(x + r * .75, yb, z - r * .3, .3, .45, .3, 0, '#8a877e'); pb.box(x - r * .7, yb, z + r * .35, .5, .12, .4, .4, '#8a877e');
      const px = x - r * .15, pz = z - r * .85, bam = '#9bb36a'; pb.strut([px, yb, pz], [px, yb + 1.05, pz], .05, .045, 5, '#8f7a52', 'stone'); pb.strut([px + .05, yb + .95, pz + .02], [px + .02, yb + .72, pz + .62], .065, .055, 6, bam, 'foliage', true); pb.strut([px, yb + 1.1, pz - .38], [px, yb + 1.1, pz + .1], .045, .045, 5, bam, 'foliage', true);
      jetCone(pb, px + .02, yb + .72, pz + .64, .3, .02); pb.strut([x + .02, yb + .5, z - .12], [x + .6, yb + .54, z + .1], .018, .018, 4, '#a98c5a', 'stone', false); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pb.rock(x + Math.cos(a) * r * 1.2, z + Math.sin(a) * r * 1.2, .24, 'zen', yb - .02); } }
  }
}
export const FOUNTAIN_RADIUS = { tiered: 2.4, bowl: 2.2, statue: 2.0, jets: 1.9, cross: 2.3, rock: 2.4, tsukubai: 1.4 };
/* decoracion del centro de una rotonda (para roundabout*.js; este modulo no la integra): kind en FOUNTAIN_DESIGNS o 'monument'/'obelisk'. Devuelve piezas por cubo. */
export function islandDecor(kind, rng, radius = 2.4) {
  const pb = new PB(null, () => 0, { flat: true, lite: true }), design = kind === 'monument' ? 'statue' : kind === 'obelisk' ? 'statue' : kind, v = kind === 'obelisk' || kind === 'monument' ? .2 : kind === 'statue' ? .8 : (rng && rng.next ? rng.next() : .5);
  fountain(pb, design === 'garden' || design === 'tree' ? 'bowl' : design, 0, 0, radius, 0, 0, v); const f = pb.finish(); return { parts: BUCKETS.filter((k) => f.buckets[k]).map((k) => ({ bucket: k, geo: f.buckets[k] })), radius, tris: f.tris };
}

/* ======================================================= MOBILIARIO ======================================================= */
const WOOD = '#7a5233', DARK = '#3b3d42', WHITE = '#f1efe6', HEDGE = '#2f5f2c';
const gy = (pb, x, z) => pb.H(x, z);
function bench(pb, f) { const y = gy(pb, f.x, f.z), c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c];
  pb.box(f.x, y + .42, f.z, 1.7, .07, .46, f.rot, WOOD); const [bx, bz] = P(0, -.22); pb.box(bx, y + .55, bz, 1.7, .4, .06, f.rot, WOOD); for (const sx of [-.7, .7]) { const [lx, lz] = P(sx, 0); pb.box(lx, y, lz, .08, .42, .42, f.rot, DARK); } }
function swing(pb, f) { const y = gy(pb, f.x, f.z), c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c];
  for (const sx of [-1.3, 1.3]) { for (const sz of [-.9, .9]) { const [a, b] = P(sx, sz), [a2, b2] = P(sx, 0); pb.strut([a, y, b], [a2, y + 2.3, b2], .05, .05, 5, '#c0392b', 'stone', false); } } const [t0, t1] = P(-1.3, 0), [u0, u1] = P(1.3, 0); pb.strut([t0, y + 2.3, t1], [u0, y + 2.3, u1], .05, .05, 5, '#c0392b', 'stone', true);
  for (const sx of [-.55, .55]) { const [a, b] = P(sx, 0); pb.box(a, y + .5, b, .4, .04, .2, f.rot, DARK); pb.strut([a - .15 * c, y + 2.28, b + .15 * s], [a - .15 * c, y + .54, b + .15 * s], .012, .012, 3, '#555', 'stone', false); } }
function slide(pb, f) { const y = gy(pb, f.x, f.z), c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c];
  for (const [ox, oz] of [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]]) { const [a, b] = P(ox, oz); pb.box(a, y, b, .08, 1.5, .08, f.rot, '#2f6db3'); } const [d0, d1] = P(0, 0); pb.box(d0, y + 1.5, d1, 1.1, .08, 1.1, f.rot, '#e0b13a'); const [r0, r1] = P(0, 0), [e0, e1] = P(0, 2.5); pb.strut([r0, y + 1.55, r1 + 0], [e0, y + .15, e1], .26, .26, 4, '#d9534f', 'stone', false);
  const [l0, l1] = P(0, -.6); for (let i = 0; i < 4; i++) pb.box(l0, y + .3 + i * .33, l1, .7, .05, .05, f.rot, DARK); }
function sandbox(pb, f) { const y = gy(pb, f.x, f.z); pb.box(f.x, y, f.z, f.w, .16, f.d, 0, '#e6cf90'); for (const [dx, dz, w, d] of [[0, f.d / 2, f.w + .24, .12], [0, -f.d / 2, f.w + .24, .12], [f.w / 2, 0, .12, f.d], [-f.w / 2, 0, .12, f.d]]) pb.box(f.x + dx, y, f.z + dz, w, .3, d, 0, '#9a6a3a'); }
function lantern(pb, f) { const y = gy(pb, f.x, f.z), s = f.s || 1; if (f.red) { pb.strut([f.x, y, f.z], [f.x, y + 2.2, f.z], .05, .05, 5, '#5a2b20', 'stone', true); pb.sph(f.x + .3, y + 1.95, f.z, .22, .27, .22, 7, 5, '#c0291f', 'stone'); pb.strut([f.x, y + 2.15, f.z], [f.x + .3, y + 2.15, f.z], .02, .02, 3, '#5a2b20', 'stone', false); return; }
  const g = '#8c8a82'; pb.cyl(f.x, y, f.z, .26 * s, .24 * s, .18 * s, 8, g, 'stone'); pb.cyl(f.x, y + .18 * s, f.z, .1 * s, .11 * s, .62 * s, 6, g, 'stone'); pb.cyl(f.x, y + .8 * s, f.z, .22 * s, .2 * s, .12 * s, 8, g, 'stone'); pb.box(f.x, y + .92 * s, f.z, .3 * s, .3 * s, .3 * s, 0, '#7d7b72'); pb.cyl(f.x, y + 1.22 * s, f.z, .42 * s, .1 * s, .26 * s, 4, g, 'stone'); pb.sph(f.x, y + 1.52 * s, f.z, .07 * s, .09 * s, .07 * s, 5, 3, g, 'stone'); }
function pavilion(pb, f) { const y = gy(pb, f.x, f.z), c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c], hw = f.w / 2, hd = f.d / 2, RED = '#a3281f', TILE = '#3f5a52';
  pb.box(f.x, y, f.z, f.w + 1.2, .5, f.d + 1.2, f.rot, '#8d8678'); for (const [ox, oz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [a, b] = P(ox * hw, oz * hd); pb.cyl(a, y + .5, b, .17, .17, 3.1, 6, RED, 'stone'); const [a2, b2] = P(ox * (hw + .9), oz * (hd + .9)); pb.strut([a, y + 3.6, b], [a2, y + 4.15, b2], .12, .06, 4, TILE, 'stone', true); }
  pb.box(f.x, y + 3.5, f.z, f.w + .6, .26, f.d + .6, f.rot, RED); pb.strut([f.x, y + 3.76, f.z], [f.x, y + 4.7, f.z], f.w * .88, f.w * .3, 4, TILE, 'stone', true); pb.strut([f.x, y + 4.7, f.z], [f.x, y + 5.1, f.z], f.w * .3, 0, 4, TILE, 'stone', true); pb.sph(f.x, y + 5.3, f.z, .16, .2, .16, 5, 3, '#c9a64a', 'stone');
  const [r0, r1] = P(0, -hd + .1); pb.box(r0, y + .5, r1, f.w * .7, .09, .4, f.rot, WOOD); }
function kiosk(pb, f) { const y = gy(pb, f.x, f.z), r = f.r; pb.cyl(f.x, y, f.z, r + .3, r + .3, .55, 8, '#cfc7b4', 'stone'); pb.cyl(f.x, y + .55, f.z, r * .96, r * .96, .06, 8, '#9a8e76', 'stone');
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8, x = f.x + Math.cos(a) * r * .86, z = f.z + Math.sin(a) * r * .86; pb.cyl(x, y + .6, z, .1, .1, 2.9, 5, WHITE, 'stone'); if (i % 2) pb.box(x, y + .6, z, .06, .5, .5, -a + Math.PI / 2, WHITE); }
  pb.cyl(f.x, y + 3.45, f.z, r + .4, r + .4, .2, 8, '#d8d2c0', 'stone'); pb.strut([f.x, y + 3.65, f.z], [f.x, y + 5.2, f.z], r + .5, .1, 8, '#5d8a78', 'stone', true); pb.sph(f.x, y + 5.35, f.z, .13, .17, .13, 5, 3, '#c9a64a', 'stone');
  for (let k = -1; k <= 1; k++) pb.box(f.x + k * .4, y, f.z + r + .55, .5, .3, .35, 0, '#bdb59f'); }
function colonnade(pb, f) { const c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c], y = gy(pb, f.x, f.z), n = Math.max(2, Math.round(f.len / 4.4)), ST = '#d9d1bd';
  for (let i = 0; i <= n; i++) { const [a, b] = P((i / n - .5) * f.len, 1.3); pb.cyl(a, y, b, .2, .17, 3.5, 6, ST, 'stone', { caps: false }); pb.box(a, y + 3.5, b, .56, .22, .56, f.rot, '#bdb59f'); }
  const [m0, m1] = P(0, -.1); pb.box(m0, y + 3.72, m1, f.len + .8, .32, 3.6, f.rot, '#a9694a'); pb.box(m0, y + 3.5, m1, f.len + .6, .22, 3.2, f.rot, '#cbc3ae'); if (f.wall) { const [w0, w1] = P(0, -1.55); pb.box(w0, y, w1, f.len + .6, 3.5, .5, f.rot, '#c9b99a'); } }
function planter(pb, f) { const y = gy(pb, f.x, f.z); if (f.tub) { pb.cyl(f.x, y, f.z, f.w * .5, f.w * .42, .8, 8, '#8d6a4a', 'stone'); pb.disc(f.x, y + .78, f.z, f.w * .46, 8, '#4a3626', 'ground'); } else { pb.box(f.x, y, f.z, f.w, .55, f.d, 0, '#b4aa92'); pb.box(f.x, y + .55, f.z, f.w - .45, .04, f.d - .45, 0, '#4a3626', 'ground'); } }
function hedge(pb, f) { const y = gy(pb, f.x, f.z); pb.box(f.x, y, f.z, f.len, f.h, f.w, f.rot, HEDGE, 'foliage'); }
function topiary(pb, f) { const y = gy(pb, f.x, f.z), s = f.s; pb.box(f.x, y, f.z, .5 * s, .25, .5 * s, 0, '#a9a08a'); if (f.shape === 'cone') pb.strut([f.x, y + .25, f.z], [f.x, y + .25 + 1.8 * s, f.z], .55 * s, 0, 8, '#2d5a2a', 'foliage', true); else pb.sph(f.x, y + .25 + .5 * s, f.z, .5 * s, .5 * s, .5 * s, 7, 5, '#356a30', 'foliage'); }
function statue(pb, f, v) { const y = gy(pb, f.x, f.z); pb.box(f.x, y, f.z, 2.0, .5, 2.0, 0, '#bdb59f'); pb.box(f.x, y + .5, f.z, 1.4, 1.2, 1.4, 0, '#d4cebf'); if (f.t === 'obelisk') { pb.strut([f.x, y + 1.7, f.z], [f.x, y + 6.2, f.z], .5, .25, 4, '#d8d2c2', 'stone', true); pb.cyl(f.x, y + 6.2, f.z, .25, 0, .5, 4, '#c9a64a', 'stone'); } else { const br = '#6d8f7a'; pb.cyl(f.x, y + 1.7, f.z, .3, .38, 1.5, 8, br, 'stone'); pb.sph(f.x, y + 3.5, f.z, .26, .3, .26, 8, 5, br, 'stone'); pb.strut([f.x + .2, y + 3.0, f.z], [f.x + .55, y + 4.0, f.z + .1], .09, .07, 5, br, 'stone'); } }
function rockF(pb, f) { pb.rock(f.x, f.z, f.s, f.kind, gy(pb, f.x, f.z) - .1); }
function goal(pb, f) { const y = gy(pb, f.x, f.z), c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c]; for (const sx of [-1.8, 1.8]) { const [a, b] = P(sx, 0); pb.box(a, y, b, .1, 2.1, .1, f.rot, WHITE); } const [a, b] = P(0, 0); pb.box(a, y + 2.1, b, 3.7, .1, .1, f.rot, WHITE); const [c0, c1] = P(0, -.9); pb.box(c0, y + 2.0, c1, 3.6, .04, 1.0, f.rot, '#cfd3d6'); }
function hoop(pb, f) { const y = gy(pb, f.x, f.z), c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c]; const [a, b] = P(0, -.2); pb.box(a, y, b, .12, 3.0, .12, f.rot, '#555a60'); const [a2, b2] = P(0, .15); pb.box(a2, y + 2.6, b2, 1.6, 1.0, .06, f.rot, '#eef0f2'); const [a3, b3] = P(0, .6); pb.disc(a3, y + 3.05, b3, .22, 8, '#d9632b', 'stone'); }
function bleacher(pb, f) { const y = gy(pb, f.x, f.z), c = Math.cos(f.rot), s = Math.sin(f.rot), P = (ox, oz) => [f.x + ox * c + oz * s, f.z - ox * s + oz * c]; for (let i = 0; i < 3; i++) { const [a, b] = P(0, -i * .55); pb.box(a, y, b, f.len, .35 + i * .4, .55, f.rot, i % 2 ? '#9aa0a6' : '#b8bec4'); } }
function lotus(pb, f, wy) { pb.disc(f.x, wy + .04, f.z, .35 * f.s * 2, 6, hsh(f.x, f.z) > .8 ? '#d97aa8' : '#4f8a3a', 'foliage'); }
function stepping(pb, f) { for (const q of f.pts) { const y = gy(pb, q[0], q[1]); pb.cyl(q[0], y, q[1], f.r, f.r * .92, .1, 6, '#6c6a63', 'stone'); } }
function bridge(pb, f, wy) { const pts = f.pts, w = f.w;
  if (f.kind === 'zigzag') { const yb = wy + .42; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]); pb.box((a[0] + b[0]) / 2, yb, (a[1] + b[1]) / 2, w, .14, L + .3, ang, '#a89a7e'); for (const sg of [-1, 1]) { const ox = Math.cos(ang) * sg * (w / 2 - .05), oz = -Math.sin(ang) * sg * (w / 2 - .05); pb.strut([a[0] + ox, yb + .14, a[1] + oz], [b[0] + ox, yb + .14, b[1] + oz], .05, .05, 4, '#a3281f', 'stone', false); pb.strut([a[0] + ox, yb + .64, a[1] + oz], [b[0] + ox, yb + .64, b[1] + oz], .04, .04, 4, '#a3281f', 'stone', false); pb.cyl(a[0] + ox, yb + .1, a[1] + oz, .05, .05, .6, 4, '#a3281f', 'stone'); } } for (const q of pts) pb.cyl(q[0], wy - .3, q[1], .13, .13, .8, 5, '#7d7b72', 'stone'); return; }
  const a = pts[0], b = pts[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), nn = pb.lo ? 4 : 6, n = nn, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, rise = .7, yb = wy + .25; let prev = null;
  for (let i = 0; i < nn; i++) { const t0 = i / n, t1 = (i + 1) / n, h0 = yb + rise * 4 * t0 * (1 - t0), h1 = yb + rise * 4 * t1 * (1 - t1), x0 = a[0] + ux * L * t0, z0 = a[1] + uz * L * t0, x1 = a[0] + ux * L * t1, z1 = a[1] + uz * L * t1; const px = Math.cos(ang) * w / 2, pz = -Math.sin(ang) * w / 2;
    pb.quad(pb.V(x0 - px, h0, z0 - pz), pb.V(x0 + px, h0, z0 + pz), pb.V(x1 + px, h1, z1 + pz), pb.V(x1 - px, h1, z1 - pz), '#8a5f3c', 'stone', 'up'); pb.quad(pb.V(x0 - px, h0 - .12, z0 - pz), pb.V(x1 - px, h1 - .12, z1 - pz), pb.V(x1 + px, h1 - .12, z1 + pz), pb.V(x0 + px, h0 - .12, z0 + pz), '#5d3f27', 'stone', [x0, h0 - 1, z0]);
    for (const sg of [-1, 1]) { pb.cyl(x1 - px * sg * .95, h1, z1 - pz * sg * .95, .05, .05, .85, 4, '#6d4a2c', 'stone'); if (prev) pb.strut([prev[0] - px * sg * .95, prev[1] + .85, prev[2] - pz * sg * .95], [x1 - px * sg * .95, h1 + .85, z1 - pz * sg * .95], .04, .04, 4, '#6d4a2c', 'stone', false); } prev = [x1, h1, z1]; } }
function court(pb, f) { const L = '#f2f2ea', y = 0, hw = f.hw, hd = f.hd, dy = .19, rb = (pts, w = .12) => pb.ribbon(pts, w, L, dy);
  rb([[-hw, f.cz - hd], [hw, f.cz - hd], [hw, f.cz + hd], [-hw, f.cz + hd], [-hw, f.cz - hd]]); rb([[-hw, f.cz], [hw, f.cz]]); const cr = Math.min(hw, hd) * .22, pts = []; for (let i = 0; i <= 20; i++) pts.push([Math.cos(i / 20 * TAU) * cr, f.cz + Math.sin(i / 20 * TAU) * cr]); rb(pts);
  const bw = f.sport === 'futbol' ? hw * .55 : hw * .3, bd = f.sport === 'futbol' ? hd * .22 : hd * .35; for (const sg of [-1, 1]) rb([[-bw, f.cz + sg * hd], [-bw, f.cz + sg * (hd - bd)], [bw, f.cz + sg * (hd - bd)], [bw, f.cz + sg * hd]]); void y; }

const FEAT = { bench, swing, slide, sandbox, lantern, pavilion, kiosk, colonnade, planter, hedge, topiary, rock: rockF, goal, hoop, bleacher, stepping, court };
/* arbol lite (movil): tronco + copa de pocos triangulos */
function liteTree(pb, t) { const y = gy(pb, t.x, t.z), s = t.s, c = t.kind === 'conifer' || t.kind === 'cypress' ? '#2c5e3a' : t.kind === 'cherry' ? '#e8a6bf' : t.kind === 'maple' ? '#c4491f' : '#4f8a34';
  pb.strut([t.x, y, t.z], [t.x, y + 2.2 * s, t.z], .22 * s, .15 * s, 4, '#4a3a2c', 'stone', false); if (t.kind === 'conifer' || t.kind === 'cypress') pb.strut([t.x, y + 1.2 * s, t.z], [t.x, y + 6 * s, t.z], 1.5 * s, 0, 5, c, 'foliage', false); else pb.sph(t.x, y + 3.6 * s, t.z, 1.9 * s, 1.5 * s, 1.9 * s, 6, 4, c, 'foliage'); }

/* ======================================================= PARQUE COMPLETO ======================================================= */
export function buildPark(park, hAt, o = {}) {
  const pb = new PB(park, hAt, o), L = park.layout, lite = !!o.lite;
  L.lawn.forEach((q, i) => pb.patch(q.shape, q.cx, q.cz, q.hw, q.hd, q.rot || 0, q.c, .05 + Math.min(i, 6) * .008));
  L.paved.forEach((q, i) => pb.patch(q.shape, q.cx, q.cz, q.hw, q.hd, q.rot || 0, q.c, .11 + Math.min(i, 6) * .006));
  for (const q of L.beds) if (!q.y) pb.patch(q.shape, q.cx, q.cz, q.hw, q.hd, 0, '#5a3f2c', .15);
  for (const q of L.paths) pb.ribbon(q.pts, q.w, q.c, .15);
  /* gravilla rastrillada (zen) */
  L.rake.forEach((q, k) => { if (lite && k % 2) return; if (q.ring) { pb.ribbon(ring(q.cx, q.cz, q.rx, q.rz, 22), .13, '#cdc6b2', .17); return; }
    const sk = q.skip || [], segs = []; let a = -q.hw; for (let x = -q.hw; x <= q.hw + .01; x += 1) { const inRock = sk.some((s) => Math.abs(x - s[0]) < s[2] && Math.abs(q.cz - s[1]) < s[3]); if (inRock) { if (x > a + .5) segs.push([a, x - 1]); a = x + 1; } } if (q.hw - a > .5) segs.push([a, q.hw]); for (const [x0, x1] of segs) pb.ribbon([[x0, q.cz], [x1, q.cz]], q.hd * 2, '#cdc6b2', .17); });
  /* estanques: agua plana por encima del terreno con brocal */
  let wy = 0; if (L.water.length) { let hmax = -1e9, hmin = 1e9; for (const q of L.water) for (let i = 0; i < 24; i++) { const t = i / 24 * TAU, c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0), u = Math.cos(t) * q.rx, v = Math.sin(t) * q.rz, h = pb.H(q.cx + u * c + v * s, q.cz - u * s + v * c); hmax = Math.max(hmax, h); hmin = Math.min(hmin, h); } wy = hmax + .12;
    const inAny = (x, z, skip) => L.water.some((q, j) => { if (j === skip) return false; const c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0), dx = x - q.cx, dz = z - q.cz, u = dx * c - dz * s, v = dx * s + dz * c; return (u / (q.rx * .98)) ** 2 + (v / (q.rz * .98)) ** 2 < 1; });
    L.water.forEach((q, j) => { const c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0), E = (t, k = 1) => { const u = Math.cos(t) * q.rx * k, v = Math.sin(t) * q.rz * k; return [q.cx + u * c + v * s, q.cz - u * s + v * c]; };
      const n = pb.lo ? 14 : 28; pb.disc(q.cx, wy + j * .003, q.cz, 1, n, '#2f7f98', 'water', q.rx, q.rz, q.rot || 0);
      for (let i = 0; i < n; i++) { const a = E(i / n * TAU), b = E((i + 1) / n * TAU); if (inAny(a[0], a[1], j) || inAny(b[0], b[1], j)) continue; const ha = pb.H(a[0], a[1]), hb = pb.H(b[0], b[1]), top = wy + .16, A0 = pb.V(a[0], Math.min(ha, wy) - .15, a[1]), B0 = pb.V(b[0], Math.min(hb, wy) - .15, b[1]), A1 = pb.V(a[0], top, a[1]), B1 = pb.V(b[0], top, b[1]);
        pb.quad(A0, B0, B1, A1, '#a49d8c', 'stone', pb.V(q.cx, wy, q.cz)); pb.quad(A0, A1, B1, B0, '#8a8475', 'stone', pb.V(q.cx, wy, q.cz)); const a2 = E(i / n * TAU, 1 + .5 / q.rx), b2 = E((i + 1) / n * TAU, 1 + .5 / q.rx); pb.quad(pb.V(a[0], top, a[1]), pb.V(b[0], top, b[1]), pb.V(b2[0], top, b2[1]), pb.V(a2[0], top, a2[1]), '#c4bda9', 'stone', 'up'); } }); }
  for (const q of L.feats) {
    if (q.t === 'lamp') continue; /* las farolas son props del mundo */
    if (q.t === 'fountain') { const r = q.r, ys = []; for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; ys.push(pb.H(q.x + Math.cos(t) * r, q.z + Math.sin(t) * r)); } ys.push(pb.H(q.x, q.z)); fountain(pb, q.design, q.x, q.z, r, Math.max(...ys) + .02, Math.min(...ys), hsh(park.seed % 997, q.x, q.z)); continue; }
    if (q.t === 'statue' || q.t === 'obelisk') { statue(pb, q); continue; } if (q.t === 'lotus') { lotus(pb, q, wy); continue; } if (q.t === 'bridge') { bridge(pb, q, wy || pb.H(q.pts[0][0], q.pts[0][1])); continue; }
    if (lite && (q.t === 'lantern' || q.t === 'swing' || q.t === 'slide' || q.t === 'lotus' || q.t === 'stepping')) continue; const fn = FEAT[q.t]; if (fn) fn(pb, q); }
  if (lite && park.layout.trees) for (const t of park.layout.trees) { if (pb.tris > (o.maxTris || 800) - 34) break; liteTree(pb, t); } /* presupuesto movil: los arboles se detienen al llegar al tope */
  return pb.finish();
}
const ring = (cx, cz, rx, rz, n) => { const o = []; for (let i = 0; i <= n; i++) o.push([cx + Math.cos(i / n * TAU) * rx, cz + Math.sin(i / n * TAU) * rz]); return o; };

/* ======================================================= GRUPO PARA EL VISOR ======================================================= */
export function buildParksGroup(viewer, world) {
  const grp = new THREE.Group(); grp.name = 'parques'; const P = viewer.P, lite = !!P, T = world.terrain, hAt = (x, z) => T.heightAt(x, z);
  const mats = { ground: new SM({ vertexColors: true, roughness: .96, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), stone: viewer.mats.plain, foliage: viewer.mats.foliage || new SM({ vertexColors: true, roughness: .92, side: THREE.DoubleSide }),
    water: new SM({ vertexColors: true, roughness: .05, metalness: .25, transparent: true, opacity: .88, emissive: new THREE.Color('#0d5f78'), emissiveIntensity: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    spray: new SM({ vertexColors: true, roughness: .2, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color('#9fd8e8'), emissiveIntensity: .25 }) };
  (viewer.extraMats || (viewer.extraMats = [])).push(mats.ground, mats.water, mats.spray); if (!viewer.mats.foliage) viewer.mats.foliage = mats.foliage;
  const info = [], merged = lite ? Object.fromEntries(BUCKETS.map((k) => [k, []])) : null;
  for (const park of world.parks) { const r = buildPark(park, hAt, { lite }); info.push({ id: park.id, style: park.style, kind: park.kind, tris: Math.round(r.tris), fountains: park.fountains });
    for (const k of BUCKETS) { const g = r.buckets[k]; if (!g) continue; if (lite) { merged[k].push(g); continue; } const m = new THREE.Mesh(g, mats[k]); m.name = 'park:' + park.id + ':' + k; m.userData.park = park.id; m.castShadow = k === 'stone' || k === 'foliage'; m.receiveShadow = k !== 'spray'; if (k === 'spray' || k === 'water') m.renderOrder = 2; grp.add(m); } }
  if (lite) for (const k of BUCKETS) { const L = merged[k]; if (!L.length) continue; const tot = L.reduce((a, g) => a + g.attributes.position.count, 0), mk = (n, sz) => new Float32Array(tot * sz); const pos = mk('p', 3), nor = mk('n', 3), col = mk('c', 3), uv = new Float32Array(tot * 2); let o = 0; for (const g of L) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, mats[k]); m.name = 'park:all:' + k; m.receiveShadow = false; grp.add(m); }
  /* agua animada solo en PC: brillo cian suave que respira y chorros que centellean */
  const update = (t) => { if (P) return; mats.water.emissiveIntensity = .1 + .05 * Math.sin(t * 1.6); mats.spray.opacity = .52 + .1 * Math.sin(t * 7.3) * Math.sin(t * 2.9); };
  return { group: grp, update, api: { parks: info, tris: info.reduce((a, b) => a + b.tris, 0) } };
}
