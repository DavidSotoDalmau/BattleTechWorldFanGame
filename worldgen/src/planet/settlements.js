/* Planeta · asentamientos deterministas sobre la malla global: candidatos en tierra, poca pendiente, cerca de agua dulce o costa, clima habitable.
   Categorias: ciudad (grande), mediana, pueblo, aldea. Cada una con nombre, faccion y tamaño de ciudad del visor de ciudades. Puro, sin THREE. */
import { clamp, hash3 } from './noise3.js';
import { stream } from '../rng.js';
import { makeName } from './names.js';

export const CATS = [
  { id: 'ciudad', label: 'Ciudad', foot: 1000, sep: 28, per: 18000, relief: 55, flat: 1 },
  { id: 'mediana', label: 'Ciudad mediana', foot: 700, sep: 17, per: 7000, relief: 40, flat: 1 },
  { id: 'pueblo', label: 'Pueblo', foot: 250, sep: 9.5, per: 2000, relief: 28, flat: .7 },
  { id: 'aldea', label: 'Aldea', foot: 100, sep: 5, per: 800, relief: 18, flat: .6 },
];
export const FACCIONES = ['davion', 'kurita', 'marik', 'liao', 'steiner'];
const FOOT_METRO = 1300;
export const footprint = (s) => (s.size === 'metropolis' ? FOOT_METRO : CATS[s.cat].foot);

const RING = [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35], [.35, .35], [-.35, -.35], [.35, -.35], [-.35, .35], [.7, 0], [-.7, 0], [0, .7], [0, -.7]];

/* ctx: { P, G, F, h (altura gruesa por celda), cont (id continente), hyd, rivers (celdas de rio isR), clim: {t,m} por celda } */
export function planSettlements(ctx) {
  const { P, G, F, h, cont, hyd, rv, tc, mc } = ctx, M = G.M, S = P.S, seed = P.seed, sq = Math.max(.55, Math.sqrt(S));
  const slope = new Float32Array(M), nOcean = new Uint8Array(M), nLake = new Uint8Array(M), nRiver = new Uint8Array(M), mouth = new Uint8Array(M), conf = new Uint8Array(M);
  for (let c = 0; c < M; c++) {
    let sl = 0; for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; sl = Math.max(sl, Math.abs(h[n] - h[c]) / G.dist(c, n)); if (h[n] <= 0) nOcean[c]++; if (hyd.lake[n]) nLake[c]++; if (rv.isR[n]) nRiver[c]++; }
    slope[c] = sl; if (rv.isR[c]) { const p = hyd.parent[c]; if (p >= 0 && hyd.ocean[p]) mouth[c] = 1; let kids = 0; for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; if (rv.isR[n] && hyd.parent[n] === c) kids++; } if (kids >= 2) conf[c] = 1; }
  }
  // candidatos
  const cand = []; let habArea = 0;
  for (let c = 0; c < M; c++) {
    if (h[c] <= 3 * S || hyd.lake[c] || cont[c] < 0 || hyd.salt[c]) continue; const t = tc[c], m = mc[c];
    if (slope[c] > .14 || h[c] > 1800 * S || t < .12 || t > .98 || m < .12) continue;
    let sc = 1 + (1 - Math.abs(t - .55) * 1.5) * .8 + clamp(m, 0, .8) * .6 - slope[c] * 6;
    if (rv.isR[c] || nRiver[c]) sc += 1.1; if (nOcean[c]) { sc += 1; if (nOcean[c] >= 3 && nOcean[c] <= 5) sc += .6; } if (mouth[c] || (nRiver[c] && nOcean[c])) sc += 1.5; if (conf[c]) sc += 1; if (nLake[c]) sc += .7;
    if (!(rv.isR[c] || nRiver[c] || nOcean[c] || nLake[c])) sc -= .8; // sin agua cercana
    if (sc <= .2) continue; habArea += G.area[c]; cand.push([sc * (.65 + .7 * hash3(seed, c, 91, 7)), c]);
  }
  cand.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const habKm2 = habArea * G.cs * G.cs / 1e6;
  const counts = CATS.map((k, i) => Math.max([1, 2, 4, 6][i], Math.round(habKm2 / k.per)));
  // reinos (faccion por region)
  const rnd = stream(seed, 'realms'), realms = []; const nRealm = 5 + Math.floor(rnd.next() * 4);
  for (let i = 0; i < nRealm; i++) { const u = rnd.range(-1, 1), th = rnd.range(0, Math.PI * 2), r = Math.sqrt(1 - u * u); realms.push({ x: Math.cos(th) * r, y: u, z: Math.sin(th) * r, f: FACCIONES[i % 5] }); }
  const facAt = (x, y, z, c) => { if (P.faction) return P.faction; if (hash3(seed, c, 5, 3) < .12) return FACCIONES[Math.floor(hash3(seed, c, 6, 4) * 5)]; let b = -2, f = 'davion'; for (const r of realms) { const d = x * r.x + y * r.y + z * r.z; if (d > b) { b = d; f = r.f; } } return f; };
  const placed = [], used = new Set(), nameRnd = stream(seed, 'names'), sizeRnd = stream(seed, 'sizes');
  const o = { h: 0, W: 0 }, dirTmp = [0, 0, 0];
  const offsetDir = (c, ox, oy) => { // desplaza el centro de celda en el plano tangente (ox,oy en celdas)
    const x = G.dir[3 * c], y = G.dir[3 * c + 1], z = G.dir[3 * c + 2]; let ex = -z, ey = 0, ez = x; let l = Math.hypot(ex, ez); if (l < 1e-6) { ex = 1; ez = 0; l = 1; } ex /= l; ez /= l; const nx = y * ez - 0 * ey, ny = z * ex - x * ez, nz = x * ey - y * ex, nl = Math.hypot(nx, ny, nz) || 1;
    const k = G.cs / P.R; let px = x + (ex * ox + nx / nl * oy) * k, py = y + (ey * ox + ny / nl * oy) * k, pz = z + (ez * ox + nz / nl * oy) * k; const pl = Math.hypot(px, py, pz); return [px / pl, py / pl, pz / pl]; };
  const tangentRing = (d, r, out) => { // 8 puntos a distancia r (m) alrededor de d
    let ex = -d[2], ez = d[0]; let l = Math.hypot(ex, ez); if (l < 1e-6) { ex = 1; ez = 0; l = 1; } ex /= l; ez /= l; const nx = d[1] * ez, ny = d[2] * ex - d[0] * ez, nz = -d[1] * ex; const nl = Math.hypot(nx, ny, nz) || 1; let k = 0;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, ca = Math.cos(a) * r / P.R, sa = Math.sin(a) * r / P.R; let x = d[0] + ex * ca + nx / nl * sa, y = d[1] + ny / nl * sa, z = d[2] + ez * ca + nz / nl * sa + 0; const pl = Math.hypot(x, y, z); out[k++] = [x / pl, y / pl, z / pl]; } return out; };
  const tooClose = (d, cat) => { for (const s of placed) { const dd = Math.acos(clamp(d[0] * s.dir[0] + d[1] * s.dir[1] + d[2] * s.dir[2], -1, 1)) * P.R / 1000, need = Math.max(CATS[cat].sep, CATS[s.cat].sep) * .55 * sq * (cat === s.cat ? 1.5 : 1); if (dd < need) return true; } return false; };
  for (let cat = 0; cat < 4; cat++) {
    let n = 0; const K = CATS[cat], target = counts[cat];
    for (const [sc, c] of cand) {
      if (n >= target) break; let ok = null;
      for (const [ox, oy] of RING) {
        const d = offsetDir(c, ox, oy); if (tooClose(d, cat)) continue;
        const foot = cat === 0 ? FOOT_METRO * .8 : K.foot, r1 = foot * 1.7; let hc = 0, good = true, hmax = -1e9, hmin = 1e9, cnt = 0;
        F.sample(d[0], d[1], d[2], 8, o, true); if (o.W > -Infinity || o.h < 3) continue; hc += o.h; cnt++; hmax = hmin = o.h;
        for (const rr of [r1 * .5, r1]) { const ring = tangentRing(d, rr, []); for (const p of ring) { F.sample(p[0], p[1], p[2], 8, o, true); if (o.W > -Infinity || o.h < 3) { good = false; break; } hmax = Math.max(hmax, o.h); hmin = Math.min(hmin, o.h); if (rr < r1) { hc += o.h; cnt++; } } if (!good) break; }
        if (!good || hmax - hmin > K.relief * 2 * Math.sqrt(S) * 1.0 + 8) continue; ok = { d, hc: hc / cnt }; break;
      }
      if (!ok) continue;
      const fac = facAt(ok.d[0], ok.d[1], ok.d[2], c); let size = 'small';
      if (cat === 0) size = sizeRnd.next() < .3 ? 'metropolis' : 'large'; else if (cat === 1) size = 'medium';
      const id = placed.length; placed.push({ id, cat, catId: K.id, cell: c, dir: ok.d, hc: ok.hc, faction: fac, size, cont: cont[c], name: makeName(nameRnd.next, fac, used), score: sc, coastal: nOcean[c] > 0, river: !!(rv.isR[c] || nRiver[c]), mouth: !!mouth[c], aldea: cat === 3 });
      n++;
    }
  }
  // geometria de terraza y datos del visor de ciudades
  for (const s of placed) { const foot = footprint(s); s.foot = foot; s.r0 = foot * (s.cat >= 2 ? .9 : 1.05) * (s.cat === 3 ? .8 : 1); s.r1 = foot * (s.cat === 3 ? 2.2 : s.cat === 2 ? 2 : 1.7); s.k = CATS[s.cat].flat; s.citySeed = ((seed * 31 + s.id * 977 + 12345) >>> 0) % 1000003; s.heading = hash3(seed, s.id, 17, 3) * Math.PI; }
  return { list: placed, counts, habKm2, realms };
}

/* Indice espacial de terrazas: celda -> asentamientos cuyo radio r1 llega. at(x,y,z,out) -> out {d,r0,r1,hc,k} del mas cercano en rango. */
export function makeSettlementIndex(G, list, R) {
  const M = G.M, map = new Map(); const add = (c, i) => { let a = map.get(c); if (!a) map.set(c, (a = [])); a.push(i); };
  list.forEach((s, i) => { const rings = Math.max(1, Math.ceil(s.r1 / G.cs) + 1), seen = new Set([s.cell]); let front = [s.cell]; add(s.cell, i);
    for (let k = 0; k < rings; k++) { const nf = []; for (const c of front) for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; if (!seen.has(n)) { seen.add(n); nf.push(n); add(n, i); } } front = nf; } });
  const iStart = new Int32Array(M + 1); let tot = 0; for (const a of map.values()) tot += a.length; const iList = new Int32Array(tot); let p = 0;
  for (let c = 0; c < M; c++) { iStart[c] = p; const a = map.get(c); if (a) for (const i of a) iList[p++] = i; } iStart[M] = p;
  return {
    at(x, y, z, out) {
      const c = G.cellOf(x, y, z), lo = iStart[c], hi = iStart[c + 1]; if (lo === hi) return false; let best = Infinity, bi = -1;
      for (let k = lo; k < hi; k++) { const s = list[iList[k]], d = Math.acos(Math.min(1, x * s.dir[0] + y * s.dir[1] + z * s.dir[2])) * R; if (d < s.r1 && d < best) { best = d; bi = iList[k]; } }
      if (bi < 0) return false; const s = list[bi]; out.d = best; out.r0 = s.r0; out.r1 = s.r1; out.hc = s.hc; out.k = s.k; return true;
    },
  };
}
