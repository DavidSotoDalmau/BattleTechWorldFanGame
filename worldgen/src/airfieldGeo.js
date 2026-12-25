/* Pulido 50 · geometria de los aerodromos (periferia de terreno, pistas y marcas, rodajes, rampas, estructuras, cazas/aviones, luces, valla).
   Todo procedural y propio. Solo se llama si world.airfields tiene elementos (escritorio); el perfil movil no lo usa. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SM } from './mat.js';
import { addDetail } from './materials.js';
import { mk, buildParts } from './buildingGeo.js';
import { FACTIONS } from './factions.js';
import { fencePieces } from './airfield.js';

const col = new THREE.Color();
const paintG = (g, hex) => { col.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const ni = (g) => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };

/* ---------- superficies: cintas y rectangulos sobre el terreno con color por vertice ---------- */
function makeSurf(T) {
  const pos = [], cl = [], idx = [], c = new THREE.Color();
  const vtx = (x, z, dy, color) => { c.set(color); pos.push(x, T.heightAt(x, z) + dy, z); cl.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  return {
    ribbon(pts, wid, color, dy, off = 0) { const P = []; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); } P.push(pts[pts.length - 1]);
      let prev = null; P.forEach((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, cx = p[0] + nx * off, cz = p[1] + nz * off, i0 = vtx(cx + nx * wid / 2, cz + nz * wid / 2, dy, color), i1 = vtx(cx - nx * wid / 2, cz - nz * wid / 2, dy, color); if (prev) idx.push(prev[0], i0, prev[1], prev[1], i0, i1); prev = [i0, i1]; }); },
    /* rectangulo en el sistema local del aerodromo (subdividido cada ~25 m a lo largo de a) */
    rect(f, a0, a1, v0, v1, color, dy) { const n = Math.max(1, Math.ceil((a1 - a0) / 25)), m = Math.max(1, Math.ceil((v1 - v0) / 25)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A0 = a0 + (a1 - a0) * i / n, A1 = a0 + (a1 - a0) * (i + 1) / n, V0 = v0 + (v1 - v0) * j / m, V1 = v0 + (v1 - v0) * (j + 1) / m, p = [f.W(A0, V0), f.W(A1, V0), f.W(A1, V1), f.W(A0, V1)].map(([x, z]) => vtx(x, z, dy, color)); idx.push(p[0], p[2], p[1], p[0], p[3], p[2]); } },
    geo() { if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0); return g; },
  };
}
/* cifras de 7 segmentos para los numeros de cabecera: (ca, cv) = centro; el "arriba" de la cifra apunta a +a (sentido de la pista que se esta usando) */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function digit(S, f, d, ca, cv, dir, H, Wd, st, color, dy) { /* dir=+1: arriba hacia +a; -1: hacia -a. 'across' = v */
  const hh = H / 2, hw = Wd / 2, seg = { a: [hh - st / 2, 0, st, Wd], d: [-hh + st / 2, 0, st, Wd], g: [0, 0, st, Wd], b: [hh / 2, hw - st / 2, H / 2, st], c: [-hh / 2, hw - st / 2, H / 2, st], f: [hh / 2, -hw + st / 2, H / 2, st], e: [-hh / 2, -hw + st / 2, H / 2, st] };
  for (const k of SEG[d]) { const [ya, xv, la, lv] = seg[k]; const A = ca + dir * ya, V = cv + dir * xv; S.rect(f, A - la / 2, A + la / 2, V - lv / 2, V + lv / 2, color, dy); } }

export function buildAirSurfaces(w, af) {
  const T = w.terrain, f = af._f, base = makeSurf(T), marks = makeSurf(T), ASPH = '#3b3c40', TAXI = '#44454a', CONC = '#8d8c86', W = '#ecebe4', Y = '#e1b81c';
  for (const r of af.runways) { const L = r.length, WR = r.width, v = r.v, hl = L / 2;
    base.rect(f, -hl - 12, hl + 12, v - WR / 2 - 3, v + WR / 2 + 3, '#5d5c58', .04); base.rect(f, -hl, hl, v - WR / 2, v + WR / 2, ASPH, .09);
    for (const s of [-1, 1]) marks.ribbon([f.W(-hl + 1, v + s * (WR / 2 - .9)), f.W(hl - 1, v + s * (WR / 2 - .9))], .4, W, .14);
    for (let a = -hl + 40; a + 30 <= hl - 40; a += 50) marks.rect(f, a, a + 30, v - .45, v + .45, W, .14);
    for (const e of [-1, 1]) { const a0 = e * hl, dir = -e; /* hacia el interior */
      for (let k = 0; k < 12; k++) { const vv = v - WR / 2 + 2.2 + k * ((WR - 4.4) / 11); marks.rect(f, ...(e < 0 ? [a0 + 7, a0 + 37] : [a0 - 37, a0 - 7]), vv - .9, vv + .9, W, .14); }
      for (const dst of [150, 300, 450, 600].filter((q) => q < hl - 60)) for (const s of [-1, 1]) marks.rect(f, ...(e < 0 ? [a0 + dst, a0 + dst + (dst === 300 ? 40 : 22)] : [a0 - dst - (dst === 300 ? 40 : 22), a0 - dst]), v + s * (WR * (dst === 300 ? .17 : .12)) - 1.1, v + s * (WR * (dst === 300 ? .17 : .12)) + 1.1, W, .14);
      const th = af.runways[0].threshold[e < 0 ? 0 : 1], num = th.number, ca = a0 + dir * 56, Hh = 9.5;
      for (let i = 0; i < 2; i++) digit(marks, f, +num[i], ca + dir * 0, v + (i - .5) * 7.4, dir, Hh, 4.6, .9, W, .14);
      marks.rect(f, ...(e < 0 ? [a0 - 12, a0] : [a0, a0 + 12]), v - WR / 2, v + WR / 2, '#4a4b50', .09); /* sobrante pavimentado de la cabecera */ } }
  for (const tw of af.taxiways) { base.ribbon(tw.pts, tw.width + 2.2, '#5d5c58', .04); base.ribbon(tw.pts, tw.width, tw.kind === 'link' ? '#4d4e52' : TAXI, .07); marks.ribbon(tw.pts, .22, Y, .14);
    if (tw.kind === 'connector') { const q = tw.pts[1], p0 = tw.pts[0], dx = q[0] - p0[0], dz = q[1] - p0[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, hp = [q[0] - ux * 14, q[1] - uz * 14]; for (const o of [0, 1.1]) marks.ribbon([[hp[0] - uz * tw.width / 2 - ux * o, hp[1] + ux * tw.width / 2 - uz * o], [hp[0] + uz * tw.width / 2 - ux * o, hp[1] - ux * tw.width / 2 - uz * o]], .3, Y, .14); } }
  for (const ap of af.aprons) { base.rect(f, ap.a0 - 1.5, ap.a1 + 1.5, ap.v0 - 1.5, ap.v1 + 1.5, '#6c6b66', .04); base.rect(f, ap.a0, ap.a1, ap.v0, ap.v1, CONC, .085);
    for (const s of ap.stands) { const dir = s.size === 'airliner' ? 1 : 1, v0 = s.v - (s.size === 'airliner' ? 42 : 20), v1 = s.v + (s.size === 'airliner' ? 24 : 22); marks.ribbon([f.W(s.a, v0), f.W(s.a, v1)], .22, Y, .14); const hw = s.size === 'airliner' ? 20 : 9; marks.ribbon([f.W(s.a - hw, s.v - (s.size === 'airliner' ? 22 : 10)), f.W(s.a + hw, s.v - (s.size === 'airliner' ? 22 : 10))], .22, W, .14); } }
  if (af.parking) { const p = af.parking; base.rect(f, p.a0 - 2, p.a1 + 2, p.v0 - 2, p.v1 + 2, '#5d5c58', .04); base.rect(f, p.a0, p.a1, p.v0, p.v1, '#4a4b4f', .085);
    for (let row = 0; row < 4; row++) for (let a = p.a0 + 2; a <= p.a1 - 2; a += 6) marks.rect(f, a - .06, a + .06, 79 + row * 13, 79 + row * 13 + 5.2, W, .14); }
  /* acera y plaza frente a la terminal + carretera de acceso */
  if (af.kind === 'civil') base.rect(f, -150, 150, 134, 142, '#9a978f', .06);
  if (af.access) { base.ribbon(af.access.pts, af.access.width + 1.6, '#8a877f', .04); base.ribbon(af.access.pts, af.access.width, '#4a4c52', .07); marks.ribbon(af.access.pts, .18, '#d8d2a6', .14); }
  return { base: base.geo(), marks: marks.geo() };
}

/* ---------- estructuras ---------- */
const mat4 = (x, y, z, rot) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(rot));
const pcs = (parts, M, out) => { for (const p of parts) { const g = p.geo.clone(); g.applyMatrix4(M); out.push({ geo: g, kind: p.kind }); } };
function solid(g, color, kind = 'plain') { return { geo: paintG(ni(g), color), kind }; }
const bxG = (w, h, d, x, y, z, color, kind = 'plain', ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return solid(g, color, kind); };
const cylZ = (r, len, x, y, z, color, kind = 'metal', r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, len, 10); g.rotateX(Math.PI / 2); g.translate(x, y, z); return solid(g, color, kind); }; /* eje z (+ hacia r2) */

function jetParts(kind, seed) {
  const out = [];
  if (kind === 'fighter') { const G = '#7a828b', D = '#4b5159', dk = '#23262b';
    out.push(bxG(1.7, 1.5, 12.5, 0, 1.9, 0, G), solid((() => { const g = new THREE.ConeGeometry(.85, 4.2, 8); g.rotateX(Math.PI / 2); g.translate(0, 1.9, 8.3); return g; })(), D), bxG(.9, .55, 2.6, 0, 2.95, 2.8, '#1b2a36', 'glass'), bxG(9.2, .18, 4.6, 0, 1.75, -1.2, G), bxG(4.6, .15, 2.2, 0, 1.8, -5.4, G));
    for (const s of [-1, 1]) { out.push(bxG(.18, 2.8, 2.2, s * 1.1, 3.1, -5.2, D, 'plain', 0, -s * .28), cylZ(.62, 4.6, s * .85, 1.75, -5.2, dk), bxG(.9, .8, 3, s * 1.25, 1.6, 2.2, dk), bxG(.2, .2, 1.6, s * 4.4, 1.75, -.6, '#a3141c')); } }
  else { const Wt = '#e9ebee', st = ['#c8202a', '#1b4f9c', '#1f7a4d', '#444a52'][seed % 4];
    out.push(cylZ(2.1, 34, 0, 4.1, 0, Wt), solid((() => { const g = new THREE.SphereGeometry(2.1, 12, 8); g.scale(1, 1, 1.5); g.translate(0, 4.1, 17); return g; })(), Wt), solid((() => { const g = new THREE.ConeGeometry(2.1, 7, 10); g.rotateX(-Math.PI / 2); g.translate(0, 4.5, -20.5); return g; })(), Wt),
      bxG(.12, .5, 26, 2.12, 5, 1, '#14202b', 'glass'), bxG(.12, .5, 26, -2.12, 5, 1, '#14202b', 'glass'), bxG(.12, .5, 26, 0, 3.0, 0, st), bxG(.4, 7, 5.5, 0, 6.6, -16, st, 'plain', 0), bxG(12, .3, 3.2, 0, 4.4, -17, Wt));
    for (const s of [-1, 1]) { out.push(bxG(17, .45, 4.8, s * 9.4, 3.3, 2, Wt, 'plain', -s * .42), cylZ(1.15, 4.6, s * 7, 2.1, 5, '#9aa0a8')); out.push(bxG(.3, 1.6, 2.2, s * 17, 4.9, -3, st, 'plain', -s * .42)); } }
  return out;
}

/* edificios con estilo de faccion para la terminal */
function terminalParts(style, w, d, h, seed) {
  const A = mk({ seed }), WALL = { curved_jp: '#d9d3c4', pavilion: '#b8bfb4', neoclassical: '#e6dfcc', industrial: '#8a9098', modern: '#e2cba2' }[style] || '#d0d0d0';
  A.box(0, 0, 0, w, h, d, WALL, style === 'industrial' ? 'glass' : 'win'); A.box(0, 0, d / 2 + 3, w * .94, 1, 6, '#6d6a64', 'floor');
  if (style === 'curved_jp') { A.arch(0, h, 0, w * 1.06, 12, d * 1.25, '#2d3036'); A.arch(0, h + .3, 0, w * 1.04, 11, d * 1.2, '#7a808a'); A.box(0, h - .6, d / 2 + 3, w * 1.02, .8, 8, '#3a2a22', 'wood'); for (let i = -6; i <= 6; i++) A.cyl(i * w / 13.5, 0, d / 2 + 6.2, .45, h - .5, '#3a2a22', 'wood', 8); for (let i = -4; i <= 4; i++) A.box(i * w / 8.6, 0, d / 2 + .1, w / 10, h * .72, .3, '#18242d', 'glass'); }
  else if (style === 'pavilion') { A.hip(0, h, 0, w * 1.12, 9, d * 1.2, '#2f6b52'); A.hip(0, h + 8, 0, w * .62, 7, d * .8, '#2f6b52'); A.box(0, h + 14.6, 0, w * .2, .7, d * .3, '#c9a64a', 'plain'); for (const sx of [-1, 1]) A.hip(sx * w * .44, h, 0, w * .26, 6, d * 1.1, '#23402f'); for (let i = -6; i <= 6; i++) A.cyl(i * w / 13.5, 0, d / 2 + 5, .5, h - .3, '#a3141c', 'plain', 8); A.box(0, h - .5, d / 2 + 5, w * .96, .9, 1.2, '#c9a64a', 'plain'); }
  else if (style === 'neoclassical') { const n = 8; for (let i = 0; i < n; i++) A.cyl((i - (n - 1) / 2) * w * .09, 0, d / 2 + 4, .9, h - 1, '#efe9d8', 'plain', 12); A.box(0, h - 1, d / 2 + 3, w * .72, 1.4, 7, '#d8d0bc', 'plain'); A.gable(0, h + .4, d / 2 + 3, w * .72, 5, 7, '#c9b998'); A.box(0, h, 0, w, .9, d, '#8a8478', 'plain'); A.dome(0, h + .9, 0, d * .34, '#4d6b66'); A.cyl(0, h + .9 + d * .34, 0, .5, 4, '#c8a548', 'metal', 8); for (let i = -3; i <= 3; i++) A.box(i * w * .13, 0, d / 2 + .1, w * .06, h * .7, .3, '#1b2a34', 'glass'); }
  else if (style === 'industrial') { for (let i = 0; i < 7; i++) A.gable(-w / 2 + (i + .5) * w / 7, h, 0, w / 7, 4.5, d, '#5b6168'); for (let i = 0; i <= 7; i++) A.box(-w / 2 + i * w / 7, 0, d / 2 + .15, .5, h + 2, .5, '#394048', 'metal'); A.box(0, h * .55, d / 2 + .25, w, .4, .5, '#394048', 'metal'); A.box(w * .38, h, 0, 8, 10, 8, '#6a7078', 'plain'); }
  else { for (let i = 0; i < 5; i++) A.arch(-w * .4 + i * w * .2, h, 0, w * .2, 7, d * 1.05, i % 2 ? '#a24b2d' : '#b5623e'); A.box(0, h - .6, d / 2 + 3, w * 1.02, .8, 7, '#8c3f27', 'plain'); for (let i = -5; i <= 5; i++) A.cyl(i * w / 11.5, 0, d / 2 + 5.5, .4, h - .6, '#f4f0f7', 'plain', 8); for (let i = -4; i <= 4; i++) A.box(i * w / 8.6, 0, d / 2 + .1, w / 10, h * .7, .3, '#1b2a34', 'glass'); }
  return A.parts;
}
function wingParts(w, d, h, seed) { const A = mk({ seed }); A.box(0, 0, 0, w, h, d, '#c9ccd0', 'win'); A.box(0, h, 0, w + 1.2, .7, d + 1.2, '#3a3e44', 'plain'); A.box(0, 0, -d / 2 - 1, w, 1, 2, '#6d6a64', 'floor'); for (const sx of [-1, 1]) { A.cyl(sx * (w / 2 + 6), 0, 0, 9, h + 2.5, '#d8dce0', 'glass', 16); A.cyl(sx * (w / 2 + 6), h + 2.5, 0, 9.6, .6, '#3a3e44', 'plain', 16); } return A.parts; }
function towerParts(w, d, h, seed) { const A = mk({ seed }); A.box(0, 0, 0, w + 4, 7, d + 4, '#a9aaa4', 'plain'); A.cyl(0, 7, 0, 2.5, h - 14, '#b8b9b2', 'plain', 12, 2.2); A.box(0, h - 7, 0, 9, 4.4, 9, '#14232e', 'glass'); A.box(0, h - 2.6, 0, 10.4, .8, 10.4, '#5c5f63', 'plain'); A.cyl(0, h - 1.8, 0, .25, 6, '#c0c3c8', 'metal', 6); A.box(2.6, h - 1.8, 2.6, .5, 4, .5, '#c0c3c8', 'metal'); A.box(0, h - 3.4, 0, 10, .3, 10, '#a3141c', 'plain'); return A.parts; }
function bridgeParts(len, seed) { const A = mk({ seed }); A.box(0, 4.2, len / 2, 3.2, 3, len, '#d4d8dc', 'metal'); A.box(0, 4.2, len, 4.4, 3.2, 4, '#9aa0a8', 'metal'); A.box(0, 0, 3, .5, 4.2, .5, '#8a8e94', 'metal'); A.box(0, 0, len - 2, .5, 4.2, .5, '#8a8e94', 'metal'); return A.parts; }

export function buildAirStructures(w, af, kindsOut) {
  const F = FACTIONS[w.faction], T = w.terrain, f = af._f, parts = [];
  for (const b of af.buildings) { const M = mat4(b.position.x, T.heightAt(b.position.x, b.position.z) > b.position.y ? b.position.y : b.position.y, b.position.z, b.rotation), D = b.dimensions;
    if (b.archetype === 'hangar') { const bb = { archetype: 'hangar', dimensions: D, seed: b.seed, door: { side: 0, drop: 0 } }; pcs(buildParts(bb, F.palette, F), M, parts); }
    else if (b.archetype === 'tower') pcs(towerParts(D.width, D.depth, D.height, b.seed), M, parts);
    else if (b.archetype === 'terminal_main') pcs(terminalParts(b.style, D.width, D.depth, D.height, b.seed), M, parts);
    else if (b.archetype === 'terminal_wing') pcs(wingParts(D.width, D.depth, D.height, b.seed), M, parts); }
  for (const br of af.bridges || []) pcs(bridgeParts(br.len, 5), mat4(br.x, af.level, br.z, br.heading), parts);
  af.aircraft.forEach((a, i) => pcs(jetParts(a.kind, i + 1), mat4(a.x, a.y + .05, a.z, a.heading), parts));
  if (af.parking) { const pal = ['#c8c8c8', '#2d3a4a', '#9b1c1f', '#1d1d20', '#e8e4d8', '#3f6b48', '#a8892c', '#5a5f66']; af.parking.cars.forEach((c) => { const M = mat4(c.x, af.level + .05, c.z, c.heading), cc = pal[c.color % 8]; parts.push(...[bxG(1.8, .7, 4.3, 0, .55, 0, cc), bxG(1.6, .6, 2.2, 0, 1.15, -.2, '#1b2530', 'glass')].map((p) => { p.geo.applyMatrix4(M); return p; })); }); }
  for (const w2 of af.windsocks) { const M = mat4(w2.x, T.heightAt(w2.x, w2.z), w2.z, 0); const g = [bxG(.14, 7, .14, 0, 3.5, 0, '#d8dce0', 'metal'), solid((() => { const c = new THREE.ConeGeometry(.9, 3.6, 8, 1, true); c.rotateZ(-Math.PI / 2); c.translate(1.8, 7, 0); return c; })(), '#ff7a1a', 'plain')]; for (const p of g) { p.geo.applyMatrix4(M); parts.push(p); } }
  /* valla: postes (instanciados aparte) y travesanos */
  for (const pc of fencePieces(af)) for (const hy of [.5, 1.2, 2.1]) { const g = new THREE.BoxGeometry(pc.len, .06, .05); g.rotateY(pc.rot); g.translate(pc.x, T.heightAt(pc.x, pc.z) + hy, pc.z); parts.push(solid(g, '#8d9298', 'metal')); }
  return parts;
}
export function fencePostMatrices(w, af) { const T = w.terrain, out = []; for (const pc of fencePieces(af)) { const n = Math.max(1, Math.round(pc.len / 6)); for (let i = 0; i <= n; i++) { const t = i / n, x = pc.x0 + (pc.x1 - pc.x0) * t, z = pc.z0 + (pc.z1 - pc.z0) * t; out.push([x, T.heightAt(x, z), z]); } } return out; }

/* ---------- luces ---------- */
export function airLights(w, af) {
  const f = af._f, T = w.terrain, L = { white: [], green: [], red: [], blue: [], amber: [] }, at = (c, x, z, dy) => L[c].push([x, T.heightAt(x, z) + dy, z]);
  for (const r of af.runways) { const hl = r.length / 2, v = r.v, WR = r.width;
    for (let a = -hl; a <= hl + .1; a += 60) for (const s of [-1, 1]) { const [x, z] = f.W(a, v + s * (WR / 2 + .9)); at('white', x, z, .22); }
    for (let a = -hl + 15; a <= hl - 15; a += 30) { const [x, z] = f.W(a, v); at(Math.abs(a) > hl - 200 ? 'amber' : 'white', x, z, .12); }
    for (const e of [-1, 1]) for (let k = 0; k < 10; k++) { const vv = v - WR / 2 + 2 + k * ((WR - 4) / 9), [x, z] = f.W(e * hl, vv), [x2, z2] = f.W(e * (hl + 2.5), vv); at('green', x, z, .15); at('red', x2, z2, .15); } }
  for (const tw of af.taxiways) { if (tw.kind === 'link') { for (let i = 0; i < tw.pts.length - 1; i += 4) for (const s of [-1, 1]) { const a = tw.pts[i], b = tw.pts[i + 1], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = a[0] - (b[1] - a[1]) / Ln * s * (tw.width / 2 + 1), z = a[1] + (b[0] - a[0]) / Ln * s * (tw.width / 2 + 1); at('blue', x, z, .2); } continue; }
    const a = tw.pts[0], b = tw.pts[tw.pts.length - 1], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(Ln / 30); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const t = n ? i / n : 0, x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / Ln * s * (tw.width / 2 + 1), z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / Ln * s * (tw.width / 2 + 1); at('blue', x, z, .2); } }
  return L;
}

/* ---------- ensamblado: devuelve un THREE.Group listo ---------- */
export function buildAirfieldGroup(viewer, w) {
  const grp = new THREE.Group(), T = w.terrain, F = FACTIONS[w.faction], lights = [];
  const surfMat = (po) => new SM({ vertexColors: true, roughness: .93, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: po, polygonOffsetUnits: po });
  const mBase = surfMat(-3), mMarks = surfMat(-7); mMarks.roughness = .7;
  for (const af of w.airfields) {
    const s = buildAirSurfaces(w, af); if (s.base) { const m = new THREE.Mesh(s.base, mBase); m.receiveShadow = true; m.name = af.id + ':base'; grp.add(m); } if (s.marks) { const m = new THREE.Mesh(s.marks, mMarks); m.receiveShadow = true; m.name = af.id + ':marks'; grp.add(m); }
    const parts = buildAirStructures(w, af), by = {}; for (const p of parts) (by[p.kind] || (by[p.kind] = [])).push(ni(p.geo));
    for (const k of Object.keys(by)) { const g = mergeGeometries(by[k], false); if (!g) continue; const m = new THREE.Mesh(g, viewer.mats[k] || viewer.mats.plain); m.castShadow = true; m.receiveShadow = true; m.name = af.id + ':' + k; grp.add(m); }
    /* postes de valla instanciados */
    const posts = fencePostMatrices(w, af); if (posts.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, 2.3, .12).translate(0, 1.15, 0), new SM({ color: '#6d7278', roughness: .8, metalness: .3 }), posts.length), M = new THREE.Matrix4(); posts.forEach((p, i) => { M.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, M); }); im.name = af.id + ':posts'; grp.add(im); }
    const L = airLights(w, af); af.lights.counts = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.length]));
    for (const [c, list] of Object.entries(L)) { if (!list.length) continue; const base = { white: '#fff6dc', green: '#35e070', red: '#ff3a2a', blue: '#4a7dff', amber: '#ffb12a' }[c], mt = new THREE.MeshBasicMaterial({ color: base }), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .35, .5), mt, list.length), M = new THREE.Matrix4(); list.forEach((p, i) => { M.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, M); }); im.name = af.id + ':lights_' + c; im.userData.base = new THREE.Color(base); grp.add(im); lights.push(im); }
  }
  /* de dia las luces se apagan (gris), de noche brillan; sin luces reales */
  const api = { lights, set(win) { const k = Math.max(0, Math.min(1, (win - .1) / .6)); for (const im of lights) im.material.color.copy(im.userData.base).multiplyScalar(.28 + .72 * k); } };
  return { group: grp, api };
}

/* ---------- terreno de las periferias ---------- */
export function buildExtTerrain(viewer, w) {
  const T = w.terrain, F = FACTIONS[w.faction], grp = new THREE.Group(), grass = new THREE.Color(F.id === 'steiner' ? '#5d6e52' : F.id === 'marik' ? '#9a9a62' : F.id === 'davion' ? '#6a8f4e' : '#587a46'), dry = new THREE.Color('#7f8a58'), rock = new THREE.Color('#7b756c'), c = new THREE.Color();
  for (const e of T.exts) { const pos = new Float32Array(e.w * e.h * 3), colr = new Float32Array(e.w * e.h * 3), idx = [];
    for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) { const x = e.x0 + i * T.cell, z = e.z0 + j * T.cell, h = T.heightAt(x, z), k = (j * e.w + i) * 3, sl = T.slopeAt(x, z); pos[k] = x; pos[k + 1] = h; pos[k + 2] = z; c.copy(grass); if (h < 1.4) c.set('#bfb08a'); else if (sl > .4) c.copy(rock); else if (sl > .22) c.lerp(rock, .5); const v = e.vOf(x, z); c.lerp(dry, Math.min(1, v / 200) * .45); c.multiplyScalar(.92 + .16 * ((Math.sin(x * .13) * Math.cos(z * .14)) * .5 + .5)); colr[k] = c.r; colr[k + 1] = c.g; colr[k + 2] = c.b; }
    for (let j = 0; j < e.h - 1; j++) for (let i = 0; i < e.w - 1; i++) { const a = j * e.w + i, b = a + 1, d = a + e.w, q = d + 1; idx.push(a, d, b, b, d, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const tm = addDetail(new SM({ vertexColors: true, roughness: 1 }), { a: 'grass_path_2', b: 'rock_boulder_cracked', scaleA: .22, scaleB: .12, str: .9, nk: 1, fade: 380, wet: viewer.wet }); (viewer.extraMats || (viewer.extraMats = [])).push(tm);
    const m = new THREE.Mesh(viewer.safeIdx ? viewer.safeIdx(g) : g, tm); m.receiveShadow = true; m.name = 'ext_terrain'; grp.add(m);
    /* agua de la periferia (el rio/mar de la ciudad se sigue dentro de la plataforma) */
    if (e.H.some((h) => h < .1)) { const wm = new THREE.Mesh(new THREE.PlaneGeometry(e.x1 - e.x0, e.z1 - e.z0), new SM({ color: '#2d5f7a', roughness: .06, metalness: .25, transparent: true, opacity: .86 })); wm.rotation.x = -Math.PI / 2; wm.position.set((e.x0 + e.x1) / 2, -.05, (e.z0 + e.z1) / 2); grp.add(wm); } }
  return grp;
}
