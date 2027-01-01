import { describe, it, expect } from 'vitest';
import { Character, fromBuild } from '../src/character.js';
import { ITEMS, SHOP_STOCK, price, sellPrice, canBuy, buy, sell, equip, give, useMedkit, discount } from '../src/items.js';
import { rollLoot, search, take } from '../src/loot.js';
import { rayBoxes, blockedSeg, pushOut, guardCount, spawnSpots, localDir } from '../src/interiorFight.js';
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

describe('tienda y equipo', () => {
  it('comprar cuesta C-bills, exige nivel y no repite armas/equipo', () => {
    const c = fromBuild('soldado', 'S'); c.cb = 5000; expect(canBuy(c, 'rifle').why).toBe('Nivel 3'); c.level = 3;
    const fx = { w: [], unlockWeapon: (id) => fx.w.push(id) }; const r = buy(c, 'rifle', fx); expect(r.ok).toBe(true); expect(fx.w).toEqual(['rifle']); expect(c.cb).toBeLessThan(5000); expect(canBuy(c, 'rifle').why).toBe('Ya la tienes');
    buy(c, 'chaleco1'); expect(c.vest).toBe(.15); expect(canBuy(c, 'chaleco1').why).toBe('Ya lo tienes');
    c.cb = 0; expect(canBuy(c, 'botiquin').why).toBe('Faltan C-bills');
  });
  it('Persuasion rebaja los precios (hasta -30 %)', () => { const a = fromBuild('soldado', 'a'), b = fromBuild('negociador', 'b'); expect(price('chaleco2', b)).toBeLessThan(price('chaleco2', a)); b.ranks.persuasion = 10; b.attrs.car = 10; expect(discount(b)).toBe(.3); });
  it('un deck/traje/ganzuas sube la habilidad y el mejor se equipa solo', () => {
    const c = fromBuild('hacker', 'H'); const i0 = c.skill('informatica'); give(c, 'deck1'); expect(c.skill('informatica')).toBe(i0 + 2); give(c, 'deck2'); expect(c.skill('informatica')).toBe(i0 + 4);
    give(c, 'traje1'); expect(c.gearBonus('sigilo')).toBe(2); give(c, 'ganzuas'); expect(c.gearBonus('cerrajeria')).toBe(2);
    expect(equip(c, 'deck1')).toBe(true); expect(c.skill('informatica')).toBe(i0 + 2);
  });
  it('vender devuelve el 40 % y desequipa; el botiquin cura y se gasta', () => {
    const c = fromBuild('soldado', 'S'); give(c, 'chaleco1'); const cb = c.cb; expect(sell(c, 'chaleco1').ok).toBe(true); expect(c.cb).toBe(cb + sellPrice('chaleco1')); expect(c.vest).toBe(0); expect(sell(c, 'chaleco1').ok).toBe(false);
    c.hp = 10; const n = useMedkit(c); expect(n).toBeGreaterThan(30); expect(c.inv.botiquin).toBeUndefined(); expect(useMedkit(c)).toBe(0);
  });
  it('el equipo y la mochila se guardan', () => { const c = fromBuild('hacker', 'H'); give(c, 'deck1'); const d = Character.from(JSON.parse(JSON.stringify(c))); expect(d.equip.tool).toBe('deck1'); expect(d.skill('informatica')).toBe(c.skill('informatica')); });
  it('todo objeto de la tienda existe', () => { for (const id of SHOP_STOCK) expect(ITEMS[id]).toBeTruthy(); });
});

describe('botin', () => {
  it('escala con el nivel y es determinista', () => {
    const a = rollLoot('trooper', 1, seq(.5)), b = rollLoot('trooper', 15, seq(.5)); expect(b.cb).toBeGreaterThan(a.cb * 4); expect(JSON.stringify(rollLoot('gunner', 5, seq(.3, .9)))).toBe(JSON.stringify(rollLoot('gunner', 5, seq(.3, .9))));
  });
  it('registrar a fondo con Percepcion da extra; una sola vez', () => {
    const c = fromBuild('infiltrado', 'I'), l = rollLoot('gunner', 4, seq(.5)); const r = search(c, l, 4, seq(.99)); expect(r.ok).toBe(true); expect(r.extra.cb).toBe(Math.round(l.cb * .5)); expect(search(c, l, 4, seq(.99)).ok).toBe(false);
  });
  it('repartir da C-bills y objetos; un arma repetida se convierte en dinero', () => {
    const c = fromBuild('soldado', 'S'), cb = c.cb, txt = take(c, { cb: 50, items: { botiquin: 2, shotgun: 1 } }, { unlockWeapon() {} }); expect(c.cb).toBe(cb + 50); expect(c.inv.botiquin).toBe(3); expect(c.flags.has('w:shotgun')).toBe(true); expect(txt).toMatch(/Escopeta/);
    const c2 = c.cb; take(c, { cb: 0, items: { shotgun: 1 } }); expect(c.cb).toBe(c2 + 280);
  });
});

describe('geometria de interiores', () => {
  const wall = [{ x0: 4, x1: 4.3, z0: -5, z1: 5 }], low = [{ x0: 4, x1: 5, z0: -5, z1: 5, y0: 0, y1: .7 }];
  it('un muro tapa el tiro y la vista; un mueble bajo no', () => {
    expect(rayBoxes(0, 0, 1, 0, wall)).toBeCloseTo(4, 5); expect(blockedSeg({ x: 0, z: 0 }, { x: 8, z: 0 }, wall)).toBe(true); expect(blockedSeg({ x: 0, z: 0 }, { x: 3, z: 0 }, wall)).toBe(false); expect(blockedSeg({ x: 0, z: 0 }, { x: 8, z: 0 }, low)).toBe(false);
  });
  it('los cuerpos no atraviesan muros ni muebles', () => { const p = { x: 3.9, z: 0 }; pushOut(p, .4, wall); expect(p.x).toBeLessThan(3.61); const q = { x: 4.5, z: 0 }; pushOut(q, .4, low); expect(q.x < 3.61 || q.x > 5.39).toBe(true); });
  it('solo los edificios hostiles tienen guardias y crecen con la superficie', () => { expect(guardCount('georgian_house', 400)).toBe(0); expect(guardCount('warehouse', 100)).toBe(1); expect(guardCount('warehouse', 2000)).toBe(5); });
  it('aparece lejos de la entrada y en salas validas', () => {
    const floors = [{ k: 0, rooms: [{ kind: 'stair', rect: { x0: 0, x1: 4, z0: 0, z1: 4 } }, { kind: 'office', rect: { x0: 10, x1: 20, z0: 0, z1: 10 } }], boxes: [] }]; const s = spawnSpots(floors, 3, seq(.1, .5, .9, .3, .7), { k: 0, x: 0, z: 0 });
    expect(s.length).toBeGreaterThan(0); for (const q of s) expect(q.x).toBeGreaterThan(10);
  });
  it('direccion local: yaw 0 mira a -z; el giro del edificio se descuenta', () => { const d = localDir(0, 0, 0); expect(d.z).toBeCloseTo(-1); expect(d.x).toBeCloseTo(0); const e = localDir(1, 0, 1); expect(e.z).toBeCloseTo(-1); });
});
