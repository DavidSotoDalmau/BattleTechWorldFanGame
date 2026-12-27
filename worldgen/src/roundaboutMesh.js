import * as THREE from 'three';
import { SM } from './mat.js';

/* Geometria de las rotondas (Pulido 37). El asfalto del anillo sale del SDF (roadSdf.js: disco de radio R) y la acera de la propia acera del SDF;
   aqui se dibuja lo que va encima: isla central elevada con bordillo y decoracion (arbol / fuente / monumento / jardin), bordillo exterior del anillo,
   isletas separadoras triangulares en cada entrada, senales de ceda el paso y marcas viales (dientes de tiburon, flechas, discontinua del anillo). */
const TAU = Math.PI * 2;
const hash = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const _c = new THREE.Color();
const rgb = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };

/* acumulador de triangulos con color plano por vertice (materiales DoubleSide: no importa el sentido de giro) */
class Soup {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, col) { const k = rgb(col); for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.c.push(k[0], k[1], k[2]); } }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  /* caja orientada: eje largo (z local) en la direccion (sin ry, cos ry); y0..y1 absolutas */
  box(cx, y0, cz, sx, y1, sz, ry, col, y0b) { const c = Math.cos(ry), s = Math.sin(ry), P = (lx, lz, y) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c], hx = sx / 2, hz = sz / 2, yb = y0b ?? y0;
    const b = [P(-hx, -hz, yb), P(hx, -hz, yb), P(hx, hz, yb), P(-hx, hz, yb)], t = [P(-hx, -hz, y1), P(hx, -hz, y1), P(hx, hz, y1), P(-hx, hz, y1)];
    this.quad(t[0], t[1], t[2], t[3], col); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(b[i], b[j], t[j], t[i], col); } }
  /* cilindro/tronco de cono con eje vertical */
  cyl(cx, y0, cz, r0, r1, h, seg, col, cap = true) { const ring = (r, y) => Array.from({ length: seg }, (_, i) => [cx + Math.cos(i / seg * TAU) * r, y, cz + Math.sin(i / seg * TAU) * r]), a = ring(r0, y0), b = ring(r1, y0 + h);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; this.quad(a[i], a[j], b[j], b[i], col); if (cap && r1 > 0) this.tri([cx, y0 + h, cz], b[i], b[j], col); } }
  /* esfera achatada de baja resolucion (arbustos, flores) */
  blob(cx, cy, cz, r, col, sy = .8, seg = 7) { const rows = 4; for (let i = 0; i < rows; i++) { const a0 = i / rows * Math.PI - Math.PI / 2, a1 = (i + 1) / rows * Math.PI - Math.PI / 2;
      for (let k = 0; k < seg; k++) { const t0 = k / seg * TAU, t1 = (k + 1) / seg * TAU, P = (a, t) => [cx + Math.cos(a) * Math.cos(t) * r, cy + Math.sin(a) * r * sy, cz + Math.cos(a) * Math.sin(t) * r]; this.quad(P(a0, t0), P(a0, t1), P(a1, t1), P(a1, t0), col); } } }
  /* Pulido 72: flor de parterre: estrella de 5 petalos algo inclinada (dos anillos para dar relieve) y centro amarillo; sin esferas */
  flower(cx, cy, cz, R, col, tilt, ph) { const n = 5, up = [Math.sin(tilt) * Math.cos(ph) * .5, 1, Math.sin(tilt) * Math.sin(ph) * .5], C = [cx, cy + R * .35, cz], P = (k, rr, h) => { const a = (k / (n * 2)) * TAU + ph; return [cx + Math.cos(a) * rr + (up[0] * h), cy + h * .9, cz + Math.sin(a) * rr + (up[2] * h)]; };
    for (let k = 0; k < n * 2; k++) { const o = k % 2 === 0, p0 = P(k, o ? R : R * .45, o ? 0 : R * .12), p1 = P(k + 1, (k + 1) % 2 === 0 ? R : R * .45, (k + 1) % 2 === 0 ? 0 : R * .12); this.tri(C, p1, p0, o ? col : shade(col, .82)); }
    const c0 = [cx + up[0] * R * .35, cy + R * .4, cz + up[2] * R * .35]; for (let k = 0; k < 4; k++) { const a0 = k / 4 * TAU, a1 = (k + 1) / 4 * TAU; this.tri([c0[0], c0[1] + R * .12, c0[2]], [c0[0] + Math.cos(a1) * R * .22, c0[1], c0[2] + Math.sin(a1) * R * .22], [c0[0] + Math.cos(a0) * R * .22, c0[1], c0[2] + Math.sin(a0) * R * .22], '#e8c53a'); } }
  mesh(mat) { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
}

const shade = (hex, f) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();
export function roundaboutMesh(...a) { const it = roundaboutMeshGen(...a); let r; while (!(r = it.next()).done); return r.value; }
/* Pulido 83: version por pasos (cede el control entre rotondas) */
export function* roundaboutMeshGen(w, sdf, faction) {
  const grp = new THREE.Group(); if (!(w.roundabouts || []).length) return grp;
  const LSm = w.drive === 'left' ? 1 : -1, /* +1: el carril de entrada queda en +tn (conduccion por la izquierda); -1: en -tn (derecha) */ T = w.terrain, S = new Soup(), M = new Soup(), byId = new Map(w.roads.edges.map((e) => [e.id, e]));
  const accent = faction === 'kurita' ? '#a3262a' : faction === 'liao' ? '#8a2f24' : '#8d8a82', GRASS = ['#5f8a46', '#6b9650', '#557d3f'], PET = ['#e8505b', '#f4d35e', '#b57edc', '#f4f1ea', '#ff9f1c', '#ee98b6'], CURB = '#b4ae9f';
  const flat = (x, z, y) => [x, y, z];
  const lite = !!w.mobile; /* Pulido 51: con mas rotondas (hubs, R hasta 22 m) el perfil movil recorta isla y bordillo; el de PC no cambia */
  for (const r of w.roundabouts) { yield ['Aceras y rotondas', .39];
    const { x: cx, z: cz, radius: R, islandRadius: rI } = r, Y = (x, z) => T.heightAt(x, z), CT = .3, GT = .24, yc = Y(cx, cz);
    /* --- isla central: cesped con ligera cupula y bordillo elevado --- */
    const rg = rI - .35, NS = lite ? Math.max(14, Math.round(rg * 2.2)) : Math.max(20, Math.round(rg * 4.5)), NR = lite ? 2 : 4, dome = (rr) => .1 * (1 - (rr / rg) ** 2);
    for (let a = 0; a < NS; a++) { const t0 = a / NS * TAU, t1 = (a + 1) / NS * TAU;
      for (let k = 0; k < NR; k++) { const r0 = rg * k / NR, r1 = rg * (k + 1) / NR, P = (rr, t) => { const x = cx + Math.cos(t) * rr, z = cz + Math.sin(t) * rr; return flat(x, z, Y(x, z) + GT + dome(rr)); }, col = GRASS[(a + k * 3 + r.node) % 3];
        if (k === 0) S.tri(P(0, 0), P(r1, t0), P(r1, t1), col); else S.quad(P(r0, t0), P(r0, t1), P(r1, t1), P(r1, t0), col); }
      const Q = (rr, t, up) => { const x = cx + Math.cos(t) * rr, z = cz + Math.sin(t) * rr; return flat(x, z, up ? Y(x, z) + CT : Y(x, z) - .03); };
      S.quad(Q(rI - .35, t0, true), Q(rI - .35, t1, true), Q(rI, t1, true), Q(rI, t0, true), CURB); S.quad(Q(rI, t0, false), Q(rI, t1, false), Q(rI, t1, true), Q(rI, t0, true), '#9d978a');
      S.quad(Q(rI - .35, t0, true), Q(rI - .35, t1, true), flat(cx + Math.cos(t1) * (rI - .35), cz + Math.sin(t1) * (rI - .35), Y(cx + Math.cos(t1) * (rI - .35), cz + Math.sin(t1) * (rI - .35)) + GT), flat(cx + Math.cos(t0) * (rI - .35), cz + Math.sin(t0) * (rI - .35), Y(cx + Math.cos(t0) * (rI - .35), cz + Math.sin(t0) * (rI - .35)) + GT), '#9d978a'); }
    /* --- decoracion central segun la variedad --- */
    const yI = yc + GT + .1, shrub = (rr, n0, ph, size, cols) => { const n = lite ? Math.ceil(n0 / 2) : n0; for (let k = 0; k < n; k++) { const t = ph + k / n * TAU, x = cx + Math.cos(t) * rr, z = cz + Math.sin(t) * rr; S.blob(x, Y(x, z) + GT + size * .5, z, size * (.85 + .3 * hash(k, r.node)), cols[(k + r.node) % cols.length], .75); } };
    if (r.variety === 'tree') { /* el arbol es un prop; alrededor, arbustos y flores */
      shrub(Math.max(1.6, rg * .68), Math.max(5, Math.round(rg * 1.6)), r.node, .55, ['#4f8a34', '#3f7a2c', '#5c9638']); shrub(Math.max(1.0, rg * .42), 4, .4, .3, PET); }
    else if (r.variety === 'fountain') { const rb = Math.min(rg * .62, 3.4);
      S.cyl(cx, yI - .1, cz, rb + .25, rb + .25, .75, 20, '#cfcabc'); S.cyl(cx, yI + .62, cz, rb - .05, rb - .05, .02, 20, '#5aa0c8'); S.cyl(cx, yI + .2, cz, .38, .3, 1.5, 10, '#d8d3c6'); S.cyl(cx, yI + 1.5, cz, .95, .45, .28, 14, '#d8d3c6'); S.cyl(cx, yI + 1.78, cz, .5, .05, .9, 8, '#bfe3f5', false);
      for (let k = 0; k < 6; k++) { const t = k / 6 * TAU, d = rb * .62; S.cyl(cx + Math.cos(t) * d, yI + .6, cz + Math.sin(t) * d, .05, .02, .9 + .15 * hash(k, 3), 5, '#bfe3f5', false); }
      shrub(rb + 1.0, Math.max(6, Math.round(rg * 1.8)), .3, .5, ['#4f8a34', '#5c9638', PET[1]]); }
    else if (r.variety === 'monument') { const rb = Math.min(rg * .55, 2.2), hgt = 5 + Math.min(3, rg * .45);
      S.cyl(cx, yI - .1, cz, rb + .5, rb + .35, .35, 8, '#c9c4b6'); S.cyl(cx, yI + .22, cz, rb, rb - .1, .3, 8, '#d3cfc2');
      const w0 = Math.min(.85, rb * .5), w1 = w0 * .55, st = 4; for (let k = 0; k < st; k++) { const f0 = k / st, f1 = (k + 1) / st, a0 = w0 + (w1 - w0) * f0, a1 = w0 + (w1 - w0) * f1, y0 = yI + .5 + hgt * f0, y1 = yI + .5 + hgt * f1;
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P0 = c.map(([u, v]) => [cx + u * a0, y0, cz + v * a0]), P1 = c.map(([u, v]) => [cx + u * a1, y1, cz + v * a1]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad(P0[i], P0[j], P1[j], P1[i], k === 2 ? accent : '#dcd8cb'); } }
      const ap = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + u * w1, yI + .5 + hgt, cz + v * w1]); for (let i = 0; i < 4; i++) S.tri(ap[i], ap[(i + 1) % 4], [cx, yI + .5 + hgt + 1.1, cz], '#e6e2d4');
      shrub(rb + 1.1, Math.max(6, Math.round(rg * 1.7)), .2, .5, ['#3f7a2c', '#4f8a34', PET[3]]); }
    else { /* garden: parterres circulares de flores y topiario central */
      S.cyl(cx, yI - .12, cz, .75, .65, .45, 10, '#b8b2a2'); S.blob(cx, yI + 1.1, cz, .95, '#3f7a2c', 1);
      /* parterres: un montículo verde continuo y, encima, flores pequeñas apiñadas por sectores de color */
      if (lite) {
      for (let ring = 0; ring < 2; ring++) { const rr = rg * (ring ? .72 : .4), n = Math.max(8, Math.round(rr * TAU / .62)); for (let k = 0; k < n; k++) { const t = k / n * TAU + ring * .3, x = cx + Math.cos(t) * rr, z = cz + Math.sin(t) * rr, col = PET[Math.floor(hash(k * 3 + ring, r.node) * PET.length)]; S.blob(x, Y(x, z) + GT + .2, z, .3 + .08 * hash(k, ring), col, .8, 6); } }
      } else for (let ring = 0; ring < 2; ring++) { const rr = rg * (ring ? .72 : .4), wd = Math.max(.7, Math.min(1.2, rg * .2)), nm = Math.max(10, Math.round(rr * TAU / .55));
        for (let k = 0; k < nm; k++) { const t = k / nm * TAU, x = cx + Math.cos(t) * rr, z = cz + Math.sin(t) * rr; S.blob(x, Y(x, z) + GT + .12, z, wd * .5 + .08 * hash(k, ring + 5), ['#3f7a2c', '#4f8a34', '#468230'][k % 3], .45, 6); }
        const nf = Math.round(rr * TAU * wd * (lite ? 4 : 9)), nsec = 5 + ring; for (let k = 0; k < nf; k++) { const t = hash(k * 7 + ring, r.node + 3) * TAU, d = rr + (hash(k * 11 + ring, r.node + 9) - .5) * wd * .9, x = cx + Math.cos(t) * d, z = cz + Math.sin(t) * d, sec = Math.floor(t / TAU * nsec), col = hash(k, r.node + 17) < .8 ? PET[(sec + ring * 2 + r.node) % PET.length] : PET[Math.floor(hash(k, r.node + 21) * PET.length)];
          S.flower(x, Y(x, z) + GT + .3 + .12 * hash(k, 4), z, .11 + .05 * hash(k, 6), col, .5 * hash(k, 8), hash(k, 10) * TAU); } }
      shrub(rg * .9, Math.max(8, Math.round(rg * 2)), .1, .38, ['#3f7a2c', '#4f8a34']); }

    /* --- bordillo exterior del anillo (se omite donde entra una calle: misma comprobacion que curbMesh) --- */
    if (sdf) { const step = (lite ? 3.8 : 1.9) / (R + .12);
      for (let t = 0; t < TAU; t += step) { const tm = t + step / 2, nx = Math.cos(tm), nz = Math.sin(tm), x = cx + nx * (R + .12), z = cz + nz * (R + .12);
        if (Math.abs(sdf.at(x - nx * .12, z - nz * .12)) > .3 || sdf.at(x - nx * 1.2, z - nz * 1.2) > -.6 || sdf.at(x + nx * 1.2, z + nz * 1.2) < .6) continue; const y = Y(x, z); S.box(x, y - .17, z, .28, y + .17, 1.95, -tm, CURB); } }

    /* --- entradas: isleta separadora, senal de ceda el paso, linea de ceda y flecha --- */
    for (const a of r.arms) { if (!a.drivable) continue; const e = byId.get(a.edge); if (!e) continue; const o = [Math.cos(a.ang), Math.sin(a.ang)], tn = [-o[1], o[0]], hw = e.width / 2, inbound = !e.oneway || (e.oneway === 1 ? e.b === r.node : e.a === r.node);
      const nl = e.oneway ? Math.max(1, e.lanes || 1) : Math.max(1, Math.floor((e.lanes || 2) / 2)), off = e.oneway ? 0 : (nl > 1 ? 1.6 : (e.width >= 9 ? Math.min(e.width * .19, e.width / 2 - 3.4) : e.width * .19)), hh = e.oneway ? 0 : Math.min(1.4, off - 1.2), isl = hh >= .5 && e.length > R + 22;
      const L = (s, l) => [cx + o[0] * s + tn[0] * l, cz + o[1] * s + tn[1] * l];
      if (isl) { const s0 = R + .6, s1 = s0 + Math.min(9, e.length * .22), NSL = 4;
        for (let k = 0; k < NSL; k++) { const f0 = k / NSL, f1 = (k + 1) / NSL, h0 = hh * (1 - f0) + .05, h1 = hh * (1 - f1) + .05, sa = s0 + (s1 - s0) * f0, sb = s0 + (s1 - s0) * f1;
          const P = (s, l, up) => { const [x, z] = L(s, l); return [x, Y(x, z) + (up ? .17 : -.03), z]; };
          S.quad(P(sa, -h0, true), P(sa, h0, true), P(sb, h1, true), P(sb, -h1, true), '#9b9689'); for (const sg of [-1, 1]) S.quad(P(sa, sg * h0, false), P(sb, sg * h1, false), P(sb, sg * h1, true), P(sa, sg * h0, true), CURB); }
        { const P = (s, l, up) => { const [x, z] = L(s, l); return [x, Y(x, z) + (up ? .17 : -.03), z]; }; for (const sg of [-1, 1]) S.quad(P(s1, sg * .05, false), P(s1, -sg * .05, false), P(s1, -sg * .05, true), P(s1, sg * .05, true), CURB); } }
      if (inbound) { const [sx, sz] = isl ? L(R + 2.6, 0) : L(R + 6.5, LSm * (hw + .9)), y0 = Y(sx, sz) + (isl ? .17 : .15), top = y0 + 2.15; S.cyl(sx, y0, sz, .045, .045, 2.15, 5, '#7b7f85');
        const A = (l, h, d) => [sx + tn[0] * l + o[0] * d, top + h, sz + tn[1] * l + o[1] * d], tri = [[.5, .3], [-.5, .3], [0, -.58]]; S.tri(A(tri[0][0], tri[0][1], .02), A(tri[1][0], tri[1][1], .02), A(tri[2][0], tri[2][1], .02), '#c7262c');
        const cg = [0, (.3 * 2 - .58) / 3]; S.tri(...tri.map(([l, h]) => A(cg[0] + (l - cg[0]) * .6, cg[1] + (h - cg[1]) * .6, .04)), '#f4f1ea'); }
      /* linea de ceda (dientes de tiburon) en la mitad de entrada y flecha de entrada */
      if (inbound) { const l0 = (isl ? hh : 0) + .25, l1 = hw - .2; for (let l = l0; l + .55 <= l1; l += .75) { const pt = (s, ll) => { const [x, z] = L(s, LSm * ll); return [x, Y(x, z) + .14, z]; }; M.tri(pt(R + 1.3, l), pt(R + 1.3, l + .55), pt(R + 2.0, l + .275), '#ece8da'); }
        if (e.length > R + 26 && e.width >= 8) { const lc = e.oneway ? 0 : LSm * off, P = (s, l) => { const [x, z] = L(s, l); return [x, Y(x, z) + .14, z]; }, s0 = R + 14; M.quad(P(s0, lc - .13), P(s0, lc + .13), P(s0 + 2.4, lc + .13), P(s0 + 2.4, lc - .13), '#ece8da'); M.tri(P(s0 - 1.0, lc), P(s0, lc - .55), P(s0, lc + .55), '#ece8da'); } } }
    /* discontinua en el borde del anillo, interrumpida en las bocas */
    { const rr = R - .75; for (let t = 0; t < TAU; t += 3.2 / rr) { const t1 = t + 1.4 / rr, tm = (t + t1) / 2, mx = cx + Math.cos(tm) * rr, mz = cz + Math.sin(tm) * rr; let skip = false;
        for (const a of r.arms) { const o = [Math.cos(a.ang), Math.sin(a.ang)], s = (mx - cx) * o[0] + (mz - cz) * o[1], l = Math.abs(-(mx - cx) * o[1] + (mz - cz) * o[0]); if (s > 0 && l < a.hw + 1.2) { skip = true; break; } } if (skip) continue;
        const P = (q, d) => { const x = cx + Math.cos(q) * (rr + d), z = cz + Math.sin(q) * (rr + d); return [x, Y(x, z) + .14, z]; }; M.quad(P(t, -.08), P(t1, -.08), P(t1, .08), P(t, .08), '#ece8da'); } }
  }
  const mat = new SM({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), mmat = new SM({ vertexColors: true, roughness: .85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const m1 = S.mesh(mat), m2 = M.mesh(mmat); if (m1) { m1.castShadow = true; m1.receiveShadow = true; grp.add(m1); } if (m2) { m2.receiveShadow = true; grp.add(m2); }
  return grp;
}
