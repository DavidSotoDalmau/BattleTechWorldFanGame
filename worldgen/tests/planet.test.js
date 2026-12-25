import { describe, it, expect } from 'vitest';
import { generatePlanet } from '../src/planet/planet.js';
import { buildPatch, GRID, NV, maxLevelFor, spacingOf, patchCenterDir } from '../src/planet/chunk.js';
import { faceDir, dirToFace } from '../src/planet/cubesphere.js';
import { CLIMA_IDS, EDAD_IDS } from '../src/planet/climate.js';
import { CATS } from '../src/planet/settlements.js';
import { ROAD_KINDS } from '../src/planet/roads.js';

/* Prototipo de planeta (Pulido 62): radio pequeño (40 km, malla de 48x48x6) para que el fichero entero tarde < 2 min. */
const cache = new Map();
const P = (o) => { const k = JSON.stringify(o); if (!cache.has(k)) cache.set(k, generatePlanet({ radio: 40, ...o })); return cache.get(k); };
const base = { seed: 3, clima: 'templado', edad: 'normal' };

describe('determinismo', () => {
  it('misma semilla y parametros = mismo planeta bit a bit (huella global y alturas)', () => {
    const a = generatePlanet({ radio: 40, ...base }), b = generatePlanet({ radio: 40, ...base });
    expect(a.digest).toBe(b.digest); expect(a.stats).toEqual(b.stats);
    const d = [0, 0, 0]; for (let i = 0; i < 200; i++) { faceDir(i % 6, Math.sin(i * 1.3) * .97, Math.cos(i * .7) * .97, d); expect(a.F.height(d[0], d[1], d[2], 6)).toBe(b.F.height(d[0], d[1], d[2], 6)); }
  });
  it('semillas, climas, edades y radios distintos dan huellas distintas', () => {
    const ds = new Set([P(base).digest, P({ ...base, seed: 4 }).digest, P({ ...base, clima: 'arido' }).digest, P({ ...base, edad: 'nuevo' }).digest, generatePlanet({ radio: 50, ...base }).digest]); expect(ds.size).toBe(5);
  });
});

describe('campo de altura independiente del LOD', () => {
  const m = P(base), F = m.F, d = [0, 0, 0];
  it('las octavas bajas no cambian al añadir finas (continuar el bucle = recalcular desde cero)', () => {
    const st1 = new Float64Array(12), st2 = new Float64Array(12);
    for (let i = 0; i < 100; i++) { faceDir(i % 6, Math.sin(i * 2.1) * .9, Math.cos(i * .9) * .9, d); F.reliefState(d[0], d[1], d[2], 4000, st1); F.reliefMore(st1, 8); F.reliefState(d[0], d[1], d[2], 8, st2); expect(st1[10]).toBe(st2[10]); }
  });
  it('alturas a baja y alta resolución difieren menos que la amplitud de las octavas omitidas', () => {
    const lim = m.P.A.Rm * m.P.R * 1.3 * .4; let worst = 0;
    for (let i = 0; i < 150; i++) { faceDir(i % 6, Math.sin(i * 1.7) * .95, Math.cos(i * 2.3) * .95, d); const c = F.baseHeight(d[0], d[1], d[2], 3000), f = F.baseHeight(d[0], d[1], d[2], 6); worst = Math.max(worst, Math.abs(c - f)); }
    expect(worst).toBeLessThan(lim);
  });
  it('costuras: parches vecinos (misma cara y entre caras) comparten alturas de borde', () => {
    const L = 5, n = 1 << L; let checked = 0;
    // misma cara
    const s = m.settle.list[0], fo = dirToFace(s.dir[0], s.dir[1], s.dir[2]); const ix = Math.min(n - 2, Math.floor((fo.a + 1) / 2 * n)), iy = Math.floor((fo.b + 1) / 2 * n);
    const A = buildPatch(m, fo.face, L, ix, iy, { noColor: true }), B = buildPatch(m, fo.face, L, ix + 1, iy, { noColor: true });
    if (A.terrain && B.terrain) { for (let j = 0; j < NV; j++) { const ia = j * NV + NV - 1, ib = j * NV; for (let k = 0; k < 3; k++) expect(Math.abs(A.terrain.pos[3 * ia + k] + A.center[k] - (B.terrain.pos[3 * ib + k] + B.center[k]))).toBeLessThan(2e-3); } checked++; }
    // entre caras: las alturas a lo largo de una arista del cubo coinciden vistas desde ambas caras (altura = funcion de la direccion)
    for (const f of [0, 2, 4]) for (let k = 0; k <= 16; k++) { const b = -1 + 2 * k / 16, d1 = faceDir(f, 1, b, [0, 0, 0]), o = dirToFace(d1[0] * 1 + 0, d1[1], d1[2]), d2 = faceDir(o.face, o.a, o.b, [0, 0, 0]); expect(Math.hypot(d1[0] - d2[0], d1[1] - d2[1], d1[2] - d2[2])).toBeLessThan(1e-12); expect(Math.abs(F.height(d1[0], d1[1], d1[2], 5) - F.height(d2[0], d2[1], d2[2], 5))).toBeLessThan(1e-6); checked++; }
    expect(checked).toBeGreaterThan(10);
  });
  it('un parche se genera en pocos ms y su faldon cubre el perimetro', () => {
    const t0 = performance.now(); let n = 0; for (let i = 0; i < 12; i++) { const L = 4 + (i % 5), nn = 1 << L, p = buildPatch(m, i % 6, L, (3 * i + 1) % nn, (5 * i + 2) % nn); n++; if (p.terrain) expect(p.terrain.pos.length).toBe((NV * NV + 4 * NV) * 3); }
    expect((performance.now() - t0) / n).toBeLessThan(40);
  });
});

describe('parametros de clima y edad', () => {
  it('arido tiene < 30 % de mar y menos rios que humedo; oceanico > 65 % de mar', () => {
    const ar = P({ ...base, clima: 'arido' }), hu = P({ ...base, clima: 'humedo' }), oc = P({ ...base, clima: 'oceanico' });
    expect(ar.stats.seaPct).toBeLessThan(30); expect(oc.stats.seaPct).toBeGreaterThan(65); expect(ar.stats.riverKm).toBeLessThan(hu.stats.riverKm * .5);
    expect(hu.stats.seaPct).toBeGreaterThan(30); expect(hu.stats.seaPct).toBeLessThan(50);
  });
  it('el nivel del mar sube el porcentaje de mar', () => { const b = P({ ...base, mar: 'bajo' }), a = P({ ...base, mar: 'alto' }); expect(a.stats.seaPct).toBeGreaterThan(b.stats.seaPct + 10); });
  it('edad nuevo tiene mas relieve (percentil 95 de altura y pendiente) que viejo', () => {
    const v = P({ ...base, edad: 'viejo' }), n = P({ ...base, edad: 'nuevo' }); expect(n.stats.hP95).toBeGreaterThan(v.stats.hP95 * 1.4); expect(n.stats.slopeP95).toBeGreaterThan(v.stats.slopeP95); expect(n.stats.hMax).toBeGreaterThan(v.stats.hMax);
  });
  it('volcanico tiene conos y celdas de lava; los demas muy pocos', () => {
    const vo = P({ ...base, clima: 'volcanico', edad: 'nuevo' }), te = P({ ...base, clima: 'templado', edad: 'viejo' }); expect(vo.stats.volcanoes).toBeGreaterThanOrEqual(2); expect(vo.stats.lavaCells).toBeGreaterThan(te.stats.lavaCells);
  });
  it('todas las combinaciones generan (7 climas x 3 edades) con continentes etiquetados', () => {
    for (const c of CLIMA_IDS) for (const e of EDAD_IDS) { const m = P({ ...base, seed: 2, clima: c, edad: e, radio: 30 }); expect(m.cont.list.length).toBeGreaterThan(0); for (let i = 0; i < m.G.M; i++) { expect(m.cont.id[i] >= 0).toBe(m.h[i] > 0); } }
  }, 90000);
});

describe('rios y lagos', () => {
  const m = P({ ...base, clima: 'humedo' });
  it('todos los rios terminan en mar o lago (no se cortan) y el flujo es monotono', () => {
    expect(m.stats.riversOK).toBe(true); expect(m.stats.riverCells).toBeGreaterThan(50);
    for (let c = 0; c < m.G.M; c++) if (m.rv.isR[c]) { let x = c, n = 0; while (m.rv.isR[x] && n++ < 5000) { const p = m.hyd.parent[x]; expect(p).toBeGreaterThanOrEqual(0); expect(m.hyd.filled[p]).toBeLessThanOrEqual(m.hyd.filled[x] + 1e-9); x = p; } expect(m.hyd.ocean[x] === 1 || m.hyd.lake[x] === 1).toBe(true); }
    for (let i = 0; i < m.rv.segs; i++) { expect(m.rv.S0[i]).toBeGreaterThanOrEqual(m.rv.S1[i] - 1e-4); expect(m.rv.A1[i]).toBeGreaterThanOrEqual(m.rv.A0[i] - 1e-3); }
  });
  it('el surco del rio es consistente: el agua queda en el cauce y el nivel no baja aguas abajo', () => {
    const o = { h: 0, W: 0 }, d = [0, 0, 0]; let wet = 0; const RV = m.rv;
    for (let i = 0; i < RV.segs && wet < 20; i += 7) { const t = .5, x = RV.X0[3 * i] + RV.E[3 * i] * t, y = RV.X0[3 * i + 1] + RV.E[3 * i + 1] * t, z = RV.X0[3 * i + 2] + RV.E[3 * i + 2] * t, l = Math.hypot(x, y, z); m.F.sample(x / l, y / l, z / l, 2, o, true); if (o.W > -Infinity && o.h > 0) { wet++; expect(o.W - o.h).toBeGreaterThanOrEqual(0); } }
    expect(m.stats.rivers).toBeGreaterThan(0);
  });
});

describe('asentamientos', () => {
  const m = P({ ...base, radio: 60 }), L = m.settle.list, o = { h: 0, W: 0 };
  it('hay de las 4 categorias, en tierra, con pendiente < 12 grados, sobre continente y con nombre/faccion/tamaño', () => {
    expect(L.length).toBeGreaterThan(8); const cats = new Set(L.map((s) => s.cat)); for (let c = 0; c < 4; c++) expect(cats.has(c)).toBe(true);
    const names = new Set(); for (const s of L) { expect(s.cont).toBeGreaterThanOrEqual(0); expect(m.h[s.cell]).toBeGreaterThan(0); expect(['davion', 'kurita', 'marik', 'liao', 'steiner']).toContain(s.faction); expect(['small', 'medium', 'large', 'metropolis']).toContain(s.size); names.add(s.name); if (s.cat === 0) expect(['large', 'metropolis']).toContain(s.size); if (s.cat === 1) expect(s.size).toBe('medium'); }
    expect(names.size).toBe(L.length);
    for (const s of L) { let slope = 0; for (let q = m.G.nStart[s.cell]; q < m.G.nStart[s.cell + 1]; q++) { const n = m.G.nbr[q]; slope = Math.max(slope, Math.abs(m.h[n] - m.h[s.cell]) / m.G.dist(s.cell, n)); } expect(Math.atan(slope) * 180 / Math.PI).toBeLessThan(12); }
  });
  it('terraza plana en el centro, sin agua, y separacion minima entre asentamientos', () => {
    for (const s of L) { m.F.sample(s.dir[0], s.dir[1], s.dir[2], 4, o, true); expect(o.h).toBeGreaterThan(2); expect(o.W).toBe(-Infinity); if (s.cat <= 1) expect(Math.abs(o.h - s.hc)).toBeLessThan(.01); }
    const sq = Math.max(.55, Math.sqrt(m.P.S)); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], d = Math.acos(Math.min(1, a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1] + a.dir[2] * b.dir[2])) * m.P.R / 1000, need = Math.max(CATS[a.cat].sep, CATS[b.cat].sep) * .55 * sq * (a.cat === b.cat ? 1.5 : 1); expect(d).toBeGreaterThanOrEqual(need - 1e-6); }
  });
});

describe('carreteras', () => {
  for (const [name, o] of [['templado normal', { ...base, radio: 60 }], ['humedo nuevo', { ...base, clima: 'humedo', edad: 'nuevo', radio: 60 }], ['oceanico viejo', { ...base, clima: 'oceanico', edad: 'viejo', radio: 60 }]]) {
    const m = P(o);
    it(`${name}: grafo conexo por continente (salvo barreras documentadas), nada en el mar, pendiente de diseño acotada`, () => {
      for (const c of m.roads.conn) if (c.components > 1) expect(m.roads.barriers.some((b) => b.cont === c.cont && b.why)).toBe(true);
      expect(m.roads.maxGrade).toBeLessThanOrEqual(.0901); expect(m.roads.meanGrade).toBeLessThan(.12);
      const d = [0, 0, 0], oo = { h: 0, W: 0 }; let n = 0, sea = 0;
      for (const r of m.roads.roads) { expect(ROAD_KINDS[r.kind]).toBeTruthy(); for (let i = 0; i < r.n; i += 3) { const x = r.dirs[3 * i], y = r.dirs[3 * i + 1], z = r.dirs[3 * i + 2]; m.F.sample(x, y, z, 6, oo, true); n++; if (r.flag[i] !== 1 && oo.h < .3) sea++; } }
      expect(n).toBeGreaterThan(100); expect(sea).toBe(0);
    });
  }
  it('los cruces de rio con caudal alto tienen puente y las islas no se conectan entre si', () => {
    const m = P({ ...base, clima: 'humedo', radio: 60 }), q = { d: 0, hw: 0, vr: 0, surf: 0, depth: 0, w: 0 }; let cruces = 0, sinPuente = 0;
    for (const r of m.roads.roads) for (let i = 0; i < r.n; i++) { if (m.F.rivers.at(r.dirs[3 * i], r.dirs[3 * i + 1], r.dirs[3 * i + 2], q, m.P.A.meander) && q.d < q.hw && q.w >= 14 * Math.sqrt(m.P.S)) { cruces++; let ok = false; for (let k = Math.max(0, i - 3); k <= Math.min(r.n - 1, i + 3); k++) if (r.flag[k] === 1) ok = true; if (!ok) sinPuente++; } }
    expect(sinPuente).toBe(0); if (cruces) expect(m.roads.bridges).toBeGreaterThan(0);
    for (const r of m.roads.roads) { const ca = m.settle.list[r.a], cb = r.b >= 0 ? m.settle.list[r.b] : ca; expect(ca.cont).toBe(cb.cont); }
  });
});

describe('rendimiento (informativo)', () => {
  it('generacion global a 120 km < 12 s', () => { const t = performance.now(), m = generatePlanet({ seed: 1, clima: 'templado', edad: 'normal', radio: 120 }); const ms = performance.now() - t; console.log(`generacion global 120 km: ${ms.toFixed(0)} ms`, JSON.stringify(Object.fromEntries(Object.entries(m.timings).map(([k, v]) => [k, Math.round(v)])))); expect(ms).toBeLessThan(12000); }, 60000);
});
