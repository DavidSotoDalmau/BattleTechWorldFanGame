import { describe, it, expect } from 'vitest';
import { resolveCars, circles, CAR_R } from '../src/play/carCollide.js';

describe('colisiones coche-coche', () => {
  it('sin contacto no pasa nada', () => { const a = { x: 0, z: 0, hd: 0, v: 20 }, r = resolveCars(a, [{ x: 30, z: 0, hd: 0, v: 0, fixed: true }]); expect(r.hit).toBe(0); expect(a.v).toBe(20); });
  it('choque frontal contra un coche fijo: se separa, rebota y frena', () => {
    const a = { x: 0, z: 0, hd: 0, v: 18 }, o = { x: 0, z: 3.6, hd: Math.PI, v: 0, fixed: true }; const r = resolveCars(a, [o]);
    expect(r.hit).toBeGreaterThan(15); expect(a.v).toBeLessThan(0); expect(Math.abs(a.v)).toBeLessThan(18 * .4);
    const ca = circles(a.x, a.z, a.hd), co = circles(o.x, o.z, o.hd); for (const p of ca) for (const q of co) expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThanOrEqual(CAR_R * 2 - 1e-6 - .05);
  });
  it('contra un coche jugable le transmite velocidad y lo mueve', () => {
    const a = { x: 0, z: 0, hd: 0, v: 20 }, o = { st: { x: 0, z: 4, hd: 0, v: 0 }, mass: 1.2 }; const z0 = o.st.z; resolveCars(a, [o]);
    expect(o.st.v).toBeGreaterThan(5); expect(a.v).toBeLessThan(20); expect(a.v).toBeGreaterThan(0); expect(o.st.z).toBeGreaterThan(z0);
  });
  it('un roce lateral descentrado gira el coche pero conserva la mayor parte de la marcha', () => {
    const a = { x: 0, z: 0, hd: 0, v: 15 }, o = { x: 1.9, z: 2.5, hd: 0, v: 0, fixed: true }; const r = resolveCars(a, [o]); expect(r.who).toHaveLength(1); expect(a.v).toBeGreaterThan(5); expect(Math.abs(a.hd)).toBeGreaterThan(0);
  });
  it('no hay choque si se alejan', () => { const a = { x: 0, z: 0, hd: 0, v: -10 }, o = { x: 0, z: 3.5, hd: 0, v: 0, fixed: true }; const r = resolveCars(a, [o]); expect(a.v).toBe(-10); expect(r.hit).toBe(0); });
});
