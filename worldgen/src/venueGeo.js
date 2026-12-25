/* Geometria de los locales de ocio (Pulido 54).
   - venuePrims(P, v, out): fachada y detalles EMISIVOS/coloreados con las primitivas de commercialLights.js (P.box / P.disc).
     Marco del local: x a lo largo del muro, +z hacia la calle (z = 0 es el plano del muro), y desde la base. Maximo ~50 cajas (<= 600 tris).
   - buildVenueBuilding(A, b, pal): parte solida de los locales en edificio propio (archetype 'venue') con la API A.box/cyl/hip/gable...
   - FURN: plantillas del mobiliario (cajas/cilindros) que fusiona venueMesh.js; los triangulos de cada pieza estan en venues.js (FURN_TRIS). */
import { stream } from './rng.js';
import { IDENTITY_NODOOR } from './identityGeo.js';

IDENTITY_NODOOR.push('venue'); /* la fachada del local trae su propia puerta a nivel de calle: sin embocadura generica ni camino de losas */

const ACC = ['#c0392b', '#2a9d8f', '#e9a23b', '#3a6ea5', '#7b4b94', '#b8323b'], CREAM = '#f1ead8', DK = '#1d2025', WARM = '#ffd9a0';
const pane = (P, x, y, w, h, col, k = 1.2) => { P.box(x, y + h / 2, .07, w, h, .08, { c: '#1b2630', em: col, e: k, d: .1 }); P.box(x, y + h / 2, .12, .07, h, .05, { c: DK }); };
const door = (P, x, w, h, col = '#0e1216', em = WARM, k = 1.1) => { P.box(x, h / 2 + .2, .1, w, h, .09, { c: col, em, e: k, d: .12 }); for (const s of [-1, 1]) P.box(x + s * (w / 2 + .1), h / 2 + .2, .12, .14, h + .1, .14, { c: DK }); P.box(x, h + .27, .13, w + .4, .16, .16, { c: DK }); P.box(x, .09, .6, w * .9, .03, 1.0, { c: '#d9b878', e: .25, d: .3 }); };
const awning = (P, x, w, y, depth, c1, c2, n = 6) => { const sw = w / n; for (let k = 0; k < n; k++) P.box(x - w / 2 + (k + .5) * sw, y, depth / 2 + .1, sw, .07, depth, { c: k % 2 ? c2 : c1, rx: .3 }); P.box(x, y - depth * .3, depth + .1, w, .3, .06, { c: c1 }); };
const lantern = (P, x, y, z, col, s = .4, out, k = 2.4) => { P.box(x, y, z, s * .8, s, s * .8, { c: col, e: k, d: .55 }); if (out) out.halo.push([x, y, z, 1.0, col]); };
const bulbs = (P, x0, x1, y, z, out, n = 6) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n; P.box(x, y - Math.sin((i + .5) / n * Math.PI) * -.1 - .12, z, .12, .12, .12, { c: WARM, e: 2.6, d: .5 }); } out.halo.push([(x0 + x1) / 2, y, z, 1.6, WARM]); };
const rail = (P, x0, x1, z, h = .9, c = '#2b2e34') => { P.box((x0 + x1) / 2, h, z, x1 - x0, .06, .06, { c }); };
const neon = (P, x, y, z, w, h, col, fk = 1) => P.box(x, y, z, w, h, .06, { c: '#ffffff', em: col, e: 2.8, d: 0, fk });

const FACADE = {
  cafe(P, v, out, r) { const w = v.w, ac = r.pick(ACC), c2 = CREAM, dx = v.door; pane(P, -w / 2 + 1.2 + (dx > 0 ? 0 : 1.6), .7, 1.8, 2.5, '#ffe4b0'); pane(P, w / 2 - 1.2 - (dx < 0 ? 0 : 1.6), .7, 1.8, 2.5, '#ffe4b0'); door(P, dx, 1.5, 2.5);
    awning(P, 0, w - .8, 3.35, 1.8, ac, c2); P.box(-dx * .5 + (dx > 0 ? -1 : 1) * 1.4, .7, 1.2, .7, .02, .9, { c: '#2a2a2a' }); P.box(-w * .3 * Math.sign(dx || 1), .75, 1.15, .75, 1.0, .06, { c: '#101a14', e: .35, d: .5 }); /* pizarra */
    P.box(-w * .3 * Math.sign(dx || 1) - .3, .45, 1.15, .06, .9, .06, { c: '#3a2a1a' }); P.box(-w * .3 * Math.sign(dx || 1) + .3, .45, 1.15, .06, .9, .06, { c: '#3a2a1a' }); P.box(w * .34, .3, .55, 1.0, .5, .4, { c: '#5a3a22' }); P.box(w * .34, .6, .55, .9, .3, .32, { c: '#3d7a3a' });
    out.halo.push([dx, 3.0, 1, 1.4, WARM]); out.pool.push({ x: 0, z: 2, r: Math.max(5, w * .8), col: '#ffd9a0', k: .3 }); },
  restaurant(P, v, out, r) { const w = v.w, ac = r.pick(['#7a1b1b', '#1d4a2f', '#1f2f5a']), dx = v.door; for (const s of [-1, 1]) pane(P, s * (w / 2 - 1.3 - (s * dx > 0 ? 1.4 : 0)), .7, 1.9, 2.4, '#ffd0a0'); door(P, dx, 1.7, 2.6);
    awning(P, 0, w - .6, 3.4, 1.9, ac, CREAM); for (const s of [-1, 1]) P.box(s * (w / 2 - 1.3), 1.7, .13, 1.7, .7, .05, { c: '#8a3a2a' }); P.box(w / 2 - .5, 1.2, .2, .55, .8, .05, { c: '#201812', em: '#ffe9b8', e: .9, d: .3 }); /* carta */
    bulbs(P, -w / 2 + .6, w / 2 - .6, 3.0, 2.0, out, 7); for (const s of [-1, 1]) P.box(s * (w / 2 - .5), 1.55, 2.0, .08, 3.1, .08, { c: '#2b2e34' }); lantern(P, -w * .22, 2.7, 1.2, '#ff8a3a', .35, out); lantern(P, w * .22, 2.7, 1.2, '#ff8a3a', .35, out);
    out.pool.push({ x: 0, z: 2.2, r: Math.max(6, w * .8), col: '#ffcf90', k: .34 }); },
  pub(P, v, out, r) { const w = v.w, dx = v.door, neonC = r.pick(['#ff3fa8', '#3fa8ff', '#ffb02e']); P.box(0, 1.7, .06, w - .3, 3.0, .1, { c: '#1d1416' }); for (const x of [-w / 2 + 1.4, -w / 2 + 3.0, w / 2 - 1.4, w / 2 - 3.0]) if (Math.abs(x - dx) > 1.4) pane(P, x, 1.2, .9, 1.1, '#ffb070', 1.5);
    door(P, dx, 1.4, 2.5, '#1b1010', '#ff9a50', .5); P.box(0, 3.55, .22, w - .8, .55, .14, { c: '#0d0b0f' }); neon(P, 0, 3.55, .32, w - 1.4, .08, neonC, 1); neon(P, 0, 3.05, .2, w * .55, .06, neonC, 1); P.box(-dx * .4, 2.2, .35, .06, 1.2, .5, { c: neonC, e: 2.4, d: 0, fk: 1 });
    for (const s of [-1, 1]) P.box(s * (w / 2 - .5), 1.0, .5, .6, .9, .6, { c: '#5a3a1e' }); out.halo.push([0, 3.55, .9, 2.0, neonC]); out.pool.push({ x: 0, z: 2, r: Math.max(5, w * .7), col: neonC, k: .3 }); },
  club(P, v, out, r) { const w = v.w, cols = r.pick([['#ff2fb3', '#2fd0ff'], ['#9a4dff', '#2fff9a'], ['#ff5a2f', '#ffe02f']]), dx = v.door; P.box(0, v.fh * .5 + .1, .06, w - .2, v.fh, .12, { c: '#0b0b10' }); P.box(dx, 1.5, .1, 2.2, 2.6, .1, { c: '#050507', em: cols[0], e: .5, d: 0 }); P.box(dx, 3.05, .8, 3.0, .18, 1.6, { c: '#16161c' });
    for (let i = 0; i < 3; i++) neon(P, dx, 3.25 - i * .08, 1.62, 3.0 - i * .4, .05, cols[i % 2], 1); for (let i = 0; i < 4; i++) neon(P, (i - 1.5) * (w - 1.4) / 3.2, v.fh * .55 + .1, .16, .22, v.fh * .8, cols[i % 2], i % 3 ? 0 : 1);
    P.box(dx, .12, 1.0, 1.8, .03, 3.0, { c: '#7a0f1c' }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = .9 + i * 1.15; P.box(dx + s * 1.15, .55, z, .07, 1.0, .07, { c: '#c8a35a' }); if (i) P.box(dx + s * 1.15, .9, z - .575, .035, .035, 1.15, { c: '#8a1220' }); }
    P.box(dx, 3.75, .3, 3.6, .8, .12, { c: '#0b0b10', em: cols[1], e: 1.6, d: 0, fk: 2 }); out.halo.push([dx, 3.2, 1.2, 2.4, cols[0]], [-w * .3, v.fh, .5, 1.6, cols[1]], [w * .3, v.fh, .5, 1.6, cols[0]]); out.pool.push({ x: dx, z: 2.4, r: 8, col: cols[0], k: .42 }); v.beamCol = cols; },
  izakaya(P, v, out, r) { const w = v.w, dx = v.door; P.box(0, 1.9, .05, w - .2, 3.5, .1, { c: '#4a2e1c' }); for (let i = 0; i <= 4; i++) P.box(-w / 2 + .4 + i * (w - .8) / 4, 1.95, .14, .16, 3.4, .12, { c: '#2a1a10' });
    pane(P, dx > 0 ? -w * .22 : w * .22, .9, 2.2, 1.7, '#ffe2b0', 1.0); P.box(dx > 0 ? -w * .22 : w * .22, 1.0, .14, 1.9, .06, .12, { c: '#d8c79a' }); P.box(dx > 0 ? -w * .22 : w * .22, 1.35, .1, 1.8, .06, .5, { c: '#c8b890', e: .5, d: .3 }); /* tatami visible */
    door(P, dx, 1.5, 2.2, '#201208', '#ffbb70', .8); for (let i = 0; i < 3; i++) P.box(dx + (i - 1) * .5, 2.15, .3, .46, .7, .03, { c: i % 2 ? '#1b2a52' : '#26397a' }); /* noren */
    P.box(0, 3.68, .6, w + .8, .12, 1.7, { c: '#2b3036', rx: .22 }); P.box(0, 3.5, .1, w, .2, .2, { c: '#1d1008' }); for (let i = 0; i < 4; i++) lantern(P, -w / 2 + .9 + i * (w - 1.8) / 3, 3.1, 1.2, '#e02a1c', .5, out, 2.8);
    out.pool.push({ x: 0, z: 2, r: Math.max(5, w * .8), col: '#ff9a50', k: .38 }); },
  teahouse(P, v, out, r) { const w = v.w, dx = v.door; P.box(0, 1.8, .05, w - .2, 3.3, .1, { c: '#8a1a14' });
    const wx = dx > 0 ? -w * .24 : w * .24; pane(P, wx, .8, 1.9, 1.9, '#ffd070', 1.1); for (let i = -2; i <= 2; i++) P.box(wx + i * .38, 1.75, .17, .05, 1.9, .05, { c: '#3a0d08' }); for (let k = 0; k < 3; k++) P.box(wx, 1.0 + k * .7, .17, 1.9, .05, .05, { c: '#3a0d08' });
    door(P, dx, 1.5, 2.3, '#4a0f0b', '#ffc060', .7); for (const s of [-1, 1]) P.disc(dx + s * .4, 1.25, .2, .07, { c: '#e0b040', e: .6, d: .4 });
    for (const s of [-1, 1]) P.box(s * (w / 2 - .3), 3.75, .9, w * .5, .12, 1.9, { c: '#2a3b3a', rx: .3, rz: -s * .06 }); P.box(0, 3.58, .15, w, .22, .24, { c: '#c8a02a' }); for (let i = 0; i < 4; i++) lantern(P, -w / 2 + .8 + i * (w - 1.6) / 3, 3.05, 1.4, '#ff2a1a', .5, out, 3.0);
    out.pool.push({ x: 0, z: 2, r: Math.max(5, w * .8), col: '#ff7a40', k: .36 }); },
  tavern(P, v, out, r) { const w = v.w, dx = v.door; P.box(0, 1.9, .05, w - .2, 3.5, .1, { c: '#e0d6bc' }); for (let i = 0; i <= 4; i++) P.box(-w / 2 + .35 + i * (w - .7) / 4, 1.95, .12, .18, 3.5, .1, { c: '#3a2515' }); for (const y of [.3, 1.2, 3.3]) P.box(0, y, .12, w - .2, .16, .1, { c: '#3a2515' }); P.box(-w / 2 + .5, 2.2, .12, w - 1, .1, .08, { c: '#3a2515', rz: .5 });
    for (const s of [-1, 1]) { const x = s * (w / 2 - 1.3); if (Math.abs(x - dx) > 1.3) pane(P, x, 1.3, 1.2, 1.4, '#ffb868', 1.4); } door(P, dx, 1.5, 2.5, '#2d1a0e', '#ff9d4a', .5);
    const bx = dx > 0 ? -w / 2 + .4 : w / 2 - .4; P.box(bx, 3.35, .6, .1, .1, 1.2, { c: '#222' }); P.box(bx, 2.75, 1.2, .1, .9, .9, { c: '#1d1008' }); P.box(bx, 2.75, 1.2, .12, .7, .7, { c: '#a8782a', e: .7, d: .3 }); /* cartel colgante */
    for (const s of [-1, 1]) lantern(P, dx + s * 1.3, 2.6, .3, '#ffb040', .3, out, 2.6); out.halo.push([bx, 2.9, 1.2, 1.2, '#ffb040']); out.pool.push({ x: 0, z: 2, r: Math.max(5, w * .8), col: '#ffb060', k: .32 }); },
  biergarten(P, v, out, r) { const w = v.w, dx = v.door; P.box(0, 1.7, .05, w - .2, 3.2, .1, { c: '#d6c7a0' }); for (const s of [-1, 1]) pane(P, s * (w / 2 - 1.2 - (s * dx > 0 ? 1.6 : 0)), 1.0, 1.7, 1.9, '#ffd89a'); door(P, dx, 1.7, 2.5, '#3a2a18', '#ffd08a', .6);
    P.box(0, 3.55, 1.2, w + .6, .14, 2.6, { c: '#3d6a3a', rx: .18 }); P.box(0, 3.35, 2.45, w + .6, .3, .08, { c: '#f0e6c8' }); for (const s of [-1, 1]) for (const z of [1.2, 2.3]) P.box(s * (w / 2 + .1), 1.6, z, .14, 3.2, .14, { c: '#5a3a1e' });
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) P.box(s * (w / 2 + .1) + (k % 2 ? .12 : -.12), .6 + k * .45, 2.3, .22, .28, .22, { c: k % 2 ? '#4f8a3a' : '#3a6a2a' }); /* lupulo */
    bulbs(P, -w / 2, w / 2, 3.1, 2.4, out, 7); P.box(dx > 0 ? -w * .3 : w * .3, 2.5, .2, .9, .6, .1, { c: '#e8a82a', e: 1.4, d: .4 }); out.pool.push({ x: 0, z: 2.2, r: Math.max(6, w * .8), col: '#ffd890', k: .34 }); },
  arcade_cafe(P, v, out, r) { const w = v.w, dx = v.door, n = Math.max(2, Math.round(w / 3.4)), pw = w / n, oc = r.pick(['#d98f3a', '#c9553d', '#e0b060']); P.box(0, 1.7, .05, w - .2, 3.2, .1, { c: '#e6d0a0' });
    for (let i = 0; i <= n; i++) { const x = -w / 2 + .3 + i * (w - .6) / n; P.box(x, 1.9, 1.9, .42, 3.8, .42, { c: oc }); } P.box(0, 3.85, 1.9, w, .5, .55, { c: oc }); P.box(0, 4.15, 1.0, w, .14, 2.3, { c: '#8a5a32' });
    for (const s of [-1, 1]) { const x = s * (w / 2 - 1.3); if (Math.abs(x - dx) > 1.3) pane(P, x, .8, 1.8, 2.3, '#ffe0a8'); } door(P, dx, 1.6, 2.6);
    for (let i = 0; i < n; i++) lantern(P, -w / 2 + (i + .5) * (w - .6) / n + .3, 3.2, 1.9, '#ffb868', .3, out, 2.2); P.box(0, 3.4, 1.95, w * .5, .02, .02, { c: '#222' }); out.pool.push({ x: 0, z: 1.8, r: Math.max(6, w * .7), col: '#ffcf90', k: .36 }); },
  kiosk(P, v, out, r) { const w = v.w, ac = r.pick(ACC); P.box(0, 1.2, -1.1, w, 2.0, 2.2, { c: r.pick(['#f1ead8', '#e8e2d4', '#7a8a9a']) }); P.box(0, .5, -1.1, w + .1, .5, 2.25, { c: ac }); P.box(0, 1.5, .02, 2.2, 1.0, .08, { c: '#0e1216', em: '#ffe0a8', e: 1.3, d: .25 }); P.box(0, 1.0, .35, 2.4, .08, .6, { c: '#9a9a96' });
    awning(P, 0, 2.6, 2.4, 1.3, ac, CREAM, 5); for (const s of [-1, 1]) P.box(s * 1.0, .14, -.2, .5, .5, .3, { c: '#16181c' }); P.box(w / 2 - .5, 2.55, -1.6, .35, .8, .35, { c: '#5a5e66' }); P.box(-.6, 1.55, .1, 1.2, .7, .05, { c: '#201812', em: '#ffe9b8', e: .9, d: .3 }); /* menu */
    lantern(P, 1.1, 2.5, .6, '#ffb040', .25, out, 2.4); out.pool.push({ x: 0, z: 1.6, r: 5, col: '#ffcf90', k: .34 }); },
  cinema(P, v, out, r) { const w = v.w, c = r.pick(['#ff3f6b', '#ffd23f', '#3fd0ff']); P.box(0, 1.9, .05, w - .3, 3.6, .1, { c: '#2a1a20' }); for (const s of [-1, 1]) door(P, s * 1.2, 1.6, 2.6, '#0e1216', '#ffe0a0', 1.2);
    P.box(0, 4.0, 1.8, w * .75, .5, 3.6, { c: '#141018' }); P.box(0, 3.78, 3.5, w * .75, .1, .1, { c: '#fff', em: c, e: 2.8, d: .2 }); for (let i = 0; i < 3; i++) P.box((i - 1) * (w * .24), 2.0, .15, w * .2, 2.0, .06, { c: '#f4f0e0', em: ['#ff6a3a', '#3a9aff', '#9aff6a'][i], e: .8, d: .25 });
    for (let i = 0; i < 12; i++) P.disc(-w * .375 + i * w * .75 / 11, 4.3, 3.62, .07, { c: '#fff', e: 3, d: .3, fk: 1 + i % 2 }); for (const s of [-1, 1]) P.box(s * (w * .36), 1.9, 3.3, .3, 3.8, .3, { c: '#c8a02a' }); out.halo.push([0, 4.4, 3.8, 3, c]); out.pool.push({ x: 0, z: 3.4, r: 9, col: c, k: .38 }); },
  hotel(P, v, out, r) { const w = v.w, c = '#d4a64a'; P.box(0, 1.8, .05, w - .3, 3.4, .1, { c: '#e2dccd' }); door(P, 0, 2.6, 2.7, '#0e1216', '#ffe6b8', 1.2); for (const s of [-1, 1]) pane(P, s * (w / 2 - 1.6), .8, 2.0, 2.4, '#ffe0b0', 1.0);
    P.box(0, 3.55, 2.0, 5.4, .3, 3.8, { c: '#7a1f2a' }); P.box(0, 3.35, 3.9, 5.4, .22, .1, { c: '#fff', em: c, e: 2.2, d: .3 }); for (const s of [-1, 1]) P.box(s * 2.5, 1.7, 3.7, .26, 3.4, .26, { c: c }); P.box(0, .12, 2.0, 3.2, .03, 3.6, { c: '#7a0f1c' });
    for (const s of [-1, 1]) { P.box(s * (w / 2 - .5), 4.4, .6, .06, 1.6, .06, { c: '#ddd' }); P.box(s * (w / 2 - .5) + .5, 4.9, .6, 1.0, .6, .03, { c: s > 0 ? '#c0392b' : '#2a6ea5' }); } out.halo.push([0, 3.3, 3.9, 2, c]); out.pool.push({ x: 0, z: 3.2, r: 8, col: '#ffe0a8', k: .36 }); },
};
export function venuePrims(P, v, out) { const r = stream(v.seed || 1, 'vfacade'), f = FACADE[v.type]; if (f) f(P, v, out, r); }

/* parte solida de un local en edificio propio (el cuerpo va primero: lo conserva el LOD1) */
export function buildVenueBuilding(A, b, pal) {
  const { width: w, height: h, depth: d } = b.dimensions, t = b.venueType, r = stream(b.seed || 1, 'venuegeo'), fh = 4.4, floors = Math.max(1, Math.round((h - fh) / 3.4) + 1), upH = h - fh;
  const wall = { cafe: '#e0d2b8', restaurant: '#d9c7a4', pub: '#3a2a2a', izakaya: '#6a4a34', teahouse: '#9a2a20', tavern: '#e0d6bc', biergarten: '#d6c7a0', arcade_cafe: '#e6d0a0', club: '#16161c', cinema: '#3a2a30', hotel: '#e2dccd' }[t];
  A.l1 = true;
  if (t === 'club' || t === 'cinema') { A.box(0, 0, 0, w, h, d, wall, 'plain'); A.box(0, h, 0, w + .3, .5, d + .3, '#0b0b10', 'plain'); }
  else if (t === 'arcade_cafe') { A.box(0, 0, -d * .1, w, fh, d * .8, wall, 'plain'); A.box(0, fh, 0, w, upH, d, wall, 'win'); A.box(0, h, 0, w + .4, .4, d + .4, '#8a5a32', 'plain'); }
  else { A.box(0, 0, 0, w, fh, d, wall, 'plain'); if (upH > .5) A.box(0, fh, 0, w * .995, upH, d * .995, wall, 'win'); }
  A.l1 = false;
  const roofC = { izakaya: '#3a3f46', teahouse: '#2f4a46', tavern: '#6a3a2a', biergarten: '#8a4a30', restaurant: '#7a3a2a' }[t];
  if (['izakaya', 'teahouse'].includes(t)) { A.hip(0, h, 0, w * 1.25, 2.6, d * 1.25, roofC); A.box(0, fh - .1, 0, w * 1.12, .22, d * 1.12, '#2a1a10', 'plain'); }
  else if (['tavern', 'biergarten'].includes(t)) A.gable(0, h, 0, w * 1.08, 3.2, d * 1.06, roofC, r.chance(.5) ? Math.PI / 2 : 0);
  else if (t === 'restaurant') A.hip(0, h, 0, w * 1.05, 1.8, d * 1.05, roofC);
  else if (t === 'club' || t === 'cinema') { if (t === 'cinema') A.box(w * .15, h + .5, -d * .15, w * .45, 5, d * .5, '#2a2024', 'plain'); for (let i = 0; i < 2; i++) A.box(r.range(-w * .3, w * .3), h + .5, r.range(-d * .3, d * .1), 2.4, 1.2, 2.2, '#40444a', 'plain'); }
  else { A.box(0, h, 0, w + .4, .6, d + .4, '#6b6a66', 'plain'); for (let i = 0; i < 2; i++) A.box(r.range(-w * .3, w * .3), h + .6, r.range(-d * .25, d * .25), 2.2, 1.1, 1.8, '#8c8f94', 'plain'); }
  if (t === 'hotel') { A.box(0, h + .6, 0, w * .5, 1.8, d * .4, '#8c8f94', 'plain'); }
  if (['cafe', 'pub', 'restaurant', 'hotel'].includes(t) && upH > 1) for (const sx of [-1, 1]) A.box(sx * w * .3, fh + 1.0, d / 2 + .5, w * .24, .12, 1.0, '#4a4d52', 'plain'); /* balconcitos */
  if (['tavern', 'biergarten', 'izakaya', 'teahouse'].includes(t)) for (const sx of [-1, 1]) A.box(sx * (w / 2 - .3), 0, d / 2 + .1, .35, h, .35, '#3a2515', 'wood'); /* pilares de madera */
}

/* plantillas de mobiliario: lista de cajas/cilindros [tipo, cx, cy, cz, sx, sy, sz, color|null] (color null = el del elemento) */
export const FURN = {
  table: [['b', 0, .72, 0, .7, .04, .7, null], ['b', 0, .36, 0, .08, .72, .08, '#3a3a3a']],
  chair: [['b', 0, .45, 0, .42, .05, .42, null], ['b', 0, .75, -.2, .42, .6, .05, null]],
  parasol: [['b', 0, 1.1, 0, .05, 2.2, .05, '#8a8a8a'], ['o', 0, 2.2, 0, 2.4, .3, 2.4, null]],
  barrel: [['c', 0, .45, 0, .34, .9, .34, null]],
  stool: [['c', 0, .3, 0, .18, .6, .18, null]],
  longtable: [['b', 0, .75, 0, .75, .05, 2.2, null], ['b', 0, .37, 0, .1, .74, 2.0, '#3a2a1a']],
  bench: [['b', 0, .42, 0, .3, .05, 2.0, null], ['b', 0, .2, 0, .08, .4, 1.8, '#3a2a1a']],
  low: [['b', 0, .38, 0, .9, .05, .6, null], ['b', 0, .19, 0, .1, .38, .5, '#3a2a1a']],
};
