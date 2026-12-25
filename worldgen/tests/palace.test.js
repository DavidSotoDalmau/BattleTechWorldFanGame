/* Pulido 56: palacio imperial de Liao (complejo palacial). Solo Node. */
import { describe, it, expect } from 'vitest';
import { measure, placement, bboxOf, palaceBuilding } from '../scripts/palaceMetrics.mjs';
import { generateWorld } from '../src/world.js';
import { buildParts } from '../src/buildingGeo.js';
import { FACTIONS } from '../src/factions.js';
import { PAL, HALL, palaceColliders } from '../src/palaceCompound.js';
import { palaceLightSpots } from '../src/palaceLights.js';

const M = measure(false), L = measure(true);
const sig = (lite) => buildParts(palaceBuilding(lite), FACTIONS.liao.palette, FACTIONS.liao).map((p) => Array.from(p.geo.attributes.position.array).reduce((q, v) => (q * 31 + Math.round(v * 100)) | 0, 7)).join(',');

describe('geometria del palacio (PC)', () => {
  it('presupuesto: 30-50 k triangulos y miles de piezas, sin NaN', () => { expect(M.nan).toBe(false); expect(M.tris).toBeGreaterThan(30000); expect(M.tris).toBeLessThanOrEqual(50000); expect(M.piezas).toBeGreaterThan(2500); });
  it('Gran Sala >= 60 x 30 m con altura total >= 28 m, sobre terraza de tres niveles', () => {
    expect(M.sala.w).toBeGreaterThanOrEqual(60); expect(M.sala.d).toBeGreaterThanOrEqual(30); expect(HALL.w).toBeGreaterThanOrEqual(60); expect(HALL.d).toBeGreaterThanOrEqual(30); expect(M.sala.h).toBeGreaterThanOrEqual(28); expect(M.sala.base).toBeCloseTo(6.6, 1); expect(M.por_parte.terraza.piezas).toBeGreaterThan(200); });
  it('la Gran Sala es la pieza mas alta del recinto y todo cabe en la huella 120 x 144', () => {
    const others = M.parts.filter((p, i) => !(M.por_parte && i >= 0 && false)); let top = 0; for (const p of M.parts) { p.geo.computeBoundingBox(); top = Math.max(top, p.geo.boundingBox.max.y); }
    expect(M.sala.h).toBeGreaterThanOrEqual(top - .02); expect(M.bbox.max.x).toBeLessThanOrEqual(PAL.W / 2 + .5); expect(M.bbox.min.x).toBeGreaterThanOrEqual(-PAL.W / 2 - .5); expect(M.bbox.max.z).toBeLessThanOrEqual(PAL.D / 2 + .5); expect(M.bbox.min.z).toBeGreaterThanOrEqual(-PAL.D / 2 - .5); void others; });
  it('contiene todas las partes del programa', () => { for (const k of ['muro', 'torres_esquina', 'puerta_mediodia', 'puertas_laterales', 'canal', 'puentes', 'puerta_armonia', 'galerias', 'torres_tambor_campana', 'bronces_patio', 'terraza', 'gran_sala', 'salon_secundario', 'palacios_traseros', 'jardines']) expect(M.por_parte[k].tris, k).toBeGreaterThan(0); });
  it('cinco puentes de marmol sobre el canal', () => { expect(M.por_parte.puentes.piezas).toBeGreaterThan(5 * 20); });
  it('determinista', () => { expect(sig(false)).toBe(sig(false)); expect(sig(true)).toBe(sig(true)); });
  it('sin ventanas en tejados y tejados con color por vertice', () => { for (const p of M.parts) if (p.kind === 'win') { const g = p.geo.clone(); g.computeVertexNormals(); const ny = g.attributes.normal; for (let i = 0; i < ny.count; i++) expect(ny.getY(i)).toBeLessThan(.99); } expect(M.kinds.roof).toBeGreaterThan(100); });
  it('LOD1 (regla de viewer.js): conserva muro, terraza, salas y tejados; sin detalle fino', () => {
    expect(M.lod1.tris).toBeLessThan(M.tris * .25); expect(M.lod1.tris).toBeGreaterThan(2500);
    const keep = M.parts.filter((p, i) => { let ok = i < 2 || p.l1; if (!ok) { p.geo.computeBoundingBox(); const b = p.geo.boundingBox; ok = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) > 5.5; } return ok && !(p.noL1 && i >= 2); });
    const bb = bboxOf(keep); expect(bb.max.y).toBeGreaterThanOrEqual(M.sala.h - 3); expect(bb.max.x - bb.min.x).toBeGreaterThan(PAL.W * .9); expect(bb.max.z - bb.min.z).toBeGreaterThan(PAL.D * .9);
    expect(keep.filter((p) => p.kind === 'roof').length).toBeGreaterThan(30); });
});
describe('palacio movil (lite)', () => {
  it('<= 25 % de los triangulos de PC, sin NaN y con la Gran Sala', () => { expect(L.nan).toBe(false); expect(L.tris).toBeLessThanOrEqual(M.tris * .25); expect(L.tris).toBeGreaterThan(3000); expect(L.sala.w).toBeGreaterThanOrEqual(60); expect(L.sala.h).toBeGreaterThanOrEqual(28); });
  it('sin menslulas ni balaustres finos: pocas piezas', () => { expect(L.piezas).toBeLessThan(M.piezas * .2); expect(L.lights).toBeLessThan(M.lights); });
});
describe('colisiones y luces', () => {
  const b = { position: { x: 0, y: 0, z: 0 }, rotation: 0 }, C = palaceColliders(b), hit = (x, z) => C.some((q) => Math.abs(x - q.position.x) < q.dimensions.width / 2 && Math.abs(z - q.position.z) < q.dimensions.depth / 2);
  it('muros y salas bloquean; vanos de las puertas y la plaza, no', () => { expect(hit(-30, PAL.WZF)).toBe(true); expect(hit(0, PAL.WZB - 8)).toBe(false); expect(hit(0, 62)).toBe(false); expect(hit(8.6, 62)).toBe(false); expect(hit(38, PAL.WZF)).toBe(false); expect(hit(0, 21)).toBe(false); expect(hit(0, -15)).toBe(true); expect(hit(-36, 64)).toBe(false); });
  it('farolillos para la noche: 40-120 posiciones dentro del recinto', () => { const S = palaceLightSpots({ dimensions: { width: PAL.W, height: 40, depth: PAL.D }, seed: 1 }); expect(S.length).toBeGreaterThan(40); expect(S.length).toBeLessThan(120); for (const [x, y, z] of S) { expect(Math.abs(x)).toBeLessThan(PAL.W / 2); expect(Math.abs(z)).toBeLessThan(PAL.D / 2); expect(y).toBeGreaterThan(0); } });
});
describe('emplazamiento en mundos Liao', () => {
  for (const seed of [11, 12, 14, 21]) it('semilla ' + seed + ': palacio sobre el eje, sin solapes ni agua y con la avenida conectada', () => {
    const t0 = performance.now(), w = generateWorld(seed, 'liao', { airfield: false }), r = placement(w); expect(r.issues, JSON.stringify(r)).toEqual([]);
    const B = w.buildings.find((q) => q.archetype === 'imperial_palace'); expect(B.dimensions.width).toBe(PAL.W); expect(B.dimensions.depth).toBe(PAL.D); expect(w.buildings.filter((q) => q.archetype === 'imperial_palace').length).toBe(1);
    for (const v of [B.position.x, B.position.y, B.position.z, B.rotation]) expect(Number.isFinite(v)).toBe(true); expect(performance.now() - t0).toBeLessThan(60000); }, 120000);
});
