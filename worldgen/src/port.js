/* Pulido 55 · puerto maritimo (modelo puro, sin THREE).
   Solo existe cuando hay mar (terrain.coastX != null; Marik por defecto o config.sea=true). Se planifica AL FINAL de worldSteps (despues de calles, edificios,
   props y espaciopuerto) con su propio RNG `S('port')`. La ciudad no se toca salvo en la huella del puerto: remodela la rejilla de terreno bajo el patio y
   bajo la carretera de acceso (terrain.gradePlatform/gradeCorridor, con talud de desmonte) y retira los edificios/props que quedan afectados (los cuenta en stats).
   Sistema local: a = a lo largo de la costa (+z), v = hacia el mar (-x); v=0 es el cantil (cara del muelle), el patio esta en v<0. W(a,v) = [Xf - v, zc + a].
   Rumbo (heading/rotation) = convencion de edificios: el eje local +z apunta a (sin r, cos r); hacia el mar r = -PI/2, hacia tierra r = +PI/2. */
import { roadSdf } from './roadSdf.js';
import { FACTIONS } from './factions.js';
import { stream } from './rng.js';

let HALF = 900; /* Pulido 57: medio lado de la ciudad, fijado al entrar en planPort */
const CELL = 4, SEA = -Math.PI / 2, LAND = Math.PI / 2;
export const PORT_STYLE = { marik: 'container', steiner: 'cargo', davion: 'cargo', kurita: 'fishing', liao: 'fishing' };
export const PORT_SPEC = { level: 3.4, depth: 96, deckT: .9, pierW: 16, boxLen: [6.1, 12.2], boxH: 2.6, boxW: 2.44 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ovl = (A, B, m = 0) => A.a0 < B.a1 + m && A.a1 > B.a0 - m && A.v0 < B.v1 + m && A.v1 > B.v0 - m;
const polyLenP = (p) => polyLen(p);
const polyLen = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
function chaikin(pts, it) { for (let k = 0; k < it; k++) { const n = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; n.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } n.push(pts[pts.length - 1]); pts = n; } return pts; }
function densify(pts, step) { const out = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; }
const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / L2, 0, 1); return Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz); };
const polyD = (px, pz, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segD(px, pz, pts[i], pts[i + 1])); return d; };
function obbSamples(b) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2, o = []; for (const [a, d] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1]]) o.push([b.position.x + a * hw * c + d * hd * s, b.position.z - a * hw * s + d * hd * c]); return o; }

export function portPalette(F) {
  const base = { marik: ['#c8651a', '#1f5fa0', '#e8e6df', '#2d7f78', '#a8321f', '#3d4a5c', '#d9b24a'], kurita: ['#b3262a', '#e8e6df', '#222226', '#c9a64a', '#5b3a2a', '#8a1f22'], davion: ['#2f5fa8', '#d4a017', '#e8ecf2', '#3c6b3a', '#8a2a2a', '#5a6b86'],
    steiner: ['#3b4a6b', '#8a8f96', '#c0b08a', '#4b6f50', '#9a3b2e', '#5d6168'], liao: ['#2f9a6b', '#d9b24a', '#7a2d24', '#e8e6df', '#23402f', '#a24b2d'] };
  return base[F.id] || base.marik;
}

/* ------------------------------------------------------------------ planificacion */
export function planPort(world, rng) {
  HALF = world.terrain.size / 2;
  const T = world.terrain, F = FACTIONS[world.faction], style = PORT_STYLE[world.faction] || 'cargo';
  const R = { F: rng.next(), Lp: rng.next(), Lc: rng.next(), cr: rng.next(), gate: rng.next(), flip: rng.next(), tanks: rng.next(), seed: rng.next(), occ: rng.next(), ord: rng.next() }; /* se consumen siempre */
  if (T.coastX == null) return { port: null, stats: { present: false, reason: 'sin mar' } };
  const sdf = world.roads._sdf || (world.roads._sdf = roadSdf(world.roads, T.size, 1.5));
  const Lq = PORT_SPEC.level, D = PORT_SPEC.depth;
  const industrial = world.districts.filter((d) => d.type === 'industrial' || d.type === 'commercial');
  const natural = T.snapshot();
  const tries = [{ F: 8 * Math.round((272 + 104 * R.F) / 8) }, { F: 264 }, { F: 248 }];
  const fail = [];
  for (const tr of tries) {
    const Fr = tr.F, lim = HALF - Fr / 2 - 150;
    for (const E of [0, 28, 56, 84]) { /* menos relleno de mar primero: solo se gana mar si no hay tramo valido */
      const cands = [];
      for (let zc = -lim; zc <= lim + .1; zc += 20) {
        const Xg = Math.round((T.coastX - 22 - E) / CELL) * CELL, Xf = Xg - 3, xb = Xf + D;
        const rect = { x0: Xg, x1: xb, z0: zc - Fr / 2, z1: zc + Fr / 2 };
        const box = T.gradePlatform(rect.x0, rect.x1, rect.z0, rect.z1, Lq, 2, 60);
        const ev = evalChanges(world, natural, box, { rect, corr: null, end: null, sdf });
        T.restore(natural);
        if (ev.fatal) { fail.push(ev.fatal); continue; }
        let dI = 1e9; for (const d of industrial) dI = Math.min(dI, Math.hypot(d.cx - xb, d.cz - zc));
        const score = ev.bld.length * 30 + ev.props.length * .02 + ev.vol / 4000 + Math.min(dI, 900) * .02 + E * .25;
        cands.push({ zc, F: Fr, rect, score, ev, Xg, Xf, xb, E });
      }
      cands.sort((p, q) => p.score - q.score || p.zc - q.zc);
      const failedZ = []; let nTry = 0; /* un fallo por calzada afecta a los vecinos: se salta lo que queda a <60 m de un intento fallido */
      for (const c of cands) {
        if (nTry >= 5) break; if (failedZ.some((z) => Math.abs(z - c.zc) < 60)) continue; nTry++;
        const done = tryCandidate(world, natural, c, { Xg: c.Xg, Xf: c.Xf, xb: c.xb, Lq, D, style, R, sdf });
        if (done) return done; failedZ.push(c.zc);
        T.restore(natural);
      }
    }
  }
  T.restore(natural);
  return { port: null, stats: { present: false, reason: 'sin tramo de costa libre (' + (fail.length ? [...new Set(fail)].slice(0, 4).join('; ') : 'sin candidatos') + ')' } };
}

/* conflictos de un remodelado: celdas cambiadas contra carreteras, hitos, campos, agua interior; edificios y props afectados (a retirar) */
function evalChanges(world, snap, box, o) {
  const T = world.terrain, half = HALF, n = T.n, H = T.heights, res = { fatal: null, bld: [], props: [], vol: 0, cells: 0, bbox: box };
  const i0 = Math.max(0, Math.floor((box.x0 + half) / CELL)), i1 = Math.min(n - 1, Math.ceil((box.x1 + half) / CELL)), j0 = Math.max(0, Math.floor((box.z0 + half) / CELL)), j1 = Math.min(n - 1, Math.ceil((box.z1 + half) / CELL));
  const zn = world.zones.filter((q) => q.x > box.x0 - q.r - 6 && q.x < box.x1 + q.r + 6 && q.z > box.z0 - q.r - 6 && q.z < box.z1 + q.r + 6), farm = world.farmland && world.farmland.farms.length ? world.farmland : null;
  for (let j = j0; j <= j1 && !res.fatal; j++) for (let i = i0; i <= i1; i++) { const oo = j * n + i, d = H[oo] - snap[oo]; if (Math.abs(d) < .12) continue; const x = -half + i * CELL, z = -half + j * CELL; res.cells++; if (d < 0) res.vol += -d * CELL * CELL;
    const nearEnd = o.end && Math.hypot(x - o.end[0], z - o.end[1]) < 22;
    if (!nearEnd && Math.abs(d) > .2 && o.sdf.at(x, z) < 4.5) { res.fatal = 'calzada'; break; }
    if (zn.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 4)) { res.fatal = 'hito/espaciopuerto'; break; }
    if (farm && farm.occupied(x, z, 3)) { res.fatal = 'granja'; break; }
    if (snap[oo] < .15 && x > T.coastX + 45) { res.fatal = 'agua interior'; break; } }
  if (res.fatal) return res;
  const inR = (x, z, m) => o.rect && x > o.rect.x0 - m && x < o.rect.x1 + m && z > o.rect.z0 - m && z < o.rect.z1 + m;
  const inCorr = (x, z) => o.corr && x > box.x0 - 12 && x < box.x1 + 12 && z > box.z0 - 12 && z < box.z1 + 12 && polyD(x, z, o.corr) < o.hw + 3;
  const dh = (x, z) => Math.abs(T.heightAt(x, z) - T.heightFrom(snap, x, z));
  for (const b of world.buildings) { const p = b.position, R0 = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 6; if (p.x < box.x0 - R0 || p.x > box.x1 + R0 || p.z < box.z0 - R0 || p.z > box.z1 + R0) continue;
    const sm = obbSamples(b); let hit = sm.some(([x, z]) => inR(x, z, 8) || inCorr(x, z) || dh(x, z) > .25); if (!hit) continue;
    if (b.landmark || b.padRing || b.castle || b.airfield) { res.fatal = 'edificio no retirable (' + b.archetype + ')'; return res; } res.bld.push(b); }
  for (const p of world.props) { if (p.x < box.x0 - 6 || p.x > box.x1 + 6 || p.z < box.z0 - 6 || p.z > box.z1 + 6) continue; if (inR(p.x, p.z, 5) || inCorr(p.x, p.z) || dh(p.x, p.z) > .25) res.props.push(p); }
  return res;
}

function tryCandidate(world, natural, c, K) {
  const T = world.terrain, { Xg, Xf, xb, Lq, D, style, R, sdf } = K, zc = c.zc, Fr = c.F;
  const rect = c.rect; T.gradePlatform(rect.x0, rect.x1, rect.z0, rect.z1, Lq, 2, 60);
  /* la puerta esta en un extremo lateral del patio (v=-30): se prueban los dos lados y se elige la rasante mas corta */
  let acc = null, side = 0; for (const sd of R.gate < .5 ? [1, -1] : [-1, 1]) { const a = routeAccess(world, { start: [Xf + D - 5, zc + sd * (Fr / 2 + 3)], rect, Lq, sdf }); if (a && (!acc || polyLenP(a.pts) < polyLenP(acc.pts) * .85)) { acc = a; side = sd; } }
  if (!acc) { return null; }
  const a_g = side * Fr / 2, zg = zc + a_g;
  const hw = 6.2, pts = densify(acc.pts, 3), ys = acc.profile(pts);
  const box1 = T.gradeCorridor(pts, ys, hw, .5, 70); T.levelRect(rect.x0, rect.x1, rect.z0, rect.z1, Lq);
  const ev = evalChanges(world, natural, { x0: Math.min(rect.x0 - 120, box1.x0), x1: Math.max(rect.x1 + 120, box1.x1), z0: Math.min(rect.z0 - 120, box1.z0), z1: Math.max(rect.z1 + 120, box1.z1) }, { rect, corr: pts, hw, end: acc.end, sdf });
  if (ev.fatal) { return null; }
  /* aplicado: se retiran edificios y props afectados y se levanta el modelo */
  const gone = new Set(ev.bld), pgone = new Set(ev.props);
  for (let i = world.buildings.length - 1; i >= 0; i--) if (gone.has(world.buildings[i])) world.buildings.splice(i, 1);
  for (let i = world.props.length - 1; i >= 0; i--) if (pgone.has(world.props[i])) world.props.splice(i, 1);
  const access = { pts, ys, width: 10.5, grade: acc.grade, maxGrade: acc.maxGrade, nodeId: acc.nodeId, nodeDist: acc.nodeDist, length: Math.round(polyLen(pts)), end: acc.end, hw, gate: [Xf + D - 5, zg], side };
  const port = layout(world, { zc, F: Fr, Xg, Xf, xb, Lq, D, style, R, a_g, side, rect, access });
  port.stats.culled = { buildings: ev.bld.length, props: ev.props.length, cells: ev.cells, cutM3: Math.round(ev.vol), archetypes: [...new Set(ev.bld.map((b) => b.archetype))] };
  return { port, stats: { present: true, ...port.stats } };
}

/* ------------------------------------------------------------------ acceso: Dijkstra en rejilla gruesa + perfil de rasante */
function routeAccess(world, o) {
  const T = world.terrain, G = world.roads, sdf = o.sdf, Lq = o.Lq, CELL2 = 4, [sx, sz] = o.start;
  const bx0 = o.start[0] - 30, bx1 = Math.min(HALF - 20, o.start[0] + 560), bz0 = Math.max(-HALF + 20, sz - 420), bz1 = Math.min(HALF - 20, sz + 420), W = Math.ceil((bx1 - bx0) / CELL2), H = Math.ceil((bz1 - bz0) / CELL2), N = W * H;
  const cx = (i) => bx0 + (i + .5) * CELL2, cz = (j) => bz0 + (j + .5) * CELL2;
  const near = world.buildings.filter((b) => b.position.x > bx0 - 90 && b.position.x < bx1 + 90 && b.position.z > bz0 - 90 && b.position.z < bz1 + 90 && !(b.port));
  const bmask = new Uint8Array(N); /* huella de edificios (con margen) rasterizada una vez: evita recorrer todos los edificios por celda */
  for (const b of near) { const Rr = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 14, i0 = Math.max(0, Math.floor((b.position.x - Rr - bx0) / CELL2)), i1 = Math.min(W - 1, Math.ceil((b.position.x + Rr - bx0) / CELL2)), j0 = Math.max(0, Math.floor((b.position.z - Rr - bz0) / CELL2)), j1 = Math.min(H - 1, Math.ceil((b.position.z + Rr - bz0) / CELL2)), c = Math.cos(b.rotation), s = Math.sin(b.rotation);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = bx0 + (i + .5) * CELL2 - b.position.x, dz = bz0 + (j + .5) * CELL2 - b.position.z; if (dx * dx + dz * dz > Rr * Rr) continue; const lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < b.dimensions.width / 2 + 11 && Math.abs(lz) < b.dimensions.depth / 2 + 11) bmask[j * W + i] = 1; } }
  const inB = (x, z) => { const i = Math.floor((x - bx0) / CELL2), j = Math.floor((z - bz0) / CELL2); if (i < 0 || j < 0 || i >= W || j >= H) { for (const b of near) { const dx = x - b.position.x, dz = z - b.position.z; if (Math.abs(dx) < 80 && Math.abs(dz) < 80 && Math.hypot(dx, dz) < Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 14) return true; } return false; } return bmask[j * W + i] === 1; };
  const zones = world.zones.filter((q) => q.x > bx0 - q.r && q.x < bx1 + q.r && q.z > bz0 - q.r && q.z < bz1 + q.r), farm = world.farmland && world.farmland.farms.length ? world.farmland : null;
  const okc = new Int8Array(N).fill(-1);
  const ok = (i, j) => { const k = j * W + i; if (okc[k] >= 0) return !!okc[k]; const x = cx(i), z = cz(j); let v = !(x > o.rect.x0 - 3 && x < o.rect.x1 + 3 && z > o.rect.z0 - 3 && z < o.rect.z1 + 3) && Math.abs(x) < HALF - 20 && Math.abs(z) < HALF - 20 && T.heightAt(x, z) > 1.6 && !inB(x, z) && !zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 8) && !(farm && farm.occupied(x, z, 6)); okc[k] = v ? 1 : 0; return v; };
  for (const gmax of [.10, .135, .18]) {
    const si = Math.floor((sx - bx0) / CELL2) + Math.floor((sz - bz0) / CELL2) * W, glen = new Float64Array(N), dist = new Float64Array(N).fill(1e18), prev = new Int32Array(N).fill(-1), heap = [[0, si]]; dist[si] = 0; let goal = -1;
    const push = (e) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    while (heap.length) { const [dd, u] = pop(); if (dd > dist[u]) continue; const i = u % W, j = (u / W) | 0; if (u !== si && sdf.at(cx(i), cz(j)) < 1.5) { goal = u; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue; const v = ni + nj * W, nx = cx(ni), nz = cz(nj), road = sdf.at(nx, nz) < 1.5;
        if (road) { const nd0 = glen[u] + Math.hypot(di, dj) * CELL2; if (!(Math.abs(nx) < HALF - 20 && Math.abs(nz) < HALF - 20) || (T.heightAt(nx, nz) - Lq) > gmax * nd0 || inB(nx, nz)) continue; } else { if (!ok(ni, nj)) continue; if (sdf.at(nx, nz) < 7.9 && (T.heightAt(nx, nz) - Lq) > gmax * (glen[u] + 14)) continue; }
        if (di && dj && !(ok(i + di, j) || sdf.at(cx(i + di), cz(j)) < 1.5) && !(ok(i, j + dj) || sdf.at(cx(i), cz(j + dj)) < 1.5)) continue;
        const sd = sdf.at(nx, nz), yExp = Lq + .105 * (glen[u] + CELL2), step = Math.hypot(di, dj) * CELL2 * (1 + Math.min(1.5, Math.abs(T.heightAt(nx, nz) - yExp) * .1) + (!road && sd < 8 ? 2.5 : 0)) + (di && dj ? .3 : 0), nd = dd + step; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; glen[v] = glen[u] + Math.hypot(di, dj) * CELL2; push([nd, v]); } } }
    if (goal < 0) continue;
    const cells = []; for (let u = goal; u >= 0; u = prev[u]) cells.push([cx(u % W), cz((u / W) | 0)]); cells.reverse();
    /* ultimo punto: centro de la calzada por gradiente del sdf */
    const last = cells[cells.length - 1]; let bxp = last[0], bzp = last[1], bs = sdf.at(bxp, bzp); for (let k = 0; k < 6; k++) { let moved = false; for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = sdf.at(bxp + ox * 1.5, bzp + oz * 1.5); if (v < bs) { bs = v; bxp += ox * 1.5; bzp += oz * 1.5; moved = true; } } if (!moved) break; } cells[cells.length - 1] = [bxp, bzp];
    let pts = chaikin([[o.start[0] - 3, o.start[1]], ...cells], 2); const L = polyLen(pts), yEnd = T.heightAt(bxp, bzp), g = (yEnd - Lq) / L; if (g > gmax * 1.25) continue;
    const profile = (dense) => { /* rasante: lineal con suavizado (extremos anclados); dense = puntos cada ~3 m del mismo trazado */
      let s = 0; const S = [0]; for (let k = 1; k < dense.length; k++) { s += Math.hypot(dense[k][0] - dense[k - 1][0], dense[k][1] - dense[k - 1][1]); S.push(s); }
      let ys = S.map((q) => Lq + (yEnd - Lq) * (q / s)); for (let it = 0; it < 28; it++) { const n = ys.slice(); for (let k = 1; k < ys.length - 1; k++) n[k] = (ys[k - 1] + 2 * ys[k] + ys[k + 1]) / 4; ys = n; }
      let mg = 0; for (let k = 2; k < ys.length; k++) mg = Math.max(mg, Math.abs(ys[k] - ys[k - 1]) / Math.max(1, S[k] - S[k - 1])); profile.maxGrade = mg; return ys; };
    let nid = -1, bd = 1e18; G.nodes.forEach((nd, i) => { const d = Math.hypot(nd.x - bxp, nd.z - bzp); if (d < bd) { bd = d; nid = i; } });
    const res = { pts, end: [bxp, bzp], profile, grade: +g.toFixed(3), nodeId: nid, nodeDist: Math.round(bd), get maxGrade() { return +(profile.maxGrade || 0).toFixed(3); } };
    return res;
  }
  return null;
}

/* ------------------------------------------------------------------ disposicion del puerto */
function layout(world, S) {
  const T = world.terrain, F = FACTIONS[world.faction], { zc, F: Fr, Xf, xb, Lq, D, style, R, a_g, side: gSide, rect, access } = S;
  const W = (a, v) => [Xf - v, zc + a], sub = (n) => stream(Math.floor(R.seed * 4294967296) | 0, 'port:' + n), pal = portPalette(F);
  const Lc = style === 'fishing' ? 80 : 8 * Math.round((130 + 20 * R.Lc) / 8), Lp = 10 * Math.round((style === 'fishing' ? 80 + 20 * R.Lp : 90 + 30 * R.Lp) / 10), Wp = style === 'fishing' ? 12 : PORT_SPEC.pierW;
  const port = { id: 'port', faction: world.faction, style, zc, F: Fr, D, level: Lq, Xf, Xg: rect.x0, xb, W, lengthBerth: Lc, pierLen: Lp, pierW: Wp, yard: { ...rect, y: Lq }, palette: pal, a_g, access,
    piers: [], decks: [], walls: [], cranes: [], mobileCranes: [], blocks: [], containers: [], buildings: [], structures: [], tanks: [], silos: [], rails: [], wagons: [], trucks: [], ships: [], boats: [], buoys: [], beacons: [], breakwaters: [], lamps: [], fence: [], marks: [], stats: {} };
  const items = []; /* rectangulos en (a,v) ya ocupados en tierra */
  const put = (type, a0, a1, v0, v1, extra = {}, m = 1.5) => { const r = { type, a0, a1, v0, v1, ...extra }; if (items.some((q) => ovl(r, q, m))) return null; items.push(r); return r; };
  const A0 = -Fr / 2, A1 = Fr / 2;
  put('gateLane', A0, A1, -D, -D + 10, {}, 0);
  /* cantiles y muelles (piezas en agua: cubiertas con pilotes) */
  const berth = { a0: A0 + 4, a1: A0 + Lc };
  port.berth = berth;
  const nP = style === 'fishing' ? 2 : Math.max(1, Math.min(3, Math.floor((Fr - Lc - 24) / 72))), span = Fr - Lc - 24, pitch = span / nP;
  for (let k = 0; k < nP; k++) { const a = A0 + Lc + 24 + pitch * (k + .5); port.piers.push({ id: 'pier_' + k, a: Math.round(a), w: Wp, len: Lp, deck: { x0: Xf - Lp, x1: Xf + 1, z0: zc + a - Wp / 2, z1: zc + a + Wp / 2, y: Lq } }); }
  port.decks = [{ id: 'quay', x0: Xf, x1: rect.x0 + .5, z0: rect.z0, z1: rect.z1, y: Lq }, ...port.piers.map((p) => ({ id: p.id, ...p.deck }))];
  /* grúas portico de contenedores (carril doble paralelo al cantil) o de cabria */
  const cr = sub('cranes');
  if (style === 'container') { const nC = clamp(2 + Math.floor(R.cr * 3), 2, Math.floor((berth.a1 - berth.a0 - 20) / 30)), step = Math.min(34, (berth.a1 - berth.a0 - 30) / Math.max(1, nC - 1)), a0c = (berth.a0 + berth.a1) / 2 - step * (nC - 1) / 2;
    port.rails.push({ id: 'rail_w', a0: berth.a0 - 2, a1: berth.a1 + 2, v: -3, gauge: 16 }, { id: 'rail_l', a0: berth.a0 - 2, a1: berth.a1 + 2, v: -19, gauge: 16 });
    for (let k = 0; k < nC; k++) { const a = Math.round(a0c + step * k), [x, z] = W(a, -11); port.cranes.push({ id: 'crane_' + k, kind: 'gantry', a, v: -11, x, z, heading: SEA, rail: [berth.a0 + 14, berth.a1 - 14], phase: cr.next() * 6.28, color: pal[k % 3 === 1 ? 1 : 0] }); put('crane', a - 8, a + 8, -21, -1, { id: 'crane_' + k }, 0); } }
  else { const nC = style === 'cargo' ? 2 : 1; for (let k = 0; k < nC; k++) { const a = Math.round((berth.a0 + berth.a1) / 2 + (k - (nC - 1) / 2) * 52), [x, z] = W(a, -6); port.cranes.push({ id: 'crane_' + k, kind: 'jib', a, v: -6, x, z, heading: SEA, phase: cr.next() * 6.28, color: pal[0] }); put('crane', a - 5, a + 5, -11, -1, { id: 'crane_' + k }, 0); } }
  /* edificios de la franja trasera (v: -D+2 .. -D+24): naves del puerto, silos, tanques, control, aduana */
  const bs = sub('buildings'), backV = -D + 10 + 12.6; let slots = []; for (let a = A0 + 34; a <= A1 - 34; a += 56) slots.push(Math.round(a / 4) * 4);
  const tankSide = -gSide, tankA = tankSide * (Fr / 2 - 44);
  const tankFoot = { a0: tankA - 38, a1: tankA + 38, v0: -D + 11.7, v1: -D + 11.7 + 56 };
  if (style !== 'fishing') { put('tanks', tankFoot.a0, tankFoot.a1, tankFoot.v0, tankFoot.v1); const ts = sub('tanks'), nt = 3 + (R.tanks > .5 ? 1 : 0); for (let k = 0; k < nt; k++) { const r = 8 + ts.next() * 2.6, a = tankA + ((k % 2) - .5) * 38, v = -D + 10 + 14 + Math.floor(k / 2) * 30, [x, z] = W(a, v); port.tanks.push({ id: 'tank_' + k, x, z, a, v, r, h: 11 + ts.next() * 4, y: Lq }); } port.bund = { a0: tankFoot.a0, a1: tankFoot.a1, v0: tankFoot.v0, v1: tankFoot.v1 }; }
  const silosA = gSide * (Fr / 2 - 40), siloFoot = { a0: silosA - 29, a1: silosA + 29, v0: -D + 11.7, v1: -D + 11.7 + 22 };
  if (style !== 'fishing') { put('silos', siloFoot.a0, siloFoot.a1, siloFoot.v0, siloFoot.v1); const ss = sub('silos'); for (let k = 0; k < 3; k++) { const a = silosA + (k - 1) * 18, [x, z] = W(a, -D + 10 + 11); port.silos.push({ id: 'silo_' + k, x, z, a, v: -D + 21, r: 6.6, h: 24 + ss.next() * 4, y: Lq }); } }
  slots = slots.filter((a) => !items.some((q) => (q.type === 'tanks' || q.type === 'silos') && ovl({ a0: a - 26, a1: a + 26, v0: -D + 11.7, v1: -D + 33 }, q, 2)));
  const addStruct = (type, a, v, w, d, h, rot, extra = {}) => { const r = put(type, a - w / 2, a + w / 2, v - d / 2, v + d / 2, extra, 2); if (!r) return null; const [x, z] = W(a, v), s = { id: 'port_' + type + '_' + port.structures.length, type, a, v, x, z, w, d, h, rot, y: Lq, ...extra }; port.structures.push(s); return s; };
  addStruct('customs', gSide * (Fr / 2 - 26), -D + 18, 26, 10, 6.5, SEA);
  const roles = ['warehouse', 'warehouse', 'port_crane_shed', 'warehouse']; let ri = 0;
  for (const a of slots) { const arch = roles[ri++ % roles.length], w = Math.round(40 + bs.next() * 10), d = 21, h = 10 + Math.round(bs.next() * 2), r = put('building', a - w / 2, a + w / 2, backV - d / 2, backV + d / 2, { archetype: arch }); if (!r) continue; const [x, z] = W(a, backV);
    const b = { id: 'port_bld_' + port.buildings.length, faction: world.faction, district: 'industrial', districtId: -1, archetype: arch, port: true, position: { x, y: Lq, z }, rotation: SEA, dimensions: { width: w, height: h, depth: d }, structure: { material: 'steel', integrity: w * d * 14, maxIntegrity: w * d * 14, armor: 110 }, tactical: { blocksLineOfSight: true, coverValue: .85, traversable: false }, destructionState: 'intact', foundation: { level: Lq, depth: 0 }, frontEdge: null, seed: 700000 + port.buildings.length * 31, frontSides: [] };
    port.buildings.push(b); }
  addStruct('tower', -gSide * (Fr / 2 - 14), -32, 8, 8, 26, SEA) || addStruct('tower', -gSide * (Fr / 2 - 30), -40, 8, 8, 26, SEA);
  const pm = port.piers.length ? port.piers[0].a + (port.piers[port.piers.length - 1].a - port.piers[0].a) / 2 : A1 - 60;
  addStruct('harbourmaster', Math.round(pm / 4) * 4, -15, 22, 12, 9, SEA) || addStruct('harbourmaster', Math.round(pm / 4) * 4 + 30, -15, 22, 12, 9, SEA);
  { const a = gSide * (Fr / 2 - 3), v = -D + 5, [x, z] = W(a, v); port.structures.push({ id: 'port_gatehouse_0', type: 'gatehouse', a, v, x, z, w: 4, d: 4, h: 3.4, rot: LAND, y: Lq }); }
  /* vias de tren de mercancias (dos vias paralelas tras las pilas), acortadas para no cruzar tanques/silos */
  let trackA0 = A0 + 12, trackA1 = A1 - 12; if (style !== 'fishing') { if (tankSide > 0) trackA1 = Math.min(trackA1, tankFoot.a0 - 8); else trackA0 = Math.max(trackA0, tankFoot.a1 + 8); }
  port.rails.push({ id: 'track_0', a0: trackA0, a1: trackA1, v: -55.5, gauge: 1.5, track: true }, { id: 'track_1', a0: trackA0, a1: trackA1, v: -60, gauge: 1.5, track: true }); put('rail', trackA0, trackA1, -62, -53, {}, 0);
  { const ws = sub('wagons'), nW = style === 'fishing' ? 0 : 4 + Math.floor(ws.next() * 4); let a = trackA0 + 14 + Math.floor(ws.next() * 40); for (let k = 0; k < nW && a + 16 < trackA1; k++) { const [x, z] = W(a + 7.5, -55.5); port.wagons.push({ id: 'wagon_' + k, x, z, a: a + 7.5, v: -55.5, len: 14.6, col: Math.floor(ws.next() * 7), load: ws.next() < .7 ? 1 : 0 }); a += 15.6; } }
  /* pilas de contenedores */
  const cs = sub('containers'), nbands = 1, bandV = [[-30, -45.6]], bay = 12.5, pitchV = 2.6;
  for (let b = 0; b < nbands; b++) { let a = A0 + 8; const [bv0, bv1] = bandV[b]; while (a < A1 - 14) { let placed = false;  for (let nb = style === 'fishing' ? 4 : 9; nb >= 3; nb--) { const len = nb * bay; if (a + len > A1 - 8) continue; const r = put('block', a, a + len, bv1, bv0, { id: 'block_' + port.blocks.length }, 1.2); if (!r) continue; placed = true; const rows = 6, blk = { id: r.id, a0: a, a1: a + len, v0: bv0, v1: bv1, bays: nb, rows, tiersMax: 4, seed: Math.floor(cs.next() * 1e6) }; port.blocks.push(blk); a += len + 11; break; } if (!placed) a += 6; } }
  const cfill = Math.max(.35, 1 - (style === 'fishing' ? .5 : 0));
  for (const blk of port.blocks) { const bsx = sub('blk' + blk.seed); const peak = bsx.next() * blk.bays; for (let i = 0; i < blk.bays; i++) for (let r = 0; r < blk.rows; r++) { if (bsx.next() < .1) continue; const base = Math.min(4, 1 + Math.round(2.4 * (1 - Math.abs(i - peak) / (blk.bays * .8)) + bsx.next() * 1.2)), tiers = clamp(Math.round(base * cfill + .4), 1, 4), a = blk.a0 + (i + .5) * bay, v = blk.v0 - (r + .5) * pitchV, [x, z] = W(a, v), long = bsx.next() < .68 ? 1 : 0, col = Math.floor(bsx.next() * pal.length);
      for (let t = 0; t < tiers; t++) port.containers.push([+x.toFixed(2), +z.toFixed(2), +(Lq + t * PORT_SPEC.boxH).toFixed(2), long ? 12.2 : 6.1, (t * 3 + col) % pal.length, 0]); } } /* [x,z,y0,largo,color,reservado]; eje largo = a (z mundo) */
  /* cola de camiones en el carril de la puerta y en el patio */
  { const ts = sub('trucks'), nT = style === 'fishing' ? 2 : 4 + Math.floor(ts.next() * 4); for (let k = 0; k < nT; k++) { const lane = k % 2 ? 1 : -1, a = gSide * (Fr / 2 - 14 - Math.floor(k / 2) * 17), v = -D + 5 + lane * 2.1, [x, z] = W(a, v); port.trucks.push({ id: 'truck_' + k, x, z, heading: lane > 0 ? (gSide > 0 ? 0 : Math.PI) : (gSide > 0 ? Math.PI : 0), col: Math.floor(ts.next() * pal.length), load: ts.next() < .75 }); } }
  /* grua(s) movil(es) de cabria en el patio: apoyadas junto al cantil */
  { const ms = sub('mobile'), nM = style === 'fishing' ? 1 : 2; for (let k = 0; k < nM; k++) { const a = Math.round(((port.piers[0] ? port.piers[0].a : A1 - 40) + (k ? 30 : -30)) / 4) * 4, v = -7, r = items.find((q) => q.type === 'mobile' && ovl(q, { a0: a - 6, a1: a + 6, v0: v - 5, v1: v + 5 })); if (r) continue; const [x, z] = W(a, v); port.mobileCranes.push({ id: 'mcrane_' + k, a, v, x, z, heading: SEA + (ms.next() - .5) * .8, boom: .55 + ms.next() * .25 }); items.push({ type: 'mobile', a0: a - 6, a1: a + 6, v0: v - 5, v1: v + 5 }); } }
  /* rompeolas curvo (brazo largo + espigon corto) y faro */
  { const vS = Lp + 76, aR = A1 + 9, aT = A0 + 20, rr = 46; const pts = [[...W(aR, 0)], [...W(aR, vS - rr)]]; for (let k = 1; k <= 8; k++) { const t = (k / 8) * Math.PI / 2; pts.push(W(aR - rr + rr * Math.cos(t), vS - rr + rr * Math.sin(t))); } pts.push(W(aT + 40, vS), W(aT, vS));
    port.breakwaters.push({ id: 'bw_main', pts: densify(pts, 8), width: 15, top: 2.8 });
    const aM = A0 - 8, vM = Lp + 30; port.breakwaters.push({ id: 'bw_mole', pts: densify([W(aM, 0), W(aM, vM)], 8), width: 12, top: 2.5 });
    const tipS = W(aT, vS), tipN = W(aM, vM); port.lighthouse = { id: 'lighthouse', x: tipS[0], z: tipS[1], y: 2.8, h: 17, a: aT, v: vS }; port.beacons.push({ id: 'beacon_g', x: tipS[0] - 5, z: tipS[1], y: 2.8, a: aT, v: vS, color: 'green' }, { id: 'beacon_r', x: tipN[0], z: tipN[1], y: 2.5, a: aM, v: vM, color: 'red' });
    port.entrance = { a: (aT + aM) / 2, v: (vS + vM) / 2, width: Math.hypot(aT - aM, vS - vM) - 12, x: W((aT + aM) / 2, (vS + vM) / 2)[0], z: W((aT + aM) / 2, (vS + vM) / 2)[1] };
    const e = port.entrance; for (let k = 0; k < 6; k++) { const side = k % 2 ? 1 : -1, a = e.a + side * 17 + (k * 3 % 5 - 2), v = e.v + 34 + Math.floor(k / 2) * 44, [x, z] = W(a, v); port.buoys.push({ id: 'buoy_' + k, x, z, a, v, color: side > 0 ? 'green' : 'red', kind: 'channel' }); } }
  /* barcos amarrados: ranuras por muelle + atraque del cantil + dársena exterior */
  placeShips(world, port, { sub, R, style, Fr, Lp, Lc, Wp, A0, A1, berth, W });
  /* farolas (props 'lamp'), valla trasera y marcas */
  lamps(port, { W, A0, A1, Lq, gSide, D });
  port.fence = [[[A0, -D + .6], [A1, -D + .6]], [[A0, -D + .6], [A0, -2]], [[A1, -D + .6], [A1, -2]]]; if (gSide > 0) port.fence.splice(2, 1, [[A1, -D + 12], [A1, -2]]); else port.fence.splice(1, 1, [[A0, -D + 12], [A0, -2]]);
  /* zonas circulares (flores, rutas): cubren el patio */
  port.zones = []; for (let a = A0 + 40; a <= A1 - 20; a += 70) { const [x, z] = W(a, -D / 2); port.zones.push({ x, z, r: 66, port: true }); } if (!port.zones.length) { const [x, z] = W(0, -D / 2); port.zones.push({ x, z, r: 66, port: true }); }
  for (const q of port.zones) world.zones.push(q);
  for (const b of port.buildings) world.buildings.push(b);
  for (const l of port.lamps) world.props.push(l);
  /* piezas sobre cubierta/tierra (para consultas y pruebas) */
  port.bounds = (() => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const add = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }; for (const p of [W(A0 - 30, -D), W(A1 + 30, -D), W(A0 - 30, vSfar(port)), W(A1 + 30, vSfar(port))]) add(p[0], p[1]); return { x0, x1, z0, z1 }; })();
  port.deckAt = (x, z) => { for (const d of port.decks) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return d.y; return null; };
  Object.defineProperty(port, 'deckAt', { enumerable: false });
  const nb = (arr) => arr.length;
  port.stats = { style, frontage: Fr, berthLength: Lc, piers: nb(port.piers), pierLength: Lp, cranes: nb(port.cranes), mobileCranes: nb(port.mobileCranes), containers: nb(port.containers), blocks: nb(port.blocks), buildings: nb(port.buildings), structures: nb(port.structures), tanks: nb(port.tanks), silos: nb(port.silos), ships: nb(port.ships), boats: nb(port.boats), outerShips: port.ships.filter((s) => s.slot === 'outer').length, trucks: nb(port.trucks), wagons: nb(port.wagons), lamps: nb(port.lamps), buoys: nb(port.buoys), level: Lq, zc, access: { length: access.length, grade: access.grade, maxGrade: access.maxGrade, nodeId: access.nodeId, nodeDist: access.nodeDist } };
  return port;
}
const vSfar = (p) => p.pierLen + 76 + 8;

/* ---------- barcos ---------- */
const SHIP_DEF = { /* [largo min, max, manga] */
  containership: [112, 132, 20], cargo: [72, 100, 15], tanker: [78, 104, 17], tug: [16, 20, 7], fishing: [22, 30, 7.4], junk: [24, 32, 8], sampan: [9, 12, 3], sailboat: [10, 14, 3.8], launch: [8, 11, 3.2] };
export const SHIP_MODELS = Object.keys(SHIP_DEF);
function placeShips(world, port, o) {
  const { sub, R, style, Lp, Lc, Wp, A0, A1, berth, W } = o, ss = sub('ships'), F = FACTIONS[world.faction];
  const pick = { container: { berth: ['containership'], pier: ['tanker', 'cargo', 'tug', 'cargo', 'tanker', 'tug'], outer: ['containership', 'cargo', 'fishing'] }, cargo: { berth: ['cargo'], pier: ['cargo', 'tanker', 'tug', 'cargo', 'tanker', 'fishing'], outer: ['cargo', 'sailboat', 'fishing'] }, fishing: { berth: ['fishing'], pier: ['junk', 'fishing', 'sampan', 'junk', 'fishing', 'tug'], outer: ['junk', 'cargo', 'fishing'] } }[style];
  if (style === 'fishing' && world.faction === 'liao') { pick.pier = ['junk', 'junk', 'sampan', 'fishing', 'junk', 'tug']; }
  const mk = (model, slot, a, v, heading, extra = {}) => { const d = SHIP_DEF[model], len = Math.round((d[0] + (d[1] - d[0]) * ss.next()) * 10) / 10, [x, z] = W(a, v); const s = { id: 'ship_' + port.ships.length, model, slot, x, z, a, v, heading, length: len, beam: d[2], seed: Math.floor(ss.next() * 1e6), bob: ss.next() * 6.28, color: Math.floor(ss.next() * port.palette.length), ...extra }; port.ships.push(s); return s; };
  const slots = [];
  slots.push({ kind: 'berth', model: pick.berth[0] });
  port.piers.forEach((p, k) => { for (const sd of [-1, 1]) slots.push({ kind: 'pier', pier: p, side: sd, model: pick.pier[(k * 2 + (sd > 0 ? 1 : 0)) % pick.pier.length] }); });
  let nMoored = 0; const order = slots.map((s, i) => [s, ss.next() + (i === 0 ? -5 : 0)]).sort((p, q) => p[1] - q[1]).map((q) => q[0]), want = clamp(Math.round(3 + R.occ * (slots.length - 2)), 3, 8);
  for (const sl of order) { if (nMoored >= want) break;
    if (sl.kind === 'berth') { const maxL = berth.a1 - berth.a0 - 14, d = SHIP_DEF[sl.model], len = Math.min(d[1], maxL), a = (berth.a0 + berth.a1) / 2 + (ss.next() - .5) * 6; const sh = mk(sl.model, 'berth', a, 2.6 + d[2] / 2, ss.next() < .5 ? 0 : Math.PI, { maxLen: maxL }); sh.length = Math.min(sh.length, len); nMoored++; }
    else { const d = SHIP_DEF[sl.model], p = sl.pier, a = p.a + sl.side * (Wp / 2 + 1.7 + d[2] / 2), len = Math.min(d[1], Lp - 16); const vc = 8 + len / 2 + 2; const sh = mk(sl.model, 'pier', a, vc, ss.next() < .5 ? SEA : LAND, { maxLen: Lp - 16 }); sh.length = Math.min(sh.length, Lp - 16); nMoored++; } }
  /* dársena exterior */
  const nOut = 1 + (R.ord < .45 ? 1 : 0) + (R.ord < .15 ? 1 : 0), vO = Lp + 38, spanO = A1 - A0 - 70, pitchO = spanO / nOut;
  for (let k = 0; k < nOut; k++) { const model = pick.outer[k % pick.outer.length], a = A0 + 35 + pitchO * (k + .5), sh = mk(model, 'outer', a, vO + (ss.next() - .5) * 6, (ss.next() < .5 ? 0 : Math.PI) + (ss.next() - .5) * .16); sh.length = Math.min(sh.length, pitchO - 14, 100); sh.maxLen = pitchO - 14; }
  /* pequena marina/pesquera: barquitas en el pantalan de servicio (lado -a del primer muelle) */
  const nB = style === 'fishing' ? 8 + Math.floor(ss.next() * 4) : 3 + Math.floor(ss.next() * 3), bm = style === 'fishing' ? (world.faction === 'liao' ? ['sampan', 'junk', 'sampan', 'fishing', 'launch'] : ['sampan', 'fishing', 'sampan', 'launch', 'junk']) : ['sailboat', 'launch', 'sailboat', 'launch'];
  const pierL = port.piers[0]; for (let k = 0; k < nB; k++) { const model = bm[k % bm.length], d = SHIP_DEF[model]; let a, v, hd;
    if (k % 2 === 0 || !pierL) { a = berth.a1 + 6 + (k >> 1) * 0 + 0; v = 3 + d[2] / 2 + (k >> 1) * 0; hd = SEA; a = berth.a1 + 5 + d[2] / 2; v = 4 + d[0] / 2 + ((k >> 1) % 3) * 10; hd = SEA; } else { a = pierL.a - (Wp / 2 + 1.5 + d[2] / 2) - ((k >> 1) % 2) * (d[2] + 1.2); v = 6 + d[0] / 2 + ((k >> 1) % 3) * (d[0] + 2); hd = LAND; }
    const [x, z] = W(a, v); const b = { id: 'boat_' + port.boats.length, model, x, z, a, v, heading: hd + (ss.next() - .5) * .08, length: Math.round((d[0] + (d[1] - d[0]) * ss.next()) * 10) / 10, beam: d[2], seed: Math.floor(ss.next() * 1e6), bob: ss.next() * 6.28, color: Math.floor(ss.next() * port.palette.length), slot: 'marina' }; port.boats.push(b); }
  /* se descartan las barquitas que choquen con barcos, muelles o rompeolas (modelo puro: cajas orientadas) */
  const hit = (A, B) => obbOverlap(A, B, 1.2);
  port.boats = port.boats.filter((b, i) => { const bb = shipBox(b); if (port.ships.some((s) => hit(bb, shipBox(s)))) return false; if (port.boats.slice(0, i).some((q) => hit(bb, shipBox(q)))) return false; if (port.piers.some((p) => hit(bb, { cx: (p.deck.x0 + p.deck.x1) / 2, cz: (p.deck.z0 + p.deck.z1) / 2, hx: (p.deck.x1 - p.deck.x0) / 2, hz: (p.deck.z1 - p.deck.z0) / 2, ux: 1, uz: 0 }))) return false; return true; });
  port.boats.forEach((b, i) => { b.id = 'boat_' + i; });
}
export function shipBox(s) { const ux = Math.sin(s.heading), uz = Math.cos(s.heading); return { cx: s.x, cz: s.z, hx: s.length / 2, hz: s.beam / 2, ux, uz }; } /* eje largo = (ux,uz) */
export function obbOverlap(A, B, m = 0) { const ax = [[A.ux, A.uz], [-A.uz, A.ux]], bx = [[B.ux, B.uz], [-B.uz, B.ux]], dx = B.cx - A.cx, dz = B.cz - A.cz;
  for (const [px, pz] of [...ax, ...bx]) { const ra = A.hx * Math.abs(px * A.ux + pz * A.uz) + A.hz * Math.abs(px * -A.uz + pz * A.ux), rb = B.hx * Math.abs(px * B.ux + pz * B.uz) + B.hz * Math.abs(px * -B.uz + pz * B.ux); if (Math.abs(dx * px + dz * pz) > ra + rb + m) return false; } return true; }

function lamps(port, o) {
  const { W, A0, A1, Lq, gSide, D } = o, add = (a, v, rot) => { const [x, z] = W(a, v); port.lamps.push({ type: 'lamp', x, y: Lq + .05, z, rot, banner: false, port: true }); };
  for (let a = A0 + 20; a <= A1 - 10; a += 38) add(a, -24.6, SEA);
  for (const p of port.piers) for (let v = 14; v <= p.len - 8; v += 30) { add(p.a - p.w / 2 + 1, v, SEA + Math.PI / 2 * 0 + Math.PI / 2); add(p.a + p.w / 2 - 1, v + 15, SEA - Math.PI / 2 * 0 - Math.PI / 2); }
  for (let a = A0 + 30; a <= A1 - 20; a += 46) add(a, -D + 7, LAND);
  add(gSide * (port.F / 2 - 2), -D + 1.5, LAND); add(gSide * (port.F / 2 - 2), -D + 9, LAND);
}

/* ------------------------------------------------------------------ consultas y cajas (pruebas) */
export const portAt = (world, x, z, m = 0) => { const p = world.port; if (!p) return null; const b = p.bounds; return x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m ? p : null; };
/* altura de cubierta del puerto sobre el agua en (x,z) (muelles) o null */
export const portDeckAt = (world, x, z) => (world.port ? world.port.deckAt(x, z) : null);
/* cajas (a,v) -> mundo: [{id,type,pts}] de lo construido sobre tierra/cubierta, para pruebas de solape */
export function portBoxes(port) {
  const W = port.W, rc = (a0, a1, v0, v1) => [W(a0, v0), W(a1, v0), W(a1, v1), W(a0, v1)], out = [];
  for (const b of port.buildings) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2; out.push({ id: b.id, type: 'building', pts: [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [b.position.x + lx * c + lz * s, b.position.z - lx * s + lz * c]) }); }
  for (const s of port.structures) out.push({ id: s.id, type: s.type, pts: rc(s.a - s.w / 2, s.a + s.w / 2, s.v - s.d / 2, s.v + s.d / 2) });
  for (const t of port.tanks) out.push({ id: t.id, type: 'tank', pts: rc(t.a - t.r, t.a + t.r, t.v - t.r, t.v + t.r) });
  for (const t of port.silos) out.push({ id: t.id, type: 'silo', pts: rc(t.a - t.r, t.a + t.r, t.v - t.r, t.v + t.r) });
  for (const c of port.cranes) out.push({ id: c.id, type: 'crane', pts: c.kind === 'gantry' ? rc(c.a - 8, c.a + 8, -21, -1) : rc(c.a - 5, c.a + 5, -11, -1) });
  for (const b of port.blocks) out.push({ id: b.id, type: 'block', pts: rc(b.a0, b.a1, b.v0, b.v1) });
  return out;
}
