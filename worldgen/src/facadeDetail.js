/* Pulido 67: detalle urbano a escala humana en fachadas y azoteas (solo PC; el movil no lo usa).
   Aires acondicionados con rejilla, balcones con barandilla, canalones, tuberias, cajas de contadores, depositos
   y casetas en azotea. Devuelve partes {geo, kind, l1} en coordenadas locales del edificio (como buildParts). */
import { mk } from './buildingGeo.js';
import { stream } from './rng.js';

const GABLED = new Set(['euro_historic', 'georgian_house', 'med_house', 'renaissance', 'arcade_row', 'alpine_chalet']);
const FLAT = new Set(['jp_apartment', 'euro_block', 'med_block', 'modern_residential', 'cn_tower_block', 'fut_apartment', 'baroque_block', 'shop_row', 'commercial_exchange', 'venue']);
const INDUSTRIAL = new Set(['factory', 'warehouse', 'heavy_industrial_complex', 'port_crane_shed', 'mech_factory']);
const BALCONY = new Set(['jp_apartment', 'euro_block', 'med_block', 'modern_residential', 'baroque_block', 'cn_tower_block', 'euro_historic', 'renaissance', 'georgian_house']);
export const FACADE_ARCHETYPES = new Set([...GABLED, ...FLAT, ...INDUSTRIAL]);

const FACE = [{ th: 0, n: [0, 1] }, { th: Math.PI, n: [0, -1] }, { th: Math.PI / 2, n: [1, 0] }, { th: -Math.PI / 2, n: [-1, 0] }];

export function facadeParts(b) {
  const { width: w, height: h, depth: d } = b.dimensions, arc = b.archetype; if (h < 5 || w < 6 || d < 6) return [];
  const r = stream(b.seed || 1, 'facade'), A = mk({ seed: (b.seed || 1) ^ 0x51ed }), gabled = GABLED.has(arc), ind = INDUSTRIAL.has(arc);
  const hb = gabled ? h * .72 : h, minRow = gabled ? 1 : 2, fh = ind ? 6 : 3.3, tall = h > 45;
  /* punto sobre una fachada: u metros a lo largo, `out` metros hacia fuera */
  const pt = (face, u, out) => { const F = FACE[face], half = face < 2 ? d / 2 : w / 2, t = [Math.cos(F.th), -Math.sin(F.th)]; return [t[0] * u + F.n[0] * (half + out), t[1] * u + F.n[1] * (half + out), F.th]; };
  const len = (face) => (face < 2 ? w : d);
  const used = new Set();
  const slot = (face, col, row) => { const k = face + ':' + col + ':' + row; if (used.has(k)) return false; used.add(k); return true; };
  /* --- aires acondicionados (residencial y comercial) --- */
  if (!ind && !tall) {
    const nAC = Math.min(14, Math.max(1, Math.round((w + d) * hb / 150)));
    for (let i = 0; i < nAC; i++) { const face = r.int(0, 3), L = len(face), cols = Math.max(1, Math.floor((L - 2) / 4)), col = r.int(0, cols - 1), rows = Math.floor((hb - 3.4) / fh); if (rows < minRow) break; const row = r.int(minRow, Math.max(minRow, rows)), u = -L / 2 + 1.2 + col * 4 + (L - 2.4 - (cols - 1) * 4) / 2 + r.pick([-1.35, 1.35]);
      if (!slot(face, col, row) || Math.abs(u) > L / 2 - .5) continue; const y = row * fh + .35, [x, z, th] = pt(face, u, .21);
      A.box(x, y, z, .78, .52, .42, r.pick(['#d9dcd8', '#cfd2d0', '#e2e2dc']), 'plain', th); const [gx, gz] = pt(face, u, .43); A.box(gx, y + .06, gz, .5, .4, .02, '#26292d', 'plain', th);
      /* tuberia de refrigerante hacia abajo */ const [px, pz] = pt(face, u + .32, .05); A.cyl(px, Math.max(.4, y - 1.2), pz, .018, 1.2, '#c9c9c4', 'plain', 5); }
  }
  /* --- balcones --- */
  if (BALCONY.has(arc) && !tall) {
    const nB = Math.min(10, Math.max(0, Math.round(w * hb / 110)));
    for (let i = 0; i < nB; i++) { const face = r.chance(.8) ? 0 : r.int(0, 3), L = len(face), cols = Math.max(1, Math.floor((L - 2) / 4)), col = r.int(0, cols - 1), rows = Math.floor((hb - 3.4) / fh); if (rows < minRow) break; const row = r.int(minRow, Math.max(minRow, rows)), u = -L / 2 + 1 + col * 4 + (L - 2 - (cols - 1) * 4) / 2;
      if (!slot(face, col, row) || !slot(face, col, row + 100)) continue; const y = row * fh - .02, [x, z, th] = pt(face, u, .55), c = r.pick(['#9d9a92', '#8e8b84', '#a8a39a']);
      A.box(x, y, z, 2.5, .14, 1.1, c, 'plain', th); const rc = r.pick(['#2e3338', '#3a3d41', '#4a3a2e']);
      const [fx, fz] = pt(face, u, 1.07); A.box(fx, y + 1.1, fz, 2.5, .05, .06, rc, 'plain', th); A.box(fx, y + .2, fz, 2.5, .04, .03, rc, 'plain', th); for (const s of [-1.23, 1.23]) { const [sx, sz] = pt(face, u + s, .55); A.box(sx, y + 1.1, sz, .06, .05, 1.0, rc, 'plain', th); A.box(sx, y + .14, sz, .04, 1.0, .04, rc, 'plain', th); A.box(sx, y + .2, sz, .03, .04, 1.0, rc, 'plain', th); }
      for (let k = 0; k < 9; k++) { const [bx, bz] = pt(face, u - 1.2 + k * .3, 1.07); A.box(bx, y + .14, bz, .025, 1.0, .025, rc, 'plain', th); }
      if (r.chance(.5)) { const [px, pz] = pt(face, u + r.pick([-.7, .7]), .6); A.cyl(px, y + .14, pz, .22, .3, '#6a4b3a', 'plain', 8); A.cyl(px, y + .44, pz, .2, .38, r.pick(['#4f7a3d', '#5d8744', '#3f6b36']), 'plain', 7, .09); } }
  }
  /* --- canalones en las esquinas --- */
  if (!tall && !ind) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (!r.chance(.38)) continue; A.cyl(sx * (w / 2 + .07), 0, sz * (d / 2 - .5), .055, hb - .3, '#3b3f44', 'plain', 6); A.box(sx * (w / 2 + .07), 0, sz * (d / 2 - .5), .14, .22, .14, '#2b2e32', 'plain'); }
  /* --- tuberias de gas y cajas de contadores en planta baja --- */
  if (!ind) { const face = r.chance(.7) ? 0 : 1, L = len(face), u0 = (r.next() - .5) * (L - 4), [x, z, th] = pt(face, u0, .08);
    A.box(x, .7, z, .5, .6, .16, '#5a5f63', 'plain', th); const [x2, z2, th2] = pt(face, u0 + 1.4, .08); A.box(x2, .5, z2, .35, .5, .14, '#4a4e52', 'plain', th2);
    if (r.chance(.5)) { const [gx, gz] = pt(face, u0 + .9, .06); A.cyl(gx, .2, gz, .03, 2.6, '#c3a02e', 'plain', 5); } }
  /* --- azotea: casetas, climatizacion y deposito --- */
  if (!tall && !gabled) { const n = ind ? r.int(2, 5) : r.int(1, 4), iw = w / 2 - 1.6, id = d / 2 - 1.6; if (iw > 1 && id > 1) for (let i = 0; i < n; i++) { const x = (r.next() * 2 - 1) * iw, z = (r.next() * 2 - 1) * id, k = r.int(0, 3);
    if (k === 0) A.box(x, hb, z, r.range ? r.range(1.2, 2.2) : 1.6, 1.1, 1.2, '#a9aaa6', 'plain', r.pick([0, Math.PI / 2]));
    else if (k === 1) { A.cyl(x, hb, z, .9, 1.6, '#8a8e91', 'plain', 10); A.cyl(x, hb + 1.6, z, .92, .08, '#5b5f62', 'plain', 10); }
    else if (k === 2) { A.box(x, hb, z, 2, .8, 1, '#c8cac6', 'plain'); A.box(x - .4, hb + .8, z, .7, .06, .7, '#222527', 'plain'); A.box(x + .4, hb + .8, z, .7, .06, .7, '#222527', 'plain'); }
    else { A.cyl(x, hb, z, .45, ind ? 4.5 : 2.6, '#6c6f72', 'plain', 8); A.cyl(x, hb + (ind ? 4.5 : 2.6), z, .6, .15, '#4a4d50', 'plain', 8); } } }
  return A.parts;
}
