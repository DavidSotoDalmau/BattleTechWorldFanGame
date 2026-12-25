/* Planeta · red de carreteras entre asentamientos del mismo continente. Puro, sin THREE.
   MST sobre ciudades grandes/medianas + aristas extra (vecinos cercanos) + ramales de pueblos/aldeas a la red; rutas A* sobre la malla global con coste por pendiente y bioma,
   rios solo por celdas de cruce (puente si caudal alto, vado si bajo), nunca por mar/lago; polilineas suavizadas (Chaikin) y remuestreadas cada ~24 m;
   perfil de diseño con pendiente limitada (<= 9 %) y terraplen/desmonte. Coherente a cualquier LOD: los datos son globales, no del parche. */
import { clamp, hash3 } from './noise3.js';
import { Heap } from './hydrology.js';

export const ROAD_KINDS = {
  autopista: { id: 'autopista', hw: 10, sh: 14 },
  principal: { id: 'principal', hw: 6.5, sh: 10 },
  secundaria: { id: 'secundaria', hw: 5, sh: 8 },
  camino: { id: 'camino', hw: 3.5, sh: 6 },
};
const KIND_LIST = ['autopista', 'principal', 'secundaria', 'camino'];
export const DS = 24; // separacion de muestras (m)
const MAXGRADE = .09;

export function planRoads(ctx) {
  const { P, G, F, h, cont, hyd, rv, list, tc, mc } = ctx, M = G.M, R = P.R, S = P.S, sqS = Math.max(.6, Math.sqrt(S));
  const t0 = performance.now();
  const mul = new Float32Array(M), pass = new Uint8Array(M), bridgeAcc = 28 * 1, used = new Uint8Array(M);
  for (let c = 0; c < M; c++) {
    const t = tc[c], m = mc[c]; let k = 1; if (t < .12) k *= 3; else if (t < .24) k *= 1.4; if (h[c] > 2500 * S) k *= 1.8; else if (h[c] > 1400 * S) k *= 1.3; if (m > .85 && t > .5) k *= 1.3; if (m < .2) k *= 1.1; if (hyd.salt[c]) k *= 1.5; mul[c] = k;
    pass[c] = h[c] > 8 * S && !hyd.lake[c] && cont[c] >= 0 ? 1 : 0;
  }
  // pares diagonales prohibidos: movimientos que cruzarian un segmento de rio sin pasar por una celda de rio
  const forb = new Set(), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dirOf = (c) => [G.dir[3 * c], G.dir[3 * c + 1], G.dir[3 * c + 2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let a = 0; a < M; a++) {
    if (!rv.isR[a]) continue; const b = hyd.parent[a]; if (b < 0 || hyd.ocean[b]) continue; const na = new Set(G.neighbors(a)), common = G.neighbors(b).filter((x) => na.has(x)); if (common.length < 2) continue;
    const A = dirOf(a), B = dirOf(b), nAB = cross(A, B);
    for (let i = 0; i < common.length; i++) for (let j = i + 1; j < common.length; j++) { const c1 = common[i], c2 = common[j]; if (!G.neighbors(c1).includes(c2)) continue; const C1 = dirOf(c1), C2 = dirOf(c2), nC = cross(C1, C2);
      if (dot(nAB, C1) * dot(nAB, C2) < 0 && dot(nC, A) * dot(nC, B) < 0) { forb.add(c1 * M + c2); forb.add(c2 * M + c1); } }
  }
  const g = new Float64Array(M), prev = new Int32Array(M), stamp = new Uint32Array(M); let run = 0;
  function astar(start, goalSet, goalCell, margin) {
    run++; const heap = Heap(M), gd = goalCell >= 0 ? dirOf(goalCell) : null; g[start] = 0; prev[start] = -1; stamp[start] = run; heap.push(0, start);
    const hh = (c) => (gd ? Math.acos(clamp(G.dir[3 * c] * gd[0] + G.dir[3 * c + 1] * gd[1] + G.dir[3 * c + 2] * gd[2], -1, 1)) * R : 0);
    const closed = new Set(); let exp = 0;
    while (heap.size) {
      const c = heap.pop(); if (closed.has(c)) continue; closed.add(c); if (++exp > 400000) return null;
      if (c !== start && goalSet(c)) { const path = []; for (let x = c; x >= 0; x = prev[x]) path.push(x); return path.reverse(); }
      for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) {
        const n = G.nbr[q]; if (closed.has(n)) continue; if (!pass[n] && !goalSet(n)) continue; if (!pass[n] && margin) { /* destino fuera de paso (borde costero) solo si es meta */ }
        if (forb.has(c * M + n)) continue;
        const d = G.dist(c, n), gr = Math.abs(h[n] - h[c]) / d; let k = (1 + 30 * gr * gr + (gr > .09 ? 80 * (gr - .09) : 0)) * (mul[n] + mul[c]) * .5;
        let cost = d * k; if (rv.isR[n]) cost += (hyd.acc[n] >= bridgeAcc ? 3000 : 1200) * sqS; if (rv.isR[c] && rv.isR[n]) cost += 6000 * sqS;
        const ng = g[c] + cost; if (stamp[n] !== run || ng < g[n]) { stamp[n] = run; g[n] = ng; prev[n] = c; heap.push(ng + hh(n), n); }
      }
    }
    return null;
  }
  /* diagnostico de barreras: BFS por celdas transitables (sin pares prohibidos) hasta una celda con carretera del mismo continente */
  const diagnose = (start, ci) => { const seen = new Set([start]), st = [start]; while (st.length && seen.size < 60000) { const c = st.pop(); if (c !== start && used[c] && cont[c] === ci) return 'cruce de rio diagonal prohibido'; for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; if (!seen.has(n) && (pass[n] || used[n])) { seen.add(n); st.push(n); } } } return 'aislado: rodeado de mar, lago o costa baja (< 8 m)'; };
  // ---- red por continente ----
  const byCont = new Map(); for (const s of list) { if (s.cont < 0) continue; (byCont.get(s.cont) || byCont.set(s.cont, []).get(s.cont)).push(s); }
  const geo = (a, b) => Math.acos(clamp(a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1] + a.dir[2] * b.dir[2], -1, 1)) * R;
  const edges = []; const barriers = []; const roadCells = new Map(); // cell -> [{road, i}]
  const comp = list.map((s) => s.id); const find = (x) => { while (comp[x] !== x) { comp[x] = comp[comp[x]]; x = comp[x]; } return x; }, union = (a, b) => { comp[find(a)] = find(b); };
  const planned = [];
  for (const [ci, nodes] of [...byCont.entries()].sort((a, b) => a[0] - b[0])) {
    if (nodes.length < 2) continue; let majors = nodes.filter((s) => s.cat <= 1); if (majors.length < 2) { const mn = Math.min(...nodes.map((s) => s.cat)); majors = nodes.filter((s) => s.cat === mn); if (majors.length < 2) majors = nodes.filter((s) => s.cat <= mn + 1); }
    // Prim
    const inT = new Set([majors[0].id]), tree = [];
    while (inT.size < majors.length) { let best = null; for (const a of majors) if (inT.has(a.id)) for (const b of majors) if (!inT.has(b.id)) { const d = geo(a, b); if (!best || d < best.d || (d === best.d && b.id < best.b.id)) best = { a, b, d }; } if (!best) break; inT.add(best.b.id); tree.push(best); }
    tree.sort((x, y) => x.d - y.d); for (const e of tree) planned.push({ a: e.a, b: e.b, kind: 'tree', cont: ci });
    // extras: 3 vecinos mas cercanos
    const have = new Set(tree.map((e) => Math.min(e.a.id, e.b.id) + '-' + Math.max(e.a.id, e.b.id))); let extras = 0; const maxExtra = Math.ceil(majors.length * .35);
    for (const a of majors) { const nb = majors.filter((b) => b !== a).map((b) => [geo(a, b), b]).sort((x, y) => x[0] - y[0] || x[1].id - y[1].id).slice(0, 3); const dmin = nb.length ? nb[0][0] : 0;
      for (const [d, b] of nb) { const key = Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id); if (have.has(key) || extras >= maxExtra) continue; if (d <= dmin * 1.7 && hash3(P.seed, a.id, b.id, 21) < .45) { have.add(key); extras++; planned.push({ a, b, kind: 'extra', cont: ci }); } } }
  }
  const roads = []; let seq = 0;
  const addRoad = (a, b, kind, path, endSnap) => {
    // polilinea: a.dir, centros de celda interiores, b.dir (o punto sobre carretera existente)
    let pts = [a.dir.slice()]; for (let i = 1; i < path.length - 1; i++) pts.push(dirOf(path[i])); pts.push(endSnap ? endSnap.slice() : b.dir.slice());
    const tryBuild = (iters) => { let p = pts.map((x) => x.slice()); for (let it = 0; it < iters && p.length > 2; it++) { const np = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const u = p[i], v = p[i + 1], mk = (t) => { const x = u[0] * (1 - t) + v[0] * t, y = u[1] * (1 - t) + v[1] * t, z = u[2] * (1 - t) + v[2] * t, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }; if (i > 0) np.push(mk(.25)); if (i < p.length - 2) np.push(mk(.75)); } np.push(p[p.length - 1]); p = np; } return p; };
    let poly = null;
    for (const it of [2, 1, 0]) { const p = tryBuild(it); let ok = true; for (let i = 0; i < p.length - 1 && ok; i++) { const x = (p[i][0] + p[i + 1][0]) / 2, y = (p[i][1] + p[i + 1][1]) / 2, z = (p[i][2] + p[i + 1][2]) / 2, l = Math.hypot(x, y, z); if (F.baseHeight(x / l, y / l, z / l, F.coarseWave) < 2 * S) ok = false; } if (ok || it === 0) { poly = p; break; } }
    // remuestreo cada DS metros
    const dirs = []; let acc = 0; dirs.push(poly[0]);
    let need = DS; for (let i = 0; i < poly.length - 1; i++) { const u = poly[i], v = poly[i + 1], L = Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1)) * R; let pos = 0; while (pos + need <= L + 1e-9) { pos += need; const t = pos / L, x = u[0] * (1 - t) + v[0] * t, y = u[1] * (1 - t) + v[1] * t, z = u[2] * (1 - t) + v[2] * t, l = Math.hypot(x, y, z); dirs.push([x / l, y / l, z / l]); need = DS; } need -= (L - pos); }
    dirs.push(poly[poly.length - 1]);
    const n = dirs.length, D = new Float64Array(n * 3); for (let i = 0; i < n; i++) { D[3 * i] = dirs[i][0]; D[3 * i + 1] = dirs[i][1]; D[3 * i + 2] = dirs[i][2]; }
    const road = { id: seq++, a: a.id, b: b ? b.id : -1, kind, cont: a.cont, dirs: D, n, path };
    roads.push(road); return road;
  };
  const kindOf = (a, b) => { const lo = Math.max(a.cat, b.cat); if (a.cat === 0 && b.cat === 0 && a.size === 'metropolis' && b.size === 'metropolis') return 'autopista'; if (lo <= 1) return 'principal'; if (lo === 2) return 'secundaria'; return 'camino'; };
  const markCells = (road) => { for (const c of road.path) used[c] = 1; };
  for (const e of planned) {
    const ca = e.a.cell, cb = e.b.cell, path = astar(ca, (c) => c === cb, cb, true);
    if (!path) { barriers.push({ a: e.a.id, b: e.b.id, cont: e.cont, why: diagnose(e.a.cell, e.cont) }); continue; }
    if (e.kind === 'extra') { let sh = 0; for (const c of path) if (used[c]) sh++; if (sh > path.length * .25) continue; }
    const r = addRoad(e.a, e.b, kindOf(e.a, e.b), path); markCells(r); union(e.a.id, e.b.id);
  }
  // ramales: pueblos y aldeas se unen a la carretera mas cercana de su continente; despues se comprueba que NADIE queda aislado del nodo principal
  const hubOf = new Map(); for (const [ci, nodes] of byCont) hubOf.set(ci, nodes.slice().sort((a, b) => a.cat - b.cat || a.id - b.id)[0]);
  const connect = (s) => {
    const hub = hubOf.get(s.cont); if (!hub || hub === s) return; const hasRoad = roads.some((r) => r.cont === s.cont);
    if (!hasRoad) { const path = astar(s.cell, (c) => c === hub.cell, hub.cell, true); if (path) { const r = addRoad(s, hub, kindOf(s, hub), path); markCells(r); union(s.id, hub.id); } else barriers.push({ a: s.id, b: hub.id, cont: s.cont, why: diagnose(s.cell, s.cont) }); return; }
    const path = astar(s.cell, (c) => used[c] === 1 && cont[c] === s.cont, -1, true);
    if (!path) { barriers.push({ a: s.id, b: -1, cont: s.cont, why: diagnose(s.cell, s.cont) }); return; }
    const g1 = path[path.length - 1]; let snap = null, bestD = Infinity, owner = null; const gc = dirOf(g1);
    for (const r of roads) { if (r.cont !== s.cont) continue; for (let i = 0; i < r.n; i++) { const d = (r.dirs[3 * i] - gc[0]) ** 2 + (r.dirs[3 * i + 1] - gc[1]) ** 2 + (r.dirs[3 * i + 2] - gc[2]) ** 2; if (d < bestD) { bestD = d; snap = [r.dirs[3 * i], r.dirs[3 * i + 1], r.dirs[3 * i + 2]]; owner = r; } } }
    if (!snap) return; const tgt = list[owner.a]; const r = addRoad(s, tgt, kindOf(s, tgt), path.slice(0, -1).concat([g1]), snap); r.tee = true; markCells(r); union(s.id, owner.a);
  };
  for (const cat of [2, 3]) for (const s of list) { if (s.cat !== cat || s.cont < 0) continue; if (!(byCont.get(s.cont) || []).length || (byCont.get(s.cont) || []).length < 2) continue; if (roads.some((r) => r.a === s.id || r.b === s.id)) continue; connect(s); }
  for (const [ci, nodes] of byCont) { if (nodes.length < 2) continue; const hub = hubOf.get(ci); for (const s of nodes.slice().sort((a, b) => a.cat - b.cat || a.id - b.id)) if (find(s.id) !== find(hub.id) && !barriers.some((b) => b.a === s.id)) connect(s); }
  // ---- perfil de diseño, puentes y vados ----
  const o = { h: 0, W: 0 }, rvq = { d: 0, hw: 0, vr: 0, surf: 0, depth: 0, w: 0 }; const cutAll = []; let km = 0, nBr = 0, nFord = 0, seaSamples = 0, maxGrade = 0, gradeSum = 0, gradeN = 0, cutMax = 0;
  const kmByCont = new Map();
  for (const r of roads) {
    const n = r.n, D = r.dirs, hb = new Float64Array(n), W = new Float64Array(n).fill(-Infinity), flag = new Uint8Array(n);
    for (let i = 0; i < n; i++) { F.sample(D[3 * i], D[3 * i + 1], D[3 * i + 2], 3, o, true); hb[i] = o.h; W[i] = o.W; }
    // tramos mojados por rio: busqueda fina (4 m) del canal sobre la polilinea
    const wet = new Uint8Array(n), surfMax = new Float64Array(n).fill(-1e9), accMax = new Float64Array(n);
    if (F.rivers) for (let i = 0; i < n - 1; i++) { const x0 = D[3 * i], y0 = D[3 * i + 1], z0 = D[3 * i + 2], x1 = D[3 * i + 3], y1 = D[3 * i + 4], z1 = D[3 * i + 5]; const steps = 6;
      for (let k = 0; k <= steps; k++) { const t = k / steps; let x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
        if (F.rivers.at(x, y, z, rvq, P.A.meander) && rvq.d < rvq.hw * 1.15 + 1) { for (const j of [i, i + 1]) { wet[j] = 1; surfMax[j] = Math.max(surfMax[j], rvq.surf); accMax[j] = Math.max(accMax[j], rvq.w); } } } }
    // dilatar 1 muestra y agrupar en tramos
    const wd = new Uint8Array(n); for (let i = 0; i < n; i++) if (wet[i]) { wd[i] = 1; if (i > 0) wd[i - 1] = 1; if (i < n - 1) wd[i + 1] = 1; }
    const runs = []; for (let i = 0; i < n; i++) if (wd[i]) { let j = i; while (j + 1 < n && wd[j + 1]) j++; runs.push([i, j]); i = j; }
    // altura de diseño: terreno sin tramos mojados, media movil, limite de pendiente
    const base = Float64Array.from(hb); for (const [i, j] of runs) { const l = i > 0 ? hb[i - 1] : hb[j + 1], rr = j < n - 1 ? hb[j + 1] : hb[i - 1]; for (let k = i; k <= j; k++) base[k] = l + (rr - l) * ((k - i + 1) / (j - i + 2)); }
    const hr = new Float64Array(n), WIN = 6; for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - WIN); k <= Math.min(n - 1, i + WIN); k++) { s += base[k]; c++; } hr[i] = s / c; }
    for (const [i, j] of runs) { let sm = -1e9, am = 0; for (let k = i; k <= j; k++) { sm = Math.max(sm, surfMax[k]); am = Math.max(am, accMax[k]); } const isBr = am >= 14 * Math.sqrt(S); if (isBr) { nBr++; const deck = Math.max(sm + 4, (hr[Math.max(0, i - 1)] + hr[Math.min(n - 1, j + 1)]) / 2); for (let k = i; k <= j; k++) { hr[k] = deck; flag[k] = 1; } r.bridges = (r.bridges || []).concat([{ i0: i, i1: j, w: am, deck }]); } else { nFord++; for (let k = i; k <= j; k++) { hr[k] = Math.min(hr[k], sm - .15); flag[k] = 2; } } }
    for (let i = 0; i < n; i++) if (hr[i] < 2) { if (hr[i] < 0.5 && flag[i] === 0) seaSamples++; hr[i] = Math.max(hr[i], 2); }
    const gm = MAXGRADE * DS; for (let pass2 = 0; pass2 < 60; pass2++) { const snap = hr.slice(); for (let i = 1; i < n; i++) { if (flag[i] === 1) continue; const d = hr[i] - hr[i - 1]; if (d > gm) hr[i] = hr[i - 1] + gm; else if (d < -gm) hr[i] = hr[i - 1] - gm; } for (let i = n - 2; i >= 0; i--) { if (flag[i] === 1) continue; const d = hr[i] - hr[i + 1]; if (d > gm) hr[i] = hr[i + 1] + gm; else if (d < -gm) hr[i] = hr[i + 1] - gm; } let same = true; for (let i = 0; i < n; i++) if (hr[i] !== snap[i]) { same = false; break; } if (same) break; }
    let mg = 0; for (let i = 1; i < n; i++) { const gd = Math.abs(hr[i] - hr[i - 1]) / DS; mg = Math.max(mg, gd); gradeSum += gd; gradeN++; cutAll.push(Math.abs(hr[i] - hb[i])); } maxGrade = Math.max(maxGrade, mg);
    r.hr = Float32Array.from(hr); r.flag = flag; r.cut = new Float32Array(n); for (let i = 0; i < n; i++) r.cut[i] = flag[i] === 1 ? 0 : Math.min(150, Math.abs(hr[i] - hb[i])); r.maxGrade = mg; r.lenKm = (n - 1) * DS / 1000; km += r.lenKm; kmByCont.set(r.cont, (kmByCont.get(r.cont) || 0) + r.lenKm);
  }
  // ---- indice espacial de segmentos ----
  const map = new Map(), add = (c, ri, i) => { let a = map.get(c); if (!a) map.set(c, (a = [])); const v = ri * 1048576 + i; if (a[a.length - 1] !== v) a.push(v); };
  const TAL = 1.6; // el talud crece con la profundidad de desmonte/terraplen
  for (const r of roads) { const K = ROAD_KINDS[r.kind]; for (let i = 0; i < r.n - 1; i++) for (const e of [i, i + 1]) { const x = r.dirs[3 * e], y = r.dirs[3 * e + 1], z = r.dirs[3 * e + 2]; add(G.cellOf(x, y, z), r.id, i); const off = Math.min(260, K.hw + K.sh + TAL * r.cut[e] + 6) / R;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, -.7], [.7, -.7], [-.7, .7]]) { const px = x + dx * off, py = y, pz = z + dz * off, l = Math.hypot(px, py, pz); add(G.cellOf(px / l, py / l, pz / l), r.id, i); } } }
  const iStart = new Int32Array(M + 1); let tot = 0; for (const a of map.values()) tot += a.length; const iList = new Int32Array(tot); let pp = 0;
  for (let c = 0; c < M; c++) { iStart[c] = pp; const a = map.get(c); if (a) { for (const v of new Set(a)) iList[pp++] = v; } } iStart[M] = pp;
  const kinds = KIND_LIST.map((k) => ROAD_KINDS[k]);
  const index = {
    at(x, y, z, out) {
      const c = G.cellOf(x, y, z), lo = iStart[c], hi = iStart[c + 1]; if (lo === hi) return false; let best = Infinity, bt = 0, br = null, bi = 0;
      for (let k = lo; k < hi; k++) { const v = iList[k], r = roads[Math.floor(v / 1048576)], i = v % 1048576, D = r.dirs, x0 = D[3 * i], y0 = D[3 * i + 1], z0 = D[3 * i + 2], ex = D[3 * i + 3] - x0, ey = D[3 * i + 4] - y0, ez = D[3 * i + 5] - z0, ee = ex * ex + ey * ey + ez * ez || 1e-30;
        let t = ((x - x0) * ex + (y - y0) * ey + (z - z0) * ez) / ee; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = x - x0 - ex * t, qy = y - y0 - ey * t, qz = z - z0 - ez * t, d2 = qx * qx + qy * qy + qz * qz; if (d2 < best) { best = d2; bt = t; br = r; bi = i; } }
      const d = Math.sqrt(best) * R, K = ROAD_KINDS[br.kind], sh = K.sh + TAL * Math.max(br.cut[bi], br.cut[bi + 1]); if (d > K.hw + sh) return false;
      out.d = d; out.hw = K.hw; out.sh = sh; out.hr = br.hr[bi] + (br.hr[bi + 1] - br.hr[bi]) * bt; out.bridge = br.flag[bi] === 1 || br.flag[bi + 1] === 1 ? 1 : 0; return true;
    },
  };
  // conectividad por continente
  const conn = []; for (const [ci, nodes] of byCont) { const comps = new Set(nodes.map((s) => find(s.id))); conn.push({ cont: ci, nodes: nodes.length, components: comps.size }); }
  return { roads, index, barriers, km, kmByCont, bridges: nBr, fords: nFord, seaSamples, maxGrade, meanGrade: gradeN ? gradeSum / gradeN : 0, cutMax: (cutAll.sort((a, b) => a - b), cutAll.length ? cutAll[Math.floor(cutAll.length * .95)] : 0), conn, find, ms: performance.now() - t0 };
}
