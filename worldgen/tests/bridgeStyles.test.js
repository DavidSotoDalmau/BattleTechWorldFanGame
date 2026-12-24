import { describe, it, expect } from 'vitest';
import { buildBridge, BRIDGE_STYLE, bridgeClass, MAX_TRIS, SIDEWALK } from '../src/bridgeGeo.js';
import { generateWorld } from '../src/world.js';
/* Pulido 44: puentes por faccion (estructura visual; la cubierta no cambia de cota) */
const FS = ['kurita', 'liao', 'davion', 'steiner', 'marik'];
/* rio sintetico a lo largo de z=0 cruzado en x: agua en |x|<30 con lecho a -3.2, orillas a 1.5 */
const river = (x) => { const d = Math.abs(x); return d < 30 ? -3.2 * (1 - (d / 30) ** 2) : 1.5 + (d - 30) * .04; };
const mk = (f, L, W, seed = 3, y = 2.5, y2 = y) => ({ A: { x: -L / 2, z: 0, y }, B: { x: L / 2, z: 0, y: y2 }, width: W, faction: f, seed, id: 'road_0001', heightAt: (x) => river(x) });
/* proyeccion de un vertice de mundo al marco local del puente (A=(-L/2,0), u hacia +x, v=(−uz,ux)=(0,1)*... con uz=0,ux=1 => v=z) */
function local(o, L, x, y, z) { const u = x + L / 2, v = z, yA = Math.max(1.2, o.A.y) + .75, yB = Math.max(1.2, o.B.y) + .75; return [u, v, y - (yA + (yB - yA) * u / L)]; }
function stats(o, r, L) {
  let nan = 0, umin = 1e9, umax = -1e9, clear = Infinity; const cw = (o.width - 2 * SIDEWALK) / 2;
  for (const { geo } of r.parts) { const p = geo.attributes.position, c = geo.attributes.color, nn = geo.attributes.normal; for (const a of [p.array, c.array, nn.array]) for (const x of a) if (!Number.isFinite(x)) nan++;
    for (let i = 0; i < p.count; i += 3) { let vmn = 1e9, vmx = -1e9, hmn = 1e9, hmx = -1e9; for (let k = 0; k < 3; k++) { const [u, v, h] = local(o, L, p.getX(i + k), p.getY(i + k), p.getZ(i + k)); umin = Math.min(umin, u); umax = Math.max(umax, u); vmn = Math.min(vmn, v); vmx = Math.max(vmx, v); hmn = Math.min(hmn, h); hmx = Math.max(hmx, h); }
      if (vmx > -cw + .01 && vmn < cw - .01 && hmx > .25) clear = Math.min(clear, hmn); } }
  return { nan, umin, umax, clear };
}
const hash = (r) => { let h = 0; for (const { kind, geo } of r.parts) { h = (h * 31 + kind.length) | 0; for (const a of [geo.attributes.position.array, geo.attributes.color.array]) for (const x of a) h = (Math.imul(h, 16777619) ^ Math.round(x * 1000)) | 0; } return h; };
const LS = [12, 24.9, 25, 45, 46, 70, 130, 200], WS = [12, 22, 30];

describe('puentes por faccion (sinteticos)', () => {
  const table = [];
  for (const f of FS) it(`${f}: sin NaN, bbox, presupuesto y holgura`, () => {
    for (const L of LS) for (const W of WS) for (const seed of [1, 2, 3]) {
      const o = mk(f, L, W, seed), r = buildBridge(o), s = stats(o, r, L);
      expect(s.nan, `${f} L${L} W${W}`).toBe(0); expect(r.meta.nan).toBe(0);
      expect(s.umin).toBeGreaterThan(-1.2); expect(s.umax).toBeLessThan(L + 1.2);
      expect(r.meta.tris).toBeLessThanOrEqual(MAX_TRIS); let t = 0; for (const p of r.parts) t += p.geo.attributes.position.count / 3; expect(t).toBe(r.meta.tris);
      expect(s.clear, `${f} L${L} W${W} s${seed}`).toBeGreaterThanOrEqual(5); expect(r.meta.clearance).toBeGreaterThanOrEqual(5);
      if (seed === 1 && W === 22) table.push(`${f} L${L} ${r.meta.structure} ${r.meta.tris}`);
    }
  }, 120000);
  it('informe de triangulos por estilo y longitud', () => { console.log('\n' + table.join('\n')); expect(true).toBe(true); });
  for (const f of FS) it(`${f}: estilo en metadatos y estructura segun longitud`, () => {
    const exp = { kurita: { short: ['beam'], mid: ['arch', 'beam'], long: ['piers'] }, liao: { short: ['slab'], mid: ['arch', 'slab'], long: ['arches', 'arch', 'slab'] }, davion: { short: ['slab'], mid: ['arch', 'slab'], long: ['arches', 'arch', 'slab'] },
      steiner: { short: ['girder'], mid: ['truss'], long: ['truss-continuous'] }, marik: { short: ['box-girder'], mid: ['tied-arch'], long: ['suspension'] } }[f];
    for (const L of LS) { const m = buildBridge(mk(f, L, 22)).meta; expect(m.style).toBe(BRIDGE_STYLE[f]); expect(m.cls).toBe(bridgeClass(L)); expect(exp[m.cls]).toContain(m.structure); }
  });
  it('determinismo y variacion por semilla', () => {
    for (const f of FS) { expect(hash(buildBridge(mk(f, 60, 22, 5)))).toBe(hash(buildBridge(mk(f, 60, 22, 5)))); const hs = new Set(); for (let s = 1; s <= 8; s++) hs.add(hash(buildBridge(mk(f, 60, 22, s)))); expect(hs.size, f).toBeGreaterThan(1); }
  });
  it('pilas hasta el lecho y estribos bajo el terreno', () => {
    for (const f of FS) for (const L of [60, 130]) { const m = buildBridge(mk(f, L, 22)).meta; for (const p of [...m.piers, ...m.abutments]) expect(p.base).toBeLessThanOrEqual(p.bed + 1e-6); if (L === 60) expect(m.abutments.length).toBeGreaterThan(0); }
    expect(buildBridge(mk('davion', 130, 22)).meta.piers.length).toBeGreaterThan(0); expect(buildBridge(mk('marik', 130, 22)).meta.piers.length).toBeGreaterThan(0);
  });
  it('la cota de la cubierta no cambia (formula antigua) y el asfalto queda a +.1', () => {
    for (const f of FS) for (const [y, y2] of [[2.5, 2.5], [6.8, 4.4], [.3, 2.2]]) { const o = mk(f, 90, 22, 2, y, y2), r = buildBridge(o); expect(r.meta.deckA).toBeCloseTo(Math.max(1.2, y) + .75, 6); expect(r.meta.deckB).toBeCloseTo(Math.max(1.2, y2) + .75, 6);
      let ok = false; for (const { geo } of r.parts) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const [u, v, h] = local(o, 90, p.getX(i), p.getY(i), p.getZ(i)); if (Math.abs(u + .4) < 1e-4 && Math.abs(Math.abs(v) - (22 - 5.2) / 2) < 1e-4 && Math.abs(h - .1) < 1e-4) ok = true; } } expect(ok).toBe(true); }
  });
});

describe('puentes del mundo (semillas 11-14)', () => {
  for (const f of FS) it(`${f}: cota de cubierta intacta, presupuesto y estilo`, () => {
    for (let s = 11; s <= 14; s++) { const w = generateWorld(s, f), N = w.roads.nodes;
      for (const e of w.roads.edges) if (e.bridge) { const A = N[e.a], B = N[e.b], o = { A, B, width: e.width, length: e.length, faction: f, seed: w.seed, id: e.id, heightAt: (x, z) => w.terrain.heightAt(x, z) }, r = buildBridge(o);
        expect(r.meta.deckA).toBe(Math.max(1.2, A.y) + .75); expect(r.meta.deckB).toBe(Math.max(1.2, B.y) + .75); expect(r.meta.style).toBe(BRIDGE_STYLE[f]); expect(r.meta.tris).toBeLessThanOrEqual(MAX_TRIS); expect(r.meta.nan).toBe(0); expect(r.meta.clearance).toBeGreaterThanOrEqual(5);
        for (const p of [...r.meta.piers, ...r.meta.abutments]) expect(p.base).toBeLessThanOrEqual(p.bed + 1e-6); console.log(`mundo ${f} ${s} ${e.id} L${e.length.toFixed(0)} W${e.width.toFixed(0)} ${r.meta.structure} ${r.meta.tris}t`); } }
  }, 300000);
});
