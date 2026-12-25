import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { onRunway, airfieldAt, fencePieces } from '../src/airfield.js';
import { MOBILE_PROFILE as MP } from '../src/mobileProfile.js';
import { worldDigest } from './helpers/worldHash.js';
import { measureAirfield, airfieldDigest } from './helpers/airfieldMeasure.js';

/* Pulido 50: aerodromos. Tabla de existencia (todas las combinaciones tienen pista de cazas y aeropuerto civil: la periferia se nivela a la cota del borde
   en la puerta, asi que solo falla si el borde esta encharcado/escarpado en los 3-4 lados libres; no ocurre en las semillas 11, 12, 14). */
const SEEDS = [11, 12, 14], FACS = Object.keys(FACTIONS), cache = new Map();
const W = (f, s) => { const k = f + ':' + s; if (!cache.has(k)) { const w = generateWorld(s, f); cache.set(k, { w, m: measureAirfield(w) }); } return cache.get(k); };

describe('aerodromos: existencia y geometria (5 facciones x semillas 11, 12, 14)', () => {
  for (const f of FACS) for (const s of SEEDS) it(`${f}:${s}`, () => {
    const { w, m } = W(f, s), ids = w.airfields.map((a) => a.kind).sort();
    expect(ids).toEqual(['civil', 'fighter']); expect(w.airfieldStats.fighter.present && w.airfieldStats.civil.present).toBe(true);
    for (const a of m) {
      const fighter = a.kind === 'fighter';
      expect(a.length).toBeGreaterThanOrEqual(fighter ? 700 : 1000); expect(a.length).toBeLessThanOrEqual(fighter ? 800 : 1300); expect(a.width).toBeGreaterThanOrEqual(fighter ? 40 : 45); expect(a.width).toBeLessThanOrEqual(fighter ? 50 : 45);
      expect(a.relief).toBeLessThanOrEqual(.01); expect(a.slopeLon).toBeLessThanOrEqual(1); expect(a.slopeCross).toBeLessThanOrEqual(1); expect(a.nan).toBe(0); expect(a.inWorld).toBe(true);
      expect(a.overlapBuildings).toBe(0); expect(a.overlapWater).toBe(0); expect(a.overlapRoads).toBe(0); expect(a.overlapStructures).toBe(0);
      expect(a.access && a.access.endOnRoad).toBe(true); expect(a.access.nodeDist).toBeLessThan(120); /* informativo: distancia al nodo mas cercano; el acceso acaba sobre la calzada (endOnRoad), que puede ser un tramo largo */
      expect(a.counts.tower).toBe(true); expect(a.counts.windsocks).toBeGreaterThanOrEqual(2); expect(a.counts.gates).toBeGreaterThanOrEqual(2); expect(a.counts.fencePieces).toBeGreaterThanOrEqual(4);
      expect(/^\d\d\/\d\d$/.test(a.numbers)).toBe(true); const [n1, n2] = a.numbers.split('/').map(Number); expect(Math.abs(n1 - n2) === 18).toBe(true);
      if (fighter) { expect(a.link, 'calle de rodaje al espaciopuerto').toBeTruthy(); expect(a.link.badSamples).toBe(0); expect(a.link.minBuildingGap === null || a.link.minBuildingGap > 0).toBe(true); expect(a.padDistance).toBeLessThan(1100); expect(a.counts.hangars).toBeGreaterThanOrEqual(5); }
      else { expect(a.counts.parkedCars).toBeGreaterThan(40); expect(w.airfields.find((q) => q.kind === 'civil').terminal.style).toBe({ kurita: 'curved_jp', liao: 'pavilion', davion: 'neoclassical', steiner: 'industrial', marik: 'modern' }[f]); }
    }
  }, 240000);
});
describe('aerodromos: ciudad intacta, determinismo, spawns, trafico', () => {
  it('la huella de la ciudad es identica con y sin aerodromos (3 combinaciones; las 15 las cubre desktopUnchanged)', () => {
    for (const [f, s] of [['kurita', 11], ['steiner', 12], ['marik', 14]]) { const a = worldDigest(W(f, s).w), b = worldDigest(generateWorld(s, f, { airfield: false })); expect(a).toEqual(b); expect(generateWorld(s, f, { airfield: false }).airfields).toEqual([]); }
  }, 240000);
  it('determinismo: misma semilla => mismos aerodromos; semilla distinta => distintos', () => {
    const a = airfieldDigest(W('davion', 12).w), b = airfieldDigest(generateWorld(12, 'davion')), c = airfieldDigest(W('davion', 14).w); expect(a).toBe(b); expect(a).not.toBe(c);
  }, 240000);
  it('spawns.runway: jugador, cazas, VTOL y mech sobre pista/rampa y fuera de colisiones', () => {
    const w = W('liao', 11).w, sp = w.spawns.runway; expect(Array.isArray(sp)).toBe(true);
    for (const af of w.airfields) { const mine = sp.filter((q) => q.airfield === af.id); expect(mine.map((q) => q.kind).sort()).toEqual(['fighter', 'mech', 'player', 'vtol']);
      for (const q of mine) { expect([q.x, q.y, q.z, q.heading].every(Number.isFinite)).toBe(true); if (q.kind === 'player' || q.kind === 'fighter') expect(onRunway(w, q.x, q.z)).toBeTruthy(); expect(q.y).toBeGreaterThanOrEqual(af.level); expect(airfieldAt(w, q.x, q.z)).toBe(af);
        for (const b of af.buildings) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = q.x - b.position.x, dz = q.z - b.position.z; expect(Math.abs(dx * c - dz * s) < b.dimensions.width / 2 && Math.abs(dx * s + dz * c) < b.dimensions.depth / 2).toBe(false); } } }
    expect(w.spawns.player).toBeTruthy(); expect(w.spawns.vehicles.length).toBeGreaterThan(0);
  }, 120000);
  it('la pista esta libre de trafico y de props; las calles de la ciudad no la cruzan', () => {
    for (const [f, s] of [['kurita', 11], ['marik', 12]]) { const w = W(f, s).w;
      for (const af of w.airfields) { for (const p of w.props) expect(airfieldAt(w, p.x, p.z, 0), `${p.type} dentro del aerodromo`).toBeNull();
        for (const e of w.roads.edges) { const A = w.roads.nodes[e.a], B = w.roads.nodes[e.b]; for (let t = 0; t <= 1; t += .05) expect(onRunway(w, A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t, 20)).toBeNull(); }
        for (const q of fencePieces(af)) expect(Number.isFinite(q.len) && q.len > 0).toBe(true); } }
  }, 120000);
  it('corredor de aproximacion: sin edificios ni arboles ni farolas de la ciudad a 300 m de cada cabecera', () => {
    for (const [f, s] of [['steiner', 14], ['davion', 11]]) { const w = W(f, s).w; for (const af of w.airfields) for (const r of af.runways) for (const e of [-1, 1]) { const ox = r.x + r.ux * e * r.length / 2, oz = r.z + r.uz * e * r.length / 2;
      for (const b of w.buildings) { const dx = b.position.x - ox, dz = b.position.z - oz, a = (dx * r.ux + dz * r.uz) * e, c = Math.abs(-dx * r.uz + dz * r.ux); expect(a > -50 && a < 300 && c < r.width / 2 + 60 + a / 7.5).toBe(false); }
      for (const p of w.props) { const dx = p.x - ox, dz = p.z - oz, a = (dx * r.ux + dz * r.uz) * e, c = Math.abs(-dx * r.uz + dz * r.ux); expect(a > -50 && a < 300 && c < r.width / 2 + 60 + a / 7.5).toBe(false); } } }
  }, 120000);
  it('el perfil movil no genera aerodromos ni cambia (world.airfields vacio, sin spawns.runway)', () => {
    const w = generateWorld(11, 'kurita', { profile: MP }); expect(w.airfields).toEqual([]); expect(w.spawns.runway).toBeUndefined(); expect(w.terrain.exts.length).toBe(0);
  }, 120000);
  it('la ciudad sin aerodromo no tiene periferias y la altura del terreno de la ciudad no cambia al extenderlo', () => {
    const a = generateWorld(11, 'davion', { airfield: false }), b = W('davion', 11).w; expect(a.terrain.exts.length).toBe(0); expect(b.terrain.exts.length).toBe(2);
    for (let x = -880; x <= 880; x += 55) for (let z = -880; z <= 880; z += 55) expect(b.terrain.heightAt(x, z)).toBe(a.terrain.heightAt(x, z));
    for (const e of b.terrain.exts) for (let k = 0; k < 20; k++) { const x = e.nx ? e.nx * (900 + 1) : -800 + k * 80, z = e.nz ? e.nz * (900 + 1) : -800 + k * 80; expect(Math.abs(b.terrain.heightAt(x, z) - b.terrain.heightAt(e.nx ? e.nx * 899 : x, e.nz ? e.nz * 899 : z))).toBeLessThan(2); }
  }, 120000);
});
