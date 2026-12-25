/* Pulido 39 · Identidad urbana: geometria procedural de los arquetipos de "nucleo emblematico" de cada facción.
   Va en un modulo aparte para no tocar los arquetipos existentes de buildingGeo.js: este solo la llama con un `case` de una linea.
   Convencion (igual que buildingGeo): origen en el centro de la base, +z = fachada, y arriba. API de A: box, cyl, cone, hip, gable, pyramid, dome, tbox, disc, arch. */

/* huellas de parcela [wmin,wmax,dmin,dmax,hmin,hmax,material] de los arquetipos nuevos que salen de familias */
export const IDENTITY_FOOT = {
  tudor_house: [9, 13, 10, 14, 8, 11, 'wood'], baroque_block: [22, 36, 15, 21, 16, 26, 'stone'], baroque_palace: [44, 66, 30, 42, 20, 30, 'stone'],
  corp_complex: [56, 90, 40, 58, 20, 36, 'concrete'], terrace_house: [10, 15, 10, 14, 7, 12, 'stucco'], jp_ministry: [20, 32, 15, 20, 12, 22, 'concrete'],
};
/* altura por defecto de los hitos nuevos y material de piedra */
export const IDENTITY_LANDMARK_H = { norman_castle: 34, gothic_cathedral: 36, shrine_compound: 12, baroque_palace: 28, parliament_hall: 30, ceremonial_square: 3, pailou: 14, city_gate: 22, jp_palace_compound: 14, jp_plaza: 10 };
export const IDENTITY_STONE = ['norman_castle', 'gothic_cathedral', 'baroque_palace', 'parliament_hall', 'city_gate', 'jp_palace_compound', 'jp_plaza'];
/* arquetipos de infraestructura/hito sin puerta de calle, sin camino de losas ni puerta de garaje */
export const IDENTITY_NODOOR = ['norman_castle', 'gothic_cathedral', 'shrine_compound', 'parliament_hall', 'ceremonial_square', 'pailou', 'city_gate', 'terrace_wall', 'smokestack', 'rail_siding', 'jp_palace_compound', 'jp_plaza', 'imperial_palace'];
export const IDENTITY_ARCHETYPES = ['norman_castle', 'gothic_cathedral', 'tudor_house', 'shrine_compound', 'baroque_palace', 'baroque_block', 'corp_complex', 'parliament_hall', 'terrace_house', 'pailou', 'city_gate', 'ceremonial_square', 'terrace_wall', 'smokestack', 'rail_siding', 'jp_ministry', 'jp_palace_compound', 'jp_plaza'];

const ST = '#9b968a', STL = '#b9b4a6', STD = '#77736a', SL = '#3f464c', DK = '#17181b';

/* almenas a lo largo de una pared alineada con un eje: (x0,z0)->(x1,z1) con x0===x1 o z0===z1 */
function merlons(A, x0, z0, x1, z1, y, col, step = 3.2, th = 1.2, hh = 1.1) {
  const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0), L = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.floor(L / step));
  for (let i = 0; i < n; i++) { const t = (i + .5) / n; A.box(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, alongX ? step * .52 : th, hh, alongX ? th : step * .52, col, 'plain'); }
}
const lantern = (A, x, z, s = 1) => { A.box(x, 0, z, .9 * s, .25 * s, .9 * s, '#a29f96', 'plain'); A.cyl(x, .25 * s, z, .26 * s, 1.5 * s, '#a29f96', 'plain', 8); A.cyl(x, 1.75 * s, z, .5 * s, .2 * s, '#8d8a82', 'plain', 8); A.box(x, 1.95 * s, z, .55 * s, .55 * s, .55 * s, '#ffd890', 'plain'); A.pyramid(x, 2.5 * s, z, 1.35 * s, .65 * s, 1.35 * s, '#8d8a82'); };

/* Pulido 45: senderos de la explanada (el cesped va en el color del terreno, ver viewer.terrainMesh): explanada de gravilla junto al castillo,
   camino axial hacia la plaza, 8 senderos radiales y paseo circular. Coordenadas locales del castillo; el anillo se define en el mundo (angulo atan2(dz,dx)). */
const ringRb = (E, th) => E.base + E.amp[0] * Math.sin(th + E.ph[0]) + E.amp[1] * Math.sin(2 * th + E.ph[1]) + E.amp[2] * Math.sin(3 * th + E.ph[2]);
function esplanadePaths(A, b) {
  const E = b.explanade, c = Math.cos(b.rotation), s = Math.sin(b.rotation), toL = (wx, wz) => [wx * c - wz * s, wx * s + wz * c], GR = '#b5ab92', CB = '#9d9585', Y = .05;
  A.cyl(0, 0, 0, 64, .08, GR, 'floor', 48);
  const th0 = Math.atan2(c, s), ze = ringRb(E, th0) - 10; /* direccion local +z (puerta) en angulo del mundo */
  A.box(0, Y, (ze + 30) / 2, 7.5, .08, ze - 30, CB, 'floor');
  for (let k = 0; k < 8; k++) { const ph = (k + .5) * Math.PI / 4, r0 = 60, r1 = ringRb(E, ph) - 10, rm = (r0 + r1) / 2, [x, z] = toL(Math.cos(ph) * rm, Math.sin(ph) * rm), [dx, dz] = toL(Math.cos(ph), Math.sin(ph)); A.box(x, Y, z, 2.8, .07, r1 - r0, CB, 'floor', Math.atan2(dx, dz)); }
  const rp = E.rx - 14, n = 60, len = Math.PI * 2 * rp / n + .6;
  for (let i = 0; i < n; i++) { const ph = (i + .5) / n * Math.PI * 2, [x, z] = toL(Math.cos(ph) * rp, Math.sin(ph) * rp), [dx, dz] = toL(-Math.sin(ph), Math.cos(ph)); A.box(x, Y, z, 3.2, .07, len, CB, 'floor', Math.atan2(dx, dz)); }
}

export function identityBuild(arc, A, b, pal, r) {
  const { width: w, height: h, depth: d } = b.dimensions, hw = w / 2, hd = d / 2, W = () => r.pick(pal.wall), banner = (pal && pal.banner) || ['#c8a548', '#1c3d8c'];
  switch (arc) {
    case 'norman_castle': {
      const wh = 9, wt = 3, y0 = 1.2, moat = (Math.abs(Math.round(b.position.x * 7 + b.position.z * 13)) % 3) !== 0, hw2 = hw * .92, hd2 = hd * .92;
      A.box(0, 0, 0, w * .98, y0, d * .98, STD, 'plain');
      if (moat) { const mw = 5.5, WT = '#2d5f78'; A.box(0, 0, -hd2 - wt / 2 - mw / 2 - .2, w + mw * 2, .1, mw, WT, 'plain'); A.box(-hw2 - wt / 2 - mw / 2 - .2, 0, 0, mw, .1, d + mw, WT, 'plain'); A.box(hw2 + wt / 2 + mw / 2 + .2, 0, 0, mw, .1, d + mw, WT, 'plain');
        A.box(-(hw2 + mw) / 2 - 5, 0, hd2 + wt / 2 + mw / 2 + .2, hw2 - 3 + mw, .1, mw, WT, 'plain'); A.box((hw2 + mw) / 2 + 5, 0, hd2 + wt / 2 + mw / 2 + .2, hw2 - 3 + mw, .1, mw, WT, 'plain'); }
      /* cortinas: norte, este, oeste y sur con hueco de puerta */
      A.box(0, y0, -hd2, hw2 * 2, wh, wt, ST, 'plain'); A.box(-hw2, y0, 0, wt, wh, hd2 * 2, ST, 'plain'); A.box(hw2, y0, 0, wt, wh, hd2 * 2, ST, 'plain');
      const gx = 7.5, sl = hw2 - gx; A.box(-(gx + sl / 2), y0, hd2, sl, wh, wt, ST, 'plain'); A.box(gx + sl / 2, y0, hd2, sl, wh, wt, ST, 'plain');
      const ty = y0 + wh; merlons(A, -hw2, -hd2, hw2, -hd2, ty, STL); merlons(A, -hw2, hd2, -gx, hd2, ty, STL); merlons(A, gx, hd2, hw2, hd2, ty, STL); merlons(A, -hw2, -hd2, -hw2, hd2, ty, STL); merlons(A, hw2, -hd2, hw2, hd2, ty, STL);
      /* torres de esquina redondas con tejado conico */
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * hw2, z = sz * hd2; A.cyl(x, y0, z, 5.6, 15, ST, 'plain', 12); A.cyl(x, y0 + 15, z, 6.3, 1.0, STL, 'plain', 12); A.cone(x, y0 + 16, z, 6.4, 8.5, SL, 12); A.box(x + sx * -1.2, y0 + 9, z + sz * 5.55 * .0 + sz * 5.4, .35, 2.2, .3, DK, 'plain'); A.box(x - sx * 5.4, y0 + 9, z, .3, 2.2, .35, DK, 'plain'); }
      /* puerta: dos torres, arco y puente levadizo */
      for (const s of [-1, 1]) { A.cyl(s * (gx + 3.6), y0, hd2 + .6, 3.9, 14, ST, 'plain', 10); A.cyl(s * (gx + 3.6), y0 + 14, hd2 + .6, 4.4, .9, STL, 'plain', 10); A.cone(s * (gx + 3.6), y0 + 14.9, hd2 + .6, 4.5, 6.5, SL, 10); }
      A.box(0, y0 + 6.6, hd2, gx * 2 + .6, 3.2, wt + 1, ST, 'plain'); A.box(0, y0, hd2 + .2, gx * 2 - 1.2, 6.6, wt + .5, DK, 'plain'); for (let i = -2; i <= 2; i++) A.box(i * 2.4, y0 + .6, hd2 + wt / 2 + .5, .14, 5.8, .1, '#4a4338', 'metal');
      A.box(0, y0 - .4, hd2 + wt / 2 + 4.6, gx * 2 - 1.8, .3, 8.2, '#6b4a2a', 'wood');
      /* torre del homenaje y edificios del patio */
      const kx = 0, kz = -hd * .28; A.box(kx, y0, kz, 18, 25, 16, ST, 'plain'); A.box(kx, y0 + 25, kz, 19.4, 1.2, 17.4, STL, 'plain'); merlons(A, kx - 9.6, kz - 8.6, kx + 9.6, kz - 8.6, y0 + 26.2, STL); merlons(A, kx - 9.6, kz + 8.6, kx + 9.6, kz + 8.6, y0 + 26.2, STL); merlons(A, kx - 9.6, kz - 8.6, kx - 9.6, kz + 8.6, y0 + 26.2, STL); merlons(A, kx + 9.6, kz - 8.6, kx + 9.6, kz + 8.6, y0 + 26.2, STL);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { A.cyl(kx + sx * 9, y0 + 25, kz + sz * 8, 2.3, 5, ST, 'plain', 8); A.cone(kx + sx * 9, y0 + 30, kz + sz * 8, 2.7, 4.5, SL, 8); }
      for (let i = 0; i < 3; i++) for (const sz of [-1, 1]) A.box(kx - 4.5 + i * 4.5, y0 + 9 + (i % 2) * 6, kz + sz * 8.05, .5, 2.6, .25, DK, 'plain');
      A.box(kx, y0 + 31.5, kz, .25, 7, .25, '#3a3d42', 'metal'); A.box(kx + 1.6, y0 + 36, kz, 3.2, 2.2, .1, banner[0], 'plain'); A.box(kx + 1.6, y0 + 36, kz + .06, 3.2, .7, .1, banner[1], 'plain');
      A.box(-hw2 * .55, y0, hd * .28, 15, 7, 9, '#b3a88f', 'plain'); A.gable(-hw2 * .55, y0 + 7, hd * .28, 16.4, 5, 10.2, SL); A.box(hw2 * .5, y0, hd * .3, 11, 6, 8, '#b3a88f', 'plain'); A.gable(hw2 * .5, y0 + 6, hd * .3, 12.2, 4.2, 9.2, SL);
      A.cyl(hw2 * .5 - 4, y0, hd * .3 + 6, 1.6, 4, STD, 'plain', 8); /* pozo */
      if (b.explanade) esplanadePaths(A, b);
      break; }
    case 'gothic_cathedral': {
      const nw = w * .30, aw = w * .19, xN = nw / 2, xA = xN + aw, z1 = hd, zA = -d * .42, nH = h * .62, aH = h * .34, SLATE = '#475057', STC = '#b2ab9a';
      A.box(0, 0, 0, w * .94, .5, d * .98, STD, 'plain'); /* zocalo */
      A.box(0, .5, (z1 + zA * .55) / 2, nw, nH, z1 - zA * .55 - 2, STC, 'plain'); /* nave */
      for (const s of [-1, 1]) A.box(s * (xN + aw / 2), .5, (z1 - 2 + zA) / 2 + 1, aw, aH, z1 - zA - 2, STC, 'plain'); /* naves laterales */
      A.gable(0, nH + .5, (z1 + zA * .55) / 2 - 1, z1 - zA * .55 - 4, nw * .55, nw * 1.06, SLATE, Math.PI / 2);
      for (const s of [-1, 1]) A.box(s * (xN + aw / 2), aH + .5, (z1 - 2 + zA) / 2 + 1, aw * 1.04, .45, z1 - zA - 2, '#555c62', 'plain');
      /* crucero y transepto */
      const zc = -d * .10, tw = w * .94, td = aw * 1.35; A.box(0, .5, zc, tw, nH * .94, td, STC, 'plain'); A.gable(0, nH * .94 + .5, zc, tw * 1.02, nw * .5, td * 1.06, SLATE, 0);
      for (const s of [-1, 1]) { A.disc(s * (tw / 2 + .12), nH * .62, zc, aw * .26, .2, '#3d5f9a', 12); A.box(s * (tw / 2 + .08), 1.5, zc, .3, nH * .5, td * .16, '#27385a', 'plain'); }
      A.cyl(0, nH * .94 + .5, zc, nw * .26, nH * .15, STC, 'plain', 8); A.cone(0, nH * 1.09 + .5, zc, nw * .30, h * .62, '#3a4046', 8);
      /* abside poligonal */
      A.cyl(0, .5, zA, xN * 1.15, nH * .92, STC, 'plain', 8); A.cone(0, nH * .92 + .5, zA, xN * 1.25, nH * .5, SLATE, 8); A.cyl(0, .5, zA - 2, xA * .98, aH * .9, STC, 'plain', 8); A.cyl(0, aH * .9 + .5, zA - 2, xA * 1.02, .4, '#555c62', 'plain', 8);
      /* fachada: dos torres con chapiteles, rosetón y tres portales */
      for (const s of [-1, 1]) { const tx = s * (xN + aw * .5); A.box(tx, .5, z1 - 3.6, aw * 1.06, h * .95, 7.2, STC, 'plain'); A.box(tx, h * .95 + .5, z1 - 3.6, aw * 1.16, .9, 8.2, STD, 'plain');
        for (const lv of [.35, .62, .82]) { A.box(tx, h * lv, z1 + .02, aw * .18, h * (lv > .8 ? .1 : .13), .3, '#27385a', 'plain'); }
        A.box(tx, h * .88, z1 + .02, aw * .55, h * .09, .3, '#27385a', 'plain');
        A.pyramid(tx, h * .95 + 1.4, z1 - 3.6, aw * 1.0, h * .55, 7.0, '#3a4046'); for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A.pyramid(tx + px * aw * .5, h * .95 + 1.4, z1 - 3.6 + pz * 3.4, 1.1, 3.2, 1.1, '#9b968a'); }
      A.box(0, nH * .72, z1 - .2, nw * 1.02, nH * .3, .9, STC, 'plain'); A.box(0, nH * 1.0, z1 - .2, nw * .6, nw * .22, .9, STC, 'plain'); A.pyramid(0, nH * 1.0 + nw * .22, z1 - .2, nw * .3, nw * .18, .9, STC);
      A.disc(0, nH * .64, z1 + .3, nw * .24, .35, '#3d5f9a', 16); A.disc(0, nH * .64, z1 + .12, nw * .31, .3, STD, 16); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; A.box(Math.cos(a) * nw * .13, nH * .64 + Math.sin(a) * nw * .13, z1 + .52, .18, nw * .24, .08, STC, 'plain', 0); }
      for (const [px, pw, ph] of [[0, nw * .3, 9], [-(xN + aw * .5), aw * .5, 6.5], [xN + aw * .5, aw * .5, 6.5]]) { A.box(px, 0, z1 + .25, pw, ph - pw * .25, .7, DK, 'plain'); A.arch(px, ph - pw * .25, z1 + .25, pw, pw * .5, .7, DK); A.box(px, 0, z1 + .6, pw * 1.22, ph + pw * .1, .25, STD, 'plain'); }
      /* ventanales, contrafuertes y arbotantes */
      const nN = Math.max(4, Math.floor((z1 - zA) / 6.2));
      for (let i = 0; i < nN; i++) { const z = zA + 3 + i * (z1 - zA - 6) / (nN - 1 || 1);
        for (const s of [-1, 1]) { A.box(s * (xN + .08), aH + 1.2, z, .22, nH - aH - 2.4, 1.1, '#27385a', 'plain'); A.box(s * (xA + .08), 2.2, z, .22, aH - 3.6, 1.0, '#27385a', 'plain'); A.box(s * (xA + .55), .5, z + 2.6, 1.1, aH + 1.2, 1.2, STD, 'plain');
          A.tbox(s * (xN + aw * .5 + .7), aH + 3.6, z + 2.6, .6, .8, aw + 1.2, STC, .62 * s, s * Math.PI / 2 * 1); } }
      break; }
    case 'tudor_house': {
      const h1 = h * .45, h2 = h * .38, over = .6, plaster = r.pick(['#e8dfc8', '#e3d6b8', '#ded3bb', '#ebe3d0']), beam = '#3b2a1e', rf = r.pick(['#6b4a3a', '#4f4a46', '#7a5a44']), sw = hw - .2;
      A.box(0, 0, 0, w * .96, h1, d * .96, plaster, 'win'); A.box(0, h1, over * .5, w * 1.02, h2, d * 1.0 + over, plaster, 'win'); A.box(0, h1 - .22, over * .5, w * 1.04, .28, d + over + .1, beam, 'plain');
      /* entramado en la fachada y los costados: pies derechos, soleras y tornapuntas */
      const zf = d * .48 + .08, zf2 = d * .5 + over + .1, np = Math.max(3, Math.round(w / 2.2));
      for (let i = 0; i <= np; i++) { const x = -w * .48 + i * w * .96 / np; A.box(x, 0, zf, .22, h1, .16, beam, 'plank'); A.box(x * 1.06, h1, zf2, .22, h2, .16, beam, 'plank'); }
      A.box(0, h1 * .5, zf, w * .96, .2, .16, beam, 'plank'); A.box(0, h1 + h2 * .5, zf2, w * 1.02, .2, .16, beam, 'plank'); A.box(0, h1 + h2 - .2, zf2, w * 1.02, .22, .16, beam, 'plank');
      for (const s of [-1, 1]) { const x = s * (hw * .96 + .08), x2 = s * (hw * 1.02 + .08), nd = Math.max(2, Math.round(d / 2.6)); for (let i = 0; i <= nd; i++) { const z = -d * .48 + i * d * .96 / nd; A.box(x, 0, z, .16, h1, .22, beam, 'plank'); A.box(x2, h1, z + over * .5, .16, h2, .22, beam, 'plank'); } A.box(x, h1 * .5, 0, .16, .2, d * .96, beam, 'plank'); }
      for (const s of [-1, 1]) A.tbox(s * w * .28, h1 + h2 * .5, zf2 + .02, .2, h2 * .95, .12, beam, 0, 0);
      /* tejado a dos aguas de cumbrera perpendicular a la calle, hastiales con entramado, chimenea */
      A.gable(0, h1 + h2, over * .5, d + over + 1.6, h * .42, w * 1.1, rf, Math.PI / 2); A.box(w * .3, h1 + h2, -d * .1, 1.3, h * .36 + 1.2, 1.3, '#7a5a4e', 'plain'); A.box(w * .3, h1 + h2 + h * .36 + 1.2, -d * .1, 1.6, .3, 1.6, '#4a3a32', 'plain');
      break; }
    case 'shrine_compound': {
      const WALL = '#e9e3d2', CAP = '#2a2630', RED = '#b01820', GR = '#cdc6b0', hz = hd, gate = 4.4;
      A.box(0, 0, 0, w - 1, .12, d - 1, GR, 'floor');
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) A.box(s * (w * .32), .12, -hd * .55 + i * 1.7 + 1.1, w * .26, .03, .18, '#b9b29a', 'floor');
      A.box(0, .12, hd * .08, 3.2, .05, d * .86, '#8f8a7e', 'floor');
      /* muro perimetral con tejadillo */
      const wallBox = (x, z, ww, dd) => { A.box(x, 0, z, ww, 2.5, dd, WALL, 'plain'); A.box(x, 2.5, z, ww + .5, .4, dd + .5, CAP, 'plain'); };
      wallBox(0, -hz, w, .6); wallBox(-hw, 0, .6, d); wallBox(hw, 0, .6, d); wallBox(-(gate + (hw - gate) / 2), hz, hw - gate, .6); wallBox(gate + (hw - gate) / 2, hz, hw - gate, .6);
      /* puerta de entrada (sanmon) y torii exterior */
      for (const s of [-1, 1]) A.cyl(s * gate, 0, hz, .38, 5.6, RED, 'plain', 10); A.box(0, 5.0, hz, gate * 2 + 1.6, .5, .9, '#16161a', 'plain'); A.hip(0, 5.5, hz, gate * 2 + 4.2, 1.9, 3.8, CAP);
      { const px = 3.8, zt = hz + 4.2; for (const s of [-1, 1]) A.cyl(s * px, 0, zt, .34, 6.1, RED, 'plain', 10, .3); A.box(0, 5.2, zt, px * 2 + 1.4, .42, .6, '#16161a', 'plain'); A.box(0, 4.3, zt, px * 2 + .4, .3, .35, RED, 'plain'); A.box(0, 4.8, zt, .45, .6, .35, RED, 'plain'); }
      /* sala principal sobre plataforma */
      const hz0 = -hd * .52, mw = w * .44, md = d * .26; A.box(0, 0, hz0, mw + 2.4, 1.1, md + 2.4, '#8d8a82', 'plain'); for (let k = 0; k < 3; k++) A.box(0, 0, hz0 + md / 2 + 1.2 + (2 - k) * .5 + .2, 6, .3 + k * .3, .5, '#a29f96', 'plain');
      A.box(0, 1.1, hz0, mw, 5, md, '#d6cfbd', 'plain'); for (let i = 0; i <= 6; i++) A.cyl(-mw / 2 + i * mw / 6, 1.1, hz0 + md / 2, .24, 5, RED, 'plain', 8); A.box(0, 4.8, hz0 + md / 2 + .05, mw, .45, .35, '#3a2a20', 'plain'); A.box(0, 1.1, hz0 + md / 2 + .1, 3.6, 3.6, .15, '#241209', 'plain');
      A.hip(0, 6.1, hz0, mw * 1.3, 3.8, md * 1.35, CAP); A.box(0, 9.7, hz0, mw * .5, .35, .5, '#c9a64a', 'plain'); for (const s of [-1, 1]) A.box(s * mw * .3, 9.5, hz0, .3, 1.0, .3, '#c9a64a', 'plain', .6);
      /* sala secundaria y almacen */
      A.box(-w * .33, 0, -hd * .05, 8, .6, 7, '#8d8a82', 'plain'); A.box(-w * .33, .6, -hd * .05, 6.4, 3.4, 5.6, '#d6cfbd', 'plain'); A.hip(-w * .33, 4.0, -hd * .05, 8.6, 2.4, 7.6, CAP);
      A.box(w * .33, 0, -hd * .05, 6, 3.6, 5, '#efeadc', 'plain'); A.gable(w * .33, 3.6, -hd * .05, 7.2, 2.3, 6.2, CAP);
      /* pabellon de purificacion, farolas de piedra y pinos */
      A.box(w * .3, 0, hd * .4, 3.4, .35, 2.6, '#8d8a82', 'plain'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(w * .3 + sx * 1.4, .35, hd * .4 + sz * 1.0, .14, 2.4, '#5a3a22', 'wood', 6); A.hip(w * .3, 2.7, hd * .4, 4.4, 1.2, 3.6, CAP); A.box(w * .3, .35, hd * .4, 1.8, .5, 1.2, '#4a6a7a', 'metal');
      for (const z of [hd * .62, hd * .3, hd * .0, -hd * .22]) for (const s of [-1, 1]) lantern(A, s * 3.0, z, 1);
      for (const [px, pz] of [[-hw + 3, hz - 3], [hw - 3, hz - 3], [-hw + 3, -hz + 3], [hw - 3, -hz + 3], [w * .12, hd * .5]]) { A.cyl(px, 0, pz, .35, 3.2, '#4a3524', 'wood', 6); A.cone(px, 1.4, pz, 2.4, 3.2, '#2e5a35', 7); A.cone(px, 3.0, pz, 1.8, 2.6, '#37663d', 7); A.cone(px, 4.4, pz, 1.1, 2.0, '#2e5a35', 7); }
      break; }
    case 'baroque_palace': {
      const wall = r.pick(['#e6d6a8', '#dccbb0', '#e9d9b9', '#d9d0a0']), LT = '#f2efe6', ROOF = '#4f6b61', hB = h * .78, bD = d * .5, bz = -d * .12, wingD = d * .56, wingW = w * .2;
      A.box(0, 0, 0, w * 1.02, 1.4, d * 1.02, '#a39e92', 'plain');
      A.box(0, 1.4, bz, w, hB, bD, wall, 'win'); A.hip(0, 1.4 + hB, bz, w * 1.04, h * .26, bD * 1.04, ROOF);
      for (const s of [-1, 1]) { const wx = s * (hw - wingW / 2), wz = bz + bD / 2 - wingD / 2 + wingD * .5 - bD * .0; A.box(wx, 1.4, bz + bD / 2 + wingD / 2 - 2, wingW, hB * .92, wingD, wall, 'win'); A.hip(wx, 1.4 + hB * .92, bz + bD / 2 + wingD / 2 - 2, wingW * 1.1, h * .24, wingD * 1.05, ROOF); }
      const fz = bz + bD / 2 + .2; for (let i = 0; i < 9; i++) { const x = -hw * .92 + i * hw * 1.84 / 8; if (Math.abs(x) < w * .17) continue; A.box(x, 1.4, fz, .9, hB, .35, LT, 'plain'); }
      A.box(0, 1.4 + hB * .98, fz + .1, w * 1.02, .8, .9, LT, 'plain'); A.box(0, 1.4 + hB * .34, fz + .1, w * 1.0, .5, .5, LT, 'plain');
      /* risalit central con frontón y columnas */
      const rw = w * .34; A.box(0, 1.4, fz + 1.2, rw, hB * 1.0, 2.6, wall, 'win'); for (let i = 0; i < 6; i++) A.cyl(-rw * .46 + i * rw * .92 / 5, 1.4, fz + 3.0, .55, hB * .86, LT, 'plain', 10); A.box(0, 1.4 + hB * .86, fz + 3.0, rw * 1.04, .7, 1.2, LT, 'plain'); A.gable(0, 1.4 + hB * .86 + .7, fz + 2.0, rw * 1.06, h * .17, 3.6, LT, 0);
      for (let k = 0; k < 4; k++) A.box(0, k * .28, fz + 4.2 + (3 - k) * .6, rw * .62, .3, .6, '#b9b4a6', 'plain');
      /* cupula sobre tambor */
      const dr = Math.min(w, d) * .13; A.cyl(0, 1.4 + hB + h * .1, bz, dr, h * .2, LT, 'plain', 12); A.dome(0, 1.4 + hB + h * .3, bz, dr * 1.02, ROOF); A.cyl(0, 1.4 + hB + h * .3 + dr, bz, .5, 1.8, '#c9a64a', 'plain', 6); A.cone(0, 1.4 + hB + h * .3 + dr + 1.8, bz, .5, 1.6, '#c9a64a', 6);
      for (const s of [-1, 1]) for (let q = 0; q < 3; q++) A.box(s * (hw * .78 - q * w * .1), 1.4 + hB * .6, fz + .16, 2.2, 3, .2, '#2c3a44', 'plain'); /* ventanas altas decoradas (cuerpo) */
      break; }
    case 'baroque_block': {
      const wall = r.pick(['#e8dcc0', '#d9c7a3', '#e6c9c0', '#c9d8d0', '#e3d6e6', '#ead9a9']), LT = '#f3efe4', roof = '#4a5a52', hB = h * .82, bayW = w * .3;
      A.box(0, 0, 0, w, hB, d, wall, 'win'); A.box(0, hB - .3, d / 2 + .25, w * 1.02, .7, .8, LT, 'plain'); A.box(0, 3.4, d / 2 + .15, w * 1.0, .4, .5, LT, 'plain'); A.hip(0, hB + .3, 0, w * 1.05, h * .2, d * 1.05, roof);
      const np = Math.max(3, Math.floor(w / 5.5)); for (let i = 0; i <= np; i++) { const x = -w * .48 + i * w * .96 / np; if (Math.abs(x) < bayW * .55) continue; A.box(x, 0, d / 2 + .12, .8, hB - .3, .3, LT, 'plain'); }
      A.box(0, 0, d / 2 + .6, bayW, hB + h * .08, 1.2, wall, 'win'); A.box(0, hB + h * .08, d / 2 + .75, bayW * 1.06, .5, 1.5, LT, 'plain');
      A.box(0, hB + h * .08 + .5, d / 2 + .6, bayW * .86, h * .07, 1.0, wall, 'plain'); A.box(0, hB + h * .15 + .5, d / 2 + .6, bayW * .5, h * .06, .9, wall, 'plain'); A.cone(0, hB + h * .21 + .5, d / 2 + .6, .6, 2.0, '#c9a64a', 6);
      for (const s of [-1, 1]) { A.disc(s * bayW * .52, hB + h * .09 + .9, d / 2 + .7, .7, .3, LT, 10); A.disc(s * bayW * .34, hB + h * .16 + .6, d / 2 + .7, .5, .3, LT, 8); }
      A.box(0, 0, d / 2 + 1.3, bayW * .5, .4, 1.0, '#a39e92', 'plain');
      for (let i = 0; i < 3; i++) { const x = (i - 1) * w * .27; if (Math.abs(x) < bayW * .6 && i === 1) continue; A.box(x, hB + .3, d * .18, 2.2, 1.9, 1.6, wall, 'plain'); A.gable(x, hB + 2.2, d * .18, 2.6, 1.1, 1.9, roof, Math.PI / 2); }
      A.box(-w * .32, hB + h * .1, -d * .2, 1.2, h * .2, 1.2, '#7a5a4e', 'plain');
      break; }
    case 'corp_complex': {
      const wing = w * .3, GLS = '#4a6a82', DARK = '#2d3036', acc = (pal && pal.accent) || '#2f5fa8', body = W();
      A.box(0, 0, 0, w, 3.6, d, '#6b6a66', 'plain');
      for (const s of [-1, 1]) { A.box(s * (hw - wing / 2), 3.6, 0, wing, h - 3.6, d * .92, body, 'win'); A.box(s * (hw - wing / 2), h, 0, wing * 1.03, .6, d * .95, DARK, 'plain'); }
      A.box(0, 3.6, d * .03, w - wing * 2 - .4, h * .74, d * .66, GLS, 'glass'); A.box(0, 3.6 + h * .74, d * .03, w - wing * 2 + 1, .7, d * .7, DARK, 'plain');
      for (let i = 0; i < 4; i++) A.box(-w * .2 + i * w * .133, 3.6, d * .36, .5, h * .74, .5, DARK, 'plain');
      A.box(0, 3.6 + h * .6, d * .5, w * .3, .8, d * .18, DARK, 'plain'); for (const s of [-1, 1]) A.box(s * w * .14, 0, d * .5 + 3.5, .8, 3.6, .8, '#8d9298', 'plain');
      A.box(0, h, -d * .28, w * .15, h * .8, d * .22, body, 'win'); A.box(0, h * 1.8, -d * .28, w * .16, .6, d * .24, DARK, 'plain'); A.cyl(0, h * 1.8 + .6, -d * .28, .3, 8, '#9aa0a8', 'plain', 6);
      A.box(0, 3.6 + h * .62, d * .5 + 1, w * .26, 1.1, .3, acc, 'plain');
      for (const s of [-1, 0, 1]) { const x = s * 5; A.cyl(x, 0, d * .5 + 6, .12, 8.5, '#c9ced4', 'metal', 6); A.box(x + .9, 6.4, d * .5 + 6, 1.7, 1.1, .05, s === 0 ? banner[0] : banner[1], 'plain'); }
      break; }
    case 'parliament_hall': {
      const LT = '#dcd5c2', STC = '#c9c0a8', DOME = '#4e7f78', hM = h * .5;
      for (let k = 0; k < 4; k++) A.box(0, k * .38, hd * .62 + (3 - k) * .9, w * (.6 - k * .02), .4, 1.2 + k * .6, '#b9b4a6', 'plain');
      A.box(0, 1.5, -d * .05, w * .76, hM, d * .62, STC, 'win'); A.box(0, 0, -d * .05, w * .8, 1.5, d * .66, '#a8a290', 'plain'); A.box(0, 1.5 + hM, -d * .05, w * .8, .9, d * .66, LT, 'plain');
      const nc = 10, px0 = -w * .27, pz = hd * .36; for (let i = 0; i < nc; i++) A.cyl(px0 + i * w * .54 / (nc - 1), 1.5, pz, .8, hM, LT, 'plain', 12); A.box(0, 1.5 + hM, pz, w * .6, 1.0, 2.4, LT, 'plain'); A.gable(0, 2.5 + hM, pz, w * .62, h * .14, 2.8, LT, 0);
      A.hip(0, 2.4 + hM, -d * .1, w * .78, h * .12, d * .54, '#55605c');
      const dr = Math.min(w, d) * .2; A.cyl(0, 2.4 + hM + h * .08, -d * .08, dr, h * .16, LT, 'plain', 16); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; A.cyl(Math.cos(a) * dr * .98, 2.4 + hM + h * .08, -d * .08 + Math.sin(a) * dr * .98, .2, h * .14, STC, 'plain', 5); }
      A.dome(0, 2.4 + hM + h * .24, -d * .08, dr * 1.02, DOME); A.cyl(0, 2.4 + hM + h * .24 + dr, -d * .08, .9, 2.4, LT, 'plain', 8); A.cone(0, 2.4 + hM + h * .24 + dr + 2.4, -d * .08, .8, 3.0, '#c9a64a', 8);
      for (const s of [-1, 1]) { const wx = s * w * .43; A.box(wx, 0, -d * .05, w * .16, hM * .8, d * .5, STC, 'win'); A.hip(wx, hM * .8, -d * .05, w * .18, h * .1, d * .54, '#55605c'); A.cyl(wx, hM * .8 + h * .06, -d * .05, w * .05, h * .1, LT, 'plain', 10); A.dome(wx, hM * .8 + h * .16, -d * .05, w * .052, DOME); }
      for (const s of [-1, 1]) { A.cyl(s * w * .2, 0, hd * 1.02 + 3, .12, 9, '#c9ced4', 'metal', 6); A.box(s * w * .2 + .9, 6.8, hd * 1.02 + 3, 1.7, 1.1, .05, banner[(s + 1) / 2 % 2 | 0] || '#7d3c98', 'plain'); }
      break; }
    case 'terrace_house': {
      const wall = W(), wall2 = r.pick(['#f1ead8', '#e8d9bc', '#efe0c4']), h1 = h * .55, h2 = h * .4, RT = '#b5623e', WD = '#6b4528';
      A.box(0, 0, 0, w, h1, d, wall, 'win'); A.box(0, h1, -d * .18, w * .92, h2, d * .62, wall2, 'win'); A.box(0, h1 + h2, -d * .18, w * .96, .35, d * .66, '#d8d0bc', 'plain');
      A.box(0, h1, d * .27, w * .96, .22, d * .44, '#c9bfa6', 'floor'); for (const s of [-1, 0, 1]) A.box(s * w * .45, h1 + .22, d * .46, .12, 1.0, .12, '#2b2e33', 'plain'); A.box(0, h1 + 1.1, d * .48, w * .94, .1, .12, '#2b2e33', 'plain');
      for (const s of [-1, 1]) A.cyl(s * w * .38, h1 + .22, d * .1, .1, 2.5, WD, 'wood', 5); A.box(0, h1 + 2.65, d * .1, w * .84, .1, 1.6, WD, 'wood');
      A.gable(0, h1 + h2 + .35, -d * .2, w * .98, 2.0, d * .55, RT, 0);
      for (let i = 0; i < 3; i++) A.cyl(-w * .3 + i * w * .3, h1 + .22, d * .36, .28, .45, ['#3f7d3a', '#c0553a', '#3f7d3a'][i], 'plain', 7);
      A.tbox(w * .2, h1 - .9, d / 2 + .8, w * .3, .08, 1.6, r.pick(['#a3261f', '#1b5fb4', '#2f7d32']), .22, 0);
      break; }
    case 'pailou': {
      const x1 = w * .17, x2 = w * .45, RED = '#a3141c', GOLD = '#c9a64a', GR = '#2f6b52', hc = h * .66, tz = 0;
      for (const s of [-1, 1]) for (const x of [x1, x2]) { A.box(s * x, 0, tz, 2.0, .9, 2.0, '#9a968b', 'plain'); A.cyl(s * x, .9, tz, .6, hc - .9, RED, 'plain', 12); }
      for (const [xa, xb, y, th] of [[-x1, x1, hc * .86, .9], [-x2, -x1, hc * .72, .75], [x1, x2, hc * .72, .75]]) { A.box((xa + xb) / 2, y, tz, xb - xa + 1.2, th, .9, RED, 'plain'); A.box((xa + xb) / 2, y + th, tz, xb - xa + 1.2, .3, 1.1, GOLD, 'plain'); A.box((xa + xb) / 2, y - .5, tz, xb - xa, .5, .5, '#1f6a6a', 'plain'); }
      A.box(0, hc * .86 + 1.3, tz, x1 * 1.4, h * .12, .5, '#16161a', 'plain'); A.box(0, hc * .86 + 1.45, tz + .26, x1 * 1.2, h * .09, .12, GOLD, 'plain');
      A.box(0, hc * .86 + .9 + h * .14, tz, x1 * 2.2, .5, 1.3, RED, 'plain'); A.gable(0, hc * .86 + 1.4 + h * .14, tz, x1 * 2.9 + 1.5, h * .16, 3.4, GR, 0); A.box(0, hc * .86 + 1.4 + h * .3, tz, x1 * 2.9, .3, .6, GOLD, 'plain');
      for (const s of [-1, 1]) { A.gable(s * (x1 + x2) / 2, hc * .72 + 1.05, tz, (x2 - x1) + 3.4, h * .12, 3.0, GR, 0); A.box(s * (x1 + x2) / 2, hc * .72 + 1.05 + h * .12, tz, (x2 - x1) + 1.6, .25, .5, GOLD, 'plain'); A.cone(s * (x2 + 1.6), hc * .72 + 1.0, tz, .35, 1.4, GOLD, 5); A.cone(s * (x1 - 1.0), hc * .72 + 1.0, tz, .35, 1.4, GOLD, 5);
        A.gable(s * (x2 + 1.0), hc + .6, tz, 2.6, h * .1, 2.6, GR, 0); }
      for (const s of [-1, 1]) A.cone(s * (x1 * 1.45 + 1.5), hc * .86 + 1.4 + h * .14, tz, .35, 1.3, GOLD, 5);
      break; }
    case 'city_gate': {
      const BASE = '#8e2a22', RED = '#a3141c', GOLD = '#c9a64a', GR = '#2f6b52', bh = h * .38;
      A.box(0, 0, 0, w, bh, d, BASE, 'plain'); A.box(0, bh, 0, w * 1.02, .6, d * 1.04, '#d8d2c0', 'plain');
      for (const [x, ww, hh] of [[0, 9, bh * .86], [-10.5, 6, bh * .7], [10.5, 6, bh * .7], [-17.5, 4, bh * .6], [17.5, 4, bh * .6]]) { if (Math.abs(x) + ww / 2 > hw - .6) continue; for (const s of [-1, 1]) A.box(x, 0, s * (hd + .05), ww, hh, .3, DK, 'plain'); }
      const py = bh + .6, pw = w * .78, nco = 9; A.box(0, py, 0, pw, h * .3, d * .72, '#7a2d24', 'plain'); for (let i = 0; i < nco; i++) for (const s of [-1, 1]) A.cyl(-pw / 2 + 1 + i * (pw - 2) / (nco - 1), py, s * d * .38, .35, h * .3, RED, 'plain', 8);
      A.box(0, py + h * .3, 0, pw * 1.08, .6, d * .9, '#16161a', 'plain'); A.hip(0, py + h * .3 + .6, 0, pw * 1.22, h * .12, d * 1.25, GOLD); A.box(0, py + h * .3 + .6 + h * .12, 0, pw * .6, h * .12, d * .5, '#7a2d24', 'plain'); A.hip(0, py + h * .3 + .6 + h * .24, 0, pw * .78, h * .1, d * .8, GR); A.box(0, py + h * .3 + .6 + h * .34, 0, pw * .3, .4, .5, GOLD, 'plain');
      for (const s of [-1, 1]) { const x = s * w * .44; A.box(x, py, 0, 4.2, h * .22, d * .7, '#7a2d24', 'plain'); A.hip(x, py + h * .22, 0, 6.4, h * .1, d * 1.0, GR); }
      for (let i = -9; i <= 9; i++) A.box(i * w * .052, bh + .6, 0, .8, 1.0, d * 1.02, '#c9c3b0', 'plain');
      break; }
    case 'ceremonial_square': {
      const GR = '#c9c0aa', GR2 = '#b4ab94';
      A.box(0, 0, 0, w, .25, d, GR, 'plain'); A.box(0, .25, 0, w * .985, .03, d * .985, GR2, 'floor'); for (let i = -4; i <= 4; i++) { A.box(i * w * .11, .28, 0, .3, .02, d * .97, '#9c9480', 'floor'); A.box(0, .28, i * d * .11, w * .97, .02, .3, '#9c9480', 'floor'); }
      A.box(0, .28, 0, 9, .04, d * .98, '#8a2f24', 'floor'); /* alfombra procesional */
      for (const s of [-1, 1]) { const x = s * 12; A.box(x, .25, hd * .72, 2.2, .7, 2.2, '#e8e4d8', 'plain'); A.cyl(x, .95, hd * .72, .55, 7.2, '#f0ece0', 'plain', 12); A.box(x, 6.3, hd * .72, 3.6, .35, .5, '#f0ece0', 'plain'); A.cyl(x, 8.15, hd * .72, .6, .5, '#c9a64a', 'plain', 8); }
      A.cyl(0, .28, 0, 4.0, .5, '#e8e4d8', 'plain', 20); A.cyl(0, .28, 0, .3, 20, '#c9ced4', 'metal', 8); A.box(1.5, 17.5, 0, 3.0, 1.8, .08, '#c91c24', 'plain'); A.box(1.0, 18.1, .05, .9, .7, .08, '#e6b91c', 'plain');
      const nb = Math.floor(w / 6); for (let i = 0; i <= nb; i++) { const x = -hw + .5 + i * (w - 1) / nb; for (const z of [-hd + .5, hd - .5]) A.box(x, .25, z, .5, 1.1, .5, '#d6d0be', 'plain'); } A.box(0, 1.0, -hd + .5, w - 1, .2, .3, '#d6d0be', 'plain'); A.box(-hw + .5, 1.0, 0, .3, .2, d - 1, '#d6d0be', 'plain'); A.box(hw - .5, 1.0, 0, .3, .2, d - 1, '#d6d0be', 'plain');
      for (let i = 0; i < 6; i++) { const x = -hw * .8 + i * w * .16, z = -hd * .72; A.cyl(x, .25, z, .5, .5, '#6b4a3a', 'plain', 8); A.cyl(x, .75, z, .62, .3, '#8a2f24', 'plain', 8); }
      break; }
    case 'terrace_wall': {
      A.box(0, 0, 0, w, h, d, '#8c877b', 'plain'); A.box(0, h, 0, w * 1.01, .3, d * 1.3, '#a39e92', 'plain');
      for (let k = 1; k < Math.floor(h / .55); k++) A.box(0, k * .55, d / 2 + .02, w * .99, .05, .03, '#6c675c', 'plain');
      const n = Math.max(2, Math.ceil(h / .2)); for (let k = 1; k <= n; k++) A.box(w / 2 + k * .32 - .1, 0, 0, .34, Math.min(h, k * h / n), 1.8, k % 2 ? '#a39e92' : '#98938a', 'plain'); lantern(A, -w / 2 + .6, 0, .7);
      break; }
    case 'smokestack': {
      const br = '#8b4a38', rb = r.pick(['#e8e2d4', '#9c4a3a']);
      A.box(0, 0, 0, w, 2.2, d, '#7d7a73', 'plain'); A.cyl(0, 2.2, 0, w * .42, h * .5, br, 'plain', 14, w * .34); A.cyl(0, 2.2 + h * .5, 0, w * .34, h * .35, br, 'plain', 14, w * .28);
      A.cyl(0, 2.2 + h * .85, 0, w * .28, h * .12, rb, 'plain', 14, w * .27); A.cyl(0, 2.2 + h * .97, 0, w * .32, .6, '#2d3036', 'plain', 14, w * .3);
      for (const f of [.2, .45, .7]) A.cyl(0, 2.2 + h * f, 0, w * (.42 - f * .12) + .12, .35, '#5a4a40', 'plain', 14);
      for (let i = 0; i < 5; i++) A.box(w * .2, 2.2 + i * 1.6, 0, .12, .18, w * .3, '#3a3d42', 'metal');
      break; }
    case 'rail_siding': {
      const L = w, n = Math.max(6, Math.floor(L / 1.8));
      A.box(0, 0, 0, L, .26, d, '#6e6a63', 'floor');
      for (let i = 0; i < n; i++) A.box(-L / 2 + .9 + i * (L - 1.8) / (n - 1), .26, 0, .3, .14, 2.7, '#4a3a2c', 'wood');
      for (const s of [-1, 1]) A.box(0, .4, s * .72, L, .16, .12, '#3a3d42', 'metal');
      const wag = Math.min(2, Math.floor(L / 16)); for (let k = 0; k < wag; k++) { const x = -L / 2 + 9 + k * 14; A.box(x, .75, 0, 10.6, .5, 2.7, '#2a2d32', 'plain'); A.box(x, 1.25, 0, 10.4, 2.4, 2.6, r.pick(['#7a3a2e', '#4a5a4a', '#5a4a3a']), 'plain'); A.box(x, 3.65, 0, 10.6, .2, 2.8, '#2d3036', 'plain'); }
      break; }
    case 'jp_ministry': { /* Pulido 46: ministerio de la capital Kurita: zocalo de piedra, cuerpo de oficinas con ventanas y tejado japones de teja gris con porche de entrada */
      const wall = r.pick(['#d9cfba', '#cfc6b0', '#e2dccb', '#bfb8a8']), roof = '#2a2630', gold = '#c9a64a', RED = '#a3141c', ph = 1.4, rh = Math.min(5.2, h * .26), bodyH = Math.max(5, h - ph - rh), tall = h > 17;
      A.box(0, 0, 0, w, ph, d, '#8d8a82', 'plain'); A.box(0, ph, 0, w * .94, bodyH, d * .94, wall, 'win'); A.box(0, ph + bodyH - .2, 0, w * .98, .4, d * .98, '#4a4d52', 'plain');
      A.hip(0, ph + bodyH, 0, w * 1.12, rh, d * 1.14, roof); A.box(0, ph + bodyH + rh, 0, w * .26, .3, d * .22, gold, 'plain');
      for (const s2 of [-1, 1]) A.cone(s2 * w * .13, ph + bodyH + rh - .1, 0, .3, 1.4, gold, 5);
      if (tall) { const uh = 3.4; A.box(0, ph + bodyH + rh * .5, 0, w * .5, uh, d * .5, wall, 'win'); A.hip(0, ph + bodyH + rh * .5 + uh, 0, w * .62, rh * .5, d * .62, roof); }
      const px = w * .16; A.box(0, ph, d * .47 + 1.1, px * 2 + 3, 3.9, 2.6, wall, 'plain'); A.hip(0, ph + 3.9, d * .47 + 1.1, px * 2 + 5.6, 1.7, 4.6, roof); for (const s2 of [-1, 1]) A.cyl(s2 * (px + .8), ph, d * .47 + 2.2, .26, 3.9, RED, 'plain', 8); A.box(0, ph, d * .5 + 2.6, 5.4, .3, 2.2, '#a29f96', 'plain');
      break; }
    case 'jp_plaza': { /* plaza ceremonial de Kurita: losas de piedra, torii monumental hacia la avenida, estela de piedra negra, linternas y cerezos */
      const GR = '#cfc8b3', GR2 = '#bdb5a0', RED = '#b01820', K = '#16161a', sp = hd + 8;
      A.box(0, 0, 0, w, .18, d, GR, 'plain'); A.box(0, .18, 0, w * .96, .03, d * .96, GR2, 'floor'); A.box(0, .18, hd + 5.5, 24, .14, 11.2, '#b9b2a0', 'floor'); A.box(0, .21, hd * .0 + 3, 5.6, .03, d + 11, '#8a2f24', 'floor');
      A.cyl(0, .18, -hd * .2, 7.4, .5, '#8d8a82', 'plain', 18); A.cyl(0, .68, -hd * .2, 6.2, .22, '#a29f96', 'plain', 18); A.box(0, .9, -hd * .2, 2.6, 8.4, 1.3, '#26272b', 'plain'); A.box(0, 8.2, -hd * .2, 3.1, .5, 1.7, '#3a3d44', 'plain'); A.box(0, 4.4, -hd * .2 + .68, 1.2, 2.6, .08, '#c9a64a', 'plain'); A.cone(0, 8.7, -hd * .2, .7, 1.6, '#c9a64a', 5);
      { const px = 12.2; for (const s2 of [-1, 1]) A.cyl(s2 * px, 0, sp, .72, 11.4, RED, 'plain', 10, .62); A.box(0, 9.6, sp, px * 2 + 3.6, .7, 1.3, K, 'plain'); A.box(0, 8.7, sp, px * 2 + .6, .55, .7, RED, 'plain'); A.box(0, 10.2, sp, 1.0, 1.4, .6, RED, 'plain'); A.box(0, 11.4, sp, px * 2 + 5, .4, 1.5, K, 'plain'); }
      for (const z of [-hd * .7, -hd * .3 + 3, hd * .15, hd * .55]) for (const s2 of [-1, 1]) lantern(A, s2 * 5.4, z, 1.1);
      for (const [x, z] of [[-hw + 3, -hd + 3], [hw - 3, -hd + 3], [-hw + 3, hd - 4], [hw - 3, hd - 4]]) { A.cyl(x, .18, z, .3, 2.6, '#4a3524', 'wood', 6); A.cone(x, 2.2, z, 2.7, 3.2, '#e8a8b8', 7); A.cone(x, 3.8, z, 1.8, 2.2, '#f0bccb', 7); }
      break; }
    case 'jp_palace_compound': { /* Pulido 46: palacio imperial Kurita. Recinto de muro blanco con zocalo de piedra y teja gris, foso opcional, puerta principal (mon) hacia la avenida, torii de acceso, sala principal de tejados escalonados, patio de grava rastrillada, ala lateral, jardin con estanque, puente arqueado y casa de te */
      const WL = 29, WT = '#2d5f78', PL = '#efe9d8', CAP = '#2a2630', RED = '#b01820', STB = '#8d8a82', GR = '#d9d3c0', GRL = '#bdb5a0', GOLD = '#c9a64a', WOOD = '#6b4a2a', moat = (Math.abs(Math.round(b.position.x * 7 + b.position.z * 13)) % 2) === 0, gate = 5.6;
      A.box(0, 0, 0, 70, .1, 70, moat ? '#9d9684' : '#cfc7b0', 'floor');
      if (moat) { const mw = 5, mc = WL + 1.6 + mw / 2; A.box(0, 0, -mc, 70, .16, mw, WT, 'plain'); A.box(-mc, 0, 0, mw, .16, 70, WT, 'plain'); A.box(mc, 0, 0, mw, .16, 70, WT, 'plain'); A.box(-(gate + (35 - gate) / 2), 0, mc, 35 - gate, .16, mw, WT, 'plain'); A.box(gate + (35 - gate) / 2, 0, mc, 35 - gate, .16, mw, WT, 'plain');
        A.box(0, 0, mc, gate * 2, .16, mw, WT, 'plain'); A.box(0, .08, mc, 8.6, .3, mw + .8, WOOD, 'wood'); for (const sx of [-1, 1]) A.box(sx * 4.1, .38, mc, .22, .9, mw + .8, RED, 'plain'); }
      A.box(0, .1, 0, WL * 2 - 2, .04, WL * 2 - 2, GR, 'floor');
      const wallBox = (x, z, ww, dd) => { A.box(x, 0, z, ww, 1.4, dd, STB, 'plain'); A.box(x, 1.4, z, ww - .2, 2.3, dd - .2, PL, 'plain'); A.box(x, 3.7, z, ww + .5, .45, dd + .5, CAP, 'plain'); };
      wallBox(0, -WL, WL * 2 + 1.4, 1.4); wallBox(-WL, 0, 1.4, WL * 2); wallBox(WL, 0, 1.4, WL * 2); wallBox(-(gate + (WL - gate) / 2), WL, WL - gate, 1.4); wallBox(gate + (WL - gate) / 2, WL, WL - gate, 1.4);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * WL, z = sz * WL; A.box(x, 0, z, 7.4, 1.6, 7.4, STB, 'plain'); A.box(x, 1.6, z, 5.8, 4.4, 5.8, PL, 'plain'); A.hip(x, 6.0, z, 8.6, 2.6, 8.6, CAP); A.hip(x, 8.4, z, 4.2, 1.4, 4.2, CAP); A.cone(x, 9.8, z, .25, 1.1, GOLD, 5); }
      /* mon: cuatro pilares rojos, viga y tejado doble */
      for (const s2 of [-1, 1]) for (const dz of [-1.5, 1.5]) A.cyl(s2 * (gate - .4), 0, WL + dz, .42, 6.0, RED, 'plain', 8);
      A.box(0, 5.6, WL, gate * 2 + 1.6, .6, 4.4, '#16161a', 'plain'); A.hip(0, 6.2, WL, gate * 2 + 5.6, 2.2, 8.6, CAP); A.box(0, 8.4, WL, gate * 1.6, 1.4, 4.2, PL, 'plain'); A.hip(0, 9.8, WL, gate * 1.6 + 3, 1.7, 6.4, CAP); for (const s2 of [-1, 1]) A.cone(s2 * (gate * .8 + 1), 11.3, WL, .3, 1.5, GOLD, 5);
      /* acceso: camino de losas, torii y linternas hasta la avenida */
      A.box(0, .1, 46, 9, .06, 22, '#a59f8f', 'floor');
      { const px = 5.4, zt = 46; for (const s2 of [-1, 1]) A.cyl(s2 * px, 0, zt, .46, 7.4, RED, 'plain', 10, .4); A.box(0, 6.2, zt, px * 2 + 3.2, .55, 1.0, '#16161a', 'plain'); A.box(0, 5.3, zt, px * 2 + .6, .4, .5, RED, 'plain'); A.box(0, 5.9, zt, .6, .8, .45, RED, 'plain'); }
      for (const z of [40, 51]) for (const s2 of [-1, 1]) lantern(A, s2 * 6.4, z, 1.1);
      /* patio de grava rastrillada (kare-sansui) con rocas y camino procesional */
      for (let i = -9; i <= 9; i++) { if (Math.abs(i) < 2) continue; A.box(i * 2.4, .14, 12, .16, .03, 24, GRL, 'floor'); }
      A.box(0, .14, 14.5, 4.4, .05, 27, '#8f8a7e', 'floor');
      for (const [x, z, sc] of [[-15, 10, 1.1], [11, 16, .9], [18, 7, 1.3], [-8, 20, .8]]) { A.tbox(x, .6 * sc, z, 2.6 * sc, 1.4 * sc, 1.9 * sc, '#6e6a62', .1, x); A.tbox(x + .9 * sc, .35 * sc, z + .5, 1.3 * sc, .8 * sc, 1.1 * sc, '#7c776d', 0, 1); A.cyl(x, .1, z, 2.3 * sc, .08, '#5f7f4b', 'plain', 8); }
      /* sala principal (shinden): plataforma, columnas rojas, veranda y tres tejados escalonados */
      const hz = -8; A.box(0, 0, hz, 36, 1.6, 19, STB, 'plain'); for (let k = 0; k < 4; k++) A.box(0, 0, hz + 9.5 + 1.8 - k * .55, 7, .4 + k * .4, .6, '#a29f96', 'plain');
      A.box(0, 1.6, hz, 28, 5.2, 11, PL, 'plain'); A.box(0, 1.6, hz + 5.6, 29, .3, 2.6, '#7a5a3a', 'wood');
      for (let i = 0; i <= 8; i++) A.cyl(-14 + i * 3.5, 1.9, hz + 6.6, .3, 5.0, RED, 'plain', 8); A.box(0, 6.4, hz + 5.7, 30, .5, .5, '#16161a', 'plain'); A.box(0, 2.2, hz + 5.52, 6.6, 3.8, .2, '#241209', 'plain'); for (const s2 of [-1, 1]) A.box(s2 * 9, 2.6, hz + 5.52, 6, 2.6, .12, '#3a3226', 'plain');
      A.hip(0, 6.8, hz, 38, 3.4, 21.5, CAP); A.box(0, 10.0, hz, 22, 4.2, 9, PL, 'plain'); A.hip(0, 14.2, hz, 27, 3.4, 13.4, CAP); A.hip(0, 17.4, hz, 12, 2.1, 6.2, CAP);
      A.box(0, 19.4, hz, 8, .3, .5, GOLD, 'plain'); for (const s2 of [-1, 1]) { A.cone(s2 * 4.4, 19.3, hz, .35, 2.4, GOLD, 5); A.cone(s2 * 13.4, 17.0, hz, .3, 2.0, GOLD, 5); }
      for (const s2 of [-1, 1]) { const x = s2 * 25; A.box(x, 0, -4, 12, 1.0, 11, STB, 'plain'); A.box(x, 1.0, -4, 10, 3.8, 8.6, PL, 'plain'); A.hip(x, 4.8, -4, 13.4, 2.8, 12, CAP); A.box(s2 * 17.6, 0, -7, 7.6, 3.0, 2.6, '#8a6a4a', 'wood'); A.hip(s2 * 17.6, 3.0, -7, 8.8, 1.2, 4.2, CAP); }
      /* jardin norte: estanque con isla, puente arqueado de madera roja, casa de te, farolas de piedra */
      const px0 = -8, pz0 = -21; A.cyl(px0, .1, pz0, 7.7, .06, '#6e6a62', 'plain', 18); A.cyl(px0, .12, pz0, 7.0, .1, WT, 'plain', 18); A.cyl(px0 + 6, .1, pz0 - 1.4, 4.6, .06, '#6e6a62', 'plain', 14); A.cyl(px0 + 6, .12, pz0 - 1.4, 4.0, .1, WT, 'plain', 14); A.cyl(px0 - 5.5, .1, pz0 + 1.2, 4.2, .06, '#6e6a62', 'plain', 14); A.cyl(px0 - 5.5, .12, pz0 + 1.2, 3.6, .1, WT, 'plain', 14);
      { const n = 7, bx0 = px0 - 7.2, bz = pz0 + .4, Lb = 14.4; for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = .32 + 1.6 * (1 - (2 * t - 1) ** 2); A.box(bx0 + t * Lb, y - .15, bz, Lb / n + .1, .3, 2.6, '#a3141c', 'plain'); } for (const s2 of [-1, 1]) for (let i = 0; i <= n; i++) { const t = i / n, y = .32 + 1.6 * (1 - (2 * t - 1) ** 2); A.box(bx0 + t * Lb, y, bz + s2 * 1.2, .16, .9, .16, '#16161a', 'plain'); } }
      A.cyl(px0 + 2, .1, pz0 - 1, 1.2, .5, '#6e6a62', 'plain', 7); A.cone(px0 + 2, .5, pz0 - 1, 1.6, 2.4, '#2e5a35', 7);
      A.box(20, 0, -21, 8, .6, 8, STB, 'plain'); A.box(20, .6, -21, 5.6, 3.0, 5.6, PL, 'plain'); A.hip(20, 3.6, -21, 9.6, 2.5, 9.6, '#8a7a5a'); A.box(20, .6, -17.4, 2.4, .12, 3, '#8f8a7e', 'floor');
      for (const [x, z] of [[-14.5, -17], [-1.5, -18], [-12, -26], [8, -16]]) lantern(A, x, z, .9);
      const pine = (x, z, sc) => { A.cyl(x, .1, z, .32 * sc, 3.0 * sc, '#4a3524', 'wood', 6); A.cone(x, 1.4 * sc, z, 2.3 * sc, 3.0 * sc, '#2e5a35', 7); A.cone(x, 2.9 * sc, z, 1.7 * sc, 2.5 * sc, '#37663d', 7); A.cone(x, 4.2 * sc, z, 1.05 * sc, 1.9 * sc, '#2e5a35', 7); };
      for (const [x, z, sc] of [[-24, -24, 1.2], [24, -25, 1.1], [-24, 4, 1], [24, 8, 1.1], [-20, 22, .9], [22, 22, .9], [2, -26, 1.1], [-26, -10, 1]]) pine(x, z, sc);
      for (const [x, z, c] of [[-4, -27, '#e8a8b8'], [14, -27, '#d9795a'], [-17, 25, '#e8a8b8'], [17, 25, '#d9795a']]) { A.cyl(x, .1, z, .28, 2.4, '#4a3524', 'wood', 6); A.cone(x, 2.0, z, 2.6, 2.4, c, 7); A.cone(x, 3.6, z, 1.7, 1.8, c, 7); }
      break; }
    default: A.box(0, 0, 0, w, h, d, W(), 'win'); }
}
