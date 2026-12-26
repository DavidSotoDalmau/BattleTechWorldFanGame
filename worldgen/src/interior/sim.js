/* Simulación de ocupantes del interior (Pulido 64). PURA. Cada ocupante activo (según la hora) está en su ancla (sentado, tumbado, de pie, rezando)
   o deambula por puntos libres de su estancia (los que están en salas-eje caminan; el resto se queda). Se apartan del jugador (< 1,3 m). Solo se simulan las plantas visibles. */
import { hourActive } from './actors.js';
import { inRect } from './geom.js';

export const HOURS = { morning: 7.5, noon: 12.5, sunset: 18.5, night: 23 };
export class OccSim {
  constructor(plan, rngSeed = 1) { this.plan = plan; this.list = []; this.hour = 12; this.seed = rngSeed >>> 0; this.t = 0; this._r = () => { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }; }
  setHour(h) { this.hour = h; for (const o of this.list) { const on = hourActive(h, o.def.h0, o.def.h1); if (on !== o.active) { o.active = on; if (on) this.reset(o); } } }
  addFloor(k) { const f = this.plan.floor(k); if (!f || this.list.some((o) => o.def.floor === k)) return; for (const d of f.occupants) { const o = { def: d, active: hourActive(this.hour, d.h0, d.h1), x: 0, z: 0, y: 0, yaw: 0, pose: d.pose, tx: 0, tz: 0, wait: this._r() * 3, walk: 0 }; this.list.push(o); this.reset(o); } }
  dropFloor(k) { this.list = this.list.filter((o) => o.def.floor !== k); }
  reset(o) { const f = this.plan.floor(o.def.floor), a = o.def.anchor, room = f.byId.get(o.def.room); if (a) { o.x = a.x; o.z = a.z; o.y = a.y; o.yaw = a.yaw; } else { const p = this.freePoint(f, room); o.x = p[0]; o.z = p[1]; o.y = f.y; o.yaw = this._r() * 6.28; } o.pose = o.def.pose; o.tx = o.x; o.tz = o.z; }
  freePoint(f, room) { const q = room.inner || room.rect, m = .6; for (let i = 0; i < 20; i++) { const x = q.x0 + m + (q.x1 - q.x0 - 2 * m) * this._r(), z = q.z0 + m + (q.z1 - q.z0 - 2 * m) * this._r(); if (!f.colliders.some((b) => x > b.x0 - .45 && x < b.x1 + .45 && z > b.z0 - .45 && z < b.z1 + .45)) return [x, z]; } return [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2]; }
  /* player = {x,z,k} en local */
  step(dt, player) {
    this.t += dt;
    for (const o of this.list) { if (!o.active) continue; const f = this.plan.floor(o.def.floor), room = f.byId.get(o.def.room), anchored = !!o.def.anchor;
      if (!anchored && o.def.wander && o.pose !== 'sit') { o.wait -= dt; const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz);
        if (d < .15) { o.walk = 0; if (o.wait <= 0) { const p = this.freePoint(f, room); o.tx = p[0]; o.tz = p[1]; o.wait = 2 + this._r() * 5; o.walk = 1; } o.pose = 'stand'; }
        else { const sp = 1.0 * o.def.speed * dt, nx = o.x + dx / d * sp, nz = o.z + dz / d * sp; if (f.colliders.some((b) => nx > b.x0 - .3 && nx < b.x1 + .3 && nz > b.z0 - .3 && nz < b.z1 + .3)) { o.tx = o.x; o.tz = o.z; } else { o.x = nx; o.z = nz; o.yaw = Math.atan2(dx, dz); o.pose = 'walk'; } } }
      if (player && player.k === o.def.floor) { const dx = o.x - player.x, dz = o.z - player.z, d = Math.hypot(dx, dz); if (d < 1.3 && d > .01 && !anchored) { const nx = o.x + dx / d * (1.3 - d) * .5, nz = o.z + dz / d * (1.3 - d) * .5; if (room && inRect(room.rect, nx, nz, -.4)) { o.x = nx; o.z = nz; } } if (d < 3.2 && o.pose === 'stand' && !o.walk) o.yaw = Math.atan2(-dx, -dz); }
    }
  }
}
