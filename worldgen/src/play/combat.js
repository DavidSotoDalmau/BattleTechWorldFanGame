/* Pulido 73: utilidades de combate puras (sin THREE): rayo contra caja orientada, vida de edificios, explosion con caida, marcha de rayo contra el terreno. */

/* b = {position:{x,y,z (base)}, rotation, dimensions:{width,height,depth}} como en world.buildings. Devuelve t (>=0) o null.
   o = {x,y,z}, d = {x,y,z} (unitario) */
export function rayObb(o, d, b, maxT = 1e9) {
  const c = Math.cos(b.rotation), s = Math.sin(b.rotation), ox = o.x - b.position.x, oz = o.z - b.position.z;
  const lo = [ox * c - oz * s, o.y - b.position.y, ox * s + oz * c], ld = [d.x * c - d.z * s, d.y, d.x * s + d.z * c], mn = [-b.dimensions.width / 2, 0, -b.dimensions.depth / 2], mx = [b.dimensions.width / 2, b.dimensions.height, b.dimensions.depth / 2];
  let t0 = 0, t1 = maxT; for (let k = 0; k < 3; k++) { if (Math.abs(ld[k]) < 1e-9) { if (lo[k] < mn[k] || lo[k] > mx[k]) return null; continue; } let a = (mn[k] - lo[k]) / ld[k], e = (mx[k] - lo[k]) / ld[k]; if (a > e) [a, e] = [e, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, e); if (t0 > t1) return null; }
  return t0;
}
export function insideObb(p, b, m = 0) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = p.x - b.position.x, dz = p.z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= b.dimensions.width / 2 + m && Math.abs(lz) <= b.dimensions.depth / 2 + m && p.y >= b.position.y - m && p.y <= b.position.y + b.dimensions.height + m; }
/* puntos de vida: crecen con el volumen, con suelo y techo para que ni una caseta ni un rascacielos sean ridiculos */
export const buildingHp = (b) => Math.max(600, Math.min(6500, 300 + b.dimensions.width * b.dimensions.depth * b.dimensions.height * .12));
/* distancia horizontal de un punto a la caja (0 dentro) */
export function distToObb(p, b) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = p.x - b.position.x, dz = p.z - b.position.z, lx = Math.abs(dx * c - dz * s) - b.dimensions.width / 2, lz = Math.abs(dx * s + dz * c) - b.dimensions.depth / 2; return Math.hypot(Math.max(0, lx), Math.max(0, lz)); }
/* daño de explosion: maximo en el centro, 0 al llegar a R (medido hasta la pared del edificio) */
export function blastDamage(p, b, R, dmg) { const d = distToObb(p, b), vy = p.y > b.position.y + b.dimensions.height ? p.y - (b.position.y + b.dimensions.height) : 0, dd = Math.hypot(d, vy); return dd >= R ? 0 : dmg * (1 - dd / R) ** 1.3; }
/* rayo contra el terreno: avanza a pasos y afina por biseccion. Devuelve t o null */
export function rayTerrain(ground, o, d, maxT, step = 4) { let prev = 0, t = step; if (o.y < ground(o.x, o.z)) return 0; for (; t <= maxT + step; t += step) { const tt = Math.min(t, maxT), y = o.y + d.y * tt, g = ground(o.x + d.x * tt, o.z + d.z * tt); if (y <= g) { let a = prev, e = tt; for (let i = 0; i < 12; i++) { const m = (a + e) / 2; if (o.y + d.y * m <= ground(o.x + d.x * m, o.z + d.z * m)) e = m; else a = m; } return e; } prev = tt; if (tt >= maxT) break; } return null; }
/* ease y el nivel de colapso: por encima de 'level' (m sobre la base) el edificio se aplasta */
export const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
export const collapseLevel = (H, t) => H * (1 - .94 * smooth(t));
