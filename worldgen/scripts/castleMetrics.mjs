/* Arnes Node (Pulido 45): explanada y perimetral del castillo Davion. Uso: node scripts/castleMetrics.mjs [segundos] [semillas]
   Mide calles/manzanas cerca del castillo, conectividad, enlaces, solapes de edificios y trafico (coches en marcha, solapes <2 m, saltos de rumbo). */
import { generateWorld } from '../src/world.js';
import { measure } from './driveMetrics.mjs';
import { ringR, castlePolar } from '../src/castleRing.js';
const secs = +process.argv[2] || 600, seeds = (process.argv[3] || '11,12,13,14,15,21').split(',').map(Number);
for (const seed of seeds) {
  const t0 = Date.now(), w = generateWorld(seed, 'davion'), ms = Date.now() - t0, C = w.castle, N = w.roads.nodes, E = w.roads.edges, pad = w.landmarks.find((l) => l.archetype === 'landing_pad');
  let bad = 0, wet = 0, padHit = 0, inside = 0;
  for (const b of w.buildings) { if (b.landmark) continue; const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2;
    for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const x = b.position.x + c * a * hw + s * d * hd, z = b.position.z - s * a * hw + c * d * hd; if (w.roadMask.at(x, z)) bad++; if (w.terrain.heightAt(x, z) < 1.3) wet++; if (Math.hypot(x - pad.x, z - pad.z) < pad.radius) padHit++; const [r, th] = castlePolar(C, x, z); if (r < ringR(C, th) - 5) inside++; } }
  const ring = E.filter((e) => e.kind === 'castle_ring'), links = E.filter((e) => e.kind === 'castle_link'), carsOnRing = 0;
  const m = measure('davion', seed, secs);
  console.log(JSON.stringify({ seed, ms, links: links.length, ringEdges: ring.length, stats: C.stats, bldMask: bad, bldWet: wet, bldPad: padHit, bldInsideRing: inside, movPct: m.movPct, overlap: m.overlap, parkOv: m.parkOv, jump: m.jump, cars: m.cars }));
}
