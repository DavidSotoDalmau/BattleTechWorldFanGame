import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { buildParts } from '../src/buildingGeo.js';

const HW = ['hangar', 'warehouse'];
describe('espaciopuerto con hangares/almacenes cerca', () => {
  for (const f of Object.keys(FACTIONS)) for (const s of [11, 12]) it(`${f} semilla ${s}: >=4 hangares/almacenes a < radio + 185 m`, () => {
    const w = generateWorld(s, f), p = w.landmarks.find((l) => l.archetype === 'landing_pad');
    const n = w.buildings.filter((b) => !b.landmark && HW.includes(b.archetype) && Math.hypot(b.position.x - p.x, b.position.z - p.z) < p.radius + 185).length; /* Pulido 53: 250 m con radio 130 => radio + 185 (el anillo de hangares va a radio + 55..175, los mas cercanos primero) */
    expect(n).toBeGreaterThanOrEqual(4);
  });
});
describe('sin ventanas en techos', () => {
  it('ninguna parte win/glass tiene caras horizontales hacia arriba', () => {
    const pal = { wall: ['#6e6a62', '#d9cfba'], roof: ['#2a2630'] };
    for (const arc of ['fut_apartment', 'cn_tower_block', 'modern_residential', 'jp_apartment', 'euro_block', 'corp_tower', 'glass_tower']) for (const h of [20, 60, 150]) for (const seed of [1, 2, 3]) {
      const parts = buildParts({ archetype: arc, seed, dimensions: { width: 30, height: h, depth: 28 }, door: { side: 0, drop: 0 } }, pal, {});
      for (const p of parts) if (p.kind === 'win' || p.kind === 'glass') { const n = p.geo.attributes.normal; for (let i = 0; i < n.count; i++) expect(n.getY(i)).toBeLessThan(.5); }
    }
  });
});
