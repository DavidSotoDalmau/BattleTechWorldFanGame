/* Pulido 92: lado de la puerta principal de un edificio (misma numeracion que frontSides.js: 0 = +z, 1 = +x, 2 = -z, 3 = -x).
   Antes solo contaba el desnivel del terreno; ahora tambien se evita que la puerta dé a un muro (edificio vecino a menos de ~4 m delante)
   y se prefieren los lados con calle (`b.frontSides`). Si el lado 0 (el de siempre) vale, se conserva tal cual. Puro: sin THREE. */
const FLAT = new Set(['torii', 'garden', 'civic_plaza', 'historic_monument', 'landing_pad', 'cn_courtyard', 'farm', 'park']);
const CELL = 40;

function grid(world) {
  if (world._doorGrid) return world._doorGrid;
  const G = new Map(), put = (b, k) => { const key = k; (G.get(key) || G.set(key, []).get(key)).push(b); };
  for (const b of world.buildings) { if (b.dimensions.height < 3.5 || FLAT.has(b.archetype) || b.farm) continue; const R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2, x0 = Math.floor((b.position.x - R) / CELL), x1 = Math.floor((b.position.x + R) / CELL), z0 = Math.floor((b.position.z - R) / CELL), z1 = Math.floor((b.position.z + R) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) put(b, i + ',' + j); }
  Object.defineProperty(world, '_doorGrid', { value: G, enumerable: false, writable: true }); return G;
}
function inside(o, x, z, m) {
  const dx = x - o.position.x, dz = z - o.position.z, cr = Math.cos(o.rotation), sr = Math.sin(o.rotation), lx = dx * cr - dz * sr, lz = dx * sr + dz * cr;
  return Math.abs(lx) < o.dimensions.width / 2 + m && Math.abs(lz) < o.dimensions.depth / 2 + m;
}
/* true si delante de la puerta del lado `side` hay otro edificio (un muro) */
export function doorBlocked(world, b, side) {
  const hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2, jp = b.archetype === 'jp_house' ? .82 : 1, cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), G = grid(world);
  const lx = [0, hw * jp, 0, -hw * jp][side], lz = [hd * jp, 0, -hd * jp, 0][side], nx = [0, 1, 0, -1][side], nz = [1, 0, -1, 0][side], tx = nz, tz = -nx, half = (b.dimensions.height > 30 || b.dimensions.width > 22 ? 2.2 : 1.1) + .2;
  for (const d of [1.4, 2.8, 4.2]) for (const t of [0, -half, half]) {
    const ax = lx + nx * d + tx * t, az = lz + nz * d + tz * t, x = b.position.x + ax * cr + az * sr, z = b.position.z - ax * sr + az * cr, L = G.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!L) continue;
    for (const o of L) if (o !== b && inside(o, x, z, .5)) return true; }
  return false;
}
/* { side, drop } con drop = cuanto queda el terreno delante de la puerta por debajo del suelo (>= 0) */
export function pickDoor(world, b) {
  const hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2, cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), jp = b.archetype === 'jp_house' ? .41 / .5 : 1;
  const gAt = (lx, lz) => world.terrain.heightAt(b.position.x + lx * cr + lz * sr, b.position.z - lx * sr + lz * cr);
  const dropOf = (sd) => (sd === 2 ? -((gAt(0, -(hd * jp + 2.2)) + .15) - b.position.y) : -((sd ? gAt((sd === 1 ? 1 : -1) * (hw * jp + 2.2), 0) : gAt(0, hd * jp + 2.2)) + .15 - b.position.y));
  const bad = (q) => q > 1 || q < -.25, d0 = dropOf(0);
  if (!bad(d0) && !doorBlocked(world, b, 0)) return { side: 0, drop: Math.max(0, d0) };
  const fs = Array.isArray(b.frontSides) ? b.frontSides : [0];
  let best = null;
  for (const sd of [0, 1, 3, 2]) { const drop = dropOf(sd), sc = (doorBlocked(world, b, sd) ? 1000 : 0) + (bad(drop) ? 50 + Math.abs(drop) : Math.max(0, drop) * 2) + (sd === 0 ? 0 : fs.includes(sd) ? 1 : 3) + (sd === 2 ? 4 : 0); if (!best || sc < best.sc) best = { side: sd, drop, sc }; }
  return { side: best.side, drop: Math.max(0, best.drop) };
}

/* true si el punto de mundo (x, z) cae dentro de otro edificio (para no aparcar coches de servicio contra un muro) */
export function pointBlocked(world, b, x, z, m = 1.2) { const L = grid(world).get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!L) return false; for (const o of L) if (o !== b && inside(o, x, z, m)) return true; return false; }
