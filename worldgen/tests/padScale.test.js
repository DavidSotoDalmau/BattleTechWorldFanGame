import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';
import { padLayout, padMetrics, PAD, LEOPARD, LEOPARD_OUTLINE } from '../src/padLayout.js';
import { buildParts } from '../src/buildingGeo.js';
import { padIntrusions, padSite, padFrame, inForbidden, samplePoly } from './helpers/padMeasure.js';

/* Pulido 53: espaciopuerto a escala de una DropShip Leopard (CV 70,2 x 53 m; Leopard 65,5 x 51,6 m), sin calzadas que lo atraviesen. */
const SEEDS = [11, 12, 14], FACS = Object.keys(FACTIONS), cache = new Map();
const W = (f, s, cfg) => { const k = f + ':' + s + ':' + (cfg ? 'c' : ''); if (!cache.has(k)) cache.set(k, generateWorld(s, f, cfg)); return cache.get(k); };

describe('pad: disposicion y escala (puro)', () => {
  const m = padMetrics(PAD.W, PAD.D);
  it('dos circulos de >= 100 m de diametro', () => { expect(m.layout.circles.length).toBe(2); for (const c of m.layout.circles) expect(c.r * 2).toBeGreaterThanOrEqual(100); expect(m.layout.circles.map((c) => c.n)).toEqual([1, 2]); });
  it('una Leopard CV (diagonal 88 m, cualquier rumbo) cabe con >= 10 m de margen por lado en cada circulo', () => { for (const c of m.layout.circles) { expect(c.r - Math.hypot(LEOPARD.cvLen, LEOPARD.cvWid) / 2).toBeGreaterThanOrEqual(10); expect(c.r - LEOPARD.cvLen / 2).toBeGreaterThanOrEqual(15); } });
  it('entre anillos >= 20 m libres; objetos a >= 15 m del anillo; circulos dentro de la plataforma', () => { expect(m.ringGap).toBeGreaterThanOrEqual(20); expect(m.objGap).toBeGreaterThanOrEqual(15); expect(m.edgeGap).toBeGreaterThanOrEqual(8); });
  it('huella total minima 260 x 170', () => { expect(PAD.W).toBeGreaterThanOrEqual(260); expect(PAD.D).toBeGreaterThanOrEqual(170); });
  it('la silueta Leopard mide 65,5 x 51,6 m y cabe en el circulo 1', () => { const xs = LEOPARD_OUTLINE.map((p) => p[0]), zs = LEOPARD_OUTLINE.map((p) => p[1]); expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(LEOPARD.wid, 1); expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(LEOPARD.len, 1); for (const p of LEOPARD_OUTLINE) expect(Math.hypot(p[0], p[1])).toBeLessThan(PAD.RING - 15); });
  it('modo modular: huella menor => circulo grande + pequeno (sin NaN)', () => { const L = padLayout(240, 170); expect(L.circles.length).toBe(2); expect(L.circles[0].big).toBe(true); expect(L.circles[1].big).toBe(false); for (const c of L.circles) expect([c.x, c.z, c.r].every(Number.isFinite)).toBe(true); for (const [w, d] of [[30, 28], [156, 130], [100, 100]]) { const l = padLayout(w, d); expect(l.circles.length).toBeGreaterThanOrEqual(1); expect(l.objects.every((o) => Number.isFinite(o.x) && Number.isFinite(o.z))).toBe(true); } });
  it('geometria: sin NaN, numeros 1 y 2, triangulos <= +10 % sobre el pad anterior (12.308)', () => {
    const parts = buildParts({ archetype: 'landing_pad', seed: 5, dimensions: { width: PAD.W, height: 6, depth: PAD.D } }, { wall: ['#999'], roof: ['#444'] }, {}); let t = 0;
    for (const p of parts) { const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) throw new Error('NaN en landing_pad'); t += a.length / 9; }
    expect(t).toBeLessThanOrEqual(12308 * 1.1); expect(parts.length).toBeGreaterThan(300);
  });
});

for (const f of FACS) describe('pad en el mundo ' + f, () => {
  for (const s of SEEDS) it(`${f}:${s} tamaño, emplazamiento y 0 cruces (con y sin aerodromo)`, () => {
    for (const cfg of [undefined, { airfield: false }]) { const w = W(f, s, cfg), r = padIntrusions(w), pad = r.pad;
      expect(pad.dimensions.width).toBeGreaterThanOrEqual(260); expect(pad.dimensions.depth).toBeGreaterThanOrEqual(170);
      expect(r.hits, JSON.stringify(r.hits)).toEqual([]);
      const st = padSite(w); expect(st.water).toBe(0); expect(st.outside).toBe(0); expect(st.nan).toBe(0); expect(st.buildings).toBe(0); expect(st.maxSlope).toBeLessThan(.15); expect(st.maxDh).toBeLessThan(.5);
      expect(w.padAccess.length).toBe(1); for (const [x, z] of w.padAccess[0].pts) expect(Number.isFinite(x) && Number.isFinite(z)).toBe(true);
    }
  }, 240000);
  it(`${f}: la calle de rodaje enlaza con la puerta y la calzada de acceso`, () => {
    for (const s of SEEDS) { const w = W(f, s), af = w.airfields.find((a) => a.kind === 'fighter'), lk = af.taxiways.find((t) => t.kind === 'link'), F = padFrame(w.buildings.find((b) => b.archetype === 'landing_pad')), acc = w.padAccess[0];
      expect(af.linkedToPad).toBe(true); expect(lk).toBeTruthy(); const end = lk.pts[lk.pts.length - 1], [lx, lz] = F.local(end[0], end[1]);
      expect(Math.abs(lx)).toBeLessThan(1); expect(Math.abs(lz - (F.d / 2 + 2))).toBeLessThan(1); /* acaba en la puerta */
      expect(Math.hypot(end[0] - acc.pts[0][0], end[1] - acc.pts[0][1])).toBeLessThan(1.5); /* y coincide con el arranque de la calzada de acceso */
      for (const p of samplePoly(lk.pts, 2)) { expect(Number.isFinite(p[0]) && Number.isFinite(p[1])).toBe(true); expect(inForbidden(F, p[0], p[1])).toBe(false); }
      expect(af.padLink.length).toBeGreaterThan(100); }
  }, 240000);
});
