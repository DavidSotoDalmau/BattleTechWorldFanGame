import { describe, it, expect } from 'vitest';
import { rayObb, insideObb, buildingHp, distToObb, blastDamage, rayTerrain, collapseLevel, smooth } from '../src/play/combat.js';

const B = (o = {}) => ({ position: { x: 0, y: 0, z: 0 }, rotation: 0, dimensions: { width: 10, height: 20, depth: 8 }, ...o });
describe('combate puro', () => {
  it('rayo contra caja orientada: acierta, falla y respeta la rotacion', () => {
    const d = { x: 0, y: 0, z: 1 }; expect(rayObb({ x: 0, y: 5, z: -30 }, d, B())).toBeCloseTo(26, 3); expect(rayObb({ x: 20, y: 5, z: -30 }, d, B())).toBeNull(); expect(rayObb({ x: 0, y: 25, z: -30 }, d, B())).toBeNull();
    const r = B({ rotation: Math.PI / 2 }); /* gira 90 grados: ahora es 8 de ancho en x y 10 en z */ expect(rayObb({ x: 0, y: 5, z: -30 }, d, r)).toBeCloseTo(25, 3); expect(rayObb({ x: 4.5, y: 5, z: -30 }, d, r)).toBeNull();
    expect(rayObb({ x: 0, y: 5, z: -30 }, d, B(), 10)).toBeNull(); /* maxT corto: no llega */ expect(rayObb({ x: 0, y: 5, z: 0 }, d, B())).toBe(0); /* dentro */
  });
  it('dentro de la caja, vida y distancia', () => {
    expect(insideObb({ x: 0, y: 5, z: 0 }, B())).toBe(true); expect(insideObb({ x: 6, y: 5, z: 0 }, B())).toBe(false); expect(insideObb({ x: 6, y: 5, z: 0 }, B(), 1.5)).toBe(true);
    expect(buildingHp(B())).toBeGreaterThanOrEqual(600); expect(buildingHp(B({ dimensions: { width: 100, height: 200, depth: 100 } }))).toBe(6500); expect(buildingHp(B({ dimensions: { width: 20, height: 30, depth: 20 } }))).toBeGreaterThan(buildingHp(B()));
    expect(distToObb({ x: 5, y: 0, z: 0 }, B())).toBe(0); expect(distToObb({ x: 15, y: 0, z: 0 }, B())).toBeCloseTo(10, 5);
  });
  it('explosion: maxima cerca, cero fuera del radio y monotona', () => {
    const b = B(), a = blastDamage({ x: 5.5, y: 3, z: 0 }, b, 14, 350), c = blastDamage({ x: 12, y: 3, z: 0 }, b, 14, 350); expect(a).toBeGreaterThan(c); expect(c).toBeGreaterThan(0); expect(blastDamage({ x: 30, y: 3, z: 0 }, b, 14, 350)).toBe(0); expect(blastDamage({ x: 0, y: 3, z: 0 }, b, 14, 350)).toBe(350);
  });
  it('rayo contra el terreno y curva de colapso', () => {
    const g = (x) => (x > 50 ? 10 : 0); const t = rayTerrain(g, { x: 0, y: 20, z: 0 }, { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 }, 500); expect(t).toBeGreaterThan(0); expect(t).toBeLessThan(40);
    expect(rayTerrain(() => 0, { x: 0, y: 5, z: 0 }, { x: 1, y: 0, z: 0 }, 100)).toBeNull(); expect(rayTerrain(() => 0, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, 100)).toBe(0);
    expect(collapseLevel(30, 0)).toBe(30); expect(collapseLevel(30, 1)).toBeCloseTo(1.8, 5); expect(collapseLevel(30, .5)).toBeLessThan(30); expect(smooth(2)).toBe(1);
  });
});
