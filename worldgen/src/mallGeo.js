/* Centros comerciales ('shopping_mall') y hileras de tiendas ('shop_row') del distrito comercial.
   - buildMall / buildShopRow: parte solida (muros, cristal de plantas altas, marquesinas, aparcamiento) con la API A.box/A.cyl/... de buildingGeo.js.
   - shopfrontPrims: escaparates, puertas, carteles, toldos y neones (primitivas con color de emision) que dibuja commercialLights.js.
   - mallLayout / shopRowLayout: disposicion determinista (solo depende de b.seed y b.dimensions), compartida por ambas partes y por shoppers.js.
   Coordenadas locales: origen en el centro de la base, +z = fachada hacia la calle. */
import { stream } from './rng.js';
import { shopSidesOf } from './frontSides.js';

export const SHOP_COLS = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#3a86ff', '#8338ec', '#ff006e', '#06d6a0', '#fb5607', '#ffbe0b', '#00b4d8', '#c1121f'];
const PANE = ['#ffd9a0', '#ffe6c4', '#ffc9a8', '#ffd0e4', '#d6ebff', '#e4ffd6', '#fff1b0'];
const BRAND = ['#d62828', '#0077b6', '#7b2cbf', '#e85d04', '#118ab2', '#c9184a'];
const WALLS = ['#d9d6cf', '#cfd3d6', '#e2dccd', '#c9cdc4', '#d8c9b4', '#bfc6cf'];
const CARC = ['#c9ccd2', '#1b1d22', '#8a1c1c', '#27406b', '#e6e6e2', '#3d3f44', '#2d5a3d', '#b78a2a'];
export const MOTIFS = 8;

export function mallLayout(b) {
  const { width: w, height: h0, depth: d } = b.dimensions, r = stream(b.seed || 1, 'mall');
  const fh = 5.2, h = Math.max(10.4, h0), floors = h >= 15 ? 3 : 2, db = d * .54, zf = -d / 2 + db, z0 = -d / 2 + db / 2;
  const aw = Math.min(24, w * .27), pz = 6.5, sideX = w * .34, brand = r.pick(BRAND), brand2 = r.pick(SHOP_COLS), wall = r.pick(WALLS), zMain = zf + pz;
  const doors = [{ x: 0, z: zMain, big: true, w: 5 }, { x: -sideX, z: zf, big: true, w: 3.6 }, { x: sideX, z: zf, big: true, w: 3.6 }];
  const fronts = [];
  for (const [a, c] of [[-w / 2 + 2.2, -sideX - 2.4], [-sideX + 2.4, -aw / 2 - .3], [aw / 2 + .3, sideX - 2.4], [sideX + 2.4, w / 2 - 2.2]]) { const len = c - a; if (len < 3) continue; const n = Math.max(1, Math.round(len / 7.5)), sw = len / n;
    for (let i = 0; i < n; i++) fronts.push({ cx: a + (i + .5) * sw, w: sw, col: r.pick(SHOP_COLS), motif: r.int(0, MOTIFS - 1), pane: r.pick(PANE) }); }
  const zl0 = zf + 5, zl1 = d / 2 - 1.2, P = zl1 - zl0, canD = Math.max(3, Math.min(8, zl1 - 2 - zMain));
  const lane = (x) => Math.abs(x) < aw / 2 + 3 || Math.abs(Math.abs(x) - sideX) < 2.8;
  const poles = [-.4, -.2, .2, .4].map((k) => ({ x: k * w, z: zl0 + P * .5 }));
  const stalls = []; /* [x, z, orientacion] plazas */
  const rows = P >= 15.2 ? [zl0 + 2.5, zl1 - 2.5] : P >= 8 ? [zl1 - 2.5] : [];
  for (const zr of rows) for (let x = -w / 2 + 2.2; x < w / 2 - 2; x += 2.7) if (!lane(x)) stalls.push([x, zr, r.chance(.55)]);
  return { w, d, h, fh, floors, db, zf, z0, aw, pz, sideX, brand, brand2, wall, zMain, doors, fronts, zl0, zl1, P, canD, lane, poles, stalls, rows };
}

/* Hilera de tiendas en el lado `side` (0 = frente +z, 1 = +x, 2 = -z, 3 = -x; ver frontSides.js). `w` = largo de esa fachada y `d` = fondo
   perpendicular a ella. En el lado 0 sin esquinas el resultado es el de siempre (mismo stream y mismos reparto y colores). Las tiendas de
   esquina (lado vecino tambien con tiendas) son ~30 % mas anchas y comparten estilo con la del lado contiguo. */
export function shopRowLayout(b, side = 0) {
  const { width: w0, height: h0, depth: d0 } = b.dimensions, odd = side % 2, w = odd ? d0 : w0, d = odd ? w0 : d0, r = stream(b.seed || 1, side ? 'shoprow' + side : 'shoprow'), sides = shopSidesOf(b), nSides = sides.length;
  const cL = nSides > 1 && sides.includes((side + 3) % 4), cR = nSides > 1 && sides.includes((side + 1) % 4);
  const n = Math.max(side ? 2 : 3, Math.min(7, Math.round(w / 6.4))), ws = w / n, floors = h0 >= 9.5 ? 2 : 1, h = Math.max(h0, 6.2), fh = 4.9, shops = [];
  for (let i = 0; i < n; i++) { const col = r.pick(SHOP_COLS); let col2 = r.pick(SHOP_COLS); if (col2 === col) col2 = '#f2f2ee';
    shops.push({ cx: -w / 2 + (i + .5) * ws, w: ws, col, col2, motif: r.int(0, MOTIFS - 1), pane: r.pick(PANE), awn: r.chance(.68), shelves: r.chance(.55), blade: r.chance(.45), door: r.pick([-.26, 0, .26]) * ws, wall: r.pick(WALLS), neon: r.chance(.4) }); }
  const wall = r.pick(WALLS);
  if (cL || cR) { /* esquinas: reparte w con las tiendas de esquina mas anchas */
    const nc = (cL ? 1 : 0) + (cR ? 1 : 0), rest = n - nc, cw = rest > 0 ? Math.min(ws * 1.3, (w - rest * 3) / nc) : w / nc, wr = rest > 0 ? (w - nc * cw) / rest : 0; let x = -w / 2;
    shops.forEach((s, i) => { const corner = (i === 0 && cL) || (i === n - 1 && cR), sw = corner ? cw : wr; s.w = sw; s.cx = x + sw / 2; x += sw; s.door = s.door / ws * sw; if (corner) { const q = stream(b.seed || 1, 'shoprowcorner' + (i === 0 ? (side + 3) % 4 : side)); s.col = q.pick(SHOP_COLS); s.col2 = q.pick(SHOP_COLS); if (s.col2 === s.col) s.col2 = '#f2f2ee'; s.motif = q.int(0, MOTIFS - 1); s.pane = q.pick(PANE); s.awn = true; s.corner = i === 0 ? 'L' : 'R'; } }); }
  return { w, d, h, fh, floors, n, ws, shops, wall, side };
}

/* Fachada comercial de un centro comercial en un lado distinto del frente (1 = +x, 2 = -z, 3 = -x; el 0 es el del aparcamiento y la entrada principal).
   Marco propio del lado: x a lo largo de la pared, +z hacia fuera, z = 0 en el plano del muro; `th` y `ox,oz` lo pasan al marco del edificio
   (giro rotateY(th) y traslacion). Entrada central con marquesina y locales a ambos lados. */
export function mallSideLayout(b, side) {
  const L0 = mallLayout(b), { w, d, db, z0 } = L0, r = stream(b.seed || 1, 'mallside' + side), len = side === 2 ? w * .97 : db, fronts = [], DW = 3.6;
  for (const [a, c] of [[-len / 2 + .8, -DW / 2 - .8], [DW / 2 + .8, len / 2 - .8]]) { const span = c - a; if (span < 3) continue; const n = Math.max(1, Math.round(span / 7.5)), sw = span / n;
    for (let i = 0; i < n; i++) fronts.push({ cx: a + (i + .5) * sw, w: sw, col: r.pick(SHOP_COLS), motif: r.int(0, MOTIFS - 1), pane: r.pick(PANE) }); }
  return { side, len, th: side * Math.PI / 2, ox: side === 2 ? 0 : side === 1 ? w * .485 : -w * .485, oz: side === 2 ? -d / 2 : z0, fronts, door: { x: 0, w: DW }, brand: L0.brand, brand2: L0.brand2, fh: L0.fh };
}

/* Transforma lo que se dibuja en el marco de un lado (giro th alrededor de Y + traslacion ox,oz) a las primitivas P / listas de salida del edificio */
function rotP(P, th, ox = 0, oz = 0) { if (!th && !ox && !oz) return P; const c = Math.cos(th), s = Math.sin(th), R = (x, z) => [x * c + z * s + ox, -x * s + z * c + oz];
  return { box(cx, cy, cz, sx, sy, sz, o = {}) { const [x, z] = R(cx, cz); P.box(x, cy, z, sx, sy, sz, { ...o, ry: (o.ry || 0) + th }); }, disc(cx, cy, cz, r, o = {}) { const [x, z] = R(cx, cz); P.disc(x, cy, z, r, { ...o, ry: (o.ry || 0) + th }); } }; }
function rotOut(out, th, ox = 0, oz = 0) { if (!th && !ox && !oz) return out; const c = Math.cos(th), s = Math.sin(th), R = (x, z) => [x * c + z * s + ox, -x * s + z * c + oz], odd = Math.abs(Math.sin(th)) > .5;
  return { glow: { push: (g) => { const [x, z] = R(g.x, g.z); out.glow.push(odd ? { ...g, x, z, w: g.d, d: g.w } : { ...g, x, z }); } }, halo: { push: (q) => { const [x, z] = R(q[0], q[2]); out.halo.push([x, q[1], z, q[3], q[4]]); } }, pool: { push: (q) => { const [x, z] = R(q.x, q.z); out.pool.push({ ...q, x, z }); } } }; }

/* puertas de comercios en coordenadas locales: {x, z, big}; z = punto justo delante de la puerta */
export function shopVenues(b) {
  if (b.archetype === 'shopping_mall') return mallLayout(b).doors.map((q) => ({ x: q.x, z: q.z + .3, big: true }));
  if (b.archetype === 'shop_row') { const L = shopRowLayout(b); return L.shops.map((s) => ({ x: s.cx + s.door, z: L.d / 2 + .3, big: false })); }
  return [];
}

/* parte solida */
export function buildMall(A, b, pal) {
  const L = mallLayout(b), r = stream(b.seed || 1, 'mallgeo'), { w, d, h, fh, floors, db, zf, z0, aw, pz, sideX, brand, wall, zMain, canD } = L, DK = '#2b2e34', GL = '#5b7690';
  A.l1 = true;
  A.box(0, 0, 0, w, .16, d, '#3b3d42', 'floor');
  A.box(0, .16, z0, w * .97, fh, db, wall, 'plain');
  A.box(0, .16 + fh, z0, w * .975, h - fh, db * .985, GL, 'glass');
  A.box(0, h + .16, z0, w * 1.0, .6, db * 1.01, DK, 'plain');
  A.box(0, .16 + fh - .25, z0 + .1, w * .99, .5, db * 1.01, brand, 'plain');
  /* atrio de cristal con bovedilla y torre del cartel */
  A.box(0, .16, zf + pz / 2, aw, h + 1.4, pz, '#4a6a82', 'glass');
  A.arch(0, h + 1.56, zf + pz / 2, aw, 2.6, pz, '#9fb7c9');
  for (const sx of [-1, 1]) A.box(sx * (aw / 2), .16, zMain - .1, .7, h + 1.8, .7, DK, 'plain');
  A.box(0, h + 1.5, zMain + .1, aw * 1.02, .5, .9, DK, 'plain');
  A.box(0, h + 2.0, zMain - .1, aw * .94, 3.9, .5, DK, 'plain');
  A.l1 = false;
  /* marquesina de entrada */
  A.box(0, fh - .5, zMain + canD / 2, aw + 6, .35, canD, brand, 'plain'); A.box(0, fh - .15, zMain + canD / 2, aw + 6.4, .35, canD + .4, DK, 'plain');
  for (const sx of [-1, 1]) A.cyl(sx * (aw / 2 + 2.4), .16, zMain + canD - .6, .2, fh - .5, '#d8dadd', 'metal', 8);
  /* entradas laterales */
  for (const sx of [-1, 1]) { const x = sx * sideX; A.box(x, fh - .4, zf + 1.4, 7, .3, 2.8, brand, 'plain'); for (const dx of [-3, 3]) A.cyl(x + dx, .16, zf + 2.6, .13, fh - .4, '#d8dadd', 'metal', 6); }
  /* pilares/aletas de la fachada de cristal */
  const nf = Math.floor(w / 4.2); for (let i = 0; i <= nf; i++) { const x = -w / 2 + .6 + i * (w - 1.2) / nf; if (Math.abs(x) < aw / 2 + .8) continue; A.box(x, .16 + fh, zf + .05, .4, h - fh, .45, DK, 'plain'); }
  for (let k = 1; k < floors; k++) A.box(0, .16 + k * fh - .2, z0 + .05, w * .99, .4, db * 1.012, DK, 'plain');
  /* azotea */
  for (let i = 0; i < 5; i++) A.box(r.range(-w * .38, w * .38), h + .76, z0 + r.range(-db * .3, db * .3), r.range(2.5, 5.5), r.range(1.1, 2), r.range(2, 4), r.pick(['#8c8f94', '#a5a8ad', '#6f7378']), 'plain');
  /* aparcamiento: marcas, coches y farolas */
  for (const zr of L.rows) { for (let x = -w / 2 + 1; x <= w / 2 - 1; x += 2.7) if (!L.lane(x + 1.35) || !L.lane(x - 1.35)) A.box(x, .16, zr, .12, .02, 5, '#e8e8e2', 'floor'); }
  for (const [x, zr, up] of L.stalls) if (r.chance(.5)) { const c = r.pick(CARC), zc = zr + (up ? .2 : -.2); A.box(x, .18, zc, 1.8, .7, 4.2, c, 'plain'); A.box(x, .86, zc - .2, 1.55, .55, 2.2, '#1a232c', 'plain'); }
  for (const p of L.poles) A.cyl(p.x, .16, p.z, .13, 7.6, '#33363b', 'plain', 6);
  /* tótem publicitario junto a la calle */
  for (const sx of [-1, 1]) A.box(sx * (w / 2 - 3.2), .16, d / 2 - .9, .7, 9.5, .7, DK, 'plain');
  /* bordillos del solar: jardineras en el frente del edificio */
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) A.box(sx * (aw / 2 + 5 + i * 9) , .16, zf + 3.4, 4.2, .6, 1.2, '#6b6a66', 'plain');
  /* lados con calle distintos del frente: entrada con marquesina y pilastras entre locales */
  for (const side of shopSidesOf(b)) { if (!side) continue; const S = mallSideLayout(b, side), p0 = A.parts.length;
    A.box(0, fh - .4, 1.4, 7.4, .3, 2.8, brand, 'plain'); for (const dx of [-3.4, 3.4]) A.cyl(dx, .16, 2.6, .13, fh - .4, '#d8dadd', 'metal', 6);
    const xs = [...new Set(S.fronts.flatMap((f) => [f.cx - f.w / 2, f.cx + f.w / 2]).map((x) => +x.toFixed(2)))]; for (const x of xs) A.box(x, .16, .12, .4, fh - .2, .4, DK, 'plain');
    for (let i = p0; i < A.parts.length; i++) { A.parts[i].geo.rotateY(S.th); A.parts[i].geo.translate(S.ox, 0, S.oz); } }
}

export function buildShopRow(A, b, pal) {
  const L = shopRowLayout(b), r = stream(b.seed || 1, 'shoprowgeo'), { w, d, h, fh, floors } = L, DK = '#2f3237';
  A.l1 = true;
  A.box(0, 0, 0, w + .4, .2, d + .4, '#8d8a82', 'plain');
  L.shops.forEach((s) => { A.box(s.cx, .2, 0, s.w - .02, fh - .2, d, s.wall, 'plain'); if (floors === 2) A.box(s.cx, fh, 0, s.w - .02, h - fh, d, L.wall, 'win'); else A.box(s.cx, fh, 0, s.w - .02, h - fh, d, s.wall, 'plain'); });
  A.box(0, h, 0, w + .5, .7, d + .5, '#4a4d52', 'plain');
  A.l1 = false;
  rowFace(A, L, 0, r);
  for (let i = 0; i < 2 + Math.floor(w / 14); i++) A.box(r.range(-w * .4, w * .4), h + .7, r.range(-d * .3, d * .3), r.range(1.6, 3.4), r.range(.9, 1.7), r.range(1.4, 2.6), r.pick(['#8c8f94', '#a5a8ad', '#6f7378']), 'plain');
  if (r.chance(.5)) { A.cyl(r.range(-w * .3, w * .3), h + .7, r.range(-d * .2, d * .2), .9, 2.0, '#7d6f62', 'plain', 10); }
  for (const side of shopSidesOf(b)) if (side) rowFace(A, shopRowLayout(b, side), side, stream(b.seed || 1, 'shoprowside' + side)); /* resto de lados con calle: mismo frente de tiendas, girado */
}
/* frente de una hilera (pilares, friso y balcones) en el marco del lado; side != 0: paneles de planta baja por local y giro de las piezas */
function rowFace(A, L, side, r) { const { w, d, h, fh, floors } = L, DK = '#2f3237', p0 = A.parts.length, zf = d / 2;
  if (side) for (const s of L.shops) A.box(s.cx, .2, zf + .02, s.w - .02, fh - .2, .07, s.wall, 'plain');
  A.box(0, fh - .05, zf + .12, w + .1, .4, .5, DK, 'plain');
  for (let i = 0; i <= L.n; i++) A.box(i < L.n ? L.shops[i].cx - L.shops[i].w / 2 : L.shops[L.n - 1].cx + L.shops[L.n - 1].w / 2, .2, zf + .12, .5, fh - .2, .45, DK, 'plain');
  if (floors === 2) for (const s of L.shops) { const k = r.int(0, 2); if (k) A.box(s.cx, fh + 1.0, zf + .55, s.w * .6, .15, 1.1, '#6f7378', 'plain'); if (k === 2) A.box(s.cx, fh + 1.15, zf + 1.1, s.w * .6, .9, .08, '#4a4d52', 'plain'); }
  if (side) for (let i = p0; i < A.parts.length; i++) A.parts[i].geo.rotateY(side * Math.PI / 2); }

/* --- primitivas emisivas: P.box(cx,cy,cz,sx,sy,sz,{c,e,em,d,rx,ry,rz,fk}) (centro), P.disc(cx,cy,cz,r,{...}) --- */
const motif = (P, m, x, y, z, hw, hh, col, e) => { /* motivo geometrico sobre un cartel de semiancho hw y semialto hh, centrado en (x,y,z) */
  const o = { c: col, e, d: .4 }, s = Math.min(hw, hh * 2.2);
  switch (m % MOTIFS) {
    case 0: for (let i = -1; i <= 1; i++) P.box(x + i * s * .5, y, z, s * .22, hh * 1.5, .05, o); break;
    case 1: P.disc(x, y, z, hh * .78, o); break;
    case 2: for (const k of [-1, 1]) P.box(x + k * s * .22, y, z, s * .5, hh * .26, .05, { ...o, rz: k * .62 }); break;
    case 3: P.box(x, y, z, hh * 1.05, hh * 1.05, .05, { ...o, rz: Math.PI / 4 }); break;
    case 4: for (let i = -2; i <= 2; i++) P.disc(x + i * s * .3, y, z, hh * .28, o); break;
    case 5: for (let i = -2; i <= 2; i++) P.box(x + i * s * .22, y + (i % 2 ? .1 : -.1) * hh, z, s * .13, hh * 1.1, .05, { ...o, rz: i % 2 ? .5 : -.5 }); break;
    case 6: P.disc(x, y, z, hh * .85, o); P.disc(x, y, z + .02, hh * .52, { c: '#101216', e: 0 }); P.disc(x, y, z + .04, hh * .26, o); break;
    default: P.box(x, y, z, hh * 1.5, hh * .34, .05, o); P.box(x, y, z, hh * .34, hh * 1.5, .05, o); }
};

export function shopfrontPrims(P, b, pal, out) {
  if (b.archetype === 'shop_row') return shopRowPrims(P, b, out);
  if (b.archetype === 'shopping_mall') return mallPrims(P, b, out);
}
function sign(P, x, y, z, w, h, col, m, e = 1.7, fk = 0) { /* cartel: panel oscuro, marco y motivo luminoso */
  P.box(x, y, z, w, h, .22, { c: '#16181c' }); P.box(x, y, z + .13, w - .16, h - .16, .06, { c: col, e, d: .3, fk });
  motif(P, m, x - w * .24, y, z + .18, w * .2, h * .4, '#ffffff', 2.2);
  for (let i = 0; i < 3; i++) P.box(x + w * .12, y + (i - 1) * h * .24, z + .18, w * (i === 1 ? .42 : .3), h * .1, .05, { c: '#ffffff', e: 1.8, d: .35 });
}
function pane(P, x, y, z, w, h, col, k = 1.25) { P.box(x, y, z, w, h, .06, { c: '#1b2630', em: col, e: k, d: .09 }); }
function doorLeaves(P, x, z, w, h, big) { /* dos hojas de cristal con marco */
  const hw = w / 2; for (const s of [-1, 1]) { P.box(x + s * hw / 2, h / 2 + .1, z + .08, hw - .08, h, .08, { c: '#0e1216', em: '#ffe9c4', e: 1.5, d: .12 }); P.box(x + s * .05, h / 2 + .1, z + .14, .05, .9, .05, { c: '#c0c4ca' }); }
  P.box(x, h + .15, z + .1, w + .3, .22, .22, { c: '#2b2e34' }); for (const s of [-1, 1]) P.box(x + s * (w / 2 + .1), h / 2 + .1, z + .1, .16, h + .1, .2, { c: '#2b2e34' });
  P.box(x, .09, z + .55, w * .9, .02, 1.0, { c: '#e0b878', e: .35, d: .3 }); }

function mallPrims(P, b, out) {
  const L = mallLayout(b), { w, h, fh, zf, aw, zMain, canD, brand, d } = L;
  const y0 = .16;
  /* escaparates de los locales */
  for (const f of L.fronts) { pane(P, f.cx, y0 + 1.95, zf + .06, f.w - .5, 3.4, f.pane, 1.35); const nm = Math.max(1, Math.round(f.w / 2.4)); for (let i = 0; i <= nm; i++) P.box(f.cx - f.w / 2 + .25 + i * (f.w - .5) / nm, y0 + 1.95, zf + .1, .08, 3.4, .1, { c: '#1d2025' });
    sign(P, f.cx, y0 + fh - .55, zf + .15, f.w - .4, 1.1, f.col, f.motif, 1.8); out.glow.push({ x: f.cx, z: zf + 2.2, w: f.w, d: 4.5, col: f.pane }); }
  /* puertas */
  for (const q of L.doors) { doorLeaves(P, q.x, q.z, q.w, 3.3, true); }
  pane(P, 0, y0 + 2.3, zMain - .05, aw - 1.8, 4.2, '#ffe2b0', 1.2); /* frente del atrio */
  /* marquesina: tira de LED inferior y borde */
  P.box(0, fh - .62, zMain + canD - .02, aw + 6, .1, .1, { c: '#ffffff', em: brand, e: 2.4, d: .5 }); P.box(0, fh - .56, zMain + canD / 2, aw + 5, .04, canD - .3, { c: '#ffe9c4', e: 1.3, d: .3 });
  /* cartel del atrio: letrero con logotipo */
  const sy = h + 3.95, sz = zMain + .2; P.box(0, sy, sz, aw * .9, 3.7, .12, { c: brand, e: 1.2, d: .4 }); P.disc(-aw * .26, sy, sz + .1, 1.4, { c: '#ffffff', e: 2.4, d: .5 }); P.disc(-aw * .26, sy, sz + .12, .9, { c: brand, e: 1.0 });
  for (let i = 0; i < 6; i++) P.box(-aw * .02 + i * aw * .085, sy + (i % 2 ? .35 : -.35), sz + .12, aw * .06, 1.05, .05, { c: '#ffffff', e: 2.3, d: .5 });
  P.box(0, sy + 1.95, sz, aw * .94, .14, .2, { c: '#ffffff', e: 2.2, d: .4, fk: 1 }); P.box(0, sy - 1.95, sz, aw * .94, .14, .2, { c: '#ffffff', e: 2.2, d: .4, fk: 1 });
  /* cartel de azotea a lo largo de la fachada */
  P.box(0, h + .95, zf + .35, w * .5, .5, .12, { c: brand, e: 1.4, d: .3 });
  /* fachada de cristal: franjas luminosas por planta */
  for (let k = 1; k < L.floors; k++) P.box(0, y0 + k * fh + 1.9, zf + .08, w * .94, 2.6, .05, { c: '#1b2630', em: '#cfe3ff', e: .55, d: .05 });
  /* totem publicitario */
  for (const sx of [-1, 1]) { const x = sx * (w / 2 - 3.2), z = d / 2 - .9 + .45; sign(P, x, 9.6, z, 2.6, 2.4, brand, 2 + sx, 1.9, 1); sign(P, x, 7.2, z, 2.6, 2.4, L.brand2, 3 + sx, 1.8); sign(P, x, 4.8, z, 2.6, 2.4, SHOP_COLS[(b.seed || 0) % 12], 5, 1.8); out.halo.push([x, 9.6, z + .5, 1.2, brand]); }
  /* farolas del aparcamiento: cabeza luminosa */
  for (const p of L.poles) { P.box(p.x, 7.7, p.z, 1.4, .18, .5, { c: '#d6e8ff', e: 3, d: 0 }); out.halo.push([p.x, 7.5, p.z, 1.2]); out.pool.push({ x: p.x, z: p.z, r: 14, col: '#cfe3ff', k: .4 }); }
  /* focos de entrada */
  out.halo.push([0, h + 4, zMain + .5, 2.4, brand]); out.halo.push([-aw / 2 - 1, fh - 1, zMain + canD, 1]); out.halo.push([aw / 2 + 1, fh - 1, zMain + canD, 1]);
  out.pool.push({ x: 0, z: zMain + canD * .6, r: 12, col: brand, k: .4 });
  for (const q of L.doors) if (q.z === zf) out.pool.push({ x: q.x, z: zf + 3, r: 8, col: '#ffe0a8', k: .36 });
  /* lados con calle distintos del frente: locales, entrada con puertas y cartel */
  for (const side of shopSidesOf(b)) { if (!side) continue; const S = mallSideLayout(b, side), P2 = rotP(P, S.th, S.ox, S.oz), o2 = rotOut(out, S.th, S.ox, S.oz);
    for (const f of S.fronts) { pane(P2, f.cx, y0 + 1.95, .06, f.w - .5, 3.4, f.pane, 1.35); const nm = Math.max(1, Math.round(f.w / 2.4)); for (let i = 0; i <= nm; i++) P2.box(f.cx - f.w / 2 + .25 + i * (f.w - .5) / nm, y0 + 1.95, .1, .08, 3.4, .1, { c: '#1d2025' });
      sign(P2, f.cx, y0 + fh - .55, .15, f.w - .4, 1.1, f.col, f.motif, 1.8); o2.glow.push({ x: f.cx, z: 2.2, w: f.w, d: 4.5, col: f.pane }); }
    doorLeaves(P2, 0, 0, S.door.w, 3.3, true); sign(P2, 0, y0 + fh + 1.1, .3, 7, 1.4, brand, 2 + side, 1.9); P2.box(0, fh - .62, 2.78, 7.4, .1, .1, { c: '#ffffff', em: brand, e: 2.4, d: .5 });
    o2.pool.push({ x: 0, z: 3, r: 8, col: '#ffe0a8', k: .36 }); o2.halo.push([0, fh + 1.1, .9, 1.1, brand]); }
}

function shopRowPrims(P, b, out) {
  for (const side of shopSidesOf(b)) { const th = side * Math.PI / 2; rowPrims(rotP(P, th), Object.assign(shopRowLayout(b, side), { skip: b.venueSlots && b.venueSlots[side] }), stream(b.seed || 1, side ? 'shoprowprims' + side : 'shoprowprims'), rotOut(out, th)); }
}
function rowPrims(P, L, r, out) {
  const { w, d, fh } = L, zf = d / 2;
  L.shops.forEach((s, i) => { if (L.skip && L.skip.includes(i)) return; /* Pulido 54: este local lo dibuja venueGeo.js */
    const ws = s.w, gw = ws - 1.0, dx = s.door, doorW = 2.0, y0 = .2;
    pane(P, s.cx, y0 + 1.75, zf + .22, gw, 3.0, s.pane, 1.25);
    for (let k = 0; k <= 2; k++) P.box(s.cx - gw / 2 + k * gw / 2, y0 + 1.75, zf + .28, .09, 3.0, .08, { c: '#1d2025' });
    P.box(s.cx, y0 + .3, zf + .28, gw, .5, .06, { c: '#262a30' });
    /* puerta doble (hueco recortado visualmente por el marco; el cristal de la puerta es mas luminoso) */
    doorLeaves(P, s.cx + dx, zf + .15, doorW, 2.7, false);
    /* interior: estanterias con mercancia o un gran cartel */
    if (s.shelves) { for (let q = 0; q < 3; q++) { const sy = y0 + .9 + q * .8; P.box(s.cx - gw * .2, sy, zf + .34, gw * .5, .05, .26, { c: '#5a4630' }); for (let m = 0; m < 4; m++) P.box(s.cx - gw * .2 - gw * .2 + m * gw * .13, sy + .15, zf + .36, .2 + (m % 2) * .08, .26, .18, { c: r.pick(SHOP_COLS), e: .5, d: .2 }); } }
    else P.box(s.cx - gw * .22, y0 + 1.9, zf + .34, gw * .42, 1.6, .04, { c: s.col2, e: 1.1, d: .25 });
    /* cartel principal */
    sign(P, s.cx, fh - .75, zf + .3, ws - .5, 1.25, s.col, s.motif, 1.9, s.neon ? 1 : 0);
    if (s.neon) P.box(s.cx, fh + .05, zf + .38, ws - .5, .08, .08, { c: '#ffffff', em: s.col2, e: 2.6, d: 0, fk: 1 });
    /* toldo a rayas */
    if (s.awn) { const ns = 6, sw = gw / ns; for (let k = 0; k < ns; k++) P.box(s.cx - gw / 2 + (k + .5) * sw, y0 + 3.3, zf + 1.05, sw, .07, 1.9, { c: k % 2 ? s.col2 : '#f4f0e6', rx: .32 }); P.box(s.cx, y0 + 2.86, zf + 1.92, gw, .32, .06, { c: s.col2 }); }
    /* rotulo de bandera */
    if (s.blade) { const bx = s.cx + (i % 2 ? ws / 2 - .1 : -ws / 2 + .1); P.box(bx, y0 + 3.9, zf + .75, .12, .12, 1.1, { c: '#2b2e34' }); P.box(bx, y0 + 3.4, zf + 1.1, .22, 1.5, .9, { c: '#16181c' }); P.box(bx, y0 + 3.4, zf + 1.1, .26, 1.3, .7, { c: s.col, e: 1.9, d: .3 }); }
    out.glow.push({ x: s.cx, z: zf + 2.4, w: ws, d: 4.2, col: s.pane }); out.halo.push([s.cx, fh - .75, zf + 1.0, .9, s.col]); });
  out.pool.push({ x: 0, z: zf + 3, r: Math.max(w * .55, 10), col: '#ffe0b0', k: .36 });
}
