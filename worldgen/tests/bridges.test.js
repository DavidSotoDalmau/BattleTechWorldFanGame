import { describe, it, expect } from 'vitest';
import { generateWorld } from '../src/world.js';
/* Pulido 42: todo puente cruza de orilla a orilla (extremos en tierra y conectados a la red) */
const FS = ['davion', 'kurita', 'marik', 'liao', 'steiner'];
function rotos(w) {
  const dg = new Map(); w.roads.edges.forEach((e) => { for (const v of [e.a, e.b]) dg.set(v, (dg.get(v) || 0) + 1); });
  const bad = []; for (const e of w.roads.edges) if (e.bridge) for (const v of [e.a, e.b]) { const n = w.roads.nodes[v]; if (w.terrain.heightAt(n.x, n.z) < .2 || dg.get(v) < 2) bad.push(e.id); }
  return bad;
}
describe('puentes completos', () => {
  it('steiner 12 (caso del bug): sin puentes rotos', () => { expect(rotos(generateWorld(12, 'steiner'))).toEqual([]); }, 120000);
  for (const f of FS) it(`${f} semillas 11-14: extremos en tierra y conectados`, () => { for (let s = 11; s <= 14; s++) expect(rotos(generateWorld(s, f))).toEqual([]); }, 300000);
});
