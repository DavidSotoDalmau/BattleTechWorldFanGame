/* Rotondas (Pulido 37): deteccion de cruces de 3+ calles y datos para SDF, mascara, trafico y dibujo (sin three).
   CRITERIO: un nodo del grafo se convierte en rotonda si confluyen >= 3 CALLES distintas, donde una "calle" es un par de tramos
   casi colineales (desviacion <= 30 grados de 180) o un tramo suelto sin pareja. Es decir:
     - grado >= 5 con >= 3 calles (p. ej. horizontal + vertical + diagonal = 6 tramos), o
     - grado 4 con >= 3 calles (un par colineal + 2 tramos sueltos) y al menos 3 de ellas de >= 12 m de ancho.
   Un cruce normal de dos calles (cuadricula, grado 4 con dos pares colineales) y los cruces en T NO son rotonda.
   Se descartan: puentes, casco antiguo ('historical'), distrito 'spaceport', cercania a zonas de hitos (zones; las 'hard' con margen extra),
   terreno inclinado o con agua, tramos demasiado cortos para el anillo, y rotondas demasiado juntas entre si.
   PULIDO 43 (criterio B, cruces de dos vias multicarril): ademas, un nodo de 4 ramas formando DOS calles que se cruzan (cada una un par casi colineal)
   con ejes entre 45 y 135 grados, o de 3 ramas en T (calle principal = par colineal + ramal), donde TODAS las calles son 'multicarril', es rotonda.
   'Multicarril' (isMultilane): calle con >= 2 carriles por sentido y (tipo de calle arterial/axis/avenue, o >= 6 carriles, o ancho >= 17 m). Las
   calles locales de 4 carriles de 14-16 m no cuentan (son casi toda la cuadricula), y un ramal residencial de un carril contra una arteria queda con semaforo/ceda.
   Anillo de UN carril (ver README Pulido 43); radio hasta 20 m si hay vias de 20+ m.
   Radio exterior R: 9-16 m (hasta 20 m en cruces multicarril de vias de 20+ m), el menor que permita que las bocas de entrada adyacentes no se solapen. La isla central mide R - anillo. */
const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const mod2pi = (a) => ((a % TAU) + TAU) % TAU;
export const ringWidthFor = (R) => Math.max(5.4, Math.min(7.4, R * .46));

/* calle multicarril: >= 2 carriles por sentido (lanes >= 4 en doble sentido) y arteria/eje/avenida, o >= 6 carriles, o ancho >= 17 m */
export const isMultilane = (e) => !e.bridge && e.type !== 'pedestrian' && (e.oneway ? false : (e.lanes >= 6 || (e.lanes >= 4 && (e.kind === 'arterial' || e.kind === 'axis' || e.kind === 'avenue' || e.width >= 17))));

/* Pulido 51: nudos de grado >= 5 ("hub"): todo nudo con >= 5 tramos transitables es rotonda salvo agua, pendiente extrema, puente, castillo, espaciopuerto o zona de hito.
   Para ello (1) el casco antiguo ('historical') admite rotondas circulares algo menores en hubs, (2) el radio puede subir hasta 22 m y, si hace falta, se admite mas solape de bocas,
   (3) la pendiente tolerada sube (la calzada y el anillo siguen el terreno) y (4) un PREPASO (`consolidate`) repara el grafo en lugar de rechazar: contrae al nudo los vecinos
   cuyo tramo es demasiado corto (une nodos cercanos, conservando la conectividad) y, si dos bocas casi paralelas no caben, elimina la mas estrecha si el grafo sigue conexo y sin cabos sueltos. */
const HUB_SLOPE = .30, HUB_RING_MAX = .5, HUB_RING_AVG = .30, MAXR_HUB = 22.01;
const segCross = (A, B, C, D) => { const r = (B.x - A.x) * (D.z - C.z) - (B.z - A.z) * (D.x - C.x); if (Math.abs(r) < 1e-9) return false; const t = ((C.x - A.x) * (D.z - C.z) - (C.z - A.z) * (D.x - C.x)) / r, u = ((C.x - A.x) * (B.z - A.z) - (C.z - A.z) * (B.x - A.x)) / r; return t > .01 && t < .99 && u > .01 && u < .99; };
const distSeg = (P, A, B) => { const dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.z - A.z) * dz) / L2)); return Math.hypot(A.x + dx * t - P.x, A.z + dz * t - P.z); };

export function detectRoundabouts(graph, T, Dm, zones = [], opts = {}) {
  const why = opts.why, rep = opts.report; /* rep: lista de cruces (hubs y multicarril) y su resultado: {n, x, z, deg, result} */
  const drivable = (e) => e.type !== 'pedestrian' && e.type !== 'military' && e.width >= 6 && !e.bridge;
  let nodes = graph.nodes, edges = graph.edges, inc = [];
  const rebuild = () => { inc = nodes.map(() => []); for (const e of edges) if (!e._dead) { inc[e.a].push(e); inc[e.b].push(e); } };
  rebuild();
  const wmax = (n) => inc[n].reduce((a, e) => Math.max(a, e.width), 0);

  /* ---- evaluacion de un nodo: {r:'ok', cand} o {r:causa, deg, hub, ...} (null si no es candidato) ---- */
  const evalNode = (n) => {
    const N = nodes[n], es = inc[n]; if (es.length < 3) return null;
    if (es.some((e) => e.bridge || e.kind === 'castle_ring' || e.kind === 'castle_link')) return es.filter((e) => drivable(e) || e.bridge).length >= 5 ? { r: 'bridge/castle', deg: es.length, hub: true } : null; /* Pulido 45: sin rotondas en la perimetral del castillo */
    const arms = es.map((e) => { const o = nodes[e.a === n ? e.b : e.a]; return { e, ang: Math.atan2(o.z - N.z, o.x - N.x), hw: e.width / 2, other: e.a === n ? e.b : e.a, ok: drivable(e) }; }).sort((p, q) => p.ang - q.ang);
    const dr = arms.filter((a) => a.ok); if (dr.length < 3) return null;
    /* calles: pares colineales + sueltos (solo tramos transitables) */
    const used = new Set(); const streets = [], sInfo = [];
    for (let i = 0; i < dr.length; i++) { if (used.has(i)) continue; let bj = -1, bd = .53; for (let j = i + 1; j < dr.length; j++) { if (used.has(j)) continue; const d = Math.abs(Math.abs(angDiff(dr[i].ang, dr[j].ang)) - Math.PI); if (d < bd) { bd = d; bj = j; } } used.add(i); if (bj >= 0) used.add(bj); streets.push(bj >= 0 ? Math.max(dr[i].e.width, dr[bj].e.width) : dr[i].e.width); sInfo.push({ pair: bj >= 0, ang: dr[i].ang, multi: isMultilane(dr[i].e) || (bj >= 0 && isMultilane(dr[bj].e)) }); }
    const nStreets = streets.length, nWide = streets.filter((w) => w >= 12).length;
    /* criterio B: dos calles multicarril que se cruzan (4 ramas) o T de dos calles multicarril (3 ramas) */
    let multiX = false;
    if (nStreets === 2 && sInfo.every((q) => q.multi)) { if (dr.length === 4 && sInfo.every((q) => q.pair)) { const d = Math.abs(angDiff(sInfo[0].ang, sInfo[1].ang)), cr = Math.min(d, Math.PI - d); multiX = cr >= Math.PI / 4 - .01; } else if (dr.length === 3 && sInfo.some((q) => q.pair)) multiX = true; }
    const critA = dr.length >= 4 && nStreets >= 3 && !(dr.length === 4 && nWide < 3), hub = dr.length >= 5, big = hub || multiX, deg = dr.length, base = { deg, hub: big };
    if (!critA && !multiX) return { ...base, r: nStreets < 3 ? 'streets' : 'wide4', hub: hub };
    const x = N.x, z = N.z, di = Dm.at(x, z); if (di < 0) return { ...base, r: 'district' }; const ty = Dm.districts[di].type;
    const hist = ty === 'historical'; if (ty === 'spaceport' || (hist && !hub)) return { ...base, r: 'district' };
    if (T.heightAt(x, z) < 1.7 || T.slopeAt(x, z) > (hub ? HUB_SLOPE : .14)) return { ...base, r: 'terrain' };
    /* radio: el menor para el que las bocas adyacentes caben (hubs: hasta 22 m y, en ultimo caso, mas solape de bocas; casco antiguo: desde 8,5 m) */
    const hwMax = Math.max(...arms.map((a) => a.hw)), rMax0 = multiX && hwMax >= 10 ? 20.01 : 16.01, rMin = hist ? Math.max(8.5, hwMax + 2.2) : Math.max(9, hwMax + 2.5);
    const fit = (rLo, rHi, fac) => { let worst = null; for (let r = rLo; r <= rHi; r += .5) { let ok = true; const rho = r - ringWidthFor(r) / 2, dl = (w) => Math.asin(Math.min(.9, Math.min(2.6, w * .19) / rho)); worst = null;
        for (let i = 0; i < arms.length && ok; i++) { const a = arms[i], b = arms[(i + 1) % arms.length], gap = i < arms.length - 1 ? b.ang - a.ang : arms[0].ang + TAU - a.ang;
          /* bocas: se admite cierto solape de asfalto entre bocas muy anchas (se funden con el anillo), pero los carriles de salida/entrada contiguos deben quedar separados */
          if (2 * r * Math.sin(Math.min(Math.PI, gap) / 2) < fac * (a.hw + b.hw) + 2 || gap < dl(a.hw * 2) + dl(b.hw * 2) + .12) { ok = false; worst = { i, a, b, gap }; } }
        if (ok) return { R: r }; } return { R: 0, worst }; };
    let f = fit(rMin, rMax0, .4); if (!f.R && big) { f = fit(rMin, MAXR_HUB, .4); if (!f.R) f = fit(rMin, MAXR_HUB, .22); }
    if (!f.R) return { ...base, r: 'mouths', worst: f.worst, arms };
    const R = f.R;
    for (const a of arms) { const oth = a.other, need = R + 12 + (inc[oth].length >= 3 ? wmax(oth) / 2 : 3); if (a.e.length < need) return { ...base, r: 'short', arm: a, need, arms, R }; }
    for (const q of zones) { if (Math.hypot(q.x - x, q.z - z) < q.r + R + (q.hard ? 40 : 6)) return { ...base, r: 'zone' }; }
    /* ninguna otra calle (no incidente) puede cruzar el anillo: distancia del centro al eje >= R + semiancho + 0,5 */
    for (const g of edges) { if (g._dead || g.a === n || g.b === n || g.type === 'pedestrian') continue; const C = nodes[g.a], D = nodes[g.b], m = R + g.width / 2 + .5; if (Math.abs(C.x - x) > m + Math.abs(D.x - C.x) || Math.abs(C.z - z) > m + Math.abs(D.z - C.z)) continue; if (distSeg(N, C, D) < m) return { ...base, r: 'clearance' }; }
    /* terreno bajo el anillo: sin agua ni desniveles fuertes (los hubs toleran pendiente: el anillo sigue el terreno) */
    let hmin = 1e9, hmax = -1e9, smax = 0, ssum = 0; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, px = x + Math.cos(a) * (R + 3), pz = z + Math.sin(a) * (R + 3), h = T.heightAt(px, pz); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); const sl = T.slopeAt(px, pz); smax = Math.max(smax, sl); ssum += sl; const d2 = Dm.at(px, pz); if (d2 >= 0 && Dm.districts[d2].type === 'spaceport') return { ...base, r: 'district' }; if (d2 >= 0 && Dm.districts[d2].type === 'historical' && !hub) return { ...base, r: 'district' }; }
    if (hmin < 1.4 || (!hub && hmax - hmin > 1.4) || (hub ? (smax > HUB_RING_MAX || ssum / 12 > HUB_RING_AVG) : smax > .22)) return { ...base, r: 'ring terrain' };
    return { ...base, r: 'ok', cand: { n, x, z, R, arms, streets: nStreets, deg, wide: nWide, multiX, byA: critA, hist, score: nStreets * 10 + deg * 2 + nWide } };
  };

  /* ---- operaciones sobre el grafo (con deshacer) ---- */
  const connectedWithout = (e) => { const seen = new Set([e.a]), st = [e.a]; while (st.length) { const u = st.pop(); for (const g of inc[u]) { if (g === e) continue; const v = g.a === u ? g.b : g.a; if (v === e.b) return true; if (!seen.has(v)) { seen.add(v); st.push(v); } } } return false; };
  const relen = (e) => { const A = nodes[e.a], B = nodes[e.b]; e.length = Math.hypot(A.x - B.x, A.z - B.z); e.slope = Math.abs(A.y - B.y) / Math.max(1, e.length); };
  /* inc se mantiene de forma incremental (detach/attach); los tramos eliminados llevan _dead y no estan en inc */
  const detach = (e) => { if (e._dead) return; for (const v of [e.a, e.b]) { const l = inc[v], i = l.indexOf(e); if (i >= 0) l.splice(i, 1); } };
  const attach = (e) => { if (e._dead) return; inc[e.a].push(e); inc[e.b].push(e); };
  const kill = (e) => { detach(e); e._dead = true; };
  const snapshot = (es) => es.map((e) => ({ e, a: e.a, b: e.b, length: e.length, slope: e.slope, dead: !!e._dead }));
  const restore = (sn) => { for (const s of sn) { detach(s.e); s.e.a = s.a; s.e.b = s.b; s.e.length = s.length; s.e.slope = s.slope; if (s.dead) s.e._dead = true; else delete s.e._dead; attach(s.e); } };
  const protectedEdge = (e) => e.bridge || e.kind === 'castle_ring' || e.kind === 'castle_link' || e.kind === 'imperial';
  /* contrae el nodo o dentro del nodo n (el hub no se mueve): las demas ramas de o pasan a salir de n; duplicados -> se queda el tramo mas ancho */
  const contract = (n, o, depth = 0) => {
    const eNO = inc[n].find((e) => (e.a === o || e.b === o)); if (!eNO || protectedEdge(eNO) || nodes[o].ring || inc[o].some(protectedEdge)) return null;
    const sn = snapshot([...new Set([...inc[o], ...inc[n]])]); kill(eNO); const moved = [];
    for (const f of [...inc[o]]) { const p = f.a === o ? f.b : f.a; const dup = inc[n].find((g) => (g.a === p || g.b === p));
      if (p === n) { kill(f); continue; }
      if (dup) { if (dup.width >= f.width) { kill(f); continue; } kill(dup); }
      detach(f); if (f.a === o) f.a = n; else f.b = n; attach(f); relen(f); moved.push(f); }
    const undoAll = [() => restore(sn)], fail = () => { while (undoAll.length) undoAll.pop()(); return null; };
    /* sin cabos nuevos: un vecino al que se le quito un duplicado no puede quedar con una sola calle */
    for (const e0 of sn) if (e0.e._dead && !e0.dead) for (const v of [e0.a, e0.b]) if (v !== n && v !== o && inc[v].length === 1) return fail();
    /* sin cruces con otras calles ni nodos encima del tramo movido; los tramos que quedan minusculos (< 8 m) se contraen tambien */
    for (const f of moved) { if (f._dead) continue; const A = nodes[f.a], B = nodes[f.b];
      if (f.length < 8) { const p = f.a === n ? f.b : f.a, u2 = depth < 3 ? contract(n, p, depth + 1) : null; if (!u2) return fail(); undoAll.push(u2); continue; }
      const x0 = Math.min(A.x, B.x), x1 = Math.max(A.x, B.x), z0 = Math.min(A.z, B.z), z1 = Math.max(A.z, B.z);
      for (const g of edges) { if (g._dead || g === f || g.a === f.a || g.a === f.b || g.b === f.a || g.b === f.b) continue; const C = nodes[g.a], D = nodes[g.b];
        if (Math.max(C.x, D.x) < x0 || Math.min(C.x, D.x) > x1 || Math.max(C.z, D.z) < z0 || Math.min(C.z, D.z) > z1) continue; if (segCross(A, B, C, D)) return fail(); }
      for (let k = 0; k < nodes.length; k++) { const P = nodes[k]; if (P.x < x0 - 3 || P.x > x1 + 3 || P.z < z0 - 3 || P.z > z1 + 3 || k === f.a || k === f.b || !inc[k].length) continue; if (distSeg(P, A, B) < 3) return fail(); } }
    return () => { while (undoAll.length) undoAll.pop()(); };
  };
  /* elimina un tramo (solo si el grafo sigue conexo, sin dejar un cabo suelto de grado 1 en el otro extremo) */
  const dropEdge = (e, keepEnd) => { if (protectedEdge(e)) return null; const o = e.a === keepEnd ? e.b : e.a, left = inc[o].length - 1; if (left === 1) return null; if (left >= 1 && !connectedWithout(e)) return null; const sn = snapshot([e]); kill(e); return () => restore(sn); };

  /* ---- prepaso: repara los hubs que fallan por 'short' o 'mouths' ---- */
  const failWhy = opts.failWhy || new Map(); /* causa final (agua/pendiente/zona...) por la que fallo la reparacion de un hub: solo para informar */
  /* prefiltro barato: >= 5 ramas, o 3-4 con >= 2 tramos multicarril (criterio B) */
  const couldHub = (n) => { const es = inc[n]; return es.length >= 5 || (es.length >= 3 && es.reduce((a, e) => a + (isMultilane(e) ? 1 : 0), 0) >= 2); };
  const nDr = (n) => inc[n].filter(drivable).length;
  const tryRepair = (n0) => {
    const undos = []; let dropped = false, h = n0; const deg0 = nDr(n0); /* h: nodo-hub actual (puede cambiar si el hub se funde en su vecino) */
    for (let it = 0; it < 14; it++) { const ev = evalNode(h); if (!ev) break; if (ev.r === 'ok') return true;
      let u = null;
      if (ev.r === 'short') { const bad = ev.arms.filter((a) => a.ok && a.e.length < ev.R + 12 + (inc[a.other].length >= 3 ? wmax(a.other) / 2 : 3)).sort((p, q) => p.e.length - q.e.length);
        for (const a of bad) { u = contract(h, a.other); if (u && nDr(h) > 8) { u(); u = null; } if (u) break; }
        if (!u) for (const a of bad) { u = contract(a.other, h); if (u && nDr(a.other) > 8) { u(); u = null; } if (u) { h = a.other; break; } } /* el hub se funde en su vecino */
        if (!u) for (const a of bad) { if (inc[a.other].length === 1) { u = dropEdge(a.e, h); if (u) break; } } /* cabo suelto corto */
        if (!u && ev.deg >= 6) for (const a of bad) { u = dropEdge(a.e, h); if (u) { dropped = true; break; } } }
      else if (ev.r === 'mouths' && ev.worst) { const { a, b } = ev.worst, cand = [a, b].filter((q) => q.ok).sort((p, q) => p.e.width - q.e.width || q.e.length - p.e.length), gap0 = ev.worst.gap;
        /* 1) fundir con el hub el vecino de una de las dos bocas (la rama pasa a apuntar al nodo siguiente) solo si el hueco angular mejora */
        for (const q of cand) { if (inc[q.other].length > 2) continue; const c = contract(h, q.other); if (!c) continue; const e2 = evalNode(h); if (e2 && e2.r === 'mouths' && e2.worst && e2.worst.gap <= gap0 + .02) { c(); continue; } u = c; break; }
        /* 2) unir los dos vecinos si estan cerca */
        if (!u && a.ok && b.ok) { const pa = nodes[a.other], pb = nodes[b.other]; if (Math.hypot(pa.x - pb.x, pa.z - pb.z) < 45 && inc[a.other].some((g) => g.a === b.other || g.b === b.other)) u = contract(a.other, b.other); }
        /* 3) ultimo recurso: dos bocas casi paralelas son una bifurcacion en Y; se quita la mas estrecha (el grafo sigue conexo, sin cabos sueltos) y el hub puede quedar en cruce normal (estadistica 'demoted') */
        if (!u) for (const q of cand) { const d = dropEdge(q.e, h); if (d) { u = d; dropped = true; break; } } }
      if (!u) break; undos.push(u); }
    const fin = evalNode(h); if (fin && fin.r === 'ok') return true;
    if ((dropped || nDr(h) < deg0) && (!fin || fin.r === 'streets' || fin.r === 'wide4')) { if (opts.stats) opts.stats.demoted = (opts.stats.demoted || 0) + 1; return true; }
    if (fin && fin.r !== 'short' && fin.r !== 'mouths') failWhy.set(Math.round(nodes[n0].x) + ',' + Math.round(nodes[n0].z), fin.r);
    while (undos.length) undos.pop()(); return false;
  };
  if (opts.merge !== false) {
    let changed = false;
    const failedAt = new Map(), moves = []; for (let pass = 0; pass < 6; pass++) { let any = false; const hubs = [];
      for (let n = 0; n < nodes.length; n++) { if (!couldHub(n)) continue; const ev = evalNode(n); if (ev && ev.hub && (ev.r === 'short' || ev.r === 'mouths')) hubs.push([n, ev.deg]); }
      hubs.sort((p, q) => q[1] - p[1] || p[0] - q[0]);
      for (const [n] of hubs) { if (inc[n].length < 3) continue; const before = evalNode(n); if (!before || (before.r !== 'short' && before.r !== 'mouths')) continue; const N0 = nodes[n], fa = failedAt.get(n); if (fa !== undefined && !moves.some((m, k) => k >= fa && Math.hypot(m.x - N0.x, m.z - N0.z) < 140)) continue;
        if (tryRepair(n)) { any = true; moves.push({ x: N0.x, z: N0.z }); } else failedAt.set(n, moves.length); }
      if (!any) break; changed = true; }
    if (changed) { /* compacta: fuera nodos huerfanos y tramos eliminados (los nodos conservan su orden relativo) */
      const idMap = new Int32Array(nodes.length).fill(-1), keep = []; nodes.forEach((N, i) => { if (inc[i].length) { idMap[i] = keep.length; keep.push(N); } });
      const E2 = edges.filter((e) => !e._dead); keep.forEach((N, i) => { N.id = i; }); for (const e of E2) { e.a = idMap[e.a]; e.b = idMap[e.b]; } E2.forEach((e) => { relen2(e, keep); });
      graph.nodes = nodes = keep; graph.edges = edges = E2; rebuild(); }
  }
  function relen2(e, ns) { const A = ns[e.a], B = ns[e.b]; e.length = Math.hypot(A.x - B.x, A.z - B.z); e.slope = Math.abs(A.y - B.y) / Math.max(1, e.length); }

  if (!opts.failWhy) Object.defineProperty(graph, 'rbFailWhy', { value: failWhy, enumerable: false, configurable: true }); /* solo informe (arnes) */
  /* ---- evaluacion final: candidatos ---- */
  const cands = [], rejK = (k) => { if (why) why[k] = (why[k] || 0) + 1; };
  for (let n = 0; n < nodes.length; n++) { const ev = evalNode(n); if (!ev) continue;
    if (ev.r === 'ok') { cands.push(ev.cand); continue; }
    if ((ev.r === 'short' || ev.r === 'mouths') && failWhy.has(Math.round(nodes[n].x) + ',' + Math.round(nodes[n].z))) ev.r = failWhy.get(Math.round(nodes[n].x) + ',' + Math.round(nodes[n].z));
    rejK(ev.r); if (rep && ev.hub && ev.r !== 'streets' && ev.r !== 'wide4') rep.push({ n, x: nodes[n].x, z: nodes[n].z, deg: ev.deg, result: ev.r });
    else if (rep && ev.deg >= 5) rep.push({ n, x: nodes[n].x, z: nodes[n].z, deg: ev.deg, result: ev.r }); }
  cands.sort((p, q) => q.score - p.score || p.n - q.n);
  const out = [];
  for (const c of cands) { if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < o.radius + c.R + 18)) { if ((c.multiX || c.deg >= 5) && rep) rep.push({ n: c.n, x: c.x, z: c.z, deg: c.deg, result: 'spacing' }); continue; }
    if ((c.multiX || c.deg >= 5) && rep) rep.push({ n: c.n, x: c.x, z: c.z, deg: c.deg, result: 'ok' });
    const ringW = ringWidthFor(c.R), rI = c.R - ringW;
    out.push({ node: c.n, x: c.x, z: c.z, y: nodes[c.n].y, radius: c.R, islandRadius: rI, ringWidth: ringW, laneRadius: rI + ringW / 2, streets: c.streets, degree: c.deg, multi: c.multiX && !c.byA, historical: !!c.hist,
      arms: c.arms.map((a) => ({ edge: a.e.id, other: a.other, ang: a.ang, hw: a.hw, drivable: a.ok })), variety: 0 }); }
  /* variedad determinista de la isla central */
  out.sort((p, q) => p.node - q.node);
  out.forEach((r, i) => { const h = Math.abs(Math.sin((r.node * 12.9898 + (opts.seed || 0) * 78.233 + i) * 43758.5453)) % 1; const small = r.islandRadius < 4.6;
    r.variety = small ? (h < .5 ? 'tree' : 'garden') : ['tree', 'fountain', 'monument', 'garden'][Math.floor(h * 4) % 4]; });
  return out;
}

/* Lamparas (props 'lamp') alrededor del anillo, en la acera entre bocas; reutiliza el modelo y la iluminacion nocturna de las farolas */
export function roundaboutLamps(world) {
  const out = [], T = world.terrain, sdf = world.roads._sdf;
  for (const r of world.roundabouts || []) { const arms = r.arms.map((a) => a.ang).sort((p, q) => p - q), n = arms.length, mine = [];
    for (let i = 0; i < n; i++) { const a0 = arms[i], a1 = i === n - 1 ? arms[0] + TAU : arms[i + 1], gap = a1 - a0;
      for (const f of [.5, .3, .7]) { const a = a0 + gap * f; let done = false;
        for (const dr of [1.5, 1.1, 2.0]) { const rr = r.radius + dr, x = r.x + Math.cos(a) * rr, z = r.z + Math.sin(a) * rr;
          if (sdf) { const sd = sdf.at(x, z); if (!(sd > .5 && sd < 2.6)) continue; } if (T.heightAt(x, z) < 1.4 || mine.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) continue;
          const l = { type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-Math.cos(a), -Math.sin(a)), banner: false, rb: r.node }; mine.push(l); out.push(l); done = true; break; }
        if (done && f === .5) break; } }
    /* respaldo: si las bocas anchas se funden y casi no queda acera en el anillo, farolas en la acera de cada rama junto a la entrada */
    /* Pulido 57: con 5+ ramas anchas (hw 7-11 m) sobre un anillo pequeno las bocas se funden y no queda acera cerca: se prueban varias distancias a lo largo de cada rama (hasta radio+24 m) */
    for (const ds of [7, 11, 15, 20, 24]) for (const ar of r.arms) { const cap = ds === 7 ? 4 : 3; /* solo la pasada original llega a 4; las lejanas solo rellenan hasta el minimo de 3 (no cambian los anillos que ya los tenian) */ if (mine.length >= cap) break; for (const sg of [1, -1]) { if (mine.length >= cap) break; const o = [Math.cos(ar.ang), Math.sin(ar.ang)], tn = [-o[1], o[0]], s0 = r.radius + ds, l = sg * (ar.hw + .9), x = r.x + o[0] * s0 + tn[0] * l, z = r.z + o[1] * s0 + tn[1] * l;
        if (sdf) { const sd = sdf.at(x, z); if (!(sd > .5 && sd < 2.6)) continue; } if (T.heightAt(x, z) < 1.4 || mine.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) continue;
        const l2 = { type: 'lamp', x, y: T.heightAt(x, z) + .15, z, rot: Math.atan2(-tn[0] * sg, -tn[1] * sg), banner: false, rb: r.node }; mine.push(l2); out.push(l2); } } }
  return out;
}

/* arboles de la isla central (props 'tree': los dibuja la capa de vegetacion existente) */
export function roundaboutTrees(world, kind) {
  const out = [], T = world.terrain;
  for (const r of world.roundabouts || []) { const y = T.heightAt(r.x, r.z) + .25;
    if (r.variety === 'tree') { out.push({ type: 'tree', kind, x: r.x, y, z: r.z, s: Math.min(1.35, .8 + r.islandRadius * .08), rot: r.node * 1.7, rb: r.node });
      if (r.islandRadius > 6.5) for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .6, d = r.islandRadius * .62; out.push({ type: 'tree', kind, x: r.x + Math.cos(a) * d, y: T.heightAt(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d) + .25, z: r.z + Math.sin(a) * d, s: .7, rot: k, rb: r.node }); } }
    else if (r.variety === 'garden' && r.islandRadius > 5.2) { for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + r.node, d = r.islandRadius * .5; out.push({ type: 'tree', kind, x: r.x + Math.cos(a) * d, y: T.heightAt(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d) + .25, z: r.z + Math.sin(a) * d, s: .6, rot: k, rb: r.node }); } } }
  return out;
}
