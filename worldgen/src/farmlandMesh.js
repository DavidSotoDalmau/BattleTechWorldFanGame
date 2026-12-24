/* Render de la zona agricola (world.farmland): suelos de cultivo con surcos, surcos 3D, cercados, edificios de granja,
   ganado/arboles/pacas/tractores instanciados y aspas de molino. Todo procedural; geometria fusionada por chunk (250 m) y LOD simple. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mk } from './buildingGeo.js';
import { FACTIONS } from './factions.js';

const CH = 250, ROW_RANGE = 470, near = (c, p) => Math.hypot(c.x - p.x, c.z - p.z);
const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const hashN = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const _c = new THREE.Color();
const rgb = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };

/* ---------- acumulador de geometria indexada ---------- */
const FACES = [[[1, 0, 0], [[.5, -.5, .5], [.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5]]], [[-1, 0, 0], [[-.5, -.5, -.5], [-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5]]], [[0, 1, 0], [[-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [-.5, .5, -.5]]],
  [[0, -1, 0], [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5]]], [[0, 0, 1], [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]]], [[0, 0, -1], [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]]]];
const UVC = [[0, 0], [1, 0], [1, 1], [0, 1]];
export class Acc {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.idx = []; this.n = 0; }
  /* caja centrada en (cx,cy,cz); guinada 'yaw' (misma convencion que rotateY) y cabeceo 'pitch' (+ levanta el extremo +z) */
  box(cx, cy, cz, sx, sy, sz, yaw, pitch, color, uvs = 1 / 1.2) {
    const c = Array.isArray(color) ? color : rgb(color), cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), base = this.n;
    for (let f = 0; f < 6; f++) { if (f === 3) continue; const [nn, cs] = FACES[f], dim = f < 2 ? [sz, sy] : f < 4 ? [sx, sz] : [sx, sy];
      for (let v = 0; v < 4; v++) { let x = cs[v][0] * sx, y = cs[v][1] * sy, z = cs[v][2] * sz; const y1 = y * cp + z * sp, z1 = -y * sp + z * cp; x = x; y = y1; z = z1; this.pos.push(cx + x * cy_ + z * sy_, cy + y, cz - x * sy_ + z * cy_); this.col.push(c[0], c[1], c[2]); this.uv.push(UVC[v][0] * dim[0] * uvs, UVC[v][1] * dim[1] * uvs); }
      let nx = nn[0], ny = nn[1] * cp + nn[2] * sp, nz = -nn[1] * sp + nn[2] * cp; const nx2 = nx * cy_ + nz * sy_, nz2 = -nx * sy_ + nz * cy_; for (let v = 0; v < 4; v++) this.nor.push(nx2, ny, nz2);
      const o = base + (f > 3 ? f - 1 : f) * 4; this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    this.n += 20; }
  /* cilindro con eje a lo largo de X (ruedas) o Y */
  cyl(cx, cy, cz, r, len, axis, color, seg = 10, r2 = r) { const c = Array.isArray(color) ? color : rgb(color), base = this.n; const P = (a, t) => { const ca = Math.cos(a), sa = Math.sin(a), rr = t ? r2 : r; return axis === 'x' ? [cx + (t - .5) * len, cy + ca * rr, cz + sa * rr, 0, ca, sa] : [cx + ca * rr, cy + t * len, cz + sa * rr, ca, 0, sa]; };
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; for (const t of [0, 1]) { const q = P(a, t); this.pos.push(q[0], q[1], q[2]); this.nor.push(axis === 'x' ? 0 : q[3], axis === 'x' ? q[4] : 0, axis === 'x' ? q[5] : q[5]); this.col.push(c[0], c[1], c[2]); this.uv.push(i / seg, t); } }
    const fl = axis === 'y'; for (let i = 0; i < seg; i++) { const o = base + i * 2; if (fl) this.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); else this.idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } this.n += (seg + 1) * 2;
    for (const t of [0, 1]) { const ctr = this.n++; this.pos.push(...(axis === 'x' ? [cx + (t - .5) * len, cy, cz] : [cx, cy + t * len, cz])); const sg = t ? 1 : -1; this.nor.push(axis === 'x' ? sg : 0, axis === 'x' ? 0 : sg, 0); this.col.push(c[0], c[1], c[2]); this.uv.push(.5, .5);
      const r0 = this.n; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, q = P(a, t); this.pos.push(q[0], q[1], q[2]); this.nor.push(axis === 'x' ? sg : 0, axis === 'x' ? 0 : sg, 0); this.col.push(c[0], c[1], c[2]); this.uv.push(.5, .5); this.n++; }
      for (let i = 0; i < seg; i++) { const a = r0 + i, b = r0 + (i + 1) % seg; if (!!t !== fl) this.idx.push(ctr, a, b); else this.idx.push(ctr, b, a); } }
  }
  /* esfera/elipsoide (copas, lana) con ruido de color */
  blob(cx, cy, cz, rx, ry, rz, c0, c1, seed, detail = 1, jitter = .18) { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, A = rgb(c0), B = c1 ? rgb(c1) : A, base = this.n;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (hashN(Math.round(x * 5 + seed), Math.round(y * 5), Math.round(z * 5)) - .5) * jitter, t = clamp01((y + 1) / 2); this.pos.push(cx + x * rx * n, cy + y * ry * n, cz + z * rz * n); this.col.push((A[0] + (B[0] - A[0]) * t) * (.6 + .4 * t), (A[1] + (B[1] - A[1]) * t) * (.6 + .4 * t), (A[2] + (B[2] - A[2]) * t) * (.6 + .4 * t)); this.uv.push(0, 0); this.nor.push(x, y, z); this.idx.push(base + i); this.n++; }
    g.dispose(); }
  get empty() { return !this.idx.length; }
  geometry(computeNormals = false) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx.length > 65000 || this.n > 65000 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    if (computeNormals || !this.nor.length) g.computeVertexNormals(); else g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); return g; }
}

/* ---------- texturas de suelo (periodo 8 m en u, 'sp' m en v) ---------- */
const CROP_STYLE = { // [color surco, color lomo, ruido, sp]
  wheat: ['#a08a48', '#e6c85c', .18], corn: ['#6a5634', '#74a642', .16], plowed: ['#5d3f2a', '#a07652', .2], vineyard: ['#9a8052', '#6f9a3f', .16], rice: ['#7ea8a6', '#86b94d', .12],
  orchard: ['#6c9640', '#7aa64a', .22], pasture: ['#648f3d', '#78a449', .24], hay: ['#b9a45e', '#d2bd72', .14], dirt: ['#98795a', '#b0916f', .22], mud: ['#7b5f44', '#8e7050', .25],
};
function groundTex(kind, sp) {
  const W = 128, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), [c0s, c1s, nz] = CROP_STYLE[kind], c0 = rgb(c0s), c1 = rgb(c1s), rows = sp > 0;
  const noise = (x, y, f) => { const X = x * f, Y = y * f, xi = Math.floor(X), yi = Math.floor(Y), tx = X - xi, ty = Y - yi, h = (a, b) => hashN(((a % f) + f) % f, ((b % f) + f) % f, kind.length * 7), sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H; let t = rows ? clamp01(1 - Math.abs(v * 2 - 1) * 1.15) : .5; t = t * t * (3 - 2 * t); const n = noise(u, v, 8) * .6 + noise(u, v, 16) * .4, fine = hashN(x, y, 3) - .5, k = 1 + (n - .5) * nz * 2 + fine * .1 * (kind === 'hay' ? 2 : 1);
    if (!rows && kind !== 'hay') t = clamp01(n * 1.2); if (kind === 'hay') t = clamp01(.5 + Math.sin(v * Math.PI * 2 * 12 + n * 4) * .35);
    const i = (y * W + x) * 4; for (let q = 0; q < 3; q++) im.data[i + q] = Math.max(0, Math.min(255, (c0[q] + (c1[q] - c0[q]) * t) * k * 255)); im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex; }

/* ---------- modelos de animales / vehiculos (color de vertice neutro: el tinte va por instancia) ---------- */
function animalGeo(kind) {
  const A = new Acc(), W = '#f4f1ea';
  if (kind === 'cow') { A.box(0, 1.05, 0, .95, .85, 1.9, 0, 0, W); A.box(.2, 1.2, .2, .98, .5, .7, 0, 0, '#262320'); A.box(-.25, 1.1, -.55, .98, .55, .6, 0, 0, '#262320'); A.box(0, 1.25, 1.2, .46, .5, .55, 0, .25, W); A.box(0, 1.1, 1.52, .38, .28, .2, 0, .25, '#d9a8a0'); A.box(0, 1.1, 1.18, .5, .12, .1, 0, 0, '#262320');
    for (const sx of [-.28, .28]) { for (const sz of [-.65, .7]) A.box(sx, .38, sz, .18, .76, .18, 0, 0, W); A.box(sx * 1.35, 1.55, 1.1, .08, .2, .08, 0, 0, '#e8e0c8'); A.box(sx * 1.7, 1.38, 1.05, .2, .08, .12, 0, 0, '#262320'); } A.box(0, 1.05, -1.05, .08, .7, .08, 0, -.1, '#262320'); A.box(0, .62, -.35, .35, .18, .45, 0, 0, '#d9a8a0'); }
  else if (kind === 'sheep') { A.blob(0, .72, 0, .38, .34, .56, '#e9e4d6', '#fffdf6', 3, 1, .3); A.box(0, .75, .62, .2, .26, .3, 0, .3, '#2b2723'); for (const sx of [-.12, .12]) { for (const sz of [-.28, .3]) A.box(sx, .22, sz, .08, .44, .08, 0, 0, '#2b2723'); A.box(sx * 1.9, .84, .6, .16, .06, .1, 0, 0, '#2b2723'); } }
  else if (kind === 'pig') { A.box(0, .52, 0, .62, .52, 1.1, 0, 0, '#f0b4a8'); A.box(0, .55, .68, .42, .42, .36, 0, 0, '#f0b4a8'); A.box(0, .46, .9, .26, .2, .12, 0, 0, '#e08f86'); for (const sx of [-.15, .15]) { for (const sz of [-.35, .38]) A.box(sx * 1.3, .17, sz, .13, .34, .13, 0, 0, '#e8a398'); A.box(sx * 1.6, .78, .62, .14, .16, .06, 0, -.3, '#d98f86'); } A.box(0, .72, -.58, .05, .18, .05, 0, .5, '#d98f86'); }
  else if (kind === 'chicken') { A.box(0, .26, 0, .2, .2, .32, 0, 0, '#f6f2ea'); A.box(0, .4, .17, .1, .18, .1, 0, 0, '#f6f2ea'); A.box(0, .52, .2, .04, .05, .1, 0, 0, '#c8281e'); A.box(0, .46, .26, .04, .03, .06, 0, 0, '#e8a020'); A.box(0, .34, -.2, .06, .2, .24, 0, .5, '#9a8f7c'); for (const sx of [-.04, .04]) A.box(sx, .08, 0, .02, .16, .02, 0, 0, '#d9a030'); }
  return A.geometry(); }
function tractorGeo() { const A = new Acc(); A.box(0, .85, .55, .85, .7, 1.6, 0, 0, '#ffffff'); A.box(0, 1.0, 1.05, .7, .45, .9, 0, 0, '#f4f4f4'); A.box(0, 1.9, -.45, 1.35, 1.25, 1.3, 0, 0, '#ffffff'); A.box(0, 2.0, -.45, 1.38, .8, 1.34, 0, 0, '#3a4a56'); A.box(0, 2.58, -.45, 1.5, .1, 1.5, 0, 0, '#2b2b2b');
  A.box(0, 1.25, -.1, .12, 1.2, .12, 0, 0, '#222222'); A.cyl(.3, 1.85, 1.0, .06, 1.2, 'y', '#262626', 6); for (const sx of [-.82, .82]) { A.cyl(sx, .85, -.45, .85, .45, 'x', '#1c1c1c', 14); A.cyl(sx * 1.08, .85, -.45, .42, .1, 'x', '#c9a02a', 10); A.cyl(sx * .88, .55, 1.25, .52, .3, 'x', '#1c1c1c', 12); } return A.geometry(); }
function fruitTreeGeo() { const A = new Acc(); A.cyl(0, 0, 0, .24, 2, 'y', '#5a4030', 6, .15); A.blob(0, 3.1, 0, 1.9, 1.5, 1.9, '#5d8f3a', '#9ccf68', 11, 1, .28); A.blob(.8, 3.5, .4, 1.2, 1, 1.2, '#6a9a40', '#a8d870', 5, 0, .3); A.blob(-.7, 3.4, -.5, 1.2, 1, 1.2, '#5d8f3a', '#9ccf68', 8, 0, .3);
  for (let i = 0; i < 6; i++) { const a = hashN(i, 1) * 6.28, r = 1.5 + hashN(i, 2) * .5, y = 2.6 + hashN(i, 3) * 1.4; A.blob(Math.cos(a) * r * .9, y, Math.sin(a) * r * .9, .17, .17, .17, '#e8402a', '#ff6a40', i, 0, 0); } return A.geometry(); }
function shadeTreeGeo() { const A = new Acc(); A.cyl(0, 0, 0, .35, 3.2, 'y', '#5e4a38', 7, .22); A.blob(0, 5.2, 0, 3.0, 2.4, 3.0, '#456f35', '#7fae55', 21, 1, .3); A.blob(1.5, 4.6, .6, 1.8, 1.5, 1.8, '#4d7b3a', '#86b65c', 22, 0, .3); A.blob(-1.4, 4.7, -.8, 1.9, 1.5, 1.9, '#456f35', '#7fae55', 23, 0, .3); return A.geometry(); }
function baleGeo(round) { const A = new Acc(); if (round) { A.cyl(0, .7, 0, .72, 1.25, 'x', '#d8bd62', 12); A.cyl(0, .7, 0, .74, .12, 'x', '#b89a45', 12); } else A.box(0, .27, 0, 1.2, .55, .85, 0, 0, '#d4b95c'); return A.geometry(); }

const TINT = { cow: [[1, 1, 1], [.62, .42, .3], [.3, .28, .27]], sheep: [[1, 1, 1], [.92, .88, .78], [.7, .68, .64]], pig: [[1, 1, 1], [.9, .72, .66], [.62, .5, .46]], chicken: [[1, 1, 1], [.7, .45, .26], [.25, .25, .27]] };
const TRACTOR = ['#b8291f', '#2e7d3a', '#2a58a8'];
const FRUIT = { kurita: [[1, .75, .85], [1, .85, .6]], steiner: [[.9, 1, .8], [1, 1, .85]] };

/* ---------- edificios de granja (partes mk en coordenadas locales, +z = fachada) ---------- */
const BARN = { davion: ['#8d2f26', '#5a5f66'], steiner: ['#7b3a2c', '#44484f'], marik: ['#b0713e', '#a24b2d'], kurita: ['#5b4129', '#1c1c22'], liao: ['#8a342a', '#2f6b52'] };
function farmBuildingParts(b, F, bi) {
  const A = mk({ seed: bi * 17 + 3 }), { width: w, height: h, depth: d } = b.dimensions, pal = F.palette, bc = BARN[F.id] || BARN.davion, east = F.id === 'kurita' || F.id === 'liao', rf = pal.roof[bi % pal.roof.length];
  if (b.archetype === 'farmhouse') { const wall = east ? (F.id === 'liao' ? '#d8d0b8' : '#7a6044') : pal.wall[(bi + (b.style || 0)) % pal.wall.length];
    A.box(0, 0, 0, w, h * .62, d, east && F.id === 'kurita' ? wall : wall, east && F.id === 'kurita' ? 'plank' : 'win');
    if (east) { A.hip(0, h * .62, 0, w + 3.4, 2.8, d + 3.4, rf); } else { A.gable(0, h * .62, 0, w + 1.4, 3, d + 1.4, rf); A.box(w * .28, h * .62 + 1.2, -d * .2, .9, 2.6, .9, '#8a7f70', 'plain'); }
    A.box(0, 0, d / 2 + 1.3, w * .55, .35, 2.6, '#8a6a45', 'plank'); for (const sx of [-1, 1]) A.box(sx * w * .24, .35, d / 2 + 2.3, .2, 2.4, .2, '#6a4c32', 'plank'); A.box(0, 2.75, d / 2 + 1.3, w * .6, .15, 2.9, rf, 'roof'); A.box(0, .35, d / 2 + .04, 1.2, 2.1, .1, '#4a3020', 'plain'); }
  else if (b.archetype === 'barn') { A.box(0, 0, 0, w, 5.2, d, bc[0], 'plank'); A.gable(0, 5.2, 0, d + 1.2, h - 5.2, w + 1.6, bc[1], Math.PI / 2);
    A.box(0, 0, d / 2 + .06, w * .46, 4.1, .18, '#e8e2d2', 'plank'); A.box(0, .1, d / 2 + .12, w * .4, 3.9, .12, '#6a2a22', 'plain'); for (const sg of [-1, 1]) A.box(sg * w * .1, 2, d / 2 + .2, .22, 4.6, .1, '#e8e2d2', 'plain', sg * .55);
    A.box(0, 5.4, d / 2 + .06, 1.6, 1.5, .1, '#2a1a12', 'plain'); A.box(0, 4.6, d / 2 + .4, .2, 1.2, .8, '#6a4c32', 'plank'); }
  else if (b.archetype === 'silo') { const r = w / 2; A.cyl(0, 0, 0, r, h, '#c8ccd0', 'metal', 14); for (let y = 1.8; y < h - 1; y += 2.4) A.cyl(0, y, 0, r + .06, .16, '#8d9399', 'metal', 14); A.dome(0, h, 0, r, '#8f959b'); A.cyl(0, 0, 0, r + .15, .5, '#8a8d90', 'floor', 14); A.cyl(r * .9, 0, 0, .12, h + 1, '#6a6e72', 'metal', 6); }
  else if (b.archetype === 'stable') { A.box(0, 0, 0, w, 3.2, d, east ? '#6e4a30' : '#7c5a3a', 'plank'); A.gable(0, 3.2, 0, w + 1.2, 1.5, d + 1.4, east ? rf : '#6a4a3a'); for (let k = 0; k < 4; k++) { A.box(-w / 2 + 3 + k * (w - 6) / 3, 0, d / 2 + .06, 2.2, 2.4, .12, '#2a1c12', 'plain'); } }
  else if (b.archetype === 'coop') { A.box(0, .4, 0, w, 1.6, d, '#b79566', 'plank'); A.gable(0, 2.0, 0, w + .5, .8, d + .5, '#6b4a3a'); A.box(0, .4, d / 2 + .04, .5, .7, .06, '#2a1c12', 'plain'); A.box(.6, 0, d / 2 + .8, .5, .1, 1.4, '#8a6a45', 'plank'); for (const sx of [-1, 1]) A.box(sx * (w / 2 - .15), 0, 0, .15, .5, .15, '#6a4c32', 'plank'); }
  else if (b.archetype === 'shed') { A.box(0, 0, 0, w, 2.6, d, '#8a6a45', 'plank'); A.gable(0, 2.6, 0, w + .8, 1.2, d + .8, '#4c5057'); A.box(0, 0, d / 2 + .06, w * .5, 2.1, .1, '#2a1c12', 'plain'); }
  else if (b.archetype === 'windmill') { A.cyl(0, 0, 0, 2.3, 12, '#ddd6c2', 'plain', 10, 1.4); A.cyl(0, 0, 0, 2.5, .6, '#8a8d90', 'floor', 10); A.cone(0, 12, 0, 1.9, 2.4, '#7a4a30', 10); A.box(0, 11.4, 2.3, .8, .8, 1.0, '#2b2b2b', 'metal'); A.box(0, .1, 2.2, 1.0, 2.0, .1, '#4a3020', 'plain'); }
  return A.parts; }
function rotorGeo() { const A = new Acc(); A.box(0, 0, 0, .5, .5, .9, 0, 0, '#2b2b2b'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; A.box(Math.cos(a) * 3.8, Math.sin(a) * 3.8, .1, k % 2 ? .9 : 7.6, k % 2 ? 7.6 : .9, .12, 0, 0, '#d9d2bd'); A.box(Math.cos(a) * 3.8, Math.sin(a) * 3.8, .16, k % 2 ? .1 : 7.4, k % 2 ? 7.4 : .1, .1, 0, 0, '#6a4c32'); } return A.geometry(); }

/* ---------- constructor principal ---------- */
export function buildFarmland(viewer, w, group) {
  const FL = w.farmland; if (!FL || !FL.farms.length) return null; const T = w.terrain, G = new THREE.Group(); G.name = 'farmland'; group.add(G);
  const cache = viewer._farmCache || (viewer._farmCache = {});
  const gmat = (kind, sp) => { const k = 'g_' + kind; if (!cache[k]) { const m = new THREE.MeshStandardMaterial({ map: groundTex(kind, sp), vertexColors: true, roughness: kind === 'rice' ? .35 : 1, metalness: kind === 'rice' ? .1 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); cache[k] = m; } return cache[k]; };
  const rowMat = cache.rows || (cache.rows = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })), propMat = cache.prop || (cache.prop = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }));
  const toW = (o, lx, lz) => [o.x + lx * Math.cos(o.rot) + lz * Math.sin(o.rot), o.z - lx * Math.sin(o.rot) + lz * Math.cos(o.rot)];
  const chunkOf = (m, x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let c = m.get(k); if (!c) m.set(k, c = { x: (Math.floor(x / CH) + .5) * CH, z: (Math.floor(z / CH) + .5) * CH, rows: new Acc(), fence: new Acc(), props: new Acc(), parts: { win: [], glass: [], plain: [], roof: [], wood: [], metal: [], floor: [], plank: [] } }); return c; };
  const chunks = new Map(), ground = {}; const gacc = (kind) => ground[kind] || (ground[kind] = new Acc());
  /* malla de suelo con superficie que sigue el terreno */
  const gridQuad = (acc, o, hw, hd, kind, sp, tint, dy = .1) => { const nx = Math.max(2, Math.ceil(hw * 2 / 5)), nz = Math.max(2, Math.ceil(hd * 2 / 5)), base = acc.n, per = sp > 0 ? sp : 8;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const lx = -hw + 2 * hw * i / nx, lz = -hd + 2 * hd * j / nz, [x, z] = toW(o, lx, lz), k = tint * (.94 + .1 * hashN(i, j, o.seed || 1)); acc.pos.push(x, T.heightAt(x, z) + dy, z); acc.col.push(k, k, k); acc.uv.push(lx / 8, lz / per); acc.n++; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + (nx + 1), c = a + 1, d = b + 1; acc.idx.push(a, b, c, b, d, c); } };
  /* franja de camino de tierra */
  const pathRibbon = (acc, pts, wd) => { const seg = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 4)); for (let k = i ? 1 : 0; k <= n; k++) seg.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, (b[0] - a[0]) / L, (b[1] - a[1]) / L]); }
    const base = acc.n; let dist = 0; seg.forEach((p, i) => { if (i) dist += Math.hypot(p[0] - seg[i - 1][0], p[1] - seg[i - 1][1]); const nx = -p[3] * wd / 2, nz = p[2] * wd / 2, wob = 1 + .06 * Math.sin(dist * .3); for (const sg of [-1, 1]) { const x = p[0] + nx * sg * wob, z = p[1] + nz * sg * wob; acc.pos.push(x, T.heightAt(x, z) + .11, z); acc.col.push(.95, .95, .95); acc.uv.push(dist / 8, sg > 0 ? 0 : .5); acc.n++; } });
    for (let i = 0; i < seg.length - 1; i++) { const a = base + i * 2; acc.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  /* surcos 3D (cintas trapezoidales que siguen el terreno) */
  const rowRibbons = (acc, f) => { const sp = f.rowSp, hgt = f.rowH, base = rgb({ wheat: '#e0c050', corn: '#62953a', plowed: '#8a6340', vineyard: '#558a30', rice: '#82bc4c' }[f.crop]), wb = sp * (f.crop === 'corn' ? .5 : .42), wt = wb * (f.crop === 'plowed' ? .35 : .55), len = f.hw * 2 - 2.8, ns = Math.max(2, Math.ceil(len / 6)), o = f;
    const k0 = Math.ceil((-f.hd + 1.4) / sp - .5), k1 = Math.floor((f.hd - 1.4) / sp - .5);
    for (let k = k0; k <= k1; k++) { const lz = (k + .5) * sp, rv = hashN(k, f.seed, 5), hh = hgt * (.88 + .24 * rv), b0 = acc.n; for (let s = 0; s <= ns; s++) { const lx = -f.hw + 1.4 + len * s / ns, [x, z] = toW(o, lx, lz), y = T.heightAt(x, z), sa = Math.sin(f.rot), ca = Math.cos(f.rot), taper = s === 0 || s === ns ? .55 : 1, vn = .88 + .24 * hashN(k, s, f.seed);
        for (const [dz, dy, shade] of [[-wb, -.05, .62], [-wt, hh * taper, 1], [wt, hh * taper, 1], [wb, -.05, .62]]) { acc.pos.push(x + sa * dz, y + dy, z + ca * dz); const q = shade * vn * (.92 + .16 * rv); acc.col.push(base[0] * q, base[1] * q, base[2] * q); acc.uv.push(0, 0); acc.n++; } }
      for (let s = 0; s < ns; s++) for (let q = 0; q < 3; q++) { const a = b0 + s * 4 + q, b = a + 1, c = a + 4, d = b + 4; acc.idx.push(a, b, c, b, d, c); } } };
  /* cercados */
  const fence = (acc, e) => { const wood = e.style === 'wood', wire = e.style === 'wire', hw = e.hw + (e.kind === 'field' ? .9 : .5), hd = e.hd + (e.kind === 'field' ? .9 : .5), o = e;
    if (e.style === 'bund') { for (const [ax, L, fixedAxis, fv] of [['x', hw * 2, 'z', hd], ['x', hw * 2, 'z', -hd], ['z', hd * 2, 'x', hw], ['z', hd * 2, 'x', -hw]]) { const n = Math.ceil(L / 4); for (let i = 0; i < n; i++) { const t0 = -L / 2 + L * (i + .5) / n, [x, z] = ax === 'x' ? toW(o, t0, fv) : toW(o, fv, t0), y = T.heightAt(x, z); acc.box(x, y + .15, z, ax === 'x' ? L / n + .2 : 1.1, .5, ax === 'x' ? 1.1 : L / n + .2, e.rot, 0, '#7d6446'); } } return; }
    const post = wood ? [.15, 1.3, '#6a4c32'] : [.09, 1.1, '#8d9296'], rail = wood ? '#8a6a45' : '#a9adb1', rails = wood ? [.55, .98] : [.35, .7, 1.05], rt = wood ? .12 : .035;
    const sides = [[-hw, hd, hw, hd, 0], [-hw, -hd, hw, -hd, 1], [hw, -hd, hw, hd, 2], [-hw, -hd, -hw, hd, 3]];
    for (const [ax, az, bx, bz, si] of sides) { const L = Math.hypot(bx - ax, bz - az), gate = e.gate === si, gl = gate ? Math.min(4.4, L * .5) : 0, g0 = (L - gl) / 2, g1 = (L + gl) / 2, runs = gate ? [[0, g0], [g1, L]] : [[0, L]], at = (t) => toW(o, ax + (bx - ax) * t / L, az + (bz - az) * t / L);
      for (const [r0, r1] of runs) { const n = Math.max(1, Math.round((r1 - r0) / (wood ? 4 : 3))); let prev = null;
        for (let i = 0; i <= n; i++) { const t = r0 + (r1 - r0) * i / n, [x, z] = at(t), y = T.heightAt(x, z); acc.box(x, y + post[1] / 2 - .1, z, post[0], post[1], post[0], e.rot, 0, post[2]);
          if (prev) { const dx = x - prev.x, dz = z - prev.z, hl = Math.hypot(dx, dz), dy = y - prev.y; for (const r of rails) acc.box((x + prev.x) / 2, (y + prev.y) / 2 + r, (z + prev.z) / 2, rt, wood ? .1 : rt, hl + .06, Math.atan2(dx, dz), Math.atan2(dy, hl), rail); } prev = { x, z, y }; } }
      if (gate) for (const t of [g0, g1]) { const [x, z] = at(t), y = T.heightAt(x, z); acc.box(x, y + .8, z, .22, 1.7, .22, e.rot, 0, '#5a3f28'); } } };
  /* ---- suelos ---- */
  const ft = new Map(); for (const f of FL.fields) { const kind = f.crop === 'plowed' ? 'plowed' : f.crop; const tint = .92 + .14 * hashN(f.seed, 9); gridQuad(gacc(kind), { x: f.x, z: f.z, rot: f.rot, seed: f.seed }, f.hw, f.hd, kind, f.rowSp, tint); ft.set(f.id, f); }
  for (const y of FL.yards) gridQuad(gacc('dirt'), { x: y.x, z: y.z, rot: y.rot, seed: 3 }, y.hw, y.hd, 'dirt', 0, .95);
  for (const e of FL.enclosures) { if (e.kind === 'field') continue; const mud = e.animal === 'pig' || e.animal === 'cow', kind = e.animal === 'sheep' ? 'pasture' : 'dirt'; gridQuad(gacc(kind), { x: e.x, z: e.z, rot: e.rot, seed: 7 }, e.hw, e.hd, kind, 0, mud ? .82 : 1); }
  for (const p of FL.paths) pathRibbon(gacc('dirt'), p.pts, p.w);
  for (const [kind, acc] of Object.entries(ground)) { if (acc.empty) continue; const m = new THREE.Mesh(acc.geometry(true), gmat(kind, (ROWS[kind] || 0))); m.receiveShadow = true; m.frustumCulled = false; m.name = 'farm_ground_' + kind; G.add(m); }
  /* ---- surcos, cercados, abrevaderos (por chunk) ---- */
  for (const f of FL.fields) if (f.rowSp > 0) rowRibbons(chunkOf(chunks, f.x, f.z).rows, f);
  for (const e of FL.enclosures) fence(chunkOf(chunks, e.x, e.z).fence, e);
  for (const t of FL.troughs) { const c = chunkOf(chunks, t.x, t.z), y = T.heightAt(t.x, t.z); c.props.box(t.x, y + .32, t.z, t.w * .5 > 1 ? .8 : .8, .64, t.w, t.rot, 0, '#7a5a3a'); c.props.box(t.x, y + .6, t.z, .56, .08, t.w - .3, t.rot, 0, '#4a86a0'); }
  /* ---- edificios ---- */
  const FF = FACTIONS[w.faction]; let bi = 0;
  for (const b of FL.buildings) { bi++; const parts = farmBuildingParts(b, FF, bi), c = chunkOf(chunks, b.position.x, b.position.z), M = new THREE.Matrix4().makeRotationY(b.rotation).setPosition(b.position.x, b.position.y, b.position.z), tag = (g) => g.setAttribute('bid', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill((bi * 7919) % 9973), 1));
    for (const p of parts) { const g = p.geo.clone(); g.applyMatrix4(M); tag(g); c.parts[p.kind].push(g); } }
  for (const c of chunks.values()) { c.meshes = [];
    if (!c.rows.empty) { const m = new THREE.Mesh(c.rows.geometry(true), rowMat); m.receiveShadow = true; m.userData.lod = 'rows'; G.add(m); c.meshes.push(m); }
    if (!c.fence.empty) { const m = new THREE.Mesh(c.fence.geometry(), viewer.mats.plank); m.receiveShadow = true; m.userData.lod = 'rows'; G.add(m); c.meshes.push(m); }
    if (!c.props.empty) { const m = new THREE.Mesh(c.props.geometry(), propMat); m.receiveShadow = true; m.castShadow = true; m.userData.lod = 'rows'; G.add(m); c.meshes.push(m); }
    for (const [kind, arr] of Object.entries(c.parts)) { if (!arr.length) continue; const geo = mergeGeometries(arr, false); if (!geo) continue; const m = new THREE.Mesh(geo, viewer.mats[kind]); m.castShadow = true; m.receiveShadow = true; m.userData.lod = 'bld'; G.add(m); c.meshes.push(m); arr.forEach((g) => g.dispose()); } }
  /* ---- instanciados: animales, arboles, pacas, tractores ---- */
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(), inst = [];
  const mkInst = (geo, mat, list, fn) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((it, i) => { const r = fn(it); q.setFromAxisAngle(up, r.rot); tmp.compose(P.set(it.x, T.heightAt(it.x, it.z) + (r.dy || 0), it.z), q, S.set(r.s, r.s, r.s)); im.setMatrixAt(i, tmp); im.setColorAt(i, r.col); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; G.add(im); inst.push(im); return im; };
  for (const kind of ['cow', 'sheep', 'pig', 'chicken']) mkInst(animalGeo(kind), propMat, FL.animals.filter((a) => a.k === kind), (a) => ({ rot: a.rot, s: a.s, col: col.setRGB(...TINT[kind][a.v % 3]) }));
  { const tint = FRUIT[w.faction] || [[1, 1, 1], [.92, 1, .86], [1, .96, .9], [.85, .95, .8]]; mkInst(fruitTreeGeo(), propMat, FL.trees.filter((t) => t.kind === 'fruit'), (t) => ({ rot: t.x * 7, s: t.s, col: col.setRGB(...tint[t.v % tint.length]) }));
    mkInst(shadeTreeGeo(), propMat, FL.trees.filter((t) => t.kind === 'shade'), (t) => ({ rot: t.x * 7, s: t.s, col: col.setRGB(.9 + .1 * (t.v % 2), 1, .9) })); }
  mkInst(baleGeo(true), propMat, FL.bales.filter((b) => b.k === 'round'), (b) => ({ rot: b.rot, s: 1, col: col.setRGB(.9 + .1 * hashN(b.x | 0, b.z | 0), .92 + .08 * hashN(b.z | 0, 3), .85 + .15 * hashN(b.x | 0, 9)) }));
  mkInst(baleGeo(false), propMat, FL.bales.filter((b) => b.k === 'square'), (b) => ({ rot: b.rot, s: 1, col: col.setRGB(.95, .95, .9) }));
  mkInst(tractorGeo(), propMat, FL.tractors, (t) => ({ rot: t.rot, s: 1, col: col.set(TRACTOR[t.c % 3]) }));
  /* ---- aspas de molino ---- */
  const rotors = []; { const rg = rotorGeo(); for (const b of FL.buildings.filter((x) => x.archetype === 'windmill')) { const m = new THREE.Mesh(rg, propMat), hub = new THREE.Vector3(0, 11.4, 3.1).applyAxisAngle(up, b.rotation); m.position.set(b.position.x + hub.x, b.position.y + hub.y, b.position.z + hub.z); m.rotation.order = 'YXZ'; m.rotation.y = b.rotation; m.castShadow = true; m.frustumCulled = false; G.add(m); rotors.push({ m, ph: b.position.x }); } }
  const farmPts = FL.farms.map((f) => ({ x: f.x, z: f.z })); let tick = 0;
  return { group: G, chunks: [...chunks.values()], rotors, inst,
    update(cam, t) { for (const r of rotors) r.m.rotation.z = t * .9 + r.ph; if ((tick++ % 10) !== 0) return;
      for (const c of chunks.values()) { const d = near(c, cam), vr = d < ROW_RANGE + 180, vb = d < 1500; for (const m of c.meshes) m.visible = m.userData.lod === 'rows' ? vr : vb; }
      const nearFarm = farmPts.some((p) => near(p, cam) < 900); for (const m of inst) m.visible = nearFarm; for (const r of rotors) r.m.visible = nearFarm; } };
}
const ROWS = { wheat: 1.1, corn: 1.5, plowed: 1.4, vineyard: 2.4, rice: .9 };
