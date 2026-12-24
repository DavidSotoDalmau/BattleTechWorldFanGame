import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { MOBILE_PROFILE as P, worldBudget } from '../src/mobileProfile.js';
import { worldDigest } from './helpers/worldHash.js';

describe('mundo del perfil movil', () => {
  for (const f of Object.keys(FACTIONS)) it(`${f}: dentro del presupuesto (edificios, coches, props) y solo alrededor del nucleo`, () => {
    const w = generateWorld(11, f, { profile: P }), b = worldBudget(w, P);
    expect(b.ok, JSON.stringify(b)).toBe(true); expect(w.buildings.length).toBeGreaterThan(40);
    for (const q of w.buildings) expect(Math.hypot(q.position.x - w.core.x, q.position.z - w.core.z)).toBeLessThanOrEqual(P.radius + 41);
    expect(w.props.filter((p) => p.type === 'car').length).toBeLessThanOrEqual(P.maxParked); expect(w.farmland.farms.length).toBe(0); expect(w.mobile.radius).toBe(P.radius);
  }, 120000);
  it('determinismo: misma semilla => mismo mundo movil entre ejecuciones; semilla distinta => distinto', () => {
    const a = worldDigest(generateWorld(12, 'kurita', { profile: P })), b = worldDigest(generateWorld(12, 'kurita', { profile: P })), c = worldDigest(generateWorld(14, 'kurita', { profile: P }));
    expect(a).toEqual(b); expect(a.all).not.toBe(c.all); }, 120000);
  it('el perfil movil no altera el mundo de escritorio generado despues (sin estado compartido)', () => {
    const d0 = worldDigest(generateWorld(11, 'marik')); generateWorld(11, 'marik', { profile: P }); expect(worldDigest(generateWorld(11, 'marik'))).toEqual(d0); }, 180000);
  it('generacion asincrona = sincrona (mismo mundo) y reporta progreso monotono', async () => {
    const { generateWorldAsync } = await import('../src/world.js'); const prog = [];
    const a = await generateWorldAsync(12, 'steiner', { profile: P }, (t, f) => prog.push(f), () => Promise.resolve()), b = generateWorld(12, 'steiner', { profile: P });
    expect(worldDigest(a)).toEqual(worldDigest(b)); expect(prog.length).toBeGreaterThan(6); for (let i = 1; i < prog.length; i++) expect(prog[i]).toBeGreaterThanOrEqual(prog[i - 1]); }, 120000);
});
