/* Red viaria: arterias (A* sobre el terreno) + calles locales por patron de facción, planarizada en un grafo. */
const R_RES = 2;
export const ROAD_W = { pedestrian: [3, 6], residential: [6, 10], main: [12, 20], industrial: [15, 25], military: [20, 35], bridge: [12, 16], access: [8, 12] };
const rw = (rng, t) => { const [a, b] = ROAD_W[t]; return Math.round(rng.range(a, b) * 2) / 2; };

class Heap { constructor() { this.a = []; } push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; } get size() { return this.a.length; } }

export function buildCostGrid(T, zones, Dm) {
  const res = 12, n = Math.ceil(1800 / res), half = 900, cost = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + (i + .5) * res, z = -half + (j + .5) * res, h = T.heightAt(x, z), s = T.slopeAt(x, z); let c = 1;
    if (h < .15) c = 14; else if (h < 1) c = 2.5; if (s > .3) c += 60; else c += Math.pow(s / .1, 2) * 1.2; if (s > .55) c = 1e6;
    for (const q of zones) if (Math.hypot(q.x - x, q.z - z) < q.r) c += q.hard ? 900 : 5; if (Math.abs(x) > 860 || Math.abs(z) > 860) c = 1e6; cost[j * n + i] = c; }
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

export function generateRoads(T, F, Dm, core, landmarks, zones, rng) {
  const segs = [], G = buildCostGrid(T, zones, Dm);
  const addPoly = (pts, type, w, kind) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .5) continue; if (zones.some((q) => q.hard && [a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]].some((p) => Math.hypot(p[0] - q.x, p[1] - q.z) < q.r - 8))) continue; segs.push({ a: a.slice(), b: b.slice(), type, w, kind }); } };
  const anchor = (D) => { let best = [D.cx, D.cz], bs = 1e18; for (let r = 0; r < 120; r += 12) for (let k = 0; k < 8; k++) { const x = D.cx + Math.cos(k * .785) * r, z = D.cz + Math.sin(k * .785) * r; if (Dm.at(x, z) !== D.id || T.heightAt(x, z) < 1.6) continue; const s = T.slopeAt(x, z) + r * .001; if (s < bs) { bs = s; best = [x, z]; } } return best; };
  const anchors = Dm.districts.filter((d) => d.cells > 20).map((d) => ({ d, p: anchor(d) }));
  const core0 = anchors.reduce((b, a) => (Math.hypot(a.p[0] - core.x, a.p[1] - core.z) < Math.hypot(b.p[0] - core.x, b.p[1] - core.z) ? a : b), anchors[0]);
  /* MST de arterias */
  const inT = new Set([core0]), edges = [];
  while (inT.size < anchors.length) { let bd = 1e18, be = null; for (const a of inT) for (const b of anchors) { if (inT.has(b)) continue; const d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]); if (d < bd) { bd = d; be = [a, b]; } } inT.add(be[1]); edges.push(be); }
  const have = new Set(edges.map(([a, b]) => a.d.id + '-' + b.d.id)); const extra = F.roads.pattern === 'radial' ? 99 : 1;
  for (const a of anchors) { const near = anchors.filter((b) => b !== a).sort((p, q) => Math.hypot(p.p[0] - a.p[0], p.p[1] - a.p[1]) - Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1])); let k = 0;
    for (const b of near) { if (k >= extra) break; if (have.has(a.d.id + '-' + b.d.id) || have.has(b.d.id + '-' + a.d.id)) continue; if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) > 380) continue; if (a.d.id % 2 === 0 || F.roads.pattern === 'radial') { edges.push([a, b]); have.add(a.d.id + '-' + b.d.id); k++; } } }
  if (F.roads.pattern === 'radial') for (const a of anchors) if (a !== core0 && Math.hypot(a.p[0] - core.x, a.p[1] - core.z) < 560 && !have.has(core0.d.id + '-' + a.d.id) && !have.has(a.d.id + '-' + core0.d.id)) edges.push([core0, a]);
  const arterialPaths = [];
  for (const [a, b] of edges) { const path = astar(G, a.p, b.p); if (!path) continue; const ta = a.d.type, tb = b.d.type; const type = (ta === 'military' || tb === 'military') ? 'military' : (ta === 'industrial' || tb === 'industrial') ? 'industrial' : 'main';
    addPoly(chaikin(path), type, rw(rng, type), 'arterial'); arterialPaths.push(path); }
  /* acceso a hitos */
  for (const L of landmarks) { let near = null, nd = 1e18; for (const s of segs) { const d = Math.hypot((s.a[0] + s.b[0]) / 2 - L.x, (s.a[1] + s.b[1]) / 2 - L.z); if (d < nd) { nd = d; near = s; } }
    if (near && nd > L.radius * .6) { const tgt = [(near.a[0] + near.b[0]) / 2, (near.a[1] + near.b[1]) / 2]; let st = [L.x, L.z]; if (L.archetype === 'landing_pad') { const dx = tgt[0] - L.x, dz = tgt[1] - L.z, dl = Math.hypot(dx, dz) || 1, rr = L.radius + 12; st = [L.x + dx / dl * rr, L.z + dz / dl * rr]; } const p = astar(G, st, tgt); if (p) addPoly(chaikin(p), 'main', rw(rng, 'access'), 'access'); } }
  /* calles locales */
  const half = 900, lm = (x, z) => zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r);
  const okPt = (x, z, id) => Dm.at(x, z) === id && T.heightAt(x, z) > 1.3 && T.slopeAt(x, z) < .22 && !lm(x, z);
  const runs = (id, f, N, type, w) => { let cur = null; for (let k = 0; k <= N; k++) { const p = f(k / N); const ok = okPt(p[0], p[1], id); if (ok) { (cur || (cur = [])).push(p); } else if (cur) { if (cur.length > 4) addPoly([cur[0], cur[cur.length - 1]], type, w, 'local'); cur = null; } } if (cur && cur.length > 4) addPoly([cur[0], cur[cur.length - 1]], type, w, 'local'); };
  for (const D of Dm.districts) { const sp = F.roads.spacing[D.type] * 1.3; if (!sp || D.cells < 12) continue; const pat = F.roads.pattern;
    let ang = rng.range(-1, 1) * F.roads.gridAngleJitter;
    if (pat === 'contour') { const gx = T.heightAt(D.cx + 4, D.cz) - T.heightAt(D.cx - 4, D.cz), gz = T.heightAt(D.cx, D.cz + 4) - T.heightAt(D.cx, D.cz - 4); if (Math.hypot(gx, gz) > .05) ang = Math.atan2(gx, -gz) + rng.range(-.2, .2); }
    if (pat === 'radial') ang = Math.atan2(D.cz - core.z, D.cx - core.x);
    if (pat === 'plaza') ang = rng.range(-.7, .7);
    const c = Math.cos(ang), s = Math.sin(ang), L = 420, local = D.type === 'historical' ? 'pedestrian' : 'residential', wRes = D.type === 'industrial' ? 'industrial' : D.type === 'military' ? 'military' : local;
    const jitter = (i, k) => Math.sin(i * 12.9898 + D.id * 78.233 + k) * .12 * sp;
    for (let i = -Math.ceil(L / sp); i <= Math.ceil(L / sp); i++) { const u = i * sp + jitter(i, 1), type = (D.type !== 'historical' && i % 3 === 0) ? 'main' : wRes, w = type === 'main' ? Math.min(14, rw(rng, 'main')) : rw(rng, wRes === 'residential' || wRes === 'pedestrian' ? wRes : wRes);
      const f = (t) => { const v = (t - .5) * 2 * L, px = D.cx + u * c - v * s, pz = D.cz + u * s + v * c; return [px, pz]; }; runs(D.id, f, 140, type, w);
      const v2 = i * sp * 1.0 + jitter(i, 2); const g2 = (t) => { const uu = (t - .5) * 2 * L, px = D.cx + uu * c - v2 * s, pz = D.cz + uu * s + v2 * c; return [px, pz]; }; runs(D.id, g2, 140, (i % 3 === 0 && D.type !== 'historical') ? 'main' : wRes, wRes === 'residential' || wRes === 'pedestrian' ? rw(rng, wRes) : rw(rng, wRes)); }
    if (pat === 'radial' || pat === 'plaza') for (let rr = 90; rr < 800; rr += pat === 'radial' ? 120 : 160) { const f = (t) => [core.x + Math.cos(t * 6.283) * rr, core.z + Math.sin(t * 6.283) * rr]; runs(D.id, f, Math.ceil(rr * 6.283 / 6), 'residential', rw(rng, 'residential')); } }
  return { segs, G };
}

/* Planarizacion: cruces, T y fusion de vertices */
export function planarize(segs, T) {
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
      const a = vert(A[0], A[1]), b = vert(B[0], B[1]); if (a === b) continue; const kk = a < b ? a + '-' + b : b + '-' + a; const ex = emap.get(kk); if (ex) { if (s.w > ex.w) { ex.w = s.w; ex.type = s.type; } continue; }
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], water = T.heightAt(mid[0], mid[1]) < .15 || T.heightAt(A[0], A[1]) < .15 || T.heightAt(B[0], B[1]) < .15; const e = { id: E.length, a, b, w: s.w, type: s.type, kind: s.kind, bridge: water }; emap.set(kk, e); E.push(e); } });
  return { V, E };
}
export function roadGraph(g, T, F) {
  /* componente principal, limpieza de tramos cortos aislados y datos de navegacion */
  /* los puentes son tramos rectos: se funden las cadenas de nodos de grado 2 que solo unen tramos de puente */
  { let ch = true; while (ch) { ch = false; const adj0 = new Map(); g.E.forEach((e) => { for (const v of [e.a, e.b]) (adj0.get(v) || adj0.set(v, []).get(v)).push(e); });
      for (const [v, es] of adj0) { if (es.length !== 2 || !es[0].bridge || !es[1].bridge || es[0] === es[1]) continue; const o0 = es[0].a === v ? es[0].b : es[0].a, o1 = es[1].a === v ? es[1].b : es[1].a; if (o0 === o1) continue;
        const wide = es[0].w >= es[1].w ? es[0] : es[1]; g.E = g.E.filter((e) => e !== es[0] && e !== es[1]); g.E.push({ id: g.E.length, a: o0, b: o1, w: wide.w, type: wide.type, kind: wide.kind, bridge: true }); ch = true; break; } } }
  /* puentes que no cruzan un rio de orilla a orilla: se quitan (o se vuelven calle normal) */
  { const dg = new Map(); g.E.forEach((e) => { for (const v of [e.a, e.b]) dg.set(v, (dg.get(v) || 0) + 1); });
    g.E = g.E.filter((e) => { if (!e.bridge) return true; const A = g.V[e.a], B = g.V[e.b], L = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(2, Math.ceil(L / 2)); let wet = 0, run = 0, best = 0; const w0 = T.heightAt(A.x, A.z) < .15, w1 = T.heightAt(B.x, B.z) < .15;
      for (let i = 0; i <= n; i++) { const t = i / n; if (T.heightAt(A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t) < .15) { wet++; run++; best = Math.max(best, run); } else run = 0; }
      const crosses = !w0 && !w1 && best * 2 >= 8 && wet / (n + 1) >= .2; if (crosses) return true;
      if (dg.get(e.a) > 1 && dg.get(e.b) > 1) { dg.set(e.a, dg.get(e.a) - 1); dg.set(e.b, dg.get(e.b) - 1); return false; } e.bridge = best * 2 >= 8; return true; }); }
  const adj = g.V.map(() => []); g.E.forEach((e) => { adj[e.a].push(e); adj[e.b].push(e); });
  const comp = new Int32Array(g.V.length).fill(-1); let best = -1, bc = 0, nc = 0; const sizes = [];
  for (let s = 0; s < g.V.length; s++) { if (comp[s] >= 0 || !adj[s].length) continue; let c = 0; const st = [s]; comp[s] = nc; while (st.length) { const u = st.pop(); c++; for (const e of adj[u]) { const v = e.a === u ? e.b : e.a; if (comp[v] < 0) { comp[v] = nc; st.push(v); } } } sizes.push(c); if (c > bc) { bc = c; best = nc; } nc++; }
  const E2 = g.E.filter((e) => comp[e.a] === best);
  const used = new Map(); E2.forEach((e) => { [e.a, e.b].forEach((v) => { if (!used.has(v)) used.set(v, used.size); }); });
  const V2 = []; used.forEach((nid, v) => { V2[nid] = { id: nid, x: g.V[v].x, z: g.V[v].z, y: T.heightAt(g.V[v].x, g.V[v].z) }; });
  const E3 = E2.map((e, i) => { const a = used.get(e.a), b = used.get(e.b), len = Math.hypot(V2[a].x - V2[b].x, V2[a].z - V2[b].z); return { id: 'road_' + String(i).padStart(4, '0'), a, b, width: e.w, type: e.bridge ? 'bridge' : e.type, kind: e.kind, length: len, bridge: !!e.bridge,
    mechPassable: e.w >= 12 && e.type !== 'pedestrian' && !(e.type === 'residential' && F.id === 'kurita' && e.w < 9), vehiclePassable: e.w >= 5.5, slope: Math.abs(V2[a].y - V2[b].y) / Math.max(1, len) }; });
  return { nodes: V2, edges: E3 };
}
/* mascara de calzada/acera a 2 m para parcelas y minimapa */
export function roadMask(graph, size = 1800) {
  const n = Math.ceil(size / R_RES), half = size / 2, mask = new Uint8Array(n * n); const nodes = graph.nodes;
  for (const e of graph.edges) { const A = nodes[e.a], B = nodes[e.b], hw = e.width / 2, sw = hw + 3, x0 = Math.floor((Math.min(A.x, B.x) - sw + half) / R_RES), x1 = Math.ceil((Math.max(A.x, B.x) + sw + half) / R_RES), z0 = Math.floor((Math.min(A.z, B.z) - sw + half) / R_RES), z1 = Math.ceil((Math.max(A.z, B.z) + sw + half) / R_RES), dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, z0); j <= Math.min(n - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(n - 1, x1); i++) { const x = -half + (i + .5) * R_RES, z = -half + (j + .5) * R_RES, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / L2)), d = Math.hypot(A.x + dx * t - x, A.z + dz * t - z); if (d <= hw) mask[j * n + i] = 2; else if (d <= sw && mask[j * n + i] === 0) mask[j * n + i] = 1; } }
  return { mask, n, res: R_RES, half, at: (x, z) => { const i = Math.floor((x + half) / R_RES), j = Math.floor((z + half) / R_RES); return i < 0 || j < 0 || i >= n || j >= n ? 0 : mask[j * n + i]; } };
}
