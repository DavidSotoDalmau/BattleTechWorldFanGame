import { describe, it, expect } from 'vitest';
import { buildCarModel, CAR_MODEL_COUNT, CAR_WEIGHTS, CAR_PALETTE, hash32, pickCarModel, pickCarColor } from '../src/carModels.js';

/* Modelos de coche: dimensiones, ruedas, faros y reparto determinista (sin navegador) */
describe('modelos de coche', () => {
  it('hay al menos 8 modelos y los pesos suman 100', () => { expect(CAR_MODEL_COUNT).toBeGreaterThanOrEqual(8); expect(CAR_WEIGHTS.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 6); expect(CAR_PALETTE.length).toBe(14); });
  for (let i = 0; i < CAR_MODEL_COUNT; i++) {
    const m = buildCarModel(i);
    it(`${m.id}: caja, triangulos, ruedas y faros`, () => {
      const b = m.geo.boundingBox, L = b.max.z - b.min.z, W = b.max.x - b.min.x, tri = m.geo.attributes.position.count / 3;
      expect(L).toBeGreaterThan(m.L - .1); expect(L).toBeLessThan(m.L + .3); expect(L).toBeLessThanOrEqual(5.15); /* cabe en la cola de traffic.js (hueco 4,2 m entre centros) */
      expect(W).toBeLessThan(m.W + .2); expect(W).toBeGreaterThan(m.W - .1);
      expect(b.max.y).toBeGreaterThan(m.H - .1); expect(b.max.y).toBeLessThan(m.H + .15);
      expect(Math.abs((b.max.z + b.min.z) / 2)).toBeLessThan(.15); /* centrado en el eje */
      expect(Math.abs(b.max.x + b.min.x)).toBeLessThan(.02); /* simetrico */
      expect(b.min.y).toBeGreaterThanOrEqual(-.06); expect(b.min.y).toBeLessThanOrEqual(0); /* ruedas apoyadas */
      expect(tri).toBeGreaterThan(300); expect(tri).toBeLessThan(6000);
      const w = m.wheel; expect(w.track / 2 + w.w / 2).toBeLessThanOrEqual(m.W / 2); /* neumaticos dentro de la caja */
      for (const z of w.axles) expect(Math.abs(z) + w.r).toBeLessThan(L / 2);
      const lg = m.lights; expect(lg.hz).toBeGreaterThan(b.max.z - .2); expect(lg.hz).toBeLessThan(b.max.z + .1); expect(lg.tz).toBeLessThan(b.min.z + .2); expect(lg.tz).toBeGreaterThan(b.min.z - .1);
      expect(lg.hx).toBeLessThan(m.W / 2); expect(lg.tx).toBeLessThan(m.W / 2); expect(lg.hy).toBeLessThan(b.max.y);
      expect(m.geo.attributes.color).toBeTruthy();
    });
  }
  it('variedad real: alturas y largos distintos; el deportivo tiene llantas mayores y es el mas bajo', () => {
    const ms = Array.from({ length: CAR_MODEL_COUNT }, (_, i) => buildCarModel(i)), hs = ms.map((m) => m.geo.boundingBox.max.y);
    expect(new Set(ms.map((m) => m.L)).size).toBeGreaterThanOrEqual(6); expect(Math.min(...hs)).toBe(ms.find((m) => m.id === 'coupe').geo.boundingBox.max.y); expect(ms.find((m) => m.id === 'coupe').wheel.big).toBe(true);
    expect(ms.find((m) => m.id === 'suv').H).toBeGreaterThan(ms.find((m) => m.id === 'sedan').H + .2);
  });
  it('reparto determinista con los pesos', () => {
    const N = 20000, cnt = new Array(CAR_MODEL_COUNT).fill(0), cnt2 = new Array(CAR_MODEL_COUNT).fill(0);
    for (let i = 0; i < N; i++) { cnt[pickCarModel(hash32(i, i % 8, 77))]++; cnt2[pickCarModel(hash32(i, i % 8, 77))]++; }
    expect(cnt).toEqual(cnt2);
    cnt.forEach((c, m) => expect(Math.abs(c / N * 100 - CAR_WEIGHTS[m])).toBeLessThan(1.2));
    const fam = (cnt[0] + cnt[1]) / N; expect(fam).toBeGreaterThan(.48);
  });
  it('colores: dentro de la paleta, flota para furgones y variedad', () => {
    const used = new Set(); for (let i = 0; i < 3000; i++) { const h = hash32(i, i % 8, 77), m = pickCarModel(h), c = pickCarColor(m, i % 8, h); expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(14); used.add(c); }
    expect(used.size).toBe(14);
  });
});
