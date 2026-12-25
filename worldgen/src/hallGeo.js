/* Pulido 59 · Sala imperial de Liao (`imperial_hall`) a escala de edificio de barrio, con las piezas del palacio (palaceGeo.js).
   Solo geometria sobre la API `A` de buildingGeo.mk; RNG propio (`stream(seed,'hall')`), no consume el stream 'geo' ni 'det'.
   Convencion: +z = fachada, origen en el centro de la huella (w x d, la que da el plan urbano: NO se cambia). La sala ocupa la mitad trasera
   (proporcion ~2:1 con aleros) y el tercio delantero es un patio de losas con muro bajo, puerta, leones y un incensario.
   Variantes por semilla: 0 sala simple de un alero, 1 sala de doble alero (terraza de 2 niveles si cabe), 2 sala con galerias laterales.
   `lite` (movil, `b.lite`) <= 30 % de los triangulos. Si `b.door.side` != 0 se gira todo el conjunto como hacia la puerta generica. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stream } from './rng.js';
import { C, hipRoof, hall, balustradeRing, imperialStair, lion, burner, crane, turtle, huabiao, lantern, cypress, fine, shade } from './palaceGeo.js';
import { chiwen } from './antiguosGeo.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* LOD1 automatico: solo las piezas grandes (> minDim) y no marcadas como detalle fino */
export function autoL1(A, p0, minDim = 5.5) {
  for (let i = p0; i < A.parts.length; i++) { const p = A.parts[i]; if (p.noL1) { p.l1 = false; continue; }
    p.geo.computeBoundingBox(); const bb = p.geo.boundingBox; p.l1 = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) > minDim; }
}
/* gira (hacia la puerta) y eleva (cimiento) las piezas creadas desde p0 */
export function placeParts(A, p0, side, lift) {
  const th = side * Math.PI / 2;
  for (let i = p0; i < A.parts.length; i++) { const g = A.parts[i].geo; if (side) g.rotateY(th); if (lift) g.translate(0, lift, 0); }
}
/* envejecido por vertice (Pulido 59): variacion de brillo por pieza (ruido), degradado vertical que oscurece la base (manchas de humedad/suciedad en zocalos),
   caras superiores algo mas claras (aristas) y mas oscuras las inferiores. Solo piezas planas/suelo/madera (no tejados con su propio patron, ni ventanas). */
export function weather(A, p0, seed, k = .05) {
  const hs = (n) => { let h = Math.imul(n + 1 + seed * 31, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  for (let i = p0; i < A.parts.length; i++) { const p = A.parts[i]; if (!['plain', 'floor', 'plank', 'wood'].includes(p.kind)) continue; const g = p.geo, pos = g.attributes.position, col = g.attributes.color; if (!col) continue;
    g.computeBoundingBox(); const bb = g.boundingBox, hh = bb.max.y - bb.min.y, base = 1 + (hs(i) * 2 - 1) * k, nrm = g.attributes.normal;
    for (let v = 0; v < pos.count; v++) { let f = base; if (hh > .8) f *= .9 + .14 * Math.min(1, (pos.getY(v) - bb.min.y) / hh); if (nrm) { const ny = nrm.getY(v); if (ny > .9) f *= 1.05; else if (ny < -.9) f *= .85; }
      f *= 1 + (hs(i * 131 + v) * 2 - 1) * .012; col.setXYZ(v, col.getX(v) * f, col.getY(v) * f, col.getZ(v) * f); } }
}
/* fusiona las piezas del mismo tipo/LOD de un edificio en una sola malla (sin perdida: el color va por vertice). Mantiene las `keep` primeras (siempre en LOD1).
   Pasa de ~500 piezas a ~25 partes por edificio: el visor clona/combina cada parte, asi que el tiempo de carga sube mucho menos que los triangulos.
   `A.parts.rawPieces` acumula las primitivas fusionadas (para las metricas de piezas). */
export function mergeRange(A, p0, keep = 2) {
  const head = A.parts.slice(p0, p0 + keep), rest = A.parts.slice(p0 + keep), groups = new Map();
  for (const p of rest) { const k = p.kind + '|' + (p.l1 ? 1 : 0) + (p.noL1 ? 1 : 0); let g = groups.get(k); if (!g) groups.set(k, g = { kind: p.kind, l1: !!p.l1, noL1: !!p.noL1, geos: [] }); g.geos.push(p.geo); }
  A.parts.length = p0; for (const p of head) A.parts.push(p); let merged = 0;
  for (const g of groups.values()) { const geo = g.geos.length === 1 ? g.geos[0] : mergeGeometries(g.geos, false);
    if (!geo) { for (const q of g.geos) A.parts.push({ geo: q, kind: g.kind, l1: g.l1, ...(g.noL1 ? { noL1: true } : {}) }); continue; } merged += g.geos.length - 1; A.parts.push({ geo, kind: g.kind, l1: g.l1, ...(g.noL1 ? { noL1: true } : {}) }); }
  A.parts.rawPieces = (A.parts.rawPieces || 0) + merged;
}
/* quita piezas identicas superpuestas (postes de esquina que dibujan dos tramos de balaustrada): evita z-fighting y triangulos inutiles */
export function dedupe(A, p0) {
  const seen = new Set(), keep = []; for (let i = p0; i < A.parts.length; i++) { const p = A.parts[i]; p.geo.computeBoundingBox(); const bb = p.geo.boundingBox;
    const k = [p.kind, p.geo.attributes.position.count, bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z].map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join('/'); if (seen.has(k)) continue; seen.add(k); keep.push(p); }
  A.parts.length = p0; for (const p of keep) A.parts.push(p);
}
export const jit = (hex, r, k = .05) => shade(hex, 1 + (r.next() * 2 - 1) * k);

/* puerta de dos hojas: marco, dintel dorado, tableros, ventana de celosia con luz calida (kind win), aldabas y umbral */
export function hallDoor(A, cx, y, zf, wd, hd) {
  const fw = .3, lw = (wd - fw * 2) / 2, hh = hd - .46;
  for (const s of [-1, 1]) A.box(cx + s * (wd / 2 - fw / 2), y, zf + .07, fw, hd, .24, C.REDD, 'plain');
  A.box(cx, y + hd - .38, zf + .07, wd, .38, .26, C.REDD, 'plain'); A.box(cx, y + hd - .22, zf + .21, wd - .3, .1, .04, C.GOLD, 'plain');
  for (const s of [-1, 1]) { const lx = cx + s * lw / 2;
    A.box(lx, y + .1, zf + .04, lw - .03, hh, .12, '#6a1a1c', 'plain');
    A.box(lx, y + .28, zf + .11, lw - .44, hh * .34, .05, '#8a2326', 'plain');
    A.box(lx, y + .1 + hh * .46, zf + .11, lw - .44, hh * .42, .04, '#e0b866', 'win');
    A.box(lx, y + .1 + hh * .4, zf + .13, lw - .3, .1, .06, C.GOLD, 'plain');
    A.box(lx, y + .1 + hh * .46, zf + .135, .06, hh * .42, .04, C.GOLD, 'plain'); }
  A.box(cx, y, zf + .55, wd + .5, .14, 1.0, C.MARD, 'plain');
}

/* tramo de muro bajo del patio: zocalo, cuerpo rojo con pilastras, viga y tejadillo vidriado */
export function lowWall(A, x0, z0, x1, z1, o = {}) {
  const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0), L = Math.hypot(x1 - x0, z1 - z0); if (L < .6) return;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = o.t || .55, H = o.h || 1.75, lite = !!o.lite, roof = o.roof || C.YEL, body = o.col || C.RED, trim = o.trim || C.TEAL;
  const sz = (a, b) => (alongX ? [a, b] : [b, a]);
  A.box(cx, 0, cz, sz(L, t + .22)[0], .3, sz(L, t + .22)[1], o.base || C.MARD, 'plain');
  A.box(cx, .3, cz, sz(L, t)[0], H - .3 - .26, sz(L, t)[1], body, 'plain');
  A.box(cx, H - .26, cz, sz(L, t + .12)[0], .26, sz(L, t + .12)[1], trim, 'plain');
  A.gable(cx, H, cz, L + .3, .62, t + .9, roof, alongX ? 0 : Math.PI / 2);
  if (!lite && !o.plain) { const n = Math.max(1, Math.floor(L / 4.4)); fine(A, () => { for (let i = 0; i <= n; i++) { const p = -L / 2 + i * L / n, px = alongX ? cx + p : cx, pz = alongX ? cz : cz + p; A.box(px, .3, pz, alongX ? .5 : t + .12, H - .56, alongX ? t + .12 : .5, shade(body, .86), 'plain'); }
    for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * L / n, px = alongX ? cx + p : cx, pz = alongX ? cz : cz + p, ww = L / n - .9; if (ww > 1.6) A.box(px, .7, pz, alongX ? ww : t + .06, H - 1.35, alongX ? t + .06 : ww, '#d9b870', 'win'); } }); }
}
/* puerta del patio (vano abierto con pabellon, faroles y leones) en un muro a lo largo de x, z = cz */
export function courtGate(A, cx, cz, gw, o = {}) {
  const lite = !!o.lite, hp = 3.7;
  for (const s of [-1, 1]) { const px = cx + s * (gw / 2 + .45); A.box(px, 0, cz, .9, .35, 1.2, C.MARD, 'plain'); A.box(px, .35, cz, .72, hp - .35, .9, C.RED, 'plain'); }
  A.box(cx, hp - .5, cz, gw + 2.3, .5, 1.05, C.TEAL, 'plain'); A.box(cx, hp - .32, cz + .54, gw + 1.9, .1, .04, C.GOLD, 'plain');
  hipRoof(A, cx, hp, cz, gw + 3.6, 3.4, 1.35, { col: o.roof || C.YEL, col2: o.fris, lite, ridge: true, cell: 3, chi: .6, tips: !lite });
  if (!lite) { for (const s of [-1, 1]) { lantern(A, cx + s * (gw / 2 - .4), hp - 1.7, cz + .45, .6); lion(A, cx + s * (gw / 2 + 2.0), 0, cz + 1.0, .6, C.MARDD, 0, false); } }
  else for (const s of [-1, 1]) lion(A, cx + s * (gw / 2 + 2.0), 0, cz + 1.0, .6, C.MARDD, 0, false);
}
/* galeria lateral abierta hacia el patio: columnas por ambos lados, muro exterior con celosias, cubierta a cuatro aguas (ejes: long en z) */
export function gallery(A, x, z0, z1, side, o = {}) {
  const lite = !!o.lite, L = Math.abs(z1 - z0), zc = (z0 + z1) / 2, gw = 3.8, hb = 3.6, t = .45;
  A.box(x, 0, zc, gw + .8, t, L + .6, C.MAR, 'plain');
  A.box(x + side * (gw / 2 - .25), t, zc, .5, hb, L, C.RED, 'plain');
  const n = Math.max(2, Math.round(L / 2.7));
  if (!lite) fine(A, () => { for (let i = 0; i <= n; i++) { const cz = z0 + (z1 - z0) * i / n; A.cyl(x - side * (gw / 2 - .3), t, cz, .22, hb, C.RED, 'plain', 6, .2); A.box(x - side * (gw / 2 - .3), t, cz, .64, .18, .64, C.MARD, 'plain'); }
    for (let i = 0; i < n; i++) { const cz = z0 + (z1 - z0) * (i + .5) / n; A.box(x + side * (gw / 2 - .53), t + .7, cz, .06, 1.5, L / n * .6, '#d9b870', 'win'); } });
  else for (let i = 0; i <= 2; i++) A.cyl(x - side * (gw / 2 - .3), t, z0 + (z1 - z0) * i / 2, .22, hb, C.RED, 'plain', 5);
  A.box(x, t + hb, zc, gw + .5, .5, L + .5, C.TEAL, 'plain'); A.box(x, t + hb + .5, zc, gw + .6, .3, L + .6, C.REDD, 'plain');
  hipRoof(A, x, t + hb + .8, zc, gw + 2.5, L + 2.5, 1.9, { col: o.roof || C.YEL, col2: o.fris, lite, ridge: true, cell: 3.4, chi: .7, tips: !lite });
}

/* ===================== sala imperial ===================== */
export function buildImperialHall(A, b, pal, opts = {}) {
  const { width: W0, depth: D0, height: H } = b.dimensions, lite = !!(opts.lite || b.lite), side = (b.door && b.door.side) || 0, sw = side === 1 || side === 3;
  const W = sw ? D0 : W0, D = sw ? W0 : D0, r = stream(b.seed || 1, 'hall'), p0 = A.parts.length;
  const variant = opts.variant !== undefined ? opts.variant : r.int(0, 2), jade = r.chance(.4), lift = b.foundation && b.foundation.depth > .3 ? .6 : 0;
  const roofC = jade ? C.JADE : C.YEL, fris = jade ? C.JADED : C.REDD, ridgeC = jade ? C.GOLD : shade(C.YEL, .8);
  /* reparto en z: terraza atras, patio delante */
  const wT = W * .94, dtT = Math.min(D * .68, wT * .6), zT0 = -D / 2 + .5, zT1 = zT0 + dtT, zTc = (zT0 + zT1) / 2, courtD = D / 2 - zT1;
  const two = variant === 1 && W >= 34, double = variant === 1 || (variant === 2 && r.chance(.5)), t0 = two ? 1.3 : variant === 0 ? 1.5 : 1.3, t1 = two ? 1.1 : 0, ty = t0 + t1;
  const mark = (n) => { if (opts.rep) opts.rep.push([n, A.parts.length]); };
  /* suelo del recinto: primera pieza (se conserva en LOD1) y losas del patio */
  A.box(0, 0, 0, W, .16, D, '#a9a392', 'floor');
  /* terraza de marmol */
  const tier = (w, d, zc, y0, t) => { A.box(0, y0, zc, w, t, d, C.MAR, 'plain');
    if (!lite) { A.box(0, y0, zc, w + .5, .38, d + .5, C.MARDD, 'plain'); A.box(0, y0 + t - .1, zc, w + .24, .12, d + .24, '#f1eee4', 'plain'); } };
  tier(wT, dtT, zTc, 0, t0);
  let w1 = wT, d1 = dtT, zc1 = zTc;
  if (two) { w1 = wT - 3; d1 = dtT - 4.3; zc1 = zT0 + 1.5 + d1 / 2; tier(w1, d1, zc1, t0, t1); }
  const zTop1 = zc1 + d1 / 2;
  A.box(0, ty + .02, zc1, w1 - 1.4, .03, d1 - 1.4, '#d8d2c2', 'floor');
  /* escalinata con rampa de relieve (y balaustrada con huecos) */
  const wr = clamp(wT * .08, 1.8, 3.0), ws = clamp(wT * .07, 1.9, 2.8), xs = wr / 2 + ws / 2 + .1, gapF = xs + ws / 2 + .3;
  imperialStair(A, zT1, 0, t0, t0 * 2.5, 1, { xs, ws, wr, lite });
  if (two) imperialStair(A, zTop1, t0, ty, t1 * 2.1, 1, { xs, ws, wr, lite });
  balustradeRing(A, 0, zTc, wT - .9, dtT - .9, t0, { gapF, gapB: 0, lite, sp: 6.0, garg: 0 });
  if (two) balustradeRing(A, 0, zc1, w1 - .8, d1 - .8, ty, { gapF, gapB: 0, lite: true });
  mark('terraza+escaleras+balaustradas');
  /* sala */
  const mx = two ? 2.0 : 2.2, w_h = w1 - 2 * mx - (variant === 2 ? 0 : 0), d_h = Math.min(d1 - 4.4, w_h / 1.8 + 1), zh = zc1 + .0;
  const hb = clamp(H * (double ? .27 : .33), 4.4, 8.2), nb0 = Math.round((w_h - 1.1) / 4.4), nb = clamp(nb0 % 2 ? nb0 : nb0 + 1, 3, 9), oh = hb / 3;
  const rh = { col: roofC, col2: fris, ridgeCol: ridgeC, hipCol: shade(roofC, .78) };
  const res = hall(A, { x: 0, z: zh, y: ty, w: w_h, d: d_h, hb, nb, nDoor: nb >= 5 ? 3 : 1, roof: roofC, roofOpts: rh, double: double ? { hb: hb * .6, h2: hb * .72, oh: hb * .3, kw: .72, kd: .66 } : false,
    h1: hb * (double ? .5 : .8), oh, rich: false, lvl: 2, lite, lanterns: lite ? 0 : variant === 1 ? Math.min(nb + 1, 6) : 4, seg: 6, doorFn: hallDoor, beam: variant === 1 ? C.BLUE : C.TEAL, cell: lite ? 7 : 4.2, figs: 1, sp: 3.4 });
  mark('sala');
  /* trazo dorado en el arquitrabe: paneles pintados entre columnas (cara de fachada) */
  if (!lite) { const bayW = (w_h - 1.1) / nb; for (let i = 0; i < nb; i++) A.box(-w_h / 2 + .55 + (i + .5) * bayW, ty + hb + .18, zh + d_h / 2 + .23, bayW * .56, .46, .04, i % 2 ? C.GOLD : C.JADED, 'plain'); }
  /* leones sobre la terraza junto a la escalinata */
  if (!lite) for (const s of [-1, 1]) lion(A, s * (gapF + 1.5), ty, zTop1 - .9, .8, C.MARDD, 0, true);
  mark('leones+arquitrabe');
  /* patio: losas, eje de marmol, muro, puerta, incensario, arboles y pabellones laterales */
  const zc0 = zT1 + (two ? 0 : 0), cz0 = (zc0 + D / 2) / 2, cw = W - 1.6, ch = D / 2 - .8 - zc0 - .4;
  if (ch > 2) {
    A.box(0, .16, (zc0 + .4 + D / 2 - .8) / 2, cw, .06, ch, '#c4bda9', 'floor');
    if (!lite) fine(A, () => { const nx = Math.max(3, Math.round(cw / 4.4)), nz = Math.max(1, Math.round(ch / 4.4)), sx = cw / nx, sz = ch / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const mid = Math.abs(-cw / 2 + (i + .5) * sx) < 1.9; if (mid) continue; A.box(-cw / 2 + (i + .5) * sx, .22, zc0 + .4 + (j + .5) * sz, sx - .12, .05, sz - .12, jit('#cbc4b0', r, .06), 'floor'); } });
    A.box(0, .22, (zc0 + .4 + D / 2 - .8) / 2, 3.6, .05, ch, '#e4e0d2', 'floor');
  }
  mark('suelo patio');
  const gw = clamp(W * .11, 3.2, 4.2), zw = D / 2 - .45;
  lowWall(A, -W / 2 + .5, zw, -gw / 2 - .9, zw, { lite, roof: roofC }); lowWall(A, gw / 2 + .9, zw, W / 2 - .5, zw, { lite, roof: roofC });
  courtGate(A, 0, zw, gw, { lite, roof: roofC, fris });
  const sideDoorSign = r.chance(.5) ? 1 : -1;
  for (const s of [-1, 1]) { const xw = s * (W / 2 - .45);
    if (variant === 2) { gallery(A, s * (W / 2 - 2.5), zT1 + .6, zw - 2.2, s, { lite, roof: roofC, fris }); continue; }
    if (s === sideDoorSign && D / 2 - zT1 > 8) { const zd = (zT1 + zw) / 2; lowWall(A, xw, zT1 + .3, xw, zd - 1.4, { lite, roof: roofC }); lowWall(A, xw, zd + 1.4, xw, zw - .6, { lite, roof: roofC });
      A.box(xw, 0, zd - 1.15, .8, 2.7, .6, C.RED, 'plain'); A.box(xw, 0, zd + 1.15, .8, 2.7, .6, C.RED, 'plain'); A.box(xw, 2.3, zd, .9, .5, 3.0, C.TEAL, 'plain'); A.gable(xw, 2.8, zd, 3.6, .8, 1.5, roofC, Math.PI / 2); }
    else lowWall(A, xw, zT1 + .3, xw, zw - .6, { lite, roof: roofC }); }
  mark('muros+puerta+galerias');
  if (!lite) {
    burner(A, 0, .27, (zT1 + zw) / 2 + .6, .55);
    if (variant === 1) { crane(A, W * .32, .27, zT1 + 3.3, .85); turtle(A, 0, .27, (zT1 + zw) / 2 - 2.6 > zT1 + 1.5 ? (zT1 + zw) / 2 - 2.6 : zT1 + 1.6, .8); }
    if (variant === 1) for (const s of [-1, 1]) huabiao(A, s * (W / 2 - 3.2), zT1 + 2.8, .36);
    for (const s of [-1, 1]) cypress(A, s * (W / 2 - 1.6), zT1 + 1.6, 1.0);
  }
  mark('mobiliario');
  /* LOD1: piezas grandes + las dos primeras; giro y cimiento */
  dedupe(A, p0); weather(A, p0, b.seed || 1); autoL1(A, p0); mergeRange(A, p0); placeParts(A, p0, side, lift);
  return res;
}
