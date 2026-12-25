/* Pulido 59 · Templo de Kurita (`temple`): hondo sobre zocalo de piedra con engawa, tejado irimoya de teja gris, shoji, torii, linternas y temizuya.
   Misma convencion que hallGeo.js (+z fachada, RNG propio `stream(seed,'temple')`, `lite` movil <= 30 %, giro por `b.door.side`, cimiento elevado).
   Huella (w x d) sin cambios: hondo atras, sendero con piedras y torii delante; el templo grande (hito `temple_complex`, w >= 30) anade campanario, muro y puerta. */
import { stream } from './rng.js';
import { C, hipRoof, dougongRing, pine, fine, shade } from './palaceGeo.js';
import { chiwen, toro, shishi } from './antiguosGeo.js';
import { clamp, autoL1, weather, dedupe, mergeRange, placeParts, jit, lowWall } from './hallGeo.js';

const WOODD = '#33251c', WOODL = '#4a3526', VERM = '#a83226', PLAST = '#e7dec6', STONE = '#8d887c', STONEL = '#a8a396', DECK = '#8a6a46';

/* shoji / puerta de madera de una crujia de la fachada: marco, rejilla de listones y panel con luz calida (kind win) */
function shojiBay(A, cx, y, zf, bw, bh, o = {}) {
  if (o.lite) { A.box(cx, y, zf, bw - .1, bh, .1, '#efe2bb', 'win'); return; }
  A.box(cx, y, zf, bw - .08, bh, .1, o.frame || WOODD, 'plain');
  A.box(cx, y + .18, zf + .06, bw - .5, bh - .45, .05, '#efe2bb', 'win');
  for (const k of [-1, 0, 1]) A.box(cx + k * (bw - .5) / 4, y + .18, zf + .1, .05, bh - .45, .04, o.frame || WOODD, 'plain');
  A.box(cx, y + .18 + (bh - .45) * .5, zf + .1, bw - .5, .05, .04, o.frame || WOODD, 'plain');
}
/* torii de dos pilares con kasagi curvo y nuki (s = escala) */
export function torii(A, x, z, wd, hh, lite) {
  const R = VERM;
  for (const s of [-1, 1]) { A.cyl(x + s * wd / 2, 0, z, .24, hh, R, 'plain', lite ? 5 : 8, .21); A.cyl(x + s * wd / 2, 0, z, .3, .45, '#1b1a1e', 'plain', lite ? 5 : 8); }
  A.box(x, hh * .74, z, wd + .2, .26, .24, R, 'plain'); A.box(x, hh * .74 - .15, z, .3, .3, .3, '#1b1a1e', 'plain');
  A.box(x, hh - .04, z, wd + 1.4, .32, .5, '#1b1a1e', 'plain'); for (const s of [-1, 1]) A.tbox(x + s * (wd / 2 + .85), hh + .1, z, 1.1, .32, .5, '#1b1a1e', s * .0 + 0, 0);
  A.box(x, hh + .26, z, wd + 1.9, .2, .62, R, 'plain'); for (const s of [-1, 1]) A.tbox(x + s * (wd / 2 + 1.0), hh + .38, z, .8, .2, .62, R, 0, 0);
}
/* pabellon del temizuya: cuatro postes, tejadillo, pila de piedra con agua y cazos */
export function temizuya(A, x, z, lite) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(x + sx * 1.0, 0, z + sz * .8, .08, 2.3, WOODL, 'plain', 5);
  A.box(x, 0, z, 2.6, .12, 2.2, STONEL, 'floor'); A.box(x, .12, z, 1.3, .7, .9, STONE, 'plain'); A.box(x, .83, z, 1.1, .06, .7, '#3d8296', 'plain');
  if (!lite) { for (const k of [-1, 1]) A.tbox(x + k * .38, .95, z + .05, .05, .05, .7, '#8a6a46', .0, 0.0); A.box(x - 1.0, .12, z + 1.3, .5, .26, .5, STONE, 'plain'); }
  hipRoof(A, x, 2.3, z, 3.6, 3.1, .9, { col: '#4b4f58', col2: WOODD, lite, ridge: false, top: [1.4, .9], cell: 3, lift: .15, tips: false });
}

/* campanario (shoro): zocalo, cuatro postes, cuerpo de yeso, tejado de cuatro aguas y campana de bronce (s = escala) */
export function belfry(A, xk, zk, s, o) {
  const lite = o.lite;
  A.box(xk, 0, zk, 4.6 * s, .7, 4.6 * s, STONE, 'plain'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(xk + sx * 1.75 * s, .7, zk + sz * 1.75 * s, .18, 3.3, o.colC, 'plain', lite ? 5 : 6);
  A.box(xk, .7, zk, 3.0 * s, 3.2, 3.0 * s, shade(PLAST, .92), 'plain'); A.box(xk, 3.95, zk, 4.0 * s, .3, 4.0 * s, o.eaveC, 'plain');
  hipRoof(A, xk, 4.25, zk, 6.4 * s, 6.4 * s, 2.2, { col: o.tile, col2: o.eaveC, lite, ridge: false, top: [1.4 * s, 1.4 * s], cell: 4, lift: .5, figs: 0, tips: false });
  A.cyl(xk, 1.4, zk, .65 * s, 1.6, '#5e5a3e', 'metal', 8); A.cyl(xk, 3.0, zk, .15, .5, '#2a2a30', 'plain', 4);
}
export function buildTemple(A, b, pal, opts = {}) {
  const { width: W0, depth: D0, height: H } = b.dimensions, lite = !!(opts.lite || b.lite), side = (b.door && b.door.side) || 0, sw = side === 1 || side === 3;
  const W = sw ? D0 : W0, D = sw ? W0 : D0, r = stream(b.seed || 1, 'temple'), p0 = A.parts.length, lift = b.foundation && b.foundation.depth > .3 ? .6 : 0;
  const big = !!b.landmark || W >= 30, variant = opts.variant !== undefined ? opts.variant : r.int(0, 2), verm = r.chance(.4), colC = verm ? VERM : WOODD, tile = r.pick(['#4b4f58', '#3e4249', '#555b63', '#46403f']), eaveC = verm ? '#7a2a22' : WOODD;
  const mark = (n) => { if (opts.rep) opts.rep.push([n, A.parts.length]); };
  /* suelo de gravilla (primera pieza, se conserva en LOD1) y rastrillado */
  A.box(0, 0, 0, W, .14, D, '#b3ab97', 'floor');
  if (!lite) fine(A, () => { const n = Math.max(3, Math.round(W / 2.2)); for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * W / n; if (Math.abs(x) < 1.6) continue; A.box(x, .14, D * .12, .08, .02, D * .62, '#9c9480', 'floor'); } });
  /* hondo: zocalo de piedra, engawa, columnas, muros de yeso con shoji */
  const wP = W * (big || variant === 1 ? .62 : .8), dP = clamp(D * (big ? .4 : .46), 6.5, 16), zP = -D / 2 + .7 + dP / 2, pod = .9, deck = pod + .12;
  A.box(0, 0, zP, wP, pod, dP, STONE, 'plain');
  if (!lite) { A.box(0, 0, zP, wP + .4, .3, dP + .4, shade(STONE, .8), 'plain'); A.box(0, pod - .1, zP, wP + .2, .12, dP + .2, STONEL, 'plain'); }
  A.box(0, pod, zP, wP - .3, .12, dP - .3, DECK, 'plank');
  const wc = wP - 2.1, dc = dP - 2.1, hbc = clamp(H * .3, 2.9, 4.6), nb = Math.max(3, Math.round(wc / 3.2)) | 1, nd = Math.max(2, Math.round(dc / 3.4)), bw = wc / nb, yb = deck;
  A.box(0, yb, zP, wc - 1.2, hbc, dc - 1.2, PLAST, 'plain'); /* cuerpo (cella) retranqueado: engawa entre columnas y muro */
  /* fachada: shoji en las crujias laterales, doble puerta de madera en la central */
  const zf = zP + dc / 2 - .6 + .03, c0 = (nb - 1) / 2;
  for (let i = 0; i < nb; i++) { const cx = -wc / 2 + (i + .5) * bw; if (i === c0) { A.box(cx, yb, zf, bw - .3, hbc - .5, .12, '#5a3a26', 'wood'); A.box(cx, yb + hbc - .85, zf + .07, bw - .6, .4, .05, '#efe2bb', 'win'); if (!lite) { A.box(cx, yb, zf + .1, .06, hbc - .5, .06, '#2a1c14', 'plain'); for (const k of [-1, 1]) A.cyl(cx + k * .35, yb + hbc * .4, zf + .1, .06, .06, '#c9a64a', 'plain', 5); } } else shojiBay(A, cx, yb, zf, bw, hbc - .5, { frame: colC, lite }); }
  if (!lite) for (let j = 0; j < nd; j++) { const cz = zP - dc / 2 + .6 + (j + .5) * (dc - 1.2) / nd; for (const s of [-1, 1]) A.box(s * (wc / 2 - .6 + .03), yb + .18, cz, .08, hbc - .65, (dc - 1.2) / nd * .6, '#efe2bb', 'win'); }
  const colFn = () => { for (let i = 0; i <= nb; i++) { const cx = -wc / 2 + i * bw; for (const s of lite ? [1] : [-1, 1]) { A.cyl(cx, yb, zP + s * dc / 2, .19, hbc, colC, 'plain', lite ? 5 : 6, .17); if (!lite) A.box(cx, yb, zP + s * dc / 2, .5, .14, .5, STONEL, 'plain'); } }
    if (!lite) for (let j = 1; j < nd; j++) { const cz = zP - dc / 2 + j * dc / nd; for (const s of [-1, 1]) A.cyl(s * wc / 2, yb, cz, .19, hbc, colC, 'plain', lite ? 5 : 6, .17); } };
  fine(A, colFn);
  /* barandilla del engawa (koran) con remates; hueco central en la escalera */
  const ry = deck + .12, rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.7)), ax = Math.abs(x1 - x0) >= Math.abs(z1 - z0);
    A.box((x0 + x1) / 2, ry + .86, (z0 + z1) / 2, ax ? L : .14, .12, ax ? .14 : L, VERM, 'plain'); if (lite) return;
    A.box((x0 + x1) / 2, ry + .4, (z0 + z1) / 2, ax ? L : .08, .07, ax ? .08 : L, shade(VERM, .8), 'plain');
    fine(A, () => { for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, pz = z0 + (z1 - z0) * i / n; A.box(px, ry, pz, .12, .86, .12, VERM, 'plain'); } }); };
  const rx = wP / 2 - .5, rz0 = zP - dP / 2 + .5, rz1 = zP + dP / 2 - .5, gap = 1.9;
  rail(-rx, rz0, rx, rz0); rail(-rx, rz0, -rx, rz1); rail(rx, rz0, rx, rz1); rail(-rx, rz1, -gap, rz1); rail(gap, rz1, rx, rz1);
  /* viga, rafas y tejado irimoya (cadera baja + hastial alto) */
  const yBeam = yb + hbc; A.box(0, yBeam, zP, wc + .6, .3, dc + .6, eaveC, 'plain'); A.box(0, yBeam + .3, zP, wc + .75, .08, dc + .75, '#c9a64a', 'plain');
  let yr = yBeam + .38; if (!lite) { fine(A, () => dougongRing(A, 0, yr, zP, wc + .3, dc + .3, big ? 2.6 : 3.2, [WOODD, WOODL, eaveC])); yr += .72; }
  const oh = clamp(hbc * .62, 1.5, 2.6), W1 = wc + .6 + 2 * oh, D1 = dc + .6 + 2 * oh, h1 = hbc * .62, tw = W1 * .6, td = D1 * .55;
  A.box(0, yr, zP, wc + .9, .28, dc + .9, eaveC, 'plain'); yr += .28;
  const r1 = hipRoof(A, 0, yr, zP, W1, D1, h1, { col: tile, col2: eaveC, lite, ridge: false, top: [tw, td], cell: lite ? 6 : 2.8, nv: lite ? 2 : 4, cv: 1.35, lift: Math.min(1.1, .04 * W1 + .25), figs: 0, hipRidge: !lite, hipCol: shade(tile, .7), tips: false });
  if (!lite) fine(A, () => { const e0 = wc / 2 + .6, ex = W1 / 2 - .35, ez = D1 / 2 - .35, ry0 = yr - .16, nF = Math.max(3, Math.round(W1 / 1.5)), nS = Math.max(3, Math.round(D1 / 1.5));
    for (let i = 0; i <= nF; i++) { const x = -W1 / 2 + .5 + i * (W1 - 1) / nF; for (const sz of [-1, 1]) A.box(x, ry0, zP + sz * (dc / 2 + .6 + (ez - dc / 2 - .6) / 2), .14, .14, ez - dc / 2 - .6, WOODL, 'plain'); }
    for (let j = 1; j < nS; j++) { const z = -D1 / 2 + .5 + j * (D1 - 1) / nS; for (const sx of [-1, 1]) A.box(sx * (wc / 2 + .6 + (ex - wc / 2 - .6) / 2), ry0, zP + z, ex - wc / 2 - .6, .14, .14, WOODL, 'plain'); } });
  const h2 = hbc * .55; A.gable(0, r1.top - .02, zP, tw + .5, h2, td + .3, tile, 0);
  A.box(0, r1.top + h2 - .05, zP, tw + .7, .3, .46, shade(tile, .65), 'plain');
  if (!lite) for (const dir of [-1, 1]) chiwen(A, dir * (tw / 2 + .25), r1.top + h2 + .1, zP, .75, dir, '#2a2a30');
  mark('hondo');
  /* porche delantero con frontón karahafu y escalinata de piedra */
  const zfr = zP + dP / 2, pw = clamp(bw * 1.9, 3.6, 5.2);
  for (let k = 0; k < 4; k++) A.box(0, 0, zfr + .25 + (3 - k) * .45 + .0, pw + .8 - k * .0, (k + 1) * pod / 4, .5, k % 2 ? STONE : STONEL, 'plain');
  if (!lite) { fine(A, () => { for (const s of [-1, 1]) A.cyl(s * pw / 2, deck, zfr + 1.45, .13, hbc * .86, colC, 'plain', 5); }); A.box(0, deck + hbc * .84, zfr + 1.0, pw + .5, .22, 2.1, eaveC, 'plain'); A.gable(0, deck + hbc * .84 + .2, zfr + .85, pw + 1.7, 1.2, 2.9, tile, 0); A.box(0, deck + hbc * .84 + 1.35, zfr + .85, .5, .5, .5, '#c9a64a', 'plain'); A.box(0, deck, zfr + 1.0, pw + .6, .1, 2.1, DECK, 'plank'); }
  /* sendero de losas, torii, linternas, temizuya, pinos */
  const zS0 = zfr + 2.8, zS1 = D / 2 - 1.4, nS = Math.max(2, Math.round((zS1 - zS0) / 1.2));
  for (let i = 0; i < nS; i += lite ? 2 : 1) A.box(((i * 37) % 5 - 2) * .05, .14, zS0 + (i + .5) * (zS1 - zS0) / nS, 1.5, .06, (zS1 - zS0) / nS * (lite ? 2 : 1) - .22, jit('#9c9789', r, .08), 'floor');
  torii(A, 0, D / 2 - .9, clamp(W * .26, 3.6, 5.4), clamp(H * .34, 3.6, 5), lite);
  for (const s of [-1, 1]) { toro(A, s * 1.9, .14, zS0 + (zS1 - zS0) * .45, 1.0); if (!lite) shishi(A, s * 2.0, .14, zS1 - .9, .8, STONEL, false); }
  const tsign = r.chance(.5) ? -1 : 1; temizuya(A, tsign * clamp(W * .3, 4, 8), zS0 + (zS1 - zS0) * .5, lite);
  if (variant === 2 || big) for (const s of [-1, 1]) for (const f of big ? [.2, .75] : [.2]) toro(A, s * 3.5, .14, zS0 + (zS1 - zS0) * f, 1.0);
  if (!lite) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1]]) { if (sz > 0 && big) continue; pine(A, sx * (W / 2 - 1.8), sz > 0 ? D / 2 - 5 : -D / 2 + 1.8, 1.0 + .15 * (sx > 0 ? 1 : 0)); }
  /* templo grande: campanario (shoro), muro perimetral con puerta y linternas extra */
  if (big || (variant === 1 && !lite)) {
    const sk = big ? 1 : clamp(W / 30, .6, .85), zk = (zfr + D / 2) / 2 - 1.2, xk = -tsign * (W / 2 - 3.2 * sk - .1);
    belfry(A, xk, zk, sk, { lite, colC, eaveC, tile });
  }
  if (big) {
    const wh = { lite, col: PLAST, trim: '#6b6a62', base: STONE, roof: tile, h: 1.9, plain: true };
    lowWall(A, -W / 2 + .4, -D / 2 + .4, W / 2 - .4, -D / 2 + .4, wh); lowWall(A, -W / 2 + .4, -D / 2 + .4, -W / 2 + .4, D / 2 - 6, wh); lowWall(A, W / 2 - .4, -D / 2 + .4, W / 2 - .4, D / 2 - 6, wh);
  }
  mark('exterior');
  dedupe(A, p0); weather(A, p0, b.seed || 1); autoL1(A, p0); mergeRange(A, p0); placeParts(A, p0, side, lift);
}
