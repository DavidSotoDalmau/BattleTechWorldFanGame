/* Pulido 56 · Piezas del palacio imperial de Liao (primitivas reutilizables).
   Solo geometria sobre la API `A` de buildingGeo.mk (box/tbox/cyl/cone/hip/...+ raw): sin DOM ni rng, determinista.
   Convencion: coordenadas locales del recinto, +z = fachada (hacia la avenida), y arriba, origen en el centro de la base.
   Paleta: rojo bermellon #b3262c, amarillo imperial #e6b422, verde jade, marmol #e9e6dc, oro. */
import * as THREE from 'three';
import { chiwen, eaveTip, rod } from './antiguosGeo.js';

export const C = {
  RED: '#b3262c', REDD: '#7d171d', REDL: '#c8403a', YEL: '#e6b422', YELL: '#f2cd57', JADE: '#2f8f6b', JADED: '#1f6a52', MAR: '#e9e6dc', MARD: '#cfc9ba', MARDD: '#a8a393',
  GOLD: '#d8b24a', GOLDD: '#a8842a', BLUE: '#2a5f8f', TEAL: '#2b7a78', DARK: '#2a1a14', WATER: '#3d8296', STONE: '#8f8a7e', BRONZE: '#8a6a34', INK: '#17161a', WOOD: '#6b3a22', FLOOR: '#cfc9b6', PAVE: '#b9b3a2',
};
const tc = new THREE.Color();
const shade = (hex, k) => { tc.set(hex); tc.multiplyScalar(k); return '#' + tc.getHexString(); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* ejecuta fn con las piezas marcadas como "detalle fino" (no entran en el LOD1 de chunk) */
export const fine = (A, fn) => { const p = A.noL1; A.noL1 = true; fn(); A.noL1 = p; };

/* ---------- tejado de aleros curvos ----------
   Cubierta a cuatro aguas (o piramide/frustum) con perfil concavo, esquinas levantadas y alero con friso. Base rectangular w x d a la cota y, cima h.
   o: {col, col2 (friso), top:[w2,d2] (rectangulo superior; por defecto cumbrera de a-b), cv (concavidad), lift (esquinas), fl (vuelo del alero), cell (m por celda), nv,
       ridge (cumbrera con chiwen), figs (figurillas por faldon), hipRidge (limatesas)}. Devuelve {top, corner:(sx,sz)->[x,y,z], a2, b2}. */
export function hipRoof(A, x, y, z, w, d, h, o = {}) {
  const a = w / 2, b = d / 2; let a2, b2;
  if (o.top) { a2 = o.top[0] / 2; b2 = o.top[1] / 2; } else if (a >= b) { a2 = a - b; b2 = 0; } else { a2 = 0; b2 = b - a; }
  const cv = o.cv || 1.5, lift = o.lift !== undefined ? o.lift : Math.min(1.6, .04 * Math.max(w, d) + .3), fl = o.fl !== undefined ? o.fl : .28, nv = o.nv || 3, cell = o.cell || 7;
  const base = new THREE.Color(o.col || C.YEL), pos = [], clr = [], fpos = [], fclr = [], fc = new THREE.Color(o.col2 || '#7d171d'), tmp = new THREE.Color();
  const P = (s, u, v) => {
    let ex, ez, tx, tz;
    if (s === 0) { ex = -a + 2 * a * u; ez = b; tx = -a2 + 2 * a2 * u; tz = b2; } else if (s === 1) { ex = a - 2 * a * u; ez = -b; tx = a2 - 2 * a2 * u; tz = -b2; }
    else if (s === 2) { ex = a; ez = b - 2 * b * u; tx = a2; tz = b2 - 2 * b2 * u; } else { ex = -a; ez = -b + 2 * b * u; tx = -a2; tz = -b2 + 2 * b2 * u; }
    const cu = Math.pow(Math.abs(2 * u - 1), 3);
    return [x + ex + (tx - ex) * v, y + h * Math.pow(v, cv) + lift * cu * Math.pow(1 - v, 2.2) + fl * Math.pow(1 - v, 4), z + ez + (tz - ez) * v];
  };
  const push = (arr, carr, p, q, r, c1, c2, c3, want) => { /* triangulo orientado hacia `want` (vector deseado de la normal) */
    const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e2 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) < 1e-9) return; /* triangulo degenerado (cima) */
    const wnt = typeof want === 'function' ? want((p[0] + q[0] + r[0]) / 3 - x, (p[2] + q[2] + r[2]) / 3 - z) : want, flip = n[0] * wnt[0] + n[1] * wnt[1] + n[2] * wnt[2] < 0;
    if (flip) { arr.push(...p, ...r, ...q); carr.push(c1.r, c1.g, c1.b, c3.r, c3.g, c3.b, c2.r, c2.g, c2.b); } else { arr.push(...p, ...q, ...r); carr.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b, c3.r, c3.g, c3.b); }
  };
  const UP = [0, 1, 0], OUT = (cx, cz) => [cx, 0, cz];
  const tile = (i, j, nvv) => { const v = j / nvv; return tmp.copy(base).multiplyScalar((1 + .045 * ((i + (j & 1)) % 2 ? 1 : -1)) * (.94 + .1 * v) * (j === 0 ? 1.06 : 1)).clone(); };
  for (let s = 0; s < 4; s++) {
    const L = s < 2 ? w : d, nu = clamp(Math.round(L / cell), 2, 9);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const p00 = P(s, i / nu, j / nv), p10 = P(s, (i + 1) / nu, j / nv), p11 = P(s, (i + 1) / nu, (j + 1) / nv), p01 = P(s, i / nu, (j + 1) / nv), c = tile(i, j, nv), c2 = tile(i, j + 1, nv);
      push(pos, clr, p00, p10, p11, c, c, c2, UP); push(pos, clr, p00, p11, p01, c, c2, c2, UP);
    }
    /* friso del alero: del borde de la cubierta (con las esquinas levantadas) al plano y */
    for (let i = 0; i < nu; i++) { const t0 = P(s, i / nu, 0), t1 = P(s, (i + 1) / nu, 0), b0 = [t0[0], y, t0[2]], b1 = [t1[0], y, t1[2]]; push(fpos, fclr, t0, t1, b1, fc, fc, fc, OUT); push(fpos, fclr, t0, b1, b0, fc, fc, fc, OUT); }
  }
  /* cara inferior y (si hay) plano superior */
  const dk = new THREE.Color('#4a2218'); push(fpos, fclr, [x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], dk, dk, dk, [0, -1, 0]); push(fpos, fclr, [x - a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], dk, dk, dk, [0, -1, 0]);
  if (a2 > .01 && b2 > .01) { const t = base.clone(); push(pos, clr, [x - a2, y + h, z - b2], [x + a2, y + h, z - b2], [x + a2, y + h, z + b2], t, t, t, UP); push(pos, clr, [x - a2, y + h, z - b2], [x + a2, y + h, z + b2], [x - a2, y + h, z + b2], t, t, t, UP); }
  const mkGeo = (pp, cc) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.computeVertexNormals(); return g; };
  A.raw(mkGeo(pos, clr), 'roof'); A.raw(mkGeo(fpos, fclr), 'plain');
  const corner = (sx, sz, v = 0) => { const s = sx > 0 ? 2 : 3, u = sx > 0 ? (sz > 0 ? 0 : 1) : (sz > 0 ? 1 : 0); return P(s, u, v); };
  const info = { top: y + h, corner, a2, b2, a, b };
  if (!o.lite) {
    if (o.hipRidge) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let q = corner(sx, sz, 0); for (let k = 1; k <= 3; k++) { const q2 = corner(sx, sz, k / 3); rod(A, q[0], q[1] + .15, q[2], q2[0], q2[1] + .15, q2[2], .34, o.hipCol || shade(o.col || C.YEL, .8)); q = q2; } }
    if (o.figs) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < o.figs; k++) { const q = corner(sx, sz, .14 + k * (.62 / Math.max(1, o.figs - 1))), sc = k === 0 ? 1.25 : 1; A.box(q[0] - .17 * sc, q[1] + .3, q[2] - .17 * sc, .34 * sc, .5 * sc, .34 * sc, k === 0 ? C.GOLD : shade(o.col || C.YEL, .7), 'plain'); A.cone(q[0], q[1] + .8 * sc, q[2], .2 * sc, .6 * sc, C.GOLD, 4); }
    if (o.tips !== false) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = corner(sx, sz, 0); A.cone(q[0] + sx * .1, q[1] + .1, q[2] + sz * .1, .2, .85, C.GOLD, 4); }
  }
  if (o.ridge && (a2 > .5 || b2 > .5)) { const alongX = a2 >= b2, len = 2 * (alongX ? a2 : b2), top = y + h;
    if (alongX) A.box(x, top - .05, z, len + .7, .62, .86, o.ridgeCol || shade(o.col || C.YEL, .85), 'plain'); else A.box(x, top - .05, z, .86, .62, len + .7, o.ridgeCol || shade(o.col || C.YEL, .85), 'plain');
    if (!o.lite) for (const dir of [-1, 1]) chiwen(A, x + (alongX ? dir * (len / 2 + .1) : 0), top + .2, z + (alongX ? 0 : dir * (len / 2 + .1)), o.chi || 1.15, dir, C.GOLD, !alongX); }
  return info;
}

/* ---------- menulas (dougong): banda de ménsulas repetidas bajo el alero ---------- */
export function dougongRing(A, x, y, z, w, d, sp, cols) {
  const nx = Math.max(2, Math.round(w / sp)), nz = Math.max(2, Math.round(d / sp));
  const one = (bx, bz, i, alongX) => { const c = cols[i % cols.length]; A.box(bx, y, bz, .5, .46, .5, c, 'plain'); A.box(bx, y + .46, bz, alongX ? 1.15 : .6, .26, alongX ? .6 : 1.15, i % 2 ? C.GOLD : shade(c, .85), 'plain'); };
  for (let i = 0; i <= nx; i++) { const bx = x - w / 2 + i * w / nx; one(bx, z + d / 2, i, true); one(bx, z - d / 2, i, true); }
  for (let j = 1; j < nz; j++) { const bz = z - d / 2 + j * d / nz; one(x + w / 2, bz, j, false); one(x - w / 2, bz, j, false); }
}

/* ---------- puerta de celosia dorada (varillas) ---------- */
export function latticeDoor(A, cx, y, zf, wd, hd) {
  A.box(cx, y, zf + .03, wd, hd, .1, '#5a1417', 'plain');
  for (const s of [-1, 1]) A.box(cx + s * (wd / 2 - .1), y, zf + .09, .2, hd, .14, C.GOLD, 'plain');
  A.box(cx, y + hd - .2, zf + .09, wd, .2, .14, C.GOLD, 'plain'); A.box(cx, y, zf + .09, wd, .22, .14, C.GOLD, 'plain');
  for (const k of [1, 2]) A.box(cx, y + hd * k / 3 - .05, zf + .1, wd - .3, .1, .1, C.GOLD, 'plain');
  for (const k of [-1, 1]) A.box(cx + k * wd / 6 - .04, y + .2, zf + .1, .08, hd - .4, .1, C.GOLD, 'plain');
  A.box(cx - .22, y + hd * .5 - .2, zf + .12, .44, .4, .06, C.GOLDD, 'plain');
}

/* ---------- salon con columnata ----------
   o: {x,z,y,w,d (huella con columnata), hb (altura de columna), nb (vanos de fachada), nDoor, roof, double:{...}, rich, lite, h1, oh, sp}
   Devuelve {topY, eaveY, ridgeTop, lights:[[x,y,z]...]} */
export function hall(A, o) {
  const { x, z, y, w, d, hb } = o, lite = !!o.lite, lvl = lite ? 0 : (o.lvl === undefined ? 3 : o.lvl), nb = o.nb || 7, rich = !!o.rich && lvl >= 3, col = o.col || C.RED, cm = .55, cd = o.cd || 2.3, rad = o.rad || .4, roof = o.roof || C.YEL;
  const nd = o.nd || Math.max(2, Math.round(d / 5.5)), bayW = (w - 2 * cm) / nb, bayD = (d - 2 * cm) / nd, wz = d / 2 - cm - cd, wx = w / 2 - cm - cd * .8, zf = z + wz, nDoor = o.nDoor === undefined ? 1 : o.nDoor;
  const seg = o.seg || (lvl < 2 ? 6 : 8), lights = [];
  A.box(x, y, z, wx * 2, hb, wz * 2, col, 'plain');
  /* columnata: fachada y trasera completas, costados salvo esquinas */
  const colFn = () => {
    for (let i = 0; i <= nb; i++) { const cx = x - w / 2 + cm + i * bayW; for (const sz of [-1, 1]) { const cz = z + sz * (d / 2 - cm); A.cyl(cx, y, cz, rad, hb, col, 'plain', seg, rad * .88); if (rich) { A.cyl(cx, y, cz, rad * 1.5, .3, C.MAR, 'plain', seg); A.cyl(cx, y + hb - .55, cz, rad * 1.12, .42, C.GOLD, 'plain', seg); } } }
    if (lvl >= 2) for (let j = 1; j < nd; j++) { const cz = z - d / 2 + cm + j * bayD; for (const sx of [-1, 1]) { A.cyl(x + sx * (w / 2 - cm), y, cz, rad, hb, col, 'plain', seg, rad * .88); if (rich) A.cyl(x + sx * (w / 2 - cm), y, cz, rad * 1.5, .3, C.MAR, 'plain', seg); } }
  };
  fine(A, colFn);
  /* fachada: puertas de celosia en los vanos centrales, ventanas de celosia en el resto */
  const c0 = (nb - 1) / 2, dh = Math.min(hb * .8, 7.4);
  for (let i = 0; i < nb; i++) { const cx = x - w / 2 + cm + (i + .5) * bayW, isDoor = Math.abs(i - c0) <= (nDoor - 1) / 2 + 1e-6;
    if (isDoor) { if (lvl < 2) { A.box(cx, y, zf + .03, bayW * .8, dh, .1, '#5a1417', 'plain'); if (lvl === 1) A.box(cx, y + dh - .25, zf + .08, bayW * .8, .25, .12, C.GOLD, 'plain'); } else (o.doorFn || latticeDoor)(A, cx, y, zf, bayW * .78, dh); }
    else if (lvl >= 1) { A.box(cx, y + hb * .22, zf + .03, bayW * .74, hb * .56, .1, '#d9b870', 'win'); if (lvl >= 2) A.box(cx, y + hb * .2, zf + .01, bayW * .8, hb * .6, .08, C.GOLD, 'plain'); }
    if (lvl >= 3 && !isDoor) A.box(cx, y + hb * .22, z - wz - .03, bayW * .74, hb * .56, .1, '#d9b870', 'win'); }
  if (lvl >= 2) for (let j = 0; j < nd; j++) { const cz = z - d / 2 + cm + (j + .5) * bayD; for (const sx of [-1, 1]) A.box(x + sx * (wx + .03), y + hb * .22, cz, .1, hb * .56, bayD * .7, '#d9b870', 'win'); }
  /* arquitrabe pintado + banda de menslulas */
  A.box(x, y + hb, z, w + .4, .85, d + .4, o.beam || C.TEAL, 'plain'); A.box(x, y + hb + .42, z, w + .55, .1, d + .55, C.GOLD, 'plain');
  const y1 = y + hb + .85; let yr = y1;
  if (lvl >= 2 && o.dg !== false) { fine(A, () => dougongRing(A, x, y1, z, w - .2, d - .2, (o.sp || 1.9) * (lvl === 2 ? 1.5 : 1), [C.JADED, C.BLUE, C.TEAL])); yr = y1 + .72; A.box(x, yr, z, w + .1, .3, d + .1, C.REDD, 'plain'); yr += .3; } else { A.box(x, yr, z, w + .1, .4, d + .1, C.REDD, 'plain'); yr += .4; }
  const oh = o.oh || 2.5, W1 = w + 2 * oh, D1 = d + 2 * oh, h1 = o.h1 || 3.4, eaveY = yr;
  const ro = { col: roof, lite: lvl < 1, tips: lvl >= 2, figs: lvl >= 3 ? o.figs : 0, hipRidge: lvl >= 3, ridge: o.ridge !== false, lift: o.lift, chi: o.chi, cell: o.cell, ...(o.roofOpts || {}) };
  let topY;
  if (o.double) {
    const dbl = o.double, tw = W1 * (dbl.kw || .76), td = D1 * (dbl.kd || .68), r1 = hipRoof(A, x, yr, z, W1, D1, h1, { ...ro, ridge: false, top: [tw, td], figs: 0 });
    const ub = Math.min(tw, td) > 3 ? { w: tw - .9, d: td - .9 } : { w: tw, d: td }, hb2 = dbl.hb || 4, yu = r1.top;
    A.box(x, yu - .15, z, ub.w, hb2 + .15, ub.d, col, 'plain');
    if (lvl >= 2) { const n2 = Math.max(3, nb - 2), bw2 = ub.w / n2; for (let i = 0; i < n2; i++) { const cx = x - ub.w / 2 + (i + .5) * bw2; A.box(cx, yu + hb2 * .18, z + ub.d / 2 + .03, bw2 * .72, hb2 * .6, .1, '#d9b870', 'win'); A.box(cx, yu + hb2 * .18, z - ub.d / 2 - .03, bw2 * .72, hb2 * .6, .1, '#d9b870', 'win'); A.box(cx, yu + hb2 * .16, z + ub.d / 2 + .01, bw2 * .8, hb2 * .64, .08, C.GOLD, 'plain'); }
      const n3 = Math.max(2, Math.round(ub.d / 5.5)); for (let j = 0; j < n3; j++) for (const sx of [-1, 1]) A.box(x + sx * (ub.w / 2 + .03), yu + hb2 * .18, z - ub.d / 2 + (j + .5) * ub.d / n3, .1, hb2 * .6, ub.d / n3 * .7, '#d9b870', 'win'); }
    A.box(x, yu + hb2, z, ub.w + .35, .6, ub.d + .35, o.beam || C.TEAL, 'plain'); let yr2 = yu + hb2 + .6;
    if (lvl >= 2 && o.dg !== false) { fine(A, () => dougongRing(A, x, yr2, z, ub.w - .1, ub.d - .1, (o.sp || 1.9) * (lvl === 2 ? 1.4 : .9), [C.JADED, C.BLUE, C.TEAL])); yr2 += .72; A.box(x, yr2, z, ub.w + .2, .28, ub.d + .2, C.REDD, 'plain'); yr2 += .28; } else { A.box(x, yr2, z, ub.w + .2, .3, ub.d + .2, C.REDD, 'plain'); yr2 += .3; }
    const oh2 = dbl.oh || 2.3, r2 = hipRoof(A, x, yr2, z, ub.w + 2 * oh2, ub.d + 2 * oh2, dbl.h2 || 4.6, { ...ro });
    topY = r2.top + (lite ? .6 : 1.0);
  } else { const r1 = hipRoof(A, x, yr, z, W1, D1, h1, ro); topY = r1.top + (lite ? .5 : 1.0); }
  /* faroles bajo el alero de fachada */
  const nl = o.lanterns === undefined ? Math.min(nb + 1, 8) : o.lanterns;
  for (let i = 0; i < nl; i++) { const cx = x - w / 2 + cm + (i + .5) * (w - 2 * cm) / nl; lights.push([cx, yr - .2, z + d / 2 + .2 - 0.0]); lantern(A, cx, yr - .75, z + d / 2 - .05, .9); }
  return { topY, eaveY, lights, wz, zf, W1, D1 };
}

/* farol rojo colgante o sobre soporte (marca la posicion de luz nocturna en A.lights) */
export function lantern(A, x, y, z, s = 1) {
  if (A.lights) A.lights.push([x, y + .5 * s, z]);
  A.cyl(x, y, z, .38 * s, .8 * s, '#c8202a', 'plain', 6, .34 * s); A.box(x - .2 * s, y + .8 * s, z - .2 * s, .4 * s, .12 * s, .4 * s, C.GOLD, 'plain'); A.box(x - .03 * s, y - .4 * s, z - .03 * s, .06 * s, .4 * s, .06 * s, C.GOLD, 'plain');
}

/* ---------- balaustrada de marmol: postes con remate + dos barandas, con cabezas de dragon opcionales ---------- */
export function balustrade(A, x0, z0, x1, z1, y, o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0); if (L < .5) return; const sp = o.sp || 2.4, n = Math.max(1, Math.round(L / sp)), alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0), h = o.h || 1.0, out = o.out || [0, 0], lite = !!o.lite;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, col = o.col || C.MAR;
  if (lite) { A.box(cx, y + h * .1, cz, alongX ? L : .26, h * .9, alongX ? .26 : L, col, 'plain'); return; }
  fine(A, () => {
    for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, pz = z0 + (z1 - z0) * i / n;
      A.box(px, y, pz, .36, h + .1, .36, col, 'plain'); if (!o.nocap) A.box(px, y + h + .1, pz, .5, .14, .5, C.MARD, 'plain');
      if (o.garg && i % o.garg === 1 && (out[0] || out[1])) { const ry = Math.abs(out[0]) > .5 ? Math.PI / 2 : 0; A.tbox(px + out[0] * .55, y + .2, pz + out[1] * .55, .26, .26, 1.3, C.MARDD, .55, ry + (out[0] < 0 || out[1] < 0 ? Math.PI : 0)); } }
    A.box(cx, y + h * .66, cz, alongX ? L : .2, .2, alongX ? .2 : L, col, 'plain'); A.box(cx, y + .22, cz, alongX ? L : .2, .16, alongX ? .2 : L, C.MARD, 'plain');
  });
}
/* anillo de balaustrada alrededor de un rectangulo (centro cx,cz; w x d) con huecos en la fachada (+z) y la trasera (-z) */
export function balustradeRing(A, cx, cz, w, d, y, o = {}) {
  const gf = o.gapF || 0, gb = o.gapB || 0, hw = w / 2, hd = d / 2, lite = o.lite, p = { ...o };
  const seg = (xa, za, xb, zb, out) => balustrade(A, xa, za, xb, zb, y, { ...p, out });
  if (gf) { seg(cx - hw, cz + hd, cx - gf, cz + hd, [0, 1]); seg(cx + gf, cz + hd, cx + hw, cz + hd, [0, 1]); } else seg(cx - hw, cz + hd, cx + hw, cz + hd, [0, 1]);
  if (gb) { seg(cx - hw, cz - hd, cx - gb, cz - hd, [0, -1]); seg(cx + gb, cz - hd, cx + hw, cz - hd, [0, -1]); } else seg(cx - hw, cz - hd, cx + hw, cz - hd, [0, -1]);
  seg(cx - hw, cz - hd, cx - hw, cz + hd, [-1, 0]); seg(cx + hw, cz - hd, cx + hw, cz + hd, [1, 0]);
}

/* ---------- escalinata imperial: dos tramos de peldanos + rampa central con relieve de dragon ----------
   dir = +1 (hacia +z, fachada) o -1; zf = z de la cara de la terraza; y0..y1 = cotas. xs = centro de los tramos laterales, ws = ancho, wr = ancho de rampa */
export function imperialStair(A, zf, y0, y1, run, dir, o = {}) {
  const lite = !!o.lite, H = y1 - y0, n = lite ? 4 : Math.max(6, Math.round(H / .27)), xs = o.xs === undefined ? 6.4 : o.xs, ws = o.ws || 5.4, wr = o.wr === undefined ? 6.6 : o.wr, rise = H / n, st = run / n, col = C.MAR, x0 = o.x || 0;
  const flights = xs > 0 && ws > 0 ? [-1, 1] : [];
  for (const sx of flights) for (let i = 1; i <= n; i++) { const dpt = (n - i + 1) * st; A.box(x0 + sx * xs, y0, zf + dir * dpt / 2 - 0, ws, i * rise, dpt, i % 2 ? col : C.MARD, 'plain'); }
  if (wr > 0) { const L = Math.hypot(run, H), th = Math.atan2(H, run), zc = zf + dir * run / 2, yc = (y0 + y1) / 2 - .17, rx = dir > 0 ? th : -th;
    A.tbox(x0, yc, zc, wr, .36, L + .1, '#dcd7c8', rx, 0);
    if (!lite) { /* relieve: dragon entre nubes en tableros ligeramente mas oscuros */
      const nz = [(dir > 0 ? H : -H) / L * 0 + 0, 0]; const ny = run / L, nzz = dir * H / L; /* normal hacia fuera-arriba */
      const at = (s, dx, t, wd, ln, c) => A.tbox(x0 + dx, yc + (-s * H / L) * 1 + ny * (.18 + t), zc + dir * (s * run / L) + nzz * (.18 + t), wd, .08, ln, c, rx, 0);
      for (let k = -2; k <= 2; k++) at(k * L * .17, 0, 0, wr * .5 + (k % 2 ? .1 : 0), L * .13, C.MARDD);
      for (const sx of [-1, 1]) for (let k = -2; k <= 2; k++) at(k * L * .2, sx * wr * .38, 0, wr * .16, L * .1, k % 2 ? C.GOLDD : C.MARDD);
      at(0, 0, .06, wr * .16, L * .8, C.GOLD); at(-L * .3, 0, .08, wr * .3, L * .1, C.GOLD); } }
}

/* ---------- leon guardian de piedra/bronce sobre pedestal (mira a +z; ry gira el conjunto) ---------- */
export function lion(A, x, y, z, s = 1, col = C.MARDD, ry = 0, rich = true) {
  const c = Math.cos(ry), sn = Math.sin(ry), T = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  const b = (lx, yy, lz, w, h, d, cc, k = 'plain') => { const [px, pz] = T(lx * s, lz * s); A.box(px, y + yy * s, pz, w * s, h * s, d * s, cc, k, ry); };
  b(0, 0, 0, 1.6, .5, 1.9, C.MARD); b(0, .5, 0, 1.3, .35, 1.6, C.MARDD);
  b(0, .85, -.1, .9, .85, 1.2, col); b(0, 1.2, .55, .62, .7, .45, col); b(0, 1.55, .75, .66, .6, .5, shade(col, 1.08));
  if (rich) { b(0, 1.45, .45, .98, .72, .32, shade(col, .72)); b(-.26, .85, .62, .2, .5, .2, shade(col, .85)); b(.26, .85, .62, .2, .5, .2, shade(col, .85)); b(0, 1.25, -.7, .3, .5, .5, shade(col, .8)); b(0, 1.5, 1.05, .34, .22, .14, C.GOLDD); }
}
/* huabiao: columna de marmol con tablero de nubes y remate */
export function huabiao(A, x, z, s = 1) {
  A.box(x - 1.6 * s, 0, z - 1.6 * s, 3.2 * s, .5 * s, 3.2 * s, C.MARD, 'plain'); A.box(x - 1.3 * s, .5 * s, z - 1.3 * s, 2.6 * s, .45 * s, 2.6 * s, C.MAR, 'plain'); A.cyl(x, .95 * s, z, .5 * s, 8.6 * s, C.MAR, 'plain', 8, .4 * s);
  A.box(x - 2.0 * s, 8.8 * s, z - .16 * s, 4.0 * s, .22 * s, .32 * s, C.MAR, 'plain'); A.box(x - .16 * s, 8.8 * s, z - 2.0 * s, .32 * s, .22 * s, 4.0 * s, C.MAR, 'plain'); A.cyl(x, 9.5 * s, z, .66 * s, .35 * s, C.MAR, 'plain', 8); A.cone(x, 9.85 * s, z, .5 * s, 1.1 * s, C.MARD, 6);
}
/* incensario de bronce (tripode) */
export function burner(A, x, y, z, s = 1) {
  A.cyl(x, y, z, 1.1 * s, .4 * s, C.MARD, 'plain', 8); A.cyl(x, y + .4 * s, z, .8 * s, 1.5 * s, C.BRONZE, 'metal', 8, .95 * s); A.cyl(x, y + 1.9 * s, z, 1.0 * s, .22 * s, C.GOLDD, 'metal', 8); A.cone(x, y + 2.1 * s, z, .9 * s, 1.1 * s, C.BRONZE, 8);
  for (const a of [0, 2.1, 4.2]) A.cyl(x + Math.cos(a) * .75 * s, y + .4 * s, z + Math.sin(a) * .75 * s, .14 * s, .8 * s, C.BRONZE, 'metal', 4);
}
export function crane(A, x, y, z, s = 1, ry = 0) { /* grulla de bronce sobre pedestal */
  A.box(x - .7 * s, y, z - .7 * s, 1.4 * s, .5 * s, 1.4 * s, C.MARD, 'plain'); for (const dx of [-.22, .22]) A.cyl(x + dx * s, y + .5 * s, z, .06 * s, 1.5 * s, C.BRONZE, 'metal', 4);
  A.box(x - .3 * s, y + 1.95 * s, z - .6 * s, .6 * s, .6 * s, 1.2 * s, C.BRONZE, 'metal'); A.tbox(x, y + 2.9 * s, z + .55 * s, .14 * s, 1.1 * s, .14 * s, C.BRONZE, -.3, ry); A.box(x - .08 * s, y + 3.35 * s, z + .72 * s, .16 * s, .16 * s, .55 * s, C.GOLDD, 'metal');
}
export function turtle(A, x, y, z, s = 1) { /* tortuga de bronce sobre pedestal */
  A.box(x - .9 * s, y, z - .9 * s, 1.8 * s, .4 * s, 1.8 * s, C.MARD, 'plain'); A.cyl(x, y + .4 * s, z, .9 * s, .6 * s, C.BRONZE, 'metal', 8, .6 * s); A.box(x - .2 * s, y + .45 * s, z + .75 * s, .4 * s, .35 * s, .7 * s, C.BRONZE, 'metal'); A.cone(x, y + 1.0 * s, z, .3 * s, .8 * s, C.GOLDD, 5);
}
/* banderola (mastil + banderin jade con orla dorada) */
export function banner(A, x, z, hgt = 11, face = 1) {
  A.cyl(x, 0, z, .14, hgt, C.DARK, 'plain', 5); A.cone(x, hgt, z, .22, .7, C.GOLD, 5); A.box(x + .14 * face, hgt - 4.2, z - .02, 1.7 * face, 3.8, .06, '#2f9a6b', 'plain'); A.box(x + .14 * face, hgt - 4.2, z - .03, 1.7 * face, .22, .08, C.GOLD, 'plain'); A.box(x + .14 * face, hgt - .42, z - .03, 1.7 * face, .22, .08, C.GOLD, 'plain');
}
/* arboles sencillos */
export function cypress(A, x, z, s = 1) { A.cyl(x, 0, z, .22 * s, 1.4 * s, '#4a3524', 'wood', 5); A.cone(x, 1.0 * s, z, 1.0 * s, 4.6 * s, '#2b5a38', 6); }
export function pine(A, x, z, s = 1) { A.cyl(x, 0, z, .3 * s, 2.6 * s, '#4a3524', 'wood', 5); A.cone(x, 1.4 * s, z, 2.1 * s, 2.6 * s, '#2e5a35', 7); A.cone(x, 2.9 * s, z, 1.55 * s, 2.2 * s, '#37663d', 7); A.cone(x, 4.2 * s, z, 1.0 * s, 1.7 * s, '#2e5a35', 7); }
export function blossom(A, x, z, s = 1, c = '#e8a8b8') { A.cyl(x, 0, z, .24 * s, 2.0 * s, '#4a3524', 'wood', 5); A.cone(x, 1.6 * s, z, 2.1 * s, 2.0 * s, c, 7); A.cone(x, 3.0 * s, z, 1.4 * s, 1.5 * s, shade(c, 1.06), 7); }
export function rock(A, x, y, z, s, ry = 0) { A.tbox(x, y + .55 * s, z, 1.9 * s, 1.1 * s, 1.4 * s, '#8d887c', .12, ry); A.tbox(x + .5 * s, y + 1.25 * s, z + .1 * s, 1.0 * s, 1.3 * s, .9 * s, '#9a958a', -.1, ry + .6); }
export { eaveTip, rod, shade };
