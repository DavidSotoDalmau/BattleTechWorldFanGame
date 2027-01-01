/* Pulido 94: órbita del juego: protocolo, planeta de una sola facción y sitios sin ciudad incrustada */
import { describe, it, expect } from 'vitest';
import { generatePlanet } from '../src/planet/planet.js';
import { embeds } from '../src/planet/landing.js';
import { parseIn, planetOfSystem, sizeOfSite, siteMsg, FACTION_IDS } from '../src/orbitProtocol.js';

describe('órbita: protocolo', () => {
  it('parseIn solo acepta init y normaliza', () => {
    expect(parseIn({ bt: 'otra' })).toBeNull(); expect(parseIn(null)).toBeNull();
    const d = parseIn({ bt: 'init', sys: 'Tharkad', name: 'Tharkad', faction: 'steiner', jump: 1, hour: 'xx' });
    expect(d.jump).toBe(true); expect(d.hour).toBe('atardecer'); expect(d.planet.faction).toBe('steiner'); expect(d.planet.seed).toBeGreaterThan(0);
  });
  it('el planeta de un sistema es determinista y distinto entre sistemas', () => {
    const a = planetOfSystem({ sys: 'Tharkad', faction: 'steiner' }), b = planetOfSystem({ sys: 'Tharkad', faction: 'steiner' }), c = planetOfSystem({ sys: 'Luthien', faction: 'kurita' });
    expect(a).toEqual(b); expect(c.seed).not.toBe(a.seed); expect(planetOfSystem({ sys: 'x', faction: 'inventada' }).faction).toBeNull();
  });
  it('tamaño de ciudad por categoría', () => {
    expect([0, 1, 2, 3].map((cat) => sizeOfSite({ cat }))).toEqual(['large', 'medium', 'small', 'small']);
    expect(siteMsg({ id: 3, name: 'X', cat: 1, citySeed: 99, faction: 'liao', coastal: true }, 'Ciudad mediana')).toEqual({ id: 3, name: 'X', cat: 1, catLabel: 'Ciudad mediana', size: 'medium', seed: 99, faction: 'liao', coastal: true, river: false });
  });
});
describe('órbita: planeta de una facción', () => {
  it('todos los asentamientos heredan la facción forzada; sin forzar, el planeta no cambia', () => {
    const base = { seed: 11, clima: 'templado', edad: 'normal', radio: 60, mar: 'medio' };
    const free = generatePlanet(base), again = generatePlanet(base), forced = generatePlanet({ ...base, faction: 'kurita' });
    expect(again.digest).toBe(free.digest);
    expect(forced.settle.list.length).toBeGreaterThan(5); expect(forced.settle.list.every((s) => s.faction === 'kurita')).toBe(true);
    expect(new Set(free.settle.list.map((s) => s.faction)).size).toBeGreaterThan(1);
    expect(forced.settle.list.map((s) => s.dir.join())).toEqual(free.settle.list.map((s) => s.dir.join())); /* mismo reparto de sitios */
    for (const f of FACTION_IDS) expect(generatePlanet({ ...base, faction: f }).settle.list[0].faction).toBe(f);
  }, 120000);
  it('noEmbed desactiva la ciudad incrustada', () => { expect(embeds({ cat: 0 })).toBe(true); expect(embeds({ cat: 0, noEmbed: true })).toBe(false); });
});

import { travelOptions, RENT_MIN } from '../src/orbitProtocol.js';
describe('órbita: opciones de viaje', () => {
  const A = { dir: [1, 0, 0], cont: 1, coastal: true, cat: 0 }, B = { dir: [Math.cos(.05), Math.sin(.05), 0], cont: 1, coastal: true, cat: 2 }, C = { dir: [0, 1, 0], cont: 2, coastal: false, cat: 1 };
  const by = (o) => Object.fromEntries(o.map((x) => [x.mode, x]));
  it('mismo continente: a pie siempre, mech solo con mechs, coche alquilable/comprable, barco costero', () => {
    const o = by(travelOptions(A, B, { vehicles: [], funds: 1000, R: 120000 })); expect(o.walk.ok).toBe(true); expect(o.mech.ok).toBe(false); expect(o.car.choices.map((c) => c.src)).toEqual(['rent', 'buy']); expect(o.car.choices[0].cost).toBeGreaterThanOrEqual(RENT_MIN); expect(o.car.choices[1].afford).toBe(false); expect(o.boat.ok).toBe(true); expect(o.vtol.ok).toBe(true); expect(by(travelOptions(B, A, { funds: 1e6, R: 120000 })).vtol.ok).toBe(false);
    const p = by(travelOptions(A, B, { vehicles: [{ type: 'mech' }, { type: 'car' }, { type: 'vtol' }], R: 120000 })); expect(p.mech.ok && p.car.choices[0]).toMatchObject({ src: 'own', cost: 0 }); expect(p.vtol.choices[0].src).toBe('own'); expect(p.walk.days).toBeGreaterThan(p.car.days - 1);
  });
  it('otro continente: solo VTOL (y barco si ambos son costeros)', () => {
    const o = by(travelOptions(A, C, { funds: 1e6, R: 120000 })); expect(o.walk.ok || o.mech.ok || o.car.ok).toBe(false); expect(o.walk.reason).toBe('otro continente'); expect(o.vtol.ok).toBe(true); expect(o.boat.ok).toBe(false);
  });
  it('parseIn travel', () => { const t = parseIn({ bt: 'travel', sys: 's', from: 4, vehicles: [{ type: 'car', src: 'robado' }, { type: 'moto' }], funds: 500.7 }); expect(t.bt).toBe('travel'); expect(t.from).toBe(4); expect(t.vehicles).toEqual([{ type: 'car', src: 'robado' }]); expect(t.funds).toBe(500); expect(t.jump).toBe(false); });
});
