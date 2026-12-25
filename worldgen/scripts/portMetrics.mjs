/* Arnes Node (Pulido 55): puerto por faccion x semilla (mar forzado con sea:true; Marik tiene mar de serie). Uso: node scripts/portMetrics.mjs [faccion|all] [semilla]
   Imprime tiempos de generacion con/sin puerto, cuentas, solapes y diferencias con la ciudad sin puerto. */
import { generateWorld, FACTIONS } from '../src/world.js';
import { measurePort, diffAgainst } from '../tests/helpers/portMeasure.js';
const fs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : Object.keys(FACTIONS), seeds = process.argv[3] ? [+process.argv[3]] : [11, 12, 14];
for (const f of fs) for (const s of seeds) {
  const cfg = { sea: true, airfield: false }, t0 = performance.now(), w0 = generateWorld(s, f, { ...cfg, port: false }), t1 = performance.now(), w = generateWorld(s, f, cfg), t2 = performance.now();
  const m = measurePort(w); console.log(`## ${f}:${s} gen sin puerto ${((t1 - t0) / 1000).toFixed(2)} s, con ${((t2 - t1) / 1000).toFixed(2)} s`);
  if (!m.present) { console.log('  SIN PUERTO:', m.reason); continue; }
  const { style, frontage, ...rest } = m; console.log('  ', JSON.stringify({ style, frontage, counts: m.counts, culled: m.culled, yardDev: m.yardDev, overlapBuildings: m.overlapBuildings, overlapAccessBuildings: m.overlapAccessBuildings, overlapRoads: m.overlapRoads, propsOnYard: m.propsOnYard, propsOnAccess: m.propsOnAccess, objectsOnWater: m.objectsOnWater, shipsOnLand: m.shipsOnLand, shipOverlaps: m.shipOverlaps, shipPierOverlaps: m.shipPierOverlaps, shipBreakwaterOverlaps: m.shipBreakwaterOverlaps, ownOverlaps: m.ownOverlaps, ownOverlapPairs: m.ownOverlapPairs, containersOnStructures: m.containersOnStructures, access: m.access, nan: m.nan }));
  console.log('   diff', JSON.stringify(diffAgainst(w, w0)));
}
