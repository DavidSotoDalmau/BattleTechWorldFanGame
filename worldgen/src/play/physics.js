/* Trozo jugable (Pulido 73): fisica pura, sin THREE, probada en Node (tests/play.test.js).
   Convencion del visor: un coche/persona con rumbo hd avanza hacia (sin hd, cos hd); la camara con yaw mira hacia (-sin yaw, -cos yaw). */

export const CAR = { wheelbase: 2.8, accel: 8.5, brake: 16, drag: .12, roll: 1.4, vmax: 36, vrev: 9, steerMax: .6, steerRate: 3.2, handGrip: .35, r: 1.15, off: 1.45 };
export const WALK = { walk: 4.5, run: 8.5, jump: 6, g: 18, r: .45, eye: 1.7 };

/* un paso del coche. s = {x,z,hd,v,steer}; inp = {thr,brake,steer,hand} en [-1,1]/[0,1]; collide(q,r) empuja q fuera de lo solido (como Viewer.collide).
   Devuelve el estado (mutado) y 'hit' = fuerza del impacto (m/s perdidos) */
export function carStep(s, inp, dt, collide = null, P = CAR) {
  const want = (inp.steer || 0) * P.steerMax / (1 + Math.abs(s.v) / 16);
  s.steer += Math.max(-P.steerRate * dt, Math.min(P.steerRate * dt, want - s.steer));
  let a = 0; const thr = inp.thr || 0, brk = inp.brake || 0;
  if (thr > 0) a += s.v < -.5 ? P.brake : P.accel * (1 - Math.max(0, s.v) / P.vmax);
  if (brk > 0) a -= s.v > .5 ? P.brake : P.accel * .8 * (1 - Math.max(0, -s.v) / P.vrev);
  a -= Math.sign(s.v) * (P.roll + P.drag * s.v * s.v * .02) * (thr || brk ? .4 : 1);
  if (inp.hand) a -= Math.sign(s.v) * P.brake * .6;
  const v0 = s.v; s.v += a * dt;
  if (thr <= 0 && brk <= 0 && Math.sign(s.v) !== Math.sign(v0)) s.v = 0;
  s.v = Math.max(-P.vrev, Math.min(P.vmax, s.v));
  s.hd += s.v / P.wheelbase * Math.tan(s.steer) * dt * (inp.hand && Math.abs(s.v) > 6 ? 1.5 : 1);
  const fx = Math.sin(s.hd), fz = Math.cos(s.hd), x0 = s.x, z0 = s.z;
  s.x += fx * s.v * dt; s.z += fz * s.v * dt; let hit = 0;
  if (collide) for (let it = 0; it < 2; it++) for (const o of [P.off, -P.off, 0]) { const q = { x: s.x + fx * o, y: s.y ?? 0, z: s.z + fz * o }, qx = q.x, qz = q.z; collide(q, P.r);
    const dx = q.x - qx, dz = q.z - qz; if (dx || dz) { s.x += dx; s.z += dz; hit = Math.max(hit, Math.abs(s.v) * Math.min(1, Math.hypot(dx, dz) / (Math.abs(s.v) * dt + 1e-3))); } }
  if (hit > .01) { s.v *= Math.max(0, 1 - hit * .12 / Math.max(1, Math.abs(s.v)) * 4); if (Math.abs(s.v) < .3) s.v = 0; }
  s.dist = (s.dist || 0) + Math.hypot(s.x - x0, s.z - z0);
  return { hit };
}

/* un paso del peaton. s = {x,y,z,vx,vz,vy,hd,onGround}; inp = {f,s,sprint,jump,yaw}; ground(x,z) -> y del suelo */
export function walkStep(s, inp, dt, ground, collide = null, P = WALK) {
  const fx = -Math.sin(inp.yaw), fz = -Math.cos(inp.yaw), rx = Math.cos(inp.yaw), rz = -Math.sin(inp.yaw);
  let dx = fx * (inp.f || 0) + rx * (inp.s || 0), dz = fz * (inp.f || 0) + rz * (inp.s || 0); const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; }
  const sp = inp.sprint ? P.run : P.walk, a = s.onGround ? 14 : 3; s.vx += (dx * sp - s.vx) * Math.min(1, a * dt); s.vz += (dz * sp - s.vz) * Math.min(1, a * dt);
  if (inp.jump && s.onGround) { s.vy = P.jump; s.onGround = false; } s.vy -= P.g * dt;
  s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt;
  if (collide) { const q = { x: s.x, y: s.y, z: s.z }; collide(q, P.r); s.x = q.x; s.z = q.z; }
  const g = ground(s.x, s.z); if (s.y <= g) { s.y = g; s.vy = Math.max(0, s.vy); s.onGround = true; } else s.onGround = false;
  const spd = Math.hypot(s.vx, s.vz); if (spd > .4) { const t = Math.atan2(s.vx, s.vz); let d = t - s.hd; d = Math.atan2(Math.sin(d), Math.cos(d)); s.hd += d * Math.min(1, 12 * dt); }
  return { speed: spd };
}

/* limite del trozo: cuadrado de lado 2*half centrado en (cx,cz). Devuelve true si hubo que recolocar */
export function clampSlice(s, cx, cz, half) { let c = false; for (const [k, c0] of [['x', cx], ['z', cz]]) { if (s[k] > c0 + half) { s[k] = c0 + half; c = true; } else if (s[k] < c0 - half) { s[k] = c0 - half; c = true; } } return c; }

/* camara en tercera persona: devuelve la posicion; yaw/pitch como en el visor */
export function chaseCam(t, yaw, pitch, dist, out = {}) { const cp = Math.cos(pitch); out.x = t.x + Math.sin(yaw) * cp * dist; out.y = t.y - Math.sin(pitch) * dist; out.z = t.z + Math.cos(yaw) * cp * dist; return out; }

/* acerca el yaw de la camara al de la marcha (coche) */
export function easeYaw(yaw, target, k) { let d = target - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return yaw + d * Math.min(1, k); }

/* VTOL (Pulido 73): vuelo arcade con asistencia de estacionario. s = {x,y,z,hd,vx,vy,vz,pitch,roll,fan,onGround}.
   inp = {f (W/S), yaw (A=+1/D=-1), up (Espacio=+1, C/Ctrl=-1), boost}; ground(x,z) -> suelo; collide(q,r) como en el visor (q.y = altura de los patines) */
export const VTOL = { clear: 1.3, r: 3.4, vf: 36, vfBoost: 62, vb: 12, vUp: 11, vUpBoost: 17, yawRate: 1.5, ceil: 260 };
export function vtolStep(s, inp, dt, ground, collide = null, P = VTOL) {
  const fx = Math.sin(s.hd), fz = Math.cos(s.hd), f = inp.f || 0, dv = f >= 0 ? f * (inp.boost ? P.vfBoost : P.vf) : f * P.vb;
  const k = Math.min(1, (s.onGround ? 3 : 1.1) * dt); s.vx += (fx * dv - s.vx) * k; s.vz += (fz * dv - s.vz) * k;
  const dvy = (inp.up || 0) * ((inp.up > 0 && inp.boost) ? P.vUpBoost : P.vUp); s.vy += (dvy - s.vy) * Math.min(1, (dvy ? 2.2 : 3.2) * dt);
  const turn = (inp.yaw || 0) * P.yawRate * (s.onGround ? .6 : 1); s.hd += turn * dt;
  s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; let hit = 0;
  if (collide) { const q = { x: s.x, y: s.y - P.clear, z: s.z }, qx = q.x, qz = q.z; collide(q, P.r); const dx = q.x - qx, dz = q.z - qz; if (dx || dz) { s.x = q.x; s.z = q.z; hit = Math.hypot(s.vx, s.vz); s.vx *= .25; s.vz *= .25; } }
  const g = ground(s.x, s.z) + P.clear; s.onGround = false; if (s.y <= g) { s.y = g; if (s.vy < 0) s.vy = 0; s.onGround = (inp.up || 0) <= 0; } if (s.y > P.ceil) { s.y = P.ceil; if (s.vy > 0) s.vy = 0; }
  const sp = Math.hypot(s.vx, s.vz), fwdv = s.vx * fx + s.vz * fz; const tp = Math.max(-.12, Math.min(.3, fwdv / P.vfBoost * .5)); s.pitch += (tp - s.pitch) * Math.min(1, 4 * dt); s.roll += ((-(inp.yaw || 0) * .3 * Math.min(1, sp / 12 + .25)) - s.roll) * Math.min(1, 3 * dt);
  s.fan += ((Math.min(1, Math.max(0, fwdv) / P.vf)) - s.fan) * Math.min(1, 2.2 * dt); s.speed = sp; return { hit };
}

/* BattleMech (Pulido 73). s = {x,y,z,hd (patas),torso (rumbo absoluto del torso),v,vy,fuel,phase,onGround}.
   inp = {f (W/S), turn (A=+1/D=-1), jet, run, aim (rumbo absoluto al que apunta el torso)}; las patas se alinean con el torso al avanzar (asistencia) */
export const MECH = { walk: 13, run: 20, back: 6, accel: 11, turn: .85, assist: 1.3, torsoRate: 2.6, torsoMax: 1.9, r: 4.4, g: 20, jet: 34, fuelMax: 100, burn: 38, regen: 14, stride: 9 };
const wrapA = (d) => Math.atan2(Math.sin(d), Math.cos(d));
export function mechStep(s, inp, dt, ground, collide = null, P = MECH) {
  const f = inp.f || 0; let turn = (inp.turn || 0) * P.turn;
  if (f !== 0 && !inp.turn) { const d = wrapA(s.torso - s.hd); turn += Math.max(-P.assist, Math.min(P.assist, d * 2)) * (f > 0 ? 1 : 0); }
  s.hd += turn * dt * (1 / (1 + Math.abs(s.v) / 30));
  const tgt = f > 0 ? f * (inp.run ? P.run : P.walk) : f * P.back, k = Math.min(1, (s.onGround ? P.accel : 2.5) * dt / Math.max(1, Math.abs(tgt - s.v) * .25 + 1) * 3); s.v += Math.max(-P.accel * dt * 1.6, Math.min(P.accel * dt * 1.6, tgt - s.v)) * (s.onGround ? 1 : .3);
  /* torso: sigue al apuntado con limite respecto a las patas */
  let rel = wrapA((inp.aim ?? s.torso) - s.hd); rel = Math.max(-P.torsoMax, Math.min(P.torsoMax, rel)); const cur = wrapA(s.torso - s.hd), dd = wrapA(rel - cur); s.torso = s.hd + cur + Math.max(-P.torsoRate * dt, Math.min(P.torsoRate * dt, dd));
  /* jets */
  if (inp.jet && s.fuel > 0) { s.vy += P.jet * dt; s.fuel = Math.max(0, s.fuel - P.burn * dt); } else s.fuel = Math.min(P.fuelMax, s.fuel + P.regen * dt * (s.onGround ? 2 : .4));
  s.vy -= P.g * dt; const fx = Math.sin(s.hd), fz = Math.cos(s.hd); s.x += fx * s.v * dt; s.z += fz * s.v * dt; s.y += s.vy * dt; let hit = 0;
  if (collide) { const q = { x: s.x, y: s.y, z: s.z }, qx = q.x, qz = q.z; collide(q, P.r); const dx = q.x - qx, dz = q.z - qz; if (dx || dz) { s.x = q.x; s.z = q.z; hit = Math.abs(s.v); s.v *= .2; } }
  const g = ground(s.x, s.z); s.onGround = false; if (s.y <= g) { const imp = -s.vy; s.y = g; s.vy = 0; s.onGround = true; s.land = imp > 9 ? imp : 0; } else s.land = 0;
  if (s.onGround) s.phase += Math.abs(s.v) * dt / P.stride * Math.PI; s.speed = Math.abs(s.v); return { hit };
}
