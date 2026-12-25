// Pulido 57: medidas por tamano de ciudad. node scripts/sizeMetrics.mjs [tamano|all] [faccion|all] [semillas,coma]
import { generateWorld, FACTIONS } from '../src/world.js';
import { PALACE_ARCHETYPES } from '../src/citySize.js';
const sizes = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['small', 'medium', 'large', 'metropolis'];
const facs = process.argv[3] && process.argv[3] !== 'all' ? [process.argv[3]] : Object.keys(FACTIONS);
const seeds = (process.argv[4] || '11').split(',').map(Number);
export function comp(w) { const n = w.roads.nodes, p = n.map((_, i) => i), f = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }; for (const e of w.roads.edges) p[f(e.a)] = f(e.b); const c = new Map(); n.forEach((_, i) => c.set(f(i), (c.get(f(i)) || 0) + 1)); return Math.max(...c.values()) / n.length; }
for (const sz of sizes) for (const fa of facs) for (const s of seeds) {
  const t = performance.now(); let w; try { w = generateWorld(s, fa, { citySize: sz }); } catch (e) { console.log(sz, fa, s, 'ERROR', e.stack.split('\n').slice(0, 4).join(' | ')); continue; }
  const ms = Math.round(performance.now() - t), pal = w.buildings.filter((b) => PALACE_ARCHETYPES[fa].includes(b.archetype)).map((b) => b.archetype);
  console.log(sz.padEnd(10), fa.padEnd(8), s, ms + 'ms', 'size', w.size, 'bld', w.buildings.length, 'edges', w.roads.edges.length, 'km', w.stats.roadLengthKm, 'dist', w.districts.length, 'park', w.parks.length, 'ven', w.venues.length, 'af', w.airfields.length, 'port', !!w.port, 'conn', comp(w).toFixed(3), 'pal', [...new Set(pal)].join('+') || '-', 'lm', w.landmarks.map((l) => l.key).join(','));
}
