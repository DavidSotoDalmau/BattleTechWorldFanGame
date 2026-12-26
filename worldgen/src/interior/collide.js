/* Física del jugador dentro del edificio (Pulido 64). PURA: cápsula (círculo) contra muros/mobiliario/puertas cerradas, suelo 2,5D (losas + rampas de escalera),
   escalón máximo 0,35 m, gravedad. Trabaja en el marco local del edificio. */
import { floorHeightAt } from './plan.js';
import { EPS } from './geom.js';

export const STEP_MAX = .35, RADIUS = .3, EYE = 1.62;

/* cajas de muro (sin los huecos de puerta/arco; las ventanas siguen siendo macizas) */
export function wallBoxes(f) {
  if (f._wallBoxes) return f._wallBoxes; const out = [];
  for (const w of f.walls) { const h = w.t / 2; let a = w.a0; const gaps = w.openings.filter((o) => o.type !== 'window').sort((p, q) => p.a0 - q.a0);
    const push = (a0, a1) => { if (a1 - a0 < .02) return; out.push(w.ax === 'x' ? { x0: w.c - h, x1: w.c + h, z0: a0, z1: a1 } : { x0: a0, x1: a1, z0: w.c - h, z1: w.c + h }); };
    for (const g of gaps) { push(a, g.a0); a = Math.max(a, g.a1); } push(a, w.a1); }
  for (const s of f.stairs) { if (s.rail) out.push({ ...s.rail }); }
  f._wallBoxes = out; return out;
}
export function doorBoxes(f) { const out = []; for (const d of f.doors) { if (d.kind === 'arch' || d.open) continue; const h = .06; out.push(d.ax === 'x' ? { x0: d.c - h, x1: d.c + h, z0: d.a0, z1: d.a1, door: d.id } : { x0: d.a0, x1: d.a1, z0: d.c - h, z1: d.c + h, door: d.id }); } return out; }

function pushOut(p, b, r) { /* círculo vs AABB */
  const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; return true; }
  const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bt = b.z1 - p.z, m = Math.min(l, rr, t, bt);
  if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r; return true;
}

export class Walker {
  constructor(plan) { this.plan = plan; this.x = 0; this.z = 0; this.y = 0; this.vy = 0; this.k = 0; this.onGround = true; }
  place(x, z, y) { this.x = x; this.z = z; this.y = y; this.vy = 0; this.k = this.storeyAt(y); this.onGround = true; }
  storeyAt(y) { const { fh, nFloors } = this.plan; return Math.max(0, Math.min(nFloors - 1, Math.floor((y + .45) / fh + 1e-6))); }
  boxes(k) { const f = this.plan.floor(k); return [...wallBoxes(f), ...doorBoxes(f), ...f.colliders]; }
  groundAt(x, z, y) { let best = null; for (const k of [this.k - 1, this.k, this.k + 1]) { const f = this.plan.floor(k); if (!f) continue; const h = floorHeightAt(f, x, z, y + STEP_MAX); if (h !== null && (best === null || h > best)) best = h; } return best; }
  /* mueve (dx, dz) en local; devuelve true si tocó algo */
  step(dx, dz, dt, jump = false) {
    const p = { x: this.x, z: this.z }; let hit = false;
    const sub = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .25));
    for (let s = 0; s < sub; s++) { p.x += dx / sub; p.z += dz / sub; this.k = this.storeyAt(this.y);
      const bx = this.boxes(this.k); for (let it = 0; it < 3; it++) { let any = false; for (const b of bx) { if (this.y + 1.7 <= (b.y0 !== undefined ? b.y0 : -1e9) || this.y >= (b.y1 !== undefined ? b.y1 : 1e9) - .05) continue; if (pushOut(p, b, RADIUS)) { any = true; hit = true; } } if (!any) break; }
      /* no caminar sobre vacío: si no hay suelo ni a ras ni escalón, no se avanza a menos que se esté cayendo */
      const g = this.groundAt(p.x, p.z, this.y); if (g === null && this.onGround) { p.x -= dx / sub; p.z -= dz / sub; hit = true; } }
    this.x = p.x; this.z = p.z;
    const g = this.groundAt(this.x, this.z, this.y);
    if (jump && this.onGround) { this.vy = 4.5; this.onGround = false; }
    this.vy -= 18 * dt; this.y += this.vy * dt;
    if (g !== null && this.y <= g + (this.onGround ? STEP_MAX : .02) && this.vy <= 0.01) { this.y = g; this.vy = 0; this.onGround = true; } else if (g === null || this.y > g + .05) this.onGround = false;
    if (this.y < -2) { this.y = 0; this.vy = 0; }
    this.k = this.storeyAt(this.y); return hit;
  }
}

/* interactivo más cercano al frente (vector fx,fz en local) dentro de su radio */
export function pickInteract(plan, k, x, z, y, fx, fz) {
  let best = null, bs = 1e9; for (const kk of [k]) { const f = plan.floor(kk); if (!f) continue;
    for (const it of f.interact) { const dx = it.x - x, dz = it.z - z, d = Math.hypot(dx, dz); if (d > it.r || Math.abs(it.y - y - 1) > 2.2) continue; const dot = d < .5 ? 1 : (dx * fx + dz * fz) / d; if (dot < (it.kind === 'door' || it.kind === 'main' || it.kind === 'exit' ? .1 : .35)) continue; const s = d - dot * .8; if (s < bs) { bs = s; best = { ...it, floor: kk }; } } }
  return best;
}
