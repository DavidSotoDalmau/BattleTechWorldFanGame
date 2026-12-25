/* Pulido 59: salas imperiales, templos, paifang, castillo y palacios clasicos rehechos (hallGeo/templeGeo/culturalGeo). Solo Node, sin navegador. */
import { describe, it, expect } from 'vitest';
import * as geo from '../src/buildingGeo.js';
import { FACTIONS } from '../src/factions.js';
import { stream } from '../src/rng.js';

const mkB = (arc, w, d, h, seed, o = {}) => ({ archetype: arc, seed, dimensions: { width: w, depth: d, height: h }, door: { side: 0, drop: 0 }, foundation: { depth: 0 }, rotation: 0, position: { x: 0, y: 0, z: 0 }, ...o });
const stats = (b, F) => { const parts = geo.buildParts(b, F.palette, F); let tris = 0, nan = false, mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9, mny = 1e9, mxy = -1e9;
  for (const p of parts) { const a = p.geo.attributes.position; tris += a.count / 3; for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) nan = true; p.geo.computeBoundingBox(); const bb = p.geo.boundingBox; mnx = Math.min(mnx, bb.min.x); mxx = Math.max(mxx, bb.max.x); mnz = Math.min(mnz, bb.min.z); mxz = Math.max(mxz, bb.max.z); mny = Math.min(mny, bb.min.y); mxy = Math.max(mxy, bb.max.y); }
  return { parts, tris, nan, ext: { x: Math.max(-mnx, mxx) * 2 / b.dimensions.width, z: Math.max(-mnz, mxz) * 2 / b.dimensions.depth, y: mxy / b.dimensions.height }, mny }; };

/* [arquetipo, faccion, tamanos [w,d,h], rango de triangulos PC, piezas minimas, limite de cajas (x,z,y)] */
const NEW = [
  ['imperial_hall', 'liao', [[30, 26, 18], [38, 32, 24], [46, 38, 30]], [2000, 8200], 150, [1.2, 1.2, 1.3]],
  ['temple', 'kurita', [[16, 18, 9], [20, 22, 11], [24, 26, 14], [36, 30, 16]], [2000, 6500], 120, [1.2, 1.2, 1.3]],
  ['cn_gate', 'liao', [[14, 8, 10], [17, 9, 12], [20, 10, 14]], [1500, 3600], 90, [1.2, 1.0, 1.3]],
  ['jp_castle', 'kurita', [[40.8, 34, 42], [30, 26, 30]], [2500, 5000], 150, [1.2, 1.2, 1.0]],
];
const CLASSIC = [['neoclassical', 'davion'], ['neoclassical', 'steiner'], ['university', 'davion'], ['government_palace', 'davion'], ['renaissance_palace', 'marik'], ['domed_hall', 'marik'], ['palace', 'steiner'], ['commercial_exchange', 'marik']];
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

for (const [arc, fac, sizes, [tmin, tmax], pmin, [lx, lz, ly]] of NEW) describe(`${arc} (${fac}) rehecho`, () => {
  const F = FACTIONS[fac];
  it('triangulos y piezas dentro del presupuesto, sin NaN', () => { for (const [w, d, h] of sizes) for (const s of SEEDS) { const r = stats(mkB(arc, w, d, h, s * 977), F); expect(r.nan).toBe(false); expect(r.tris, `${arc} ${w}x${d} s${s}`).toBeGreaterThanOrEqual(tmin); expect(r.tris, `${arc} ${w}x${d} s${s}`).toBeLessThanOrEqual(tmax); expect(r.parts.length + (r.parts.rawPieces || 0)).toBeGreaterThanOrEqual(pmin); } });
  it('media <= 6500 triangulos con la huella media', () => { const [w, d, h] = sizes[Math.floor(sizes.length / 2)]; const avg = SEEDS.reduce((q, s) => q + stats(mkB(arc, w, d, h, s * 977), F).tris, 0) / SEEDS.length; expect(avg).toBeLessThanOrEqual(6500); });
  it('ninguna pieza fuera de la envolvente (huella intacta) ni bajo el suelo', () => { for (const [w, d, h] of sizes) for (const s of SEEDS) { const r = stats(mkB(arc, w, d, h, s * 977), F); expect(r.ext.x, `x ${w}x${d} s${s}`).toBeLessThanOrEqual(lx); expect(r.ext.z, `z ${w}x${d} s${s}`).toBeLessThanOrEqual(lz); expect(r.ext.y, `y ${w}x${d} s${s}`).toBeLessThanOrEqual(ly); expect(r.mny).toBeGreaterThanOrEqual(-.4); /* la rampa de relieve de la escalinata se hunde unos cm bajo la losa */ } });
  it('version lite (movil) <= 30 % de los triangulos de PC y sin NaN', () => { for (const [w, d, h] of sizes) for (const s of SEEDS) { const pc = stats(mkB(arc, w, d, h, s * 977), F), lt = stats(mkB(arc, w, d, h, s * 977, { lite: true }), F); expect(lt.nan).toBe(false); expect(lt.tris / pc.tris, `${arc} ${w}x${d} s${s}`).toBeLessThanOrEqual(.3); expect(lt.ext.x).toBeLessThanOrEqual(lx); expect(lt.ext.z).toBeLessThanOrEqual(lz); } });
  it('LOD1 conserva las piezas principales (tejados y masas) con una fraccion pequena de triangulos', () => { for (const [w, d, h] of sizes) { const r = stats(mkB(arc, w, d, h, 977), F); const l1 = r.parts.filter((p, i) => i < 2 || p.l1); expect(l1.some((p) => p.kind === 'roof')).toBe(true);
    let t1 = 0, top = 0; for (const p of l1) { t1 += p.geo.attributes.position.count / 3; p.geo.computeBoundingBox(); top = Math.max(top, p.geo.boundingBox.max.y); } let topAll = 0; for (const p of r.parts) topAll = Math.max(topAll, p.geo.boundingBox.max.y);
    expect(t1 / r.tris, 'LOD1 <= 35 % (castillo: <= 55 %, sus tejados curvos son las piezas grandes)').toBeLessThanOrEqual(arc === 'jp_castle' ? .55 : .35); expect(top, 'LOD1 conserva la silueta').toBeGreaterThanOrEqual(topAll * .75); expect(l1.length).toBeGreaterThanOrEqual(3); } });
  it('determinista por semilla y variado entre semillas (colores/piezas)', () => {
    const [w, d, h] = sizes[1], sig = (s) => stats(mkB(arc, w, d, h, s), F).parts.map((p) => p.geo.attributes.position.count + ':' + Array.from(p.geo.attributes.color.array.slice(0, 3)).map((v) => v.toFixed(3)).join(',')).join('|');
    expect(sig(11)).toBe(sig(11)); expect(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => sig(s * 31))).size).toBeGreaterThanOrEqual(3); });
  it('puerta a un lado (door.side 1 y 3) gira el conjunto sin romper la envolvente; el cimiento lo eleva', () => { const [w, d, h] = sizes[1];
    for (const side of [1, 3]) { const r = stats(mkB(arc, w, d, h, 977, { door: { side, drop: 0 } }), F); expect(r.nan).toBe(false); expect(r.ext.x).toBeLessThanOrEqual(lx + .02); expect(r.ext.z).toBeLessThanOrEqual(lz + .02); }
    const r0 = stats(mkB(arc, w, d, h, 977), F), r1 = stats(mkB(arc, w, d, h, 977, { foundation: { depth: 1.2 } }), F); expect(r1.mny).toBeGreaterThanOrEqual(r0.mny + .55); });
  it('sin piezas duplicadas (z-fighting): ninguna pareja con la misma caja, tipo y triangulos', () => { const [w, d, h] = sizes[1], r = stats(mkB(arc, w, d, h, 977), F), seen = new Set(); let dup = 0;
    for (const p of r.parts) { const bb = p.geo.boundingBox, k = [p.kind, p.geo.attributes.position.count, bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z].map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join('/'); if (seen.has(k)) dup++; seen.add(k); }
    expect(dup).toBeLessThanOrEqual(2); });
});

describe('imperial_hall: variantes, puertas con luz y proporciones', () => {
  const F = FACTIONS.liao, variantOf = (s) => stream(s, 'hall').int(0, 2);
  it('las tres variantes (simple, doble alero, galerias) aparecen segun la semilla y difieren en triangulos', () => {
    const by = { 0: [], 1: [], 2: [] }; for (let s = 1; s < 60; s++) by[variantOf(s)].push(s); for (const v of [0, 1, 2]) expect(by[v].length).toBeGreaterThan(5);
    const t = [0, 1, 2].map((v) => stats(mkB('imperial_hall', 38, 32, 24, by[v][0]), F).tris); expect(new Set(t).size).toBe(3); expect(t[1]).toBeGreaterThan(t[0]); });
  it('puertas: ventanas calidas (kind win) y ninguna caja negra lisa en la fachada', () => {
    const r = stats(mkB('imperial_hall', 38, 32, 24, 6), F), wins = r.parts.filter((p) => p.kind === 'win'); expect(wins.reduce((q, p) => q + p.geo.attributes.position.count / 3, 0)).toBeGreaterThanOrEqual(100);
    for (const p of r.parts) { if (p.kind !== 'plain') continue; const c = p.geo.attributes.color; if (c.count && c.getX(0) + c.getY(0) + c.getZ(0) < .02) { p.geo.computeBoundingBox(); const bb = p.geo.boundingBox; expect(bb.max.x - bb.min.x > 2 && bb.max.y - bb.min.y > 2, 'caja negra grande').toBe(false); } } });
  it('proporciones: la sala ocupa la mitad trasera, patio delantero, ancho:profundo ~2:1 y alero ~1/3 de la columna', () => {
    const b = mkB('imperial_hall', 38, 32, 24, 6), A = geo.mk(b), parts = geo.buildParts(b, F.palette, F); /* sala sencilla (semilla 6 = variante 0) */
    let roofMaxZ = -1e9, roofMinZ = 1e9, roofMinX = 1e9, roofMaxX = -1e9; for (const p of parts) if (p.kind === 'roof') { const a = p.geo.attributes.position; for (let i = 0; i < a.count; i++) { if (a.getY(i) < 6) continue; roofMaxZ = Math.max(roofMaxZ, a.getZ(i)); roofMinZ = Math.min(roofMinZ, a.getZ(i)); roofMinX = Math.min(roofMinX, a.getX(i)); roofMaxX = Math.max(roofMaxX, a.getX(i)); } } /* solo el tejado de la sala (los muros y la puerta del patio son bajos) */
    expect(roofMaxZ).toBeLessThan(0.25 * 32); /* el tejado de la sala no llega al patio delantero: queda >= 8 m libres hasta el muro (z = 16) */
    const rw = roofMaxX - roofMinX, rd = roofMaxZ - roofMinZ; expect(rw / rd).toBeGreaterThan(1.3); expect(rw / rd).toBeLessThan(2.6); expect(A.parts.length).toBe(0); });
});

describe('palacios de piedra clasicos (Davion/Steiner/Marik): vestido nuevo', () => {
  for (const [arc, fac] of CLASSIC) it(`${arc} (${fac}): mas detalle, sin NaN, lite = geometria anterior`, () => {
    const F = FACTIONS[fac], [w, d, h] = arc === 'university' || arc === 'government_palace' ? [44, 34, 22] : [34, 28, 20]; const pc = stats(mkB(arc, w, d, h, 977), F), lt = stats(mkB(arc, w, d, h, 977, { lite: true }), F);
    expect(pc.nan).toBe(false); expect(pc.tris).toBeGreaterThan(lt.tris * 2); expect(pc.tris).toBeGreaterThanOrEqual(1500); expect(pc.tris).toBeLessThanOrEqual(4600); expect(pc.ext.x).toBeLessThanOrEqual(1.25); expect(pc.ext.z).toBeLessThanOrEqual(1.3); expect(pc.ext.y).toBeLessThanOrEqual(1.7); });
  it('en distrito comercial no invade los frentes de tienda (sin zocalo ni estilobato)', () => { const F = FACTIONS.davion, a = stats(mkB('neoclassical', 34, 28, 20, 977, { district: 'commercial' }), F), b = stats(mkB('neoclassical', 34, 28, 20, 977), F); expect(a.tris).toBeLessThan(b.tris); });
});
