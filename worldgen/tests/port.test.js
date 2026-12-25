import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { PORT_STYLE } from '../src/port.js';
import { measurePort, diffAgainst } from './helpers/portMeasure.js';
import { worldDigest } from './helpers/worldHash.js';

/* Pulido 55: puerto maritimo. Mar de serie solo en Marik; config.sea=true lo fuerza en las demas facciones (airfield:false = solo ciudad + puerto, mas rapido). */
const SEEDS = [11, 12, 14];
/* semillas/facciones con mar forzado donde la costa no ofrece tramo valido (la calzada costera lo ocupa): se documenta, no es fallo. Marik (mar de serie) debe tener puerto siempre. */
const NO_SITE = new Set(['kurita:14', 'steiner:12', 'liao:14', 'liao:11']);
const cfg = (f) => ({ sea: true, airfield: false });
describe('puerto: presencia, medidas y limites', () => {
  for (const f of Object.keys(FACTIONS)) for (const s of SEEDS) it(`${f}:${s} (sea:true)`, () => {
    const w = generateWorld(s, f, cfg(f)), m = measurePort(w);
    expect(w.terrain.coastX).not.toBeNull();
    if (NO_SITE.has(f + ':' + s)) { expect(f).not.toBe('marik'); expect(m.present).toBe(false); expect(w.portStats.reason).toBeTruthy(); return; }
    expect(m.present, 'puerto presente con mar: ' + (m.reason || '')).toBe(true);
    expect(m.style).toBe(PORT_STYLE[f]);
    expect(m.counts.piers).toBeGreaterThanOrEqual(1); expect(m.counts.cranes).toBeGreaterThanOrEqual(1); expect(m.counts.cranes).toBeLessThanOrEqual(4);
    expect(m.counts.ships).toBeGreaterThanOrEqual(3); expect(m.counts.ships - m.counts.outer).toBeLessThanOrEqual(8); expect(m.counts.outer).toBeGreaterThanOrEqual(1); expect(m.counts.outer).toBeLessThanOrEqual(3);
    expect(m.counts.containers).toBeGreaterThan(100); expect(m.counts.buildings).toBeGreaterThanOrEqual(1); expect(m.frontage).toBeGreaterThanOrEqual(248); expect(m.frontage).toBeLessThanOrEqual(400);
    /* patio plano, sin edificios ni calzadas de la ciudad debajo, nada de lo viejo encima */
    expect(m.yardDev).toBeLessThan(.02); expect(m.overlapBuildings).toBe(0); expect(m.overlapAccessBuildings).toBe(0); expect(m.overlapRoads).toBe(0); expect(m.propsOnYard).toBe(0); expect(m.propsOnAccess).toBe(0);
    /* agua: contenedores/estructuras solo sobre tierra o plataforma; barcos solo sobre agua, sin chocar */
    expect(m.objectsOnWater).toBe(0); expect(m.shipsOnLand).toBe(0); expect(m.shipOverlaps).toBe(0); expect(m.shipPierOverlaps).toBe(0); expect(m.shipBreakwaterOverlaps).toBe(0); expect(m.shipsShallow).toBe(0);
    expect(m.ownOverlaps, m.ownOverlapPairs.join(',')).toBe(0); expect(m.containersOnStructures).toBe(0);
    /* acceso conectado a la red, con rasante practicable y coherente con el terreno remodelado */
    expect(m.access.endOnRoad).toBe(true); expect(m.access.startAtYard).toBe(true); expect(m.access.grade).toBeLessThan(.24); expect(m.access.maxSlope).toBeLessThan(.4); expect(m.access.heightDev).toBeLessThan(1.1); expect(m.access.roadContacts).toBe(0);
    expect(m.nan).toBe(0);
  }, 240000);
  it('determinista: misma semilla = mismo puerto', () => { const a = worldDigest(generateWorld(12, 'marik', { airfield: false })), b = worldDigest(generateWorld(12, 'marik', { airfield: false })); expect(a).toEqual(b); expect(a.port).toBeTruthy(); }, 240000);
  it('config.port=false: ciudad sola; config.sea=false: sin mar ni puerto; Marik de serie tiene puerto', () => {
    const a = generateWorld(11, 'marik', { airfield: false, port: false }); expect(a.port).toBeNull(); expect(a.terrain.coastX).not.toBeNull();
    const b = generateWorld(11, 'marik', { airfield: false, sea: false }); expect(b.port).toBeNull(); expect(b.terrain.coastX).toBeNull();
    const c = generateWorld(11, 'marik', { airfield: false }); expect(c.port).toBeTruthy();
    const d = generateWorld(11, 'kurita', { airfield: false }); expect(d.port).toBeNull(); expect(d.terrain.coastX).toBeNull();
  }, 240000);
  it('la ciudad solo cambia en la huella del puerto y su acceso (marik:14, steiner:11)', () => {
    for (const [f, s, c] of [['marik', 14, {}], ['steiner', 11, { sea: true }]]) { /* Pulido 57: parks:false en ambos (los parques se planifican despues del puerto sobre los solares libres, asi que su reparto cambia con el puerto y metia arboles/farolas ajenos a su huella) */ const w1 = generateWorld(s, f, { ...c, airfield: false, parks: false }), w0 = generateWorld(s, f, { ...c, airfield: false, parks: false, port: false }), d = diffAgainst(w1, w0);
      expect(d.terrainCellsChanged).toBeGreaterThan(100); expect(d.terrainCellsOutsideZone).toBe(0); expect(d.removedOutsideZone).toBeLessThanOrEqual(2); expect(d.addedNotPort).toBe(0); expect(d.oldBuildingsMoved).toBe(0); expect(d.propsRemovedOutsideZone).toBe(0); expect(d.propsAddedNotPortLamp).toBe(0);
      expect(w1.roads.edges.length).toBe(w0.roads.edges.length); expect(w1.roads.nodes.length).toBe(w0.roads.nodes.length); } }, 240000);
});
