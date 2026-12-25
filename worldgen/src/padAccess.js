import { roadSdf } from './roadSdf.js';
/* Acceso al espaciopuerto: calzada plana desde la puerta (+z local del 'landing_pad') hasta la calzada mas cercana.
   Dijkstra en rejilla gruesa evitando edificios, agua, pendientes y otros hitos; no toca roads.js. Devuelve
   [{ pts:[[x,z],...], width, buildingId }] listo para dibujar como malla plana. */
export function computePadAccess(world) {
  const T = world.terrain, G = world.roads, out = [], CELL = 5, half = T.size / 2, N = Math.ceil(T.size / CELL);
  const sdf = G._sdf || (G._sdf = roadSdf(G, T.size, 1.5));
  for (const pad of world.buildings.filter((b) => b.archetype === 'landing_pad')) {
    const { width: w, depth: d } = pad.dimensions, c = Math.cos(pad.rotation), s = Math.sin(pad.rotation), P = pad.position, fz = d / 2 + 2;
    const toW = (lx, lz) => [P.x + c * lx + s * lz, P.z - s * lx + c * lz];
    const inPad = (x, z, m) => { const dx = x - P.x, dz = z - P.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < w / 2 + 2 + m && Math.abs(lz) < d / 2 + 2 + m; };
    const near = world.buildings.filter((b) => b !== pad && Math.hypot(b.position.x - P.x, b.position.z - P.z) < 700);
    let lvl = 0; /* 0: margenes normales; 1: margenes reducidos si el entorno (hangares, calles) cierra el paso */
    const inB = (x, z) => { for (const b of near) { const dx = x - b.position.x, dz = z - b.position.z, R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 6, M = lvl ? 1.2 : 5; if (dx * dx + dz * dz > R * R) continue; const bc = Math.cos(b.rotation), bs = Math.sin(b.rotation), lx = dx * bc - dz * bs, lz = dx * bs + dz * bc; if (Math.abs(lx) < b.dimensions.width / 2 + M && Math.abs(lz) < b.dimensions.depth / 2 + M) return true; } return false; };
    const zones = world.zones.filter((q) => !(q.hard && Math.hypot(q.x - P.x, q.z - P.z) < 1));
    const ok = (x, z) => x > -half + 10 && x < half - 10 && z > -half + 10 && z < half - 10 && T.heightAt(x, z) > 1.4 && T.slopeAt(x, z) < (lvl ? .6 : .4) && !inPad(x, z, lvl ? 8 : 10) && !(world.farmland && world.farmland.farms.length && world.farmland.occupied(x, z, lvl ? 3 : 6)) && !inB(x, z) && !zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r * (lvl ? .85 : 1));
    const g0 = toW(0, fz), s0 = toW(0, fz + 10), ci = (x) => Math.floor((x + half) / CELL), cx = (i) => -half + (i + .5) * CELL;
    let goal = -1, prev, dist, okc, okAt;
    for (lvl = 0; lvl < 2 && goal < 0; lvl++) {
    const si = ci(s0[0]) + ci(s0[1]) * N, heap = [[0, si]]; dist = new Float64Array(N * N).fill(1e9); prev = new Int32Array(N * N).fill(-1); dist[si] = 0;
    const push = (e) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    okc = new Map(); okAt = (i, j) => { const k = i + j * N; let v = okc.get(k); if (v === undefined) okc.set(k, v = ok(cx(i), cx(j))); return v; };
    while (heap.length) { const [dd, u] = pop(); if (dd > dist[u]) continue; const i = u % N, j = (u / N) | 0, x = cx(i), z = cx(j); if (sdf.at(x, z) < 1.5 && u !== si) { goal = u; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue; const v = ni + nj * N, nx = cx(ni), nz = cx(nj), roadHit = sdf.at(nx, nz) < 1.5; if (!roadHit && !okAt(ni, nj) && v !== si) continue;
        const step = Math.hypot(di, dj) * CELL * (1 + T.slopeAt(nx, nz) * 3) + (di && dj ? .6 : 0), nd = dd + step; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } } }
    }
    if (goal < 0) continue;
    let cells = []; for (let u = goal; u >= 0; u = prev[u]) cells.push([cx(u % N), cx((u / N) | 0)]); cells.reverse();
    /* ultimo punto: dentro de la calzada (centro mas proximo por gradiente del sdf) */
    const last = cells[cells.length - 1]; let bx = last[0], bz = last[1], bs = sdf.at(bx, bz); for (let k = 0; k < 6; k++) { let moved = false; for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = sdf.at(bx + ox * 1.5, bz + oz * 1.5); if (v < bs) { bs = v; bx += ox * 1.5; bz += oz * 1.5; moved = true; } } if (!moved) break; } cells[cells.length - 1] = [bx, bz];
    /* suavizado simple (Chaikin x2) conservando extremos */
    let pts = [g0, ...cells]; for (let it = 0; it < 2; it++) { const n = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; n.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } n.push(pts[pts.length - 1]); pts = n; }
    out.push({ pts, width: 10, buildingId: pad.id, gate: g0, y: pad.position.y });
  }
  return out;
}
