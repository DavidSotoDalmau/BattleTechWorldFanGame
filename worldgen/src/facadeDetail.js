/* Pulido 67: detalle urbano a escala humana en fachadas y azoteas (solo PC; el movil no lo usa).
   Aires acondicionados con rejilla, balcones con barandilla, canalones, tuberias, cajas de contadores, depositos
   y casetas en azotea. Devuelve partes {geo, kind, l1} en coordenadas locales del edificio (como buildParts). */
import { mk } from './buildingGeo.js';
import { stream } from './rng.js';

const GABLED = new Set(['euro_historic', 'georgian_house', 'med_house', 'renaissance', 'alpine_chalet']);
const FLAT = new Set(['jp_apartment', 'euro_block', 'med_block', 'modern_residential', 'cn_tower_block', 'fut_apartment']);
const INDUSTRIAL = new Set(['factory', 'warehouse', 'heavy_industrial_complex', 'port_crane_shed', 'mech_factory']);
const BALCONY = new Set(['jp_apartment', 'euro_block', 'med_block', 'modern_residential', 'euro_historic', 'renaissance', 'georgian_house']);
export const FACADE_ARCHETYPES = new Set([...GABLED, ...FLAT, ...INDUSTRIAL]);

const FACE = [{ th: 0, n: [0, 1] }, { th: Math.PI, n: [0, -1] }, { th: Math.PI / 2, n: [1, 0] }, { th: -Math.PI / 2, n: [-1, 0] }];

/* Rejilla de ventanas REAL: uvWall pone max(2, round(L/4)) ventanas por cara y max(2, round(H/3.6)) filas; la textura
   (winTex) coloca la ventana en x .20..79 % y y 25..83 % de cada celda (desde abajo). Todo se coloca sobre esa rejilla. */
const WIN = { x0: 26 / 128, x1: 102 / 128, y0: .25, y1: .83 };
export function facadeParts(b) {
  const { width: w, height: h, depth: d } = b.dimensions, arc = b.archetype; if (h < 5 || w < 6 || d < 6) return [];
  const r = stream(b.seed || 1, 'facade'), A = mk({ seed: (b.seed || 1) ^ 0x51ed }), gabled = GABLED.has(arc), ind = INDUSTRIAL.has(arc);
  const hb = gabled ? h * .72 : h, tall = h > 45, nRows = Math.max(2, Math.round(hb / 3.6)), ch = hb / nRows, minRow = gabled ? 1 : 2;
  const pt = (face, u, out) => { const F = FACE[face], half = face < 2 ? d / 2 : w / 2, t = [Math.cos(F.th), -Math.sin(F.th)]; return [t[0] * u + F.n[0] * (half + out), t[1] * u + F.n[1] * (half + out), F.th]; };
  const len = (face) => (face < 2 ? w : d);
  const nCols = (face) => Math.max(2, Math.round(len(face) / 4));
  const cx = (face, i) => { const L = len(face), c = L / nCols(face); return -L / 2 + (i + .5) * c; };
  const used = new Set(); const take = (face, i, j) => { const k = face + ':' + i + ':' + j; if (used.has(k)) return false; used.add(k); return true; };
  if (!ind && !tall) {
    /* --- balcones: una puerta-ventana por celda, la losa a nivel del suelo de la fila y la barandilla delante --- */
    if (BALCONY.has(arc)) {
      const per = Math.max(0, Math.round(w * hb / 100));
      for (let n = 0; n < per; n++) { const face = r.chance(.8) ? 0 : r.int(0, 3), i = r.int(0, nCols(face) - 1), j = r.int(minRow, nRows - 1); if (j < minRow || !take(face, i, j)) continue;
        const L = len(face), cw = L / nCols(face), bw = Math.min(cw - .5, 2.6), u = cx(face, i), y = j * ch + .02, rc = r.pick(['#2e3338', '#3a3d41', '#4a3a2e']), cc = r.pick(['#9d9a92', '#8e8b84', '#a8a39a']);
        const [x, z, th] = pt(face, u, .5); A.box(x, y, z, bw, .13, 1.0, cc, 'plain', th);
        /* Pulido 72: en el balcon la ventana es una puerta-balconera: hojas de vidrio hasta el suelo, marco, travesano, panel inferior y tirador */
        { const dw = (WIN.x1 - WIN.x0) * cw + .12, dh = WIN.y1 * ch - .02, fr = r.pick(['#d8d6d0', '#4a3a2e', '#2e3338']), gl = r.pick(['#1b2733', '#202c38', '#18222c']), [dx, dz] = pt(face, u, .035);
          A.box(dx, y + .11, dz, dw, dh - .11, .05, gl, 'plain', th); A.box(dx, y + .11, dz, dw, .8, .07, fr, 'plain', th);
          for (const sx of [-1, 1]) { const [ex, ez] = pt(face, u + sx * (dw / 2 - .04), .05); A.box(ex, y + .11, ez, .08, dh - .11, .08, fr, 'plain', th); }
          const [mx, mz] = pt(face, u, .06); A.box(mx, y + .11, mz, .07, dh - .11, .08, fr, 'plain', th); const [tx, tz] = pt(face, u, .06); A.box(tx, y + dh - .1, tz, dw, .1, .08, fr, 'plain', th); A.box(tx, y + 1.45, tz, dw, .05, .07, fr, 'plain', th);
          for (const sx of [-1, 1]) { const [hx, hz] = pt(face, u + sx * .13, .12); A.box(hx, y + 1.0, hz, .025, .16, .03, '#c9c9c4', 'plain', th); } }
        const [fx, fz] = pt(face, u, .97); A.box(fx, y + 1.0, fz, bw, .05, .05, rc, 'plain', th); A.box(fx, y + .16, fz, bw, .035, .03, rc, 'plain', th);
        for (const s of [-1, 1]) { const [sx, sz] = pt(face, u + s * (bw / 2 - .02), .5); A.box(sx, y + 1.0, sz, .05, .05, 1.0, rc, 'plain', th); A.box(sx, y + .13, sz, .03, .87, .03, rc, 'plain', th); }
        const nb = Math.max(4, Math.round(bw / .12)); for (let k = 0; k <= nb; k++) { const [bx, bz] = pt(face, u - bw / 2 + .02 + (bw - .04) * k / nb, .97); A.box(bx, y + .13, bz, .022, .87, .022, rc, 'plain', th); }
        if (r.chance(.5)) { const [px, pz] = pt(face, u + r.pick([-.6, .6]), .55); A.cyl(px, y + .13, pz, .2, .28, '#6a4b3a', 'plain', 8); A.cyl(px, y + .41, pz, .19, .34, r.pick(['#4f7a3d', '#5d8744', '#3f6b36']), 'plain', 7, .08); } }
    }
    /* --- aires acondicionados: bajo el alfeizar de una ventana, centrados en su ancho, con soporte y tuberia --- */
    const nAC = Math.min(12, Math.max(1, Math.round((w + d) * hb / 120)));
    for (let n = 0; n < nAC; n++) { const face = r.int(0, 3), i = r.int(0, nCols(face) - 1), j = r.int(minRow, nRows - 1); if (j < minRow || used.has(face + ':' + i + ':' + j) || !take(face, i, j)) continue;
      const u = cx(face, i) + r.pick([-.55, .55]), sill = j * ch + WIN.y0 * ch, y = sill - .62; if (y < j * ch + .05) continue;
      const [x, z, th] = pt(face, u, .24); A.box(x, y, z, .8, .5, .42, r.pick(['#d9dcd8', '#cfd2d0', '#e2e2dc']), 'plain', th);
      const [gx, gz] = pt(face, u, .46); A.box(gx, y + .05, gz, .52, .4, .02, '#26292d', 'plain', th);
      for (const s of [-.3, .3]) { const [bx, bz] = pt(face, u + s, .12); A.box(bx, y - .06, bz, .05, .06, .24, '#4a4d52', 'plain', th); }
      const [px, pz] = pt(face, u + .35, .04); A.cyl(px, y - .9, pz, .017, .9, '#c9c9c4', 'plain', 5); }
  }
  /* --- canalones en las esquinas --- */
  if (!tall && !ind) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { if (!r.chance(.4)) continue; A.cyl(sx * (w / 2 + .07), 0, sz * (d / 2 + .07), .055, hb - .3, '#3b3f44', 'plain', 6); A.box(sx * (w / 2 + .07), 0, sz * (d / 2 + .07), .15, .22, .15, '#2b2e32', 'plain'); }
  /* --- contadores y tuberia de gas en las caras laterales o traseras, entre ventanas de planta baja (casas) --- */
  if (gabled) { const face = r.pick([1, 2, 3]), L = len(face), nc = nCols(face), k = r.int(1, nc - 1), u = -L / 2 + k * (L / nc);
    const [x, z, th] = pt(face, u - .35, .08); A.box(x, .55, z, .5, .6, .16, '#5a5f63', 'plain', th); const [gx, gz] = pt(face, u + .25, .05); A.cyl(gx, 0, gz, .03, Math.min(hb - .5, 3.2), '#c3a02e', 'plain', 5); }
  /* --- azotea industrial: casetas, depositos y chimeneas --- */
  if (ind) { const n = r.int(2, 5), iw = w / 2 - 1.6, id = d / 2 - 1.6; if (iw > 1 && id > 1) for (let i = 0; i < n; i++) { const x = (r.next() * 2 - 1) * iw, z = (r.next() * 2 - 1) * id, k = r.int(0, 2);
    if (k === 0) A.box(x, hb, z, r.range(1.4, 2.4), 1.1, 1.3, '#a9aaa6', 'plain', r.pick([0, Math.PI / 2]));
    else if (k === 1) { A.cyl(x, hb, z, .9, 1.6, '#8a8e91', 'plain', 10); A.cyl(x, hb + 1.6, z, .92, .08, '#5b5f62', 'plain', 10); }
    else { A.cyl(x, hb, z, .45, 4.5, '#6c6f72', 'plain', 8); A.cyl(x, hb + 4.5, z, .6, .15, '#4a4d50', 'plain', 8); } } }
  /* --- Pulido 71: relieve arquitectonico (zocalo, cornisa, impostas, alfeizares y dinteles salientes, esquinas); flujo de azar propio para no mover lo anterior --- */
  if (!ind) {
    const q = stream(b.seed || 1, 'facade2'), stone = q.pick(['#c9c2b4', '#b9b3a6', '#d2ccbe', '#a9a396']), dark = q.pick(['#7a756c', '#6c675f', '#85807a']), hist = gabled || arc === 'euro_block' || arc === 'med_block' || arc === 'renaissance';
    /* zocalo: banda oscura de piedra al pie de las 4 caras */
    for (const [fw, fd, fx, fz] of [[w + .16, .1, 0, d / 2 + .02], [w + .16, .1, 0, -d / 2 - .02], [.1, d + .16, w / 2 + .02, 0], [.1, d + .16, -w / 2 - .02, 0]]) A.box(fx, 0, fz, fw, .7, fd, dark, 'plain', 0);
    if (!gabled && !tall) {
      /* cornisa y pretil en la cabeza del muro */
      for (const [fw, fd, fx, fz] of [[w + .5, .34, 0, d / 2 + .1], [w + .5, .34, 0, -d / 2 - .1], [.34, d + .5, w / 2 + .1, 0], [.34, d + .5, -w / 2 - .1, 0]]) { A.box(fx, hb - .3, fz, fw, .3, fd, stone, 'plain', 0); A.box(fx * 1.0, hb - .42, fz * 1.0, fw - .08, .12, fd - .08, dark, 'plain', 0); }
      /* impostas entre plantas (solo edificios historicos o de bloque) */
      if (hist) for (let j = 1; j < nRows; j++) for (const [fw, fd, fx, fz] of [[w + .12, .1, 0, d / 2 + .02], [w + .12, .1, 0, -d / 2 - .02], [.1, d + .12, w / 2 + .02, 0], [.1, d + .12, -w / 2 - .02, 0]]) A.box(fx, j * ch - .08, fz, fw, .16, fd, stone, 'plain', 0);
    }
    /* alfeizares (todas las plantas altas) y dinteles (edificios historicos) sobre la rejilla real de ventanas */
    if (!tall) for (let face = 0; face < 4; face++) { const L = len(face), nc = nCols(face), c = L / nc, ww = (WIN.x1 - WIN.x0) * c;
      for (let j = Math.max(1, minRow - 1); j < nRows; j++) for (let i = 0; i < nc; i++) { const u = cx(face, i) + ((WIN.x0 + WIN.x1) / 2 - .5) * c, [x, z, th] = pt(face, u, .08);
        A.box(x, j * ch + WIN.y0 * ch - .09, z, ww + .22, .09, .2, stone, 'plain', th);
        if (hist) { const [lx, lz] = pt(face, u, .05); A.box(lx, j * ch + WIN.y1 * ch, lz, ww + .24, .14, .14, stone, 'plain', th); } } }
    /* esquinas: pilastras / sillares en los cantos (edificios historicos) */
    if (hist && !tall) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { A.box(sx * (w / 2 + .02), 0, sz * (d / 2 + .02), .42, hb, .42, stone, 'plain', 0); }
  }
  return A.parts;
}
