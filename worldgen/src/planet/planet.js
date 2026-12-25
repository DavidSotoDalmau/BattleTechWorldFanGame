/* Planeta · orquestador de la generacion global (puro, sin THREE): campo de altura, malla de analisis, continentes, clima, hidrologia, rios,
   asentamientos, carreteras, estadisticas y huella (digest). Misma semilla + mismos parametros = mismo planeta bit a bit. */
import { planetParams, B } from './climate.js';
import { makeField, fibDir } from './heightfield.js';
import { makeGrid } from './cubesphere.js';
import { labelContinents } from './continents.js';
import { computeHydrology, buildRivers, makeRiverQuery } from './hydrology.js';
import { planSettlements, makeSettlementIndex, CATS } from './settlements.js';
import { planRoads } from './roads.js';
import { clamp } from './noise3.js';

export function generatePlanet(opts = {}, hooks = {}) {
  const T0 = performance.now(), tm = {}, lap = (k, t) => { tm[k] = performance.now() - t; return performance.now(); };
  const P = planetParams(opts), F = makeField(P), G = makeGrid(P.N, P.R); let t = lap('malla', T0);
  F.coarseWave = G.cs * 2.2; F.solveSea(); t = lap('mar', t);
  const M = G.M, h = new Float32Array(M), tc = new Float32Array(M), mc = new Float32Array(M), vw = new Float32Array(M), clim = {};
  for (let c = 0; c < M; c++) { const x = G.dir[3 * c], y = G.dir[3 * c + 1], z = G.dir[3 * c + 2]; h[c] = F.baseHeight(x, y, z, F.coarseWave); F.climate(x, y, z, h[c], clim); tc[c] = clim.t; mc[c] = clim.m; vw[c] = clim.vw; }
  t = lap('altura+clima', t);
  const cont = labelContinents(G, h); t = lap('continentes', t);
  const C = P.C, S = P.S, runoff = new Float64Array(M);
  for (let c = 0; c < M; c++) runoff[c] = h[c] <= 0 ? 0 : G.area[c] * C.runoff * (.05 + 1.5 * Math.pow(mc[c], 1.6)) * (1 + Math.max(0, h[c]) / (2500 * S)) * (tc[c] < .1 ? .4 : 1);
  const hyd = computeHydrology(G, h, runoff, C, S); t = lap('hidrologia', t);
  const rv = buildRivers(G, hyd, C.riverThr, S); F.rivers = makeRiverQuery(G, rv, F.nF, P); F.lakeLevel = (x, y, z) => hyd.lakeLevel[G.cellOf(x, y, z)]; t = lap('rios', t);
  const ctx = { P, G, F, h, cont: cont.id, hyd, rv, tc, mc };
  const settle = planSettlements(ctx); F.sett = makeSettlementIndex(G, settle.list, P.R); t = lap('asentamientos', t);
  const rd = planRoads({ ...ctx, list: settle.list }); F.roads = rd.index; t = lap('carreteras', t);
  tm.total = performance.now() - T0;
  const model = { P, F, G, h, tc, mc, vw, cont, hyd, rv, settle, roads: rd, timings: tm };
  model.stats = planetStats(model);
  model.digest = planetDigest(model);
  model.cellInfo = (x, y, z) => { const c = G.cellOf(x, y, z); return { cell: c, cont: cont.id[c], h: h[c], t: tc[c], m: mc[c] }; };
  return model;
}

export function planetStats(m) {
  const { G, h, hyd, rv, cont, settle, roads, F, P } = m, M = G.M; let sea = 0, tot = 0, lava = 0, hmax = -1e9; const land = [], sl = [];
  for (let c = 0; c < M; c++) { tot += G.area[c]; if (h[c] <= 0) sea += G.area[c]; else { land.push(h[c]); let s = 0; for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) s = Math.max(s, Math.abs(h[G.nbr[q]] - h[c]) / G.dist(c, G.nbr[q])); sl.push(s); if (F.lavaAt(G.dir[3 * c], G.dir[3 * c + 1], G.dir[3 * c + 2], h[c], m.vw[c]) > .3) lava++; } if (h[c] > hmax) hmax = h[c]; }
  land.sort((a, b) => a - b); sl.sort((a, b) => a - b); const q = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0);
  let rcells = 0; for (let c = 0; c < M; c++) if (rv.isR[c]) rcells++;
  const outlets = rv.ends.filter((e) => !e.toRiver), riversOK = outlets.every((e) => e.toSea || e.toLake);
  const cats = {}; for (const k of CATS) cats[k.id] = 0; for (const s of settle.list) cats[s.catId]++;
  const kmByCont = {}; for (const [k, v] of roads.kmByCont) kmByCont[k] = +v.toFixed(1);
  return { seaPct: sea / tot * 100, continents: cont.continents, islands: cont.islands, landObjects: cont.list.length, rivers: outlets.filter((e) => e.acc >= 4 * P.C.riverThr).length, streams: outlets.length, riverKm: rv.km, riverCells: rcells, riversOK, lakes: hyd.lakes.length, lakesTerminal: hyd.lakes.filter((l) => l.terminal).length,
    volcanoes: F.volcanoes.length, lavaCells: lava, hMax: hmax, hP95: q(land, .95), slopeP95: q(sl, .95), slopeMean: sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : 0, cats, settlements: settle.list.length, roadKm: roads.km, roadKmByCont: kmByCont, bridges: roads.bridges, fords: roads.fords, barriers: roads.barriers.length };
}

/* Huella FNV-1a de todo el estado global (alturas a cm, continentes, rios, asentamientos, carreteras) */
export function planetDigest(m) {
  let hs = 2166136261 >>> 0; const mixI = (v) => { hs ^= v | 0; hs = Math.imul(hs, 16777619) >>> 0; };
  const { G, h, cont, rv, settle, roads, F } = m;
  for (let c = 0; c < G.M; c++) mixI(Math.round(h[c] * 100)); for (let c = 0; c < G.M; c += 3) mixI(cont.id[c]);
  mixI(rv.segs); mixI(Math.round(rv.km * 1000)); mixI(Math.round(F.T * 1e6));
  for (const s of settle.list) { mixI(s.cell); mixI(s.cat); mixI(s.faction.length * 31 + s.faction.charCodeAt(0)); for (let i = 0; i < s.name.length; i++) mixI(s.name.charCodeAt(i)); mixI(Math.round(s.hc * 100)); }
  for (const r of roads.roads) { mixI(r.n); mixI(r.a); mixI(r.b); for (let i = 0; i < r.n; i += 7) mixI(Math.round(r.hr[i] * 100)); }
  return hs.toString(16).padStart(8, '0');
}
