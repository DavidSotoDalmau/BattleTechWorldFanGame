/* Pulido 95: viaje jugable entre ciudades del mismo planeta. Fisica PURA (sin THREE) de un vehiculo sobre la esfera.
   Modos: walk (a pie), mech, car (coche), boat (barco), vtol. Coordenadas: vectores unitarios `dir` (posicion) y `fwd` (rumbo, tangente) en arrays [x,y,z].
   El entorno (`env`) da el suelo: { R, sample(dir)->{h,W}, road(dir)->bool }, h = suelo (m), W = superficie del agua (-Infinity si no hay). */
export const VEH = {
  walk: { label: 'A pie', v: 14, acc: 30, turn: 2.6, slope: .95, wade: 1.0, road: 1.25, off: 1, boost: 2.2, kmDay: 40, size: 1 },
  mech: { label: 'Mech', v: 45, acc: 20, turn: 1.7, slope: 1.2, wade: 3.2, road: 1.1, off: 1, boost: 2.5, kmDay: 150, size: 10 },
  car: { label: 'Coche', v: 110, acc: 38, turn: 1.5, slope: .5, wade: .45, road: 1, off: .42, boost: 2.5, kmDay: 600, size: 4.6 },
  boat: { label: 'Barco', v: 70, acc: 22, turn: .85, water: true, minDepth: 1.4, boost: 2.2, kmDay: 450, size: 9 },
  vtol: { label: 'VTOL', v: 240, acc: 70, turn: 1.25, fly: true, cruise: 140, boost: 3, kmDay: 1500, size: 13 },
};
export const MODE_IDS = Object.keys(VEH);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/* rotacion de Rodrigues de v alrededor del eje unitario k, angulo a */
const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), kd = dot(k, v) * (1 - c), kx = cross(k, v); return [v[0] * c + kx[0] * s + k[0] * kd, v[1] * c + kx[1] * s + k[1] * kd, v[2] * c + kx[2] * s + k[2] * kd]; };
export const greatCircleKm = (a, b, R) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * R / 1000;
export const bearingTo = (dir, fwd, to) => { /* angulo (rad, + = a la derecha) entre el rumbo y el destino, y distancia angular */
  const up = dir, right = norm(cross(fwd, up)), d = [to[0] - dir[0] * dot(to, dir), to[1] - dir[1] * dot(to, dir), to[2] - dir[2] * dot(to, dir)], dl = Math.hypot(d[0], d[1], d[2]);
  if (dl < 1e-12) return { ang: 0, arc: 0 }; const u = [d[0] / dl, d[1] / dl, d[2] / dl]; return { ang: Math.atan2(dot(u, right), dot(u, fwd)), arc: Math.acos(Math.max(-1, Math.min(1, dot(dir, to)))) };
};
export function rumboInicial(dir, to) { /* rumbo tangente hacia `to` */
  const d = [to[0] - dir[0] * dot(to, dir), to[1] - dir[1] * dot(to, dir), to[2] - dir[2] * dot(to, dir)]; if (Math.hypot(d[0], d[1], d[2]) < 1e-9) { const e = Math.abs(dir[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; return norm(cross(dir, e)); } return norm(d);
}
export function newState(mode, dir, fwd, env) {
  const s = env.sample(dir), spec = VEH[mode];
  return { mode, dir: norm(dir), fwd: norm(fwd), speed: 0, alt: spec.fly ? spec.cruise : 0, h: s.h, W: s.W, onRoad: false, blocked: '', dist: 0, yaw: 0, slopeNow: 0 };
}
/* altura de la superficie donde se apoya el vehiculo */
export const surfaceOf = (st, spec) => (spec.water ? st.W : spec.fly ? Math.max(st.h, st.W > -1e8 ? st.W : st.h) + st.alt : st.h + (st.W > st.h + spec.wade * .5 && !spec.fly ? 0 : 0));
export function step(st, inp, dt, env) {
  const spec = VEH[st.mode], R = env.R, thr = Math.max(-1, Math.min(1, inp.thr || 0)), str = Math.max(-1, Math.min(1, inp.steer || 0));
  /* giro: el rumbo gira alrededor de la vertical (mas lento a gran velocidad) */
  const turnK = spec.fly ? 1 : 1 / (1 + Math.abs(st.speed) / (spec.v * 1.6)); st.yaw += (str * spec.turn * turnK - st.yaw) * Math.min(1, dt * 7);
  st.fwd = norm(rot(st.fwd, st.dir, -st.yaw * dt));
  if (spec.fly) st.alt = Math.max(6, Math.min(4000, st.alt + (inp.up || 0) * 60 * dt * (inp.boost ? 2 : 1)));
  let k = 1; if (spec.fly) k = 1; else if (!spec.water) { k = st.onRoad ? spec.road : spec.off; k *= 1 - Math.min(.65, Math.max(0, st.slopeNow) / spec.slope * .5); if (st.W > st.h + .25 && !spec.water) k *= .6; }
  const vmax = spec.v * (inp.boost ? spec.boost : 1) * k, target = thr * (thr < 0 ? .35 : 1) * vmax;
  st.speed += Math.max(-spec.acc * dt * 1.5, Math.min(spec.acc * dt * (inp.boost ? 1.6 : 1), target - st.speed)); if (thr === 0) st.speed *= Math.max(0, 1 - dt * (spec.fly ? .25 : 1.2));
  const ds = st.speed * dt; st.blocked = ''; if (Math.abs(ds) < 1e-6) return st;
  const axis = norm(cross(st.dir, st.fwd)), ang = ds / (R + (st.h > 0 ? st.h : 0)), nd = norm(rot(st.dir, axis, ang)), nf = norm(rot(st.fwd, axis, ang)), s = env.sample(nd), depth = s.W > -1e8 ? s.W - s.h : 0;
  if (!spec.fly) {
    /* pendiente por una sonda de 6 m por delante */
    const pd = norm(rot(nd, axis, (ds < 0 ? -6 : 6) / R)), ph = env.sample(pd).h, slope = (ph - s.h) / 6 * (ds < 0 ? -1 : 1); st.slopeNow = slope;
    if (spec.water) { if (depth < spec.minDepth) st.blocked = 'orilla'; }
    else { if (depth > spec.wade) st.blocked = 'agua'; else if (slope > spec.slope) st.blocked = 'pendiente'; }
    if (st.blocked) { st.speed *= .15; return st; }
  }
  st.dir = nd; st.fwd = nf; st.h = s.h; st.W = s.W; st.dist += Math.abs(ds); st.onRoad = !spec.fly && !spec.water && !!env.road(nd); return st;
}
/* posicion mundial (m) del vehiculo; `hover` = altura sobre la superficie del agua o del suelo */
export function worldPos(st, R) {
  const spec = VEH[st.mode]; let r;
  if (spec.water) r = st.W; else if (spec.fly) r = Math.max(st.h, st.W > -1e8 ? st.W : st.h) + st.alt; else r = st.W > st.h + .2 && !spec.water ? st.h : st.h;
  return [st.dir[0] * (R + r), st.dir[1] * (R + r), st.dir[2] * (R + r)];
}
/* busca agua de al menos `minDepth` cerca de `dir` (espiral, paso step m, hasta maxM): devuelve {dir, d} o null */
export function findWater(env, dir, maxM, minDepth = 2.5, step = 120) {
  const R = env.R, e = Math.abs(dir[1]) < .9 ? [0, 1, 0] : [1, 0, 0], east = norm(cross(dir, e)), north = cross(dir, east);
  for (let r = 0; r <= maxM; r += step) { const n = Math.max(1, Math.round(2 * Math.PI * r / step)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, t = [east[0] * Math.cos(a) + north[0] * Math.sin(a), east[1] * Math.cos(a) + north[1] * Math.sin(a), east[2] * Math.cos(a) + north[2] * Math.sin(a)], d = norm(rot(dir, cross(dir, t), r / R)), s = env.sample(d); if (s.W > -1e8 && s.W - s.h >= minDepth) return { dir: d, d: r }; } }
  return null;
}
/* entorno a partir del modelo del planeta (generatePlanet) */
export function makeEnv(model) {
  const F = model.F, o = {}, rd = {}; let cache = null, ck = '';
  return { R: model.P.R, F,
    sample(d) { const k = d[0] + ',' + d[1] + ',' + d[2]; if (k === ck) return cache; F.sample(d[0], d[1], d[2], 4, o); cache = { h: o.h, W: o.W }; ck = k; return cache; },
    road(d) { return !!(F.roads && F.roads.at(d[0], d[1], d[2], rd) && rd.d <= rd.hw); } };
}
