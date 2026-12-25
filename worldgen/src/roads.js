/* Red viaria: arterias (A* simplificado a tramos rectos/diagonales) + calles locales en rejilla regular (fuera del casco antiguo, que es organico), planarizada en un grafo.
   Perfiles de calle por arista: lanes, oneway (0 doble, 1 a->b, -1 b->a), parking (bool) y parkingSides (0/1/2). */
import { identityRoads, historicalStreets, arterialStyle, accessStyle } from './identityRoads.js';
const R_RES = 2;
export const ROAD_W = { pedestrian: [3, 6], residential: [6, 10], main: [16, 24], industrial: [15, 25], military: [20, 35], bridge: [12, 16], access: [9, 13] };
const rw = (rng, t) => { const [a, b] = ROAD_W[t]; return Math.round(rng.range(a, b) * 2) / 2; };

class Heap { constructor() { this.a = []; } push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; } get size() { return this.a.length; } }

export function buildCostGrid(T, zones, Dm) {
  const res = 12, n = Math.ceil(T.size / res), half = T.size / 2, cost = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + (i + .5) * res, z = -half + (j + .5) * res, h = T.heightAt(x, z), s = T.slopeAt(x, z); let c = 1;
    if (h < .15) c = 14; else if (h < 1) c = 2.5; if (s > .3) c += 60; else c += Math.pow(s / .1, 2) * 1.2; if (s > .55) c = 1e6;
    for (const q of zones) if (Math.hypot(q.x - x, q.z - z) < q.r) c += q.hard ? 900 : q.solid ? 300 : 5; if (Math.abs(x) > half - 40 || Math.abs(z) > half - 40) c = 1e6; cost[j * n + i] = c; }
  return { res, n, half, cost };
}
export function astar(G, a, b) {
  const { res, n, half, cost } = G, ci = (v) => Math.max(0, Math.min(n - 1, Math.floor((v + half) / res))), s = ci(a[1]) * n + ci(a[0]), t = ci(b[1]) * n + ci(b[0]);
  const g = new Float32Array(n * n).fill(1e18), from = new Int32Array(n * n).fill(-1), H = new Heap(); g[s] = 0; H.push(0, s);
  const tx = t % n, tz = (t / n) | 0;
  while (H.size) { const [, u] = H.pop(); if (u === t) break; const ux = u % n, uz = (u / n) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const vx = ux + dx, vz = uz + dz; if (vx < 0 || vz < 0 || vx >= n || vz >= n) continue; const v = vz * n + vx, st = (dx && dz) ? 1.414 : 1, ng = g[u] + st * (cost[u] + cost[v]) / 2;
      if (ng < g[v]) { g[v] = ng; from[v] = u; H.push(ng + Math.hypot(vx - tx, vz - tz) * 1.0, v); } } }
  const pts = []; let c = t; if (from[c] < 0 && c !== s) return null; while (c !== -1) { pts.push([-half + (c % n + .5) * res, -half + (((c / n) | 0) + .5) * res]); c = from[c]; } pts.reverse(); pts[0] = a.slice(); pts[pts.length - 1] = b.slice(); return simplify(pts, 7);
}
function simplify(p, eps) { if (p.length < 3) return p; let md = 0, mi = 0; const [a, b] = [p[0], p[p.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > md) { md = d; mi = i; } }
  if (md > eps) return simplify(p.slice(0, mi + 1), eps).slice(0, -1).concat(simplify(p.slice(mi), eps)); return [a, b]; }
const chaikin = (p) => { if (p.length < 3) return p; const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(p[p.length - 1]); return o; };

const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const q5 = (v) => Math.round(v * 2) / 2;
const mod = (a, n) => ((a % n) + n) % n;

/* Perfil de calle a partir de tipo/ancho/sentido: carriles y aparcamiento (0, 1 o 2 lados) */
export function streetProfile(type, w, ow = 0) {
  let lanes = 2, ps = 0;
  if (type === 'pedestrian') lanes = 1;
  else if (ow) { lanes = 1; ps = w >= 11 ? 2 : w >= 9 ? 1 : 0; }
  else if (type === 'bridge') lanes = w >= 14 ? 4 : 2;
  else if (type === 'main') { lanes = w < 14 ? 2 : w < 20 ? 4 : 6; if (w >= 11 && w < 14) ps = 2; }
  else if (type === 'industrial') lanes = w < 17 ? 2 : w < 23 ? 4 : 6;
  else if (type === 'military') lanes = w < 26 ? 4 : 6;
  else if (type === 'residential' && w >= 11) ps = 2;
  return { lanes, parkingSides: ps, parking: ps > 0 };
}

/* redondea las esquinas de una poligonal con curvas Bezier suaves (3 puntos por esquina, >13 m entre ellos) */
const roundCorners = (p, r) => {
  if (p.length < 3) return p; const o = [p[0]];
  for (let i = 1; i < p.length - 1; i++) { const P = p[i], A = p[i - 1], B = p[i + 1], la = Math.hypot(A[0] - P[0], A[1] - P[1]), lb = Math.hypot(B[0] - P[0], B[1] - P[1]);
    const cut = Math.min(r, la * .45, lb * .45), ux = (A[0] - P[0]) / la, uz = (A[1] - P[1]) / la, vx = (B[0] - P[0]) / lb, vz = (B[1] - P[1]) / lb;
    if (cut < 10 || Math.abs(ux * vz - uz * vx) < .08 || ux * vx + uz * vz > .98) { o.push(P); continue; }
    const Q1 = [P[0] + ux * cut, P[1] + uz * cut], Q2 = [P[0] + vx * cut, P[1] + vz * cut];
    o.push(Q1, [Q1[0] * .25 + P[0] * .5 + Q2[0] * .25, Q1[1] * .25 + P[1] * .5 + Q2[1] * .25], Q2); }
  o.push(p[p.length - 1]); return o;
};
const cleanPath = (p) => { const o = []; for (const q of p) { if (o.length && Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) < 1) continue;
    while (o.length >= 2) { const a = o[o.length - 2], b = o[o.length - 1], cr = (b[0] - a[0]) * (q[1] - b[1]) - (b[1] - a[1]) * (q[0] - b[0]); if (Math.abs(cr) < 1e-3 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(q[0] - b[0], q[1] - b[1])) o.pop(); else break; }
    o.push(q); } return o; };

export function generateRoads(T, F, Dm, core, landmarks, zones, rng, axis, opts = {}) { /* opts.widthCap (Pulido 57): ancho maximo de calzada (pueblos: 2 carriles, sin autopistas) */
  const segs = [], G = buildCostGrid(T, zones, Dm), pat = F.roads.pattern;
  /* Pulido 46: las zonas `solid` (recinto imperial Kurita, plaza del torii) no admiten calzada dentro de su radio: los tramos se recortan en el borde del circulo */
  const solids = zones.filter((q) => q.solid);
  const clipSolid = (a, b) => { let parts = [[a, b]]; for (const q of solids) { const R = q.r - 2, out = [];
      for (const [p0, p1] of parts) { const dx = p1[0] - p0[0], dz = p1[1] - p0[1], fx = p0[0] - q.x, fz = p0[1] - q.z, A2 = dx * dx + dz * dz, B2 = 2 * (fx * dx + fz * dz), C2 = fx * fx + fz * fz - R * R, disc = B2 * B2 - 4 * A2 * C2;
        if (A2 < 1e-9 || disc <= 0) { out.push([p0, p1]); continue; } const sq = Math.sqrt(disc), t0 = (-B2 - sq) / (2 * A2), t1 = (-B2 + sq) / (2 * A2); if (t1 <= 0 || t0 >= 1) { out.push([p0, p1]); continue; }
        const at = (t) => [p0[0] + dx * t, p0[1] + dz * t]; if (t0 > 0) out.push([p0, at(t0)]); if (t1 < 1) out.push([at(t1), p1]); }
      parts = out; } return parts; };
  const wcap = opts.widthCap || 1e9, addPoly = (pts, type, w0, kind, ow = 0) => { const w = Math.min(w0, wcap); for (let i = 0; i < pts.length - 1; i++) { const a0 = pts[i], b0 = pts[i + 1]; if (Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) < .5) continue; if (zones.some((q) => q.hard && [a0, b0, [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2]].some((p) => Math.hypot(p[0] - q.x, p[1] - q.z) < q.r - 8))) continue;
      for (const [a, b] of (solids.length ? clipSolid(a0, b0) : [[a0, b0]])) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .5) continue; segs.push({ a: a.slice(), b: b.slice(), type, w, kind, ow }); } } };
  const anchor = (D) => { let best = [D.cx, D.cz], bs = 1e18; for (let r = 0; r < 120; r += 12) for (let k = 0; k < 8; k++) { const x = D.cx + Math.cos(k * .785) * r, z = D.cz + Math.sin(k * .785) * r; if (Dm.at(x, z) !== D.id || T.heightAt(x, z) < 1.6) continue; const s = T.slopeAt(x, z) + r * .001; if (s < bs) { bs = s; best = [x, z]; } } return best; };
  const lm = (x, z) => zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r);
  /* rejilla maestra: un unico angulo y modulo U para toda la ciudad (los distritos usan multiplos de U, asi sus calles coinciden en los limites) */
  const U = Math.round(F.roads.spacing.residential_low * 1.25 / 2);
  let th0 = rng.range(-1, 1) * F.roads.gridAngleJitter * .6;
  if (pat === 'contour') { const gx = T.heightAt(core.x + 40, core.z) - T.heightAt(core.x - 40, core.z), gz = T.heightAt(core.x, core.z + 40) - T.heightAt(core.x, core.z - 40); if (Math.hypot(gx, gz) > .1) th0 = mod(Math.atan2(gz, gx) + Math.PI / 4, Math.PI / 2) - Math.PI / 4; }
  if (F.identity && F.identity.imperial && axis && axis.th0 !== undefined) th0 = axis.th0; /* Pulido 46: la rejilla maestra sigue el eje imperial de Kurita (la avenida cae sobre una linea de rejilla) */
  const frame = (th) => { const c = Math.cos(th), s = Math.sin(th); return { toL: (x, z) => [x * c + z * s, -x * s + z * c], fromL: (u, v) => [u * c - v * s, u * s + v * c] }; };
  const FR = frame(th0);
  const anchors = Dm.districts.filter((d) => d.cells > 20).map((d) => ({ d, p: anchor(d) }));
  /* las anclas de arteria se ajustan a la rejilla para que las rutas rectas/diagonales compartan vertices con las calles */
  for (const a of anchors) { const [u, v] = FR.toL(a.p[0], a.p[1]), U2 = 2 * U; let best = a.p, bs = 1e18;
    for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) { const pt = FR.fromL((Math.round(u / U2) + di) * U2, (Math.round(v / U2) + dj) * U2), x = pt[0], z = pt[1]; if (Math.abs(x) > T.size / 2 - 40 || Math.abs(z) > T.size / 2 - 40 || T.heightAt(x, z) < 1.6 || T.slopeAt(x, z) > .25 || lm(x, z)) continue; const s = Math.hypot(x - a.p[0], z - a.p[1]) + (Dm.at(x, z) === a.d.id ? 0 : 60); if (s < bs) { bs = s; best = pt; } }
    a.p = best; }
  const core0 = anchors.reduce((b, a) => (Math.hypot(a.p[0] - core.x, a.p[1] - core.z) < Math.hypot(b.p[0] - core.x, b.p[1] - core.z) ? a : b), anchors[0]);
  /* MST de arterias */
  const inT = new Set([core0]), edges = [];
  while (inT.size < anchors.length) { let bd = 1e18, be = null; for (const a of inT) for (const b of anchors) { if (inT.has(b)) continue; const d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]); if (d < bd) { bd = d; be = [a, b]; } } inT.add(be[1]); edges.push(be); }
  const have = new Set(edges.map(([a, b]) => a.d.id + '-' + b.d.id)); const extra = pat === 'radial' ? 2 : 1;
  for (const a of anchors) { const near = anchors.filter((b) => b !== a).sort((p, q) => Math.hypot(p.p[0] - a.p[0], p.p[1] - a.p[1]) - Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1])); let k = 0;
    for (const b of near) { if (k >= extra) break; if (have.has(a.d.id + '-' + b.d.id) || have.has(b.d.id + '-' + a.d.id)) continue; if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) > 380) continue; if (a.d.id % 2 === 0 || pat === 'radial') { edges.push([a, b]); have.add(a.d.id + '-' + b.d.id); k++; } } }
  if (pat === 'radial') for (const a of anchors) if (a !== core0 && Math.hypot(a.p[0] - core.x, a.p[1] - core.z) < 560 && !have.has(core0.d.id + '-' + a.d.id) && !have.has(a.d.id + '-' + core0.d.id)) edges.push([core0, a]);
  /* ruta entre dos puntos: A* sobre el coste del terreno, sustituido por una ruta de pocos tramos rectos/diagonales (a 0/45/90 grados de la rejilla) si cuesta casi lo mismo */
  const costAt = (x, z) => { const { res, n, half, cost } = G, i = Math.max(0, Math.min(n - 1, Math.floor((x + half) / res))), j = Math.max(0, Math.min(n - 1, Math.floor((z + half) / res))); return cost[j * n + i]; };
  const polyCost = (p) => { let c = 0; for (let i = 0; i < p.length - 1; i++) { const A = p[i], B = p[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), m = Math.max(1, Math.ceil(L / 6)); for (let k = 0; k < m; k++) c += costAt(A[0] + (B[0] - A[0]) * (k + .5) / m, A[1] + (B[1] - A[1]) * (k + .5) / m) * L / m; } return c; };
  const route = (a, b, r = 30) => {
    const ap = astar(G, a, b); if (!ap) return null; const cA = polyCost(ap), A = FR.toL(a[0], a[1]), B = FR.toL(b[0], b[1]), du = B[0] - A[0], dv = B[1] - A[1], au = Math.abs(du), av = Math.abs(dv), m = Math.min(au, av), su = Math.sign(du) || 1, sv = Math.sign(dv) || 1, lu = au >= av, span = Math.abs(au - av), ax = lu ? [su, 0] : [0, sv], cands = [];
    for (const f of [0, .25, .5, .75, 1]) { const p1 = [A[0] + ax[0] * span * f, A[1] + ax[1] * span * f], p2 = [p1[0] + su * m, p1[1] + sv * m]; cands.push([A, p1, p2, B]); }
    cands.push([A, [B[0], A[1]], B], [A, [A[0], B[1]], B]);
    let best = null, bc = 1e18; for (const c of cands) { const w = cleanPath(c.map((q) => FR.fromL(q[0], q[1]))); w[0] = a.slice(); w[w.length - 1] = b.slice(); const cc = polyCost(w) * (1 + .015 * (w.length - 2)); if (cc < bc) { bc = cc; best = w; } }
    if (best && bc <= cA * 1.25 + 30) return roundCorners(best, r);
    return roundCorners(cleanPath(simplify(ap, 16)), r); };
  for (const [a, b] of edges) { const path = route(a.p, b.p); if (!path) continue; const ta = a.d.type, tb = b.d.type; const type = (ta === 'military' || tb === 'military') ? 'military' : (ta === 'industrial' || tb === 'industrial') ? 'industrial' : 'main';
    { const st = arterialStyle(F, type, rw(rng, type)); addPoly(path, type, st.w, st.kind); } }
  /* acceso a hitos */
  for (const L of landmarks) { if (L.archetype === 'jp_palace_compound' || L.archetype === 'jp_plaza' || L.archetype === 'imperial_palace') continue; /* Pulido 46: su acceso es la avenida imperial */ let near = null, nd = 1e18; for (const s of segs) { const d = Math.hypot((s.a[0] + s.b[0]) / 2 - L.x, (s.a[1] + s.b[1]) / 2 - L.z); if (d < nd) { nd = d; near = s; } }
    if (near && nd > L.radius * .6) { const tgt = [(near.a[0] + near.b[0]) / 2, (near.a[1] + near.b[1]) / 2]; let st = [L.x, L.z]; if (L.archetype === 'landing_pad') { const dx = tgt[0] - L.x, dz = tgt[1] - L.z, dl = Math.hypot(dx, dz) || 1, rr = L.radius + 12; st = [L.x + dx / dl * rr, L.z + dz / dl * rr]; } const p = route(st, tgt, 18); if (p) { const as = accessStyle(F, L, rw(rng, 'access')); addPoly(p, as.type, as.w, as.kind); } } }
  /* clasificacion de un punto: [distrito, 0 libre | 1 pendiente fuerte (se puede cruzar) | 2 prohibido] */
  const classify = (x, z) => { if (Math.abs(x) > T.size / 2 - 20 || Math.abs(z) > T.size / 2 - 20) return [-1, 2]; const id = Dm.at(x, z); if (id < 0) return [-1, 2]; if (T.heightAt(x, z) <= 1.3 || lm(x, z)) return [id, 2]; const sl = T.slopeAt(x, z); return [id, sl < .22 ? 0 : sl < .45 ? 1 : 2]; };
  const IC = { T, F, Dm, core, zones, addPoly, classify, lm, axis, landmarks }, IDX = identityRoads(IC); /* Pulido 39: avenida ceremonial, anillos, ejes industriales */
  /* ---- calles locales regulares: rejilla maestra, lineas por distrito (k = cada cuantas lineas hay calle) ---- */
  const DI = new Map(); for (const D of Dm.districts) { const sp = F.roads.spacing[D.type]; if (!sp || D.cells < 12 || D.type === 'historical') continue;
    DI.set(D.id, { D, k: (D.type === 'industrial' || D.type === 'military' || D.type === 'spaceport') ? 4 : 2, th: (pat === 'plaza' && D.id % 3 === 0) ? th0 + Math.PI / 4 : th0 }); }
  const profile = (info, i, f) => { const D = info.D, h = hash(i, f + 3), h2 = hash(i, f + 11), r8 = mod(i, 8) === 0, r4 = mod(i, 4) === 0;
    if (D.type === 'industrial') return { type: 'industrial', w: q5(r8 ? 20 + h * 5 : 16 + h * 5), ow: 0 };
    if (D.type === 'military') return { type: 'military', w: q5(22 + h * 8), ow: 0 };
    if (r8) return { type: 'main', w: q5((pat === 'axial' && i === 0) ? 22 + h * 2 : 16 + h * 4), ow: 0 };
    if (D.type === 'spaceport') return { type: 'main', w: q5(12 + h * 1.5), ow: 0 };
    const biz = D.type === 'commercial' || D.type === 'government';
    if (r4) return biz ? { type: 'main', w: q5(14 + h * 4), ow: 0 } : { type: 'main', w: q5(12 + h * 1.5), ow: 0 };
    if (biz) return { type: 'main', w: q5(12 + h * 1.5), ow: 0 };
    if (h < .4) return { type: 'residential', w: q5(11 + h2 * 2), ow: 0 };
    if (h < .8) return { type: 'residential', w: q5(9 + h2 * 1.5), ow: (Math.floor(i / 4) + f) & 1 ? 1 : -1 };
    return { type: 'residential', w: q5(6.5 + h2 * 2), ow: 0 }; };
  const STEP = 8, RMAX = T.size === 1800 ? 1300 : Math.ceil(T.size * .72 / 8) * 8, groups = new Map(); for (const [id, info] of DI) (groups.get(info.th) || groups.set(info.th, new Map()).get(info.th)).set(id, info);
  for (const [th, ids] of groups) { const c = Math.cos(th), s = Math.sin(th), I = Math.ceil(RMAX / U) + 1;
    for (let f = 0; f < 2; f++) for (let i = -I; i <= I; i++) { const bx = f === 0 ? i * U * c : -i * U * s, bz = f === 0 ? i * U * s : i * U * c, dx = f === 0 ? -s : c, dz = f === 0 ? c : s;
      let run = null, soft = [], pp = null;
      const flush = () => { if (run && run.pts.length >= 2) { const a = run.pts[0], b = run.pts[run.pts.length - 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 24) { const pr = profile(ids.get(run.id), i, f); addPoly([a, b], pr.type, pr.w, 'local', pr.ow); } } run = null; soft = []; };
      for (let v = -RMAX; v <= RMAX; v += STEP) { const p = [bx + dx * v, bz + dz * v]; if (Math.abs(p[0]) > T.size / 2 || Math.abs(p[1]) > T.size / 2) { flush(); pp = null; continue; }
        const [id, st] = classify(p[0], p[1]), info = ids.get(id), allowed = !!info && mod(i, info.k) === 0;
        if (st === 2) flush();
        else if (!allowed) { if (run && pp) { run.pts.push([(pp[0] + p[0]) / 2, (pp[1] + p[1]) / 2]); } flush(); }
        else if (st === 1) { if (run && run.id === id && soft.length < 3) soft.push(p); else flush(); }
        else if (run) { if (run.id === id) { run.pts.push(...soft, p); soft = []; } else { const m = [(pp[0] + p[0]) / 2, (pp[1] + p[1]) / 2]; run.pts.push(m); const m0 = m; flush(); run = { id, pts: [m0, p] }; } }
        else run = { id, pts: [p] };
        pp = p; }
      flush(); } }
  /* casco antiguo: trazado organico (lineas ondulantes, estrechas y suavizadas) */
  for (const D of Dm.districts) { if (D.type !== 'historical' || D.cells < 12 || historicalStreets(D, IC)) continue; const sp = F.roads.spacing.historical * 1.3, ang = rng.range(-.6, .6), c = Math.cos(ang), s = Math.sin(ang), L = 420, id = D.id;
    const okh = (x, z) => Dm.at(x, z) === id && T.heightAt(x, z) > 1.3 && T.slopeAt(x, z) < .22 && !lm(x, z);
    for (let i = -Math.ceil(L / sp); i <= Math.ceil(L / sp); i++) for (let f = 0; f < 2; f++) { const u = i * sp + Math.sin(i * 12.9898 + D.id * 78.233 + f) * .14 * sp, amp = 3 + hash(i, f + D.id) * 5, lam = 120 + hash(i + 7, f) * 140, ph = hash(i, f + 5) * 6.283, w = rw(rng, 'pedestrian'); let cur = null;
      const end = () => { if (cur && cur.length > 4) { const sub = cur.filter((_, k) => k % 4 === 0 || k === cur.length - 1); addPoly(chaikin(sub), 'pedestrian', w, 'local'); } cur = null; };
      for (let k = 0; k <= 140; k++) { const v = (k / 140 - .5) * 2 * L, o = u + amp * Math.sin(ph + v / lam * 6.283), px = f ? D.cx + v * c - o * s : D.cx + o * c - v * s, pz = f ? D.cz + v * s + o * c : D.cz + o * s + v * c; if (okh(px, pz)) (cur || (cur = [])).push([px, pz]); else end(); } end(); } }
  /* patron radial: anillos poligonales suaves (los radios son las arterias hacia el nucleo); axial/grid ya van en la rejilla */
  if (pat === 'radial') {
    for (const rr of [260, 520, 780]) { const w = q5(14 + hash(rr, 9) * 3), N = Math.ceil(rr * 6.283 / 26); let cur = null; const end = () => { if (cur && cur.length > 3) addPoly(cur, 'main', w, 'local'); cur = null; };
      for (let k = 0; k <= N; k++) { const a = k / N * 6.283, x = core.x + Math.cos(a) * rr, z = core.z + Math.sin(a) * rr; if (classify(x, z)[1] < 2) (cur || (cur = [])).push([x, z]); else end(); } end(); } }
  /* ---- reparacion: prolonga los cabos sueltos hasta la calle mas cercana (o los une a un vertice proximo) ---- */
  const pathOk = (P, Q) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), n = Math.max(2, Math.ceil(L / 6)); for (let k = 1; k < n; k++) { const x = P[0] + (Q[0] - P[0]) * k / n, z = P[1] + (Q[1] - P[1]) * k / n; if (T.heightAt(x, z) < .6 || T.slopeAt(x, z) > .5 || zones.some((q) => Math.hypot(x - q.x, z - q.z) < (q.hard ? q.r - 8 : q.r))) return false; } return true; };
  for (let it = 0; it < 4; it++) { const g = planarize(segs, T, false), deg = new Int16Array(g.V.length); g.E.forEach((e) => { deg[e.a]++; deg[e.b]++; }); let added = 0;
    for (const e of g.E) { const v = deg[e.a] === 1 ? e.a : deg[e.b] === 1 ? e.b : -1; if (v < 0 || e.bridge) continue; const o = v === e.a ? e.b : e.a, P = g.V[v], Q = g.V[o], L = Math.hypot(P.x - Q.x, P.z - Q.z); if (L < 1) continue;
      const dx = (P.x - Q.x) / L, dz = (P.z - Q.z) / L, MAXE = 130; let bt = 1e18, bend = null;
      for (let si = 0; si < segs.length; si++) { if (si === e.si) continue; const s = segs[si], ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], den = dx * ez - dz * ex, sl = Math.hypot(ex, ez); if (Math.abs(den) < .25 * sl) continue;
        const wx = s.a[0] - P.x, wz = s.a[1] - P.z, t = (wx * ez - wz * ex) / den, u = (wx * dz - wz * dx) / den; if (t > 2.5 && t < bt && t <= MAXE && u >= -.001 && u <= 1.001) { bt = t; bend = [P.x + dx * t, P.z + dz * t]; } }
      if (bend && !pathOk([P.x, P.z], bend)) bend = null;
      if (!bend) { let bd = 55; for (const V of g.V) { if (V.id === v || V.id === o) continue; const d = Math.hypot(V.x - P.x, V.z - P.z); if (d >= bd || d < 2.5) continue; if (((V.x - P.x) * dx + (V.z - P.z) * dz) / d < .5) continue; if (!pathOk([P.x, P.z], [V.x, V.z])) continue; bd = d; bend = [V.x, V.z]; } }
      if (!bend) continue; const ow = e.ow ? (v === e.b ? 1 : -1) * e.ow : 0; segs.push({ a: [P.x, P.z], b: bend, type: e.type, w: e.w, kind: e.kind, ow }); added++; }
    if (!added) break; }
  return { segs, G, ident: IDX };
}

/* Planarizacion: cruces, T y fusion de vertices */
export function planarize(segs, T, refine = true) {
  let g = planarizeOnce(segs, T);
  /* segunda pasada: la fusion de vertices puede dejar cruces sin nodo; se vuelven a cortar las aristas resultantes */
  for (let k = 0; refine && k < 2; k++) { const s2 = g.E.map((e) => ({ a: [g.V[e.a].x, g.V[e.a].z], b: [g.V[e.b].x, g.V[e.b].z], w: e.w, type: e.type, kind: e.kind, ow: e.ow })), g2 = planarizeOnce(s2, T); if (g2.E.length === g.E.length) { g = g2; break; } g = g2; }
  return g;
}
function planarizeOnce(segs, T) {
  const cell = 40, hash = new Map(), key = (i, j) => i * 100003 + j, add = (s, idx) => { const x0 = Math.floor(Math.min(s.a[0], s.b[0]) / cell), x1 = Math.floor(Math.max(s.a[0], s.b[0]) / cell), z0 = Math.floor(Math.min(s.a[1], s.b[1]) / cell), z1 = Math.floor(Math.max(s.a[1], s.b[1]) / cell);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = key(i, j); (hash.get(k) || hash.set(k, []).get(k)).push(idx); } };
  segs.forEach(add);
  const cuts = segs.map(() => [0, 1]), seen = new Set();
  const inter = (p, q) => { const rx = p.b[0] - p.a[0], rz = p.b[1] - p.a[1], sx = q.b[0] - q.a[0], sz = q.b[1] - q.a[1], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) return null; const t = ((q.a[0] - p.a[0]) * sz - (q.a[1] - p.a[1]) * sx) / den, u = ((q.a[0] - p.a[0]) * rz - (q.a[1] - p.a[1]) * rx) / den; if (t < -.001 || t > 1.001 || u < -.001 || u > 1.001) return null; return [t, u]; };
  const proj = (s, pt) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((pt[0] - s.a[0]) * dx + (pt[1] - s.a[1]) * dz) / L2)); return [t, Math.hypot(s.a[0] + dx * t - pt[0], s.a[1] + dz * t - pt[1])]; };
  for (const list of hash.values()) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) { const i = list[a], j = list[b], k = i < j ? i * 1e6 + j : j * 1e6 + i; if (seen.has(k)) continue; seen.add(k); const p = segs[i], q = segs[j]; const r = inter(p, q); if (r) { cuts[i].push(r[0]); cuts[j].push(r[1]); }
      for (const [s, si, o, oi] of [[p, i, q, j], [q, j, p, i]]) for (const e of [o.a, o.b]) { const [t, d] = proj(s, e); if (d < 4 && t > .001 && t < .999) cuts[si].push(t); } }
  const V = [], vh = new Map(), vk = (x, z) => Math.round(x / 3) + ',' + Math.round(z / 3);
  const vert = (x, z) => { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const l = vh.get((Math.round(x / 3) + dx) + ',' + (Math.round(z / 3) + dz)); if (l) for (const id of l) if (Math.hypot(V[id].x - x, V[id].z - z) < 3.2) return id; } const id = V.length; V.push({ id, x, z }); const k = vk(x, z); (vh.get(k) || vh.set(k, []).get(k)).push(id); return id; };
  const E = [], emap = new Map();
  segs.forEach((s, i) => { const ts = [...new Set(cuts[i].map((t) => Math.round(t * 1e4) / 1e4))].sort((a, b) => a - b); for (let k = 0; k < ts.length - 1; k++) { const A = [s.a[0] + (s.b[0] - s.a[0]) * ts[k], s.a[1] + (s.b[1] - s.a[1]) * ts[k]], B = [s.a[0] + (s.b[0] - s.a[0]) * ts[k + 1], s.a[1] + (s.b[1] - s.a[1]) * ts[k + 1]];
      const a = vert(A[0], A[1]), b = vert(B[0], B[1]); if (a === b) continue; const kk = a < b ? a + '-' + b : b + '-' + a; const ex = emap.get(kk); const eff = s.ow ? (ex && ex.a === a ? s.ow : -s.ow) : 0; if (ex) { if (s.kind === 'imperial') { ex.kind = 'imperial'; ex.w = s.w; ex.type = s.type; ex.ow = 0; } else if (ex.kind === 'imperial') { /* la avenida imperial manda sobre tramos coincidentes */ } else if (s.w > ex.w) { ex.w = s.w; ex.type = s.type; ex.ow = eff; } else if (eff !== ex.ow) ex.ow = 0; continue; }
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], water = T.heightAt(mid[0], mid[1]) < .15 || T.heightAt(A[0], A[1]) < .15 || T.heightAt(B[0], B[1]) < .15; const e = { id: E.length, a, b, w: s.w, type: s.type, kind: s.kind, bridge: water, ow: s.ow || 0, si: i }; emap.set(kk, e); E.push(e); } });
  return { V, E };
}
export function roadGraph(g, T, F, axis) {
  /* componente principal, limpieza de tramos cortos aislados y datos de navegacion */
  /* los puentes son tramos rectos: se funden las cadenas de nodos de grado 2 que solo unen tramos de puente */
  { let ch = true; while (ch) { ch = false; const adj0 = new Map(); g.E.forEach((e) => { for (const v of [e.a, e.b]) (adj0.get(v) || adj0.set(v, []).get(v)).push(e); });
      for (const [v, es] of adj0) { if (es.length !== 2 || !es[0].bridge || !es[1].bridge || es[0] === es[1]) continue; const o0 = es[0].a === v ? es[0].b : es[0].a, o1 = es[1].a === v ? es[1].b : es[1].a; if (o0 === o1) continue;
        const wide = es[0].w >= es[1].w ? es[0] : es[1]; g.E = g.E.filter((e) => e !== es[0] && e !== es[1]); g.E.push({ id: g.E.length, a: o0, b: o1, w: wide.w, type: wide.type, kind: wide.kind, bridge: true, ow: 0 }); ch = true; break; } } }
  /* puentes que no cruzan un rio de orilla a orilla: se quitan (o se vuelven calle normal) */
  { const dg = new Map(); g.E.forEach((e) => { for (const v of [e.a, e.b]) dg.set(v, (dg.get(v) || 0) + 1); });
    g.E = g.E.filter((e) => { if (!e.bridge) return true; const A = g.V[e.a], B = g.V[e.b], L = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(2, Math.ceil(L / 2)); let wet = 0, run = 0, best = 0; const w0 = T.heightAt(A.x, A.z) < .15, w1 = T.heightAt(B.x, B.z) < .15;
      for (let i = 0; i <= n; i++) { const t = i / n; if (T.heightAt(A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t) < .15) { wet++; run++; best = Math.max(best, run); } else run = 0; }
      const crosses = !w0 && !w1 && best * 2 >= 8 && wet / (n + 1) >= .2; if (crosses) return true;
      if (dg.get(e.a) > 1 && dg.get(e.b) > 1) { dg.set(e.a, dg.get(e.a) - 1); dg.set(e.b, dg.get(e.b) - 1); return false; } e.bridge = best * 2 >= 8; return true; }); }
  /* fusion de tramos muy cortos (<12,5 m, fuera de puentes): evita aristas minusculas en cruces oblicuos */
  { const bv = new Set(); g.E.forEach((e) => { if (e.bridge) { bv.add(e.a); bv.add(e.b); } }); const rep = g.V.map((_, i) => i), find = (x) => { while (rep[x] !== x) { rep[x] = rep[rep[x]]; x = rep[x]; } return x; };
    const ord = g.E.filter((e) => !e.bridge).map((e) => [Math.hypot(g.V[e.a].x - g.V[e.b].x, g.V[e.a].z - g.V[e.b].z), e]).sort((p, q) => p[0] - q[0]);
    for (const [, e] of ord) { const a = find(e.a), b = find(e.b); if (a === b || (bv.has(a) && bv.has(b))) continue; const A = g.V[a], B = g.V[b]; if (Math.hypot(A.x - B.x, A.z - B.z) >= 12.5) continue; if (bv.has(b)) { rep[a] = b; continue; } if (!bv.has(a)) { A.x = (A.x + B.x) / 2; A.z = (A.z + B.z) / 2; } rep[b] = a; }
    const map = new Map(), E = []; for (const e of g.E) { const a = find(e.a), b = find(e.b); if (a === b) continue; const k = a < b ? a + '-' + b : b + '-' + a, ex = map.get(k);
      if (ex) { const o2 = e.ow * (ex.a === a ? 1 : -1); if (e.kind === 'imperial' && ex.kind !== 'imperial') { ex.kind = 'imperial'; ex.w = e.w; ex.type = e.type; ex.ow = 0; } else if (ex.kind === 'imperial') { /* manda la avenida */ } else if (e.w > ex.w) { ex.w = e.w; ex.type = e.type; ex.ow = o2; } else if (o2 !== ex.ow) ex.ow = 0; continue; }
      const ne = { ...e, a, b }; map.set(k, ne); E.push(ne); }
    g.E = E; }
  /* poda de espolones: tramos cortos (<45 m) que cuelgan de un cruce y acaban en un cabo suelto */
  for (let r = 0; r < 3; r++) { const dg = new Int16Array(g.V.length); g.E.forEach((e) => { dg[e.a]++; dg[e.b]++; }); const n0 = g.E.length;
    g.E = g.E.filter((e) => { if (e.bridge) return true; const L = Math.hypot(g.V[e.a].x - g.V[e.b].x, g.V[e.a].z - g.V[e.b].z); return !(L < 45 && ((dg[e.a] === 1 && dg[e.b] >= 3) || (dg[e.b] === 1 && dg[e.a] >= 3))); }); if (g.E.length === n0) break; }
  /* cruces residuales (por fusion de vertices): se parte cada par de aristas en el punto de cruce */
  for (let pass = 0; pass < 3; pass++) { let n = 0; const V = g.V;
    for (let i = 0; i < g.E.length; i++) { const e1 = g.E[i]; if (e1.bridge) continue; const A = V[e1.a], B = V[e1.b];
      for (let j = i + 1; j < g.E.length; j++) { const e2 = g.E[j]; if (e2.bridge || e2.a === e1.a || e2.a === e1.b || e2.b === e1.a || e2.b === e1.b) continue; const C = V[e2.a], D = V[e2.b];
        if (Math.max(A.x, B.x) < Math.min(C.x, D.x) || Math.max(C.x, D.x) < Math.min(A.x, B.x) || Math.max(A.z, B.z) < Math.min(C.z, D.z) || Math.max(C.z, D.z) < Math.min(A.z, B.z)) continue;
        const r = (B.x - A.x) * (D.z - C.z) - (B.z - A.z) * (D.x - C.x); if (Math.abs(r) < 1e-9) continue; const t = ((C.x - A.x) * (D.z - C.z) - (C.z - A.z) * (D.x - C.x)) / r, u = ((C.x - A.x) * (B.z - A.z) - (C.z - A.z) * (B.x - A.x)) / r; if (t <= .005 || t >= .995 || u <= .005 || u >= .995) continue;
        const nv = V.length; V.push({ id: nv, x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t }); g.E[i] = { ...e1, b: nv }; g.E.push({ ...e1, a: nv, b: e1.b }); g.E[j] = { ...e2, b: nv }; g.E.push({ ...e2, a: nv, b: e2.b }); n++; break; } }
    if (!n) break; }
  /* componente principal + limpieza final de puentes (Pulido 42): un puente solo se conserva si AMBOS extremos estan en tierra
     (fuera del agua) y conectados a la red (grado >= 2); si no, se elimina (mejor sin puente que roto) y se repite */
  let E2 = g.E, comp, best;
  for (let it = 0; it < 12; it++) {
    const adj = g.V.map(() => []); E2.forEach((e) => { adj[e.a].push(e); adj[e.b].push(e); });
    comp = new Int32Array(g.V.length).fill(-1); best = -1; let bc = 0, nc = 0;
    for (let s = 0; s < g.V.length; s++) { if (comp[s] >= 0 || !adj[s].length) continue; let c = 0; const st = [s]; comp[s] = nc; while (st.length) { const u = st.pop(); c++; for (const e of adj[u]) { const v = e.a === u ? e.b : e.a; if (comp[v] < 0) { comp[v] = nc; st.push(v); } } } if (c > bc) { bc = c; best = nc; } nc++; }
    const main = E2.filter((e) => comp[e.a] === best), dg = new Int16Array(g.V.length); main.forEach((e) => { dg[e.a]++; dg[e.b]++; });
    const wet = (v) => T.heightAt(g.V[v].x, g.V[v].z) < .2, bad = (e) => e.bridge && (wet(e.a) || wet(e.b) || dg[e.a] < 2 || dg[e.b] < 2);
    const next = main.filter((e) => !bad(e)); if (next.length === main.length) { E2 = main; break; } E2 = next; }
  /* Pulido 46: la avenida imperial de Kurita queda recta: sus vertices se proyectan sobre el eje (la fusion de vertices cercanos la desviaba hasta ~8 m) */
  if (axis && F.identity && F.identity.imperial) { const done = new Set(); for (const e of E2) { if (e.kind !== 'imperial') continue; for (const v of [e.a, e.b]) { if (done.has(v)) continue; done.add(v); const P = g.V[v], o = -(P.x - axis.ox) * axis.dz + (P.z - axis.oz) * axis.dx; if (Math.abs(o) < 14) { P.x += o * axis.dz; P.z -= o * axis.dx; } } } }
  const used = new Map(); E2.forEach((e) => { [e.a, e.b].forEach((v) => { if (!used.has(v)) used.set(v, used.size); }); });
  const V2 = []; used.forEach((nid, v) => { V2[nid] = { id: nid, x: g.V[v].x, z: g.V[v].z, y: T.heightAt(g.V[v].x, g.V[v].z) }; });
  const E3 = E2.map((e, i) => { const a = used.get(e.a), b = used.get(e.b), len = Math.hypot(V2[a].x - V2[b].x, V2[a].z - V2[b].z); return { id: 'road_' + String(i).padStart(4, '0'), a, b, width: e.w, type: e.bridge ? 'bridge' : e.type, kind: e.kind, length: len, bridge: !!e.bridge, ...streetProfile(e.bridge ? 'bridge' : e.type, e.w, e.bridge ? 0 : (e.ow || 0)), oneway: e.bridge ? 0 : (e.ow || 0),
    mechPassable: e.w >= 12 && e.type !== 'pedestrian' && !(e.type === 'residential' && F.id === 'kurita' && e.w < 9), vehiclePassable: e.w >= 5.5, slope: Math.abs(V2[a].y - V2[b].y) / Math.max(1, len) }; });
  return { nodes: V2, edges: E3 };
}
/* mascara de calzada/acera a 2 m para parcelas y minimapa */
export function roadMask(graph, size = 1800) {
  const n = Math.ceil(size / R_RES), half = size / 2, mask = new Uint8Array(n * n); const nodes = graph.nodes;
  for (const e of graph.edges) { const A = nodes[e.a], B = nodes[e.b], hw = e.width / 2, sw = hw + 3, x0 = Math.floor((Math.min(A.x, B.x) - sw + half) / R_RES), x1 = Math.ceil((Math.max(A.x, B.x) + sw + half) / R_RES), z0 = Math.floor((Math.min(A.z, B.z) - sw + half) / R_RES), z1 = Math.ceil((Math.max(A.z, B.z) + sw + half) / R_RES), dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, z0); j <= Math.min(n - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(n - 1, x1); i++) { const x = -half + (i + .5) * R_RES, z = -half + (j + .5) * R_RES, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / L2)), d = Math.hypot(A.x + dx * t - x, A.z + dz * t - z); if (d <= hw) mask[j * n + i] = 2; else if (d <= sw && mask[j * n + i] === 0) mask[j * n + i] = 1; } }
  /* Pulido 51: el anillo de cada rotonda (disco de radio R + 3 m de acera) tambien es calzada para parcelas y edificios (con R hasta 22 m sobresale de las calles que confluyen) */
  for (const r of graph.roundabouts || []) { const m = r.radius + 3, i0 = Math.max(0, Math.floor((r.x - m + half) / R_RES)), i1 = Math.min(n - 1, Math.ceil((r.x + m + half) / R_RES)), j0 = Math.max(0, Math.floor((r.z - m + half) / R_RES)), j1 = Math.min(n - 1, Math.ceil((r.z + m + half) / R_RES));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(-half + (i + .5) * R_RES - r.x, -half + (j + .5) * R_RES - r.z); if (d <= r.radius) mask[j * n + i] = 2; else if (d <= m && mask[j * n + i] === 0) mask[j * n + i] = 1; } }
  return { mask, n, res: R_RES, half, at: (x, z) => { const i = Math.floor((x + half) / R_RES), j = Math.floor((z + half) / R_RES); return i < 0 || j < 0 || i >= n || j >= n ? 0 : mask[j * n + i]; } };
}
