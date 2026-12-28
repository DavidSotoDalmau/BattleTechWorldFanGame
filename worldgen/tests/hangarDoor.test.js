/* Pulido 90: el patio de la puerta de hangares/almacenes/fabricas ya no flota cuando el terreno queda mas bajo */
import { describe, it, expect } from 'vitest';
import { buildParts, indRamp } from '../src/buildingGeo.js';
import { FACTIONS } from '../src/factions.js';

const bb = (drop, arch = 'hangar') => ({ archetype: arch, seed: 5, dimensions: { width: 40, depth: 30, height: 14 }, rotation: 0, position: { x: 0, y: 0, z: 0 }, door: { side: 0, drop } });
const box = (parts) => { let y0 = 1e9, z1 = -1e9; for (const p of parts) { p.geo.computeBoundingBox(); const q = p.geo.boundingBox; y0 = Math.min(y0, q.min.y); z1 = Math.max(z1, q.max.z); } return { y0, z1 }; };

describe('puerta de hangar con desnivel', () => {
  for (const arch of ['hangar', 'warehouse', 'factory']) it(`${arch}: con ${4} m de desnivel hay macizo y rampa hasta el suelo`, () => {
    const F = FACTIONS.davion, flat = box(buildParts(bb(0, arch), F.palette, F)), low = box(buildParts(bb(4, arch), F.palette, F)), R = indRamp(4);
    expect(low.y0).toBeLessThanOrEqual(-4); expect(flat.y0).toBeGreaterThan(-1);
    expect(low.z1).toBeGreaterThanOrEqual(15 + 5.8 + R.L - .01);
  });
  it('rampa acotada', () => { expect(indRamp(.3).n).toBeGreaterThanOrEqual(2); expect(indRamp(6).n).toBeLessThanOrEqual(26); expect(indRamp(6).L).toBeLessThan(25); });
});

describe('azotea apta para helipuerto (Pulido 90)', () => {
  it('un hangar con cubierta en arco no admite caseta/helipuerto, una nave plana si', async () => {
    const { roofOk } = await import('../src/play/roofPad.js'), F = FACTIONS.davion;
    const mk = (arch) => ({ archetype: arch, seed: 5, dimensions: { width: 40, depth: 30, height: 14 }, rotation: 0, position: { x: 0, y: 0, z: 0 }, door: { side: 0, drop: 0 } });
    expect(roofOk(mk('hangar'), F)).toBe(false); expect(roofOk(mk('factory'), F)).toBe(true);
  });
});
