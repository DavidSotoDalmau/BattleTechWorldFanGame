/* Pulido 59 · Edificios culturales con mas detalle: paifang `cn_gate` (Liao), castillo `jp_castle` (Kurita) y vestido clasico de los palacios
   de piedra (Davion/Steiner/Marik). Misma convencion que hallGeo.js (+z fachada, RNG propio por arquetipo, `lite` movil, huella sin cambios). */
import * as THREE from 'three';
import { stream } from './rng.js';
import { C, hipRoof, dougongRing, lantern, lion, fine, shade } from './palaceGeo.js';
import { chiwen, rod } from './antiguosGeo.js';
import { clamp, autoL1, weather, dedupe, mergeRange, placeParts, jit, lowWall } from './hallGeo.js';

/* tronco de piramide de cuatro caras con degradado vertical (muro de piedra inclinado). k = razon arriba/abajo */
export function frustum(A, x, y, z, w, d, h, k, color, kind = 'plain', top) {
  const g = new THREE.CylinderGeometry(.7071 * k, .7071, 1, 4, 1, true); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(x, y + h / 2, z);
  const ng = g.toNonIndexed(), pos = ng.attributes.position, col = new Float32Array(pos.count * 3), c0 = new THREE.Color(color), c1 = new THREE.Color(top || shade(color, 1.18)), t = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const f = (pos.getY(i) - y) / h; t.copy(c0).lerp(c1, f); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); A.raw(ng, kind);
}

/* ===================== cn_gate: paifang de tres vanos ===================== */
export function buildGate(A, b, pal, opts = {}) {
  const { width: w, height: h } = b.dimensions, lite = !!(opts.lite || b.lite), r = stream(b.seed || 1, 'gate'), p0 = A.parts.length;
  const jade = r.chance(.45), roofC = jade ? C.JADE : C.YEL, fris = jade ? C.JADED : C.REDD, gw = w * .76, xi = gw * .2, xo = gw / 2, hc = h * .7, hs = h * .5, rc = .42, seg = lite ? 5 : 8;
  A.box(0, 0, 0, gw + 2.4, .3, 3.0, C.MARD, 'floor'); /* losa (primera pieza: LOD1) */
  const post = (x, hh) => { A.box(x, .3, 0, 1.5, .8, 1.5, C.MAR, 'plain'); A.cyl(x, 1.1, 0, rc, hh - 1.1, C.RED, 'plain', seg, rc * .92); if (!lite) A.box(x, hh - .3, 0, 1.0, .3, 1.0, C.GOLD, 'plain'); };
  for (const s of [-1, 1]) { post(s * xi, hc); post(s * xo, hs); }
  /* vigas pintadas: arquitrabe doble y friso con paneles dorados */
  const beam = (x0, x1, y, th) => { const L = x1 - x0, cx = (x0 + x1) / 2; A.box(cx, y, 0, L, th, .9, C.TEAL, 'plain'); A.box(cx, y + th, 0, L, .12, 1.0, C.GOLD, 'plain'); if (!lite) { const n = Math.max(2, Math.round(L / 1.8)); for (let i = 0; i < n; i++) A.box(x0 + (i + .5) * L / n, y + th * .5, .47, L / n * .55, th * .5, .04, i % 2 ? C.GOLD : C.JADED, 'plain'); } };
  beam(-xi - .5, xi + .5, hc - .9, .6); if (!lite) beam(-xi - .5, xi + .5, hc - 2.6, .5);
  for (const s of [-1, 1]) beam(Math.min(s * xi, s * xo) - (s > 0 ? 0 : .5), Math.max(s * xi, s * xo) + (s > 0 ? .5 : 0), hs - .8, .5);
  /* tablilla central (placa con marco dorado) */
  A.box(0, hc - 2.0 - .8, 0, 3.2, 1.3, .22, C.GOLD, 'plain'); A.box(0, hc - 2.0 - .7, .13, 2.9, 1.1, .06, '#1f6a52', 'plain'); if (!lite) { A.box(0, hc - 2.0 - .45, .18, 1.9, .26, .04, C.GOLD, 'plain'); A.box(0, hc - 2.0 - .85, .18, 1.2, .2, .04, C.GOLD, 'plain'); }
  /* palos de las tres cubiertas: ménsulas + tejado curvo con remates */
  const roof = (x, y, ww, hh, big) => { A.box(x, y, 0, ww, .35, 1.4, C.REDD, 'plain');
    if (!lite) fine(A, () => dougongRing(A, x, y + .35, 0, ww - .4, .8, 1.5, [C.JADED, C.BLUE, C.TEAL]));
    return hipRoof(A, x, y + (lite ? .35 : 1.1), 0, ww + 2.6, 3.6, hh, { col: roofC, col2: fris, lite, ridge: true, cell: 3.8, chi: big ? .9 : .6, tips: !lite }); };
  roof(0, hc, xi * 2 + 1.2, 2.4, true);
  for (const s of [-1, 1]) roof(s * ((xi + xo) / 2 + .3), hs, (xo - xi) + .4, 1.1, false);
  /* leones guardianes y tambores de piedra en los pilares exteriores, farolas rojas bajo el alero central */
  for (const s of [-1, 1]) { lion(A, s * (xo + 1.0), .3, 1.5, .5, C.MARDD, 0, !lite); if (!lite) lion(A, s * (xi + 1.1), .3, 1.5, .42, C.MARDD, 0, false); }
  if (!lite) for (const s of [-1, 1]) lantern(A, s * (xi - .9), hc - 3.2, .7, .7);
  /* tiras de oracion colgadas de la viga (papel y farolillos): menos que antes pero con variacion */
  if (!lite) { const bw = xi * 2 - .8, n = Math.max(6, Math.round(bw / .8)), yb = hc - 3.4;
    for (let i = 0; i < n; i++) { const x = -bw / 2 + (i + .5) * bw / n, L = r.range(1.0, 2.2); A.box(x, yb - L, .0, bw / n * .55, L, .03, i % 5 === 2 ? '#c9202a' : '#f4efe0', 'plain'); } }
  dedupe(A, p0); weather(A, p0, b.seed || 1); autoL1(A, p0, 4.2); mergeRange(A, p0); placeParts(A, p0, 0, b.foundation && b.foundation.depth > .3 ? .6 : 0);
}

/* ===================== jp_castle ===================== */
export function buildCastle(A, b, pal, opts = {}) {
  const { width: w, depth: d, height: h } = b.dimensions, lite = !!(opts.lite || b.lite), r = stream(b.seed || 1, 'castle'), p0 = A.parts.length, s = Math.min(w, d);
  const ROOF = '#3b3f48', WALL = '#e8e2d2', WALLD = '#d6cfbd', BLK = '#1d1b1f', ST = '#8a877f', GOLD = '#c9a64a', fris = '#25222a';
  const yb = clamp(h * .14, 4, 6.5);
  /* ishigaki: dos terrazas de piedra inclinadas (la primera pieza es la base: LOD1) */
  frustum(A, 0, 0, 0, w * .97, d * .97, yb * .55, .93, '#6f6c64', 'plain', '#85827a'); frustum(A, 0, yb * .55, 0, w * .9, d * .9, yb * .45, .94, '#7a776e', 'plain', '#908d84');
  A.box(0, yb, 0, w * .88, .35, d * .88, '#4a4850', 'plain'); /* friso de coronacion */
  /* tenshu: tres cuerpos con zocalo negro, muros enlucidos con ventanas, aleros curvos y frontones karahafu */
  const hf = clamp(h / 38, .8, 1.25), tiers = [[.56, 5.0 * hf, 3.0 * hf], [.4, 4.3 * hf, 2.7 * hf], [.26, 3.8 * hf, 3.0 * hf]]; let y = yb + .35;
  tiers.forEach(([k, bh, rh], i) => { const ww = s * k + (w - s) * k * .6, dd = s * k + (d - s) * k * .6, wb = Math.max(4, ww), db = Math.max(4, dd);
    A.box(0, y, 0, wb, bh, db, WALL, 'win'); A.box(0, y, 0, wb + .12, 1.3, db + .12, BLK, 'plain'); A.box(0, y + bh - .3, 0, wb + .3, .3, db + .3, BLK, 'plain');
    if (!lite) { for (const sx of [-1, 1]) A.box(sx * (wb / 2 + .02), y + 1.3, 0, .08, bh - 1.7, .5, BLK, 'plain'); fine(A, () => { for (let q = -1; q <= 1; q++) { A.box(q * wb * .3, y + 1.9, db / 2 + .08, wb * .16, bh * .42, .08, BLK, 'plain'); A.box(q * wb * .3, y + 2.0, db / 2 + .1, wb * .13, bh * .36, .05, '#e6d7a8', 'win'); } }); }
    const r1 = hipRoof(A, 0, y + bh, 0, wb * 1.45, db * 1.45, rh, { col: ROOF, col2: fris, lite, ridge: false, top: i === 2 ? [0, 0] : [wb * .5, db * .5], cell: lite ? 8 : 3.6, nv: lite ? 2 : 4, lift: .9, cv: 1.3, figs: 0, tips: false, hipRidge: !lite, hipCol: '#2a2830' });
    if (!lite) { A.gable(0, y + bh + rh * .3, db * .5, 2.6, 1.9, wb * .5, ROOF, Math.PI / 2); A.box(0, y + bh + rh * .3 + 1.5, db * .5 + 1.35, .5, .5, .1, GOLD, 'plain'); } /* karahafu al frente */
    y = r1.top + (i === 2 ? 0 : .1); });
  /* remate: shachihoko y bola */
  A.box(0, y - .1, 0, 1.6, .7, 1.6, fris, 'plain'); A.cone(0, y + .6, 0, .35, 2.2, GOLD, 6);
  if (!lite) for (const sx of [-1, 1]) { A.box(sx * s * .09, y - .1, 0, .5, .8, .5, GOLD, 'plain'); A.tbox(sx * s * .09 - sx * .35, y + .75, 0, .14, .14, 1.1, GOLD, -.9, -sx * Math.PI / 2); }
  /* yagura de las cuatro esquinas, muralla con aspilleras y puerta con escalera de piedra */
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * w * .4, z = sz * d * .4;
    A.box(x, yb, z, 6.4, 3.4, 6.4, WALL, 'win'); A.box(x, yb, z, 6.5, 1.0, 6.5, BLK, 'plain');
    const rr = hipRoof(A, x, yb + 3.4, z, 9.4, 9.4, 2.8, { col: ROOF, col2: fris, lite, ridge: true, top: [3.2, 3.2], cell: lite ? 9 : 3.6, nv: lite ? 2 : 3, lift: .7, chi: .5, figs: 0, tips: false }); if (!lite) A.cone(x, rr.top + .5, z, .22, .9, GOLD, 4); }
  const wl = { lite, col: WALL, trim: '#4a4850', base: '#6f6c64', roof: ROOF, h: 1.9, t: .6, plain: lite };
  const xe = w * .4, ze = d * .4, g = 4.6, gz = d * .4 - 1.2, pw = A.parts.length;
  if (lite) { for (const sz of [-1, 1]) A.box(0, 0, sz * ze, xe * 2 - 6, 1.9, .7, WALL, 'plain'); for (const sx of [-1, 1]) A.box(sx * xe, 0, 0, .7, 1.9, ze * 2 - 6, WALL, 'plain'); }
  else { for (const sz of [-1, 1]) { lowWall(A, -xe + 3.4, sz * ze, sz > 0 ? -g : xe - 3.4, sz * ze, wl); if (sz > 0) lowWall(A, g, sz * ze, xe - 3.4, sz * ze, wl); }
    for (const sx of [-1, 1]) lowWall(A, sx * xe, -ze + 3.4, sx * xe, ze - 3.4, wl); }
  for (let i = pw; i < A.parts.length; i++) A.parts[i].geo.translate(0, yb + .35, 0); /* las murallas se apoyan sobre la base */
  /* puerta (watari yagura) y escalera de piedra hasta la base */
  A.box(0, yb, gz - .7, g * 2 + 1, 3.0, 3.2, WALL, 'win'); A.box(0, yb, gz - .7, g * 2 + 1.1, .9, 3.3, BLK, 'plain'); A.box(0, yb, gz + .95, 3.6, 2.5, .2, '#2a1c14', 'wood');
  hipRoof(A, 0, yb + 3.0, gz - .7, g * 2 + 4.6, 5.8, 2.0, { col: ROOF, col2: fris, lite, ridge: true, cell: lite ? 9 : 3.4, nv: lite ? 2 : 3, lift: .6, chi: .5, figs: 0, tips: false });
  const nst = lite ? 3 : Math.max(4, Math.round(yb / .5)); for (let i = 0; i < nst; i++) A.box(0, 0, gz + .9 + (nst - i) * .42 - .21, 4.4, (i + 1) * yb / nst, .44, i % 2 ? '#9a968b' : '#8a867c', 'plain');
  /* nobori (estandartes) junto a la entrada */
  if (!lite) for (const sx of [-1, 1]) { const px = sx * (g + 3.4), pz = d * .47; A.cyl(px, 0, pz, .1, 6.2, '#3a2a1c', 'plain', 4); A.box(px + sx * .38, 3.2, pz, .62, 2.6, .05, sx < 0 ? '#a3141c' : '#161618', 'plain'); }
  dedupe(A, p0); weather(A, p0, b.seed || 1); autoL1(A, p0, 5.5); mergeRange(A, p0); placeParts(A, p0, 0, b.foundation && b.foundation.depth > .3 ? .6 : 0);
}

/* ===================== vestido clasico de los palacios de piedra (Davion/Steiner/Marik) =====================
   Se AÑADE a la geometria que ya tenian neoclassical / palace / university / renaissance_palace / domed_hall / government_palace / commercial_exchange
   (cuerpo `win` de w x .8h x d, cornisa, columnas en z = d/2 + 1.6 y frontón): zocalo, cintas, esquinas de sillares, capiteles y basas, frontispicio
   con relieve y acroteras, tejado de pizarra/teja tras la cornisa, urnas en la cornisa y remates de cupula. Nada sale de la envolvente anterior (+ ~1 m). */
export function classicDress(A, b, pal, arc, opts = {}) {
  const { width: w, depth: d, height: h } = b.dimensions, lite = !!(opts.lite || b.lite); if (lite) return;
  const r = stream(b.seed || 1, 'classic'), p0 = A.parts.length, shop = b.district === 'commercial', acc = (pal && pal.accent) || '#c8a548';
  const STN = '#cfc8b6', STD = '#a9a290', STL = '#ece6d6', roofC = (pal && pal.roof && pal.roof[0]) || '#4a4e55', hb = h * .8, nc = Math.max(4, Math.round(w / 6)), zc = d / 2 + 1.6;
  const dome = ['domed_hall', 'palace', 'government_palace', 'university'].includes(arc);
  /* zocalo rusticado y cintas de piso (en comercial no: lo ocupan las tiendas) */
  if (!shop) A.box(0, 0, 0, w + .6, 1.1, d + .6, STD, 'plain');
  const nf = Math.max(1, Math.round(hb / 3.8)); for (let i = 1; i < nf; i++) A.box(0, i * hb / nf, 0, w + .3, .28, d + .3, STN, 'plain');
  A.box(0, hb - .62, 0, w + .14, .4, d + .14, shop ? STN : acc, 'plain'); /* friso de color de la facción bajo la cornisa */
  /* esquinas de sillares alternos (4 aristas verticales) */
  if (!shop) fine(A, () => { const nq = Math.max(3, Math.round(hb / 1.6)); for (let i = 0; i < nq; i++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const y = 1.1 + i * (hb - 1.2) / nq, hq = (hb - 1.2) / nq - .12, long = (i + (sx > 0) + (sz > 0)) % 2;
    A.box(sx * (w / 2 - (long ? .55 : .3)), y, sz * (d / 2 + .05), long ? 1.1 : .6, hq, .12, STL, 'plain'); A.box(sx * (w / 2 + .05), y, sz * (d / 2 - (long ? .3 : .55)), .12, hq, long ? .6 : 1.1, STL, 'plain'); } });
  /* portico: estilobato, bases y capiteles de las columnas, entablamento */
  if (!shop) A.box(0, 0, d / 2 + 1.6, w * .8 + 2.4, .5, 2.1, STN, 'plain');
  fine(A, () => { for (let i = 0; i < nc; i++) { const x = (i / (nc - 1) - .5) * w * .8; A.box(x, shop ? 0 : .5, zc, 1.5, .35, 1.5, STN, 'plain'); A.box(x, hb - .55, zc, 1.55, .55, 1.55, STL, 'plain'); A.box(x, hb - .8, zc, 1.2, .26, 1.2, STN, 'plain'); } });
  A.box(0, hb, zc, w * .8 + 1.9, h * .055, 1.7, STL, 'plain'); A.box(0, hb - .3, zc + .86, w * .8 + 1.7, .3, .06, acc, 'plain');
  /* frontispicio: tímpano con relieve y acroteras */
  const gy = h * .86; A.box(0, gy + .25, d / 2 + 1.84, w * .26, h * .075, .1, STD, 'plain'); A.box(0, gy + .25 + h * .075, d / 2 + 1.86, w * .12, h * .03, .08, acc, 'plain');
  for (const x of [-1, 0, 1]) A.box(x * w * .43, gy + (x ? .0 : h * .16), d / 2 + .0, .8, .9, .8, STL, 'plain');
  /* tejado de pizarra/teja tras la cornisa (cuerpo de cuatro aguas, plano arriba) */
  const rf = hipRoof(A, 0, h * .86, -d * .04, w * .92, d * .8, h * .12, { col: roofC, col2: STD, top: [w * .5, d * .3], cell: 6, nv: 3, lift: .12, cv: 1.1, ridge: false, figs: 0, tips: false });
  /* urnas sobre la cornisa: esquinas y cada ~8 m en fachada y trasera */
  const nu = Math.max(2, Math.round(w / 9)); for (const sz of [-1, 1]) for (let i = 0; i <= nu; i++) { const x = -w / 2 + .9 + i * (w - 1.8) / nu; if (sz > 0 && Math.abs(x) < w * .43) continue; A.box(x, h * .86, sz * (d / 2 - .5), .9, .35, .9, STN, 'plain'); A.cyl(x, h * .86 + .35, sz * (d / 2 - .5), .38, .8, STL, 'plain', 6, .3); A.cone(x, h * .86 + 1.15, sz * (d / 2 - .5), .26, .5, acc, 5); }
  /* cupula: tambor con ventanas, linterna y remate */
  if (dome) { const rr = Math.min(w, d) * .22, yd = h * .86 + h * .12; fine(A, () => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; A.box(Math.cos(a) * (rr + .02) - .3, h * .87, Math.sin(a) * (rr + .02) - .3, .6, h * .08, .6, '#d9b870', 'win'); } });
    const top = h * .98 + rr; A.cyl(0, top - .1, 0, rr * .16, 1.2, STL, 'plain', 8); A.cyl(0, top + 1.1, 0, rr * .2, .25, acc, 'plain', 8); A.cone(0, top + 1.35, 0, rr * .14, 1.6, acc, 6); }
  dedupe(A, p0); weather(A, p0, b.seed || 1, .04); autoL1(A, p0, 4.5); mergeRange(A, p0);
}
