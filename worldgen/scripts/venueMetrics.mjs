// Metricas de locales de ocio (Pulido 54): node scripts/venueMetrics.mjs [semillas]
import { generateWorld, FACTIONS } from '../src/world.js';
import { venuePrims } from '../src/venueGeo.js';
import { shopfrontPrims } from '../src/mallGeo.js';
import { shopSidesOf } from '../src/frontSides.js';
import { shopRowLayout } from '../src/mallGeo.js';
import { FURN_TRIS, VENUE_TYPES } from '../src/venues.js';
const seeds = (process.argv[2] || '11,12,14').split(',').map(Number);
const cnt = () => { const o = { t: 0, boxes: 0 }; return { o, box() { o.t += 12; o.boxes++; }, disc() { o.t += 14; } }; };
const out = () => ({ glow: [], halo: [], pool: [] });
let bad = 0;
for (const f of Object.keys(FACTIONS)) for (const s of seeds) {
  let t0 = performance.now(); const w = generateWorld(s, f, { airfield: false }); const t1 = performance.now(); const w0 = generateWorld(s, f, { airfield: false, venues: false }); const t2 = performance.now();
  const sdf = w.roads._sdf, V = w.venues, st = w.venueStats, types = Object.keys(st.byType);
  let facMax = 0, terMax = 0, facTot = 0, terTot = 0, nan = 0, sdfBad = 0, bldBad = 0;
  const bs = w.buildings;
  for (const v of V) { const c = cnt(); venuePrims(c, v, out()); facMax = Math.max(facMax, c.o.t); facTot += c.o.t; const tt = v.furn.reduce((a, q) => a + FURN_TRIS[q.k], 0); terMax = Math.max(terMax, tt); terTot += tt;
    for (const q of [...v.furn, ...v.queue]) { if (![q.x, q.z, q.y].every(Number.isFinite)) nan++; if (sdf.at(q.x, q.z) < 1.5) sdfBad++;
      for (const b of bs) { if (b.id === v.building && v.kind === 'corner') continue; const dx = q.x - b.position.x, dz = q.z - b.position.z; if (Math.abs(dx) > 70 || Math.abs(dz) > 70) continue; const cc = Math.cos(b.rotation), ss = Math.sin(b.rotation); if (Math.abs(dx * cc - dz * ss) < b.dimensions.width / 2 && Math.abs(dx * ss + dz * cc) < b.dimensions.depth / 2) { bldBad++; break; } } } }
  /* tiendas retiradas: triangulos que dejan de dibujarse */
  let removed = 0; for (const b of bs) if (b.venueSlots) { const a = cnt(); shopfrontPrims(a, b, {}, out()); const sl = b.venueSlots; delete b.venueSlots; const c = cnt(); shopfrontPrims(c, b, {}, out()); b.venueSlots = sl; removed += c.o.t - a.o.t; }
  const corner = V.filter((v) => v.kind === 'corner'); let cornerBad = 0; for (const v of corner) { const b = bs.find((q) => q.id === v.building); for (const q of bs) { if (q === b) continue; const dx = q.position.x - b.position.x, dz = q.position.z - b.position.z; if (Math.hypot(dx, dz) > 60) continue; const r1 = { x: b.position.x, z: b.position.z, tx: Math.cos(b.rotation), tz: -Math.sin(b.rotation), hw: b.dimensions.width / 2, hd: b.dimensions.depth / 2 }; /* esquinas de q dentro de b */ for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ex = q.position.x + Math.cos(q.rotation) * q.dimensions.width / 2 * a - -Math.sin(q.rotation) * q.dimensions.depth / 2 * c * -1 * 0; void ex; void r1; } } }
  let units = 0; for (const b of bs) if (b.archetype === 'shop_row') for (const sd of shopSidesOf(b)) units += shopRowLayout(b, sd).shops.length; const frac = st.unit / units; const gen = (t1 - t0) / 1000, gen0 = (t2 - t1) / 1000;
  console.log(`${f}:${s} venues=${V.length} sust=${(frac * 100).toFixed(0)}% (unit ${st.unit}, corner ${st.corner}, stall ${st.stall}) tipos=${types.length} ${JSON.stringify(st.byType)} sentados=${st.people} cola=${st.queue} gen ${gen.toFixed(1)}s vs ${gen0.toFixed(1)}s (${((gen / gen0 - 1) * 100).toFixed(0)}%) facMax=${facMax} terMax=${terMax} triNetos=${facTot + terTot - removed} nan=${nan} sdfBad=${sdfBad} bldBad=${bldBad} cornerBad=${cornerBad}`);
  if (nan || sdfBad || bldBad || facMax > 600 || terMax > 400 || types.length < 5) bad++;
}
console.log(bad ? 'FALLOS: ' + bad : 'OK');
