/* Pulido 56 · Palacio imperial de Liao (hito `imperial_palace`): complejo palacial de 120 x 144 m inspirado en la Ciudad Prohibida (version original, no un plano).
   Eje sur-norte (+z = puerta del Mediodia hacia la avenida): puerta del Mediodia (3 vanos + pabellon), plaza interior con canal y 5 puentes de marmol, puerta de la
   Armonia Suprema, patio de losas con bronces, terraza de marmol de TRES niveles con la Gran Sala (11 vanos, doble alero), salon secundario y palacios traseros,
   jardines laterales, galerias, torres del tambor y la campana, 4 torres de esquina, muro rojo con tejadillo vidriado. `lite` = version movil (<= 25 % de triangulos). */
import { C, hipRoof, hall, balustrade, balustradeRing, imperialStair, lion, huabiao, burner, crane, turtle, banner, cypress, pine, blossom, rock, lantern, fine, shade } from './palaceGeo.js';

export const PAL = { W: 120, D: 144, R: 100, H: 36, WX: 52, WZF: 65, WZB: -65, WT: 2.6, WALL_H: 7.4, TIER_H: 2.2 };
/* tres niveles de la terraza de la Gran Sala */
export const TIERS = [{ w: 80, d: 49.2, zc: -14.4 }, { w: 75, d: 42.7, zc: -15.15 }, { w: 70, d: 36.2, zc: -15.9 }];
export const HALL = { z: -15.9, w: 61, d: 30.4, hb: 9, nb: 11 };

const sec = (A, rep, name, fn) => { const p0 = A.parts.length; fn(); rep[name] = (rep[name] || []).concat([[p0, A.parts.length]]); };

/* tramo de muro rojo: zocalo de marmol, cuerpo, friso y tejadillo vidriado (gable) */
function wall(A, x0, z0, x1, z1, lite) {
  const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0), L = Math.hypot(x1 - x0, z1 - z0); if (L < .5) return; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = PAL.WT, H = PAL.WALL_H;
  A.box(cx, 0, cz, alongX ? L : t + .6, 1.1, alongX ? t + .6 : L, C.MAR, 'plain'); A.box(cx, 1.1, cz, alongX ? L : t, H - 1.1 - .6, alongX ? t : L, C.RED, 'plain');
  A.box(cx, H - .6, cz, alongX ? L : t + .4, .6, alongX ? t + .4 : L, C.TEAL, 'plain');
  if (alongX) A.gable(cx, H, cz, L + .4, 1.5, t + 2.0, C.YEL, 0); else A.gable(cx, H, cz, L + .4, 1.5, t + 2.0, C.YEL, Math.PI / 2);
  if (!lite) fine(A, () => { const n = Math.floor(L / 4.8); for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * L / n; A.box(alongX ? cx + p : cx, H - .6, alongX ? cz : cz + p, alongX ? .5 : t + .5, .3, alongX ? t + .5 : .5, C.GOLD, 'plain'); } });
}
/* torre de esquina (jiaolou): zocalo de marmol, tres cuerpos con banda de celosia y triple alero amarillo */
function cornerTower(A, x, z, lite) {
  A.box(x, 0, z, 10.6, 1.4, 10.6, C.MAR, 'plain'); A.box(x, 1.4, z, 7.8, 2.4, 7.8, C.RED, 'plain'); A.box(x, 3.8, z, 7.9, 2.2, 7.9, '#d9b870', 'win'); A.box(x, 6.0, z, 8.2, .5, 8.2, C.TEAL, 'plain');
  const r1 = hipRoof(A, x, 6.5, z, 12.4, 12.4, 2.6, { col: C.YEL, top: [6.6, 6.6], lite, ridge: false, cell: 6 });
  A.box(x, r1.top, z, 6.0, 2.0, 6.0, C.RED, 'plain'); A.box(x, r1.top + 2.0, z, 6.1, 1.8, 6.1, '#d9b870', 'win'); A.box(x, r1.top + 3.8, z, 6.4, .45, 6.4, C.TEAL, 'plain');
  const r2 = hipRoof(A, x, r1.top + 4.25, z, 9.8, 9.8, 2.2, { col: C.YEL, top: [3.8, 3.8], lite, ridge: false, cell: 6 });
  A.box(x, r2.top, z, 3.4, 1.7, 3.4, C.RED, 'plain'); A.box(x, r2.top + 1.7, z, 3.6, .4, 3.6, C.TEAL, 'plain');
  const r3 = hipRoof(A, x, r2.top + 2.1, z, 7.0, 7.0, 3.2, { col: C.YEL, top: [0, 0], lite, ridge: false, cell: 7, figs: 0 });
  A.cyl(x, r3.top - .1, z, .3, .9, C.GOLD, 'plain', 6); A.cone(x, r3.top + .8, z, .5, 1.4, C.GOLD, 6);
}
/* puerta en el muro (vano rectangular + dintel + pabellon): cx,cz centro; w x d bloque; ow ancho de vano; alongX = el muro corre a lo largo de x */
function gateHouse(A, cx, cz, w, d, ow, lite, rep) {
  const hh = 8.0, oh = 5.2, px = (w - ow) / 2; for (const s of [-1, 1]) A.box(cx + s * (ow / 2 + px / 2), 0, cz, px, hh, d, C.RED, 'plain');
  A.box(cx, oh, cz, ow, hh - oh, d, C.RED, 'plain'); A.box(cx, 0, cz, w + .8, 1.0, d + .8, C.MAR, 'plain'); A.box(cx, hh, cz, w + .6, .5, d + .6, C.MAR, 'plain');
  if (!lite) { A.box(cx, oh - .3, cz + d / 2 + .05, ow + .6, .3, .2, C.GOLD, 'plain'); for (const s of [-1, 1]) lion(A, cx + s * (ow / 2 + 1.7), 0, cz + d / 2 + 1.5, .55, C.MARDD, 0, false); }
  const h = hall(A, { x: cx, z: cz, y: hh + .5, w: w - 1.0, d: d - .4, hb: 3.9, nb: 3, nd: 2, cd: 1.3, roof: C.YEL, h1: 2.6, oh: 1.7, lite, lvl: 1, dg: false, ridge: true, lanterns: 0, rad: .3 });
  return h;
}

/* puente de marmol: calzada con rampas, pilares, balaustradas con remates; wd ancho, len largo (en z) */
function bridge(A, x, z, wd, len, lite) {
  const hi = 1.15; A.box(x, .7, z, wd, .5, len * .5, C.MAR, 'plain'); for (const s of [-1, 1]) A.tbox(x, .72, z + s * len * .36, wd, .5, len * .3, C.MAR, s * Math.atan2(.45, len * .28), 0);
  for (const s of [-1, 1]) A.box(x, 0, z + s * (len / 2 - .5), wd, .75, 1.0, C.MARD, 'plain');
  const lim = len / 2;
  for (const sx of [-1, 1]) { const px = x + sx * (wd / 2 - .2); A.box(px, .95, z, .4, .9, len * .98, C.MAR, 'plain'); if (!lite) { fine(A, () => { const n = Math.max(3, Math.round(len / 2.3)); for (let i = 0; i <= n; i++) A.box(px, hi, z - lim + i * len / n, .3, .8, .3, C.MAR, 'plain'); }); for (const s of [-1, 1]) { A.box(px, 1.0, z + s * lim, .55, 1.8, .55, C.MARD, 'plain'); A.box(px, 2.8, z + s * lim, .7, .2, .7, C.MAR, 'plain'); } } }
}
const fixY = (v) => v;

export function buildPalace(A, b, opts = {}) {
  const lite = !!(opts.lite || (b && b.lite)), rep = {}; A.lights = A.lights || [];
  const { WX, WZF, WZB, WT } = PAL, S = (name, fn) => sec(A, rep, name, fn);
  /* ---- suelo ---- */
  S('suelo', () => {
    A.box(0, 0, 0, PAL.W, .14, PAL.D, C.FLOOR, 'floor');
    A.box(0, .14, 21.5, 101, .03, 15.5, C.PAVE, 'floor'); A.box(0, .14, 52.5, 101, .03, 5, C.PAVE, 'floor'); A.box(0, .14, -59, 101, .03, 9, C.PAVE, 'floor');
    A.box(0, .17, 52.2, 6.8, .03, 8, C.MAR, 'floor'); A.box(0, .17, 21.5, 6.8, .03, 15.5, C.MAR, 'floor');
    if (!lite) fine(A, () => { for (let i = -11; i <= 11; i++) A.box(i * 4.2, .17, 21.5, .12, .02, 15.5, C.MARDD, 'floor'); for (const z of [16, 20, 24, 28]) A.box(0, .17, z, 101, .02, .12, C.MARDD, 'floor'); });
  });
  /* ---- muro perimetral y torres de esquina ---- */
  S('muro', () => {
    wall(A, -WX, WZB, -6.5, WZB, lite); wall(A, 6.5, WZB, WX, WZB, lite); wall(A, -WX, WZB, -WX, WZF, lite); wall(A, WX, WZB, WX, WZF, lite);
    for (const [a, c] of [[-WX, -40.5], [-35.5, -17.5], [17.5, 35.5], [40.5, WX]]) wall(A, a, WZF, c, WZF, lite);
    /* el muro trasero lleva un hueco para la puerta del norte */
  });
  S('torres_esquina', () => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (!lite || sz > 0) cornerTower(A, sx * WX, sz * WZF, lite); });
  /* ---- puerta del Mediodia (Wumen): plataforma con 3 vanos, pabellon de doble alero, alas con torres 'que' ---- */
  S('puerta_mediodia', () => {
    const zc = 59, dp = 15, hp = 9.2, pw = 17.5; /* x +-pw, z 51,5..66,5 */
    const portals = [[0, 6.0], [-8.6, 4.4], [8.6, 4.4]], edges = [-pw, -3, 3, 6.4, 10.8, 17.5]; /* pilares entre vanos */
    const piers = [[-pw, -10.8], [-6.4, -3], [3, 6.4], [10.8, pw]];
    for (const [a, c] of piers) A.box((a + c) / 2, 0, zc, c - a, 6.2, dp, C.RED, 'plain');
    A.box(0, 6.2, zc, pw * 2, hp - 6.2, dp, C.RED, 'plain'); A.box(0, 0, zc, pw * 2 + 1.4, 1.2, dp + 1.4, C.MAR, 'plain'); A.box(0, hp, zc, pw * 2 + 1.0, .6, dp + 1.0, C.MAR, 'plain'); A.box(0, 6.2, zc + dp / 2 + .12, pw * 2 - .4, .4, .3, C.GOLD, 'plain');
    if (!lite) for (const [px, pwd] of portals) { for (const sx of [-1, 1]) A.box(px + sx * (pwd / 2 + .2), 0, zc + dp / 2 + .08, .4, 6.2, .3, C.MARD, 'plain'); A.box(px, 5.8, zc + dp / 2 + .1, pwd + .8, .4, .36, C.GOLD, 'plain'); } /* marcos de marmol de los vanos */
    { const h = hall(A, { x: 0, z: zc, y: hp + .6, w: 34.5, d: 11.2, hb: 5.2, nb: 9, nDoor: 3, nd: 2, cd: 1.7, roof: C.YEL, h1: 3.4, oh: 2.3, double: { hb: 3.2, h2: 4.2, oh: 2.1, kw: .74, kd: .62 }, rich: false, lite, lanterns: 5, figs: 2, rad: .36, sp: 2.6 }); void h; }
    if (!lite) balustradeRing(A, 0, zc, pw * 2 - .8, dp - .8, hp + .6, { gapF: 0, sp: 3.4, garg: 0, nocap: true });
    for (const s of [-1, 1]) { lion(A, s * 21.5, 0, 66.9, .9, C.MARDD, 0, true); huabiao(A, s * 28.5, 66.9, .75); } /* leones y columnas huabiao ante la puerta */
    if (!lite) for (const s of [-1, 1]) { A.box(s * 27, 0, WZF, 10, PAL.WALL_H, 7, C.RED, 'plain'); A.box(s * 27, PAL.WALL_H, WZF, 10.6, .5, 7.6, C.MAR, 'plain'); /* torres 'que' sobre el muro */
      hall(A, { x: s * 27, z: WZF, y: PAL.WALL_H + .5, w: 8.6, d: 6, hb: 3.6, nb: 3, nd: 2, cd: 1.2, roof: C.YEL, h1: 2.4, oh: 1.5, lite, lvl: 1, dg: false, lanterns: 0, rad: .3 }); }
  });
  /* ---- puertas laterales (x=+-38) y trasera ---- */
  S('puertas_laterales', () => { if (lite) return; for (const s of [-1, 1]) gateHouse(A, s * 38, WZF, 11, 5.4, 5, lite); gateHouse(A, 0, WZB, 13, 5.4, 6, lite); });
  /* ---- canal de las Aguas Doradas y cinco puentes ---- */
  S('canal', () => {
    const zc = 45.5, N = lite ? 4 : 12, xr = WX - 1.3, zOf = (x) => zc + 2.2 * (1 - (x / xr) ** 2);
    for (let i = 0; i < N; i++) { const xa = -xr + 2 * xr * i / N, xb = -xr + 2 * xr * (i + 1) / N, za = zOf(xa), zb = zOf(xb), mx = (xa + xb) / 2, mz = (za + zb) / 2, L = Math.hypot(xb - xa, zb - za), th = -Math.atan2(zb - za, xb - xa);
      A.box(mx, .14, mz, L + .15, .1, 5.6, C.WATER, 'plain', th); for (const s of [-1, 1]) A.box(mx, .14, mz + s * 3.0, L + .1, .5, .7, C.MAR, 'plain', th); }
    if (!lite) { balustrade(A, -xr, zOf(-xr) + 3.4, -14, zOf(-14) + 3.4, .55, { sp: 2.8, h: .8 }); balustrade(A, 14, zOf(14) + 3.4, xr, zOf(xr) + 3.4, .55, { sp: 2.8, h: .8 }); }
  });
  S('puentes', () => { const xs = lite ? [0] : [-22, -11, 0, 11, 22]; for (const x of xs) bridge(A, x, 45.5 + 2.2 * (1 - (x / 50.7) ** 2), x === 0 ? 7.6 : 4, 8.6, lite); });
  /* ---- puerta de la Armonia Suprema (Taihemen) ---- */
  S('puerta_armonia', () => {
    A.box(0, 0, 35, 40, 1.8, 11.6, C.MAR, 'plain'); A.box(0, 0, 35, 40.8, .5, 12.4, C.MARD, 'plain');
    hall(A, { x: 0, z: 35, y: 1.8, w: 36, d: 9.6, hb: 6.0, nb: 7, nDoor: 3, nd: 2, cd: 1.6, roof: C.YEL, h1: 3.2, oh: 2.2, double: { hb: 3.0, h2: 4.0, oh: 2.0, kw: .74, kd: .62 }, lvl: 2, lite, lanterns: 4, rad: .38, sp: 2.6 });
    if (!lite) { imperialStair(A, 40.8, 0, 1.8, 3.2, 1, { xs: 0, wr: 6.6 }); imperialStair(A, 29.2, 0, 1.8, 3.2, -1, { xs: 0, wr: 6.6 }); balustradeRing(A, 0, 35, 40.8, 12.4, 1.8, { gapF: 3.8, gapB: 3.8, sp: 3.6, garg: 0, nocap: true });
      for (const s of [-1, 1]) { lion(A, s * 9.6, 0, 43.4, .8, C.BRONZE, 0, true); } }
  });
  /* ---- patio principal: galerias laterales, torres del tambor y la campana, bronces ---- */
  S('galerias', () => { if (!lite) for (const s of [-1, 1]) { const x = s * 47.2;
    hall(A, { x, z: 22, y: .5, w: 6.4, d: 15.6, hb: 4.0, nb: 3, nd: 3, cd: 1.3, roof: C.JADE, h1: 2.4, oh: 1.2, lite, lvl: 1, dg: false, lanterns: 0, rad: .28 }); A.box(x, 0, 22, 7.6, .5, 16.8, C.MAR, 'plain'); } });
  S('torres_tambor_campana', () => { if (!lite) for (const s of [-1, 1]) { const x = s * 45, z = 6.2; A.box(x, 0, z, 11.6, 1.8, 11.6, C.MAR, 'plain'); A.box(x, 0, z, 12.4, .5, 12.4, C.MARD, 'plain');
    hall(A, { x, z, y: 1.8, w: 10, d: 10, hb: 5.4, nb: 3, nd: 3, cd: 1.5, roof: C.YEL, h1: 2.8, oh: 1.8, double: { hb: 3.0, h2: 3.6, oh: 1.7, kw: .76, kd: .76 }, lvl: 1, lite, lanterns: 4, rad: .32 });
    if (!lite) { A.cyl(x, 1.8, z + 2.9, .7, .9, C.BRONZE, 'metal', 8); /* campana / tambor a la vista */ } } });
  S('bronces_patio', () => {
    for (const s of [-1, 1]) { burner(A, s * 16, 0, 12.8, 1.2); turtle(A, s * 28, 0, 18, 1.1); crane(A, s * 28, 0, 25, 1.1); if (!lite) { burner(A, s * 8, 0, 26, .9); } }
    for (const s of [-1, 1]) for (const z of [18, 26]) if (!lite) { lantern(A, s * 13, 0, z, 1.6); A.cyl(s * 13, 0, z, .12, 1.5, C.DARK, 'plain', 5); }
    for (const [x, z] of [[-22, 66.2], [22, 66.2]]) banner(A, x, 67.4, 12, x > 0 ? 1 : -1);
  });
  /* ---- terraza de tres niveles + Gran Sala ---- */
  S('terraza', () => {
    TIERS.forEach((t, k) => { const y0 = k * PAL.TIER_H; A.box(0, y0, t.zc, t.w, PAL.TIER_H, t.d, C.MAR, 'plain'); A.box(0, y0, t.zc, t.w + .6, .45, t.d + .6, C.MARD, 'plain'); A.box(0, y0 + PAL.TIER_H - .35, t.zc, t.w + .4, .35, t.d + .4, C.MARD, 'plain');
      balustradeRing(A, 0, t.zc, t.w - .9, t.d - .9, y0 + PAL.TIER_H, { gapF: 9.8, gapB: 3.8, sp: 3.4, garg: 3, nocap: true, lite }); });
    TIERS.forEach((t, k) => { const y0 = k * PAL.TIER_H, zf = t.zc + t.d / 2;
      imperialStair(A, zf, y0, y0 + PAL.TIER_H, 4.0, 1, { lite }); imperialStair(A, t.zc - t.d / 2, y0, y0 + PAL.TIER_H, 3.2, -1, { xs: 0, wr: 5.4, lite }); });
    if (!lite) { for (const s of [-1, 1]) { burner(A, s * 26, 6.6, -0.6, 1.0); crane(A, s * 14, 6.6, 0.2, .9); turtle(A, s * 20, 6.6, 0.2, .9); A.cyl(s * 30, 6.6, -3, .3, 1.2, C.BRONZE, 'metal', 6); A.box(s * 30 - .9, 7.8, -3.6, 1.8, .15, 1.2, C.BRONZE, 'metal'); /* reloj de sol y medida de grano */ }
    }
  });
  S('gran_sala', () => {
    hall(A, { x: 0, z: HALL.z, y: 6.6, w: HALL.w, d: HALL.d, hb: HALL.hb, nb: HALL.nb, nDoor: 5, nd: 5, cd: 2.5, roof: C.YEL, h1: 3.8, oh: 2.7, double: { hb: 4.2, h2: 5.2, oh: 2.3, kw: .76, kd: .7 }, rich: !lite, lite, lanterns: 9, figs: 3, rad: .44, chi: 1.5, sp: 2.1 });
  });
  /* ---- salon de la Armonia Preservada (secundario) y palacios traseros ---- */
  S('salon_secundario', () => {
    A.box(0, 0, -47, 44, 1.8, 16, C.MAR, 'plain'); A.box(0, 0, -47, 44.8, .5, 16.8, C.MARD, 'plain');
    hall(A, { x: 0, z: -47, y: 1.8, w: 38, d: 12.4, hb: 5.8, nb: 7, nDoor: 3, nd: 2, cd: 1.9, roof: C.YEL, h1: 3.4, oh: 2.3, double: { hb: 3.2, h2: 4.2, oh: 2.0, kw: .74, kd: .62 }, lvl: 2, lite, lanterns: 4, rad: .4, dg: false });
    if (!lite) { balustradeRing(A, 0, -47, 43, 15.2, 1.8, { gapF: 5, gapB: 5, sp: 3.8, garg: 0, nocap: true }); imperialStair(A, -39.2, 0, 1.8, 3.0, 1, { xs: 0, wr: 5.4 }); }
  });
  S('palacios_traseros', () => { if (!lite) for (const x of [-26, 0, 26]) { A.box(x, 0, -59.6, 16, .9, 8.4, C.MAR, 'plain');
    hall(A, { x, z: -59.6, y: .9, w: 14, d: 7.2, hb: 4.4, nb: 5, nDoor: 1, nd: 2, cd: 1.4, roof: x === 0 ? C.YEL : C.JADE, h1: 2.6, oh: 1.6, lite, lvl: 1, lanterns: 3, rad: .3, dg: false }); } });
  /* ---- jardines imperiales laterales: estanque, rocas, pabellon, arboles ---- */
  S('jardines', () => { for (const s of [-1, 1]) { const gx = s * 46, tr = lite ? 3 : 7;
    A.box(gx, .14, -26, 9.6, .03, 70, '#7f9a5a', 'floor'); if (lite) { cypress(A, gx, -40, 1.2); cypress(A, gx, -8, 1.2); continue; }
    if (!lite) { A.cyl(gx, .17, -30, 3.6, .1, C.MARD, 'plain', 14); A.cyl(gx, .22, -30, 3.1, .1, C.WATER, 'plain', 14); A.cyl(gx, .17, -42, 2.6, .1, C.MARD, 'plain', 12); A.cyl(gx, .22, -42, 2.1, .1, C.WATER, 'plain', 12);
      A.box(gx - 3.4, .17, -36, 1.2, .3, 8, C.MARDD, 'plain'); for (const [rx, rz, rs, rr] of [[s * 4.2 + gx - s * 3, -22, 1.2, .3], [gx + s * 3, -34, 1.0, 1.1], [gx - s * 2.5, -50, 1.3, 2], [gx + s * 3.4, -12, 1, .7], [gx - s * 2, 0, 1.1, 1.6]]) rock(A, rx, .14, rz, rs, rr); }
    hall(A, { x: gx, z: -18, y: .6, w: 6.4, d: 6.4, hb: 3.6, nb: 3, nd: 2, cd: 1.1, roof: C.JADE, h1: 2.4, oh: 1.4, lite, lvl: 1, dg: false, lanterns: 0, rad: .26 }); A.box(gx, 0, -18, 7.4, .6, 7.4, C.MAR, 'plain');
    const spots = [[-58, 1], [-52, 1.1], [-40, .9], [-8, 1.1], [-2, 1], [4, 1.1], [-46, 1], [-12, .9]];
    spots.slice(0, tr + 1).forEach(([z, sc], i) => { const x = gx + (i % 2 ? 2.6 : -2.6) * s; if (i % 3 === 0) cypress(A, x, z, sc * 1.2); else if (i % 3 === 1) pine(A, x, z, sc); else blossom(A, x, z, sc, i % 2 ? '#e8a8b8' : '#d9795a'); }); } });
  /* ---- arboleda del patio de acceso ---- */
  S('arboles_acceso', () => { if (!lite) for (const s of [-1, 1]) for (const x of [14, 30, 44]) { cypress(A, s * x, 59.5, 1.1); } });
  const rp = A.parts; rp.report = rep; rp.lights = A.lights;
  return rp;
}

/* rectangulos de colision (mundo) del recinto: muros con huecos de puerta, terraza, salones y torres. Devuelve pseudo-edificios para viewer.index */
export function palaceColliders(b) {
  const c = Math.cos(b.rotation), s = Math.sin(b.rotation), out = [], P = b.position, H = 8;
  const add = (lx, lz, w, d, h) => { out.push({ position: { x: P.x + lx * c + lz * s, y: P.y, z: P.z - lx * s + lz * c }, rotation: b.rotation, dimensions: { width: w, height: h, depth: d }, tactical: { traversable: false } }); };
  const { WX, WZF, WZB, WT } = PAL, L = WX * 2;
  add(0, WZB, L, WT + .6, H); add(-WX, 0, WT + .6, WZF - WZB, H); add(WX, 0, WT + .6, WZF - WZB, H);
  for (const [a, e] of [[-WX, -40.5], [-35.5, -17.5], [17.5, 35.5], [40.5, WX]]) add((a + e) / 2, WZF, e - a, WT + .6, H);
  for (const [a, e] of [[-17.5, -10.8], [-6.4, -3], [3, 6.4], [10.8, 17.5]]) add((a + e) / 2, 59, e - a, 15, 30); /* pilares de la puerta del Mediodia (los vanos quedan abiertos) */
  for (const sx of [-1, 1]) { add(sx * 27, WZF, 10, 7, 14); add(sx * 38 + sx * 4.2, WZF, 2.6, 5.4, 14); add(sx * 38 - sx * 4.2, WZF, 2.6, 5.4, 14); }
  TIERS.forEach((t, k) => add(0, t.zc, t.w, t.d, (k + 1) * PAL.TIER_H + (k === 2 ? 28 : 0)));
  add(0, 35, 40, 11.6, 20); add(0, -47, 44, 16, 14); for (const sx of [-1, 1]) { add(sx * 45, 6.2, 11.6, 11.6, 16); add(sx * 47.2, 22, 7.6, 16.8, 5); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(sx * WX, sz * WZF, 10.6, 10.6, 16);
  return out;
}
