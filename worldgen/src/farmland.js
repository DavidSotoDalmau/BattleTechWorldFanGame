/* Zona agricola: granjas, campos de cultivo, corrales, ganado y caminos de tierra sobre suelo llano fuera del casco urbano.
   Modulo puro (sin Three.js): produce datos deterministas en world.farmland; la geometria se construye en farmlandMesh.js.
   Se ejecuta despues de distritos, calles y edificios: nada de lo nuevo pisa calzada, edificios existentes, agua ni zonas "duras" (espaciopuerto). */
import { roadSdf } from './roadSdf.js';

const RES = 12;
export const CROPS = ['wheat', 'corn', 'plowed', 'vineyard', 'rice', 'orchard', 'pasture', 'hay'];
/* pesos de cultivo por faccion */
const CROP_W = {
  liao: { rice: 34, corn: 14, wheat: 10, plowed: 14, vineyard: 4, orchard: 10, pasture: 8, hay: 6 },
  kurita: { rice: 30, orchard: 14, plowed: 14, wheat: 10, corn: 8, pasture: 10, hay: 8, vineyard: 2 },
  davion: { wheat: 26, corn: 18, pasture: 18, hay: 10, orchard: 8, plowed: 12, vineyard: 4, rice: 0 },
  marik: { vineyard: 28, orchard: 14, wheat: 18, plowed: 14, hay: 10, pasture: 10, corn: 6, rice: 0 },
  steiner: { wheat: 20, hay: 20, pasture: 26, plowed: 14, corn: 6, orchard: 8, vineyard: 0, rice: 0 },
};
const ROW = { wheat: [1.1, .8], corn: [1.5, 2.1], plowed: [1.4, .32], vineyard: [2.4, 1.5], rice: [.9, .38], orchard: [0, 0], pasture: [0, 0], hay: [0, 0] };

function sat(a, b) { /* OBB (x,z,tx,tz,hw,hd): tx,tz = eje del ancho */
  const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z;
  for (const q of ax.concat(bx)) { const ra = a.hw * Math.abs(q[0] * a.tx + q[1] * a.tz) + a.hd * Math.abs(q[0] * -a.tz + q[1] * a.tx), rb = b.hw * Math.abs(q[0] * b.tx + q[1] * b.tz) + b.hd * Math.abs(q[0] * -b.tz + q[1] * b.tx); if (Math.abs(dx * q[0] + dz * q[1]) > ra + rb) return false; } return true; }
const obb = (x, z, rot, hw, hd, g = 0) => ({ x, z, tx: Math.cos(rot), tz: -Math.sin(rot), hw: hw + g, hd: hd + g });

export function generateFarmland(T, F, Dm, graph, mask, zones, buildings, core, rng) {
  const HALF = T.size / 2, N = Math.ceil(T.size / RES); /* Pulido 57: segun el tamano de la ciudad (900 y 150 con 1800 m) */
  const t0 = performance.now();
  const sdf = graph._sdf || (graph._sdf = roadSdf(graph, T.size, 1.5));
  const fid = F.id, out = { farms: [], fields: [], pens: [], enclosures: [], buildings: [], animals: [], bales: [], tractors: [], troughs: [], trees: [], paths: [], yards: [], stats: {} };
  /* --- raster de aptitud (8 m): suelo llano, seco, agricola/no urbano, lejos de calzada, edificios y hitos --- */
  const ok = new Uint8Array(N * N), cellOf = (x, z) => { const i = Math.floor((x + HALF) / RES), j = Math.floor((z + HALF) / RES); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  const bmark = new Uint8Array(N * N);
  for (const b of buildings) { const R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 8; for (let j = Math.floor((b.position.z - R + HALF) / RES); j <= Math.floor((b.position.z + R + HALF) / RES); j++) for (let i = Math.floor((b.position.x - R + HALF) / RES); i <= Math.floor((b.position.x + R + HALF) / RES); i++) if (i >= 0 && j >= 0 && i < N && j < N) bmark[j * N + i] = 1; }
  const zs = zones.map((q) => ({ x: q.x, z: q.z, r: q.r + 16 + (q.hard ? 30 : 0) }));
  let okCells = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -HALF + (i + .5) * RES, z = -HALF + (j + .5) * RES; if (Math.abs(x) > HALF - 28 || Math.abs(z) > HALF - 28 || bmark[j * N + i]) continue;
    const d = Dm.at(x, z); if (d >= 0 && Dm.districts[d].type !== 'agricultural') continue;
    const h = T.heightAt(x, z); if (h < 1.8 || T.slopeAt(x, z) > .17) continue;
    if (T.heightAt(x + 10, z) < 1.3 || T.heightAt(x - 10, z) < 1.3 || T.heightAt(x, z + 10) < 1.3 || T.heightAt(x, z - 10) < 1.3) continue;
    if (sdf.at(x, z) < 6 || mask.at(x, z)) continue; let bad = false; for (const q of zs) if (Math.hypot(q.x - x, q.z - z) < q.r) { bad = true; break; } if (bad) continue;
    ok[j * N + i] = 1; okCells++; }
  /* distancia aproximada (m) a la calzada mas cercana: transformada de distancia (chamfer) sobre la rejilla de 8 m */
  const rd = new Float32Array(N * N).fill(1e4);
  for (const e of graph.edges) { if (e.bridge) continue; const A = graph.nodes[e.a], B = graph.nodes[e.b], n = Math.max(1, Math.ceil(e.length / 3)); for (let k = 0; k <= n; k++) { const c = cellOf(A.x + (B.x - A.x) * k / n, A.z + (B.z - A.z) * k / n); if (c >= 0) rd[c] = 0; } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = j * N + i; let v = rd[c]; if (i) v = Math.min(v, rd[c - 1] + RES); if (j) v = Math.min(v, rd[c - N] + RES); if (i && j) v = Math.min(v, rd[c - N - 1] + RES * 1.414); if (i < N - 1 && j) v = Math.min(v, rd[c - N + 1] + RES * 1.414); rd[c] = v; }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const c = j * N + i; let v = rd[c]; if (i < N - 1) v = Math.min(v, rd[c + 1] + RES); if (j < N - 1) v = Math.min(v, rd[c + N] + RES); if (i < N - 1 && j < N - 1) v = Math.min(v, rd[c + N + 1] + RES * 1.414); if (i && j < N - 1) v = Math.min(v, rd[c + N - 1] + RES * 1.414); rd[c] = v; }
  const roadDist = (x, z) => { const c = cellOf(x, z); return c < 0 ? 1e4 : rd[c]; };
  const okAt = (x, z) => { const c = cellOf(x, z); return c >= 0 && ok[c] === 1; };
  /* rectangulo orientado: todas las muestras (6 m) sobre celdas aptas + desnivel acotado */
  const toW = (o, lx, lz) => [o.x + lx * Math.cos(o.rot) + lz * Math.sin(o.rot), o.z - lx * Math.sin(o.rot) + lz * Math.cos(o.rot)];
  const rectRange = (cx, cz, rot, hw, hd) => { const o = { x: cx, z: cz, rot }; let hmin = 1e9, hmax = -1e9;
    const na = Math.max(1, Math.ceil(2 * hw / 6)), nb = Math.max(1, Math.ceil(2 * hd / 6)); for (let ia = 0; ia <= na; ia++) for (let ib = 0; ib <= nb; ib++) { const a = -hw + 2 * hw * ia / na, b = -hd + 2 * hd * ib / nb, [x, z] = toW(o, a, b); if (!okAt(x, z) || sdf.at(x, z) < 3 || mask.at(x, z)) return 1e9; /* muestra fina: ni calzada ni acera aunque la celda de 12 m sea apta */ const h = T.heightAt(x, z); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); }
    return hmax - hmin; };
  const rectOk = (cx, cz, rot, hw, hd, maxRange) => rectRange(cx, cz, rot, hw, hd) <= maxRange;
  /* aplanado rectangular (bancales): el interior queda a 'level', con talud suave de 'blend' m hacia el exterior */
  const flatRect = (cx, cz, rot, hw, hd, level, blend) => { const c = Math.cos(rot), s = Math.sin(rot), R = Math.hypot(hw, hd) + blend, n = T.n, CELL = T.cell, H = T.heights, hf = T.size / 2;
    for (let j = Math.max(0, Math.floor((cz - R + hf) / CELL)); j <= Math.min(n - 1, Math.ceil((cz + R + hf) / CELL)); j++) for (let i = Math.max(0, Math.floor((cx - R + hf) / CELL)); i <= Math.min(n - 1, Math.ceil((cx + R + hf) / CELL)); i++) {
      const x = -hf + i * CELL - cx, z = -hf + j * CELL - cz, lx = x * c - z * s, lz = x * s + z * c, dx = Math.max(0, Math.abs(lx) - hw), dz = Math.max(0, Math.abs(lz) - hd), d = Math.hypot(dx, dz); if (d >= blend) continue;
      const u = d / blend, t = 1 - u * u * (3 - 2 * u); H[j * n + i] += (level - H[j * n + i]) * t; } };
  /* ocupacion (hash espacial de OBB) */
  const K = 64, occ = new Map(), allOcc = []; const okey = (i, j) => i * 7919 + j;
  const occPut = (r) => { allOcc.push(r); const R = Math.hypot(r.hw, r.hd); for (let i = Math.floor((r.x - R) / K); i <= Math.floor((r.x + R) / K); i++) for (let j = Math.floor((r.z - R) / K); j <= Math.floor((r.z + R) / K); j++) { const k = okey(i, j); (occ.get(k) || occ.set(k, []).get(k)).push(r); } };
  const occHit = (r) => { const R = Math.hypot(r.hw, r.hd); for (let i = Math.floor((r.x - R) / K); i <= Math.floor((r.x + R) / K); i++) for (let j = Math.floor((r.z - R) / K); j <= Math.floor((r.z + R) / K); j++) { const l = occ.get(okey(i, j)); if (l) for (const q of l) if (sat(r, q)) return true; } return false; };
  /* carretera mas cercana (solo se usa para unas decenas de candidatos) */
  const edges = graph.edges.filter((e) => !e.bridge), nodes = graph.nodes;
  const EK = 64, eh = new Map(); edges.forEach((e, i) => { const A = nodes[e.a], B = nodes[e.b]; for (let ci = Math.floor(Math.min(A.x, B.x) / EK); ci <= Math.floor(Math.max(A.x, B.x) / EK); ci++) for (let cj = Math.floor(Math.min(A.z, B.z) / EK); cj <= Math.floor(Math.max(A.z, B.z) / EK); cj++) { const k = ci * 7919 + cj; (eh.get(k) || eh.set(k, []).get(k)).push(i); } });
  const nearRoad = (x, z) => { let bd = 1e18, bp = null, be = null; const ci = Math.floor(x / EK), cj = Math.floor(z / EK);
    for (const r of [1, 2, 4, 8, 16]) { const seen = new Set(); for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { const l = eh.get(i * 7919 + j); if (!l) continue; for (const q of l) { if (seen.has(q)) continue; seen.add(q); const e = edges[q], A = nodes[e.a], B = nodes[e.b], dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / L2)), px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(px - x, pz - z) - e.width / 2; if (d < bd) { bd = d; bp = [px, pz]; be = e; } } } if (bp && bd <= r * EK) break; }
    return { d: bd, p: bp, e: be }; };
  const openness = (x, z) => { let c = 0; for (let a = -120; a <= 120; a += 24) for (let b = -120; b <= 120; b += 24) if (okAt(x + a, z + b)) c++; return c; };

  const target = Math.min(7, Math.round(okCells * RES * RES / 85000));
  const cellsList = []; for (let c = 0; c < ok.length; c++) if (ok[c] && rd[c] >= 24 && rd[c] <= 260) cellsList.push(c);
  if (!cellsList.length) return out;
  const YW = 28, YD = 24;                       // semi-ancho y semi-fondo del patio de la granja
  const crops = CROP_W[fid] || CROP_W.davion, cropList = Object.entries(crops).filter(([, w]) => w > 0);
  let farmId = 0, fieldId = 0, penId = 0, bid = 0, tries = 0;
  const mkb = (farm, type, lx, lz, w, d, h, extra = {}) => { const [x, z] = toW(farm, lx, lz), y = farm.level; const b = { id: 'farm_b' + String(++bid).padStart(3, '0'), archetype: type, farm: farm.id, position: { x, y, z }, rotation: farm.rot + (extra.rot || 0), dimensions: { width: w, height: h, depth: d }, tactical: { blocksLineOfSight: true, coverValue: .6, traversable: false }, structure: { material: 'wood', integrity: Math.round(w * d * h * .3), maxIntegrity: Math.round(w * d * h * .3), armor: 20 }, ...extra }; delete b.rot; out.buildings.push(b); return b; };

  for (let nf = 0; nf < target && tries < 6000; nf++) {
    /* candidatos de granja: el mas abierto entre varios validos */
    let best = null, found = 0;
    for (; tries < 6000 && found < 12; tries++) {
      const c = cellsList[Math.floor(rng.next() * cellsList.length)], x = -HALF + ((c % N) + rng.next()) * RES, z = -HALF + (((c / N) | 0) + rng.next()) * RES;
      const sd = roadDist(x, z); if (sd < 26 || sd > 260) continue; if (out.farms.some((f) => Math.hypot(f.x - x, f.z - z) < 150)) continue;
      const nr = nearRoad(x, z); if (!nr.p) continue; const fx = nr.p[0] - x, fz = nr.p[1] - z, fl = Math.hypot(fx, fz) || 1, rot = Math.atan2(fx / fl, fz / fl);
      if (!rectOk(x, z, rot, YW + 2, YD + 2, 5.5)) continue;
      if (buildings.some((b) => Math.hypot(b.position.x - x, b.position.z - z) < 75 + Math.hypot(b.dimensions.width, b.dimensions.depth) / 2)) continue;
      /* camino recto hasta la calzada: celdas transitables y sin ocupar */
      const f0 = [x + fx / fl * (YD + 2), z + fz / fl * (YD + 2)], pl = nr.d - (YD + 2) - 1; if (pl < 4) continue; let pathOk = true; const ps = [];
      for (let t = 0; t <= pl; t += 6) { const px = f0[0] + fx / fl * t, pz = f0[1] + fz / fl * t, c2 = cellOf(px, pz); if (c2 < 0 || bmark[c2] || T.heightAt(px, pz) < 1.5 || T.slopeAt(px, pz) > .2 || zs.some((q) => Math.hypot(q.x - px, q.z - pz) < q.r - 12)) { pathOk = false; break; } ps.push([px, pz]); }
      if (!pathOk) continue; found++; const op = openness(x, z); if (!best || op > best.op) best = { x, z, rot, op, nr, f0, pl, fx: fx / fl, fz: fz / fl };
    }
    if (!best) break;
    const level = (() => { let s = 0, n = 0; for (let a = -YW; a <= YW; a += 14) for (let b = -YD; b <= YD; b += 12) { s += T.heightAt(...toW({ x: best.x, z: best.z, rot: best.rot }, a, b)); n++; } return s / n; })();
    const farm = { id: 'farm_' + String(++farmId).padStart(2, '0'), x: best.x, z: best.z, rot: best.rot, level, yard: { hw: YW, hd: YD }, main: null, roadPoint: best.nr.p, buildings: [] };
    /* cultivo principal de la comarca de esta granja */
    { let t = 0; for (const [, w] of cropList) t += w; let r = rng.next() * t; for (const [k, w] of cropList) { r -= w; if (r <= 0) { farm.main = k; break; } } if (!farm.main) farm.main = cropList[0][0]; }
    out.farms.push(farm); out.yards.push({ farm: farm.id, x: farm.x, z: farm.z, rot: farm.rot, hw: YW + 1, hd: YD + 1 });
    occPut(obb(farm.x, farm.z, farm.rot, YW + 2, YD + 2));
    /* camino de tierra hasta la calle */
    { const [fx, fz] = [best.fx, best.fz], a = best.f0, L = best.pl; const b = [a[0] + fx * L, a[1] + fz * L]; out.paths.push({ farm: farm.id, w: 4.2, pts: [[farm.x + fx * (YD - 4), farm.z + fz * (YD - 4)], a, b] });
      for (let t = 0; t < L; t += 7) occPut(obb(a[0] + fx * (t + 3.5), a[1] + fz * (t + 3.5), 0, 4.5, 4.5)); }
    /* edificios del patio (coordenadas locales: +z hacia la calle) */
    farm.buildings.push(mkb(farm, 'farmhouse', -15, 13, 11 + Math.round(rng.next() * 3), 9, 6.2, { style: rng.int(0, 2) }).id);
    farm.buildings.push(mkb(farm, 'barn', 12, -8, 14, 22, 8.6).id);
    const ns = rng.chance(.7) ? 2 : 1; for (let s = 0; s < ns; s++) farm.buildings.push(mkb(farm, 'silo', 23, -17 + s * 6, 4.8, 4.8, 12 + s * 1.5, { cyl: true }).id);
    farm.buildings.push(mkb(farm, 'stable', -14, -14, 20, 8, 4.6).id);
    farm.buildings.push(mkb(farm, 'coop', -22.5, .5, 3.6, 3, 2.3).id);
    if (rng.chance(.45)) { farm.buildings.push(mkb(farm, 'windmill', 24, 12, 4.4, 4.4, 16, { cyl: true }).id); farm.windmill = true; }
    if (rng.chance(.5)) farm.buildings.push(mkb(farm, 'shed', 2, -22, 7, 5, 3.4).id);
    { const [tx, tz] = toW(farm, 5 + rng.range(-1, 1), 17); out.tractors.push({ farm: farm.id, x: tx, z: tz, rot: farm.rot + rng.range(-.4, .4) + (rng.chance(.5) ? 0 : Math.PI), c: rng.int(0, 2) }); }
    for (let k = 0; k < 5; k++) { const [bx, bz] = toW(farm, 9 + (k % 3) * 2.2 + rng.range(-.3, .3), 7 + Math.floor(k / 3) * 2.2); out.bales.push({ x: bx, z: bz, rot: farm.rot + rng.range(0, 6), k: rng.chance(.7) ? 'round' : 'square', farm: farm.id }); }
    { const [tx, tz] = toW(farm, -14, -8.2); out.troughs.push({ x: tx, z: tz, rot: farm.rot, w: 3.2 }); }
    /* corral del gallinero + corrales de ganado pegados al patio */
    { const run = { cx: -22.5, cz: 5.2, hw: 4.5, hd: 2.9, kind: 'run' }, [rx, rz] = toW(farm, run.cx, run.cz), E = { id: 'enc_' + out.enclosures.length, kind: 'run', animal: 'chicken', farm: farm.id, x: rx, z: rz, hw: run.hw, hd: run.hd, rot: farm.rot, gate: 2, style: 'wire' }; out.enclosures.push(E);
      for (let k = 0; k < 9; k++) { const [ax, az] = toW(farm, run.cx + rng.range(-3.8, 3.8), run.cz + rng.range(-2.2, 2.2)); out.animals.push({ k: 'chicken', x: ax, z: az, rot: rng.range(0, 6.28), s: rng.range(.9, 1.1), v: rng.int(0, 2) }); } }
    const penSpec = [['cow', 30, 24], ['sheep', 26, 20], ['pig', 20, 16]].sort(() => rng.next() - .5), sides = [['r', 2], ['l', 3], ['b', 4]].sort(() => rng.next() - .5); let np = 0;
    for (const [kind, pw, pd] of penSpec) { if (np >= 3) break;
      for (const [side] of sides) { if (side === 'x') continue; const lx = side === 'r' ? YW + 3 + pw / 2 : side === 'l' ? -(YW + 3 + pw / 2) : 0, lz = side === 'b' ? -(YD + 3 + pd / 2) : side === 'r' ? -4 : -2, gate = side === 'r' ? 3 : side === 'l' ? 2 : 0;
        const [wx, wz] = toW(farm, lx, lz); if (!rectOk(wx, wz, farm.rot, pw / 2 + 1, pd / 2 + 1, 3.5)) continue; const r = obb(wx, wz, farm.rot, pw / 2 + .6, pd / 2 + .6); if (occHit(r)) continue;
        occPut(r); sides.find((q) => q[0] === side)[0] = 'x'; const pen = { id: 'pen_' + String(++penId).padStart(2, '0'), farm: farm.id, kind, x: wx, z: wz, rot: farm.rot, hw: pw / 2, hd: pd / 2 }; out.pens.push(pen); np++;
        out.enclosures.push({ id: 'enc_' + out.enclosures.length, kind: 'pen', animal: kind, farm: farm.id, x: wx, z: wz, hw: pw / 2, hd: pd / 2, rot: farm.rot, gate, style: 'wood' });
        const n = kind === 'cow' ? rng.int(4, 7) : kind === 'sheep' ? rng.int(7, 12) : rng.int(4, 7), sep = kind === 'cow' ? 3.2 : kind === 'sheep' ? 2 : 2.2, placed = [];
        for (let t = 0; t < n * 12 && placed.length < n; t++) { const ax = rng.range(-pw / 2 + 2, pw / 2 - 2), az = rng.range(-pd / 2 + 2, pd / 2 - 2); if (placed.some(([a2, b2]) => Math.hypot(a2 - ax, b2 - az) < sep)) continue; placed.push([ax, az]); const [x, z] = toW(pen, ax, az); out.animals.push({ k: kind, x, z, rot: rng.range(0, 6.28), s: rng.range(.92, 1.08), v: rng.int(0, 2) }); }
        { const [tx, tz] = toW(pen, 0, pd / 2 - 1.6); out.troughs.push({ x: tx, z: tz, rot: farm.rot, w: pw > 24 ? 4.4 : 3.2 }); }
        break; } }
    /* campos alrededor de la granja */
    let nfld = 0; const maxF = rng.int(4, 7);
    for (let t = 0; t < 160 && nfld < maxF; t++) {
      const th = rng.range(0, 6.2832), dist = rng.range(60, 230), cx = farm.x + Math.cos(th) * dist, cz = farm.z + Math.sin(th) * dist, rot = farm.rot + (rng.chance(.5) ? 0 : Math.PI / 2) + (rng.chance(.25) ? rng.range(-.25, .25) : 0);
      const sc = t < 70 ? 1 : t < 120 ? .75 : .55, w = rng.range(42, 96) * sc, d = rng.range(34, 74) * sc, hw = w / 2, hd = d / 2; if (!okAt(cx, cz)) continue;
      /* cultivo: del principal con prob. alta */
      let crop; { let tt = 0; for (const [, ww] of cropList) tt += ww; let r = rng.next() * tt; crop = farm.main; if (!rng.chance(.55)) for (const [k, ww] of cropList) { r -= ww; if (r <= 0) { crop = k; break; } } }
      const rg = rectRange(cx, cz, rot, hw + 1.5, hd + 1.5); if (rg > (fid === 'kurita' || fid === 'liao' ? 6 : 3.5)) continue; if (crop === 'rice' && rg > 1.1 && !rng.chance(.6)) crop = 'plowed';
      const r = obb(cx, cz, rot, hw + 1.5, hd + 1.5), rb = obb(cx, cz, rot, hw + 1.5 + 8, hd + 1.5 + 8); if (occHit(rb)) continue;
      if (crop === 'rice' && T.heightAt(cx, cz) > 30) crop = 'plowed';
      occPut(r); if (rg > 1.1 || crop === 'rice') { let sum = 0, cnt = 0; for (let a = -hw; a <= hw; a += hw / 2) for (let b = -hd; b <= hd; b += hd / 2) { sum += T.heightAt(...toW({ x: cx, z: cz, rot }, a, b)); cnt++; } flatRect(cx, cz, rot, hw + 1.5, hd + 1.5, sum / cnt, 8); }
      const fld = { id: 'field_' + String(++fieldId).padStart(3, '0'), farm: farm.id, crop, x: cx, z: cz, rot, hw, hd, rowSp: ROW[crop][0], rowH: ROW[crop][1], seed: Math.floor(rng.next() * 1e9), animal: null };
      const toF = [farm.x - cx, farm.z - cz], lx = toF[0] * Math.cos(rot) - toF[1] * Math.sin(rot), lz = toF[0] * Math.sin(rot) + toF[1] * Math.cos(rot); // direccion a la granja en local
      const gate = Math.abs(lz) * hw > Math.abs(lx) * hd ? (lz > 0 ? 0 : 1) : (lx > 0 ? 2 : 3);
      out.fields.push(fld); nfld++;
      out.enclosures.push({ id: 'enc_' + out.enclosures.length, kind: 'field', farm: farm.id, field: fld.id, x: cx, z: cz, hw, hd, rot, gate, style: crop === 'rice' ? 'bund' : 'wood' });
      const FL = { x: cx, z: cz, rot };
      if (crop === 'pasture') { fld.animal = rng.chance(.55) ? 'cow' : 'sheep'; const n = Math.round(w * d / (fld.animal === 'cow' ? 520 : 190)), placed = []; for (let q = 0; q < n * 14 && placed.length < n; q++) { const ax = rng.range(-hw + 3, hw - 3), az = rng.range(-hd + 3, hd - 3); if (placed.some(([a, b]) => Math.hypot(a - ax, b - az) < (fld.animal === 'cow' ? 3.4 : 2.2))) continue; placed.push([ax, az]); const [x, z] = toW(FL, ax, az); out.animals.push({ k: fld.animal, x, z, rot: rng.range(0, 6.28), s: rng.range(.92, 1.08), v: rng.int(0, 2) }); }
        const [tx, tz] = toW(FL, hw - 6, 0); out.troughs.push({ x: tx, z: tz, rot: rot + Math.PI / 2, w: 4.4 }); }
      else if (crop === 'orchard') { const sp = 6.5; for (let a = -hw + 4; a <= hw - 3; a += sp) for (let b = -hd + 4; b <= hd - 3; b += sp) { const [x, z] = toW(FL, a + rng.range(-.4, .4), b + rng.range(-.4, .4)); out.trees.push({ kind: 'fruit', x, z, s: rng.range(.85, 1.2), v: rng.int(0, 3) }); } }
      else if (crop === 'hay') { for (let a = -hw + 8; a <= hw - 6; a += 15) for (let b = -hd + 6; b <= hd - 5; b += 11) if (rng.chance(.75)) { const [x, z] = toW(FL, a + rng.range(-2, 2), b + rng.range(-1.5, 1.5)); out.bales.push({ x, z, rot: rot + rng.range(-.2, .2), k: 'round', farm: farm.id, field: fld.id }); } }
      else if (crop === 'plowed' || crop === 'wheat') { if (rng.chance(.5)) { const [x, z] = toW(FL, rng.range(-hw * .5, hw * .5), rng.range(-hd * .4, hd * .4)); out.tractors.push({ farm: farm.id, x, z, rot: rot + (rng.chance(.5) ? 0 : Math.PI), c: rng.int(0, 2), field: fld.id }); } }
    }
    /* arboles de sombra / frutales sueltos junto al camino y al patio */
    for (let k = 0; k < 8; k++) { const [x, z] = toW(farm, rng.range(-YW - 4, YW + 4), (rng.chance(.5) ? 1 : -1) * (YD + rng.range(4, 8))); if (okAt(x, z) && !occHit({ x, z, tx: 1, tz: 0, hw: 2, hd: 2 })) out.trees.push({ kind: k % 3 === 0 ? 'fruit' : 'shade', x, z, s: rng.range(.9, 1.3), v: rng.int(0, 3) }); }
  }
  /* nivelacion de los patios (despues de todas las comprobaciones de altura) */
  for (const f of out.farms) T.flatten(f.x, f.z, 42, f.level, 20);
  /* ocupacion para filtrar vegetacion urbana generica; consulta sobre rects con margen */
  out.occupied = (x, z, m = 2) => { const l = occ.get(okey(Math.floor(x / K), Math.floor(z / K))); if (!l) return false; const p = { x, z, tx: 1, tz: 0, hw: m, hd: m }; for (const q of l) if (sat(p, q)) return true; return false; };
  out.stats = { farms: out.farms.length, fields: out.fields.length, pens: out.pens.length, buildings: out.buildings.length, animals: out.animals.length, trees: out.trees.length, bales: out.bales.length, tractors: out.tractors.length, hectares: +(out.fields.reduce((a, f) => a + 4 * f.hw * f.hd, 0) / 10000).toFixed(1), okCells, ms: +(performance.now() - t0).toFixed(1) };
  return out;
}
