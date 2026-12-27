/* Distribución en planta (Pulido 64). PURO. Devuelve estancias (rectángulos en el marco local del edificio) por planta.
   Esqueleto común ("tiras"): un eje M (pasillo, vestíbulo, nave, sala) con franjas de celdas a los lados y núcleos de escalera
   en los extremos. Casa, tatami, tienda, centro comercial, nave industrial y torre son variaciones del mismo esqueleto;
   la nave religiosa y el patio tienen su propia función. Cada estancia lleva `parent` (con quién se conecta) y `link` (door|arch|open). */
import { R, sn, rw, rd, area, shared, sideNear, EPS } from './geom.js';
import { MIN_AREA, isSmall } from './program.js';

/* núcleo de escalera en U: anchura libre fw por tramo; Wc/Lc = rectángulo del cuarto de escalera incluyendo muros */
export function coreDims(fh, fw = 1.0) { const riser = .18, n = Math.max(6, Math.ceil(fh / 2 / riser)), tread = .27, vA = n * tread, wall = .15; return { fw, Wc: sn(2 * fw + .2 + wall), Lc: sn(vA + 1.0 + wall), n, tread, vA, riser: fh / 2 / n }; }

/* corta una longitud en celdas; lo/hi = longitud mínima de la primera/última celda (cubren los núcleos) */
export function cutCells(len, minW, maxW, rng, lo = 0, hi = 0) {
  let n = Math.max(1, Math.round(len / ((minW + maxW) / 2)));
  for (; n >= 1; n--) {
    for (let t = 0; t < 12; t++) {
      const w = []; let tot = 0; for (let i = 0; i < n; i++) { const v = .85 + rng.next() * .3; w.push(v); tot += v; }
      const sz = w.map((v) => v / tot * len);
      if (sz.every((v) => v >= Math.min(minW * .9, len)) && sz[0] >= lo - .01 && sz[n - 1] >= hi - .01) { const b = [0]; let a = 0; for (let i = 0; i < n; i++) { a += sz[i]; b.push(sn(a)); } b[n] = sn(len); return b; }
    }
  }
  return [0, sn(len)];
}

/* partición guillotina de un rectángulo; `entry` = lado (x0|x1|z0|z1) por donde se entra a la primera estancia */
export function partition(rect, kinds, entry, rng) {
  const areaOf = (k) => MIN_AREA[k] || 8, leaves = [];
  const rec = (r, list) => {
    if (list.length === 1) { leaves.push({ kind: list[0], rect: r }); return; }
    const tot = list.reduce((a, k) => a + areaOf(k), 0); let best = null;
    for (let cut = 1; cut < list.length; cut++) {
      const g1 = list.slice(0, cut), g2 = list.slice(cut), a1 = g1.reduce((a, k) => a + areaOf(k), 0) / tot;
      for (const ax of ['x', 'z']) {
        const len = ax === 'x' ? rw(r) : rd(r), c = sn((ax === 'x' ? r.x0 : r.z0) + len * a1), mn = Math.max(...[...g1, ...g2].map((k) => (isSmall(k) ? 1.4 : 2.3))) ;
        const rA = ax === 'x' ? R(r.x0, r.z0, c, r.z1) : R(r.x0, r.z0, r.x1, c), rB = ax === 'x' ? R(c, r.z0, r.x1, r.z1) : R(r.x0, c, r.x1, r.z1);
        if (Math.min(ax === 'x' ? rw(rA) : rd(rA), ax === 'x' ? rw(rB) : rd(rB)) < Math.min(mn, 2.3)) continue;
        const asp = (q) => Math.max(rw(q), rd(q)) / Math.max(.1, Math.min(rw(q), rd(q))), sc = Math.max(asp(rA), asp(rB)) + rng.next() * .4;
        if (!best || sc < best.sc) best = { sc, ax, rA, rB, g1, g2 };
      }
    }
    if (!best) { leaves.push({ kind: list[0], rect: r }); return; }
    let { rA, rB, g1, g2 } = best;
    if ((best.ax === 'x' && entry === 'x1') || (best.ax === 'z' && entry === 'z1')) { const t = rA; rA = rB; rB = t; }
    rec(rA, g1); rec(rB, g2);
  };
  rec(rect, kinds);
  const touches = (q) => (entry === 'x0' && Math.abs(q.rect.x0 - rect.x0) < EPS) || (entry === 'x1' && Math.abs(q.rect.x1 - rect.x1) < EPS) || (entry === 'z0' && Math.abs(q.rect.z0 - rect.z0) < EPS) || (entry === 'z1' && Math.abs(q.rect.z1 - rect.z1) < EPS);
  const k0 = kinds[0]; let ent = leaves.find((q) => q.kind === k0 && touches(q));
  if (!ent) { ent = leaves.find(touches) || leaves[0]; const o = leaves.find((q) => q !== ent && q.kind === k0); if (o) o.kind = ent.kind; ent.kind = k0; }
  ent.entry = true;
  const conn = new Set([ent]); let guard = 0;
  while (conn.size < leaves.length && guard++ < 60) {
    let best = null;
    for (const a of leaves) { if (conn.has(a)) continue; for (const b of conn) { const sh = shared(a.rect, b.rect); if (!sh) continue; const L = sh.a1 - sh.a0 + (b.kind === 'living' || b.kind === 'hotel_room' ? 1 : 0); if (sh.a1 - sh.a0 >= 1.0 && (!best || L > best.L)) best = { a, b, L }; } }
    if (!best) break; best.a.parent = leaves.indexOf(best.b); conn.add(best.a);
  }
  return { leaves, entryIndex: leaves.indexOf(ent) };
}

/* asigna tipos a celdas: las necesarias primero (grandes a las celdas grandes, pequeñas a las pequeñas), el resto por pesos */
const BIG = ['cafe', 'shop_grocery', 'shop_clothes', 'shop_tech', 'shop_pharmacy', 'shop_bakery', 'shop_flower', 'shop_books', 'shop_hardware', 'living', 'tatami_living', 'sales', 'open_office', 'classroom', 'barracks', 'ceremony', 'library', 'restaurant', 'lab', 'shop', 'command', 'reception', 'bedroom', 'tatami', 'feast', 'throne', 'shrine', 'chamber', 'dining'];
export function assignKinds(rects, spec, rng) {
  const idx = rects.map((_, i) => i).sort((a, b) => area(rects[b]) - area(rects[a])), res = new Array(rects.length).fill(null), pool = [...(spec.need || [])];
  const big = pool.filter((k) => BIG.includes(k)), small = pool.filter((k) => !BIG.includes(k));
  let lo = 0; for (const k of big) { while (lo < idx.length && res[idx[lo]]) lo++; if (lo < idx.length) res[idx[lo++]] = k; }
  let hi = idx.length - 1; for (const k of small) { while (hi >= 0 && res[idx[hi]]) hi--; if (hi >= 0) res[idx[hi--]] = k; }
  for (let i = 0; i < rects.length; i++) if (!res[i]) res[i] = rng.weighted(spec.cells && spec.cells.length ? spec.cells : [['storage', 1]]);
  return res;
}

let RID = 0; export const resetIds = () => { RID = 0; };
const mk = (kind, rect, ex = {}) => ({ id: 'r' + (++RID), kind, rect, ...ex });

/* ------------------------------------------------------------------ esqueleto */
export function makeSkeleton(info, c) {
  const { frame: fr, nFloors, fh, dw } = c, lay = info.lay, Wf = fr.Wf, Df = fr.Df;
  const fw = info.fam === 'vivienda' ? .9 : info.fam === 'infraestructura' || info.fam === 'palacio' ? 1.2 : 1.1, cd = coreDims(fh, fw), needCore = nFloors > 1, fit = dw <= 2.7 || !!c.forceFit || lay === 'mall' || lay === 'shop' || lay === 'hall';
  if (dw <= 2.7 || c.forceFit) cd.Wc = sn(Math.max(cd.Wc, dw + .35)); /* el eje y el núcleo tienen la misma anchura: la puerta cabe en el eje */
  const sk = { lay, nFloors, fh, fr, cd, dw, fit, orient: 'depth', S: Df, T: Wf, caps: [], M: null };
  sk.ST = (s0, t0, s1, t1) => (sk.orient === 'depth' ? fr.rect(t0 - Wf / 2, s0, t1 - Wf / 2, s1) : fr.rect(s0 - Wf / 2, t0, s1 - Wf / 2, t1));
  sk.pt = (s, t) => (sk.orient === 'depth' ? fr.pt(t - Wf / 2, s) : fr.pt(s - Wf / 2, t));
  if (lay === 'single' || lay === 'nave' || lay === 'court') return sk;
  if (lay === 'tower' || lay === 'house') { sk.orient = 'depth'; }
  else if (lay === 'tatami' || lay === 'hall' || lay === 'shop') { sk.orient = 'front'; sk.S = Wf; sk.T = Df; }
  else if (lay === 'mall') { sk.orient = Df >= Wf * .6 ? 'depth' : 'front'; if (sk.orient === 'front') { sk.S = Wf; sk.T = Df; } }
  else { sk.orient = Df >= Wf * .95 ? 'depth' : Df >= 12.5 ? 'mid' : 'front'; if (sk.orient !== 'depth') { sk.S = Wf; sk.T = Df; } }
  const S = sk.S, T = sk.T, Wc = cd.Wc; let mT;
  if (lay === 'mall') mT = sk.orient === 'front' ? Math.max(4.5, Math.min(T * .45, 9)) : Math.min(T - 11, Math.max(7, T * .2)); else if (lay === 'hall') mT = c.ta === 0 ? T : Math.max(T * .5, T - Math.max(5, Math.min(8, T * .25)));
  else if (lay === 'shop') mT = c.unit ? Math.max(5, Math.min(T * .68, 11)) : Math.max(needCore ? Wc : 2.4, Math.min(T * .5, 8)); /* local de hilera: sala de ventas profunda, trastienda corta */ else if (lay === 'tatami') mT = 1.8; else if (lay === 'tower') mT = T;
  else mT = needCore ? Wc : (info.fam === 'vivienda' ? 2.3 : 2.4);
  const t0 = sk.orient === 'front' ? 0 : (T - mT) / 2; sk.M = { t0: sn(t0), t1: sn(t0 + mT) }; sk.mT = mT;
  if (needCore) {
    const both = sk.orient !== 'depth' && S >= 30 && nFloors >= 3 && lay !== 'tower' && lay !== 'shop', ends = both ? ['lo', 'hi'] : ['hi'];
    const tc = sk.orient === 'front' ? sk.M.t0 : (sk.M.t0 + sk.M.t1) / 2 - Wc / 2;
    for (const e of ends) sk.caps.push({ end: e, s0: sn(e === 'lo' ? 0 : S - cd.Lc), s1: sn(e === 'lo' ? cd.Lc : S), t0: sn(tc), t1: sn(tc + Wc), idx: sk.caps.length });
  }
  return sk;
}
/* rectángulo y lado abierto de cada núcleo (coordenadas locales) */
export function coreRects(sk) {
  return sk.caps.map((cp) => { const rect = sk.ST(cp.s0, cp.t0, cp.s1, cp.t1), p = sk.pt(cp.end === 'lo' ? cp.s1 : cp.s0, (cp.t0 + cp.t1) / 2); return { rect, open: sideNear(rect, p[0], p[1]), end: cp.end, idx: cp.idx }; });
}

/* ------------------------------------------------------------------ planta con tiras */
export function floorStrips(sk, spec, rng, opt = {}) {
  const rooms = [], S = sk.S, T = sk.T, M = sk.M, caps = sk.caps, ST = sk.ST;
  const add = (kind, s0, t0, s1, t1, ex = {}) => { const r = mk(kind, ST(s0, t0, s1, t1), ex); rooms.push(r); return r; };
  const capLo = caps.find((q) => q.end === 'lo'), capHi = caps.find((q) => q.end === 'hi');
  const fillCap = (cp, tLo, tHi, parent) => { for (const [a, b] of [[tLo, cp.t0], [cp.t1, tHi]]) if (b - a >= 1.35) add(spec.fill || 'storage', cp.s0, a, cp.s1, b, { strip: 'fill', parent, link: 'door' }); };
  let hub;
  if (opt.lobbyOpen) {
    hub = add(spec.lobby || spec.M || 'lobby', capLo ? capLo.s1 : 0, 0, capHi ? capHi.s0 : S, T, { strip: 'M', hub: true, link: 'root' });
    for (const cp of caps) { add('stair', cp.s0, cp.t0, cp.s1, cp.t1, { strip: 'cap', core: cp.idx, parent: hub.id, link: 'open' }); fillCap(cp, 0, T, hub.id); }
    return { rooms, hub };
  }
  hub = add(spec.M || 'corridor', capLo ? capLo.s1 : 0, M.t0, capHi ? capHi.s0 : S, M.t1, { strip: 'M', hub: true, link: 'root' });
  for (const cp of caps) { add('stair', cp.s0, cp.t0, cp.s1, cp.t1, { strip: 'cap', core: cp.idx, parent: hub.id, link: 'open' }); if (M.t1 - M.t0 - (cp.t1 - cp.t0) > 1.3) fillCap(cp, M.t0, M.t1, hub.id); }
  const lo = capLo ? sk.cd.Lc + 1.6 : 0, hi = capHi ? sk.cd.Lc + 1.6 : 0, strips = [];
  if (M.t0 > 1.9) strips.push(['L', 0, M.t0]); if (T - M.t1 > 1.9) strips.push(['R', M.t1, T]);
  const cw = spec.cellW || [4, 7], cells = [];
  for (const [nm, t0, t1] of strips) { const cuts = cutCells(S, cw[0], cw[1], rng, lo, hi); for (let i = 0; i + 1 < cuts.length; i++) cells.push({ strip: nm, t0, t1, s0: cuts[i], s1: cuts[i + 1] }); }
  const rects = cells.map((q) => ST(q.s0, q.t0, q.s1, q.t1)), kinds = assignKinds(rects, spec, rng);
  cells.forEach((q, i) => {
    const r = mk(kinds[i], rects[i], { strip: q.strip, parent: hub.id, link: 'door', cell: true });
    if (spec.unit && (r.kind === 'flat' || r.kind === 'hotel_room')) r.unit = true;
    /* una celda pequeña-por-tipo (baño, armario...) demasiado grande se parte: la estancia pequeña y el resto con otro uso */
    if (isSmall(r.kind) && !r.unit && area(r.rect) > 15 && (q.s1 - q.s0) >= 6) {
      const sm = Math.max(2.6, Math.min(4, 7.5 / Math.max(1.5, q.t1 - q.t0))), tail = (q.s1 - q.s0) - sm, sA = q.s0, sB = q.s0 + sm;
      if (tail >= 3) { const other = rng.weighted((spec.cells || []).filter((c) => !isSmall(c[0])).length ? spec.cells.filter((c) => !isSmall(c[0])) : [['storage', 1]]), left = q.i0 === undefined && (q.s0 + q.s1) / 2 < S / 2;
        const sx = left ? [[sA, sB], [sB, q.s1]] : [[q.s1 - sm, q.s1], [q.s0, q.s1 - sm]];
        r.rect = ST(sx[0][0], q.t0, sx[0][1], q.t1); rooms.push(r); rooms.push(mk(other, ST(sx[1][0], q.t0, sx[1][1], q.t1), { strip: q.strip, parent: hub.id, link: 'door', cell: true })); return; }
    }
    rooms.push(r);
  });
  return { rooms, hub };
}

/* sustituye las celdas `unit` por sus estancias */
export function expandUnits(rooms, spec, hub, rng) {
  const out = [];
  for (const r of rooms) {
    if (!r.unit) { out.push(r); continue; }
    const a = area(r.rect), kinds = spec.unit(a, rng), need = (ks) => ks.reduce((s, k) => s + (MIN_AREA[k] || 8), 0);
    while (kinds.length > 2 && need(kinds) > a * .98) kinds.pop();
    const sh = shared(r.rect, hub.rect), entry = sh ? sh.sa : 'x0', p = partition(r.rect, kinds, entry, rng), base = out.length;
    p.leaves.forEach((lf, i) => out.push({ id: r.id + '_' + i, kind: lf.kind, rect: lf.rect, strip: r.strip, unitId: r.id, sub: true, link: 'door', _p: lf.parent, _e: lf.entry }));
    for (let i = base; i < out.length; i++) { const o = out[i]; o.parent = o._e ? hub.id : (o._p !== undefined ? out[base + o._p].id : hub.id); delete o._p; delete o._e; }
  }
  return out;
}

/* ------------------------------------------------------------------ nave religiosa / ceremonial */
export function floorNave(sk, spec, rng) {
  const rooms = [], S = sk.S, T = sk.T, ST = sk.ST;
  const add = (kind, s0, t0, s1, t1, ex = {}) => { const r = mk(kind, ST(s0, t0, s1, t1), ex); rooms.push(r); return r; };
  const aw = Math.max(2.2, Math.min(5, T * .17)), ns = Math.max(3.2, Math.min(6, S * .11)), hs = Math.max(5, Math.min(14, S * .2)), mid = T - 2 * aw;
  const front = add(spec.front || 'narthex', 0, 0, ns, T, { strip: 'F', hub: true, link: 'root' });
  const nave = add(spec.M || 'nave', ns, aw, S - hs, T - aw, { strip: 'M', hub: true, parent: front.id, link: 'arch', arches: 1 });
  const aL = add(spec.aisle || 'aisle', ns, 0, S - hs, aw, { strip: 'L', hub: true, parent: front.id, link: 'arch' }), aR = add(spec.aisle || 'aisle', ns, T - aw, S - hs, T, { strip: 'R', hub: true, parent: front.id, link: 'arch' });
  add(spec.head || 'chancel', S - hs, aw, S, T - aw, { strip: 'H', parent: nave.id, link: 'arch' });
  add('priest_room', S - hs, 0, S, aw, { strip: 'HL', parent: aL.id, link: 'door' }); add('priest_room', S - hs, T - aw, S, T, { strip: 'HR', parent: aR.id, link: 'door' });
  void mid;
  return { rooms, hub: front, arcs: [[nave.id, aL.id], [nave.id, aR.id]] };
}

/* ------------------------------------------------------------------ patio (siheyuan, palacios, castillos) */
export function floorCourt(sk, spec, rng) {
  const rooms = [], fr = sk.fr, Wf = fr.Wf, Df = fr.Df, rt = Math.max(4.4, Math.min(16, Math.min(Wf, Df) * .27)), gw = Math.max(4.4, Math.min(12, Wf * .18));
  const U0 = -Wf / 2, U1 = Wf / 2, add = (kind, u0, v0, u1, v1, ex = {}) => { const r = mk(kind, fr.rect(u0, v0, u1, v1), ex); rooms.push(r); return r; };
  const C = spec.court, patio = add(C.patio || 'patio', U0 + rt, rt, U1 - rt, Df - rt, { strip: 'P', hub: true, link: 'root', open: true });
  const gate = add(C.gate || 'gate_hall', -gw / 2, 0, gw / 2, rt, { strip: 'G', hub: true, parent: patio.id, link: 'arch' }); gate.mainEntry = true;
  const row = (list, v0, v1, uA, uB, strip, towardsPatio, corner) => { /* celdas a lo largo de u entre uA..uB; la esquina (lo|hi) cubre el patio al menos 1,6 m para poder abrir puerta */
    const cuts = cutCells(uB - uA, 4, 8, rng, corner === 'lo' ? rt + 1.6 : 0, corner === 'hi' ? rt + 1.6 : 0), rects = []; for (let i = 0; i + 1 < cuts.length; i++) rects.push([uA + cuts[i], uA + cuts[i + 1]]);
    const kinds = assignKinds(rects.map(([a, b]) => R(a, v0, b, v1)), { cells: list, need: [] }, rng);
    rects.forEach(([a, b], i) => add(kinds[i], a, v0, b, v1, { strip, cell: true, parent: patio.id, link: 'door', toward: towardsPatio })); };
  row(C.front, 0, rt, U0, -gw / 2, 'FL', 'v1', 'lo'); row(C.front, 0, rt, gw / 2, U1, 'FR', 'v1', 'hi');
  const colv = (list, u0, u1, v0, v1, strip) => { const cuts = cutCells(v1 - v0, 4, 8, rng), kinds = assignKinds(cuts.slice(1).map((c, i) => R(u0, v0 + cuts[i], u1, v0 + c)), { cells: list, need: [] }, rng);
    for (let i = 0; i + 1 < cuts.length; i++) add(kinds[i], u0, v0 + cuts[i], u1, v0 + cuts[i + 1], { strip, cell: true, parent: patio.id, link: 'door' }); };
  colv(C.side, U0, U0 + rt, rt, Df - rt, 'SL'); colv(C.side, U1 - rt, U1, rt, Df - rt, 'SR');
  /* bloque trasero: sala principal al centro + alas */
  const mw = Math.max(gw * 1.4, Wf * .4);
  add(C.rear[0][0], -mw / 2, Df - rt, mw / 2, Df, { strip: 'RM', hub: true, parent: patio.id, link: 'arch', main: true });
  row(C.rearWings, Df - rt, Df, U0, -mw / 2, 'RL', 'v0', 'lo'); row(C.rearWings, Df - rt, Df, mw / 2, U1, 'RR', 'v0', 'hi');
  return { rooms, hub: patio };
}

/* ------------------------------------------------------------------ casa japonesa (genkan + engawa + tatami + patio interior) */
export function floorTatami(sk, spec, rng) {
  const rooms = [], S = sk.S, T = sk.T, M = sk.M, ST = sk.ST, add = (kind, s0, t0, s1, t1, ex = {}) => { const r = mk(kind, ST(s0, t0, s1, t1), ex); rooms.push(r); return r; };
  const gk = Math.min(S * .5, Math.max(Math.min(2.8, S * .3), (sk.dw || 2.1) + .4)), g0 = S / 2 - gk / 2, g1 = S / 2 + gk / 2;
  const gen = add('genkan', g0, 0, g1, M.t1, { strip: 'G', hub: true, link: 'root' });
  const eL = add('engawa', 0, 0, g0, M.t1, { strip: 'M', hub: true, parent: gen.id, link: 'arch' }), eR = add('engawa', g1, 0, S, M.t1, { strip: 'M', hub: true, parent: gen.id, link: 'arch' });
  const cuts = cutCells(S, spec.cellW[0], spec.cellW[1], rng), rects = []; for (let i = 0; i + 1 < cuts.length; i++) rects.push(ST(cuts[i], M.t1, cuts[i + 1], T));
  const kinds = assignKinds(rects, { cells: spec.cells, need: spec.need }, rng);
  /* un patio interior (nakaniwa) en la celda más pequeña que no sea de las necesarias esenciales, solo si hay >= 4 celdas */
  let pi = -1; if (rects.length >= 4) { let bs = 1e9; rects.forEach((r, i) => { if (!['tatami_living', 'kitchen', 'bath'].includes(kinds[i]) && area(r) < bs && area(r) > 9) { bs = area(r); pi = i; } }); }
  rects.forEach((r, i) => { const cs = (cuts[i] + cuts[i + 1]) / 2; add(i === pi ? 'patio' : kinds[i], cuts[i], M.t1, cuts[i + 1], T, { strip: 'R', cell: true, parent: (cs < S / 2 ? eL : eR).id, link: 'door', open: i === pi }); });
  return { rooms, hub: gen };
}

/* ------------------------------------------------------------------ torre / sala única */
export function floorTower(sk, spec, rng, hasCore) {
  const rooms = [], S = sk.S, T = sk.T, caps = sk.caps, ST = sk.ST;
  const cp = hasCore ? caps[0] : null, sEnd = cp ? cp.s0 : S;
  const main = mk(spec.M || 'storage', ST(0, 0, sEnd, T), { strip: 'M', hub: true, link: 'root' }); rooms.push(main);
  if (cp) { rooms.push(mk('stair', ST(cp.s0, cp.t0, cp.s1, cp.t1), { strip: 'cap', core: cp.idx, parent: main.id, link: 'open' }));
    for (const [a, b] of [[0, cp.t0], [cp.t1, T]]) if (b - a >= 1.35) rooms.push(mk(spec.fill || 'storage', ST(cp.s0, a, cp.s1, b), { strip: 'fill', parent: main.id, link: 'door' })); }
  return { rooms, hub: main };
}
