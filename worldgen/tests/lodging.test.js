/* Pulido 81: hoteles, pensiones y cuarteles (world.services), su interior con camas para dormir y la fachada. */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { generateWorld } from '../src/world.js';
import { worldDigest } from './helpers/worldHash.js';
import { FACTIONS } from '../src/factions.js';
import { planInterior } from '../src/interior/decorate.js';
import { validatePlan } from '../src/interior/validate.js';
import { InteriorController } from '../src/interior/controller.js';
import { buildServices } from '../src/serviceMesh.js';
const opt = { airfield: false, sea: false }, LOD = ['hotel', 'inn', 'barracks'];
const cnt = (w, k) => w.services.filter((s) => s.kind === k).length;

describe('alojamiento: planificacion', () => {
  for (const f of Object.keys(FACTIONS)) for (const sz of ['small', 'large']) it(`${f}/${sz}: hay hotel, pension y cuartel en edificios distintos`, () => {
    const w = generateWorld(11, f, { ...opt, citySize: sz });
    expect(cnt(w, 'hotel')).toBe(sz === 'large' ? 2 : 1); expect(cnt(w, 'inn')).toBe(sz === 'large' ? 3 : 1); expect(cnt(w, 'barracks')).toBeGreaterThanOrEqual(1);
    const ids = w.services.map((s) => s.buildingId); expect(new Set(ids).size).toBe(ids.length);
    for (const s of w.services.filter((q) => LOD.includes(q.kind))) { expect(s.name.length).toBeGreaterThan(5); expect(s.price).toBe(s.kind === 'hotel' ? 120 : s.kind === 'inn' ? 35 : 0); }
  }, 120000);
  it('es determinista, no toca el digest y hospital/comisaria no cambian de sitio al añadirlos', () => {
    const a = generateWorld(5, 'kurita', { ...opt, citySize: 'medium' }), b = generateWorld(5, 'kurita', { ...opt, citySize: 'medium' }), c = generateWorld(5, 'kurita', { ...opt, citySize: 'medium', services: false });
    expect(a.services).toEqual(b.services); expect(worldDigest(a)).toEqual(worldDigest(c));
    expect(a.services.filter((s) => s.kind === 'hospital' || s.kind === 'police').map((s) => s.buildingId)).toEqual(b.services.filter((s) => s.kind === 'hospital' || s.kind === 'police').map((s) => s.buildingId));
  }, 120000);
});

describe('alojamiento: interiores y dormir', () => {
  for (const f of ['davion', 'liao']) it(`${f}: planos validos con recepcion/habitaciones/literas y camas descansables`, () => {
    const w = generateWorld(13, f, { ...opt, citySize: 'large' });
    for (const s of w.services.filter((q) => LOD.includes(q.kind))) {
      const b = w.buildings.find((q) => q.id === s.buildingId), plan = planInterior(w, b); expect(plan.enterable).toBe(true); expect(validatePlan(plan)).toEqual([]);
      expect(plan.prog).toBe(s.kind === 'barracks' ? 'garrison' : s.kind); const kinds = new Set(); let rest = 0; for (let k = 0; k < plan.nFloors; k++) { const fl = plan.floor(k); for (const r of fl.rooms) kinds.add(r.kind); rest += fl.interact.filter((i) => i.kind === 'bed' && i.rest && i.svc === s.kind).length; }
      expect(rest).toBeGreaterThan(0);
      if (s.kind === 'barracks') { expect(kinds.has('barracks')).toBe(true); } else { expect(kinds.has('reception') || kinds.has('lobby')).toBe(true); expect(kinds.has('hotel_room')).toBe(true); }
    }
  }, 120000);
  it('una cama normal no se puede usar para dormir', () => {
    const w = generateWorld(7, 'davion', { ...opt, citySize: 'large' }), b = w.buildings.find((x) => x.archetype === 'georgian_house'), plan = planInterior(w, b); let beds = 0, rest = 0;
    for (let k = 0; k < plan.nFloors; k++) for (const i of plan.floor(k).interact) if (i.kind === 'bed') { beds++; if (i.rest) rest++; } expect(beds).toBeGreaterThan(0); expect(rest).toBe(0);
  });
  it('dormir: de noche amanece, de dia hay siesta, cobra mediante onSleep y se puede vetar', async () => {
    const w = generateWorld(7, 'davion', { ...opt, citySize: 'large' }), sv = w.services.find((s) => s.kind === 'hotel'), b = w.buildings.find((x) => x.id === sv.buildingId), scene = new THREE.Scene(); const tods = [];
    const v = { world: w, scene, sun: new THREE.DirectionalLight(), hemi: new THREE.HemisphereLight(), cam: new THREE.PerspectiveCamera(), pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, keys: {}, mode: 'walk', onGround: true, todKey: 'night', tod: { win: 0, hemi: 1 }, setTod(k) { tods.push(k); this.todKey = k; } };
    const c = new InteriorController(v); c.noWait = true; expect(await c.enter(b.id, { sync: true })).toBe(true);
    const bed = c.plan.floors().flatMap((f) => f.interact).find((i) => i.kind === 'bed' && i.rest); expect(bed).toBeTruthy(); const calls = [];
    c.onSleep = (q) => { calls.push(q); return false; }; c.sleep(bed); expect(calls.length).toBe(1); expect(calls[0]).toMatchObject({ kind: 'hotel', price: 120, from: 'night', to: 'morning' }); expect(tods.length).toBe(0);
    c.onSleep = (q) => { calls.push(q); }; c.sleep(bed); expect(v.todKey).toBe('morning'); expect(v.sun.visible).toBe(false); expect(c.busy).toBe(false);
    c.sleep(bed); expect(v.todKey).toBe('sunset'); expect(calls[calls.length - 1]).toMatchObject({ from: 'morning', to: 'sunset' }); c.exitNow(); c.dispose();
  }, 120000);
});

describe('alojamiento: fachada', () => {
  it('se construye sin WebGL para hotel, pension y cuartel', () => {
    const w = generateWorld(7, 'steiner', { ...opt, citySize: 'large' }), V = {}, g = new THREE.Group(), root = buildServices(V, w, g);
    expect(root.children.length).toBe(w.services.length + V.servicePads.length); expect(V.servicePads.length).toBeLessThanOrEqual(cnt(w, 'hospital'));
    for (const k of LOD) { const i = w.services.findIndex((s) => s.kind === k); expect(i).toBeGreaterThanOrEqual(0); let n = 0; root.children[i].traverse(() => n++); expect(n).toBeGreaterThan(8); }
  }, 120000);
});
