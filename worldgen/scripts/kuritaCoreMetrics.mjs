/* Arnes Node (Pulido 46): metricas del nucleo de Kurita. Uso: node scripts/kuritaCoreMetrics.mjs [semillas separadas por coma] [faccion] */
import { generateWorld } from '../src/world.js';
const R = 150, CELL = 4;
export function coreMetrics(w) {
  const c = w.core, T = w.terrain, mask = w.roadMask, bs = w.buildings;
  const near = bs.filter((b) => Math.hypot(b.position.x - c.x, b.position.z - c.z) < R + 30);
  const inB = (x, z) => { for (const b of near) { const dx = x - b.position.x, dz = z - b.position.z, ca = Math.cos(b.rotation), sa = Math.sin(b.rotation); if (Math.abs(dx * ca - dz * sa) < b.dimensions.width / 2 && Math.abs(dx * sa + dz * ca) < b.dimensions.depth / 2) return true; } return false; };
  const lms = w.landmarks.filter((l) => Math.hypot(l.x - c.x, l.z - c.z) < R + l.radius);
  const inLm = (x, z) => lms.some((l) => l.key === 'imperial_compound' && Math.hypot(l.x - x, l.z - z) < l.radius + 4);
  const N = Math.ceil(2 * R / CELL), occ = new Uint8Array(N * N), inside = new Uint8Array(N * N); let nonRoad = 0, covered = 0, ground = 0, enc = 0, nbB = 0, cvB = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = c.x - R + (i + .5) * CELL, z = c.z - R + (j + .5) * CELL; if (Math.hypot(x - c.x, z - c.z) > R) continue; inside[j * N + i] = 1; ground++;
    const water = T.heightAt(x, z) < .3, road = mask.at(x, z) > 0, bl = inB(x, z), di = w.districtAt(x, z), park = di >= 0 && w.districts[di].type === 'park', lm = inLm(x, z);
    if (lm) { enc++; occ[j * N + i] = 1; continue; } if (water || road || park) occ[j * N + i] = 1; if (bl) occ[j * N + i] = 1; if (!road && !water && !park) { nonRoad++; if (bl) covered++; if (T.slopeAt(x, z) < .2) { nbB++; if (bl) cvB++; } } }
  /* huecos: celdas libres (sin edificio/calle/parque/agua/recinto) -> distancia al ocupado mas cercano (BFS chamfer); hueco = componente conexa con radio inscrito >= 30 m */
  const dist = new Float32Array(N * N).fill(1e9); const q = []; for (let k = 0; k < N * N; k++) if (!inside[k] || occ[k]) { dist[k] = 0; q.push(k); }
  for (let h = 0; h < q.length; h++) { const k = q[h], i = k % N, j = (k / N) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) continue; const m = b * N + a; if (dist[m] > dist[k] + 1) { dist[m] = dist[k] + 1; q.push(m); } } }
  const seen = new Uint8Array(N * N); let holes = 0, maxR = 0;
  for (let k = 0; k < N * N; k++) { if (seen[k] || dist[k] * CELL < 30) continue; holes++; let mr = 0; const st = [k]; seen[k] = 1; while (st.length) { const u = st.pop(); mr = Math.max(mr, dist[u]); const i = u % N, j = (u / N) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) continue; const m = b * N + a; if (!seen[m] && dist[m] * CELL >= 30) { seen[m] = 1; st.push(m); } } } maxR = Math.max(maxR, mr * CELL); }
  const roadLen = w.roads.edges.reduce((a, e) => { const A = w.roads.nodes[e.a], B = w.roads.nodes[e.b]; return Math.hypot((A.x + B.x) / 2 - c.x, (A.z + B.z) / 2 - c.z) < R ? a + e.length : a; }, 0);
  const lmc = lms.find((l) => l.key === 'imperial_compound');
  return { dist: w.districts[w.districtAt(c.x, c.z)].type, nB: bs.filter((b) => !b.landmark && Math.hypot(b.position.x - c.x, b.position.z - c.z) < R).length, cover: +(100 * covered / Math.max(1, nonRoad)).toFixed(1), coverFlat: +(100 * cvB / Math.max(1, nbB)).toFixed(1), holes60: holes, maxHoleDiam: +(maxR * 2).toFixed(0), roadLen: Math.round(roadLen), compound: lmc ? { r: lmc.radius, d: +Math.hypot(lmc.x - c.x, lmc.z - c.z).toFixed(1) } : null };
}
if (process.argv[1] && process.argv[1].endsWith('kuritaCoreMetrics.mjs')) { const seeds = (process.argv[2] || '11,12,13,14,15,16').split(',').map(Number), fac = process.argv[3] || 'kurita';
  for (const s of seeds) { const t0 = Date.now(), w = generateWorld(s, fac), ms = Date.now() - t0; console.log(JSON.stringify({ seed: s, ms, ...coreMetrics(w), blds: w.buildings.length })); } }
