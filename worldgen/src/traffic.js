/* Simulacion de trafico y peatones (sin dependencias de three).
   Coches: rutas A* entre calles, giros con curvas de Bezier, exclusion mutua en cruces,
   semaforos, distancia de seguridad, aparcamiento y salida de plazas.
   Peatones: caminan por la acera y cruzan por el paso de cebra solo cuando los coches tienen rojo. */

/* Pulido 58: semaforos por FASES sin conflicto. Cada nudo con semaforo tiene un plan: las ramas se agrupan por geometria (pares casi colineales = misma fase, el resto una fase por rama);
   cada fase dura verde 8 s + ambar 2 s + despeje (todo rojo) 1,5 s, y las fases se suceden sin solaparse (nunca dos grupos distintos con verde/ambar a la vez).
   T de 3 ramas: fase A = las dos colineales, fase B = la perpendicular. Cruz: dos fases (N-S, E-O). 5+ ramas sin rotonda: un grupo por par opuesto + una fase por rama suelta. */
export const SIG = { G: 8, A: 2, R: 1.5, S: 11.5 };
export const sigOfGroup = (simT, P, grp) => { const C = P.C, l = (((simT + P.off - grp * SIG.S) % C) + C) % C; return l < SIG.G ? { state: 2, redLeft: 0 } : l < SIG.G + SIG.A ? { state: 1, redLeft: 0 } : { state: 0, redLeft: C - l }; };
/* agrupa ramas por angulo de salida: pares con desviacion de la colinealidad < 30 grados comparten fase */
export function groupArms(angs) { const m = angs.length, grp = new Array(m).fill(-1), pr = [];
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { let d = Math.abs(angs[i] - angs[j]) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; const dev = Math.PI - d; if (dev < .52) pr.push([dev, i, j]); }
  pr.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let k = 0; for (const [, i, j] of pr) if (grp[i] < 0 && grp[j] < 0) { grp[i] = grp[j] = k++; } for (let i = 0; i < m; i++) if (grp[i] < 0) grp[i] = k++; return { grp, k }; }
export const sigPhase = (simT, n, ax) => { const ph = (simT + n * 3.7 + (ax ? 11 : 0)) % 22; return { state: ph < 9 ? 2 : ph < 11 ? 1 : 0, redLeft: ph >= 11 ? 22 - ph : 0 }; };

const heapPush = (h, k, v) => { h.push([k, v]); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };
const heapPop = (h) => { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { let l = i * 2 + 1, r = l + 1, m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return top; };

export function createTraffic({ edges, nodes, hT, statics = [], nCars = 180, nPeds = 260, seed = 12345, drive = 'right' }) {
  /* Pulido 40: LS = signo del desplazamiento lateral del carril de circulacion en (uz,-ux) = IZQUIERDA del rumbo: +1 conduccion por la izquierda, -1 por la derecha.
     El anillo de las rotondas gira con el angulo atan2(z-cz,x-cx) creciente (horario en planta, -z arriba) si LS=+1 y decreciente (antihorario) si LS=-1. */
  const LS = drive === 'left' ? 1 : -1;
  const TAU = Math.PI * 2, mod2 = (a) => ((a % TAU) + TAU) % TAU;
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const okE = (e) => e.type !== 'pedestrian' && e.type !== 'military'; /* incluye puentes */
  const hAt = hT || (() => 0);
  const deg = new Uint8Array(nodes.length), degC = new Uint8Array(nodes.length), mw = new Float32Array(nodes.length); /* deg: sin puentes (semaforos/peatones); degC: con puentes (cruces de coches) */
  for (const e of edges) { degC[e.a]++; degC[e.b]++; }
  for (const e of edges) { if (e.bridge) continue; deg[e.a]++; deg[e.b]++; for (const n of [e.a, e.b]) mw[n] = Math.max(mw[n], e.width); }
  /* rotondas (node.rb): sin semaforos ni pasos de peatones pegados al anillo; los peatones dan la vuelta a R+4 m del centro (mw = 2R+1) */
  const rbAt = new Map(); nodes.forEach((n, i) => { if (n.rb) { rbAt.set(i, n.rb); deg[i] = 0; mw[i] = n.rb.radius * 2 + 1; } });
  const G = (e) => e._g || (e._g = (() => { const A = nodes[e.a], B = nodes[e.b], L = e.length; return { A, B, L, ux: (B.x - A.x) / L, uz: (B.z - A.z) / L, ax: Math.abs(B.x - A.x) > Math.abs(B.z - A.z) ? 0 : 1, n: e.oneway ? Math.max(1, e.lanes || 1) : Math.max(1, Math.floor((e.lanes || 2) / 2)), yA: Math.max(1.2, A.y) + .75, yB: Math.max(1.2, B.y) + .75 }; })());
  const canGo = (e, dir) => !e.oneway || e.oneway === dir;
  let ces = edges.filter((e) => okE(e) && e.length > 2.5 && e.width >= 6), adj = new Map();
  const ces0 = ces; { /* quedarse con la mayor componente fuertemente conexa de la red dirigida (respeta sentidos unicos y puentes) */
    /* los callejones sin salida de doble sentido se quedan: los coches hacen giro de 3 puntos */
    const out = new Map(), inn = new Map(); const add = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);
    for (const e of ces) { if (canGo(e, 1)) { add(out, e.a, e.b); add(inn, e.b, e.a); } if (canGo(e, -1)) { add(out, e.b, e.a); add(inn, e.a, e.b); } }
    const keys = new Set([...out.keys(), ...inn.keys()]), seen = new Set(), order = [];
    for (const k0 of keys) { if (seen.has(k0)) continue; seen.add(k0); const st = [[k0, 0]]; while (st.length) { const top = st[st.length - 1], l = out.get(top[0]) || []; if (top[1] < l.length) { const m = l[top[1]++]; if (!seen.has(m)) { seen.add(m); st.push([m, 0]); } } else { order.push(top[0]); st.pop(); } } }
    const comp = new Map(); let id = 0, bestId = -1, bestN = 0;
    for (let i = order.length - 1; i >= 0; i--) { const k0 = order[i]; if (comp.has(k0)) continue; let c = 0; const st = [k0]; comp.set(k0, id); while (st.length) { const n = st.pop(); c++; for (const m of inn.get(n) || []) if (!comp.has(m)) { comp.set(m, id); st.push(m); } } if (c > bestN) { bestN = c; bestId = id; } id++; }
    ces = ces.filter((e) => comp.get(e.a) === bestId && comp.get(e.b) === bestId); if (ces.length < Math.min(40, ces0.length * .5)) ces = ces0; }
  for (const e of ces) for (const n of [e.a, e.b]) (adj.get(n) || adj.set(n, []).get(n)).push(e);
  const signalised = (n) => deg[n] >= 3 && mw[n] >= 8 && !nodes[n].ring;
  const laneLat = (e, dir, k = 0) => { const n = G(e).n; if (e.oneway) return n <= 1 ? 0 : (k + .5 - n / 2) * Math.min(3.5, (e.width - 1.2) / n); if (n > 1) return LS * dir * (k + .5) * Math.min(3.2, (e.width / 2 - 1.8) / n); return LS * dir * (e.width >= 9 ? Math.min(e.width * .19, e.width / 2 - 3.4) : e.width * .19); }, parkLat = (e, dir) => LS * dir * (e.width / 2 - 1.05);
  const at = (e, t, lat) => { const g = G(e); return [g.A.x + (g.B.x - g.A.x) * t + g.uz * lat, g.A.z + (g.B.z - g.A.z) * t - g.ux * lat]; };
  const endNode = (e, dir) => (dir > 0 ? e.b : e.a), startNode = (e, dir) => (dir > 0 ? e.a : e.b), legDir = (e, n) => (e.a === n ? 1 : -1);
  /* ---- Pulido 58: plan de fases por nudo (ver cabecera). Rama = tramo no puente que llega al nudo; controlada = con semaforo dibujado/obedecido (ancho >= 6,5 y largo >= mw + 21,2). */
  const sigPlan = new Map(); { const armsAt = new Map();
    for (const e of edges) { if (e.bridge || !okE(e)) continue; for (const n of [e.a, e.b]) if (signalised(n)) (armsAt.get(n) || armsAt.set(n, []).get(n)).push(e); }
    for (const [n, es] of armsAt) { const arms = es.map((e) => { const g = G(e), out = e.a === n, ux = out ? g.ux : -g.ux, uz = out ? g.uz : -g.uz; return { e, ux, uz, ang: Math.atan2(uz, ux), ctl: e.width >= 6.5 && g.L >= mw[n] + 21.2, grp: -1 }; });
      let base = arms.filter((a) => a.ctl); if (!base.length) base = arms; const { grp, k } = groupArms(base.map((a) => a.ang)); base.forEach((a, i) => { a.grp = grp[i]; });
      for (const a of arms) if (a.grp < 0) { let best = -2, bg = 0; for (const b of base) { const d = a.ux * b.ux + a.uz * b.uz; if (d > best) { best = d; bg = b.grp; } } a.grp = bg; } /* rama sin semaforo propio: comparte la fase de la mas parecida (peatones/compradores) */
      const kk = Math.max(2, k), C = kk * SIG.S; sigPlan.set(n, { k: kk, C, off: (n * 3.7) % C, arms, armOf: new Map(arms.map((a) => [a.e, a])) }); } }
  const sigAt = (simT, n, e) => { const P = sigPlan.get(n); if (!P) return sigPhase(simT, n, G(e).ax); const a = P.armOf.get(e); return a ? sigOfGroup(simT, P, a.grp) : { state: 2, redLeft: 0 }; };
  const propArm = new WeakMap(); /* poste (props.signal) -> rama: el poste mira al lado de la rama; rot = atan2(uz*LS, -ux*LS) con u = rumbo del nudo hacia fuera por la rama */
  const sigProp = (simT, p) => { const P = sigPlan.get(p.n); if (!P) return sigPhase(simT, p.n, p.ax); let a = propArm.get(p); if (!a) { const ux = -LS * Math.cos(p.rot), uz = LS * Math.sin(p.rot); let best = -2; for (const b of P.arms) { const d = b.ux * ux + b.uz * uz; if (d > best) { best = d; a = b; } } propArm.set(p, a); } return sigOfGroup(simT, P, a.grp); };
  /* coches aparcados de decoracion */
  const hash = new Map(), CELL = 6; for (const p of statics) { const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL); (hash.get(k) || hash.set(k, []).get(k)).push(p); }
  const staticNear = (x, z, r) => { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of hash.get((cx + i) + ',' + (cz + j)) || []) if (Math.hypot(p.x - x, p.z - z) < r) return true; return false; };

  const astar = (from, to, banned) => { const goal = nodes[to], dist = new Map([[from, 0]]), prev = new Map(), h = [], done = new Set(); heapPush(h, 0, from);
    let guard = 0; while (h.length && guard++ < 6000) { const [, n] = heapPop(h); if (done.has(n)) continue; done.add(n); if (n === to) break; for (const e of adj.get(n) || []) { if (n === from && e === banned) continue; if (!canGo(e, legDir(e, n))) continue; const m = e.a === n ? e.b : e.a, nd = dist.get(n) + e.length; if (nd < (dist.get(m) ?? 1e18)) { dist.set(m, nd); prev.set(m, [n, e]); heapPush(h, nd + Math.hypot(nodes[m].x - goal.x, nodes[m].z - goal.z), m); } } }
    if (!prev.has(to) && from !== to) return null; const legs = []; let n = to; while (n !== from) { const [p, e] = prev.get(n); legs.push({ e, dir: legDir(e, p) }); n = p; } return legs.reverse(); };

  /* capa de seguridad geometrica: ningun coche en marcha atraviesa a otro coche (en marcha o aparcado) ni a los coches estaticos de decoracion */
  const cg = new Map(), CG = 6, STOP = 5.2;
  const gapAhead = (it, sx = 0, sz = 0, ign = null) => { const dv = it.state === 'drive' || it.state === 'parking', hx = dv ? G(it.e).ux * it.dir : Math.sin(it.hd), hz = dv ? G(it.e).uz * it.dir : Math.cos(it.hd), look = STOP + 3 + it.v * 1.3, rc = Math.ceil(look / CG) + 1, px = it.x + sx, pz = it.z + sz, cx = Math.floor(px / CG), cz = Math.floor(pz / CG); let best = 1e9, bv = 0;
    for (let i = -rc; i <= rc; i++) for (let j = -rc; j <= rc; j++) { const k = (cx + i) + ',' + (cz + j);
      for (const o of cg.get(k) || []) { if (o === it || (ign && ign(o))) continue; const dx = o.x - px, dz = o.z - pz, f = dx * hx + dz * hz; if (f <= .2 || f > look || Math.abs(dx * hz - dz * hx) >= 2.05) continue; if (f < best) { best = f; bv = Math.max(0, o.v * (Math.sin(o.hd) * hx + Math.cos(o.hd) * hz)); } }
      for (const o of hash.get(k) || []) { const dx = o.x - px, dz = o.z - pz, f = dx * hx + dz * hz; if (f <= .2 || f > look || Math.abs(dx * hz - dz * hx) >= 2.05) continue; if (f < best) { best = f; bv = 0; } } }
    return [best, bv, look]; };
  const nearAny = (it, r) => { const cx = Math.floor(it.x / CG), cz = Math.floor(it.z / CG), rc = Math.ceil(r / CG); for (let i = -rc; i <= rc; i++) for (let j = -rc; j <= rc; j++) { const k = (cx + i) + ',' + (cz + j); for (const o of cg.get(k) || []) if (o !== it && Math.hypot(o.x - it.x, o.z - it.z) < r) return true; for (const o of hash.get(k) || []) if (Math.hypot(o.x - it.x, o.z - it.z) < r) return true; } return false; };

  const capSpeed = (it, tgt, sx = 0, sz = 0, ign = null) => { const [g, bv, look] = gapAhead(it, sx, sz, ign); if (g >= look) return tgt; if (g < STOP) return 0; return Math.min(tgt, bv + (g - STOP) * 1.3); };

  const cum = []; { let a = 0; for (const e of ces) { a += Math.max(0, e.length - 36); cum.push(a); } }
  const pickE = () => { const x = R() * cum[cum.length - 1]; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } return ces[lo]; };
  const bk = new Map(), resv = new Map(), wset = new Map(); /* resv: nudo -> reservas activas {it, mv}; wset: nudo -> coches esperando para reservar */
  const prog = (o) => (o.dir > 0 ? o.t : 1 - o.t) * o.e.length;
  const lead = (it, e, dir, from, lim, ln = 0) => { let g = 1e9, lv = 0; const multi = G(e).n > 1; for (const o of bk.get(e) || []) { if (o === it || o.dir !== dir || o.state === 'parked' || (o.state === 'turn' && o.e === e && degC[o.node] >= 3)) continue; /* el que ya esta girando dentro del cruce lo ve la capa geometrica (no es un obstaculo congelado en la linea) */ if (multi && (o.ln || 0) !== ln) continue; const d = prog(o) - from; if (d > .3 && d < g && d < lim) { g = d; lv = o.v; } } return [g, lv]; };
  /* aparcamiento segun perfil: lados permitidos (1 = lado del carril de circulacion segun el sentido de marcha, -1 = el opuesto) */
  const parkSides = (e) => { if (e.bridge || e.width < 9) return []; if (e.parking === undefined) return [1]; if (!e.parking) return []; return e.oneway && e.parkingSides >= 2 ? [1, -1] : [1]; };
  const pickSpot = (e, dir, self) => { const sides = parkSides(e); if (!sides.length) return null; const g = G(e), end = endNode(e, dir); const hi = g.L - (mw[end] / 2 + 16), st0 = startNode(e, dir), lo = rbAt.has(st0) ? Math.max(14, mw[st0] / 2 + 6) : 14; /* tras una rotonda grande no se aparca dentro del anillo ni de su salida (radio hasta ~20 m) */ if (hi < 16 || hi < lo + 2) return null; for (let k = 0; k < 10; k++) { const sp = lo + R() * (hi - lo), side = sides[Math.floor(R() * sides.length)], t = dir > 0 ? sp / g.L : 1 - sp / g.L, [x, z] = at(e, t, parkLat(e, dir * side)); if (staticNear(x, z, 5)) continue; let clash = false; for (const o of bk.get(e) || []) if (o !== self && o.dir === dir && (o.pside || 1) === side && (o.state === 'parked' || o.state === 'parking') && Math.abs(prog(o) - sp) < 7.5) { clash = true; break; } if (!clash) return { s: sp, side }; } return null; };
  const plan = (it, fromNode, banned) => { for (let tries = 0; tries < 8; tries++) { const e2 = pickE(), dir2 = e2.oneway || (R() < .5 ? 1 : -1), tn = startNode(e2, dir2); if (e2 === banned && tn === fromNode) continue; const sp = pickSpot(e2, dir2, it); if (sp == null) continue; const legs = tn === fromNode ? [] : astar(fromNode, tn, banned); if (legs === null) continue; it.route = [...legs, { e: e2, dir: dir2 }]; it.fin = { e: e2, dir: dir2, s: sp.s, side: sp.side }; it.parkS = null; return true; } it.route = []; it.fin = null; it.parkS = null; return false; };

  const pickNln = (it, nx) => { if (it.nlnFor === nx) return; it.nlnFor = nx; const n2 = G(nx.e).n; it.nln = n2 <= 1 ? 0 : (it.ln < n2 && R() < .6 ? it.ln : Math.floor(R() * n2)); };
  const cars = [];
  const spawn = () => { for (let tries = 0; tries < 120; tries++) { const e = pickE(), dir = e.oneway || (R() < .5 ? 1 : -1), g = G(e), end = endNode(e, dir), lo = mw[startNode(e, dir)] / 2 + 10, hi = g.L - (mw[end] / 2 + 16); if (hi < lo) continue; const sp = lo + R() * (hi - lo), t = dir > 0 ? sp / g.L : 1 - sp / g.L;
      if (cars.some((o) => o.e === e && o.dir === dir && Math.abs(prog(o) - sp) < 11)) continue;
      const it = { e, dir, t, sp: 7 + R() * 6, c: Math.floor(R() * 8), ln: Math.floor(R() * g.n), pside: 1, v: 0, state: 'drive', route: [], fin: null, parkS: null, res: null, wait: 0, u: 0 };
      cars.push(it); (bk.get(e) || bk.set(e, []).get(e)).push(it);
      if (R() < .5) { const ps = pickSpot(e, dir, it); if (ps != null) { const t2 = dir > 0 ? ps.s / g.L : 1 - ps.s / g.L, pl = parkLat(e, dir * ps.side); it.t = t2; it.state = 'parked'; it.until = R() * 40; it.pside = ps.side; it.ox = g.uz * pl; it.oz = -g.ux * pl; it.parkS = ps.s; } }
      if (it.state === 'drive') { plan(it, endNode(e, dir), e); const lt = laneLat(e, dir, it.ln); it.ox = g.uz * lt; it.oz = -g.ux * lt; it.v = it.sp; }
      /* Pulido 61: no nacer encima de un coche de otra calle (calles que se cruzan o corren muy juntas) */
      { const gi = G(it.e), px = gi.A.x + (gi.B.x - gi.A.x) * it.t + it.ox, pz = gi.A.z + (gi.B.z - gi.A.z) * it.t + it.oz; if (cars.some((o) => { if (o === it) return false; const go = G(o.e); return Math.hypot(go.A.x + (go.B.x - go.A.x) * o.t + (o.ox || 0) - px, go.A.z + (go.B.z - go.A.z) * o.t + (o.oz || 0) - pz) < 4.5; })) { cars.pop(); const bl = bk.get(e); if (bl) bl.pop(); continue; } }
      return it; } return null; };
  nCars = Math.min(nCars, Math.round(ces.reduce((a, e) => a + e.length, 0) / 85)); /* densidad maxima: ~1 coche cada 85 m de calle */
  for (let i = 0, f = 0; i < nCars && f < 60; i++) if (!spawn()) { f++; }
  const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  /* el rumbo gira hacia el objetivo con velocidad angular maxima (sin saltos bruscos) */
  const turnHd = (it, target, dt) => { if (it.hd === undefined || dt === undefined) { it.hd = target; return; } const mx = 2 * dt, d = angd(target, it.hd); it.hd += Math.max(-mx, Math.min(mx, d)); };
  const place = (it, dt) => { const g = G(it.e); it.x = g.A.x + (g.B.x - g.A.x) * it.t + it.ox; it.z = g.A.z + (g.B.z - g.A.z) * it.t + it.oz; turnHd(it, Math.atan2(g.ux * it.dir, g.uz * it.dir), dt); };
  for (const it of cars) place(it);

  /* altura de cubierta: it.yd (y absoluta suavizada) e it.sy (pendiente en el rumbo) solo mientras el coche esta en un puente o saliendo de el; si no, null */
  const deck = (it, dt) => { const be = it.e.bridge ? it.e : (it.state === 'turn' && it.nx && it.nx.e.bridge ? it.nx.e : null); let tgt, sy = 0;
    if (be) { const g = G(be), t = Math.min(1, Math.max(0, ((it.x - g.A.x) * g.ux + (it.z - g.A.z) * g.uz) / g.L)); tgt = g.yA + (g.yB - g.yA) * t + .15; if (it.state === 'drive' && it.e === be) sy = (g.yB - g.yA) / g.L * it.dir; }
    else if (it.yd == null) return; else tgt = hAt(it.x, it.z) + .05;
    if (it.yd == null) { it.yd = dt === undefined ? tgt : hAt(it.x, it.z) + .05; it.sy = 0; }
    if (dt !== undefined) { const k = Math.min(1, 8 * dt); it.yd += (tgt - it.yd) * k; it.sy += (sy - it.sy) * k; } else { it.yd = tgt; it.sy = sy; }
    if (!be && Math.abs(it.yd - tgt) < .04 && Math.abs(it.sy) < .01) { it.yd = null; it.sy = 0; } };
  for (const it of cars) deck(it);

  /* ---- rotondas: los coches recorren el anillo con la isleta del lado contrario al de su carril (conduccion por la derecha: antihorario en planta, angulo atan2(z-cz,x-cx) DECRECIENTE;
     por la izquierda: horario, angulo CRECIENTE). Ceden el paso a los que ya estan en el anillo; sin reserva de nodo ni semaforo. */
  const ringCars = [], rbAng = (rb, o) => Math.atan2(o.z - rb.z, o.x - rb.x);
  const offTrav = (e, dir, rho) => Math.max(-rho * .7, Math.min(rho * .7, laneLat(e, dir, 0) * dir));
  const ringClear = (rb, thIn, self) => { const rho = rb.laneRadius; for (const o of ringCars) { if (o === self || o.rb !== rb) continue; const d = mod2(LS * (thIn - rbAng(rb, o))) * rho; if (d < 9 + 2.6 * o.v || d > TAU * rho - 6) return false; } return true; };
  const ringTheta = (rb, e, dir) => { const g = G(e), rho = rb.laneRadius, phi = Math.atan2(-g.uz * dir, -g.ux * dir); return phi + Math.asin(offTrav(e, dir, rho) / rho); };
  const bez = (pts, P0, C0, C1, P3, step) => { const n = Math.max(3, Math.ceil((Math.hypot(P3[0] - P0[0], P3[1] - P0[1]) * 1.25) / step)); for (let i = 1; i <= n; i++) { const u = i / n, m = 1 - u, a = m * m * m, b = 3 * m * m * u, c = 3 * m * u * u, d = u * u * u; pts.push([a * P0[0] + b * C0[0] + c * C1[0] + d * P3[0], a * P0[1] + b * C0[1] + c * C1[1] + d * P3[1]]); } };
  const makeRingPath = (it, rb, e, nx) => { const g = G(e), ng = G(nx.e), rho = rb.laneRadius, thIn = ringTheta(rb, e, it.dir), ob = nx.dir > 0 ? [ng.ux, ng.uz] : [-ng.ux, -ng.uz], phiB = Math.atan2(ob[1], ob[0]), thOut = phiB - Math.asin(offTrav(nx.e, nx.dir, rho) / rho);
    let D = mod2(LS * (thOut - thIn)); if (D < .2) D += TAU;
    const P0 = [it.x, it.z], d0 = [g.ux * it.dir, g.uz * it.dir], Pin = [rb.x + Math.cos(thIn) * rho, rb.z + Math.sin(thIn) * rho], Tin = [-Math.sin(thIn) * LS, Math.cos(thIn) * LS], k1 = .45 * Math.hypot(Pin[0] - P0[0], Pin[1] - P0[1]);
    const pts = [P0]; bez(pts, P0, [P0[0] + d0[0] * k1, P0[1] + d0[1] * k1], [Pin[0] - Tin[0] * k1, Pin[1] - Tin[1] * k1], Pin, .6); const ia = pts.length - 1;
    const na = Math.max(2, Math.ceil(D * rho / .6)); for (let i = 1; i <= na; i++) { const th = thIn + LS * D * i / na; pts.push([rb.x + Math.cos(th) * rho, rb.z + Math.sin(th) * rho]); }
    const ib = pts.length - 1, thO = thIn + LS * D, Pout = pts[pts.length - 1], Tout = [-Math.sin(thO) * LS, Math.cos(thO) * LS], ngL = ng.L, r2 = Math.min(rb.radius + 3.5, ngL * .8), t2 = nx.dir > 0 ? r2 / ngL : 1 - r2 / ngL, P2 = at(nx.e, t2, laneLat(nx.e, nx.dir, it.nln)), d1 = [ng.ux * nx.dir, ng.uz * nx.dir], k3 = .45 * Math.hypot(P2[0] - Pout[0], P2[1] - Pout[1]);
    bez(pts, Pout, [Pout[0] + Tout[0] * k3, Pout[1] + Tout[1] * k3], [P2[0] - d1[0] * k3, P2[1] - d1[1] * k3], P2, .6);
    const cl = [0]; for (let i = 1; i < pts.length; i++) cl.push(cl[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cl, len: cl[cl.length - 1], r2, D, a0: cl[ia], a1: cl[ib] }; };
  /* Pulido 58: geometria del giro (Bezier) compartida por la maniobra real y por la zona de conflicto de la reserva */
  const turnGeom = (P0, g, dir, nx, nln, r) => { const ng = G(nx.e), ngL = ng.L, r2 = Math.min(r, ngL * .4), t2 = nx.dir > 0 ? r2 / ngL : 1 - r2 / ngL, P2 = at(nx.e, t2, laneLat(nx.e, nx.dir, nln)), d0 = [g.ux * dir, g.uz * dir], d1 = [ng.ux * nx.dir, ng.uz * nx.dir], cr = d0[0] * d1[1] - d0[1] * d1[0];
    let C = [(P0[0] + P2[0]) / 2, (P0[1] + P2[1]) / 2], C2 = null;
    if (Math.abs(cr) > .05) { const a = ((P2[0] - P0[0]) * d1[1] - (P2[1] - P0[1]) * d1[0]) / cr; if (a > 0 && a < 4 * r) C = [P0[0] + d0[0] * a, P0[1] + d0[1] * a]; else C2 = true; } else if (d0[0] * d1[0] + d0[1] * d1[1] < 0) C2 = true; else C2 = Math.hypot(P2[0] - P0[0], P2[1] - P0[1]) > 3 ? true : null;
    if (C2) { const k = Math.max(2, .42 * Math.hypot(P2[0] - P0[0], P2[1] - P0[1])); C = [P0[0] + d0[0] * k, P0[1] + d0[1] * k]; C2 = [P2[0] - d1[0] * k, P2[1] - d1[1] * k]; }
    const tl = C2 ? Math.hypot(C[0] - P0[0], C[1] - P0[1]) + Math.hypot(C2[0] - C[0], C2[1] - C[1]) + Math.hypot(P2[0] - C2[0], P2[1] - C2[1]) : Math.hypot(C[0] - P0[0], C[1] - P0[1]) + Math.hypot(P2[0] - C[0], P2[1] - C[1]), th = Math.acos(Math.max(-1, Math.min(1, d0[0] * d1[0] + d0[1] * d1[1])));
    return { P0, P2, C, C2, r2, tl, cr, th }; };
  /* movimiento = (rama de entrada, carril) -> (rama de salida, carril); su zona de conflicto es la polilinea nominal del giro. Dos movimientos conflictan si sus trayectorias pasan a < 2,3 m
     (cruzan, se funden o van de frente); los de la MISMA rama y carril de entrada (misma fila) nunca conflictan entre si: se separan por distancia de seguimiento. */
  const mvC = new Map(), cfC = new Map(), segD = (a, b, c, d) => { const ptS = (p, s, t) => { const vx = t[0] - s[0], vz = t[1] - s[1], l2 = vx * vx + vz * vz, u = l2 ? Math.max(0, Math.min(1, ((p[0] - s[0]) * vx + (p[1] - s[1]) * vz) / l2)) : 0; return Math.hypot(p[0] - s[0] - vx * u, p[1] - s[1] - vz * u); };
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return 0; return Math.min(ptS(a, c, d), ptS(b, c, d), ptS(c, a, b), ptS(d, a, b)); };
  const moveOf = (e, dir, ln, nx, nln, nw, r) => { const key = e.id + ':' + dir + ':' + ln + '>' + nx.e.id + ':' + nx.dir + ':' + nln; let m = mvC.get(key); if (m) return m; const g = G(e), t0 = dir > 0 ? (g.L - r) / g.L : r / g.L, tg = turnGeom(at(e, t0, laneLat(e, dir, ln)), g, dir, nx, nln, r), poly = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8, w = 1 - u; if (tg.C2) { const a = w * w * w, b = 3 * w * w * u, c = 3 * w * u * u, d = u * u * u; poly.push([a * tg.P0[0] + b * tg.C[0] + c * tg.C2[0] + d * tg.P2[0], a * tg.P0[1] + b * tg.C[1] + c * tg.C2[1] + d * tg.P2[1]]); } else { const a = w * w, b = 2 * w * u, c = u * u; poly.push([a * tg.P0[0] + b * tg.C[0] + c * tg.P2[0], a * tg.P0[1] + b * tg.C[1] + c * tg.P2[1]]); } }
    m = { key, inK: e.id + ':' + dir + ':' + ln, outK: nx.e.id + ':' + nx.dir + ':' + nln, poly }; mvC.set(key, m); return m; };
  const conflict = (a, b) => { if (a.key === b.key || a.inK === b.inK) return false; const k = a.key + '|' + b.key; let v = cfC.get(k); if (v !== undefined) return v; v = false; for (let i = 0; i < 8 && !v; i++) for (let j = 0; j < 8; j++) if (segD(a.poly[i], a.poly[i + 1], b.poly[j], b.poly[j + 1]) < 2.3) { v = true; break; } cfC.set(k, v); cfC.set(b.key + '|' + a.key, v); return v; };
  /* nudos cuyas cajas de cruce se solapan con la de n (cruces pegados): sus reservas conflictivas (por trayectoria) tambien bloquean */
  const adjC = new Map(), adjBoxes = (n) => { let a = adjC.get(n); if (a) return a; a = []; const N = nodes[n], rn = (mw[n] || 8) / 2 + 3.5; for (let m = 0; m < nodes.length; m++) { if (m === n || degC[m] < 3 || rbAt.has(m)) continue; const M = nodes[m]; if (Math.abs(M.x - N.x) > 40 || Math.abs(M.z - N.z) > 40) continue; if (Math.hypot(M.x - N.x, M.z - N.z) < rn + (mw[m] || 8) / 2 + 3.5 + 1) a.push(m); } adjC.set(n, a); return a; };
  const rvAdd = (n, it, mv) => { (resv.get(n) || resv.set(n, []).get(n)).push({ it, mv }); it.res = n; it.mv = mv; it.wNode = null; it.wait = 0; it.wq = 0; };
  const rvDel = (it) => { if (it.res == null) return; const a = resv.get(it.res); if (a) { const i = a.findIndex((q) => q.it === it); if (i >= 0) a.splice(i, 1); } it.res = null; };
  const lagGap = (tgt, it, gl, lv) => { const safe = 5.5 + it.v * .9; if (gl < 4.2) return 0; if (gl < safe) return Math.min(tgt, lv * (gl - 4.2) / (safe - 4.2)); return tgt; };
  /* Pulido 61: distancia de la linea de ceda de una rama de rotonda. Con ramas muy cercanas en angulo (p. ej. 24-40 grados) y calzadas anchas, los carriles de entrada de una y de salida de la vecina se solapan junto al anillo y el coche que espera en la linea quedaba a ~2 m del que acaba de salir. Se retrasa la linea lo justo para que haya >= 4,6 m de separacion con todos los carriles de salida (desde su punto de salida hacia fuera) y con la cola de las demas ramas. */
  const ydC = new Map(), ptAtDist = (e2, dir2, d, k) => { const g2 = G(e2), t = dir2 > 0 ? d / g2.L : 1 - d / g2.L; return at(e2, t, laneLat(e2, dir2, k)); };
  const yieldDist = (e, dir, end, rb) => { const key = e.id + ':' + dir; let y = ydC.get(key); if (y !== undefined) return y; const y0 = rb.radius + 4.4, gE = G(e), dirIn = dir, sepMin = 4.6, maxY = Math.min(y0 + 16, gE.L * .6); y = y0;
    const arms = (adj.get(end) || []).filter((o) => o !== e && okE(o) && !o.bridge && G(o).L > 8);
    for (; y < maxY; y += 1) { let ok = true;
      for (let ke = 0; ke < gE.n && ok; ke++) { const P = ptAtDist(e, dirIn, gE.L - y, ke, 'in'); /* dir>0: distancia al nudo final = L - prog */
        for (const o of arms) { const go = G(o), dOut = legDir(o, end), r2o = Math.min(rb.radius + 3.5, go.L * .8);
          for (let kx = 0; kx < (canGo(o, dOut) ? go.n : 0) && ok; kx++) { for (let u = r2o; u <= r2o + 30 && u < go.L; u += 3) { const Q = ptAtDist(o, dOut, u, kx, 'out'); if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < sepMin) { ok = false; break; } } }
          if (!ok) break;
          if (canGo(o, -legDir(o, end))) { /* cola de entrada de la otra rama a su distancia base */ const dIn = -legDir(o, end); for (let ko = 0; ko < go.n && ok; ko++) { const Q = ptAtDist(o, dIn, go.L - y0, ko, 'in'); if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < sepMin) ok = false; } } } }
      if (ok) break; }
    ydC.set(key, y); return y; };
  /* Pulido 61: igual que yieldDist para nudos normales (T/Y/cruces): en ramas con angulo muy agudo (p. ej. 17 grados) los carriles de entrada de dos ramas, o el de entrada y el de salida de la vecina, se solapan a la distancia habitual de la linea de parada (nw/2 + 9,2); se retrasa la linea hasta >= 4 m de separacion (tope +14 m y 45 % del tramo). Solo cambia donde antes habia solape. */
  const sdC = new Map();
  const stopDist = (e, dir, end, nw) => { const key = e.id + ':' + dir; let y = sdC.get(key); if (y !== undefined) return y; const y0 = nw / 2 + 9.2, gE = G(e), sepMin = 4, maxY = Math.max(y0, Math.min(y0 + 14, gE.L * .45)); y = y0;
    const arms = (adj.get(end) || []).filter((o) => o !== e && okE(o) && !o.bridge && G(o).L > 8);
    if (arms.length) for (; y < maxY; y += 1) { let ok = true;
      for (let ke = 0; ke < gE.n && ok; ke++) { const P = ptAtDist(e, dir, gE.L - y, ke);
        for (const o of arms) { const go = G(o), dOut = legDir(o, end), dIn = -dOut, r2o = nw / 2 + 3.5, yo = (mw[end] || 8) / 2 + 9.2;
          if (canGo(o, dOut)) for (let kx = 0; kx < go.n && ok; kx++) for (let u = r2o; u <= r2o + 30 && u < go.L; u += 3) { const Q = ptAtDist(o, dOut, u, kx); if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < sepMin) { ok = false; break; } }
          if (ok && canGo(o, dIn) && go.L > yo) for (let ko = 0; ko < go.n && ok; ko++) { const Q = ptAtDist(o, dIn, go.L - yo, ko); if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < sepMin) ok = false; } } }
      if (ok) break; }
    sdC.set(key, y); return y; };
  const stepRing = (it, dt) => { const p = it.rp, rb = it.rb, rho = rb.laneRadius; let tgt = Math.min(it.sp, 5);
    const th = rbAng(rb, it); let best = 1e9, bv = 0; for (const o of ringCars) { if (o === it || o.rb !== rb) continue; const d = mod2(LS * (rbAng(rb, o) - th)) * rho; if (d > .3 && d < best && d < 32) { best = d; bv = o.v; } } if (best < 1e8) tgt = lagGap(tgt, it, best, bv);
    const [gl, lv] = lead(it, it.nx.e, it.nx.dir, p.r2 - (p.len - it.ps), 40, it.nln); if (gl < 1e8) tgt = lagGap(tgt, it, gl, lv);
    /* Pulido 58: tras entrar al anillo (tramo circular y de salida) los coches que esperan en la linea de ceda de una rama (fuera del carril del anillo) no son lideres: antes se bloqueaban mutuamente (interbloqueo en la entrada) */
    const onCirc = it.ps >= p.a0, ign = onCirc ? (o) => o.state === 'drive' && Math.hypot(o.x - rb.x, o.z - rb.z) > rho + 1.8 : null;
    tgt = capSpeed(it, tgt, 0, 0, ign); it.v += (tgt - it.v) * Math.min(1, (tgt < it.v ? 8 : 3) * dt); if (it.v < .02) it.v = 0; it.ps += it.v * dt;
    if (it.ps >= p.len) { const nx = it.nx, ng = G(nx.e); it.e = nx.e; it.dir = nx.dir; it.t = nx.dir > 0 ? p.r2 / ng.L : 1 - p.r2 / ng.L; it.ln = it.nln; const lat = laneLat(nx.e, nx.dir, it.ln); it.ox = ng.uz * lat; it.oz = -ng.ux * lat; it.route.shift(); it.state = 'drive'; it.res = null; it.wn = null; it.parkS = it.route.length ? null : (it.fin ? it.fin.s : null); if (!it.route.length && it.fin) it.pside = it.fin.side; it.nx = null; it.rp = null; it.rb = null; place(it, dt); return; }
    let i = it.ri || 0; while (i < p.pts.length - 2 && p.cl[i + 1] < it.ps) i++; it.ri = i; const f = Math.max(0, Math.min(1, (it.ps - p.cl[i]) / Math.max(1e-6, p.cl[i + 1] - p.cl[i]))), A = p.pts[i], B = p.pts[i + 1];
    it.x = A[0] + (B[0] - A[0]) * f; it.z = A[1] + (B[1] - A[1]) * f; turnHd(it, Math.atan2(B[0] - A[0], B[1] - A[1]), dt); };
  const stepCars = (dt, simT) => {
    cg.clear(); for (const it of cars) { const k = Math.floor(it.x / CG) + ',' + Math.floor(it.z / CG); (cg.get(k) || cg.set(k, []).get(k)).push(it); }
    bk.clear(); ringCars.length = 0; for (const it of cars) { if (it.state === 'ring') { ringCars.push(it); continue; } (bk.get(it.e) || bk.set(it.e, []).get(it.e)).push(it); }
    const recycle = [];
    cars.forEach((it, i) => {
      const e = it.e, g = G(e), L = g.L;
      it.stk = it.state !== 'parked' && it.state !== 'u3' && it.v < .1 ? (it.stk || 0) + dt : 0; if (it.stk > 40) recycle.push(it);
      if (it.state === 'parked') { if (simT < it.until) return; const s0 = prog(it); let clear = true; for (const o of bk.get(e) || []) if (o !== it && o.dir === it.dir && o.state !== 'parked' && ((prog(o) < s0 && s0 - prog(o) < 20 && o.v > 1) || Math.abs(prog(o) - s0) < 7)) clear = false; if (!clear) return;
        if (!plan(it, endNode(e, it.dir), e)) { it.until = simT + 15; return; } it.state = 'drive'; it.v = 0; it.parkS = null; return; }
      if (it.state === 'ring') { stepRing(it, dt); return; }
      if (it.state === 'turn') {
        const [gl, lv] = lead(it, it.nx.e, it.nx.dir, -(1 - it.u) * it.tl - it.r2, 40, it.nln); let tgt = Math.min(it.sp, it.turnV); if (gl < 1e8 && gl < 6) tgt = Math.min(tgt, lv * .7); if (it.mv) for (const q of resv.get(it.node) || []) { const o = q.it; if (o === it || o.state !== 'turn' || !o.mv || o.mv.inK !== it.mv.inK) continue; const d = o.u * o.tl - it.u * it.tl; if (d > .3 && d < 14) tgt = lagGap(tgt, it, d, o.v); } /* misma fila: el de delante dentro del cruce */ tgt = capSpeed(it, tgt); it.v += (tgt - it.v) * Math.min(1, (tgt < it.v ? 8 : 3) * dt); if (it.v < .02) it.v = 0; it.u += it.v * dt / it.tl;
        if (it.u >= 1) { const nx = it.nx, ng = G(nx.e); rvDel(it); it.e = nx.e; it.dir = nx.dir; const sp2 = it.r2; it.t = nx.dir > 0 ? sp2 / ng.L : 1 - sp2 / ng.L; it.ln = it.nln; const lat = laneLat(nx.e, nx.dir, it.ln); it.ox = ng.uz * lat; it.oz = -ng.ux * lat; it.route.shift(); it.state = 'drive'; it.res = null; it.wn = null; it.parkS = it.route.length ? null : (it.fin ? it.fin.s : null); if (!it.route.length && it.fin) it.pside = it.fin.side; it.nx = null; place(it, dt); return; }
        const u = it.u; let tx, tz; if (it.C2) { const m = 1 - u, a = m * m * m, b = 3 * m * m * u, c = 3 * m * u * u, d = u * u * u; it.x = a * it.P0[0] + b * it.C[0] + c * it.C2[0] + d * it.P2[0]; it.z = a * it.P0[1] + b * it.C[1] + c * it.C2[1] + d * it.P2[1]; tx = 3 * m * m * (it.C[0] - it.P0[0]) + 6 * m * u * (it.C2[0] - it.C[0]) + 3 * u * u * (it.P2[0] - it.C2[0]); tz = 3 * m * m * (it.C[1] - it.P0[1]) + 6 * m * u * (it.C2[1] - it.C[1]) + 3 * u * u * (it.P2[1] - it.C2[1]); }
          else { const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; it.x = a * it.P0[0] + b * it.C[0] + c * it.P2[0]; it.z = a * it.P0[1] + b * it.C[1] + c * it.P2[1]; tx = 2 * (1 - u) * (it.C[0] - it.P0[0]) + 2 * u * (it.P2[0] - it.C[0]); tz = 2 * (1 - u) * (it.C[1] - it.P0[1]) + 2 * u * (it.P2[1] - it.C[1]); }
        turnHd(it, Math.atan2(tx, tz), dt); return; }
      if (it.state === 'u3') {
        /* Pulido 61: el giro en U se detiene (hasta 8 s) si un coche ajeno queda a < 3,3 m de su morro o de su centro */
        if ((it.u3.hold || 0) < 8 && nearAny(it, 3.3)) { it.u3.hold = (it.u3.hold || 0) + dt; it.v = 0; return; }
        const q = it.u3, Lw = 2.6, kk = Math.tan(.55) / Lw, ph = q.ph, vs = ph === 1 ? -2.2 : 2.2, da = Math.abs(vs) * kk * dt, lim = [Math.PI / 2, Math.PI * 140 / 180, Math.PI][ph];
        it.v = Math.abs(vs); q.a = Math.min(lim, q.a + da); it.hd = q.hd0 + q.rs * q.a; const dd = vs * dt * (da > 0 ? 1 : 0) * (Math.abs(vs) * dt > 0 ? 1 : 1);
        it.x += Math.sin(it.hd) * dd; it.z += Math.cos(it.hd) * dd;
        if (q.a >= lim) { if (ph < 2) q.ph++; else { const g2 = G(e), t2 = Math.min(1, Math.max(0, ((it.x - g2.A.x) * g2.ux + (it.z - g2.A.z) * g2.uz) / g2.L)); it.dir = -it.dir; it.ln = 0; it.t = t2; it.ox = it.x - (g2.A.x + (g2.B.x - g2.A.x) * t2); it.oz = it.z - (g2.A.z + (g2.B.z - g2.A.z) * t2); it.state = 'drive'; it.u3 = null; it.v = 1.5; place(it, dt); } }
        return; }
      /* drive / parking */
      const s0 = prog(it), dn = L - s0, end = endNode(e, it.dir), nw = mw[end] || e.width, stopAt = degC[end] >= 3 ? stopDist(e, it.dir, end, nw) : nw / 2 + 9.2, nxt = it.route[0] || null; if (nxt) pickNln(it, nxt);
      let tgt = it.sp, [gp, lv] = lead(it, e, it.dir, s0, 60, it.ln);
      if (gp > 40 && nxt && dn < 40) { const [g2, lv2] = lead(it, nxt.e, nxt.dir, -dn, 60, it.nln); if (g2 < 1e8) { gp = g2; lv = lv2; } }
      if (nxt && dn < 60 && degC[end] >= 3) { const inK = e.id + ':' + it.dir + ':' + it.ln, r0 = nw / 2 + 3.5; for (const q of resv.get(end) || []) { const o = q.it; if (o === it || o.state !== 'turn' || o.mv.inK !== inK) continue; const d = dn - r0 + o.u * o.tl; if (d > .3 && d < gp) { gp = d; lv = o.v; } } } /* el de mi fila que ya esta girando dentro del cruce cuenta como lider */
      if (gp < 1e8) { const safe = 5.5 + it.v * .9; if (gp < 4.2) tgt = 0; else if (gp < safe) tgt = Math.min(tgt, lv * (gp - 4.2) / (safe - 4.2)); }
      if (it.res === end && it.v < .1 && it.stk > 5 && dn > nw / 2 + 4) rvDel(it);
      if (g.n > 1 && it.state === 'drive') { it.lcCool = (it.lcCool || 0) - dt; /* adelantar: cambio al carril contiguo si esta libre */
        if (it.lcCool <= 0 && gp < 5.5 + it.v * .9 + 4 && lv < it.sp - .8 && dn > 30 && s0 > 10) { const o = it.ln % 2 ? [-1, 1] : [1, -1]; for (const d of o) { const k = it.ln + d; if (k < 0 || k >= g.n) continue; let free = true; for (const q of bk.get(e) || []) if (q !== it && q.dir === it.dir && q.state !== 'parked' && (q.ln || 0) === k) { const dd = prog(q) - s0; if (dd > -12 && dd < 16) { free = false; break; } } if (free) for (const q of cars) if ((q.state === 'turn' || q.state === 'ring') && q.nx && q.nx.e === e && q.nx.dir === it.dir && (q.nln || 0) === k) { free = false; break; } /* Pulido 61: los que aun giran hacia esta calle (siguen en el tramo de entrada) ocupan su carril de salida */
          if (free) { it.ln = k; it.lcCool = 8; break; } } } }
      let latT = laneLat(e, it.dir, it.ln);
      if (!nxt && it.parkS != null && it.parkS - s0 < 30) { const pl = parkLat(e, it.dir * it.pside), [g1, bv1] = gapAhead(it, g.uz * pl - it.ox, -g.ux * pl - it.oz); if (g1 < 12 && bv1 < .3 && g1 < it.parkS - s0 + 2) { plan(it, end, e); it.state = 'drive'; } }
      if (!nxt && it.parkS != null) { const ds = it.parkS - s0; if (ds < 30) latT = parkLat(e, it.dir * it.pside); if (ds < 40) tgt = Math.min(tgt, Math.sqrt(2 * 2.8 * Math.max(0, ds)) + .15); if (ds <= .5 && it.v < .8) { it.state = 'parked'; it.until = simT + 25 + R() * 50; it.v = 0; it.ox = G(e).uz * parkLat(e, it.dir * it.pside); it.oz = -G(e).ux * parkLat(e, it.dir * it.pside); it.t = it.dir > 0 ? it.parkS / L : 1 - it.parkS / L; place(it, dt); return; } it.state = ds < 30 ? 'parking' : 'drive'; if (ds < 30) { const pl = parkLat(e, it.dir * it.pside); tgt = capSpeed(it, tgt, g.uz * pl - it.ox, -g.ux * pl - it.oz); } else tgt = capSpeed(it, tgt); }
      else if (!nxt) { tgt = capSpeed(it, tgt); /* vagar: elegir siguiente al acercarse */ if (dn < stopAt + 12 && !it.wn) { let o2 = (adj.get(end) || []).filter((o) => o !== e && canGo(o, legDir(o, end))); if (!o2.length && rbAt.has(end) && canGo(e, -it.dir)) o2 = [e]; it.wn = o2.length ? o2[Math.floor(R() * o2.length)] : null; } if (it.wn) it.route = [{ e: it.wn, dir: legDir(it.wn, end) }]; if (!it.route.length) { tgt = Math.min(tgt, Math.sqrt(2 * 3.5 * Math.max(0, dn - 9)) + .2); if (dn < 9.6 && it.v < .5 && !e.bridge && !nearAny(it, 6.5)) { const l1 = laneLat(e, it.dir, it.ln), l2 = laneLat(e, -it.dir, 0); it.state = 'u3'; it.v = 0; it.wn = null; it.u3 = { ph: 0, a: 0, rs: Math.sign((l2 - l1) * it.dir) || 1, hd0: it.hd }; } } }
      if ((nxt || it.route[0]) && !e.bridge && rbAt.has(end)) { /* rotonda: ceder el paso a los del anillo, entrar, rodear y salir */
        const rb = rbAt.get(end), nx = it.route[0], yd = yieldDist(e, it.dir, end, rb); tgt = capSpeed(it, tgt); pickNln(it, nx);
        const r2e = Math.min(rb.radius + 3.5, G(nx.e).L * .8), nlx = G(nx.e).n; let ahd = 0; for (const o of ringCars) if (o.nx && o.nx.e === nx.e && o.nx.dir === nx.dir && o.nln === it.nln) ahd++;
        /* Pulido 58: no entrar al anillo si la salida esta atascada (la cola del tramo de salida llega al anillo y lo bloquearia entero) */
        const exitFull = (bk.get(nx.e) || []).some((o) => o.dir === nx.dir && o.state !== 'parked' && (nlx <= 1 || (o.ln || 0) === it.nln) && prog(o) < r2e + 6 * (1 + ahd) && o.v < 2.5);
        const clear = !exitFull && ringClear(rb, ringTheta(rb, e, it.dir), it); it.hr = [false, false, !clear, false, false];
        tgt = Math.min(tgt, clear ? Math.sqrt(2 * 3 * Math.max(0, dn - yd)) + 3.2 : Math.sqrt(2 * 4 * Math.max(0, dn - yd)));
        if (clear && dn <= yd + .5 && G(nx.e).L > 2.5) { it.rp = makeRingPath(it, rb, e, nx); it.rb = rb; it.ps = 0; it.ri = 0; it.nx = nx; it.node = end; it.state = 'ring'; it.res = null; return; } }
      else if (nxt || it.route[0]) { tgt = capSpeed(it, tgt); const nx = it.route[0], sig = signalised(end) && !e.bridge && L >= nw + 21.2 && e.width >= 6.5, r = degC[end] >= 3 ? nw / 2 + 3.5 : 4, ngL = G(nx.e).L;
        if (degC[end] >= 3) { if (it.res !== end && dn < stopAt + 8) { /* Pulido 58: reserva por MOVIMIENTO; solo bloquean los movimientos que conflictan con su trayectoria */
            pickNln(it, nx); let red = false; if (sig) { const ph = sigAt(simT, end, e); red = ph.state < 2; if (ph.state === 1 && it.v * it.v / 10 > dn - stopAt - 1.5) red = false; /* ambar: si ya no puede frenar antes de la linea, sigue */ }
            const mv = moveOf(e, it.dir, it.ln, nx, it.nln, nw, r), r2 = Math.min(r, ngL * .4), nl = G(nx.e).n; it.wait = (it.v < .3 ? it.wait + dt : 0); it.wq = (it.wq || 0) + dt; it.wNode = end; it.wMv = mv; (wset.get(end) || wset.set(end, new Set()).get(end)).add(it);
            let taken = false, inBox = 0; for (const q of resv.get(end) || []) { if (q.it === it) continue; if (q.mv.outK === mv.outK) inBox++; if (!taken && conflict(mv, q.mv)) taken = true; }
            /* salida sin hueco: coches parados/lentos en el tramo de salida (o dentro del cruce) hasta donde cabrian los que ya van a entrar + este */
            const need = r2 + 5.5 * (1 + inBox), blocked = (bk.get(nx.e) || []).some((o) => o.dir === nx.dir && o.state !== 'parked' && (nl <= 1 || (o.ln || 0) === it.nln) && prog(o) < need && (o.v < 2.5 || prog(o) < r2 + 1)) && it.wait < 60;
            const ahead = (bk.get(e) || []).some((o) => o !== it && o.dir === it.dir && (o.state === 'drive' || o.state === 'parking') && prog(o) > s0 + .1 && prog(o) - s0 < 40 && (g.n <= 1 || (o.ln || 0) === it.ln) && o.res !== end), elig = !red && !blocked && !ahead; it.wElig = elig;
            let prio = false; const ws = wset.get(end); if (ws) for (const o of ws) { if (o === it) continue; if (o.wNode !== end || o.res === end || o.state !== 'drive') { ws.delete(o); continue; } if (o.wElig && o.wq > it.wq + 1.5 && conflict(mv, o.wMv)) { prio = true; break; } } /* antiguedad: el que lleva mas esperando y puede salir pasa primero */
            it.hr = [red, taken, prio, ahead, blocked];
            if (elig && !taken && !prio) rvAdd(end, it, mv); else tgt = Math.min(tgt, Math.sqrt(2 * 4 * Math.max(0, dn - (stopAt + .5)))); } }
        /* cruces pegados: no empezar a girar si en la caja vecina hay un coche girando cuya trayectoria cruza la mia (el que ya gira nunca espera: sin ciclos; tope 12 s) */
        if (degC[end] >= 3 && it.res === end && it.mv && dn <= r + 3) { let bl = false; for (const m of adjBoxes(end)) { for (const q of resv.get(m) || []) if (q.it.state === 'turn' && conflict(it.mv, q.mv)) { bl = true; break; } if (bl) break; } if (bl && (it.boxWait = (it.boxWait || 0) + dt) < 12) tgt = Math.min(tgt, Math.sqrt(2 * 4 * Math.max(0, dn - r + .3))); else if (!bl) it.boxWait = 0; }
        if (dn <= r && (pickNln(it, nx), it.res === end || degC[end] < 3) && ngL > 2.5 && !(it.boxWait > 0 && it.boxWait < 12)) { const tg = turnGeom([it.x, it.z], g, it.dir, nx, it.nln, r);
          it.state = 'turn'; it.nx = nx; it.P0 = tg.P0; it.P2 = tg.P2; it.C = tg.C; it.C2 = tg.C2; it.r2 = tg.r2; it.node = end; it.u = 0; it.tl = tg.tl; it.turnV = Math.abs(tg.cr) < .15 && tg.th < 1 ? 99 : Math.min(4.8, Math.max(1.5, .8 * it.tl / Math.max(.3, tg.th))); return; } }
      it.v += (tgt - it.v) * Math.min(1, (tgt < it.v ? 6 : 2.5) * dt); if (it.v < .02) it.v = 0; it.t += it.dir * it.v * dt / L; it.t = Math.min(1, Math.max(0, it.t));
      const kk = Math.min(1, 2.2 * dt), tx = g.uz * latT, tz = -g.ux * latT; it.ox += (tx - it.ox) * kk; it.oz += (tz - it.oz) * kk; place(it, dt);
    });
    for (const it of cars) deck(it, dt);
    for (const it of recycle) { rvDel(it); const n = spawn(); if (n) { cars.pop(); Object.assign(it, n); it.wNode = null; it.wq = 0; it.rp = null; it.rb = null; it.yd = null; it.sy = 0; deck(it); } it.stk = 0; }
  };

  /* peatones */
  const pes = edges.filter((e) => okE(e) && !e.bridge && e.width >= 6 && e.length > (mw[e.a] / 2 + 3.5) + (mw[e.b] / 2 + 3.5) + 10), peds = [];
  const zd = (e, end) => mw[end ? e.b : e.a] / 2 + 3.5;
  for (let i = 0; i < nPeds && pes.length; i++) { const e = pes[Math.floor(R() * pes.length)], g = G(e), lo = zd(e, 0), hi = g.L - zd(e, 1); peds.push({ e, s: lo + R() * (hi - lo), dir: R() < .5 ? 1 : -1, side: R() < .5 ? 1 : -1, sp: 1.1 + R() * .7, mode: 'walk', cl: 0, ph: R() * 6.28, c: i % 8, x: 0, z: 0, hd: 0, yo: .15 }); }
  const stepPeds = (dt, simT) => {
    for (const p of peds) { const e = p.e, g = G(e), w = e.width;
      if (p.mode === 'walk') { p.s += p.dir * p.sp * dt; const hi = g.L - zd(e, 1), lo = zd(e, 0);
        if (p.s >= hi || p.s <= lo) { const end = p.s >= hi ? 1 : 0, n = end ? e.b : e.a; p.s = end ? hi : lo; if (signalised(n)) p.mode = 'wait'; else p.dir = -p.dir; } }
      else if (p.mode === 'wait') { const n = p.dir > 0 ? e.b : e.a, ph = sigAt(simT, n, e); if (ph.state === 0 && ph.redLeft >= (w + 3) / 1.4 + 2.5) { p.mode = 'cross'; p.cl = 0; } }
      else { p.cl += 1.4 * dt / (w + 3); if (p.cl >= 1) { p.mode = 'walk'; p.side = -p.side; p.dir = -p.dir; p.cl = 0; } }
      const lat = p.side * (w / 2 + 1.5) * (p.mode === 'cross' ? 1 - 2 * p.cl : 1);
      p.x = g.A.x + g.ux * p.s + g.uz * lat; p.z = g.A.z + g.uz * p.s - g.ux * lat; const al = Math.abs(lat), k = Math.min(1, Math.max(0, (al - (w / 2 - .2)) / .4)); p.yo = .15 * k;
      p.hd = p.mode === 'cross' ? Math.atan2(-p.side * g.uz, p.side * g.ux) : Math.atan2(g.ux * p.dir, g.uz * p.dir); }
  };
  return { cars, peds, stepCars, stepPeds, deg, mw, rbAt, sig: { plan: sigPlan, at: sigAt, ofProp: sigProp, conflict }, resv, drive, laneSign: LS, stats: { carEdges: ces.length, carEdgesAll: ces0.length, bridgeEdges: ces.filter((e) => e.bridge).length } };
}
