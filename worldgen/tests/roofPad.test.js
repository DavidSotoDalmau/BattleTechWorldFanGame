/* Pulido 86: la caseta/helipuerto de azotea se asienta en la azotea REAL (no en la esquina de la huella). */
import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { FACTIONS } from '../src/factions.js';
import { roofRect, roofOk, makeRoofPad } from '../src/play/roofPad.js';
const OK = new Set(['glass_tower', 'modern_residential', 'research_center', 'university', 'shopping_mall', 'terminal', 'warehouse', 'factory', 'hangar']);
describe('azoteas con helipuerto', () => {
  it('la caseta y la plataforma caen dentro del tejado medido', () => {
    let n = 0, cut = 0;
    for (const f of ['davion', 'marik']) { const w = generateWorld(11, f, { airfield: false }), F = FACTIONS[f];
      for (const b of w.buildings) { if (!OK.has(b.archetype) || b.dimensions.height < 14 || Math.min(b.dimensions.width, b.dimensions.depth) < 19 || !roofOk(b, F)) continue;
        const r = roofRect(b, F), m = makeRoofPad(b, { F }), d = m.data; n++; if (r.W < b.dimensions.width - 1) cut++;
        expect(d.hut.x + d.hut.hx).toBeLessThanOrEqual(r.W / 2 + 1e-6); expect(d.hut.z + d.hut.hz).toBeLessThanOrEqual(r.D / 2 + 1e-6); expect(d.padR).toBeLessThanOrEqual(8.2 + 1e-6); expect(d.padR).toBeLessThanOrEqual(Math.min(r.W, r.D) / 2); }
    }
    expect(n).toBeGreaterThan(20); expect(cut).toBeGreaterThan(0);
  }, 120000);
});
