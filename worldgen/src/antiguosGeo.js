/* Pulido 38: detalles procedurales de los edificios tradicionales (Kurita: jp_*, torii, pagoda, templo, castillo;
   Capela: cn_courtyard, cn_gate, cn_pagoda, imperial_hall, imperial_palace).
   Solo geometria (API `A` de buildingGeo.mk: box/tbox/cyl/cone/pyramid/hip/gable), sin DOM ni rng propio: cada funcion recibe un
   generador `r2` (stream 'det' del edificio) para no desplazar el stream 'geo' (flowers.js replica sus elecciones de cn_courtyard).
   Todos los elementos quedan dentro de la envolvente que ya tenian los arquetipos (aleros, escalones de puerta) para no romper la colocacion. */

const GOLD = '#d8b24a', LAC = '#a3141c', LACD = '#6e1014', STN = '#a29e93', STD = '#77746b', WARM = '#ffd890', INK = '#17161a';

/* --- piezas pequeñas reutilizables --- */
/* linterna de piedra (toro): fuste, caja de luz palida y capuchon piramidal (36 tris) */
export function toro(A, x, y, z, s = 1) {
  A.cyl(x, y, z, .2 * s, 1.0 * s, STN, 'plain', 4); A.box(x, y + 1.0 * s, z, .62 * s, .46 * s, .62 * s, WARM, 'plain'); A.pyramid(x, y + 1.46 * s, z, 1.0 * s, .4 * s, 1.0 * s, STD);
}
/* leon / perro guardian sobre pedestal, mirando a +z (3 cajas, 36 tris; rich: melena aparte, 48 tris) */
export function shishi(A, x, y, z, s = 1, col = STN, rich = false) {
  A.box(x, y, z, 1.0 * s, .55 * s, 1.1 * s, STD, 'plain'); A.box(x, y + .55 * s, z - .08 * s, .62 * s, .72 * s, .8 * s, col, 'plain'); A.box(x, y + 1.0 * s, z + .25 * s, .52 * s, .5 * s, .46 * s, col, 'plain');
  if (rich) A.box(x, y + .95 * s, z + .02 * s, .74 * s, .62 * s, .26 * s, mix(col, '#3a3832', .45), 'plain');
}
/* remate de cumbrera (chiwen / shachihoko): cuerpo y cola que se curva hacia el centro; dir = +1 en el extremo +x (24 tris) */
export function chiwen(A, x, y, z, s = 1, dir = 1, col = GOLD, alongZ = false) {
  const ox = alongZ ? 0 : -dir * .32 * s, oz = alongZ ? -dir * .32 * s : 0, yaw = alongZ ? (dir > 0 ? Math.PI : 0) : -dir * Math.PI / 2;
  A.box(x, y, z, .4 * s, .9 * s, .4 * s, col, 'plain'); A.tbox(x + ox, y + .95 * s, z + oz, .15 * s, .15 * s, .9 * s, col, -.9, yaw);
}
/* punta de alero levantada en una esquina (sx,sz = ±1 hacia fuera; 12 tris) */
export function eaveTip(A, x, y, z, sx, sz, len = 1.5, col = INK, t = .17) {
  A.tbox(x, y, z, t, t, len, col, -.6, Math.atan2(sx, sz));
}
/* varilla fina entre dos puntos (cadenas del chapitel, estandartes) */
export function rod(A, x0, y0, z0, x1, y1, z1, t, col) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz); if (L < 1e-3) return;
  A.tbox((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, t, t, L, col, -Math.asin(dy / L), Math.atan2(dx, dz));
}
const mix = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k); return '#' + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join(''); };

/* ================= jp_house: cabaña de paja (minka) o casa de tejas, con la huella y el alero de antes ================= */
export function jpPlan(r2, w, d, h, roofPick) {
  const area = w * d, thatch = r2.chance(area < 95 ? .8 : area < 125 ? .4 : .15), big = area >= 125;
  return { thatch, big, roof: thatch ? r2.pick(['#a58f55', '#94804b', '#b09a62', '#8c7a48']) : roofPick, wall: r2.pick(['#4a3a2c', '#3f3025', '#55422f']),
    noren: r2.pick(['#1f3a5f', '#7a1f2b', '#2c4a3a', '#3a2a5a']), extra: big ? r2.pick(['toro', 'chochin', 'woodpile']) : r2.pick(['chochin', 'woodpile', 'woodpile', 'none']), flip: r2.chance(.5) ? 1 : -1 };
}
export function jpHouse(A, P, w, h, d) {
  const eave = P.thatch ? '#6e5d35' : '#121216';
  A.box(0, 0, 0, w * .86, .45, d * .84, '#7d7a72', 'plain'); /* zocalo de piedra */
  A.box(0, h * .17, 0, w * .83, h * .26, d * .83, '#e6dcc2', 'win'); /* franja de shoji: sus ventanas se encienden de noche */
  A.hip(0, h * .55 - .3, 0, w * 1.17, .34, d * 1.17, eave, 0); /* doble alero (sombra bajo el alero) */
  if (P.thatch) { /* irimoya de kayabuki: capucha con cumbrera de rollo de paja y salida de humo */
    A.gable(0, h - .02, 0, w * .58, h * .13, d * .5, P.roof); A.box(0, h + h * .13 - .08, 0, w * .6, .22, .3, mix(P.roof, '#3a2c14', .45), 'plain'); A.box(w * .29, h + .1, 0, .12, h * .07, .9, INK, 'plain'); }
  else if (w >= d) A.box(0, h - .04, 0, w * .5, .3, d * .16, '#26222c', 'plain'); else A.box(0, h - .04, 0, w * .16, .3, d * .5, '#26222c', 'plain'); /* cumbrera de teja */
  if (P.extra === 'woodpile') { A.box(P.flip * w * .3, 0, -d * .41 - .45, w * .34, .95, .7, '#8a5a34', 'wood'); }
  if (P.extra === 'toro') toro(A, P.flip * (w * .5 + .1), 0, d * .3, .8);
}
/* decoracion de la puerta (se dibuja antes de girar por b.door.side): cortina noren y farol de papel */
export function jpHouseDoor(A, P, zf, dw, dh) {
  A.box(0, dh * .5, zf + .3, dw * .72, dh * .42, .04, P.noren, 'plain'); /* noren */
  if (P.extra === 'chochin') { A.cyl(-(dw / 2 + 1.3), dh * .5, zf + .45, .24, .5, '#c9202a', 'plain', 5); }
}

/* ================= pagodas (kurita 'pagoda' / liao 'cn_pagoda') ================= */
/* por piso: balcon con balaustrada, puntas de alero levantadas y campanillas colgando de las esquinas (176 tris) */
export function pagodaTier(A, o) {
  const { ww, dd, bh, rh, y, cn } = o, RL = cn ? '#d9c28e' : '#cdb890', CAP = cn ? '#1f6a6a' : '#2a2a30';
  for (const sz of [-1, 1]) { A.box(0, y + .28, sz * dd * .42, ww * .84, .42, .08, RL, 'plank'); A.box(0, y + .7, sz * dd * .42, ww * .86, .1, .14, CAP, 'plain'); }
  for (const sx of [-1, 1]) { A.box(sx * ww * .42, y + .28, 0, .08, .42, dd * .84, RL, 'plank'); A.box(sx * ww * .42, y + .7, 0, .14, .1, dd * .86, CAP, 'plain'); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (!o.curved) eaveTip(A, sx * ww * .74, y + bh + rh * .1 + .3, sz * dd * .74, sx, sz, 1.5, o.tip, .2); /* con tejado curvo (Pulido 59) la punta ya va en la cubierta */
    A.cone(sx * ww * (o.curved ? .62 : .76), y + bh - .5, sz * dd * (o.curved ? .62 : .76), .2, .42, GOLD, 4); }
}
/* base: balaustrada de piedra con pilastras y dos leones guardianes junto a la escalinata (hasta 160 tris) */
export function pagodaBase(A, o) {
  const { w, bw, bd, y0 } = o, hs = w * .18 + .3, L1 = bw * .45 - hs, S = '#bab6a9';
  A.box(0, y0, -bd * .45, bw * .9, .6, .22, S, 'plain'); for (const sx of [-1, 1]) { A.box(sx * bw * .45, y0, 0, .22, .6, bd * .9, S, 'plain'); A.box(sx * (hs + L1 / 2), y0, bd * .45, L1, .6, .22, S, 'plain'); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(sx * bw * .45, y0, sz * bd * .45, .36, .95, .36, mix(S, '#6e6a60', .3), 'plain');
  for (const sx of [-1, 1]) shishi(A, sx * (w * .18 + 1.15), 0, bd / 2 + .7, .9, STN, false);
  if (!o.cn) for (const sx of [-1, 1]) toro(A, sx * (w * .18 + 2.7), 0, bd / 2 + .9, .85);
}
/* remate: cadenas del chapitel (suien) hasta las esquinas del ultimo tejado */
export function pagodaTop(A, o) {
  const { y, ww, dd, bh, rh } = o, yc = y - rh * .96 + .7;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(A, sx * ww * .62, yc, sz * dd * .62, 0, y + 2.1, 0, .07, '#b89a42');
  A.cyl(0, y + 2.45, 0, .22, .5, GOLD, 'plain', 5, .4);
}

/* ================= salas: temple (kurita), imperial_hall (liao), imperial_palace, jp_castle ================= */
/* o = {w,h,d, kind:'temple'|'imperial_hall'|'imperial_palace', yTop, big}: escalinatas laterales, puntas de alero, cumbrera con remates */
export function hallDetail(A, o, r2) {
  const { w, d, kind } = o, jp = kind === 'temple', rw = w * (kind === 'imperial_palace' ? .85 : 1.12) / 2, rd = d * (kind === 'imperial_palace' ? .75 : 1.12) / 2;
  const topY = o.yTop, k = o.stairX;
  const cs = Math.max(.55, Math.min(1, o.h / 20)); /* escala de remates segun altura */
  for (const sx of [-1, 1]) A.box(sx * k, 0, d / 2 + .8, 2.6, o.ph * .5, 1.6, '#9c988c', 'plain'); /* escalon de piedra */
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) eaveTip(A, sx * rw * .97, o.eaveY + .25, sz * rd * .97, sx, sz, 1.6, jp ? INK : '#2f6b52', .2);
  A.box(0, topY - .05, 0, w * .4, .36, d * .13, jp ? '#26222c' : GOLD, 'plain'); for (const dir of [-1, 1]) chiwen(A, dir * w * .2, topY + .2, 0, cs, dir, GOLD);
  if (jp) { if (o.big) for (const sx of [-1, 1]) toro(A, sx * (k + 2.6), 0, d / 2 + 1.2, 1.0); }
  else if (kind === 'imperial_hall') for (const sx of [-1, 1]) shishi(A, sx * (k - 2.0), 0, d / 2 + 1.7, .95, STN, false);
}
export function castleDetail(A, w, d, s) {
  A.box(0, 0, 0, w * .99, 1.0, d * .99, '#76736b', 'plain'); /* zocalo escalonado de piedra */
  for (const [y, zz, ww] of [[8, s * .36, s * .32], [16, s * .26, s * .22], [23.5, s * .18, s * .16]]) { A.gable(0, y + .2, zz, ww, 1.5 + ww * .05, 2.8, '#1c1c22', Math.PI / 2); A.box(0, y + .45, zz + 1.45, .5, .5, .08, GOLD, 'plain'); } /* karahafu */
  for (const sx of [-1, 1]) { A.box(sx * s * .09, 26.6, 0, .5, .8, .5, GOLD, 'plain'); A.tbox(sx * s * .09 - sx * .35, 27.45, 0, .14, .14, 1.1, GOLD, -.9, -sx * Math.PI / 2); } /* shachihoko */
  for (const sx of [-1, 1]) { const px = sx * w * .24, pz = d * .47; A.cyl(px, 0, pz, .1, 6.2, '#3a2a1c', 'plain', 4); A.box(px + sx * .38, 3.2, pz, .62, 2.6, .05, sx < 0 ? '#a3141c' : '#161618', 'plain'); } /* nobori */
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A.cone(sx * w * .42, 9.1, sz * d * .42, .3, 1.0, GOLD, 4);
}

/* ================= torii ================= */
export function toriiDetail(A, w, h, px) {
  for (const sx of [-1, 1]) { shishi(A, sx * (px + 2.1), 0, .9, .7, '#8f8b80', false); A.cyl(sx * (px + 1.1), 0, -1.2, .35, .6, '#8a5a34', 'wood', 6); /* komainu y barril de sake */
    A.box(sx * (px + 1.9), 0, 0, .14, 1.15, .14, '#b01820', 'plain'); A.box(sx * (px + 3.0), 0, 0, .14, 1.15, .14, '#b01820', 'plain'); A.box(sx * (px + 2.45), .75, 0, 1.3, .1, .1, '#b01820', 'plain'); } /* tamagaki */
  for (let i = -1; i <= 1; i++) A.box(0, 0, i * 1.7, 2.0, .1, 1.4, '#8d8a82', 'floor'); /* losas de la senda */
}

/* ================= cn_gate (paifang sin puerta) ================= */
export function gateDetail(A, w, h, gw) {
  for (const s of [-1, 1]) { A.box(s * gw * .42, 0, 0, 2.0, .6, 2.0, STN, 'plain'); shishi(A, s * gw * .42, 0, 2.15, .9, STN, true); }
  for (let i = -2; i <= 2; i++) A.box(i * gw * .2, h * .8 - .46, 0, .55, .46, .62, i % 2 ? GOLD : '#1f6a6a', 'plain'); /* dougong */
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) eaveTip(A, sx * gw * .6, h * .88 + .35, sz * 1.5, sx, sz, 1.6, '#16161a', .2);
  for (const dir of [-1, 1]) chiwen(A, dir * gw * .3, h * 1.08, 0, .7, dir, GOLD);
  A.box(0, 0, 0, gw * .84, .18, 3.2, '#8d887c', 'floor');
}

/* ================= cn_courtyard (siheyuan): sin tocar el patio ni el stream 'geo' ================= */
export function courtyardDetail(A, o) {
  const { w, d, gw, wl, y0, RD, ST, wN, dN, zN, hN, rN, zfN, hW, rW, zcW, lw, tw, nc, sp } = o;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(sx * (w / 2 - .25), 0, sz * (d / 2 - .25), .7, wl + .45, .7, RD, 'plain'); /* pilares de esquina */
  for (const sx of [-1, 1]) { A.box(sx * (gw / 2 + .25), 0, d / 2 - .25, .85, .5, .85, ST, 'plain'); shishi(A, sx * (gw / 2 + 1.7), 0, d / 2 + .6, .75, STN, false); chiwen(A, sx * (gw / 2 + 1.1), 4.4, d / 2 - .25, .45, sx, GOLD); A.cyl(sx * (gw / 2 + .2), 2.2, d / 2 + .3, .24, .5, '#c9202a', 'plain', 5); } /* base de columna, leones, remates y faroles del portal */
  for (const dir of [-1, 1]) chiwen(A, dir * wN * .55, y0 + hN + rN, zN, .7, dir, GOLD);
  for (const sx of [-1, 1]) { eaveTip(A, sx * wN * .56, y0 + hN + .12, zN - dN * .7, sx, -1, 1.4, '#2c2f33', .16); eaveTip(A, sx * wN * .56, y0 + hN + .12, zN + dN * .7, sx, 1, 1.4, '#2c2f33', .16);
    const cxw = sx * (w / 2 - .6 - tw / 2); for (const dz of [-1, 1]) A.box(cxw, y0 + hW + rW - .05, zcW + dz * lw * .52, .5, .5, .4, '#2c2f33', 'plain'); } /* alas: remates de cumbrera */
  for (let i = 0; i < nc; i++) A.box(-wN / 2 + .7 + i * sp, y0 + hN - .66, zfN + .64, .5, .3, .32, i % 2 ? GOLD : '#1f6a6a', 'plain'); /* mensulas sobre las columnas */
  for (const i of [1, 4]) A.cyl(-wN / 2 + .7 + i * sp, y0 + hN - 1.35, zfN + .75, .28, .55, '#c9202a', 'plain', 5); /* faroles rojos del porche */
  for (const sx of [-1, 1]) A.cyl(sx * wN * .36, y0 + .14, zfN + .7, .34, .7, '#6a4a34', 'plain', 6, .26); /* tinajas (tanggang) */
}
