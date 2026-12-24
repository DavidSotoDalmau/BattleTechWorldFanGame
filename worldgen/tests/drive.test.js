import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
import { FACTIONS } from '../src/factions.js';
import { measure } from '../scripts/driveMetrics.mjs';

/* Pulido 40: lado de conduccion por faccion. kurita y davion por la izquierda; steiner, marik y liao por la derecha. */
const EXPECT = { kurita: 'left', davion: 'left', steiner: 'right', marik: 'right', liao: 'right' };

describe('conduccion por faccion', () => {
  it('cada perfil declara drive y el mundo lo expone (driveSide +1 derecha / -1 izquierda)', () => {
    for (const [f, d] of Object.entries(EXPECT)) { expect(FACTIONS[f].drive).toBe(d); const w = generateWorld(11, f); expect(w.drive).toBe(d); expect(w.driveSide).toBe(d === 'right' ? 1 : -1); }
  }, 120000);
  it('los semaforos quedan del lado del carril de aproximacion', () => {
    for (const f of ['davion', 'steiner']) { const w = generateWorld(12, f), LS = w.drive === 'left' ? 1 : -1; let n = 0, ok = 0;
      for (const p of w.props.filter((q) => q.type === 'signal')) { const N = w.roads.nodes[p.n], nx = -Math.sin(p.rot), nz = -Math.cos(p.rot); /* (nx,nz) = lateral del poste = LS*(-uz,ux), con u el rumbo del tramo que sale del nodo */
        const ux = LS * nz, uz = -LS * nx; n++; if ((p.x - N.x) * ux + (p.z - N.z) * uz > 0) ok++; }
      expect(n).toBeGreaterThan(0); expect(ok / n).toBeGreaterThan(.99); }
  }, 120000);
  for (const f of Object.keys(EXPECT)) for (const seed of [11, 12]) {
    it(`${f} semilla ${seed}: lado de circulacion, sentido del anillo y metricas de trafico`, () => {
      const m = measure(f, seed, 90);
      expect(m.drive).toBe(EXPECT[f]);
      if (m.drv > 200) expect(m.okSide / m.drv).toBeGreaterThanOrEqual(.95);
      if (m.ringN > 20) expect(m.ringOk / m.ringN).toBeGreaterThanOrEqual(.95);
      expect(m.movPct).toBeGreaterThanOrEqual(25);
      expect(m.overlap).toBe(0); expect(m.parkOv).toBe(0); expect(m.jump).toBe(0);
    }, 180000);
  }
});
