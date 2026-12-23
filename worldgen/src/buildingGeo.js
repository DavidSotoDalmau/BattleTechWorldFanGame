/* Geometria procedural de las familias arquitectonicas. Devuelve partes {geo,wall:'win'|'plain'|'roof'} en coordenadas locales:
   origen en el centro de la base, +z = fachada. Las dimensiones salen del edificio del modelo de mundo. */
import * as THREE from 'three';
import { stream } from './rng.js';

const col = new THREE.Color();
function paint(g, hex) { col.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function uvWall(g, S = 4) { /* uv en metros para BoxGeometry: caras px,nx (d,h) pz,nz (w,h) py,ny (w,d) */
  const p = g.parameters, dims = [[p.depth, p.height], [p.depth, p.height], [p.width, p.depth], [p.width, p.depth], [p.width, p.height], [p.width, p.height]], uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * Math.max(.5, Math.round(dims[f][0] / 8) / 2), uv.getY(i) * Math.max(.5, Math.round(dims[f][1] / 7.2) / 2)); } return g; }
export function mk(P) {
  const parts = [], rot = (g, ry) => { if (ry) g.rotateY(ry); return g; };
  const finish = (g, color, kind) => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); paint(g, color); parts.push({ geo: g, kind }); };
  const api = {
    parts,
    box(x, y, z, w, h, d, color, kind = 'win', ry = 0) { const g = new THREE.BoxGeometry(w, h, d); uvWall(g); g.translate(0, h / 2, 0); rot(g, ry); g.translate(x, y, z); finish(g, color, kind); },
    pyramid(x, y, z, w, h, d, color, ry = 0) { const g = new THREE.ConeGeometry(.7071, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(0, h / 2, 0); rot(g, ry); g.translate(x, y, z); finish(g, color, 'roof'); },
    hip(x, y, z, w, h, d, color, ry = 0) { const g = new THREE.CylinderGeometry(.35, .7071, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(0, h / 2, 0); rot(g, ry); g.translate(x, y, z); finish(g, color, 'roof'); },
    gable(x, y, z, w, h, d, color, ry = 0) { /* prisma triangular con cumbrera a lo largo de x */
      const hw = w / 2, hd = d / 2, v = [[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd], [-hw, h, 0], [hw, h, 0]], t = [[0, 3, 2], [0, 2, 1], [0, 4, 3], [3, 4, 5], [3, 5, 2], [1, 2, 5], [0, 1, 5], [0, 5, 4]];
      const pos = []; for (const f of t) for (const i of f) pos.push(...v[i]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); rot(g, ry); g.translate(x, y, z); finish(g, color, 'roof'); },
    cyl(x, y, z, r, h, color, kind = 'plain', seg = 10, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, h, seg, 1); g.translate(0, h / 2, 0); g.translate(x, y, z); finish(g, color, kind); },
    dome(x, y, z, r, color) { const g = new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.translate(x, y, z); finish(g, color, 'roof'); },
    cone(x, y, z, r, h, color, seg = 6) { const g = new THREE.ConeGeometry(r, h, seg); g.translate(0, h / 2, 0); g.translate(x, y, z); finish(g, color, 'roof'); },
    arch(x, y, z, w, h, d, color) { const g = new THREE.CylinderGeometry(1, 1, d, 14, 1, false, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); g.scale(w / 2, h, 1); g.translate(x, y, z); finish(g, color, 'roof'); },
  };
  return api;
}

/* --- familias --- */
const tiers = (A, P, pal, roofCol, bodyCol, n, w, d, hh, curve) => { let y = 0; for (let i = 0; i < n; i++) { const k = 1 - i * .13, ww = w * k, dd = d * k; A.box(0, y, 0, ww * .86, hh, dd * .86, bodyCol, 'plain'); A.hip(0, y + hh, 0, ww * 1.25, hh * .55, dd * 1.25, roofCol); y += hh * 1.45; } return y; };
export function buildParts(b, pal, F) {
  const { width: w, height: h, depth: d } = b.dimensions, r = stream(b.seed || 1, 'geo'), A = mk(b), W = () => r.pick(pal.wall), R = () => r.pick(pal.roof), arc = b.archetype;
  const cont = (n) => Math.max(1, Math.round(n));
  const tower = (glass) => { const kind = glass ? 'glass' : 'win', podH = Math.min(14, Math.max(7.2, h * .1)), body = glass ? '#5b7690' : W(), tw = w * .84, td = d * .84;
    A.box(0, 0, 0, w, podH, d, glass ? '#2c3944' : '#6b6a66', 'plain'); A.box(0, 1.2, 0, w * 1.002, podH - 2.4, d * 1.002, glass ? '#3a5064' : W(), kind); // zocalo y banda acristalada del podio
    const shaftH = h - podH, s1 = shaftH * .58, s2 = shaftH * .27, s3 = shaftH * .15; let y = podH;
    A.box(0, y, 0, tw, s1, td, body, kind); y += s1; A.box(0, y, 0, tw * .84, s2, td * .84, body, kind); y += s2; A.box(0, y, 0, tw * .66, s3, td * .66, body, kind); y += s3;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A.box(sx * (tw / 2 - .3), podH, sz * (td / 2 - .3), .8, s1, .8, '#3a3d42', 'plain'); // pilares de esquina
    A.box(0, y, 0, tw * .5, h * .04, td * .5, '#30343a', 'plain'); A.cyl(tw * .12, y + h * .04, 0, .35, h * .13, '#8a8f98', 'plain', 6); A.cyl(-tw * .1, y + h * .04, td * .1, .5, 2.2, '#6d727a', 'plain', 8); };
  const clutter = (y) => { const n = 2 + Math.floor(r.range(0, 4)); for (let i = 0; i < n; i++) { const bw = r.range(1.4, 3.2), bd = r.range(1.2, 2.6), bh = r.range(.8, 1.8), x = r.range(-w * .3, w * .3), z = r.range(-d * .3, d * .3); A.box(x, y, z, bw, bh, bd, r.pick(['#8c8f94', '#a5a8ad', '#6f7378']), 'plain'); }
    if (r.chance(.45)) A.cyl(r.range(-w * .25, w * .25), y, r.range(-d * .25, d * .25), 1, 2.4, '#7d6f62', 'plain', 12); if (r.chance(.6)) A.cyl(r.range(-w * .3, w * .3), y, r.range(-d * .3, d * .3), .07, r.range(3, 7), '#3a3d42', 'plain', 4); };
  const gabled = (wallC, k = .45) => { A.box(0, 0, 0, w, h * .72, d, wallC, 'win'); A.gable(0, h * .72, 0, w * 1.06, h * k, d * 1.1, R()); };
  switch (arc) {
    case 'jp_house': A.box(0, 0, 0, w * .82, h * .55, d * .82, '#4a3a2c', 'plain'); A.hip(0, h * .55, 0, w * 1.15, h * .45, d * 1.15, R()); A.box(0, 0, d * .42, w * .5, h * .4, .3, '#d9cfba', 'plain'); break;
    case 'pagoda': case 'cn_pagoda': { const n = cont(h / 7), hh = h / (n * 1.5 + .4), rc = arc === 'cn_pagoda' ? pal.roof[0] : '#1c1c22'; const top = tiers(A, b, pal, rc, arc === 'cn_pagoda' ? '#8a2f24' : '#6b2a22', n, w, d, hh); A.cyl(0, top, 0, .25, h * .12, '#c9a64a', 'plain', 6); break; }
    case 'temple': case 'imperial_hall': { A.box(0, 0, 0, w, 1.4, d, '#6e6a62', 'plain'); A.box(0, 1.4, 0, w * .78, h * .5, d * .78, '#7a2d24', 'plain'); A.hip(0, 1.4 + h * .5, 0, w * 1.12, h * .42, d * 1.12, R()); if (arc === 'imperial_hall') A.hip(0, 1.4 + h * .72, 0, w * .7, h * .3, d * .7, pal.roof[1]); for (let i = -2; i <= 2; i++) A.cyl(i * w * .17, 1.4, d * .4, .35, h * .5, '#a3141c', 'plain', 8); break; }
    case 'jp_apartment': case 'euro_block': case 'med_block': case 'modern_residential': case 'cn_tower_block': case 'fut_apartment': { const tall = h > 45; if (tall) tower(false); else { A.box(0, 0, 0, w, h, d, W(), 'win'); A.box(0, h, 0, w * 1.02, .8, d * 1.02, '#4a4d52', 'plain'); if (arc !== 'euro_block' && arc !== 'med_block') clutter(h + .8); if (arc === 'euro_block' || arc === 'med_block') A.gable(0, h, 0, w, 3.5, d, R()); } break; }
    case 'corp_tower': case 'glass_tower': tower(true); break;
    case 'euro_historic': case 'alpine_chalet': case 'georgian_house': case 'med_house': case 'renaissance': case 'arcade_row': gabled(W(), arc === 'alpine_chalet' ? .6 : .4); if (arc === 'arcade_row') for (let i = -3; i <= 3; i++) A.cyl(i * w * .13, 0, d / 2 + .6, .3, 3.6, '#e8dcc0', 'plain', 8); break;
    case 'gothic': { A.box(0, 0, 0, w, h * .6, d, W(), 'win'); A.gable(0, h * .6, 0, w * 1.04, h * .22, d * 1.04, R()); A.box(w * .3, 0, d * .38, w * .22, h * .85, w * .22, '#8d8a82', 'plain'); A.cone(w * .3, h * .85, d * .38, w * .17, h * .3, R(), 4); A.box(-w * .3, 0, d * .38, w * .22, h * .75, w * .22, '#8d8a82', 'plain'); A.cone(-w * .3, h * .75, d * .38, w * .17, h * .28, R(), 4); break; }
    case 'neoclassical': case 'palace': case 'university': case 'renaissance_palace': case 'domed_hall': case 'government_palace': case 'commercial_exchange': { A.box(0, 0, 0, w, h * .8, d, W(), 'win'); A.box(0, h * .8, 0, w * 1.02, h * .06, d * 1.02, '#e8e1d0', 'plain'); const nc = Math.max(4, Math.round(w / 6)); for (let i = 0; i < nc; i++) A.cyl((i / (nc - 1) - .5) * w * .8, 0, d / 2 + 1.6, .55, h * .8, '#efe9db', 'plain', 10); A.gable(0, h * .86, d / 2, w * .86, h * .16, 3.6, '#c9c2b0');
      if (arc === 'domed_hall' || arc === 'palace' || arc === 'government_palace' || arc === 'university') { A.cyl(0, h * .86, 0, Math.min(w, d) * .22, h * .12, '#e8e1d0', 'plain', 16); A.dome(0, h * .98, 0, Math.min(w, d) * .22, arc === 'domed_hall' ? pal.roof[0] : '#7d8f86'); } break; }
    case 'cn_courtyard': { const t = Math.min(w, d) * .28; A.box(0, 0, -d / 2 + t / 2, w, h * .7, t, '#7a2d24', 'plain'); A.box(0, 0, d / 2 - t / 2, w, h * .7, t, '#7a2d24', 'plain'); A.box(-w / 2 + t / 2, 0, 0, t, h * .7, d - 2 * t, '#7a2d24', 'plain'); A.box(w / 2 - t / 2, 0, 0, t, h * .7, d - 2 * t, '#7a2d24', 'plain');
      A.gable(0, h * .7, -d / 2 + t / 2, w * 1.05, h * .45, t * 1.4, R()); A.gable(0, h * .7, d / 2 - t / 2, w * 1.05, h * .45, t * 1.4, R()); A.gable(-w / 2 + t / 2, h * .7, 0, d * .8, h * .45, t * 1.4, R(), Math.PI / 2); A.gable(w / 2 - t / 2, h * .7, 0, d * .8, h * .45, t * 1.4, R(), Math.PI / 2); break; }
    case 'cn_gate': case 'torii': { const gw = arc === 'torii' ? w : w * .7; for (const s of [-1, 1]) A.cyl(s * gw * .42, 0, 0, arc === 'torii' ? .55 : .8, h * .8, '#a3141c', 'plain', 10); A.box(0, h * .62, 0, gw * 1.0, h * .07, .5, '#a3141c', 'plain'); A.box(0, h * .8, 0, gw * 1.18, h * .08, .8, '#16161a', 'plain'); if (arc === 'cn_gate') A.hip(0, h * .88, 0, gw * 1.25, h * .2, 3, R()); break; }
    case 'factory': case 'mech_factory': case 'heavy_industrial_complex': { A.box(0, 0, 0, w, h, d, '#6c7076', 'win'); const n = Math.max(2, Math.round(w / 12)); for (let i = 0; i < n; i++) A.gable(-w / 2 + (i + .5) * w / n, h, 0, w / n, 3, d, '#4b4f55'); for (const s of [-1, 1]) A.cyl(s * w * .35, h, -d * .25, 1.2, h * .9, '#4a4440', 'plain', 10, .9); if (arc !== 'factory') { A.box(0, h, 0, w * .12, h * .35, d, '#3d4147', 'plain'); } break; }
    case 'warehouse': case 'port_crane_shed': A.box(0, 0, 0, w, h * .85, d, '#8a8e90', 'win'); A.gable(0, h * .85, 0, w, h * .25, d, '#5a5e60'); if (arc === 'port_crane_shed') { A.box(w * .55, 0, 0, 1, h * 1.5, 1, '#c8a02a', 'plain'); A.box(w * .3, h * 1.5, 0, w * .5, 1, 1, '#c8a02a', 'plain'); } break;
    case 'bunker': case 'military_hq': case 'military_academy': case 'research_facility': case 'research_center': A.box(0, 0, 0, w, h, d, '#6b6f62', arc === 'bunker' ? 'plain' : 'win'); A.box(0, h, 0, w * 1.04, .6, d * 1.04, '#4b4e45', 'plain'); if (arc !== 'bunker') { A.cyl(w * .25, h + .6, 0, 2.2, 1.4, '#a8aaa0', 'plain', 14); A.cyl(-w * .25, h + .6, d * .2, 1.4, 6, '#44474a', 'plain', 6); } break;
    case 'hangar': A.box(0, 0, 0, w, h * .5, d, '#7e8284', 'plain'); A.arch(0, h * .5, 0, w, h * .5, d, '#9aa0a4'); break;
    case 'terminal': A.box(0, 0, 0, w, h, d, '#8e9aa4', 'win'); A.box(0, h, 0, w * 1.12, .7, d * 1.12, '#3a3e44', 'plain'); A.box(0, 0, d / 2 + 4, w * .8, 1, 8, '#3a3e44', 'plain'); A.cyl(w * .4, h + .7, 0, 2, 14, '#aaaeb4', 'plain', 8); break;
    case 'jp_castle': { const s = Math.min(w, d); A.box(0, 0, 0, w * .95, 3, d * .95, '#8a877f', 'plain'); A.cyl(0, 0, 0, 1, 1, '#777', 'plain', 3); A.box(0, 3, 0, s * .6, 5, s * .6, '#d9d3c4', 'win'); A.hip(0, 8, 0, s * .8, 3.4, s * .8, '#1c1c22'); A.box(0, 11, 0, s * .44, 5, s * .44, '#e0dacb', 'win'); A.hip(0, 16, 0, s * .62, 3, s * .62, '#1c1c22'); A.box(0, 19, 0, s * .28, 4.5, s * .28, '#e0dacb', 'win'); A.hip(0, 23.5, 0, s * .44, 3.2, s * .44, '#1c1c22'); A.cone(0, 26.4, 0, 1.3, 4, '#c9a64a', 6);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { A.box(sx * w * .42, 0, sz * d * .42, 6, 6, 6, '#d9d3c4', 'plain'); A.hip(sx * w * .42, 6, sz * d * .42, 8, 3, 8, '#1c1c22'); } break; }
    case 'mountain_fortress': { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { A.cyl(sx * w * .42, 0, sz * d * .42, 5, h, '#7d7a73', 'plain', 12); A.cone(sx * w * .42, h, sz * d * .42, 5.8, 9, '#3b4047', 12); } A.box(0, 0, -d * .42, w * .84, h * .7, 3, '#6f6c66', 'plain'); A.box(0, 0, d * .42, w * .84, h * .7, 3, '#6f6c66', 'plain'); A.box(-w * .42, 0, 0, 3, h * .7, d * .84, '#6f6c66', 'plain'); A.box(w * .42, 0, 0, 3, h * .7, d * .84, '#6f6c66', 'plain'); A.box(0, 0, 0, w * .4, h * 1.1, d * .4, '#8a877f', 'win'); A.gable(0, h * 1.1, 0, w * .44, 10, d * .44, '#3b4047'); break; }
    case 'imperial_palace': { A.box(0, 0, 0, w, 2, d, '#c9c2b0', 'plain'); A.box(0, 2, 0, w * .7, h * .4, d * .6, '#7a2d24', 'plain'); A.hip(0, 2 + h * .4, 0, w * .85, h * .3, d * .75, '#2f6b52'); A.box(0, 2 + h * .65, 0, w * .4, h * .25, d * .3, '#7a2d24', 'plain'); A.hip(0, 2 + h * .9, 0, w * .55, h * .22, d * .45, '#c9a64a'); for (const s of [-1, 1]) { A.box(s * w * .38, 2, d * .1, w * .18, h * .3, d * .3, '#7a2d24', 'plain'); A.hip(s * w * .38, 2 + h * .3, d * .1, w * .26, h * .2, d * .4, '#2f6b52'); } break; }
    case 'garden': A.box(0, 0, 0, w, .2, d, '#4d7a45', 'plain'); A.cyl(0, .2, 0, w * .12, .5, '#3f8f9a', 'plain', 20); break;
    case 'civic_plaza': A.box(0, 0, 0, w, .3, d, '#d9c8a0', 'plain'); A.cyl(0, .3, 0, 5, 1, '#c9b88a', 'plain', 20); A.cyl(0, 1.3, 0, 1, 4, '#e8dcc0', 'plain', 8); break;
    case 'historic_monument': A.box(0, 0, 0, 5, 1.5, 5, '#c9c2b0', 'plain'); A.pyramid(0, 1.5, 0, 2.4, h, 2.4, '#e8e1d0'); break;
    case 'cn_admin_mega': { A.box(0, 0, 0, w, h * .1, d, '#57655c', 'win'); A.box(-w * .22, h * .1, 0, w * .32, h * .9, d * .5, '#cfc6a8', 'win'); A.box(w * .22, h * .1, 0, w * .32, h * .75, d * .5, '#cfc6a8', 'win'); A.hip(-w * .22, h, 0, w * .4, 7, d * .6, '#2f6b52'); A.hip(w * .22, h * .85, 0, w * .4, 7, d * .6, '#2f6b52'); break; }
    default: A.box(0, 0, 0, w, h, d, W(), 'win'); A.box(0, h, 0, w, .6, d, '#4a4d52', 'plain');
  }
  if (!['torii', 'garden', 'civic_plaza', 'historic_monument', 'pagoda', 'cn_pagoda'].includes(arc)) { const big = h > 30 || w > 22 || !!b.landmark, zf = arc === 'jp_house' ? d * .41 : d / 2, dw = big ? 4.4 : 2.1, dh = big ? 3.6 : 2.7, leaf = pal.accent || '#444';
    A.box(0, 0, zf + .05, dw + .6, dh + .3, .5, '#9d988c', 'plain'); A.box(0, 0, zf + .3, dw, dh, .25, big ? '#16202a' : leaf, big ? 'glass' : 'plain'); A.box(0, 0, zf + .95, dw + 1.4, .22, 1.8, '#8a867c', 'plain');
    if (big) { A.box(0, dh + .5, zf + 1.3, dw + 2.4, .3, 2.6, '#2a2d32', 'plain'); } else A.box(0, dh + .35, zf + .6, dw + 1, .18, 1.2, '#4a4d52', 'plain'); }
  return A.parts;
}
