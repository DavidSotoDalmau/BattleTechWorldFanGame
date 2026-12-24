/* Pulido 46 · Nucleo imperial de Kurita: palacio/recinto en el core, avenida ceremonial recta hasta la plaza del torii y distrito de gobierno denso */
import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { coreMetrics } from '../scripts/kuritaCoreMetrics.mjs';
import { measure } from '../scripts/driveMetrics.mjs';

const sig = (w) => JSON.stringify([w.stats, w.buildings.map((b) => [b.archetype, b.position.x.toFixed(2), b.position.z.toFixed(2), b.dimensions.height]), w.roads.edges.map((e) => [e.kind, e.width, e.length.toFixed(2)]), w.landmarks.map((l) => [l.key, l.x.toFixed(1), l.z.toFixed(1)])]);

for (const seed of [11, 12]) describe('nucleo imperial de Kurita, semilla ' + seed, () => {
  const w = generateWorld(seed, 'kurita'), C = w.landmarks.find((l) => l.archetype === 'jp_palace_compound'), P = w.landmarks.find((l) => l.archetype === 'jp_plaza'), N = w.roads.nodes;
  it('hay recinto imperial en el core (distrito de gobierno) y plaza del torii al final del eje', () => {
    expect(C).toBeDefined(); expect(C.key).toBe('imperial_compound'); expect(C.radius).toBeGreaterThanOrEqual(50); expect(Math.hypot(C.x - w.core.x, C.z - w.core.z)).toBeLessThan(100);
    expect(w.districts[w.districtAt(C.x, C.z)].type).toBe('government'); expect(P).toBeDefined(); const d = Math.hypot(P.x - C.x, P.z - C.z); expect(d).toBeGreaterThan(150); expect(d).toBeLessThan(330);
    expect(w.buildings.some((b) => b.landmark && b.archetype === 'jp_palace_compound')).toBe(true); expect(w.zones.some((z) => z.solid && Math.hypot(z.x - C.x, z.z - C.z) < 1)).toBe(true);
  });
  it('el recinto esta libre de calles (solo la entrada por la avenida, fuera del radio)', () => {
    for (const e of w.roads.edges) { const A = N[e.a], B = N[e.b]; for (let t = 0; t <= 1; t += .04) expect(Math.hypot(A.x + (B.x - A.x) * t - C.x, A.z + (B.z - A.z) * t - C.z)).toBeGreaterThan(C.radius - 1); }
    for (let a = 0; a < 6.28; a += .2) for (const r of [10, 25, 40]) expect(w.roadMask.at(C.x + Math.cos(a) * r, C.z + Math.sin(a) * r)).toBe(0);
    const av = w.roads.edges.filter((e) => e.kind === 'imperial'); const near = av.some((e) => [N[e.a], N[e.b]].some((p) => Math.hypot(p.x - C.x, p.z - C.z) < C.radius + 14)); expect(near).toBe(true); /* la avenida llega hasta la puerta */
  });
  it('avenida ceremonial recta de 22 m alineada con la puerta del recinto', () => {
    const av = w.roads.edges.filter((e) => e.kind === 'imperial'), ax = w.identity.axis; expect(av.length).toBeGreaterThanOrEqual(2); expect(av.reduce((a, e) => a + e.length, 0)).toBeGreaterThan(80);
    for (const e of av) { expect(e.width).toBeGreaterThanOrEqual(18); expect(e.width).toBeLessThanOrEqual(24); for (const p of [N[e.a], N[e.b]]) expect(Math.abs(-(p.x - ax.ox) * ax.dz + (p.z - ax.oz) * ax.dx)).toBeLessThan(1.5); }
    expect(Math.abs(Math.sin(C.rot) * ax.dz - Math.cos(C.rot) * ax.dx)).toBeLessThan(.05); /* la puerta (+z local) mira hacia el eje */
    expect(w.props.filter((p) => p.type === 'lamp' && p.red).length).toBeGreaterThanOrEqual(2); expect(w.buildings.some((b) => b.archetype === 'torii' && b.landmark && Math.hypot(b.position.x - C.x, b.position.z - C.z) > 60)).toBe(true);
  });
  it('el nucleo ya no es un disco vacio: cobertura, edificios y sin huecos > 60 m', () => {
    const m = coreMetrics(w); expect(m.nB).toBeGreaterThanOrEqual(30); expect(m.coverFlat).toBeGreaterThanOrEqual(40); expect(m.holes60).toBe(0);
    expect(w.buildings.filter((b) => b.archetype === 'jp_ministry').length).toBeGreaterThanOrEqual(4); expect(w.buildings.some((b) => b.archetype === 'corp_tower' && b.district === 'government')).toBe(true);
  });
  it('el terreno del nucleo se funde con el entorno (sin muro de ladera ni anillos) y no hay agua en el recinto', () => {
    let maxS = 0; for (let a = 0; a < 6.28; a += .1) for (let r = 0; r <= 110; r += 10) { const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; maxS = Math.max(maxS, w.terrain.slopeAt(x, z)); expect(Number.isFinite(w.terrain.heightAt(x, z))).toBe(true); if (r <= C.radius) expect(w.terrain.heightAt(x, z)).toBeGreaterThan(1.5); }
    expect(maxS).toBeLessThan(.3);
  });
  it('edificios: finitos, fuera de calzada/agua/espaciopuerto/recinto y sin solapes', () => {
    const pad = w.landmarks.find((l) => l.archetype === 'landing_pad');
    for (const b of w.buildings) { for (const v of [b.position.x, b.position.y, b.position.z, b.rotation, b.dimensions.width, b.dimensions.height, b.dimensions.depth]) expect(Number.isFinite(v)).toBe(true);
      if (b.landmark || b.archetype === 'torii' || b.archetype === 'terrace_wall') continue; expect(w.roadMask.at(b.position.x, b.position.z)).toBe(0); expect(w.terrain.heightAt(b.position.x, b.position.z)).toBeGreaterThan(1.2);
      expect(Math.hypot(b.position.x - pad.x, b.position.z - pad.z)).toBeGreaterThan(pad.radius); expect(Math.hypot(b.position.x - C.x, b.position.z - C.z)).toBeGreaterThan(C.radius); }
  });
});

describe('determinismo y trafico del nucleo imperial', () => {
  it('misma semilla = mismo mundo (edificios, calles, hitos) y sin NaN en la red viaria', () => {
    const a = generateWorld(13, 'kurita'), b = generateWorld(13, 'kurita'); expect(sig(a)).toBe(sig(b)); for (const n of a.roads.nodes) { expect(Number.isFinite(n.x)).toBe(true); expect(Number.isFinite(n.z)).toBe(true); expect(Number.isFinite(n.y)).toBe(true); }
    for (const e of a.roads.edges) expect(Number.isFinite(e.length)).toBe(true);
  });
  it('red conexa y coches en marcha >= 25 % sin solapes ni saltos de rumbo', () => {
    const w = generateWorld(11, 'kurita'), N = w.roads.nodes, par = N.map((_, i) => i), f = (i) => (par[i] === i ? i : (par[i] = f(par[i]))); w.roads.edges.forEach((e) => { par[f(e.a)] = f(e.b); }); expect(new Set(N.map((_, i) => f(i))).size).toBe(1);
    const m = measure('kurita', 11, 40); expect(m.movPct).toBeGreaterThanOrEqual(25); expect(m.overlap).toBe(0); expect(m.jump).toBe(0);
  }, 120000);
});
