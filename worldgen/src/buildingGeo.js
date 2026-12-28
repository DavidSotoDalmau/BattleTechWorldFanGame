/* Geometria procedural de las familias arquitectonicas. Devuelve partes {geo,wall:'win'|'plain'|'roof'} en coordenadas locales:
   origen en el centro de la base, +z = fachada. Las dimensiones salen del edificio del modelo de mundo. */
import * as THREE from 'three';
import { stream } from './rng.js';
import { buildMall, buildShopRow } from './mallGeo.js';
import { buildVenueBuilding } from './venueGeo.js';
import { shopSidesOf } from './frontSides.js';
import * as AG from './antiguosGeo.js';
import { buildPalace } from './palaceCompound.js';
import { buildImperialHall } from './hallGeo.js';
import { buildTemple } from './templeGeo.js';
import { hipRoof } from './palaceGeo.js';
import { buildGate, buildCastle, classicDress } from './culturalGeo.js';
import { identityBuild, IDENTITY_ARCHETYPES, IDENTITY_NODOOR } from './identityGeo.js';
import { padLayout, LEOPARD_OUTLINE } from './padLayout.js';

const col = new THREE.Color();
function paint(g, hex) { col.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function uvPlank(g) { const p = g.parameters, dims = [[p.depth, p.height], [p.depth, p.height], [p.width, p.depth], [p.width, p.depth], [p.width, p.height], [p.width, p.height]], uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / 1.2, uv.getY(i) * dims[f][1] / 1.2); } return g; }
function uvWall(g, off = [0, 0]) { /* uv: ventanas de ~4 m x ~3.6 m, la textura tiene 8x8 ventanas; caras px,nx (d,h) pz,nz (w,h) py,ny (w,d) */
  const p = g.parameters, dims = [[p.depth, p.height], [p.depth, p.height], [p.width, p.depth], [p.width, p.depth], [p.width, p.height], [p.width, p.height]], uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * Math.max(2, Math.round(dims[f][0] / 4)) / 8 + off[0], uv.getY(i) * Math.max(2, Math.round(dims[f][1] / 3.6)) / 8 + off[1]); } return g; }
function mixHex(a, b, k) { const A = new THREE.Color(a), B = new THREE.Color(b); return '#' + A.lerp(B, k).getHexString(); }
/* separa de una geometria no indexada la cara f (0..5 = px,nx,py,ny,pz,nz) del resto */
function splitFace(g, f) { const out = { rest: new THREE.BufferGeometry(), face: new THREE.BufferGeometry() }, a = g.attributes;
  for (const k of ['position', 'normal', 'uv']) { const it = a[k].itemSize, arr = a[k].array, v0 = f * 6 * it, v1 = (f + 1) * 6 * it, face = arr.slice(v0, v1), rest = new Float32Array(arr.length - face.length); rest.set(arr.subarray(0, v0), 0); rest.set(arr.subarray(v1), v0);
    out.face.setAttribute(k, new THREE.BufferAttribute(face, it)); out.rest.setAttribute(k, new THREE.BufferAttribute(rest, it)); } return out; }
export function mk(P) {
  let cnt = 0; const hs = (n) => { let h = Math.imul((P.seed || 1) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n + 1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }, offs = () => { const n = cnt++; return [Math.floor(hs(n * 2) * 8) / 8, Math.floor(hs(n * 2 + 1) * 8) / 8]; }; const parts = [], rot = (g, ry) => { if (ry) g.rotateY(ry); return g; };
  const finish = (g, color, kind) => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); paint(g, color); parts.push({ geo: g, kind, l1: !!api.l1, ...(api.noL1 ? { noL1: true } : {}) }); };
  const api = {
    parts,
    box(x, y, z, w, h, d, color, kind = 'win', ry = 0) { const g = new THREE.BoxGeometry(w, h, d); kind === 'plank' ? uvPlank(g) : uvWall(g, offs()); g.translate(0, h / 2, 0); rot(g, ry); g.translate(x, y, z);
      if (kind === 'win' || kind === 'glass') { /* nunca ventanas en una cara superior: la tapa va aparte, lisa y mas oscura */
        const ng = g.toNonIndexed(), top = splitFace(ng, 2); finish(top.rest, color, kind); finish(top.face, mixHex(color, '#5d6065', .6), 'plain'); return; }
      finish(g, color, kind); },
    tbox(x, y, z, w, h, d, color, rx = 0, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); rot(g, ry); g.translate(x, y, z); finish(g, color, 'plain'); },
    disc(x, y, z, r, t, color, seg = 12, kind = 'plain') { const g = new THREE.CylinderGeometry(r, r, t, seg, 1); g.rotateX(Math.PI / 2); g.translate(x, y, z); finish(g, color, kind); },
    pyramid(x, y, z, w, h, d, color, ry = 0) { const g = new THREE.ConeGeometry(.7071, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(0, h / 2, 0); rot(g, ry); g.translate(x, y, z); finish(g, color, 'roof'); },
    hip(x, y, z, w, h, d, color, ry = 0) { const g = new THREE.CylinderGeometry(.35, .7071, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(0, h / 2, 0); rot(g, ry); g.translate(x, y, z); finish(g, color, 'roof'); },
    gable(x, y, z, w, h, d, color, ry = 0, wall = null) { /* prisma triangular con cumbrera a lo largo de x */
      const hw = w / 2, hd = d / 2, v = [[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd], [-hw, h, 0], [hw, h, 0]], t = [[0, 2, 3], [0, 1, 2], [0, 3, 4], [3, 5, 4], [3, 2, 5], [1, 5, 2], [0, 5, 1], [0, 4, 5]];
      /* Pulido 66: las aguas llevan tejas; los hastiales (triangulos verticales) son fachada lisa, no tejado */
      const mk = (faces) => { const pos = []; for (const f of faces) for (const i of f) pos.push(...v[i]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); rot(g, ry); g.translate(x, y, z); return g; };
      finish(mk(t.filter((f, i) => i !== 2 && i !== 5)), color, 'roof'); finish(mk([t[2], t[5]]), wall || color, 'plain'); },
    cyl(x, y, z, r, h, color, kind = 'plain', seg = 10, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, h, seg, 1); g.translate(0, h / 2, 0); g.translate(x, y, z); finish(g, color, kind); },
    dome(x, y, z, r, color) { const g = new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.translate(x, y, z); finish(g, color, 'roof'); },
    flat(x, y, z, w, d, color, ry = 0) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); rot(g, ry); g.translate(x, y, z); finish(g, color, 'floor'); }, /* decal plano (2 triangulos): marcas pintadas */
    cone(x, y, z, r, h, color, seg = 6) { const g = new THREE.ConeGeometry(r, h, seg); g.translate(0, h / 2, 0); g.translate(x, y, z); finish(g, color, 'roof'); },
    raw(g, kind = 'roof') { if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); parts.push({ geo: g, kind, l1: !!api.l1, ...(api.noL1 ? { noL1: true } : {}) }); }, /* Pulido 56: geometria propia (tejados con aleros curvos) con color por vertice */
    arch(x, y, z, w, h, d, color) { const g = new THREE.CylinderGeometry(1, 1, d, 14, 1, false, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); g.scale(w / 2, h, 1); g.translate(x, y, z); finish(g, color, 'roof'); },
  };
  return api;
}

/* --- familias --- */
const tiers = (A, P, pal, roofCol, bodyCol, n, w, d, hh, curve) => { let y = 0; for (let i = 0; i < n; i++) { const k = 1 - i * .13, ww = w * k, dd = d * k; A.box(0, y, 0, ww * .86, hh, dd * .86, bodyCol, 'plain'); A.hip(0, y + hh, 0, ww * 1.25, hh * .55, dd * 1.25, roofCol); y += hh * 1.45; } return y; };
/* rampa de los edificios industriales cuando el terreno queda mas bajo que la puerta: n escalones de huella tr */
export const indRamp = (drop) => { const n = Math.min(26, Math.max(2, Math.ceil(drop / .2))), tr = .9; return { n, tr, rise: drop / n, L: n * tr }; };
export function buildParts(b, pal, F) {
  const { width: w, height: h, depth: d } = b.dimensions, r = stream(b.seed || 1, 'geo'), r2 = stream(b.seed || 1, 'det'), A = mk(b), W = () => r.pick(pal.wall), R = () => r.pick(pal.roof), arc = b.archetype;
  const cont = (n) => Math.max(1, Math.round(n));
  const GL = ['#5b7690', '#4a6a62', '#6a7482', '#3d5568', '#7a8a99', '#4b5f7a'];
  const tower = (glass) => { const kind = glass ? 'glass' : 'win', body = glass ? r.pick(GL) : W(), podH = Math.min(14, Math.max(7.2, h * .09)), H = h - podH, dark = '#2d3036', v = w >= 26 && r.chance(.28) ? 2 : r.chance(.4) ? 1 : 0;
    A.box(0, 0, 0, w, podH, d, glass ? '#2c3944' : '#6b6a66', 'plain'); A.box(0, 1.2, 0, w * 1.002, podH - 2.4, d * 1.002, glass ? '#3a5064' : W(), kind); A.box(0, podH - .5, 0, w * 1.03, .9, d * 1.03, dark, 'plain');
    shopfront();
    const bands = (tw, td, y0, hh) => { for (let y = y0 + 28.8; y < y0 + hh - 4; y += 28.8) A.box(0, y, 0, tw + .5, .45, td + .5, dark, 'plain'); };
    const fins = (tw, td, y0, hh) => { const n = Math.max(1, Math.floor(tw / 8)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (tw / n); A.box(x, y0, td / 2 + .1, .5, hh, .45, dark, 'plain'); A.box(x, y0, -td / 2 - .1, .5, hh, .45, dark, 'plain'); } };
    if (v === 0) { const tw = w * .86, td = d * .86, sh = H * .9; A.box(0, podH, 0, tw, sh, td, body, kind); bands(tw, td, podH, sh); fins(tw, td, podH, sh); let y = podH + sh; A.box(0, y, 0, tw * .72, H * .06, td * .72, dark, 'plain'); y += H * .06; A.box(0, y, 0, tw * .46, H * .04, td * .46, '#3a3d44', 'plain'); y += H * .04; A.cyl(tw * .1, y, 0, .3, H * .1, '#9aa0a8', 'plain', 6); A.box(-tw * .15, y, td * .08, 3, 1.8, 2.4, '#8c8f94', 'plain'); }
    else if (v === 1) { const fr = [.42, .27, .19, .12], sc = [.9, .75, .6, .44]; let y = podH; fr.forEach((f, i) => { const tw = w * sc[i], td = d * sc[i], hh = H * f * .96; A.box(0, y, 0, tw, hh, td, body, kind); for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(sx * (tw / 2 - .35), y, sz * (td / 2 - .35), .9, hh, .9, dark, 'plain'); A.box(0, y + hh, 0, tw * 1.04, .8, td * 1.04, dark, 'plain'); y += hh + .8; });
      A.box(0, y, 0, w * .2, H * .04, d * .2, '#3a3d44', 'plain'); A.cyl(0, y + H * .04, 0, .3, H * .16, '#9aa0a8', 'plain', 6); }
    else { const tw = w * .4, td = d * .84; for (const [sx, k] of [[-1, .9], [1, .74]]) { const hh = H * k, x = sx * w * .24; A.box(x, podH, 0, tw, hh, td, body, kind); A.box(x, podH + hh, 0, tw * 1.05, 1, td * 1.05, dark, 'plain'); A.box(x, podH + hh + 1, 0, tw * .5, H * .05, td * .5, '#3a3d44', 'plain'); A.cyl(x, podH + hh + 1 + H * .05, 0, .28, H * .09, '#9aa0a8', 'plain', 6); for (const sz of [-1, 1]) A.box(x, podH, sz * (td / 2 + .1), .6, hh, .5, dark, 'plain'); }
      A.box(0, podH + H * .5, 0, w * .12, 5, td * .5, glass ? '#4a6075' : body, kind); } };
  const clutter = (y) => { const n = 2 + Math.floor(r.range(0, 4)); for (let i = 0; i < n; i++) { const bw = r.range(1.4, 3.2), bd = r.range(1.2, 2.6), bh = r.range(.8, 1.8), x = r.range(-w * .3, w * .3), z = r.range(-d * .3, d * .3); A.box(x, y, z, bw, bh, bd, r.pick(['#8c8f94', '#a5a8ad', '#6f7378']), 'plain'); }
    if (r.chance(.45)) A.cyl(r.range(-w * .25, w * .25), y, r.range(-d * .25, d * .25), 1, 2.4, '#7d6f62', 'plain', 12); if (r.chance(.6)) A.cyl(r.range(-w * .3, w * .3), y, r.range(-d * .3, d * .3), .07, r.range(3, 7), '#3a3d42', 'plain', 4); };
  /* locales comerciales en planta baja: escaparate de cristal, cartel con motivo, toldo a rayas y puerta. Variedad por el stream r del edificio. */
  const SHOPS = [
    { n: 'fruteria', sign: '#2f7d32', awn: ['#2f7d32', '#f1f1e6'], motif: 'fruit' }, { n: 'ropa', sign: '#8e1f6b', awn: ['#222226', '#e8e8e8'], motif: 'cloth' },
    { n: 'telefonia', sign: '#1b5fb4', awn: ['#1b5fb4', '#dfe8f2'], motif: 'phone' }, { n: 'farmacia', sign: '#0e8a55', awn: ['#0e8a55', '#f4f4f0'], motif: 'cross' },
    { n: 'cafeteria', sign: '#5a3a22', awn: ['#a3261f', '#efe3c8'], motif: 'cup' }, { n: 'panaderia', sign: '#c9792a', awn: ['#c9792a', '#f3e2bd'], motif: 'bread' },
    { n: 'floristeria', sign: '#c04a7e', awn: ['#c04a7e', '#f3dfe8'], motif: 'flower' }, { n: 'libreria', sign: '#3a3f8f', awn: ['#3a3f8f', '#e6d9a8'], motif: 'books' },
  ];
  /* Locales comerciales en planta baja: escaparate, cartel con motivo, toldo a rayas y puerta, en TODOS los lados con calle (shopSidesOf):
     cada lado se dibuja como una fachada +z (largo L, fondo dep) y se gira con rotateY(lado·π/2). No se repite el tipo de tienda en lados contiguos
     y las esquinas llevan una tienda mas grande que envuelve el vertice (mismo local en ambos lados, pilar y cartel a 45 grados). El lado de la
     puerta principal (b.door.side, 0 por defecto) conserva el hueco de la puerta. Todo sale del stream r del edificio (determinista). */
  const shopfront = () => { const sides = shopSidesOf(b), set = new Set(sides), dr0 = b.door || { side: 0 }, big = h > 30 || w > 22 || !!b.landmark, dw0 = big ? 4.4 : 2.1, gh = 4.3, ck = {}, endK = {};
    const frame = '#2b2e33', ALU = '#b4b9bf', arcadeFam = arc === 'neoclassical' || arc === 'arcade_row';
    for (const s of sides) if (sides.length > 1 && set.has((s + 1) % 4)) ck[s] = Math.floor(r.next() * SHOPS.length); /* tienda de esquina entre la derecha de s y la izquierda de s+1 */
    const kindFor = (avoid, last) => { let k, g = 0; do { k = Math.floor(r.next() * SHOPS.length); } while ((k === last || avoid.includes(k)) && ++g < 12); return k; };
    for (const s of sides) { const L = s % 2 ? d : w, dep = s % 2 ? w : d, zf = dep / 2, p0 = A.parts.length, arcadeSide = arcadeFam && s === 0, gap = (dr0.side || 0) === s ? dw0 / 2 + (big ? 2.2 : 1.6) : 0;
      const segs = gap ? [[-L / 2 + .5, -gap], [gap, L / 2 - .5]] : [[-L / 2 + .5, L / 2 - .5]], cL = ck[(s + 3) % 4] !== undefined, cR = ck[s] !== undefined; let last = -1; endK[s] = {};
      A.box(0, 0, zf + .04, L * 1.004, gh + .1, .14, '#3a3d43', 'plain'); /* zocalo oscuro continuo */
      /* Pulido 68: escaparate con profundidad: cristal adelantado, montantes y travesano, fondo, suelo y baldas con producto segun el tipo de tienda */
      const display = (S, cx, gw, dx, dwd, rightDoor, z0) => {
        const rd = stream(b.seed || 1, 'display:' + s + ':' + Math.round(cx * 10)), p0 = A.parts.length;
        A.box(cx, .55, z0 + .07, gw - .4, gh - 2.0, .05, '#4a6b7d', 'glass'); /* escaparate plano (movil) */
        A.box(cx, .1, z0 + .08, gw - .2, .45, .1, mixHex(S.sign, '#222', .5), 'plain'); /* zocalo (movil) */
        for (let i = p0; i < A.parts.length; i++) A.parts[i].mob = true; const p1 = A.parts.length;
        displayPC(S, cx, gw, dx, dwd, rightDoor, z0, rd); for (let i = p1; i < A.parts.length; i++) A.parts[i].pc = true; };
      const displayPC = (S, cx, gw, dx, dwd, rightDoor, z0, r) => {
        const dl = cx + dx - (dwd + .2) / 2, dr = cx + dx + (dwd + .2) / 2, wa = rightDoor ? cx - gw / 2 + .1 : dr + .1, wb = rightDoor ? dl - .1 : cx + gw / 2 - .1, ww = wb - wa, wx = (wa + wb) / 2; if (ww < 1.1) { A.box(cx, .55, z0 + .07, gw - .4, gh - 2.0, .05, '#4a6b7d', 'glass'); return; }
        const gz = z0 + .46, top = gh - 1.3, hgt = top - .55, M = S.motif, wood = '#7a5a3a', back = M === 'cross' ? '#e9efe9' : M === 'cup' || M === 'bread' ? '#d8c3a0' : M === 'cloth' ? '#d9d4ce' : M === 'phone' ? '#cfd6dc' : M === 'flower' ? '#cfe0cf' : '#e4dccb';
        A.box(wx, .1, z0 + .21, ww, .45, .5, mixHex(S.sign, '#222', .5), 'plain'); /* peana */
        A.box(wx, .55, z0 + .075, ww, hgt, .03, mixHex(back, '#5a5148', .3), 'plain'); /* fondo */
        A.box(wx, .55, z0 + .22, ww, .05, .34, wood, 'wood'); /* suelo del expositor */
        A.box(wx, top - .04, z0 + .27, ww, .08, .44, '#f5efe0', 'plain'); /* falso techo con luz */
        for (const sd of [-1, 1]) A.box(wx + sd * (ww / 2 - .02), .55, z0 + .27, .04, hgt, .44, '#3b3e44', 'plain'); /* laterales */
        A.box(wx, .55, gz, ww, hgt, .03, '#a9c9d8', 'pane'); /* cristal transparente */
        const nm = ww > 3.2 ? 3 : ww > 1.8 ? 2 : 1; for (let q = 0; q <= nm; q++) A.box(wa + ww * q / nm, .1, gz + .015, .075, top - .1, .075, frame, 'metal'); /* montantes */
        A.box(wx, 2.35, gz + .015, ww, .06, .07, frame, 'metal'); A.box(wx, .52, gz + .015, ww, .08, .08, frame, 'metal'); /* travesano y base */
        const items = (y, n, c0, f) => { for (let q = 0; q < n; q++) { const x = wa + .3 + (ww - .6) * (q + .5) / n; f(x, y, q, c0[q % c0.length]); } };
        for (const sy of [1.2, 1.85]) A.box(wx, sy, z0 + .24, ww - .12, .04, .3, wood, 'wood'); /* baldas */
        const n1 = Math.max(2, Math.floor(ww / .45)), z1 = z0 + .27;
        if (M === 'fruit') { items(.6, n1, ['#d9322b', '#f08a1c', '#7bbf2e', '#f2d21f'], (x, y, q, c) => { A.box(x, y, z1, .36, .22, .3, '#8a5a34', 'wood'); A.disc(x, y + .26, z1, .15, .2, c, 7); }); items(1.24, n1, ['#7bbf2e', '#d9322b'], (x, y, q, c) => A.disc(x, y + .1, z1, .1, .2, c, 6)); items(1.89, n1, ['#f2d21f', '#f08a1c'], (x, y, q, c) => A.disc(x, y + .1, z1, .1, .2, c, 6)); }
        else if (M === 'cloth') { for (let q = 0; q < Math.max(1, Math.floor(ww / 1.1)); q++) { const x = wa + .55 + q * ((ww - 1.1) / Math.max(1, Math.floor(ww / 1.1) - 1 || 1)), c = r.pick(['#8e1f6b', '#2c3e6b', '#e8b10f', '#f2f2f2', '#2f7d32']); A.cyl(x, .6, z1, .05, 1.0, '#2a2a2a', 'plain', 5); A.box(x, 1.05, z1, .38, .6, .16, c, 'plain'); A.box(x, 1.62, z1, .1, .2, .1, '#d9b79a', 'plain'); A.cyl(x, .6, z1, .2, .03, '#2a2a2a', 'plain', 8); } items(1.89, n1, ['#f2f2f2', '#e8b10f', '#2fa3c9', '#e85d8a'], (x, y, q, c) => A.box(x, y + .12, z1, .3, .24, .22, c, 'plain')); }
        else if (M === 'phone') { items(1.24, n1, ['#7ad0ff', '#ffffff', '#ffd25a'], (x, y, q, c) => { A.box(x, y + .1, z1, .07, .17, .1, '#0c0d10', 'plain', 0); A.box(x, y + .11, z1 + .055, .06, .15, .01, c, 'plain'); }); items(1.89, n1, ['#e8f0fa'], (x, y, q, c) => A.box(x, y + .12, z1, .2, .24, .12, c, 'plain')); items(.6, Math.max(2, n1 - 1), ['#1b5fb4', '#dfe8f2'], (x, y, q, c) => A.box(x, y, z1, .3, .5, .24, c, 'plain')); }
        else if (M === 'cross') { for (const [sy, cc] of [[1.24, ['#f4f4f0', '#0e8a55', '#9cc9e6']], [1.89, ['#0e8a55', '#f4f4f0', '#e8c9a0']]]) items(sy, n1, cc, (x, y, q, c) => A.box(x, y + .13, z1, .16, .26 - (q % 3) * .04, .12, c, 'plain')); A.box(wx, .8, z1, ww * .5, .5, .26, '#f4f4f0', 'plain'); A.box(wx, 1.08, z1 + .135, .4, .1, .01, '#0e8a55', 'plain'); A.box(wx, 1.08, z1 + .135, .1, .4, .01, '#0e8a55', 'plain'); }
        else if (M === 'cup') { A.box(wx, .6, z1, ww * .6, .5, .3, '#efe3c8', 'plain'); items(1.24, n1, ['#f1e6cf', '#a3261f', '#efe3c8'], (x, y, q, c) => A.cyl(x, y, z1, .06, .1, c, 'plain', 8, .08)); items(1.89, n1, ['#3a2616', '#efe3c8'], (x, y, q, c) => A.cyl(x, y, z1, .07, .2, c, 'plain', 8)); A.cyl(wx, 1.15, z1, .17, .03, '#f1e6cf', 'plain', 12); A.cyl(wx, .8, z1, .03, .35, '#f1e6cf', 'plain', 6); A.cyl(wx, 1.2, z1, .14, .1, '#d6a0a0', 'plain', 10); }
        else if (M === 'bread') { items(1.24, n1, ['#d9a04e', '#e8c07a', '#b87b34'], (x, y, q, c) => A.cyl(x, y + .06, z1, .12, .14, c, 'plain', 8, .1)); items(1.89, n1, ['#b87b34', '#d9a04e'], (x, y, q, c) => A.box(x, y + .08, z1, .26, .14, .12, c, 'plain')); A.box(wx, .75, z1, ww * .6, .4, .3, '#6a4a2a', 'wood'); items(.98, Math.max(2, n1 - 1), ['#e8c07a', '#d9a04e'], (x, y, q, c) => A.cyl(x, y + .06, z1, .13, .12, c, 'plain', 8, .1)); }
        else if (M === 'flower') { items(.6, n1, ['#ffd23a', '#ff8fb3', '#ffffff', '#c58aff'], (x, y, q, c) => { A.cyl(x, y - .05, z1, .12, .25, '#6a4b3a', 'plain', 7); A.disc(x, y + .3, z1 + .02, .18, .1, c, 7); A.box(x, y + .05, z1, .03, .35, .03, '#2f7a2f', 'plain'); }); items(1.24, n1, ['#ff8fb3', '#ffd23a', '#c58aff'], (x, y, q, c) => { A.cyl(x, y, z1, .07, .18, '#7a8a96', 'plain', 6); A.disc(x, y + .28, z1, .12, .08, c, 6); }); }
        else { items(1.24, n1, ['#c23b2e', '#e8b010', '#2e7ac2', '#3d9a4a'], (x, y, q, c) => A.box(x, y + .13, z1, .12, .26 - (q % 2) * .06, .2, c, 'plain')); items(1.89, n1, ['#e8e8e0', '#2e7ac2', '#c23b2e'], (x, y, q, c) => A.box(x, y + .12, z1, .22, .22, .18, c, 'plain')); items(.6, Math.max(2, n1 - 1), ['#8a5a34', '#4a6b7d'], (x, y, q, c) => A.box(x, y, z1, .34, .3, .26, c, 'plain')); }
      };
      const lite = s !== 0, shop = (k, cx, sw) => { /* lados secundarios: version ligera (toldo de 2 tiras, sin expositores) para contener los triangulos */ const S = SHOPS[k], z0 = zf + .12, gw = sw - .5, rightDoor = r.chance(.5), dwd = Math.min(1.5, gw * .3), dx = (rightDoor ? 1 : -1) * (gw / 2 - dwd / 2 - .05);
        A.box(cx, .1, z0, gw, gh - 1.25, .12, frame, 'plain'); /* marco */
        if (lite || gw < 3.4) { A.box(cx, .55, z0 + .07, gw - .4, gh - 2.0, .05, '#4a6b7d', 'glass'); /* escaparate */
          A.box(cx, .1, z0 + .08, gw - .2, .45, .1, mixHex(S.sign, '#222', .5), 'plain'); /* zocalo del escaparate */ }
        else display(S, cx, gw, dx, dwd, rightDoor, z0);
        A.box(cx + dx, .1, z0 + .1, dwd + .2, gh - 1.25, .08, ALU, 'metal'); A.box(cx + dx, .2, z0 + .15, dwd, gh - 1.75, .05, '#34526a', 'glass'); A.box(cx + dx + (rightDoor ? -dwd * .38 : dwd * .38), 1.0, z0 + .2, .05, .7, .05, '#d8dce0', 'metal');
        if (!lite && gw >= 3.4 && stream(b.seed || 1, 'blade' + s + Math.round(cx * 10)).chance(.6)) { const bx = rightDoor ? cx + gw / 2 - .05 : cx - gw / 2 + .05; const q0 = A.parts.length; A.box(bx, gh - 1.85, z0 + .3, .05, .06, .6, '#2b2e33', 'metal'); A.box(bx, gh - 2.55, z0 + .62, .07, .55, .5, S.sign, 'plain'); A.box(bx, gh - 2.15, z0 + .62, .09, .1, .3, '#f1f1e6', 'plain'); for (let i = q0; i < A.parts.length; i++) A.parts[i].pc = true; } /* rotulo en bandera */
        /* cartel */ const sy = gh - 1.05, sz = z0 + .22; A.box(cx, sy, z0 + .05, sw - .25, .95, .3, S.sign, 'plain'); const fz = z0 + .22;
        const M = S.motif, cy = sy + .48, lx = cx - (sw - .8) / 2;
        if (M === 'fruit') { ['#d9322b', '#f08a1c', '#f2d21f', '#7bbf2e'].forEach((c, j) => A.disc(lx + .45 + j * .8, cy, fz, .33, .05, c, 12)); A.box(cx + sw * .12, sy + .3, fz, sw * .3, .22, .04, '#f1f1e6', 'plain'); }
        else if (M === 'cloth') { for (let j = 0; j < 4; j++) { const c = ['#f2f2f2', '#e8b10f', '#2fa3c9', '#e85d8a'][j]; A.box(lx + .3 + j * .55, sy + .15, fz, .36, .6, .04, c, 'plain'); A.box(lx + .3 + j * .55, sy + .62, fz, .14, .15, .04, c, 'plain'); } A.box(cx + sw * .18, sy + .3, fz, sw * .26, .2, .04, '#f2f2f2', 'plain'); }
        else if (M === 'phone') { for (let j = 0; j < 3; j++) { A.box(lx + .35 + j * .6, sy + .15, fz, .34, .65, .04, '#0c0d10', 'plain'); A.box(lx + .35 + j * .6, sy + .22, fz + .02, .26, .5, .03, ['#7ad0ff', '#ffffff', '#ffd25a'][j], 'plain'); } A.box(cx + sw * .22, sy + .3, fz, sw * .26, .2, .04, '#e8f0fa', 'plain'); }
        else if (M === 'cross') { A.box(cx - sw * .22, sy + .1, fz, .22, .75, .04, '#f4f4f0', 'plain'); A.box(cx - sw * .22, sy + .37, fz, .75, .22, .04, '#f4f4f0', 'plain'); A.box(cx + sw * .12, sy + .3, fz, sw * .34, .2, .04, '#f4f4f0', 'plain'); }
        else if (M === 'cup') { A.cyl(cx - sw * .25, sy + .15, fz + .02, .26, .45, '#f1e6cf', 'plain', 10, .32); A.cyl(cx - sw * .25, sy + .6, fz + .02, .3, .03, '#3a2616', 'plain', 10); A.disc(cx - sw * .25 + .4, sy + .38, fz, .14, .04, '#f1e6cf', 8); A.box(cx + sw * .1, sy + .3, fz, sw * .34, .2, .04, '#efe3c8', 'plain'); }
        else if (M === 'bread') { for (let j = 0; j < 3; j++) { A.disc(lx + .5 + j * .85, cy, fz, .36, .05, ['#d9a04e', '#e8c07a', '#b87b34'][j], 10); A.box(lx + .5 + j * .85, cy, fz + .03, .35, .05, .02, '#7a4a1c', 'plain'); } A.box(cx + sw * .22, sy + .3, fz, sw * .22, .2, .04, '#f3e2bd', 'plain'); }
        else if (M === 'flower') { ['#ffd23a', '#ff8fb3', '#ffffff', '#c58aff'].forEach((c, j) => { const fx = lx + .45 + j * .8; A.disc(fx, cy + .06, fz, .26, .05, c, 8); A.disc(fx, cy + .06, fz + .03, .09, .05, '#c4501e', 6); A.box(fx, sy + .05, fz, .06, .2, .04, '#2f7a2f', 'plain'); }); }
        else { ['#c23b2e', '#e8b010', '#2e7ac2', '#3d9a4a', '#e8e8e0'].forEach((c, j) => A.box(lx + .3 + j * .32, sy + .12, fz, .24, .7 - (j % 2) * .1, .04, c, 'plain')); A.box(cx + sw * .22, sy + .3, fz, sw * .22, .2, .04, '#e6d9a8', 'plain'); }
        /* toldo a rayas, inclinado (los soportales ya dan sombra) */ if (!arcadeSide) { const ns = lite ? 2 : 4, stw = (gw + .2) / ns, aw = gh - 1.28; for (let j = 0; j < ns; j++) A.tbox(cx - (gw + .2) / 2 + stw * (j + .5), aw, z0 + .85, stw, .06, 1.7, S.awn[j % 2], .26); A.box(cx, aw - .62, z0 + 1.65, gw + .2, .22, .05, S.awn[0], 'plain'); }
        /* expositor en la calle segun la tienda */ if (!lite && S.motif === 'fruit' && r.chance(.7)) { A.box(cx - gw * .22, 0, z0 + 1.1, gw * .45, .7, .7, '#8a5a34', 'wood'); for (let j = 0; j < 4; j++) A.disc(cx - gw * .22 - gw * .15 + j * gw * .1, .8, z0 + 1.1, .12, .24, ['#d9322b', '#f08a1c', '#7bbf2e', '#f2d21f'][j], 6); }
        if (!lite && S.motif === 'flower' && r.chance(.7)) for (let j = 0; j < 3; j++) A.cyl(cx - gw * .3 + j * .5, 0, z0 + 1.0, .22, .6, ['#c58aff', '#ff8fb3', '#ffd23a'][j], 'plain', 7);  };
      segs.forEach(([x0, x1], si) => { const Ls = x1 - x0; if (Ls < 3.6) return; let a = x0, e = x1, kL = -1, kR = -1;
        if (si === 0 && cL && Ls >= 8) { const cw = Ls < 16 ? Ls * .5 : Math.min(10, Math.max(7, Ls * .36)); kL = ck[(s + 3) % 4]; shop(kL, a + cw / 2, cw); a += cw; }
        if (si === segs.length - 1 && cR && Ls >= 8) { const cw = Ls < 16 ? Ls * .5 : Math.min(10, Math.max(7, Ls * .36)); kR = ck[s]; if (e - cw >= a - 1e-6) { shop(kR, e - cw / 2, cw); e -= cw; } else kR = -1; }
        const Lm = e - a; if (Lm >= 3.6) { const n = Math.max(1, Math.round(Lm / 7.5)), sw = Lm / n; if (kL >= 0) last = kL;
          for (let i = 0; i < n; i++) { const avoid = []; if (i === n - 1 && kR < 0 && endK[(s + 1) % 4] && endK[(s + 1) % 4].L !== undefined) avoid.push(endK[(s + 1) % 4].L); if (i === 0 && kL < 0 && endK[(s + 3) % 4] && endK[(s + 3) % 4].R !== undefined) avoid.push(endK[(s + 3) % 4].R); if (i === n - 1 && kR >= 0) avoid.push(kR);
            const k = kindFor(avoid, last); last = k; if (i === 0 && kL < 0 && si === 0) endK[s].L = k; if (i === n - 1 && kR < 0 && si === segs.length - 1) endK[s].R = k; shop(k, a + sw * (i + .5), sw); } }
        if (kL >= 0 && si === 0) endK[s].L = kL; if (kR >= 0) endK[s].R = kR; });
      if (cR) { const S = SHOPS[ck[s]], zc = zf + .15; A.box(L / 2 - .3, 0, zc - .1, .55, gh, .55, frame, 'plain'); A.box(L / 2 - .15, gh - 1.1, zc + .05, 1.6, .95, 1.6, S.sign, 'plain', Math.PI / 4); A.box(L / 2 - .15, gh - 1.2, zc + .05, 1.7, .12, 1.7, S.awn[1], 'plain', Math.PI / 4); }
      if (s) for (let i = p0; i < A.parts.length; i++) A.parts[i].geo.rotateY(s * Math.PI / 2); } };
  const facadeDetail = () => { const AW = ['#8a2f24', '#2f5a7a', '#3d6b4a', '#b0843a', '#6a3a6e'], awn = r.pick(AW), nAw = Math.max(1, Math.floor(w / 6)), fl = 3.6;
    shopfront();
    if (arc !== 'euro_block' && arc !== 'med_block' && h > 14) for (let y = fl * 2; y < h - fl; y += fl * 2) { const nb = Math.max(1, Math.floor(w / 9)); for (let i = 0; i < nb; i++) { const x = (i - (nb - 1) / 2) * (w * .9 / nb), bw = w * .7 / nb; A.box(x, y, d / 2 + .55, bw, .18, 1.1, '#8c8f94', 'plain'); A.box(x, y + .18, d / 2 + 1.05, bw, .9, .06, '#4a4d52', 'plain'); } } };
  const pagodaBuild = (cn) => { let lastT = null; const n = cont(h / 7), roofC = cn ? pal.roof[0] : '#1c1c22', wallC = cn ? '#8a2f24' : '#7a2a22', colC = cn ? '#5e1914' : '#43170f', gold = '#c9a64a', beam = cn ? '#1f6a6a' : '#2a2a30', baseH = Math.max(1.2, h * .04), bw = w * 1.4, bd = d * 1.4, tf = h * .14, y0 = baseH * 1.5, u = (h - y0 - tf) / n;
    A.box(0, 0, 0, bw, baseH, bd, '#8d8a82', 'plain'); A.box(0, baseH, 0, bw * .94, baseH * .5, bd * .94, '#a29e94', 'plain');
    for (let st = 0; st < 4; st++) A.box(0, 0, bd / 2 + (3 - st) * .55, w * .36, (st + 1) * y0 / 4, .6, '#9a968b', 'plain');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A.cyl(sx * bw * .46, baseH * 1.5, sz * bd * .46, .22, .9, '#b8b4a8', 'plain', 6); }
    A.l1 = false; AG.pagodaBase(A, { cn, w, bw, bd, y0 }); A.l1 = true; let y = y0;
    for (let i = 0; i < n; i++) { const k = 1 - i * .12, ww = w * k, dd = d * k, bh = u * .58, rh = u * .42, bx = ww * .37, bz = dd * .37;
      A.l1 = true; A.box(0, y, 0, ww * .74, bh, dd * .74, i % 2 ? wallC : cn ? '#913322' : '#823027', 'plain'); A.l1 = false;
      A.box(0, y, 0, ww * .86, .28, dd * .86, '#3a2a20', 'plain');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(sx * bx, y, sz * bz, .3, bh, colC, 'plain', 8);
      for (const sg of [-1, 1]) { A.box(0, y + bh * .22, sg * (bz + .04), ww * .27, bh * .58, .1, gold, 'plain'); A.box(0, y + bh * .26, sg * (bz + .1), ww * .22, bh * .5, .08, '#241209', 'plain'); A.box(0, y + bh * .26, sg * (bz + .14), .12, bh * .5, .05, gold, 'plain');
        A.box(sg * (bx + .04), y + bh * .22, 0, .1, bh * .58, dd * .27, gold, 'plain'); A.box(sg * (bx + .1), y + bh * .26, 0, .08, bh * .5, dd * .22, '#241209', 'plain'); }
      for (let q = -2; q <= 2; q++) for (const sg of [-1, 1]) { const c = (q & 1) ? gold : beam; A.box(q * ww * .15, y + bh - .5, sg * (bz + .22), ww * .08, .42, .5, c, 'plain'); A.box(sg * (bx + .22), y + bh - .5, q * dd * .15, .5, .42, dd * .08, c, 'plain'); }
      A.box(0, y + bh - .12, 0, ww * .8, .3, dd * .8, beam, 'plain'); A.l1 = true;
      if (b.lite) { A.hip(0, y + bh, 0, ww * 1.55, rh * .3, dd * 1.55, roofC); A.hip(0, y + bh + rh * .22, 0, ww * 1.2, rh * .78, dd * 1.2, roofC); A.l1 = false; }
      else { /* Pulido 59: cubierta de aleros curvos con las esquinas levantadas (hipRoof): el cuerpo del piso queda a la vista */
        hipRoof(A, 0, y + bh, 0, ww * 1.3, dd * 1.3, rh * .98, { col: roofC, col2: beam, top: [ww * .3, dd * .3], cell: Math.max(ww, dd) * 1.3 / 2, nv: 3, lift: Math.min(1.1, .05 * ww * 1.3 + .3), cv: 1.3, ridge: false, figs: 0, tips: false }); A.l1 = false; }
      const kc = b.lite ? .7 : .64;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A.cone(sx * ww * kc, y + bh + rh * .04, sz * dd * kc, .26, 1.2, gold, 5); A.box(sx * ww * kc, y + bh, sz * dd * kc, .6, .2, .6, gold, 'plain'); }
      A.box(0, y + bh + rh * .98, 0, ww * (b.lite ? .56 : .36), .3, dd * (b.lite ? .56 : .36), gold, 'plain'); AG.pagodaTier(A, { cn, ww, dd, bh, rh, y, tip: roofC, curved: !b.lite }); lastT = { ww, dd, bh, rh }; y += u; }
    A.l1 = true; A.cyl(0, y, 0, 1, .4, '#6b6a66', 'plain', 10); for (let j = 0; j < 4; j++) A.cyl(0, y + .4 + j * .55, 0, .85 - j * .13, .42, gold, 'plain', 10); A.cone(0, y + 2.7, 0, .3, tf * .55, gold, 6); A.l1 = false; AG.pagodaTop(A, { y, ...lastT }); };
  let JP = null;
  const gabled = (wallC, k = .45) => { A.box(0, 0, 0, w, h * .72, d, wallC, 'win'); A.gable(0, h * .72, 0, w * 1.06, h * k, d * 1.1, R(), 0, wallC); };
  switch (arc) {
    case 'norman_castle': case 'gothic_cathedral': case 'tudor_house': case 'shrine_compound': case 'baroque_palace': case 'baroque_block': case 'corp_complex': case 'parliament_hall': case 'terrace_house': case 'pailou': case 'city_gate': case 'ceremonial_square': case 'terrace_wall': case 'smokestack': case 'rail_siding': case 'jp_ministry': case 'jp_palace_compound': case 'jp_plaza': identityBuild(arc, A, b, pal, r); break; /* Pulido 39: identityGeo.js */
    case 'jp_house': { const rc = R(); JP = AG.jpPlan(r2, w, d, h, rc); A.box(0, 0, 0, w * .82, h * .55, d * .82, JP.wall, 'plain'); if (b.lite) A.hip(0, h * .55, 0, w * 1.15, h * .45, d * 1.15, JP.roof); else hipRoof(A, 0, h * .55, 0, w * 1.15, d * 1.15, h * .45, { col: JP.roof, col2: JP.thatch ? '#5a4a2a' : '#26222c', top: [w * .5, d * .5], cell: Math.max(w, d) * 1.15 / 2, nv: 2, lift: .35, cv: JP.thatch ? 1.05 : 1.25, ridge: false, figs: 0, tips: false }); /* Pulido 59: alero curvo */
      AG.jpHouse(A, JP, w, h, d); break; }
    case 'pagoda': case 'cn_pagoda': pagodaBuild(arc === 'cn_pagoda'); break;
    case 'imperial_hall': buildImperialHall(A, b, pal); break; /* Pulido 59: sala imperial con terraza, patio y muro (hallGeo.js) */
    case 'temple': buildTemple(A, b, pal); break; /* Pulido 59: hondo, engawa, torii y temizuya (templeGeo.js) */
    case 'jp_apartment': case 'euro_block': case 'med_block': case 'modern_residential': case 'cn_tower_block': case 'fut_apartment': { const tall = h > 45; if (tall) tower(false); else { A.box(0, 0, 0, w, h, d, W(), 'win'); A.box(0, h, 0, w * 1.02, .8, d * 1.02, '#4a4d52', 'plain'); facadeDetail(); if (arc !== 'euro_block' && arc !== 'med_block') clutter(h + .8); if (arc === 'euro_block' || arc === 'med_block') A.gable(0, h, 0, w, 3.5, d, R()); } break; }
    case 'shopping_mall': buildMall(A, b, pal); break;
    case 'shop_row': buildShopRow(A, b, pal); break;
    case 'venue': buildVenueBuilding(A, b, pal); break; /* Pulido 54: local de ocio en edificio propio */
    case 'corp_tower': case 'glass_tower': tower(true); break;
    case 'euro_historic': case 'alpine_chalet': case 'georgian_house': case 'med_house': case 'renaissance': case 'arcade_row': gabled(W(), arc === 'alpine_chalet' ? .6 : .4); if (arc === 'arcade_row') { for (let i = -3; i <= 3; i++) A.cyl(i * w * .13, 0, d / 2 + .6, .3, 3.6, '#e8dcc0', 'plain', 8); shopfront(); } break; /* soportal con tiendas (solo distrito comercial: shopSidesOf) */
    case 'gothic': { A.box(0, 0, 0, w, h * .6, d, W(), 'win'); A.gable(0, h * .6, 0, w * 1.04, h * .22, d * 1.04, R()); A.box(w * .3, 0, d * .38, w * .22, h * .85, w * .22, '#8d8a82', 'plain'); A.cone(w * .3, h * .85, d * .38, w * .17, h * .3, R(), 4); A.box(-w * .3, 0, d * .38, w * .22, h * .75, w * .22, '#8d8a82', 'plain'); A.cone(-w * .3, h * .75, d * .38, w * .17, h * .28, R(), 4); break; }
    case 'neoclassical': case 'palace': case 'university': case 'renaissance_palace': case 'domed_hall': case 'government_palace': case 'commercial_exchange': { A.box(0, 0, 0, w, h * .8, d, W(), 'win'); A.box(0, h * .8, 0, w * 1.02, h * .06, d * 1.02, '#e8e1d0', 'plain'); const nc = Math.max(4, Math.round(w / 6)); for (let i = 0; i < nc; i++) A.cyl((i / (nc - 1) - .5) * w * .8, 0, d / 2 + 1.6, .55, h * .8, '#efe9db', 'plain', 10); A.gable(0, h * .86, d / 2, w * .86, h * .16, 3.6, '#c9c2b0'); shopfront(); /* tiendas bajo el pórtico: solo en el distrito comercial */
      if (arc === 'domed_hall' || arc === 'palace' || arc === 'government_palace' || arc === 'university') { A.cyl(0, h * .86, 0, Math.min(w, d) * .22, h * .12, '#e8e1d0', 'plain', 16); A.dome(0, h * .98, 0, Math.min(w, d) * .22, arc === 'domed_hall' ? pal.roof[0] : '#7d8f86'); } classicDress(A, b, pal, arc); /* Pulido 59: zocalo, sillares, capiteles, tejado y urnas */ break; }
    case 'cn_courtyard': { const RC = r.pick(['#454a50', '#3d4a44', '#4f4a46']), PL = r.pick(['#b08a5e', '#a07a50', '#b9956a']), RD = '#9c2a20', ST = '#8d887c', y0 = .25, wl = 2.4;
      A.box(0, 0, 0, w, y0, d, ST, 'plain'); A.box(0, y0, 0, w - 1, .03, d - 1, '#a19c8e', 'floor');
      /* muro perimetral con puerta */
      const gw = 3.6, cap = (x, z, ww, dd) => A.box(x, wl, z, ww + .1, .14, dd + .2, '#3f4348', 'floor');
      A.box(0, 0, -d / 2 + .25, w, wl, .5, PL, 'plank'); cap(0, -d / 2 + .25, w, .5);
      for (const sx of [-1, 1]) { A.box(sx * (w / 2 - .25), 0, 0, .5, wl, d - .5, PL, 'plank'); cap(sx * (w / 2 - .25), 0, .5, d - .5); const fw = w / 2 - gw / 2; A.box(sx * (gw / 2 + fw / 2), 0, d / 2 - .25, fw, wl, .5, PL, 'plank'); cap(sx * (gw / 2 + fw / 2), d / 2 - .25, fw, .5); A.box(sx * (gw / 2 + fw / 2), 0, d / 2 - .25, fw, .5, .56, '#7a766b', 'plain'); }
      for (const sx of [-1, 1]) A.cyl(sx * (gw / 2 + .25), 0, d / 2 - .25, .26, 3.3, RD, 'plain', 10);
      A.box(0, 3.0, d / 2 - .25, gw + .9, .35, .5, '#2a1d17', 'wood'); A.gable(0, 3.3, d / 2 - .25, gw + 2.4, 1.1, 2.4, RC); A.box(0, 4.35, d / 2 - .25, gw + 2.4, .14, .22, '#2c2f33', 'floor'); for (const sx of [-1, 1]) A.box(sx * (gw / 2 + 1.25), 3.3, d / 2 - .25, .2, .3, 2.4, '#2c2f33', 'plain');
      A.box(0, 0, d / 2 - .1, gw + .6, .12, .9, '#8a867c', 'floor');
      /* sala norte */
      const dN = d * .26, wN = w - 2.4, zN = -d / 2 + .6 + dN / 2, hN = h * .62, rN = h * .38, zfN = zN + dN / 2;
      A.box(0, y0, zN, wN, hN, dN, PL, 'plank'); A.gable(0, y0 + hN, zN, wN * 1.1, rN, dN * 1.4, RC); A.box(0, y0 + hN + rN - .05, zN, wN * 1.1, .2, .28, '#2c2f33', 'plain');
      for (const sx of [-1, 1]) { A.box(sx * wN * .55, y0 + hN + .1, zN, .25, .5, dN * 1.3, '#2c2f33', 'plain'); }
      A.box(0, y0, zfN + .55, wN - .2, .14, 1.1, '#6b4a30', 'wood'); const nc = 6, sp = (wN - 1.4) / (nc - 1);
      for (let i = 0; i < nc; i++) { const cx = -wN / 2 + .7 + i * sp; A.cyl(cx, y0, zfN + .5, .17, hN, RD, 'plain', 8); if (i < nc - 1) { const mx = cx + sp / 2, door = i === 2; if (door) { A.box(mx, y0 + .14, zfN + .1, sp - .5, hN * .7, .08, RD, 'plain'); A.box(mx, y0 + .14, zfN + .16, .06, hN * .7, .06, '#c9a64a', 'plain'); } else A.box(mx, y0 + hN * .26, zfN + .06, sp - .5, hN * .48, .06, '#2e2018', 'win'); } }
      A.box(0, y0 + hN - .35, zfN + .5, wN - .2, .3, .22, '#2a1d17', 'wood');
      /* alas este / oeste */
      const zg = d / 2 - .6 - 1.2, lw = zg - zfN - 2.6, tw = Math.max(2.2, w * .15), hW = h * .48, rW = h * .3, zcW = (zfN + 1.6 + zg) / 2;
      for (const sx of [-1, 1]) { const cxw = sx * (w / 2 - .6 - tw / 2), xi = sx * (w / 2 - .6 - tw);
        A.box(cxw, y0, zcW, tw, hW, lw, PL, 'plank'); A.gable(cxw, y0 + hW, zcW, lw * 1.04, rW, tw * 1.45, RC, Math.PI / 2); A.box(cxw, y0 + hW + rW - .05, zcW, .28, .2, lw * 1.04, '#2c2f33', 'plain');
        const k = 4, sz = (lw - 1.2) / (k - 1); A.box(xi - sx * .55, y0, zcW, 1.1, .14, lw - .2, '#6b4a30', 'wood');
        for (let i = 0; i < k; i++) { const cz = zcW - lw / 2 + .6 + i * sz; A.cyl(xi - sx * .5, y0, cz, .15, hW, RD, 'plain', 8); if (i < k - 1) A.box(xi - sx * .06, y0 + hW * .26, cz + sz / 2, .06, hW * .46, sz - .45, '#2e2018', 'win'); }
        A.box(xi - sx * .5, y0 + hW - .3, zcW, .22, .26, lw - .2, '#2a1d17', 'wood'); }
      /* patio: 3 estilos (zen rastrillado / jardin / tatami con bonsais) */
      const cw = w - 2 * (.6 + tw) - 1.6, c0 = (zfN + 1.4 + zg - .6) / 2, cl = zg - .6 - zfN - 1.4, sty = r.pick(['zen', 'garden', 'tatami']); if (cw > 3 && cl > 3) {
        const pine = (px, pz, sc = 1) => { A.cyl(px, y0, pz, .14 * sc, 1.9 * sc, '#4a3526', 'wood', 6); for (let q = 0; q < 3; q++) A.cone(px, y0 + (1.1 + q * .55) * sc, pz, (1.2 - q * .3) * sc, .9 * sc, '#2f5a36', 8); };
        const bonsai = (px, pz, y) => { A.cyl(px, y, pz, .2, .22, '#7a4a30', 'plain', 8, .16); A.cyl(px, y + .2, pz, .04, .3, '#4a3526', 'wood', 5); A.cone(px, y + .38, pz, .26, .24, '#2f6a3a', 7); A.cone(px + .12, y + .3, pz, .16, .16, '#3a7a42', 7); };
        const lantern = (lx, lz) => { A.box(lx, y0 + .04, lz, .5, .2, .5, '#8f8a7e', 'plain'); A.cyl(lx, y0 + .24, lz, .13, .7, '#a29f96', 'plain', 6); A.box(lx, y0 + .94, lz, .5, .35, .5, '#8f8a7e', 'plain'); A.pyramid(lx, y0 + 1.28, lz, .8, .35, .8, '#7c7972'); };
        if (sty === 'zen') {
          A.box(0, y0 + .03, c0, cw * .72, .05, cl * .66, '#e4e0d4', 'floor'); const nl = Math.min(16, Math.floor(cl * .66 / .42)); for (let i = 0; i < nl; i++) A.box(0, y0 + .08, c0 - cl * .33 + .3 + i * .42, cw * .7, .025, .07, '#c2bdad', 'floor');
          for (const [rx, rz, rs] of [[-.22, -.12, 1], [.12, .18, .7], [-.05, .22, .5]]) { A.box(cw * rx, y0 + .05, c0 + cl * rz, .9 * rs + .3, .5 * rs + .15, .7 * rs + .3, '#6f6c66', 'plain', rx * 4); A.box(cw * rx + .2, y0 + .4 * rs, c0 + cl * rz, .5 * rs, .3 * rs, .45 * rs, '#7c7972', 'plain'); }
          pine(cw * .36, c0 - cl * .12); A.cyl(cw * .36, y0 + .03, c0 - cl * .12, 1.1, .06, '#8a8578', 'floor', 12); A.cyl(-cw * .36, y0, c0 + cl * .22, 1.5, .12, '#8f8a7e', 'floor', 16); A.cyl(-cw * .36, y0 + .1, c0 + cl * .22, 1.3, .06, '#4aa9c4', 'floor', 16); lantern(-cw * .36, c0 - cl * .3); }
        else if (sty === 'garden') {
          A.box(0, y0 + .03, c0, cw * .94, .06, cl * .94, '#5f9a4a', 'floor'); for (let i = 0; i < 14; i++) A.box(((i * 37) % 11 - 5) * cw * .08, y0 + .09, c0 + (((i * 53) % 9) - 4) * cl * .1, .5, .04, .5, i % 2 ? '#6aa854' : '#548c40', 'floor', i);
          A.box(0, y0 + .08, c0, 1.0, .03, cl * .94, '#b3ad9c', 'floor'); A.box(0, y0 + .08, c0 + cl * .1, cw * .6, .03, 1.0, '#b3ad9c', 'floor');
          for (const sx of [-1, 1]) { const bx = sx * cw * .3, bz = c0 - cl * .26, fc = sx < 0 ? '#c94a6a' : '#e0b13a'; A.box(bx, y0 + .05, bz, cw * .22, .3, cl * .2, '#7a766b', 'plain'); A.box(bx, y0 + .3, bz, cw * .2, .08, cl * .18, '#3f6a3a', 'floor'); for (let i = 0; i < 12; i++) A.cyl(bx + ((i % 4) - 1.5) * cw * .048, y0 + .38, bz + (((i / 4) | 0) - 1) * cl * .06, .13, .22, i % 5 === 0 ? '#e8e0d0' : fc, 'plain', 6); pine(sx * cw * .34, c0 + cl * .26, .8); }
          A.cyl(0, y0 + .02, c0 + cl * .1, 1.4, .3, '#8f8a7e', 'plain', 16); A.cyl(0, y0 + .14, c0 + cl * .1, 1.2, .2, '#4aa9c4', 'plain', 16); A.cyl(0, y0 + .3, c0 + cl * .1, .12, .5, '#a29f96', 'plain', 8); lantern(-cw * .38, c0 + cl * .3); }
        else {
          A.box(0, y0 + .03, c0, cw * .9, .08, cl * .9, '#6b4a30', 'wood'); const tc = Math.max(2, Math.floor(cl * .9 / 2)), th = cl * .9 / tc; for (let i = 0; i < tc; i++) for (const sx of [-1, 1]) { A.box(sx * cw * .22, y0 + .11, c0 - cl * .45 + th * (i + .5), cw * .38, .04, th - .08, i % 2 ? '#c9bd7a' : '#bfb26c', 'floor'); A.box(sx * cw * .22, y0 + .13, c0 - cl * .45 + th * (i + .5), cw * .38 + .06, .02, .06, '#2a2a22', 'floor'); }
          for (let i = 0; i < 5; i++) { const bx = (i % 2 ? 1 : -1) * cw * (.1 + (i % 3) * .08), bz = c0 - cl * .36 + i * cl * .16; A.box(bx, y0 + .11, bz, .55, .25, .55, '#3a2a1c', 'wood'); bonsai(bx, bz, y0 + .36); }
          A.box(0, y0 + .12, c0, .7, .5, .7, '#5a3f28', 'wood'); A.box(0, y0 + .62, c0, .9, .05, .9, '#2a1d17', 'wood'); lantern(cw * .4, c0 - cl * .3); }
        for (let i = 0; i < Math.floor(cl / 1.5); i++) A.box(0, y0 + .035, zfN + 1.6 + i * 1.5, .7, .035, .7, '#7c7972', 'floor'); }
      AG.courtyardDetail(A, { w, d, gw, wl, y0, RD, ST, wN, dN, zN, hN, rN, zfN, hW, rW, zcW, lw, tw, nc, sp }); break; }
    case 'torii': { const px = w * .42, R = '#b01820', K = '#17171a', ST = '#8d8a82', G = '#d4a62e', ph = h * .8;
      for (const sx of [-1, 1]) { A.box(sx * px, 0, 0, 2.2, .5, 2.2, ST, 'plain'); A.box(sx * px, .5, 0, 1.7, .25, 1.7, '#a29f96', 'plain'); A.cyl(sx * px, .75, 0, .62, ph - .75, R, 'plain', 14, .5); A.cyl(sx * px, .75, 0, .7, 1.4, K, 'plain', 14, .66); A.cyl(sx * px, ph - .35, 0, .56, .12, G, 'plain', 14, .56);
        A.box(sx * px * 1.0, h * .62 - .2, 0, .5, .5, .3, K, 'plain'); }
      const ny = h * .62; A.box(0, ny, 0, w * 1.25, h * .06, .42, R, 'plain'); for (const sx of [-1, 1]) { A.box(sx * px * 1.16, ny + .02, 0, .9, h * .06 - .04, .46, R, 'plain'); for (const dz of [-.3, .3]) A.box(sx * (px + .62), ny - .15, dz, .22, h * .1, .1, K, 'plain'); }
      A.box(0, ny + h * .06, 0, .7, ph - ny - h * .06, .55, R, 'plain'); A.box(0, ny + h * .1, .3, 1.7, 2.1, .12, G, 'plain'); A.box(0, ny + h * .1 + .15, .37, 1.4, 1.8, .06, K, 'plain'); A.box(0, ny + h * .1 + .5, .42, .5, .9, .03, G, 'plain');
      A.box(0, ph, 0, w * 1.2, h * .045, .85, K, 'plain'); const ky = ph + h * .045;
      A.box(0, ky, 0, w * 1.22, h * .035, 1.15, R, 'plain'); A.box(0, ky + h * .035, 0, w * 1.5, h * .05, 1.2, K, 'plain');
      for (const sx of [-1, 1]) { const ex = w * .69 * sx; A.box(sx * w * .84, ky + h * .03, 0, w * .2, h * .045, 1.2, K, 'plain'); A.box(sx * w * .96, ky + h * .065, 0, w * .16, h * .04, 1.15, K, 'plain'); A.box(sx * w * 1.06, ky + h * .1, 0, w * .1, h * .035, 1.05, K, 'plain'); }
      for (let i = -3; i <= 3; i++) { A.cyl(i * w * .1, ny - .05, .1, .09, .05, '#ece7d8', 'plain', 5); A.box(i * w * .1, ny - 1.0, .1, .3, 1.0, .05, '#f1ede0', 'plain'); }
      A.box(0, ny - .15, .1, w * .6, .14, .14, '#d8c8a0', 'plain');
      for (const sx of [-1, 1]) { const lx = sx * (px + 3.2), lz = 2.2; A.box(lx, 0, lz, 1.0, .3, 1.0, ST, 'plain'); A.cyl(lx, .3, lz, .3, 1.8, '#a29f96', 'plain', 8); A.cyl(lx, 2.1, lz, .55, .25, ST, 'plain', 8); A.box(lx, 2.35, lz, .6, .6, .6, '#2a2418', 'plain'); A.box(lx, 2.45, lz, .62, .3, .62, '#ffd890', 'plain'); A.pyramid(lx, 2.95, lz, 1.5, .7, 1.5, '#8d8a82'); A.cyl(lx, 3.65, lz, .1, .22, ST, 'plain', 6); }
      AG.toriiDetail(A, w, h, px); break; }
    case 'cn_gate': buildGate(A, b, pal); break; /* Pulido 59: paifang de tres vanos (culturalGeo.js) */
    case 'factory': case 'mech_factory': case 'heavy_industrial_complex': { const hs = Math.min(3.6, h * .25); A.box(0, 0, 0, w, h - hs, d, '#7b8086', 'plain'); A.box(0, h - hs, 0, w, hs, d, '#6c7076', 'win'); A.box(0, 0, 0, w + .3, 1.1, d + .3, '#5d6166', 'plain'); for (let i = 1; i < 6; i++) A.box(0, (h - hs) * i / 6, 0, w + .12, .12, d + .12, '#6a6f75', 'plain'); const n = Math.max(2, Math.round(w / 12)); for (let i = 0; i < n; i++) A.gable(-w / 2 + (i + .5) * w / n, h, 0, w / n, 3, d, '#4b4f55'); for (const s of [-1, 1]) A.cyl(s * w * .35, h, -d * .25, 1.2, h * .9, '#4a4440', 'plain', 10, .9); if (arc !== 'factory') { A.box(0, h, 0, w * .12, h * .35, d, '#3d4147', 'plain'); } break; }
    case 'warehouse': case 'port_crane_shed': { const hb = h * .85, hs = Math.min(3.2, hb * .3); A.box(0, 0, 0, w, hb - hs, d, '#9a9ea0', 'plain'); A.box(0, hb - hs, 0, w, hs, d, '#8a8e90', 'win'); A.box(0, 0, 0, w + .3, 1.0, d + .3, '#6d7175', 'plain'); for (let i = 1; i < 5; i++) A.box(0, (hb - hs) * i / 5, 0, w + .12, .12, d + .12, '#868a8c', 'plain'); } A.gable(0, h * .85, 0, w, h * .25, d, '#5a5e60'); if (arc === 'port_crane_shed') { A.box(w * .55, 0, 0, 1, h * 1.5, 1, '#c8a02a', 'plain'); A.box(w * .3, h * 1.5, 0, w * .5, 1, 1, '#c8a02a', 'plain'); } break;
    case 'bunker': case 'military_hq': case 'military_academy': case 'research_facility': case 'research_center': A.box(0, 0, 0, w, h, d, '#6b6f62', arc === 'bunker' ? 'plain' : 'win'); A.box(0, h, 0, w * 1.04, .6, d * 1.04, '#4b4e45', 'plain'); if (arc !== 'bunker') { A.cyl(w * .25, h + .6, 0, 2.2, 1.4, '#a8aaa0', 'plain', 14); A.cyl(-w * .25, h + .6, d * .2, 1.4, 6, '#44474a', 'plain', 6); } break;
    case 'hangar': A.box(0, 0, 0, w, h * .5, d, '#7e8284', 'plain'); A.arch(0, h * .5, 0, w, h * .5, d, '#9aa0a4'); break;
    case 'landing_pad': { /* Pulido 53: plataforma rediseñada (ver padLayout.js): circulos de 110 m, calle central, numeros, silueta Leopard, valla modular */
      const CC = '#8f8c84', CD = '#76736c', Y = '#e6b91c', Wt = '#e8e8e2', K = '#24262a', LY = padLayout(w, d, b.ring || undefined), ob = (k) => LY.objects.filter((o) => o.kind === k);
      A.box(0, 0, 0, w, .3, d, '#7c7a73', 'plain'); A.box(0, .3, 0, w * .97, .06, d * .97, CC, 'floor');
      { const nx = Math.max(2, Math.round(w / 28)), nz = Math.max(2, Math.round(d / 30)); for (let i = 1; i < nx; i++) A.flat(-w * .48 + i * w * .96 / nx, .385, 0, .2, d * .96, '#9c9990'); for (let i = 1; i < nz; i++) A.flat(0, .385, -d * .48 + i * d * .96 / nz, w * .96, .2, '#9c9990'); }
      /* calle de rodadura central (pad grande): banda oscura de la puerta al fondo, bordes blancos y eje amarillo discontinuo */
      if (LY.lane) { const lw = LY.lane.w, L0 = d * .96; A.flat(0, .4, 0, lw, L0, K); for (const s of [-1, 1]) A.flat(s * (lw / 2 - .5), .41, 0, .3, L0, Wt); for (let z = -d * .46; z < d * .46; z += 6) A.flat(0, .41, z + 1.5, .35, 3, Y); }
      for (const c of LY.circles) { const cx = c.x, cz = c.z, rr = c.r, big = c.big, sg = big ? 48 : 32, sc = Math.max(1, Math.min(rr > 70 ? 6 : 2.2, rr / 32));
        A.cyl(cx, .36, cz, rr + 1.4, .05, '#6f6d66', 'floor', sg); A.cyl(cx, .4, cz, rr, .06, CD, 'floor', sg); A.cyl(cx, .44, cz, rr - .5, .04, Y, 'floor', sg); A.cyl(cx, .46, cz, rr - 1.3, .04, CD, 'floor', sg); A.cyl(cx, .48, cz, rr * .3, .03, '#5a5852', 'floor', 24);
        for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, tx = cx + Math.cos(a) * rr * .72, tz2 = cz + Math.sin(a) * rr * .72; A.flat(tx, .53, tz2, q % 2 ? .5 * sc : 3.2 * sc, q % 2 ? 3.2 * sc : .5 * sc, Wt); }
        if (c.n !== 1 || !big) { A.flat(cx - 1.1 * sc, .53, cz, .45 * sc, 3.6 * sc, Wt); A.flat(cx + 1.1 * sc, .53, cz, .45 * sc, 3.6 * sc, Wt); A.flat(cx, .53, cz, 2.2 * sc, .45 * sc, Wt); }
        const nl = Math.max(12, Math.round(rr * .6)); for (let q = 0; q < nl; q++) { const a = q / nl * Math.PI * 2; A.box(cx + Math.cos(a) * (rr + 1.9), .36, cz + Math.sin(a) * (rr + 1.9), .35, .22, .35, q % 2 ? '#3fa0ff' : '#ffd24a', 'plain'); }
        /* numero de plataforma pintado (7 segmentos, arriba = -z), junto al borde del circulo del lado de la puerta */
        { const H = Math.min(12, rr * .22), Wd = H * .58, s = H * .12, dz = rr * .8 - H / 2, seg = { a: [0, H / 2 - s / 2, Wd, s], d: [0, -H / 2 + s / 2, Wd, s], g: [0, 0, Wd, s], b: [Wd / 2 - s / 2, H / 4, s, H / 2], c: [Wd / 2 - s / 2, -H / 4, s, H / 2], f: [-(Wd / 2 - s / 2), H / 4, s, H / 2], e: [-(Wd / 2 - s / 2), -H / 4, s, H / 2] }, on = { 1: 'bc', 2: 'abged' }[c.n] || 'bc';
          for (const k of on) { const [u, v, sw, sd] = seg[k]; A.flat(cx + u, .53, cz + dz - v, sw, sd, Wt); } }
        /* silueta de una DropShip Leopard (65,5 x 51,6 m) en discontinuo blanco dentro del circulo 1, a escala real */
        if (c.n === 1 && big) { const ks = b.ring ? b.ring / 55 : 1, P = LEOPARD_OUTLINE.map((q) => [q[0] * ks, q[1] * ks]); for (let i = 0; i < P.length; i++) { const a = P[i], b2 = P[(i + 1) % P.length], dx = b2[0] - a[0], dz = b2[1] - a[1], len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz), n = Math.max(1, Math.round(len / (5 * Math.max(1, ks)))); for (let k = 0; k < n; k++) { const t = (k + .5) / n; A.flat(cx + a[0] + dx * t, .56, cz + a[1] + dz * t, .4 * Math.max(1, ks * .6), Math.min(3 * Math.max(1, ks), len / n * .6), Wt, ang); } } } }
      /* torre de control, radar, mastiles, depositos, farolas y conos: fuera de los circulos (>= 15 m del anillo) */
      { const T0 = ob('tower')[0], tx = T0.x, tz = T0.z; A.box(tx, .3, tz, 8, 3.2, 8, '#a3a095', 'plain'); A.box(tx, 3.5, tz, 8.6, .4, 8.6, K, 'plain'); A.cyl(tx, 3.9, tz, 2.4, 20, '#b9b6ac', 'plain', 12, 2.1); for (let q = 0; q < 5; q++) A.box(tx, 6 + q * 3.6, tz + 2.2, .9, .6, .08, '#2b3a46', 'glass');
        A.cyl(tx, 23.9, tz, 4.9, .6, '#4a4d52', 'plain', 12, 4.2); A.cyl(tx, 24.5, tz, 4.2, 3.2, '#23323f', 'glass', 12, 4.6); A.cyl(tx, 27.7, tz, 5.0, .5, '#5a5d62', 'plain', 12, 5.0); A.cyl(tx, 28.2, tz, 4.4, .4, '#3a3d42', 'plain', 12, 3.2); A.cyl(tx + 1.2, 28.6, tz, .12, 6.5, '#8a8d92', 'metal', 6); A.cyl(tx - 1.6, 28.6, tz + 1, .1, 4.5, '#8a8d92', 'metal', 6); A.box(tx + 1.2, 35, tz, .5, .5, .5, '#ff2a20', 'plain'); }
      { const R0 = ob('radar')[0], rx = R0.x, rz = R0.z; A.box(rx, .3, rz, 6, 2.6, 6, '#9a978c', 'plain'); A.cyl(rx, 2.9, rz, .8, 8, '#8a8d92', 'metal', 8, .5); A.cyl(rx, 10.9, rz, 1.3, .6, '#4a4d52', 'plain', 10); A.cyl(rx, 11.5, rz, .7, 2.2, '#d8dce0', 'metal', 24, 5.2); A.cyl(rx, 13.6, rz, 5.2, .25, '#e6e8ea', 'metal', 24, 5.2); A.cyl(rx + 3, 11.4, rz, .12, 3, '#6a6d72', 'metal', 5); }
      for (const M of ob('mast')) { const mx = M.x, mz = M.z, mh = 32 + Math.abs(mx) * .6; for (let q = 0; q < 3; q++) { const a = q * 2.094; A.cyl(mx + Math.cos(a) * 1.0, .3, mz + Math.sin(a) * 1.0, .12, mh, '#b9b6ac', 'metal', 5, .06); } for (let y = 4; y < mh - 2; y += 4.5) A.cyl(mx, y, mz, .95 - y / mh * .5, .12, '#d4d0c4', 'metal', 3); A.cyl(mx, mh, mz, .1, 3, '#d8dce0', 'metal', 5); A.box(mx, mh + 3, mz, .4, .4, .4, '#ff2a20', 'plain'); A.box(mx, mh * .5, mz, 2.4, .12, .12, '#d8dce0', 'metal'); }
      { const TK = ob('tank'); TK.forEach((q, i) => { A.cyl(q.x, .3, q.z, 3.2, 6.5, i === 1 ? '#c9c5b8' : '#a9b0b6', 'metal', 18); A.cyl(q.x, 6.8, q.z, 3.1, .3, '#5a5d62', 'plain', 18); }); A.box(TK[1].x, .3, TK[1].z - 4.2, 18, 1, .5, '#e0b21a', 'plain'); }
      for (const q of ob('lamp')) { const o = q.z > 0 ? 1 : -1; A.cyl(q.x, .3, q.z, .12, 8, '#3a3d42', 'metal', 6); A.box(q.x, 8.2, q.z, 1.0, .25, .6, '#23262a', 'plain'); A.flat(q.x, 8.15, q.z, .8, .4, '#fff0c8'); }
      for (const q of ob('cone')) A.cyl(q.x, .3, q.z, q.r, 2.2, '#d94a1c', 'plain', 8);
      /* cerca perimetral con puerta de acceso al lado +z (postes cada ~6 m, 4 travesaños y barrotes finos cada ~2,4 m) */
      { const fx = LY.fence.fx, fz = LY.fence.fz, gW = LY.fence.gate, FC = '#8d9196', PC = '#5d6166', fh = 3.2;
        const run = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 6)), m = Math.max(2, Math.round(len / 2.4)), ang = Math.atan2(x1 - x0, z1 - z0);
          for (let i = 0; i <= n; i++) A.box(x0 + (x1 - x0) * i / n, .3, z0 + (z1 - z0) * i / n, .22, fh + .3, .22, PC, 'metal');
          for (const y of [.5, 1.3, 2.1, 2.9]) A.box((x0 + x1) / 2, .3 + y, (z0 + z1) / 2, .05, .05, len, y > 2.5 ? PC : FC, 'metal', ang);
          for (let i = 0; i < m; i++) { const t = (i + .5) / m; A.box(x0 + (x1 - x0) * t, .3, z0 + (z1 - z0) * t, .03, fh, .03, FC, 'metal', ang); }
          A.box((x0 + x1) / 2, .3 + fh + .1, (z0 + z1) / 2, .04, .2, len, '#2a2c30', 'plain', ang); };
        run(-fx, -fz, fx, -fz); run(-fx, -fz, -fx, fz); run(fx, -fz, fx, fz); run(-fx, fz, -gW / 2, fz); run(gW / 2, fz, fx, fz);
        for (const sx of [-1, 1]) { A.box(sx * gW / 2, .3, fz, .8, 4.6, .8, '#d9a21a', 'plain'); A.box(sx * (gW / 4 + .2), .3 + .2, fz, gW / 2 - .6, .12, .12, '#c9c6bb', 'metal'); }
        A.box(0, .3 + 4.2, fz, gW + .8, .5, .6, '#d9a21a', 'plain'); for (let i = 0; i < 8; i++) A.box(-gW / 2 + 1 + i * (gW - 2) / 7, .3 + 4.2, fz + .32, 1.2, .5, .04, i % 2 ? '#1a1a1a' : '#d9a21a', 'plain');
        A.box(gW / 2 + 5, .3, fz - 2.5, 4, 3, 3.2, '#9a978c', 'win'); A.box(gW / 2 + 5, 3.3, fz - 2.5, 4.6, .3, 3.8, K, 'plain'); }
      break; }
    case 'terminal': A.box(0, 0, 0, w, h, d, '#8e9aa4', 'win'); A.box(0, h, 0, w * 1.12, .7, d * 1.12, '#3a3e44', 'plain'); A.box(0, 0, d / 2 + 4, w * .8, 1, 8, '#3a3e44', 'plain'); A.cyl(w * .4, h + .7, 0, 2, 14, '#aaaeb4', 'plain', 8); break;
    case 'jp_castle': buildCastle(A, b, pal); break; /* Pulido 59: ishigaki, tenshu de tres cuerpos, yagura y muralla */
    case 'mountain_fortress': { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { A.cyl(sx * w * .42, 0, sz * d * .42, 5, h, '#7d7a73', 'plain', 12); A.cone(sx * w * .42, h, sz * d * .42, 5.8, 9, '#3b4047', 12); } A.box(0, 0, -d * .42, w * .84, h * .7, 3, '#6f6c66', 'plain'); A.box(0, 0, d * .42, w * .84, h * .7, 3, '#6f6c66', 'plain'); A.box(-w * .42, 0, 0, 3, h * .7, d * .84, '#6f6c66', 'plain'); A.box(w * .42, 0, 0, 3, h * .7, d * .84, '#6f6c66', 'plain'); A.box(0, 0, 0, w * .4, h * 1.1, d * .4, '#8a877f', 'win'); A.gable(0, h * 1.1, 0, w * .44, 10, d * .44, '#3b4047'); break; }
    case 'imperial_palace': { if (b.landmark && d >= 100) { buildPalace(A, b, { lite: !!b.lite }); break; } A.box(0, 0, 0, w, 2, d, '#c9c2b0', 'plain'); A.box(0, 2, 0, w * .7, h * .4, d * .6, '#7a2d24', 'plain'); A.hip(0, 2 + h * .4, 0, w * .85, h * .3, d * .75, '#2f6b52'); A.box(0, 2 + h * .65, 0, w * .4, h * .25, d * .3, '#7a2d24', 'plain'); A.hip(0, 2 + h * .9, 0, w * .55, h * .22, d * .45, '#c9a64a'); for (const s of [-1, 1]) { A.box(s * w * .38, 2, d * .1, w * .18, h * .3, d * .3, '#7a2d24', 'plain'); A.hip(s * w * .38, 2 + h * .3, d * .1, w * .26, h * .2, d * .4, '#2f6b52'); }
      AG.hallDetail(A, { w, h, d, kind: 'imperial_palace', ph: 2, eaveY: 2 + h * .4, yTop: 2 + h * 1.12, stairX: w * .27, big: true }, r2); break; }
    case 'garden': { const W = '#2f7f98', ST = '#9c978a', G = '#4d7a45';
      A.box(0, 0, 0, w, .18, d, G, 'plain'); A.box(0, .18, 0, w * .96, .04, d * .96, '#5b8a4e', 'floor');
      A.box(0, .18, 0, 3.2, .06, d * .96, '#cfc3a4', 'floor'); A.box(0, .18, 0, w * .96, .06, 3.2, '#cfc3a4', 'floor');
      const pr = Math.min(w, d) * .2; A.cyl(0, .18, 0, pr + 2.6, .1, '#cfc3a4', 'floor', 28); A.cyl(0, .2, 0, pr + 1, .5, ST, 'plain', 28); A.cyl(0, .7, 0, pr + .6, .12, '#4aa9c4', 'floor', 28);
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + .5, rr = pr * (.2 + (i % 3) * .28); A.box(Math.cos(a) * rr, .8, Math.sin(a) * rr, 1.2 + (i % 2), .3, 1 + (i % 3) * .3, '#6a665c', 'plain', a); }
      A.cyl(0, .8, 0, .3, 2.1, ST, 'plain', 10); A.cyl(0, 2.9, 0, 1.0, .12, '#5bbad4', 'floor', 16);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = sx * w * .3, cz = sz * d * .3;
        A.box(cx, .18, cz, w * .2, .6, d * .2, '#3f6a3a', 'plain'); const fc = ['#c94a6a', '#e0b13a', '#a05ac8', '#d97a3a'][(sx + 1 + (sz + 1) / 2) | 0]; for (let i = 0; i < 26; i++) { const fx = cx + ((i % 6) - 2.5) * w * .028 + ((i * 7) % 3 - 1) * .3, fz = cz + (((i / 6) | 0) - 2) * d * .035 + ((i * 5) % 3 - 1) * .3; A.cyl(fx, .78, fz, .5 + (i % 3) * .12, .45 + (i % 4) * .1, i % 5 === 0 ? '#e8e0d0' : fc, 'plain', 6); A.cyl(fx, .78, fz, .08, .2, '#2f5f2a', 'plain', 4); }
        A.box(sx * w * .43, .18, sz * 2.8, .7, .5, 2.6, '#6b4528', 'wood'); A.box(sx * w * .43 - sx * .35, .5, sz * 2.8, .15, .7, 2.6, '#6b4528', 'wood'); A.box(sx * 2.8, .18, sz * d * .43, 2.6, .5, .7, '#6b4528', 'wood'); }
    } break;
    case 'civic_plaza': { const ST = '#cdbf9c', ST2 = '#b9aa86', WT = '#2f7f98', MR = '#e4dcc8';
      A.box(0, 0, 0, w, .22, d, ST, 'plain'); A.box(0, .22, 0, w * .985, .03, d * .985, ST2, 'floor');
      for (let i = -3; i <= 3; i++) { A.box(i * w * .14, .25, 0, .35, .02, d * .96, '#9c8f70', 'floor'); A.box(0, .25, i * d * .14, w * .96, .02, .35, '#9c8f70', 'floor'); }
      A.cyl(0, .25, 0, 9.4, .04, '#a89a78', 'floor', 36);
      A.cyl(0, .22, 0, 8, .6, MR, 'plain', 36); A.cyl(0, .82, 0, 8.3, .18, '#d6cdb6', 'plain', 36); A.cyl(0, .82, 0, 7.4, .02, WT, 'metal', 36);
      A.cyl(0, .82, 0, 4.4, .55, MR, 'plain', 28); A.cyl(0, 1.37, 0, 4.6, .14, '#d6cdb6', 'floor', 28); A.cyl(0, 1.5, 0, 4.0, .02, WT, 'metal', 28);
      A.cyl(0, 1.4, 0, .7, 3.2, MR, 'plain', 12); A.cyl(0, 3.0, 0, 2.2, .3, MR, 'plain', 20, 1.4); A.cyl(0, 3.3, 0, 1.9, .02, WT, 'metal', 20); A.cyl(0, 3.3, 0, .35, 1.2, '#d6cdb6', 'plain', 10); A.cone(0, 4.5, 0, .45, 1.2, '#c9a64a', 10);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; A.cyl(Math.cos(a) * 6.2, 1.0, Math.sin(a) * 6.2, .09, 1.6, '#cfe8f2', 'metal', 5); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .39, x = Math.cos(a) * 12.5, z = Math.sin(a) * 12.5; A.box(x, .25, z, 2.6, .5, .7, '#8a8478', 'plain', -a + Math.PI / 2); A.box(x, .75, z, 2.6, .1, .55, '#6b4528', 'wood', -a + Math.PI / 2); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * w * .36, z = sz * d * .34; A.box(x, .22, z, 6, .7, 6, '#7a756a', 'plain'); A.box(x, .92, z, 5.4, .1, 5.4, '#4a6a3a', 'floor'); for (let q = 0; q < 6; q++) A.cyl(x - 2 + (q % 3) * 2, 1.0, z - 1 + ((q / 3) | 0) * 2, .5, .5, ['#c94a6a', '#e0b13a', '#d97a3a'][q % 3], 'plain', 6);
        for (const t of [-1, 1]) A.cyl(sx * w * .46, .22, t * d * .3, .09, 4.2, '#2a2d32', 'metal', 6), A.box(sx * w * .46, 4.3, t * d * .3, .5, .3, .5, '#fff0c8', 'plain'); }
    } break;
    case 'historic_monument': { const ST = '#c9c2b0', MR = '#e8e1d0', BR = '#6f5a3a', v = r.pick(['obelisk', 'statue', 'arch']);
      A.box(0, 0, 0, w, .25, d, '#bdb5a2', 'plain'); A.box(0, .25, 0, w * .86, .1, d * .86, '#d3ccb8', 'floor'); A.cyl(0, .35, 0, Math.min(w, d) * .36, .1, '#a89f8a', 'floor', 28);
      A.box(0, .35, 0, 7, .5, 7, ST, 'plain'); A.box(0, .85, 0, 5.8, .5, 5.8, MR, 'plain'); A.box(0, 1.35, 0, 4.6, .5, 4.6, ST, 'plain');
      const GD = '#c9a64a', DK = '#2a2d33';
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A.box(sx * 2.45, 1.85, sz * 2.45, .5, .9, .5, ST, 'plain'); A.cyl(sx * 2.45, 2.75, sz * 2.45, .22, .5, GD, 'metal', 8); }
      if (v === 'obelisk') { A.box(0, 1.85, 0, 3.0, 2.4, 3.0, MR, 'plain'); for (const sg of [-1, 1]) { A.box(0, 2.5, sg * 1.52, 1.8, 1.2, .06, DK, 'plain'); A.box(0, 2.5, sg * 1.55, 1.9, 1.3, .03, GD, 'plain'); A.box(sg * 1.52, 2.5, 0, .06, 1.2, 1.8, DK, 'plain'); A.box(sg * 1.55, 2.5, 0, .03, 1.3, 1.9, GD, 'plain'); }
        A.box(0, 4.25, 0, 2.7, .3, 2.7, ST, 'plain'); A.box(0, 4.55, 0, 2.4, .25, 2.4, MR, 'plain'); let y = 4.8; const sh = h * .78; for (let i = 0; i < 6; i++) { const t0 = 1 - i / 6 * .55, hh = sh / 6; A.pyramid(0, y, 0, 2.1 * t0 + .2, hh * 1.5, 2.1 * t0 + .2, i % 2 ? '#e8e1d0' : '#ded6c2'); y += hh * .86; }
        A.pyramid(0, 4.8 + sh * .86 - .2, 0, .5, 1.6, .5, GD); A.cone(0, 4.8 + sh * .86 + 1.3, 0, .12, .5, GD, 6); }
      else if (v === 'statue') { A.box(0, 1.85, 0, 2.6, 3.4, 2.6, MR, 'plain'); for (const sg of [-1, 1]) { A.box(0, 3.0, sg * 1.32, 1.5, 1.4, .06, DK, 'plain'); A.box(0, 3.0, sg * 1.35, 1.6, 1.5, .03, GD, 'plain'); A.box(0, 1.9, sg * 1.31, 2.2, .12, .08, ST, 'floor'); } A.box(0, 5.25, 0, 3.1, .35, 3.1, ST, 'plain'); A.box(0, 5.6, 0, 2.6, .2, 2.6, MR, 'plain');
        A.cyl(-.3, 5.8, 0, .3, 1.5, BR, 'metal', 8); A.cyl(.3, 5.8, 0, .3, 1.5, BR, 'metal', 8); A.box(0, 7.2, 0, 1.2, 1.5, .8, BR, 'metal'); A.box(0, 7.0, -.55, 1.5, 2.2, .18, '#5a4a30', 'metal'); A.cyl(0, 8.75, 0, .34, .55, BR, 'metal', 10); A.cyl(0, 9.2, 0, .38, .1, '#8aa05a', 'metal', 10, .34);
        A.box(.85, 7.4, 0, .3, .3, .3, BR, 'metal'); A.box(1.1, 7.3, 0, .16, 2.0, .16, BR, 'metal'); A.box(1.1, 9.3, 0, .1, .8, .1, '#d8dce0', 'metal'); A.box(-.85, 7.0, .1, .26, 1.2, .26, BR, 'metal'); }
      else { for (const sx of [-1, 1]) { A.box(sx * 2.4, 1.85, 0, 2.0, h * .45, 2.6, MR, 'plain'); for (let q = -1; q <= 1; q++) for (const sz of [-1, 1]) A.cyl(sx * 2.4 + q * .6, 1.85, sz * 1.4, .2, h * .45 - .3, '#f1ead8', 'plain', 10); A.box(sx * 2.4, 1.85 + h * .45 - .3, 0, 2.2, .3, 2.8, ST, 'plain'); }
        A.box(0, 1.85 + h * .45 - 1.6, 0, 7.0, 1.6, 2.6, ST, 'plain'); A.box(0, 1.85 + h * .45, 0, 7.6, .4, 3.0, MR, 'plain'); A.box(0, 2.25 + h * .45, 0, 7.0, 1.2, 2.6, ST, 'plain'); A.box(0, 2.6 + h * .45, 1.32, 4.6, .6, .06, GD, 'plain'); A.box(0, 3.45 + h * .45, 0, 5.4, .3, 2.8, MR, 'plain');
        A.box(0, 3.75 + h * .45, 0, 1.0, .9, 1.2, ST, 'plain'); A.box(0, 4.65 + h * .45, 0, .8, 1.3, .6, BR, 'metal'); A.box(-1.6, 3.75 + h * .45, 0, .6, .8, .7, BR, 'metal'); A.box(1.6, 3.75 + h * .45, 0, .6, .8, .7, BR, 'metal'); for (let q = -2; q <= 2; q++) A.box(q * .9, 1.85 + h * .45 - 1.1, 1.32, .5, .45, .08, '#bdb5a2', 'plain'); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A.cyl(sx * w * .4, .25, sz * d * .4, .28, .9, ST, 'plain', 8); A.box(sx * w * .4, 1.15, sz * d * .4, .6, .12, .6, MR, 'floor'); }
      for (const sx of [-1, 1]) { A.box(sx * w * .3, .35, d * .34, 2.4, .45, .6, '#8a8478', 'plain'); A.box(sx * w * .3, .8, d * .34, 2.4, .1, .5, '#6b4528', 'wood'); }
    } break;
    case 'cn_admin_mega': { A.box(0, 0, 0, w, h * .1, d, '#57655c', 'win'); A.box(-w * .22, h * .1, 0, w * .32, h * .9, d * .5, '#cfc6a8', 'win'); A.box(w * .22, h * .1, 0, w * .32, h * .75, d * .5, '#cfc6a8', 'win'); A.hip(-w * .22, h, 0, w * .4, 7, d * .6, '#2f6b52'); A.hip(w * .22, h * .85, 0, w * .4, 7, d * .6, '#2f6b52'); break; }
    default: A.box(0, 0, 0, w, h, d, W(), 'win'); A.box(0, h, 0, w, .6, d, '#4a4d52', 'plain');
  }
  if (!['torii', 'garden', 'civic_plaza', 'historic_monument', 'pagoda', 'cn_pagoda', 'landing_pad', 'cn_courtyard', 'cn_gate', 'imperial_hall', 'temple', 'jp_castle'].includes(arc) && !IDENTITY_NODOOR.includes(arc)) { const big = h > 30 || w > 22 || !!b.landmark, dr = b.door || { side: 0, drop: 0 }, sd = dr.side ? 1 : 0, p0 = A.parts.length, zf = (arc === 'jp_house' ? .41 : .5) * (sd ? w : d), IND = ['hangar', 'warehouse', 'factory', 'mech_factory', 'heavy_industrial_complex', 'port_crane_shed'].includes(arc), dw = IND ? Math.min(sd ? d : w, (w + d) * .5) * .42 > 16 ? 16 : Math.max(6, Math.min((sd ? d : w) * .42, arc === 'hangar' || arc === 'mech_factory' ? 15 : 9)) : big ? 4.4 : 2.1, dh = IND ? Math.max(4.2, Math.min(arc === 'hangar' ? h * .5 : h * .72, arc === 'mech_factory' || arc === 'hangar' ? 13 : 8.5)) : big ? 3.6 : 2.7;
    const dk = (c, f) => { const n = parseInt(c.slice(1), 16), cl = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => cl(v).toString(16).padStart(2, '0')).join(''); };
    const ALU = '#b4b9bf', ALUL = '#d8dce0', GLS = '#142029', ST = '#a39e92';
    if (IND) { const CC = '#8d8a82', Y = '#e0b21a', K = '#26282b', lw = dw * .36, gap = dw - lw * 2 - .3, hz = (x0, y0, z0, hh, n) => { for (let i = 0; i < n; i++) A.box(x0, y0 + i * hh / n, z0, .62, hh / n * .98, .05, i % 2 ? K : Y, 'plain'); };
      A.box(0, 0, zf + .08, dw + 2.6, dh + 1.5, .2, CC, 'plain'); A.box(0, 0, zf + .14, dw, dh, .2, '#0d0e10', 'plain');
      for (const sx of [-1, 1]) { A.box(sx * (dw / 2 + .55), 0, zf + .3, .9, dh + .6, .6, '#a8a498', 'plain'); hz(sx * (dw / 2 + .55), 0, zf + .62, Math.min(dh, 3), 6); }
      A.box(0, dh, zf + .3, dw + 2.2, .7, .7, '#a8a498', 'plain'); A.box(0, dh + .7, zf + .35, dw + 2.4, .3, .8, '#4a4d52', 'plain'); A.box(0, dh - .35, zf + .62, dw + .4, .3, .12, K, 'metal');
      for (const sx of [-1, 1]) { const cx = sx * (dw / 2 - lw / 2 - .02 - (sx < 0 ? 0 : 0)) * 1; A.box(sx * (gap / 2 + lw / 2 + .15), .1, zf + .36, lw, dh - .35, .14, sx < 0 ? '#5f6b72' : '#66727a', 'metal');
        for (let i = 1; i < 9; i++) A.box(sx * (gap / 2 + .15 + lw * i / 9), .1, zf + .45, .07, dh - .35, .06, '#4a555c', 'metal');
        A.box(sx * (gap / 2 + lw / 2 + .15), dh * .45, zf + .46, lw, .08, .06, '#4a555c', 'metal'); A.box(sx * (gap / 2 + lw / 2 + .15), .1, zf + .43, lw, .4, .08, Y, 'plain'); A.box(sx * (gap / 2 + .3), dh * .4, zf + .5, .08, .9, .08, '#d8dce0', 'metal'); }
      A.box(0, dh - .3, zf + .7, dw + 1, .12, .08, '#d8dce0', 'metal'); for (const sx of [-1, 1]) { A.box(sx * (dw / 2 + 1.8), dh * .72, zf + .3, .5, .35, .3, '#2a2d33', 'plain'); A.box(sx * (dw / 2 + 1.8), dh * .72 - .06, zf + .46, .36, .2, .04, '#ffe8b0', 'plain'); }
      A.box(0, 0, zf + 3, dw + 2.6, .12, 5.6, '#8d8a82', 'plain'); for (const sx of [-1, 1]) A.box(sx * (gap / 2), .12, zf + 3, .18, .02, 5.2, Y, 'plain'); A.box(0, .12, zf + 4.5, dw * .8, .02, .3, Y, 'plain');
      /* Pulido 90: si el terreno delante de la puerta queda mas bajo (hasta ~6 m), el patio de maniobras se apoya en un macizo y baja por una rampa con muros laterales (antes flotaba en el aire) */
      if (dr.drop > .12) { const R = indRamp(dr.drop), sw = dw + 2.6, z1 = zf + 5.8; A.box(0, -dr.drop - .3, zf + 3, sw, dr.drop + .3, 5.6, '#7d7a73', 'plain');
        for (let k = 1; k <= R.n; k++) A.box(0, -dr.drop - .3, z1 + (k - .5) * R.tr, sw, -k * R.rise + dr.drop + .3, R.tr, k % 2 ? '#8d8a82' : '#85827a', 'plain');
        for (const sx of [-1, 1]) { A.box(sx * (sw / 2 + .15), -dr.drop - .3, zf + 3, .3, dr.drop + .9, 5.6, '#6f6c66', 'plain'); A.box(sx * (sw / 2 + .15), -dr.drop - .3, z1 + R.L / 2, .3, dr.drop + .9, R.L, '#6f6c66', 'plain'); } } }
    else {
    /* embocadura: placa de yeso, pilastras, dintel, hueco oscuro y escalones */
    A.box(0, 0, zf + .06, dw + .9, dh + .55, .2, '#8f8a7f', 'plain'); A.box(-(dw / 2 + .32), 0, zf + .14, .3, dh + .28, .3, ST, 'plain'); A.box(dw / 2 + .32, 0, zf + .14, .3, dh + .28, .3, ST, 'plain'); A.box(0, dh + .02, zf + .14, dw + 1.2, .28, .34, ST, 'plain');
    A.box(0, 0, zf + .1, dw, dh, .2, '#14110e', 'plain'); if (!(dr.drop > .12)) { A.box(0, 0, zf + .65, dw + 1.6, .16, 1.1, '#8a867c', 'plain'); A.box(0, .16, zf + .45, dw + .9, .15, .7, '#9a968b', 'plain'); }
    A.box(dw / 2 + .85, dh * .78, zf + .12, .22, .34, .16, '#2a2d33', 'plain'); A.box(dw / 2 + .85, dh * .78 - .02, zf + .22, .14, .22, .04, '#ffe2a8', 'plain'); A.box(-(dw / 2 + .85), dh * .7, zf + .1, .3, .2, .04, '#e6e6e0', 'plain');
    if (big) { /* entrada de vidrio y aluminio con marquesina */
      A.box(0, .16, zf + .2, dw + .3, dh, .16, ALU, 'metal'); A.box(-dw * .25, .3, zf + .29, dw * .46, dh - .75, .05, GLS, 'glass'); A.box(dw * .25, .3, zf + .29, dw * .46, dh - .75, .05, GLS, 'glass'); A.box(0, dh - .36, zf + .29, dw - .25, .3, .05, GLS, 'glass');
      A.box(0, .3, zf + .32, .1, dh - .75, .06, ALU, 'metal'); A.box(0, dh - .45, zf + .32, dw - .2, .08, .06, ALU, 'metal'); for (const sx of [-1, 1]) { A.box(sx * .3, .8, zf + .36, .05, 1.2, .07, ALUL, 'metal'); A.box(sx * dw * .25, .3, zf + .33, dw * .44, .35, .05, '#8d9298', 'metal'); }
      A.box(0, dh + .5, zf + 1.3, dw + 2.6, .28, 2.6, '#2a2d32', 'plain'); A.box(0, dh + .44, zf + 1.3, dw + 1.4, .05, 1.8, '#fff0c8', 'plain'); for (const sx of [-1, 1]) A.cyl(sx * (dw / 2 + 1.1), 0, zf + 2.4, .1, dh + .5, ALU, 'metal', 8); }
    else { const style = r.pick(['wood', 'wood', 'alu', 'metal']); A.box(0, dh + .34, zf + .6, dw + 1, .14, 1.2, '#4a4d52', 'plain');
      if (style === 'wood') { const wc = r.pick(['#8a5a34', '#6b4528', '#5a3a22', '#9a6b3e', '#3f2a1c', '#7a2f26', '#2f4a3a']), lw = dw - .15;
        A.box(0, .12, zf + .22, lw, dh - .15, .1, wc, 'wood'); for (const px of [-1, 1]) { const pw = lw * .38; A.box(px * lw * .25, .3, zf + .29, pw, .9, .05, dk(wc, .8), 'wood'); A.box(px * lw * .25, 1.35, zf + .29, pw, .75, .05, dk(wc, .8), 'wood'); A.box(px * lw * .25, 2.2, zf + .29, pw, .3, .05, dk(wc, .8), 'wood'); }
        A.box(0, .12, zf + .21, .04, dh - .15, .12, dk(wc, .6), 'wood'); A.box(lw * .38, 1.0, zf + .31, .06, .2, .07, '#c9a64a', 'metal'); A.cyl(lw * .34, 1.0, zf + .38, .045, .08, '#c9a64a', 'metal', 8); A.box(0, 1.6, zf + .3, .42, .08, .05, '#c9a64a', 'metal'); A.box(0, .12, zf + .27, lw, .2, .06, '#c9a64a', 'metal'); }
      else if (style === 'alu') { const lw = dw - .1;
        A.box(0, .12, zf + .22, lw, dh - .15, .12, ALU, 'metal'); A.box(0, .62, zf + .3, lw - .4, dh - .85, .04, GLS, 'glass'); A.box(0, .12, zf + .3, lw - .3, .45, .05, '#8d9298', 'metal'); A.box(0, .62, zf + .33, .05, dh - .85, .05, ALU, 'metal'); A.box(0, 1.1, zf + .36, lw * .55, .05, .05, ALUL, 'metal'); }
      else { const mc = r.pick(['#6d7479', '#4f5d52', '#5a4a44', '#3f4a58']), lw = dw - .1;
        A.box(0, .12, zf + .22, lw, dh - .15, .1, mc, 'metal'); for (const px of [-.55, 0, .55]) A.box(px, .5, zf + .29, .12, dh - .85, .04, dk(mc, .75), 'metal'); A.box(0, .12, zf + .28, lw, .35, .05, '#8d9298', 'metal'); A.box(lw * .36, 1.0, zf + .31, .06, .22, .07, ALUL, 'metal'); A.box(0, dh - .45, zf + .3, .8, .22, .05, '#23272b', 'metal'); } } 
    }
    if (arc === 'jp_house' && JP) AG.jpHouseDoor(A, JP, zf, dw, dh);
    if (dr.drop > .12) { const tr = dr.drop > 1 ? .3 : .45, n = Math.min(9, Math.ceil(dr.drop / (dr.drop > 1 ? .2 : .18))), rise = dr.drop / n, sw = dw + 1.6, L = 1.5 + (n - 1) * tr; for (let k = 1; k <= n; k++) { const top = -(k - 1) * rise, ln = k === 1 ? 1.5 : tr, zc = k === 1 ? zf + .75 : zf + 1.5 + (k - 2) * tr + tr / 2; A.box(0, -dr.drop - .3, zc, sw, top + dr.drop + .3, ln, k % 2 ? '#a39e92' : '#9a958a', 'plain'); }
      for (const sx of [-1, 1]) A.box(sx * (sw / 2 + .06), -dr.drop - .3, zf + L / 2, .12, dr.drop + .8, L, '#8a867c', 'plain'); }
    if (dr.side) { const th = dr.side * Math.PI / 2; for (let i = p0; i < A.parts.length; i++) A.parts[i].geo.rotateY(th); }
  }
  return A.parts;
}
