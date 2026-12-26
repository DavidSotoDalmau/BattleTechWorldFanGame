import { PAD_CLASS } from '../src/padLayout.js';
import { describe, it, expect } from 'vitest';
import { generatePlanet } from '../src/planet/planet.js';
import { generateWorld } from '../src/world.js';
import { cityEmbedFrame, cityRefHeight, cityToPlanet, planetToCity, makeCityHook, blendHeight, roadEnds, padTarget, landingPlan, takeoffPlan, classifyTouchdown, manualStep, squareSD, embeds, RING, TOUCH_VV, villagePadSite, makeDiscHook } from '../src/planet/landing.js';
import { worldDigest } from './helpers/worldHash.js';

/* Pulido 63: descenso e incrustacion (puro, sin THREE). Planeta de 40 km para que el fichero sea rapido. */
const planet = generatePlanet({ radio: 40, seed: 3, clima: 'templado', edad: 'normal' });
const cities = planet.settle.list.filter(embeds);
const city = cities[0];
const cfg = (size) => ({ citySize: size, airfield: false, sea: false });
const worlds = new Map(); const W = (c, size) => { const k = c.id + size; if (!worlds.has(k)) worlds.set(k, generateWorld(c.citySeed, c.faction, cfg(size))); return worlds.get(k); };

describe('marco de incrustacion', () => {
  it('determinista y con ejes ortonormales', () => {
    const a = cityEmbedFrame(planet, city), b = cityEmbedFrame(planet, city);
    expect(a).toEqual(b); expect(a.citySeed).toBe(city.citySeed);
    const d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; expect(Math.abs(d(a.ex, a.up))).toBeLessThan(1e-9); expect(Math.abs(d(a.ez, a.ex))).toBeLessThan(1e-9); expect(Math.abs(d(a.ez, a.up))).toBeLessThan(1e-9);
    const p = cityToPlanet({ ...a, hRef: 7 }, 120, 12, -80), q = planetToCity({ ...a, hRef: 7 }, p); expect(q[0]).toBeCloseTo(120, 6); expect(q[1]).toBeCloseTo(12, 6); expect(q[2]).toBeCloseTo(-80, 6);
  });
  it('la semilla de la ciudad depende solo de (semilla, id) y es estable', () => {
    const p2 = generatePlanet({ radio: 40, seed: 3, clima: 'templado', edad: 'normal' }); expect(p2.settle.list.map((s) => s.citySeed)).toEqual(planet.settle.list.map((s) => s.citySeed));
  });
});

describe('continuidad de altura planeta <-> ciudad (anillo de 64 muestras en el borde de la huella)', () => {
  for (const size of ['small', 'medium', 'large', 'metropolis']) it(size, () => {
    const w = W(city, size), T = w.terrain, f = cityEmbedFrame(planet, city, { size }); f.hRef = cityRefHeight(T); expect(T.size).toBe(f.sizeM);
    const hook = makeCityHook(f, T), F = planet.F; F.cityHook = hook;
    try {
      let worst = 0, worstIn = 0; const half = f.half, P = [0, 0, 0];
      for (let i = 0; i < 64; i++) { const u = i / 64 * 4, side = Math.floor(u), t = (u - side) * 2 - 1; const [x, z] = [[half, t * half], [-t * half, half], [-half, -t * half], [t * half, -half]][side];
        const surfCity = (() => { cityToPlanet(f, x, T.heightAt(x, z), z, P); return Math.hypot(P[0], P[1], P[2]) - f.R; })();
        const d = Math.hypot(...cityToPlanet(f, x, T.heightAt(x, z), z, [0, 0, 0])); const dir = [P[0] / d, P[1] / d, P[2] / d];
        worst = Math.max(worst, Math.abs(F.height(dir[0], dir[1], dir[2], 3) - surfCity));
        // un metro dentro y un metro fuera: sin salto
        for (const e of [-1, 1]) { const xx = x + Math.sign(x) * e * (Math.abs(x) === half ? 1 : 0), zz = z + Math.sign(z) * e * (Math.abs(z) === half ? 1 : 0); cityToPlanet(f, xx, T.heightAt(xx, zz), zz, P); const n = Math.hypot(...P); worstIn = Math.max(worstIn, Math.abs(F.height(P[0] / n, P[1] / n, P[2] / n, 3) - (n - f.R))); }
      }
      expect(worst).toBeLessThan(.5); expect(worstIn).toBeLessThan(1.6);
      // lejos de la huella el planeta vuelve a ser el natural
      const far = cityToPlanet(f, f.half + f.margin + 200, 0, 0, [0, 0, 0]), n = Math.hypot(...far); F.cityHook = null; const nat = F.height(far[0] / n, far[1] / n, far[2] / n, 3); F.cityHook = hook; expect(Math.abs(F.height(far[0] / n, far[1] / n, far[2] / n, 3) - nat)).toBeLessThan(1e-6);
    } finally { F.cityHook = null; }
  }, 120000);
  it('blendHeight: dentro ciudad (menos el desfase), fuera natural', () => {
    expect(blendHeight(50, 20, 10000)).toBeCloseTo(50, 9); expect(blendHeight(50, 20, 0)).toBeCloseTo(20, 9); expect(blendHeight(50, 20, -100)).toBeCloseTo(20 - 1.5, 9); expect(squareSD(10, 10, 100)).toBeLessThan(0);
  });
});

describe('espaciopuerto y carreteras', () => {
  it('el centro del pad cae dentro del anillo de aterrizaje de la ciudad generada (cualquier tamano con pad)', () => {
    for (const size of ['medium', 'large', 'metropolis']) { const w = W(city, size), pad = padTarget(w, 1); expect(pad, size).toBeTruthy(); expect(pad.r).toBe(PAD_CLASS[size].ring);
      const plan = landingPlan(planet, city, pad, { frame: Object.assign(cityEmbedFrame(planet, city, { size }), { hRef: cityRefHeight(w.terrain) }) }); const f = plan.frame, tp = cityToPlanet(f, pad.x, pad.y, pad.z, [0, 0, 0]);
      const k = plan.touchdown, up = k.dir, rel = [k.pos[0] - tp[0], k.pos[1] - tp[1], k.pos[2] - tp[2]], lat = Math.hypot(...rel.map((v, i) => v - up[i] * (rel[0] * up[0] + rel[1] * up[1] + rel[2] * up[2]))); expect(lat).toBeLessThan(RING); expect(lat).toBeLessThan(2); }
  }, 120000);
  it('la carretera de llegada termina en el borde de la huella', () => {
    let tested = 0;
    for (const c of cities) { const f = cityEmbedFrame(planet, c), ends = roadEnds(planet, f); if (!ends.length) continue; tested++;
      for (const e of ends) { expect(squareSD(e.x, e.z, f.half)).toBeGreaterThanOrEqual(0); expect(squareSD(e.x, e.z, f.half)).toBeLessThan(60); expect(Math.hypot(e.tx, e.tz)).toBeCloseTo(1, 6); } }
    expect(tested).toBeGreaterThan(0);
  });
  it('campo marcado de pueblo: determinista, seco y con ancho para el anillo', () => {
    const v = planet.settle.list.find((s) => s.cat === 2), a = villagePadSite(planet, v), b = villagePadSite(planet, v); expect(a).toEqual(b); expect(a.hc).toBeGreaterThan(2); const hk = makeDiscHook(a); expect(hk.surface(a.up[0], a.up[1], a.up[2])).toBeCloseTo(a.hc, 6);
  });
});

describe('trayectoria', () => {
  const w = W(city, 'large'), T = w.terrain, f = Object.assign(cityEmbedFrame(planet, city), { hRef: cityRefHeight(T) }), pad = padTarget(w, 1), plan = landingPlan(planet, city, pad, { frame: f }), plan2 = landingPlan(planet, city, pad, { frame: f });
  it('determinista (mismas claves)', () => { expect(plan.keys.length).toBe(plan2.keys.length); for (let i = 0; i < plan.keys.length; i += 20) expect(plan.keys[i].pos).toEqual(plan2.keys[i].pos); expect(plan.duration).toBe(60); });
  it('toca el suelo a < 3 m/s y sin atravesar el terreno (con la ciudad incrustada)', () => {
    const F = planet.F; F.cityHook = makeCityHook(f, T); let minClear = 1e9;
    try { for (const k of plan.keys) { const n = Math.hypot(...k.pos), d = [k.pos[0] / n, k.pos[1] / n, k.pos[2] / n]; let g = F.height(d[0], d[1], d[2], 8); const s = F.cityHook.surface(d[0], d[1], d[2]); if (s != null) g = Math.max(g, s); const clear = n - planet.P.R - g - plan.contact; if (k.t < plan.t5) minClear = Math.min(minClear, clear); expect(clear).toBeGreaterThan(-.8); } } finally { F.cityHook = null; }
    expect(minClear).toBeGreaterThan(20);
    const td = plan.touchdown; expect(Math.abs(td.vv)).toBeLessThan(TOUCH_VV); expect(td.alt).toBeLessThan(.5); expect(classifyTouchdown({ vv: td.vv, dist: 1, hv: 0 }).ok).toBe(true);
    expect(classifyTouchdown({ vv: -4, dist: 1 }).ok).toBe(false); expect(classifyTouchdown({ vv: -1, dist: 90 }).ok).toBe(false);
  });
  it('plasma solo en la atmosfera alta, tren fuera al final, despegue = inverso', () => {
    const H = planet.P.R * .06; for (const k of plan.keys) { if (k.alt < .25 * H || k.alt > 2 * H) expect(k.plasma).toBeLessThan(.05); } expect(Math.max(...plan.keys.map((k) => k.plasma))).toBeGreaterThan(.5);
    expect(plan.keys[0].gear).toBe(0); expect(plan.touchdown.gear).toBe(1); const up = takeoffPlan(plan); expect(up.at(0).alt).toBeCloseTo(plan.touchdown.alt, 3); expect(up.at(60).alt).toBeGreaterThan(5000); expect(up.at(30).plasma).toBe(0);
  });
  it('vuelo manual: la asistencia mantiene la altura sin teclas y consume combustible', () => {
    const k = plan.at(55), s = { p: k.pos.slice(), v: [0, 0, 0], fwd: [0, 0, 1], pitch: 0, fuel: 80, thr: .5 }; const up0 = Math.hypot(...s.p); for (let i = 0; i < 300; i++) manualStep(s, {}, 1 / 30, { alt: 100, H: 2400, assist: true });
    expect(Math.abs(Math.hypot(...s.p) - up0)).toBeLessThan(2); expect(s.fuel).toBeLessThan(80);
  });
});

describe('la ciudad incrustada no altera las ciudades normales', () => {
  it('desktopHash identico antes y despues de generar una ciudad incrustada', () => {
    const base = worldDigest(generateWorld(11, 'kurita', { airfield: false, parks: false })); W(cities[cities.length - 1], 'medium'); expect(worldDigest(generateWorld(11, "kurita", { airfield: false, parks: false }))).toEqual(base);
  }, 120000);
});
