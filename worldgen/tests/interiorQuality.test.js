/* Pulido 88: revestimientos de pared, cortinas y menaje (geometria; sin WebGL). */
import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { planInterior } from '../src/interior/decorate.js';
import { buildStorey, makeMaterials } from '../src/interior/mesh.js';
import { CAT } from '../src/interior/catalog.js';
describe('calidad de interiores (Pulido 88)', () => {
  it('papel pintado y zocalo panelado en estancias de estar; no en tatami; presupuesto de vertices acotado', () => {
    const out = {}; for (const f of ['davion', 'steiner', 'kurita']) { const w = generateWorld(7, f, { airfield: false, citySize: 'small' }); const kinds = {}; let n = 0, maxV = 0;
      for (const b of w.buildings) { let plan; try { plan = planInterior(w, b); } catch (e) { continue; } if (!plan || !plan.enterable || n >= 14) continue; n++;
        const st = buildStorey(plan, 0, makeMaterials({}), {}); let v = 0; st.group.traverse((o) => { if (o.geometry && o.geometry.attributes.aKind) { const a = o.geometry.attributes.aKind.array; v += a.length; for (const k of a) kinds[k] = (kinds[k] || 0) + 1; } }); maxV = Math.max(maxV, v); st.dispose?.(); }
      out[f] = { kinds, maxV }; }
    expect((out.davion.kinds[7] || 0) + (out.steiner.kinds[7] || 0)).toBeGreaterThan(0); expect((out.davion.kinds[8] || 0) + (out.steiner.kinds[8] || 0)).toBeGreaterThan(0);
    expect(out.kurita.kinds[7] || 0).toBe(0); expect(out.kurita.kinds[8] || 0).toBe(0);
    for (const f in out) expect(out[f].maxV).toBeLessThan(900000);
  }, 120000);
  it('las mesas llevan menaje (platos, vasos, florero) sin salirse del tablero', () => {
    for (const k of ['table', 'table_long', 'table_round']) { const o = CAT[k]({}); expect(o.P.length).toBeGreaterThan(14); for (const [t, x, y, z, sx, sy, sz] of o.P) { if (y >= .77 - 1e-9) { expect(Math.abs(x)).toBeLessThan(o.w / 2); expect(Math.abs(z)).toBeLessThan(o.d / 2); } } }
  });
});
