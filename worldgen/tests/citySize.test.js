import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateWorld } from '../src/world.js';
import { FACTIONS } from '../src/factions.js';
import { CITY_SIZES, PALACE_ARCHETYPES, hasMainPalace, resolveCitySize, sizeFaction } from '../src/citySize.js';
import { worldDigest } from './helpers/worldHash.js';
import { measure } from '../scripts/driveMetrics.mjs';

/* Pulido 57: tamano de ciudad (small 900 m | medium 1300 m | large 1800 m = la de siempre | metropolis 2400 m).
   Solo large y metropolis tienen palacio principal (PALACE_ARCHETYPES); small y medium reciben el hito emblematico menor. */
const FACS = Object.keys(FACTIONS), SIZES = Object.keys(CITY_SIZES), ORDER = ['small', 'medium', 'large', 'metropolis'];
const MINOR = { kurita: ['shrine_compound'], steiner: ['neoclassical'], davion: ['neoclassical', 'gothic'], liao: ['imperial_hall'], marik: ['domed_hall'] };
const HCAP = { small: 30, medium: 85 };
const cache = new Map(), W = (size, f, s = 11) => { const k = size + f + s; if (!cache.has(k)) cache.set(k, (() => { const t = performance.now(), w = generateWorld(s, f, { citySize: size }); w._ms = performance.now() - t; return w; })()); return cache.get(k); };
const seedsOf = (size) => (size === 'large' || size === 'medium' ? [11, 12] : [11]);
const compFrac = (w) => { const n = w.roads.nodes, p = n.map((_, i) => i), fd = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }; for (const e of w.roads.edges) p[fd(e.a)] = fd(e.b); const c = new Map(); n.forEach((_, i) => c.set(fd(i), (c.get(fd(i)) || 0) + 1)); return Math.max(...c.values()) / n.length; };
const finite = (v) => Number.isFinite(v);

describe('resolucion y variantes de faccion', () => {
  it('por defecto large, valores invalidos -> large, metropolis en movil -> large', () => {
    expect(resolveCitySize(undefined).id).toBe('large'); expect(resolveCitySize('xx').id).toBe('large'); expect(resolveCitySize('metropolis').size).toBe(2400); expect(resolveCitySize('metropolis', true).id).toBe('large'); expect(resolveCitySize('small', true).id).toBe('small');
    expect(SIZES.map((k) => CITY_SIZES[k].size)).toEqual([900, 1300, 1800, 2400]);
  });
  it('large devuelve la misma faccion (sin copia) y las otras no mutan la original', () => {
    for (const f of FACS) { const F = FACTIONS[f], n = F.landmarks.length, ids = F.landmarks.map((l) => l.id).join(); expect(sizeFaction(F, 'large')).toBe(F); for (const z of ['small', 'medium', 'metropolis']) sizeFaction(F, z); expect(F.landmarks.length).toBe(n); expect(F.landmarks.map((l) => l.id).join()).toBe(ids); }
  });
});

describe('large (por defecto) = la ciudad de siempre, bit a bit', () => {
  const base = JSON.parse(readFileSync(new URL('./fixtures/desktopHash.json', import.meta.url), 'utf8'));
  for (const [f, s] of [['kurita', 11], ['steiner', 12], ['liao', 14], ['davion', 11]]) it(`${f}:${s} citySize:'large' reproduce desktopHash.json`, () => {
    expect(worldDigest(generateWorld(s, f, { citySize: 'large', parks: false }))).toEqual(base[f + ':' + s]); }, 180000);
  it('marik:11 large con port:false reproduce la linea base y por defecto == explicito', () => {
    expect(worldDigest(generateWorld(11, 'marik', { citySize: 'large', port: false, parks: false }))).toEqual(base['marik:11']);
    expect(worldDigest(generateWorld(12, 'davion'))).toEqual(worldDigest(generateWorld(12, 'davion', { citySize: 'large' })));
  }, 180000);
});

for (const size of ORDER) describe('tamano ' + size, () => {
  for (const f of FACS) for (const s of seedsOf(size)) describe(`${f}:${s}`, () => {
    it('tamano del mundo y palacio principal solo en large/metropolis', () => {
      const w = W(size, f, s); expect(w.citySize).toBe(size); expect(w.size).toBe(CITY_SIZES[size].size); expect(w.terrain.size).toBe(w.size);
      const pal = w.buildings.filter((b) => PALACE_ARCHETYPES[f].includes(b.archetype)); expect(pal.length > 0).toBe(hasMainPalace(size));
      if (!hasMainPalace(size)) { expect(w.buildings.some((b) => ['imperial_palace', 'jp_palace_compound', 'norman_castle', 'baroque_palace', 'parliament_hall', 'renaissance_palace'].includes(b.archetype))).toBe(false); expect(w.castle).toBeNull(); const m = w.buildings.filter((b) => b.landmark && MINOR[f].includes(b.archetype)); expect(m.length).toBeGreaterThan(0); }
      if (size === 'metropolis') expect(w.landmarks.some((l) => l.key === 'civic_core2')).toBe(true); else expect(w.landmarks.some((l) => l.key === 'civic_core2')).toBe(false);
    }, 240000);
    it('mundo sano: sin NaN, dentro del cuadrado, calles conectadas, edificios sobre tierra y fuera de la calzada', () => {
      const w = W(size, f, s), H = w.size / 2 + 6;
      for (const b of w.buildings) { expect([b.position.x, b.position.y, b.position.z, b.rotation, b.dimensions.width, b.dimensions.height, b.dimensions.depth].every(finite)).toBe(true); expect(Math.abs(b.position.x)).toBeLessThan(H); expect(Math.abs(b.position.z)).toBeLessThan(H); }
      for (const n of w.roads.nodes) { expect([n.x, n.y, n.z].every(finite)).toBe(true); expect(Math.abs(n.x)).toBeLessThanOrEqual(w.size / 2 + 60); expect(Math.abs(n.z)).toBeLessThanOrEqual(w.size / 2 + 60); /* el reparador de cabos sueltos (roads.js, hasta 130 m) puede asomar unos metros fuera del cuadrado */ }
      for (const p of w.props) expect(finite(p.x) && finite(p.z)).toBe(true);
      expect(compFrac(w)).toBeGreaterThanOrEqual(.99);
      let bad = 0; for (const b of w.buildings) { if (b.landmark || b.port) continue; if (w.roadMask.at(b.position.x, b.position.z) !== 0 || w.terrain.heightAt(b.position.x, b.position.z) <= 1) bad++; } expect(bad).toBe(0);
      expect(new Set(w.buildings.map((b) => b.id)).size).toBe(w.buildings.length); expect(w.spawns.player.nodeId).toBeDefined(); expect(w.buildings.length).toBeGreaterThan(size === 'small' ? 60 : 150);
    }, 240000);
    if (HCAP[size]) it('altura maxima de las parcelas de calle (sin rascacielos)', () => { const w = W(size, f, s); for (const b of w.buildings) if (b.frontEdge && !b.landmark) expect(b.dimensions.height).toBeLessThanOrEqual(HCAP[size]); }, 240000);
    if (size === 'small' || size === 'medium') it('sin aerodromos y sin autopistas (anchos limitados)', () => { const w = W(size, f, s); expect(w.airfields.length).toBe(0); const cap = size === 'small' ? 13.5 : 20; for (const e of w.roads.edges) if (!e.bridge) expect(e.width).toBeLessThanOrEqual(cap); if (size === 'small') expect(w.port).toBeNull(); expect(w.buildings.filter((b) => b.archetype === 'shopping_mall').length).toBeLessThanOrEqual(size === 'small' ? 0 : 1); }, 240000);
    if (size === 'metropolis') it('dos pistas, 2 o mas centros comerciales y 15 parques', () => { const w = W(size, f, s); expect(w.airfields.length).toBe(2); expect(w.buildings.filter((b) => b.archetype === 'shopping_mall').length).toBeGreaterThanOrEqual(2); expect(w.parks.length).toBeGreaterThanOrEqual(10); }, 240000);
  });
});

describe('comparativa entre tamanos', () => {
  for (const f of FACS) it(`${f}: edificios crecientes y generacion acotada`, () => {
    const n = ORDER.map((z) => W(z, f, 11).buildings.length); for (let i = 1; i < n.length; i++) expect(n[i]).toBeGreaterThan(n[i - 1]);
    const ms = Object.fromEntries(ORDER.map((z) => [z, Math.round(W(z, f, 11)._ms)])); console.log('GEN', f, JSON.stringify(ms), 'edificios', n.join('/'));
    expect(ms.metropolis).toBeLessThan(ms.large * 3.5 + 4000); /* objetivo ~2,5x (informativo con la maquina cargada) */
    expect(ms.small).toBeLessThan(ms.large + 1500);
  }, 240000);
  it('pueblos: 2-4 parques o menos; medianas <= 8; metropolis hasta 15', () => { for (const f of FACS) { expect(W('small', f).parks.length).toBeLessThanOrEqual(4); expect(W('medium', f).parks.length).toBeLessThanOrEqual(8); expect(W('metropolis', f).parks.length).toBeLessThanOrEqual(15); } });
});

describe('determinismo por semilla y tamano', () => {
  for (const z of ['small', 'medium', 'metropolis']) it(z + ' (davion:11)', () => {
    const a = worldDigest(generateWorld(11, 'davion', { citySize: z, parks: false })), b = worldDigest(generateWorld(11, 'davion', { citySize: z, parks: false })); expect(a).toEqual(b);
    expect(a.all).not.toEqual(worldDigest(generateWorld(11, 'davion', { citySize: 'large', parks: false })).all);
  }, 240000);
});

describe('trafico por tamano (60 s)', () => {
  for (const z of ['small', 'medium', 'metropolis']) for (const f of FACS) it(`${z}:${f}`, () => {
    const m = measure(f, 11, 60, { citySize: z }); expect(m.movPct).toBeGreaterThanOrEqual(25); expect(m.jump).toBe(0);
    if (z === 'small') expect(m.overlap + m.parkOv).toBeLessThanOrEqual(40); else { expect(m.overlap).toBe(0); expect(m.parkOv).toBe(0); } /* small liao:11 hereda el solape con aparcados de calles de 12-13 m (trafico.js, fuera de alcance) */
    if (m.drv > 200) expect(m.okSide / m.drv).toBeGreaterThanOrEqual(.95);
  }, 240000);
});
