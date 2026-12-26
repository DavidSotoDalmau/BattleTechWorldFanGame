import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { planInterior } from '../src/interior/decorate.js';
import { validatePlan } from '../src/interior/validate.js';
import { shopUnits } from '../src/interior/units.js';
import { padMetrics, PAD_CLASS, LEOPARD } from '../src/padLayout.js';

describe('Pulido 69: interiores de tiendas y locales', () => {
  for (const [f, s] of [['steiner', 7], ['kurita', 3]]) it(`${f}:${s} cada local de hilera tiene interior valido y de su tipo`, () => {
    const w = generateWorld(s, f, { airfield: false }), U = shopUnits(w); expect(U.length).toBeGreaterThan(20);
    for (const u of U) { const p = planInterior(w, u); expect(p.enterable, u.id).toBe(true); expect(validatePlan(p), u.id).toEqual([]); const r = p.floor(0).rooms[0]; expect(r.kind, u.id).toBe(u.unit.M); }
  }, 300000);
  it('clase de nave por tamano de ciudad: la diagonal cabe y el anillo crece con la ciudad', () => {
    let prev = 0; for (const k of ['small', 'medium', 'large', 'metropolis']) { const c = PAD_CLASS[k], m = padMetrics(c.w, c.d, [LEOPARD.cvLen * c.ring / 55, LEOPARD.cvWid * c.ring / 55], c.ring); expect(m.circles, k).toBe(2); expect(m.fits, k).toBe(true); expect(m.objGap, k).toBeGreaterThanOrEqual(13); expect(c.ring).toBeGreaterThan(prev); prev = c.ring; }
    expect(PAD_CLASS.metropolis.ship).toBe('Behemoth'); expect(PAD_CLASS.large.ring).toBe(55);
  });
});
