/* Pulido 93: ordenacion de las tiendas: mostrador con caja, hueco de servicio y dependiente detras, hileras de estanterias */
import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { planInterior } from '../src/interior/decorate.js';
import { validatePlan } from '../src/interior/validate.js';

const SK = new Set(['shop', 'sales', 'shop_grocery', 'shop_clothes', 'shop_tech', 'shop_pharmacy', 'shop_bakery', 'shop_flower', 'shop_books', 'shop_hardware']);
describe('tiendas ordenadas', () => {
  for (const [fac, sd] of [['davion', 7], ['kurita', 11]]) it(`${fac}:${sd} cada tienda tiene mostrador con caja, dependiente alcanzable detras y entrada libre`, () => {
    const w = generateWorld(sd, fac, { citySize: 'medium', airfield: false, sea: false }); let n = 0, rows = 0;
    for (const b of w.buildings) { const p = planInterior(w, b); if (!p || !p.enterable) continue; expect(validatePlan(p) || []).toEqual([]);
      for (let k = 0; k < p.nFloors; k++) { const f = p.floor(k); for (const r of f.rooms) { if (!SK.has(r.kind)) continue; n++;
        const sh = (f.shops || []).find((q) => q.room === r.id); expect(sh, `${b.archetype} ${r.id} sin mostrador`).toBeTruthy();
        const c = f.furniture.find((q) => q.id === sh.counter); expect(c.type).toBe('counter'); expect(c.tags).toContain('register');
        const q = r.inner; expect(sh.clerk.x).toBeGreaterThan(q.x0); expect(sh.clerk.x).toBeLessThan(q.x1); expect(sh.clerk.z).toBeGreaterThan(q.z0); expect(sh.clerk.z).toBeLessThan(q.z1);
        for (const it of f.furniture) if (it.room === r.id && it.solid && it.id !== sh.counter) { const hit = sh.clerk.x > it.box.x0 - .2 && sh.clerk.x < it.box.x1 + .2 && sh.clerk.z > it.box.z0 - .2 && sh.clerk.z < it.box.z1 + .2; expect(hit, `${b.archetype}: el dependiente choca con ${it.type}`).toBe(false); }
        const d = Math.hypot(sh.front.x - sh.clerk.x, sh.front.z - sh.clerk.z); expect(d).toBeGreaterThan(1.2); expect(d).toBeLessThan(2.6);
        rows += f.furniture.filter((it) => it.room === r.id && it.shopRow).length; } } }
    expect(n).toBeGreaterThan(20); expect(rows).toBeGreaterThan(10);
  }, 240000);
});
