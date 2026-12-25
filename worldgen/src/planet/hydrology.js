/* Planeta · hidrologia sobre la malla global: priority-flood (relleno de depresiones), direccion de flujo, acumulacion, lagos (con endorreicos en clima seco),
   rios como polilineas suavizadas (Chaikin) con caudal, y un indice espacial para evaluar el surco a cualquier LOD. Puro, sin THREE. */
import { clamp, sstep, mix } from './noise3.js';

/* ---- monton binario (clave Float64, valor Int32) ---- */
export function Heap(cap) {
  const k = new Float64Array(cap + 1), v = new Int32Array(cap + 1); let n = 0;
  return {
    get size() { return n; },
    push(key, val) { let i = ++n; while (i > 1) { const p = i >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; },
    pop() { const out = v[1], key = k[n], val = v[n]; n--; let i = 1; while (true) { let c = i << 1; if (c > n) break; if (c < n && k[c + 1] < k[c]) c++; if (k[c] >= key) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = key; v[i] = val; return out; },
  };
}

/* h: altura gruesa por celda (<=0 = mar). Devuelve filled, parent (-1 = mar/raiz), order (orden de extraccion: padre antes que hijo). */
export function priorityFlood(G, h, eps = .02) {
  const M = G.M, filled = new Float64Array(M), parent = new Int32Array(M).fill(-1), closed = new Uint8Array(M), order = new Int32Array(M); let no = 0; const heap = Heap(M * 2);
  for (let c = 0; c < M; c++) if (h[c] <= 0) { closed[c] = 1; filled[c] = h[c]; }
  for (let c = 0; c < M; c++) if (h[c] <= 0) { let edge = false; for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) if (h[G.nbr[q]] > 0) { edge = true; break; } if (edge) heap.push(0, c); }
  while (heap.size) {
    const c = heap.pop(); order[no++] = c; const fc = h[c] <= 0 ? 0 : filled[c];
    for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; if (closed[n]) continue; closed[n] = 1; parent[n] = c; const f = Math.max(h[n], fc + eps); filled[n] = f; heap.push(f, n); }
  }
  return { filled, parent, order: order.subarray(0, no) };
}

/* Hidrologia completa. runoff: escorrentia por celda (ya ponderada por area y humedad). C: preset de clima. */
export function computeHydrology(G, h, runoff, C, S) {
  const M = G.M, { filled, parent, order } = priorityFlood(G, h), lakeMin = 30 * S;
  const lake = new Uint8Array(M), ocean = new Uint8Array(M);
  for (let c = 0; c < M; c++) { ocean[c] = h[c] <= 0 ? 1 : 0; if (!ocean[c] && filled[c] - h[c] > lakeMin) lake[c] = 1; }
  { // descarta depresiones pequeñas y poco profundas (ruido de la malla gruesa): un lago real tiene >= 2 celdas o >= 120*S m de profundidad
    const seen = new Uint8Array(M), stk = [];
    for (let s0 = 0; s0 < M; s0++) { if (!lake[s0] || seen[s0]) continue; const cells = []; seen[s0] = 1; stk.push(s0); let dmax = 0;
      while (stk.length) { const c = stk.pop(); cells.push(c); dmax = Math.max(dmax, filled[c] - h[c]); for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; if (lake[n] && !seen[n]) { seen[n] = 1; stk.push(n); } } }
      if (cells.length < Math.round(7 / Math.max(.15, C.lakes)) && dmax < 300 * S) for (const c of cells) lake[c] = 0; } }
  // componentes de lago
  const lakeId = new Int32Array(M).fill(-1), lakes = [], st = [];
  for (let s = 0; s < M; s++) { if (!lake[s] || lakeId[s] >= 0) continue; const k = lakes.length, cells = []; lakeId[s] = k; st.push(s);
    while (st.length) { const c = st.pop(); cells.push(c); for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; if (lake[n] && lakeId[n] < 0) { lakeId[n] = k; st.push(n); } } }
    lakes.push({ id: k, cells, level: 0, outlet: -1, inflow: 0, terminal: false, area: 0 }); }
  const accum = (block) => { const acc = new Float64Array(M); for (let c = 0; c < M; c++) acc[c] = ocean[c] ? 0 : runoff[c];
    for (let i = order.length - 1; i >= 0; i--) { const c = order[i], p = parent[c]; if (p >= 0 && !ocean[c] && !(block && block[c])) acc[p] += acc[c]; } return acc; };
  let acc = accum(null);
  // salida de cada lago: la celda del lago cuyo padre no es del mismo lago (la de mayor nivel rellenado = vertedero)
  const block = new Uint8Array(M);
  for (const L of lakes) { let lv = 0; for (const c of L.cells) lv = Math.max(lv, filled[c]); L.level = lv; let best = -1, ba = -1; for (const c of L.cells) { const p = parent[c]; if (p >= 0 && lakeId[p] !== L.id && acc[c] > ba) { ba = acc[c]; best = c; } }
    L.outlet = best; L.inflow = ba < 0 ? 0 : ba; L.area = L.cells.reduce((a, c) => a + G.area[c], 0) * G.cs * G.cs / 1e6;
    if (C.endo > 0 && L.inflow < C.endo && best >= 0) { L.terminal = true; block[best] = 1; } }
  if (lakes.some((l) => l.terminal)) acc = accum(block);
  const lakeLevel = new Float32Array(M).fill(-Infinity); for (const L of lakes) for (const c of L.cells) lakeLevel[c] = L.level;
  const salt = new Uint8Array(M); for (const L of lakes) if (L.terminal) for (const c of L.cells) { salt[c] = 1; for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const n = G.nbr[q]; if (!ocean[n]) salt[n] = Math.max(salt[n], 1); } }
  return { filled, parent, order, acc, lake, lakeId, lakes, lakeLevel, ocean, salt };
}

/* Rios: celdas con acc >= thr (y no lago). Cadenas entre confluencias, suavizadas con Chaikin; segmentos con caudal. */
export function buildRivers(G, H, thr, S, opt = {}) {
  const M = G.M, { acc, parent, lake, ocean, filled } = H, isR = new Uint8Array(M), indeg = new Int32Array(M);
  for (let c = 0; c < M; c++) if (!ocean[c] && !lake[c] && acc[c] >= thr) isR[c] = 1;
  for (let c = 0; c < M; c++) if (isR[c]) { const p = parent[c]; if (p >= 0 && isR[p]) indeg[p]++; }
  const sq = Math.sqrt(S), widthOf = (a) => (3 + 1.4 * Math.pow(Math.max(a, 1), .62)) * sq, depthOf = (w) => .8 + .06 * w;
  const surfOf = (c) => (ocean[c] ? 0 : Math.max(filled[c], 0));
  const chains = []; // cada cadena: arrays de celdas
  for (let c = 0; c < M; c++) {
    if (!isR[c] || indeg[c] === 1) continue; const ch = [c]; let cur = c;
    while (true) { const p = parent[cur]; if (p < 0) break; ch.push(p); if (!isR[p] || indeg[p] !== 1) break; cur = p; }
    chains.push(ch);
  }
  // un ciclo puro de indeg==1 no puede existir (arbol), asi que no se pierde ninguna celda de rio
  const segs = []; // {x0,y0,z0,x1,y1,z1,s0,s1,w0,w1,a0,a1}
  let km = 0; const ends = []; // cadenas: extremos para estadisticas
  for (const ch of chains) {
    let pts = ch.map((c) => ({ x: G.dir[3 * c], y: G.dir[3 * c + 1], z: G.dir[3 * c + 2], s: surfOf(c), a: isR[c] ? acc[c] : (acc[ch[ch.length - 2]] || 1) }));
    for (let it = 0; it < 2 && pts.length > 2; it++) { const np = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], f = (u, v, t) => u * (1 - t) + v * t, mk = (t) => { let x = f(a.x, b.x, t), y = f(a.y, b.y, t), z = f(a.z, b.z, t); const l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l, s: f(a.s, b.s, t), a: f(a.a, b.a, t) }; }; if (i > 0) np.push(mk(.25)); if (i < pts.length - 2) np.push(mk(.75)); } np.push(pts[pts.length - 1]); pts = np; }
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], w0 = widthOf(a.a), w1 = widthOf(b.a); segs.push({ x0: a.x, y0: a.y, z0: a.z, x1: b.x, y1: b.y, z1: b.z, s0: a.s, s1: b.s, w0, w1, a0: a.a, a1: b.a });
      km += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * G.R / 1000; }
    const last = ch[ch.length - 1]; ends.push({ end: last, toSea: !!ocean[last], toLake: !!lake[last], toRiver: !!isR[last], start: ch[0], acc: acc[ch.length > 1 && !isR[last] ? ch[ch.length - 2] : last], len: ch.length });
  }
  const nR = segs.length, X0 = new Float64Array(nR * 3), E = new Float64Array(nR * 3), S0 = new Float32Array(nR), S1 = new Float32Array(nR), W0 = new Float32Array(nR), W1 = new Float32Array(nR), A0 = new Float32Array(nR), A1 = new Float32Array(nR), EE = new Float64Array(nR);
  segs.forEach((s, i) => { X0[3 * i] = s.x0; X0[3 * i + 1] = s.y0; X0[3 * i + 2] = s.z0; E[3 * i] = s.x1 - s.x0; E[3 * i + 1] = s.y1 - s.y0; E[3 * i + 2] = s.z1 - s.z0; EE[i] = E[3 * i] ** 2 + E[3 * i + 1] ** 2 + E[3 * i + 2] ** 2 || 1e-30; S0[i] = s.s0; S1[i] = s.s1; W0[i] = s.w0; W1[i] = s.w1; A0[i] = s.a0; A1[i] = s.a1; });
  // indice por celda: cada segmento en las celdas de sus muestras y los 8 vecinos
  const lists = new Map(); const add = (c, i) => { let a = lists.get(c); if (!a) lists.set(c, (a = [])); if (a[a.length - 1] !== i) a.push(i); };
  segs.forEach((s, i) => { const L = Math.hypot(s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0) * G.R, n = Math.max(1, Math.ceil(L / (G.cs * .5)));
    for (let k = 0; k <= n; k++) { const t = k / n; let x = s.x0 + (s.x1 - s.x0) * t, y = s.y0 + (s.y1 - s.y0) * t, z = s.z0 + (s.z1 - s.z0) * t; const l = Math.hypot(x, y, z), c = G.cellOf(x / l, y / l, z / l); add(c, i); for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) add(G.nbr[q], i); } });
  const iStart = new Int32Array(M + 1); let tot = 0; for (const a of lists.values()) tot += a.length; const iList = new Int32Array(tot); let p = 0;
  for (let c = 0; c < M; c++) { iStart[c] = p; const a = lists.get(c); if (a) { const u = [...new Set(a)]; for (const i of u) iList[p++] = i; } } iStart[M] = p;
  return { isR, segs: nR, km, chains: chains.length, ends, X0, E, EE, S0, S1, W0, W1, A0, A1, iStart, iList: iList.subarray(0, p), widthOf, depthOf, sq };
}

/* Consulta: rellena out {d,hw,vr,surf,depth,w}; devuelve true si el punto esta dentro del radio de valle. nF: ruido de meandro. */
export function makeRiverQuery(G, RV, nF, P) {
  const R = G.R, cs = G.cs, cap = cs * .95, amp0 = .3 * cs / R, Fw = R / (2.6 * cs), A = P.A;
  const { X0, E, EE, S0, S1, W0, W1, iStart, iList, depthOf } = RV;
  return {
    segments: RV.segs,
    at(x, y, z, out, meander = 1) {
      const c = G.cellOf(x, y, z), lo = iStart[c], hi = iStart[c + 1]; if (lo === hi) return false;
      const amp = amp0 * meander * 1.4, ax = x + amp * nF(x * Fw, y * Fw, z * Fw), ay = y + amp * nF(x * Fw + 9.1, y * Fw, z * Fw - 3.7), az = z + amp * nF(x * Fw - 5.3, y * Fw + 2.2, z * Fw);
      let best = Infinity, bd = 0, bt = 0, bi = -1;
      for (let k = lo; k < hi; k++) { const i = iList[k], dx = ax - X0[3 * i], dy = ay - X0[3 * i + 1], dz = az - X0[3 * i + 2]; let t = (dx * E[3 * i] + dy * E[3 * i + 1] + dz * E[3 * i + 2]) / EE[i]; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = dx - E[3 * i] * t, qy = dy - E[3 * i + 1] * t, qz = dz - E[3 * i + 2] * t, d2 = qx * qx + qy * qy + qz * qz, hw = (W0[i] + (W1[i] - W0[i]) * t) * .5, sc = Math.sqrt(d2) * R - hw; if (sc < best) { best = sc; bd = Math.sqrt(d2) * R; bt = t; bi = i; } }
      if (bi < 0) return false; const w = W0[bi] + (W1[bi] - W0[bi]) * bt, hw = w * .5; out.d = bd; out.w = w; out.hw = hw; out.surf = S0[bi] + (S1[bi] - S0[bi]) * bt; out.depth = depthOf(w);
      out.vr = Math.min(hw + 4 + hw * A.valley, cap); return bd < out.vr;
    },
  };
}
