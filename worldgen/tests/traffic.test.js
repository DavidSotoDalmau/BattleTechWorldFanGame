import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { createTraffic } from '../src/traffic.js';

/* Trafico: puentes en la red de coches, sentidos unicos, carriles y aparcamiento segun el perfil de calle (sin navegador) */
const run = (fac, seed, secs) => {
  const w = generateWorld(seed, fac), statics = w.props.filter((p) => p.type === 'car');
  const sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics, nCars: 180, nPeds: 0 });
  const seen = { bridge: 0, owViol: 0, drive: 0, parkBad: 0, yBad: 0, ov: 0 }; let t = 0;
  for (let i = 0; i < secs * 10; i++) { t += .1; sim.stepCars(.1, t);
    if (i % 5) continue;
    for (const c of sim.cars) { if (c.state === 'parked' && (c.e.bridge || c.e.parking === false)) seen.parkBad++;
      if (c.state === 'drive' && c.e.oneway) { seen.drive++; if (c.dir !== c.e.oneway) seen.owViol++; }
      if (c.e.bridge && c.state === 'drive') { seen.bridge++; if (c.yd == null || !(c.yd > 0.5)) seen.yBad++; } } }
  return { w, sim, seen };
};

describe('trafico', () => {
  it('incluye los puentes en la red y los coches circulan por la cubierta a su altura', () => {
    const { w, sim, seen } = run('davion', 14, 120);
    expect(sim.stats.bridgeEdges).toBeGreaterThan(0);
    expect(seen.bridge).toBeGreaterThan(0);
    expect(seen.yBad).toBe(0);
    const c = sim.cars.find((q) => q.yd != null); if (c) expect(Math.abs(c.yd - w.terrain.heightAt(c.x, c.z))).toBeGreaterThan(0);
  }, 60000);
  it('respeta sentidos unicos y aparcamiento permitido', () => {
    const { seen } = run('kurita', 11, 120);
    expect(seen.owViol).toBe(0);
    expect(seen.parkBad).toBe(0);
  }, 60000);
});
