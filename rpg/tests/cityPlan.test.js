import { describe, it, expect } from 'vitest';
import { generateWorld } from '../../worldgen/src/world.js';
import { planCity, zoneAt, districtLevel, ZONE } from '../src/cityPlan.js';
describe('plan de toda la ciudad', () => {
  const w = generateWorld(7, 'davion', { citySize: 'medium', airfield: false, sea: false }), p = planCity(w, 7);
  it('es determinista y cubre la ciudad entera', () => {
    expect(JSON.stringify(planCity(w, 7).posts.slice(0, 5))).toBe(JSON.stringify(p.posts.slice(0, 5))); expect(p.zones.length).toBe(w.districts.length); expect(p.posts.length).toBeGreaterThan(25);
    const xs = p.posts.map((q) => q.x); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(w.terrain.size * .5); expect(p.terminals.length).toBeGreaterThan(5);
  });
  it('militar/gobierno más peligrosos que residencial y el nivel sube con la distancia', () => {
    const avg = (t) => { const z = p.zones.filter((q) => q.type === t); return z.length ? z.reduce((a, q) => a + q.level, 0) / z.length : null; };
    const low = avg('residential_low'), mil = avg('military'); if (low && mil) expect(mil).toBeGreaterThan(low + 3);
    expect(districtLevel('military', 900, 900, { x: 0, z: 0 }, 1300)).toBeGreaterThan(districtLevel('military', 0, 0, { x: 0, z: 0 }, 1300));
  });
  it('los puestos y terminales están dentro del mapa y cada zona tiene nivel 1-25', () => {
    const h = w.terrain.size / 2 + 40; for (const q of [...p.posts, ...p.terminals, ...p.vendors]) { expect(Math.abs(q.x)).toBeLessThan(h); expect(Math.abs(q.z)).toBeLessThan(h); } for (const z of p.zones) { expect(z.level).toBeGreaterThanOrEqual(1); expect(z.level).toBeLessThanOrEqual(25); }
    expect(p.vendors.length).toBeGreaterThan(0); expect(zoneAt(p, w, p.start.x, p.start.z)).toBeTruthy(); expect(ZONE.military.dens).toBeGreaterThan(ZONE.residential_low.dens);
  });
});
