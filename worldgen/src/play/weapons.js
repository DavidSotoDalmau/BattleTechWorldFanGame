/* Pulido 78: armas del jugador a pie (modulo PURO, sin THREE). Tabla de armas, estado de cargador/recarga/cadencia, dispersion, rayo contra cilindros (enemigos) y golpe cuerpo a cuerpo en arco. */
export const WEAPONS = {
  knife: { id: 'knife', name: 'Cuchillo de combate', melee: true, dmg: 34, rate: .38, reach: 2.1, arc: 1.15, key: 1, stab: 1.6 },
  sword: { id: 'sword', name: 'Katana vibratoria', melee: true, dmg: 70, rate: .75, reach: 2.9, arc: 1.5, key: 2, stab: 1 },
  pistol: { id: 'pistol', name: 'Pistola Mydron', dmg: 24, rate: .3, mag: 12, reload: 1.3, spread: .012, aimSpread: .004, range: 110, auto: false, pellets: 1, key: 3, tracer: '#ffe9a0' },
  rifle: { id: 'rifle', name: 'Fusil de asalto', dmg: 15, rate: .095, mag: 30, reload: 2.1, spread: .03, aimSpread: .008, range: 220, auto: true, pellets: 1, key: 4, tracer: '#ffd36a' },
  shotgun: { id: 'shotgun', name: 'Escopeta de combate', dmg: 9, rate: .85, mag: 6, reload: 2.6, spread: .085, aimSpread: .06, range: 45, auto: false, pellets: 8, key: 5, tracer: '#ffb060' },
};
export const START_WEAPONS = ['knife', 'pistol'];
export const ORDER = ['knife', 'sword', 'pistol', 'rifle', 'shotgun'];
/* estado de un arma en la mano: cargador, reserva, cadencia y recarga */
export class Gun {
  constructor(def, reserve) { this.def = def; this.mag = def.mag || 0; this.reserve = def.melee ? 0 : (reserve ?? def.mag * 4); this.cd = 0; this.rel = 0; }
  update(dt) { if (this.cd > 0) this.cd -= dt; if (this.rel > 0) { this.rel -= dt; if (this.rel <= 0) { const n = Math.min(this.def.mag - this.mag, this.reserve); this.mag += n; this.reserve -= n; } } }
  get reloading() { return this.rel > 0; }
  reloadNow() { const d = this.def; if (d.melee || this.rel > 0 || this.mag >= d.mag || this.reserve <= 0) return false; this.rel = d.reload; return true; }
  /* intenta disparar/golpear: devuelve true si sale el disparo. Cargador vacio -> recarga sola */
  trigger() { const d = this.def; if (this.cd > 0 || this.rel > 0) return false; if (d.melee) { this.cd = d.rate; return true; } if (this.mag <= 0) { this.reloadNow(); return false; } this.mag--; this.cd = d.rate; return true; }
  addAmmo(n) { if (!this.def.melee) this.reserve += n; }
}
/* direcciones de los proyectiles: cono de dispersion alrededor de la de apuntado. rnd() -> [0,1) */
export function pelletDirs(def, dir, aiming, rnd) {
  const sp = aiming ? def.aimSpread : def.spread, out = [], up = Math.abs(dir.y) > .95 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  let rx = dir.y * up.z - dir.z * up.y, ry = dir.z * up.x - dir.x * up.z, rz = dir.x * up.y - dir.y * up.x; const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
  const ux = ry * dir.z - rz * dir.y, uy = rz * dir.x - rx * dir.z, uz = rx * dir.y - ry * dir.x;
  for (let i = 0; i < (def.pellets || 1); i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * sp, cx = Math.cos(a) * r, cy = Math.sin(a) * r; const x = dir.x + rx * cx + ux * cy, y = dir.y + ry * cx + uy * cy, z = dir.z + rz * cx + uz * cy, l = Math.hypot(x, y, z); out.push({ x: x / l, y: y / l, z: z / l }); }
  return out;
}
/* rayo contra cilindro vertical { x, z, y0, y1, r }: devuelve t o null (t <= maxT). o, d unitario */
export function rayCylinder(o, d, c, maxT = 1e9) {
  const ox = o.x - c.x, oz = o.z - c.z, a = d.x * d.x + d.z * d.z; let t0 = 0, t1 = maxT;
  if (a < 1e-9) { if (ox * ox + oz * oz > c.r * c.r) return null; } else { const b = ox * d.x + oz * d.z, cc = ox * ox + oz * oz - c.r * c.r, disc = b * b - a * cc; if (disc < 0) return null; const s = Math.sqrt(disc); t0 = Math.max(t0, (-b - s) / a); t1 = Math.min(t1, (-b + s) / a); }
  if (Math.abs(d.y) < 1e-9) { if (o.y < c.y0 || o.y > c.y1) return null; } else { let a1 = (c.y0 - o.y) / d.y, a2 = (c.y1 - o.y) / d.y; if (a1 > a2) [a1, a2] = [a2, a1]; t0 = Math.max(t0, a1); t1 = Math.min(t1, a2); }
  return t0 <= t1 && t1 >= 0 ? t0 : null;
}
/* golpe cuerpo a cuerpo: objetivos dentro del alcance y del arco frontal (yaw = direccion a la que miras: delante = (sin, cos) del cuerpo `hd`). Devuelve los alcanzados, el mas cercano primero */
export function meleeTargets(p, hd, list, reach, arc) {
  const fx = Math.sin(hd), fz = Math.cos(hd), out = [];
  for (const e of list) { if (e.dead) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) - (e.r || .4); if (d > reach || Math.abs((e.y || 0) - p.y) > 2.2) continue; const ang = d < .3 ? 0 : Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)))); if (ang <= arc / 2 + .15) out.push({ e, d }); }
  return out.sort((a, b) => a.d - b.d).map((q) => q.e);
}
/* el golpe por la espalda (el enemigo mira en sentido contrario) hace mas daño */
export const backstab = (p, e) => { const fx = Math.sin(e.hd), fz = Math.cos(e.hd), dx = p.x - e.x, dz = p.z - e.z, l = Math.hypot(dx, dz) || 1; return (dx * fx + dz * fz) / l < -.2; };
