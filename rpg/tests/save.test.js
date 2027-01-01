import { describe, it, expect } from 'vitest';
import { saveGame, loadGame, clearGame } from '../src/save.js';
import { fromBuild, Character } from '../src/character.js';
import { give } from '../src/items.js';
const mem = () => { const m = {}; return { setItem: (k, v) => (m[k] = v), getItem: (k) => m[k] ?? null, removeItem: (k) => delete m[k] }; };
describe('guardado', () => {
  it('ida y vuelta: personaje, equipo, armas y terminales abiertos', () => {
    const st = mem(), c = fromBuild('hacker', 'H'); c.addXp(800); give(c, 'deck1'); give(c, 'chaleco1'); c.flags.add('w:rifle'); c.cb = 123;
    expect(saveGame(st, { ch: c, faction: 'kurita', seed: 9, terms: [{ id: 't0', state: 'open' }, { id: 't1', state: 'locked' }] })).toBe(true);
    const s = loadGame(st); expect(s.faction).toBe('kurita'); expect(s.open).toEqual(['t0']); const d = Character.from(s.ch);
    expect(d.level).toBe(c.level); expect(d.cb).toBe(123); expect(d.vest).toBe(.15); expect(d.skill('informatica')).toBe(c.skill('informatica')); expect(d.flags.has('w:rifle')).toBe(true);
  });
  it('datos corruptos o vacíos no rompen; borrar funciona', () => { const st = mem(); expect(loadGame(st)).toBe(null); st.setItem('bt_rpg_save_v1', '{mal'); expect(loadGame(st)).toBe(null); saveGame(st, { ch: fromBuild('soldado', 'S'), faction: 'davion', seed: 1 }); expect(loadGame(st)).toBeTruthy(); clearGame(st); expect(loadGame(st)).toBe(null); });
});
