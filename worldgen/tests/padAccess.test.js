import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';

for (const f of Object.keys(FACTIONS)) describe('acceso al espaciopuerto y vallas ' + f, () => {
  const w = generateWorld(11, f), pad = w.buildings.find((b) => b.archetype === 'landing_pad');
  it('hay acceso que arranca en la puerta y acaba en la calzada', () => {
    expect(w.padAccess.length).toBe(1); const A = w.padAccess[0], c = Math.cos(pad.rotation), s = Math.sin(pad.rotation), fz = pad.dimensions.depth / 2 + 2;
    expect(Math.hypot(A.pts[0][0] - (pad.position.x + s * fz), A.pts[0][1] - (pad.position.z + c * fz))).toBeLessThan(.5);
    const e = A.pts[A.pts.length - 1], sd = w.roads._sdf.at(e[0], e[1]); expect(sd).toBeLessThan(1.5);
  });
  it('el acceso no atraviesa edificios', () => {
    for (const [x, z] of w.padAccess[0].pts) for (const b of w.buildings) { if (b === pad) continue; const dx = x - b.position.x, dz = z - b.position.z, c = Math.cos(b.rotation), s = Math.sin(b.rotation), lx = dx * c - dz * s, lz = dx * s + dz * c; expect(Math.abs(lx) < b.dimensions.width / 2 && Math.abs(lz) < b.dimensions.depth / 2).toBe(false); }
  });
  it('vallas de madera solo en casas jp/cn', () => {
    const fe = w.props.filter((p) => p.type === 'fence'); if (f === 'kurita') expect(fe.length).toBeGreaterThan(0);
    for (const p of fe) expect(!!p.wood && !!p.hedge).toBe(false); if (f !== 'kurita' && f !== 'liao') expect(fe.some((p) => p.wood)).toBe(false);
  });
});
