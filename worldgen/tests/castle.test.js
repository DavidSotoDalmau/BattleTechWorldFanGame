import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { ringR, castlePolar } from '../src/castleRing.js';

/* Pulido 45: explanada libre y carretera perimetral irregular del castillo Davion */
for (const seed of [11, 12]) describe('castillo Davion, semilla ' + seed, () => {
  const w = generateWorld(seed, 'davion'), C = w.castle, N = w.roads.nodes, E = w.roads.edges;
  const ringE = E.filter((e) => e.kind === 'castle_ring'), linkE = E.filter((e) => e.kind === 'castle_link');
  it('hay explanada: ningun edificio ni calle (salvo la perimetral y sus enlaces) dentro', () => {
    expect(C).toBeTruthy(); expect(C.rx).toBeGreaterThanOrEqual(100);
    for (const b of w.buildings) { if (b.landmark) continue; const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2;
      for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const [r, th] = castlePolar(C, b.position.x + c * a * hw + s * d * hd, b.position.z - s * a * hw + c * d * hd); expect(r).toBeGreaterThan(ringR(C, th) - 5); } }
    for (const e of E) { if (e.kind === 'castle_ring' || e.kind === 'castle_link') continue; for (const v of [N[e.a], N[e.b]]) { const [r, th] = castlePolar(C, v.x, v.z); expect(r).toBeGreaterThan(ringR(C, th) + C.belt - 1); } }
    for (const l of w.landmarks) if (!['norman_castle'].includes(l.archetype) && Math.hypot(l.x - C.x, l.z - C.z) < C.rx + l.radius) throw new Error('hito dentro de la explanada: ' + l.key);
  });
  it('la perimetral es un anillo cerrado, irregular, con 5-8 enlaces en T', () => {
    const deg = new Map(); for (const e of ringE) for (const v of [e.a, e.b]) deg.set(v, (deg.get(v) || 0) + 1);
    expect(ringE.length).toBe(deg.size); for (const d of deg.values()) expect(d).toBe(2);
    const seen = new Set([ringE[0].a]); let ch = true; while (ch) { ch = false; for (const e of ringE) if (seen.has(e.a) !== seen.has(e.b)) { seen.add(e.a); seen.add(e.b); ch = true; } } expect(seen.size).toBe(deg.size);
    for (const e of ringE) { expect(e.width).toBeGreaterThanOrEqual(8); expect(e.width).toBeLessThanOrEqual(10); expect(e.oneway).toBe(0); expect(e.lanes).toBe(2); }
    const rs = [...deg.keys()].map((v) => castlePolar(C, N[v].x, N[v].z)[0]); expect(Math.max(...rs) - Math.min(...rs)).toBeGreaterThan(4);
    expect(linkE.length).toBeGreaterThanOrEqual(5); expect(linkE.length).toBeLessThanOrEqual(8);
    for (const e of linkE) { const rv = deg.has(e.a) ? e.a : e.b; expect(deg.has(rv)).toBe(true); }
    const all = new Map(); for (const e of E) for (const v of [e.a, e.b]) all.set(v, (all.get(v) || 0) + 1); for (const v of deg.keys()) expect(all.get(v)).toBeLessThanOrEqual(3);
  });
  it('sin rotondas ni semaforos en la perimetral y red conectada', () => {
    const rn = new Set(ringE.flatMap((e) => [e.a, e.b])); expect(w.roundabouts.some((r) => rn.has(r.node))).toBe(false);
    for (const e of linkE) expect(w.roundabouts.some((r) => r.node === e.a || r.node === e.b)).toBe(false);
    expect(C.stats.mainFrac).toBeGreaterThanOrEqual(.97); expect(C.stats.mainFrac).toBeGreaterThanOrEqual(C.stats.mainFracBefore - .01);
    const adj = N.map(() => []); E.forEach((e) => { adj[e.a].push(e.b); adj[e.b].push(e.a); }); const seen = new Set([0]), st = [0]; while (st.length) { const u = st.pop(); for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); st.push(v); } } expect(seen.size).toBe(N.length);
  });
  it('determinista', () => { const w2 = generateWorld(seed, 'davion'); expect(JSON.stringify([w2.stats, w2.castle.stats, w2.castle.ph, E.length])).toBe(JSON.stringify([w.stats, C.stats, C.ph, E.length])); });
});
