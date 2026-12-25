import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { createTraffic, sigPhase } from '../src/traffic.js';
import { createShopperSim } from '../src/shoppers.js';
import { mallLayout, shopRowLayout, shopVenues } from '../src/mallGeo.js';

for (const f of ['kurita', 'marik', 'davion']) describe('distrito comercial ' + f, () => {
  const w = generateWorld(11, f), com = w.buildings.filter((b) => b.district === 'commercial');
  it('hay centros comerciales y tiendas en el distrito comercial', () => { expect(com.filter((b) => b.archetype === 'shop_row').length).toBeGreaterThan(5); expect(w.buildings.filter((b) => b.archetype === 'shopping_mall').length).toBeGreaterThan(0); });
  it('el diseno de tiendas es determinista y cabe en la parcela', () => { for (const b of w.buildings.filter((q) => q.archetype === 'shopping_mall' || q.archetype === 'shop_row')) { const L = b.archetype === 'shop_row' ? shopRowLayout(b) : mallLayout(b), L2 = b.archetype === 'shop_row' ? shopRowLayout(b) : mallLayout(b); expect(JSON.stringify(L2)).toBe(JSON.stringify(L).replace(/x/g, 'x'));
      for (const v of shopVenues(b)) { expect(Math.abs(v.x)).toBeLessThanOrEqual(b.dimensions.width / 2); expect(v.z).toBeLessThanOrEqual(b.dimensions.depth / 2 + 8); } } });
  it('farolas comerciales: mas densas y fuera de edificios', () => { const cl = w.props.filter((p) => p.type === 'lamp' && p.commercial); expect(cl.length).toBeGreaterThan(30);
    for (const p of cl) for (const b of w.buildings) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = p.x - b.position.x, dz = p.z - b.position.z; if (Math.hypot(dx, dz) > 80) continue; const lx = dx * c - dz * s, lz = dx * s + dz * c; expect(Math.abs(lx) < b.dimensions.width / 2 + .5 && Math.abs(lz) < b.dimensions.depth / 2 + .5).toBe(false); } });
  it('compradores: cantidad, determinismo, aceras y pasos con semaforo', () => {
    const mk = () => { const t = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics: [], nCars: 40, nPeds: 5 }); return { t, s: createShopperSim(w, t) }; };
    const A = mk(), B = mk(); expect(A.s.people.length).toBeGreaterThanOrEqual(120); expect(A.s.people.length).toBeLessThanOrEqual(200);
    const prev = A.s.groups.map((g) => g.mode); let crossings = 0, ins = 0, outs = 0; const sdf = w.roads._sdf;
    for (let i = 0; i < 2400; i++) { const T = i * .05; A.t.stepCars(.05, T); A.s.step(.05, T); B.t.stepCars(.05, T); B.s.step(.05, T);
      A.s.groups.forEach((g, k) => { if (prev[k] === 'wait' && g.mode === 'cross') { const n = g.dir > 0 ? g.e.b : g.e.a; expect(A.t.sig.at(T, n, g.e).state).toBe(0); /* Pulido 58: fase de su rama en el plan del nudo */ crossings++; } if (prev[k] !== 'in' && g.mode === 'in') ins++; if (prev[k] === 'inside' && g.mode === 'out') outs++;
        if (g.mode === 'walk' && g.vis) expect(sdf.at(g.x, g.z)).toBeGreaterThan(-.8); prev[k] = g.mode; }); }
    expect(crossings).toBeGreaterThan(0); expect(ins).toBeGreaterThan(0); expect(outs).toBeGreaterThan(0);
    expect(JSON.stringify(A.s.groups.map((g) => [g.x.toFixed(3), g.z.toFixed(3), g.mode]))).toBe(JSON.stringify(B.s.groups.map((g) => [g.x.toFixed(3), g.z.toFixed(3), g.mode]))); }, 120000);
});
