/* Pulido 45 · Explanada y carretera perimetral del castillo (Davion).
   - `makeCastle`: datos deterministas (por posicion) de la explanada: radio libre `rx` y contorno organico de la carretera perimetral
     r(theta) = base + 3 armonicos suaves (no es un circulo perfecto).
   - `applyCastleRing(g, T, C, zones)`: trabaja sobre el grafo YA planarizado ({V,E}), antes de roadGraph:
       1. retira toda arista que toque el cinturon (radio de la carretera + `belt` m),
       2. cierra la carretera perimetral (anillo irregular, 2 sentidos, 1 carril por sentido),
       3. conecta 5-8 calles de la red (las arteriales cortadas) al anillo con tramos radiales (cruces en T),
       4. poda los cabos sueltos nuevos que deja el recorte.
     El anillo y los enlaces llevan kind 'castle_ring' / 'castle_link': roundabout.js los excluye, traffic.js no pone semaforos en ellos. */
import { hash2 } from './rng.js';

const TAU = Math.PI * 2;
export const RING_W = 10, LINK_MIN_W = 11, LINK_MAX_W = 16, BELT = 60, RING_GAP = 14;

export function makeCastle(x, z, y, rx, opts = {}) {
  const h = (k) => hash2(0xca57 + k, Math.round(x * 10), Math.round(z * 10));
  return { x, z, y, rx, base: rx + (opts.gap ?? RING_GAP), amp: [3.4, 2.6, 1.5], ph: [h(1) * TAU, h(2) * TAU, h(3) * TAU], belt: opts.belt ?? BELT, ringW: RING_W };
}
/* radio de la carretera perimetral (eje) en el angulo theta (plano x,z: atan2(dz,dx)) */
export const ringR = (C, th) => C.base + C.amp[0] * Math.sin(th + C.ph[0]) + C.amp[1] * Math.sin(2 * th + C.ph[1]) + C.amp[2] * Math.sin(3 * th + C.ph[2]);
export const castlePolar = (C, x, z) => { const dx = x - C.x, dz = z - C.z; return [Math.hypot(dx, dz), Math.atan2(dz, dx)]; };
/* true si (x,z) cae dentro del contorno interior de la carretera (la explanada ampliada hasta la acera interior) */
export const inEsplanade = (C, x, z, margin = 0) => { const [d, th] = castlePolar(C, x, z); return d < ringR(C, th) - C.ringW / 2 - margin; };

const segPt = (ax, az, bx, bz, px, pz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)); return Math.hypot(ax + dx * t - px, az + dz * t - pz); };
const segX = (a, b, c, d) => { const r = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(r) < 1e-9) return false; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / r, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / r; return t > .001 && t < .999 && u > .001 && u < .999; };

export function applyCastleRing(g, T, C, zones = [], opts = {}) {
  const { V } = g, stats = { removed: 0, links: 0, ringNodes: 0, ringLen: 0, wet: 0, pruned: 0, fallback: 0, mainFracBefore: 0, mainFrac: 0, comps: 0 };
  const Rb = (th) => ringR(C, th) + C.belt, polar = (v) => castlePolar(C, V[v].x, V[v].z);
  const inside = (x, z) => { const [d, th] = castlePolar(C, x, z); return d < Rb(th); };
  const others = zones.filter((q) => !q.explanade);
  /* longitud por componente (antes) */
  const mainFrac = (E) => { const adj = V.map(() => []); E.forEach((e, i) => { adj[e.a].push(i); adj[e.b].push(i); }); const comp = new Int32Array(V.length).fill(-1), len = []; let n = 0, tot = 0;
    for (let s = 0; s < V.length; s++) { if (comp[s] >= 0 || !adj[s].length) continue; const st = [s]; comp[s] = n; len[n] = 0; while (st.length) { const u = st.pop(); for (const i of adj[u]) { const e = E[i], o = e.a === u ? e.b : e.a; if (comp[o] < 0) { comp[o] = n; st.push(o); } } } n++; }
    E.forEach((e) => { const l = Math.hypot(V[e.a].x - V[e.b].x, V[e.a].z - V[e.b].z); len[comp[e.a]] += l; tot += l; }); return { comp, len, tot, frac: tot ? Math.max(0, ...len) / tot : 1, n }; };
  stats.mainFracBefore = +mainFrac(g.E).frac.toFixed(4);
  const deg0 = new Int16Array(V.length); g.E.forEach((e) => { deg0[e.a]++; deg0[e.b]++; });
  /* 1) recorte: toda arista con algun punto dentro del cinturon */
  const touches = (e) => { const A = V[e.a], B = V[e.b]; for (let k = 0; k <= 8; k++) { const t = k / 8; if (inside(A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t)) return true; } return false; };
  const removed = [], keep = []; for (const e of g.E) (touches(e) ? removed : keep).push(e); stats.removed = removed.length;
  /* 2) cabos candidatos: extremos exteriores de las aristas retiradas que siguen conectados a algo */
  const kdeg = new Int16Array(V.length); keep.forEach((e) => { kdeg[e.a]++; kdeg[e.b]++; });
  const stubs = new Map(); /* v -> {v, score, w} */
  for (const e of removed) for (const v of [e.a, e.b]) { if (!kdeg[v]) continue; const [d, th] = polar(v); if (d < Rb(th) - .5) continue; const big = e.type === 'main' || e.type === 'industrial' || e.type === 'military', sc = e.w + (big ? 8 : 0) + (e.kind === 'access' ? -6 : 0), s = stubs.get(v);
    if (!s || sc > s.score) stubs.set(v, { v, score: sc, w: Math.max(e.w, s ? s.w : 0), th }); else s.w = Math.max(s.w, e.w); }
  const mf = mainFrac(keep), compOf = mf.comp;
  const nearZone = (x, z, m) => others.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + m);
  const terrOk = (x, z) => T.heightAt(x, z) > 1.6 && T.slopeAt(x, z) < .3;
  const linkOk = (th, P) => { const r0 = ringR(C, th), ux = Math.cos(th), uz = Math.sin(th), Q = [C.x + ux * r0, C.z + uz * r0], L = Math.hypot(P[0] - Q[0], P[1] - Q[1]); if (L < 20) return null;
    for (let d = 0; d <= L; d += 8) { const x = Q[0] + (P[0] - Q[0]) * d / L, z = Q[1] + (P[1] - Q[1]) * d / L; if (!terrOk(x, z) || nearZone(x, z, 4)) return null; }
    for (const e of keep) { const A = V[e.a], B = V[e.b]; if (Math.abs(A.x - C.x) > 420 && Math.abs(B.x - C.x) > 420) continue; if (segX(Q, P, [A.x, A.z], [B.x, B.z])) return null; } return { Q, L }; };
  const cands = [...stubs.values()].map((s) => ({ ...s, ok: linkOk(s.th, [V[s.v].x, V[s.v].z]) })).filter((s) => s.ok).sort((p, q) => q.score - p.score || p.v - q.v);
  /* 3) seleccion: una por componente grande, luego reparto angular hasta 5-8 */
  const aDist = (a, b) => { let d = Math.abs(a - b) % TAU; return d > Math.PI ? TAU - d : d; };
  const picked = [], can = (c, sep) => picked.every((p) => aDist(p.th, c.th) >= sep);
  const target = 6 + Math.floor(hash2(0x11, Math.round(C.x), Math.round(C.z)) * 3); /* 6, 7 u 8 enlaces segun semilla */
  const compsBig = [...new Set(cands.map((c) => compOf[c.v]))].filter((k) => mf.len[k] >= 150).sort((p, q) => mf.len[q] - mf.len[p]);
  for (const k of compsBig) { if (picked.length >= 8) break; const c = cands.find((q) => compOf[q.v] === k && can(q, .3)); if (c) picked.push(c); }
  for (const sep of [.62, .5, .4, .3, .2]) { for (const c of cands) { if (picked.length >= target) break; if (!picked.includes(c) && can(c, sep)) picked.push(c); } if (picked.length >= target) break; }
  /* respaldo: si faltan enlaces, rayos radiales que enganchan la primera arista conservada (se parte la arista) */
  const splitAt = (ei, P) => { const e = keep[ei], nv = V.length; V.push({ id: nv, x: P[0], z: P[1] }); keep[ei] = { ...e, b: nv }; keep.push({ ...e, a: nv, b: e.b, id: keep.length }); return nv; };
  for (let k = 0, sepF = .5; picked.length < 5 && k < 96; k++) { if (k === 48) sepF = .25; const th = ((k % 48) + .5) * TAU / 48 + hash2(0x22, Math.round(C.x), Math.round(C.z)) * .1; if (!can({ th }, sepF)) continue;
    const r0 = ringR(C, th), ux = Math.cos(th), uz = Math.sin(th); let best = null, bt = 1e18;
    for (let i = 0; i < keep.length; i++) { const e = keep[i], A = V[e.a], B = V[e.b]; if (e.bridge) continue; const ex = B.x - A.x, ez = B.z - A.z, den = ux * ez - uz * ex; if (Math.abs(den) < 1e-6) continue; const wx = A.x - C.x, wz = A.z - C.z, t = (wx * ez - wz * ex) / den, u = (wx * uz - wz * ux) / den; if (u < .02 || u > .98 || t < Rb(th) || t > Rb(th) + 240) continue; if (t < bt) { bt = t; best = [i, [C.x + ux * t, C.z + uz * t]]; } }
    if (!best) continue; const P = best[1], ok = linkOk(th, P); if (!ok) continue; const nv = splitAt(best[0], P); picked.push({ v: nv, th, w: keep[best[0]].w, score: 0, ok }); stats.fallback++; }
  /* 4) anillo: angulos regulares + los de los enlaces (un vertice por enlace) */
  const circ = TAU * C.base, N = Math.max(12, Math.round(circ / 26)), step = TAU / N, off = hash2(0x33, Math.round(C.x), Math.round(C.z)) * step, ths = picked.map((p) => p.th);
  const ang = []; for (let k = 0; k < N; k++) { const a = off + k * step; if (ths.some((t) => aDist(t, a) < step * .5)) continue; ang.push({ a, link: null }); } picked.forEach((p) => ang.push({ a: ((p.th % TAU) + TAU) % TAU, link: p }));
  ang.sort((p, q) => ((p.a % TAU) + TAU) % TAU - ((q.a % TAU) + TAU) % TAU);
  const ringV = ang.map((q) => { let r = ringR(C, q.a); const ux = Math.cos(q.a), uz = Math.sin(q.a); for (let k = 0; k < 8 && T.heightAt(C.x + ux * r, C.z + uz * r) < 1.5; k++) r -= 2.5; r = Math.max(C.rx + 6, r); if (T.heightAt(C.x + ux * r, C.z + uz * r) < 1.5) stats.wet++;
    const id = V.length; V.push({ id, x: C.x + ux * r, z: C.z + uz * r }); return { id, link: q.link }; });
  const E = keep; const mk = (a, b, w, type, kind) => ({ id: E.length, a, b, w, type, kind, bridge: false, ow: 0, si: -1 });
  for (let i = 0; i < ringV.length; i++) { const a = ringV[i].id, b = ringV[(i + 1) % ringV.length].id; E.push(mk(a, b, C.ringW, 'residential', 'castle_ring')); stats.ringLen += Math.hypot(V[a].x - V[b].x, V[a].z - V[b].z); }
  for (const r of ringV) if (r.link) { const p = r.link, w = Math.max(LINK_MIN_W, Math.min(LINK_MAX_W, p.w || 12)); E.push(mk(r.id, p.v, w, 'main', 'castle_link')); stats.links++; }
  stats.ringNodes = ringV.length; stats.ringLen = +stats.ringLen.toFixed(1);
  /* 5) poda de cabos nuevos (extremos de grado 1 que antes no lo eran), solo cerca del castillo */
  const protectedV = new Set(ringV.map((r) => r.id)); let alive = E.slice(), changed = true;
  while (changed) { changed = false; const dg = new Int16Array(V.length); alive.forEach((e) => { dg[e.a]++; dg[e.b]++; });
    const nx = alive.filter((e) => { if (e.bridge) return true; for (const v of [e.a, e.b]) { if (dg[v] !== 1 || protectedV.has(v) || (v < deg0.length && deg0[v] === 1)) continue; const [d] = polar(v); if (d < C.base + C.belt + 320) return false; } return true; });
    if (nx.length !== alive.length) { stats.pruned += alive.length - nx.length; alive = nx; changed = true; } }
  g.E = alive.map((e, i) => ({ ...e, id: i }));
  const fin = mainFrac(g.E); stats.mainFrac = +fin.frac.toFixed(4); stats.comps = fin.n;
  return stats;
}
