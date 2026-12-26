import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Destruct, bidOf } from '../src/play/destruct.js';

const fxStub = { dust() {}, explode() {}, spark() {}, smokeAt() {}, debris() {} };
function scene(buildings) {
  /* una malla fundida con 2 edificios (cajas) etiquetados con 'bid', como en viewer.js */
  const sc = new THREE.Scene(), pos = [], bid = []; buildings.forEach((b, i) => { const g = new THREE.BoxGeometry(b.dimensions.width, b.dimensions.height, b.dimensions.depth).toNonIndexed(); g.translate(b.position.x, b.position.y + b.dimensions.height / 2, b.position.z); const p = g.attributes.position.array; for (let k = 0; k < p.length; k++) pos.push(p[k]); for (let k = 0; k < p.length / 3; k++) bid.push(bidOf(i)); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('bid', new THREE.Float32BufferAttribute(bid, 1)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); sc.add(m); return { sc, m, geo };
}
const mkB = (x, z, h = 30) => ({ position: { x, y: 0, z }, rotation: 0, dimensions: { width: 12, height: h, depth: 12 }, tactical: {}, archetype: 'tower' });

describe('edificios destruibles', () => {
  const bs = [mkB(0, 0), mkB(40, 0)], { sc, geo } = scene(bs);
  const grid = new Map([['0,0', [bs[0], bs[1]]]]), v = { scene: sc, world: { buildings: bs, terrain: { heightAt: () => 0 } }, grid };
  const d = new Destruct(v, fxStub, { cx: 20, cz: 0, half: 150 });
  it('registra los edificios del trozo con vida proporcional', () => { expect(d.total).toBe(2); expect(d.entries[0].max).toBeGreaterThanOrEqual(600); });
  it('un rayo acierta al edificio y el terreno lo cubre si esta detras', () => {
    const r = d.raycast({ x: 0, y: 10, z: -60 }, { x: 0, y: 0, z: 1 }); expect(r.entry).toBe(d.entries[0]); expect(r.t).toBeCloseTo(54, 2); const s = d.raycast({ x: 0, y: 10, z: -60 }, { x: 0, y: 0, z: -1 }, 100); expect(s).toBeNull();
    const t = d.raycast({ x: 20, y: 40, z: -30 }, { x: 0, y: -.707, z: .707 }); expect(t.entry).toBeNull(); expect(t.point.y).toBeCloseTo(0, 1);
  });
  it('la vida baja con daño, el edificio cae solo el suyo y quita su colisión', () => {
    const e0 = d.entries[0], e1 = d.entries[1]; d.damage(e0, 300, null); expect(e0.state).toBe('ok'); expect(d.ratio(e0)).toBeLessThan(1);
    const before = geo.attributes.position.array.slice(); d.damage(e0, 1e5, null); expect(e0.state).toBe('falling'); expect(grid.get('0,0')).not.toContain(bs[0]); expect(grid.get('0,0')).toContain(bs[1]); expect(e0.parts[0].I.length).toBe(36);
    for (let i = 0; i < 400; i++) d.update(1 / 60); expect(e0.state).toBe('rubble'); expect(d.destroyed).toBe(1);
    const a = geo.attributes.position.array; let top0 = -1, top1 = -1; for (let k = 0; k < a.length / 3; k++) { if (k < 36) top0 = Math.max(top0, a[k * 3 + 1]); else top1 = Math.max(top1, a[k * 3 + 1]); } expect(top0).toBeLessThan(5); expect(top1).toBeCloseTo(30, 3); /* el vecino ni se toca */
    for (let k = 36 * 3; k < a.length; k++) expect(a[k]).toBe(before[k]); expect(e1.state).toBe('ok');
  });
  it('la explosion daña por distancia', () => { const e1 = d.entries[1], h = e1.hp; d.splash(40 + 7, 5, 0, 14, 400); expect(e1.hp).toBeLessThan(h); const h2 = e1.hp; d.splash(200, 5, 0, 14, 400); expect(e1.hp).toBe(h2); });
});
