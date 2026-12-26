/* Geometría 2D del interior (Pulido 64). PURO. Todas las coordenadas son del marco local del edificio:
   origen en el centro de la base, +z = fachada (lado 0), x a la derecha; el interior hereda posición y giro del edificio. */
export const sn = (v) => Math.round(v * 100) / 100; /* todo se ajusta a 1 cm: así las estancias casan exactamente */
export const R = (x0, z0, x1, z1) => ({ x0: sn(Math.min(x0, x1)), z0: sn(Math.min(z0, z1)), x1: sn(Math.max(x0, x1)), z1: sn(Math.max(z0, z1)) });
export const rw = (r) => r.x1 - r.x0, rd = (r) => r.z1 - r.z0, area = (r) => (r.x1 - r.x0) * (r.z1 - r.z0), cx = (r) => (r.x0 + r.x1) / 2, cz = (r) => (r.z0 + r.z1) / 2;
export const inRect = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
export const grow = (r, m) => ({ x0: r.x0 - m, z0: r.z0 - m, x1: r.x1 + m, z1: r.z1 + m });
export const overlap = (a, b, e = 1e-6) => a.x0 < b.x1 - e && a.x1 > b.x0 + e && a.z0 < b.z1 - e && a.z1 > b.z0 + e;
export const EPS = .011;
/* frontera compartida entre dos rectángulos: { ax: 'x'|'z' (eje constante de la pared), c: coordenada, a0, a1: tramo } */
export function shared(a, b) {
  const t = (c0, c1, a0, a1) => (Math.abs(c0 - c1) < EPS && a1 - a0 > EPS ? { c: c0, a0, a1 } : null);
  let s = t(a.x1, b.x0, Math.max(a.z0, b.z0), Math.min(a.z1, b.z1)); if (s) return { ax: 'x', ...s, sa: 'x1', sb: 'x0' };
  s = t(a.x0, b.x1, Math.max(a.z0, b.z0), Math.min(a.z1, b.z1)); if (s) return { ax: 'x', ...s, sa: 'x0', sb: 'x1' };
  s = t(a.z1, b.z0, Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)); if (s) return { ax: 'z', ...s, sa: 'z1', sb: 'z0' };
  s = t(a.z0, b.z1, Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)); if (s) return { ax: 'z', ...s, sa: 'z0', sb: 'z1' };
  return null;
}
/* lado del rectángulo más cercano a un punto */
export function sideNear(r, x, z) {
  const d = { x0: Math.abs(x - r.x0), x1: Math.abs(x - r.x1), z0: Math.abs(z - r.z0), z1: Math.abs(z - r.z1) };
  return Object.keys(d).sort((p, q) => d[p] - d[q])[0];
}
export const NORMAL = { x0: [-1, 0], x1: [1, 0], z0: [0, -1], z1: [0, 1] }; /* normal saliente de cada lado */

/* Marco canónico de la puerta principal: u a lo ancho de la pared de la puerta (centrada en 0), v en profundidad (0 = pared de la puerta).
   side: 0 = +z, 1 = +x, 2 = -z, 3 = -x (igual que b.door.side y frontSides.js). fx, fz = semidimensiones (x, z) de la huella al eje de los muros. */
export function makeFrame(side, fx, fz) {
  const sw = side % 2 === 1, Wf = sw ? 2 * fz : 2 * fx, Df = sw ? 2 * fx : 2 * fz;
  const pt = (u, v) => (side === 0 ? [u, fz - v] : side === 1 ? [fx - v, u] : side === 2 ? [-u, -fz + v] : [-fx + v, -u]);
  const dir = (du, dv) => (side === 0 ? [du, -dv] : side === 1 ? [-dv, du] : side === 2 ? [-du, dv] : [dv, -du]);
  const rect = (u0, v0, u1, v1) => { const a = pt(u0, v0), b = pt(u1, v1); return R(a[0], a[1], b[0], b[1]); };
  const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][side];
  return { side, Wf, Df, pt, dir, rect, n, fx, fz };
}
/* ángulo de giro (three: forward = +z local) para mirar hacia (dx, dz) */
export const yawTo = (dx, dz) => Math.atan2(dx, dz);
export const hashStr = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
