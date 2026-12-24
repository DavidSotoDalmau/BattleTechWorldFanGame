import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { riverPresent } from '../src/terrain.js';

const ids = Object.keys(FACTIONS);
/* OBB (centro, rotacion, semiancho, semifondo) -> solape por ejes separadores */
const obb = (x, z, rot, hw, hd) => ({ x, z, tx: Math.cos(rot), tz: -Math.sin(rot), hw, hd });
const sat = (a, b) => { const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z;
  for (const q of ax.concat(bx)) { const ra = a.hw * Math.abs(q[0] * a.tx + q[1] * a.tz) + a.hd * Math.abs(q[0] * -a.tz + q[1] * a.tx), rb = b.hw * Math.abs(q[0] * b.tx + q[1] * b.tz) + b.hd * Math.abs(q[0] * -b.tz + q[1] * b.tx); if (Math.abs(dx * q[0] + dz * q[1]) > ra + rb) return false; } return true; };

describe('rio opcional', () => {
  it('auto es determinista y reparte con y sin rio', () => { let yes = 0; for (let s = 1; s <= 40; s++) { const a = riverPresent(s, FACTIONS.davion, 'auto'); expect(a).toBe(riverPresent(s, FACTIONS.davion, 'auto')); if (a) yes++; } expect(yes).toBeGreaterThan(8); expect(yes).toBeLessThan(32); });
  it('"no" quita el rio y no hay puentes', () => { for (const f of ids) { const w = generateWorld(11, f, { river: 'no' }); expect(w.terrain.hasRiver).toBe(false); expect(w.terrain.river.length).toBe(0); if (!w.terrain.lake && !w.terrain.coastX && !w.terrain.canals.length) expect(w.roads.edges.some((e) => e.bridge)).toBe(false); expect(w.buildings.length).toBeGreaterThan(100); } });
  it('"si" fuerza el rio', () => { const w = generateWorld(11, 'steiner', { river: 'si' }); expect(w.terrain.hasRiver).toBe(true); expect(w.terrain.river.length).toBeGreaterThan(10); });
  it('misma semilla, mismo rio con y sin config explicita auto', () => { const a = generateWorld(13, 'kurita'), b = generateWorld(13, 'kurita', { river: 'auto' }); expect(a.terrain.hasRiver).toBe(b.terrain.hasRiver); expect(a.buildings.length).toBe(b.buildings.length); });
});
for (const f of ['davion', 'liao', 'marik']) describe('zona agricola ' + f, () => {
  const w = generateWorld(11, f), FL = w.farmland, hard = w.zones.filter((z) => z.hard);
  it('existen granjas, campos y ganado', () => { expect(FL.farms.length).toBeGreaterThan(0); expect(FL.fields.length).toBeGreaterThan(2); expect(FL.animals.length).toBeGreaterThan(10); expect(FL.buildings.some((b) => b.archetype === 'barn')).toBe(true); });
  it('es determinista', () => { const b = generateWorld(11, f).farmland; expect(JSON.stringify(b.fields.map((q) => [q.x.toFixed(2), q.z.toFixed(2), q.crop]))).toBe(JSON.stringify(FL.fields.map((q) => [q.x.toFixed(2), q.z.toFixed(2), q.crop]))); });
  it('campos y edificios agricolas no pisan calzada, agua, edificios urbanos ni el espaciopuerto', () => {
    const urban = w.buildings.map((b) => obb(b.position.x, b.position.z, b.rotation, b.dimensions.width / 2 + 1, b.dimensions.depth / 2 + 1));
    for (const q of FL.fields) { for (const [a, b] of [[-q.hw, -q.hd], [q.hw, -q.hd], [q.hw, q.hd], [-q.hw, q.hd], [0, 0]]) { const x = q.x + a * Math.cos(q.rot) + b * Math.sin(q.rot), z = q.z - a * Math.sin(q.rot) + b * Math.cos(q.rot); expect(w.roadMask.at(x, z)).toBe(0); expect(w.terrain.heightAt(x, z)).toBeGreaterThan(1.2); for (const h of hard) expect(Math.hypot(x - h.x, z - h.z)).toBeGreaterThan(h.r); }
      const o = obb(q.x, q.z, q.rot, q.hw, q.hd); expect(urban.some((u) => sat(o, u))).toBe(false); }
    for (const b of FL.buildings) { const o = obb(b.position.x, b.position.z, b.rotation, b.dimensions.width / 2, b.dimensions.depth / 2); expect(urban.some((u) => sat(o, u))).toBe(false);
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = a * b.dimensions.width / 2, lz = c * b.dimensions.depth / 2, x = b.position.x + lx * Math.cos(b.rotation) + lz * Math.sin(b.rotation), z = b.position.z - lx * Math.sin(b.rotation) + lz * Math.cos(b.rotation); expect(w.roadMask.at(x, z)).toBe(0); for (const h of hard) expect(Math.hypot(x - h.x, z - h.z)).toBeGreaterThan(h.r); } } });
  it('los edificios de granja no se solapan entre si', () => { const bs = FL.buildings.map((b) => obb(b.position.x, b.position.z, b.rotation, b.dimensions.width / 2, b.dimensions.depth / 2)); for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) expect(sat(bs[i], bs[j])).toBe(false); });
  it('los campos no se solapan entre si', () => { const fs = FL.fields.map((q) => obb(q.x, q.z, q.rot, q.hw, q.hd)); for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) expect(sat(fs[i], fs[j])).toBe(false); });
});
