/* Planeta · descenso e incrustacion de ciudades (Pulido 63). Modulo PURO (sin THREE): se prueba en Node.
   - cityEmbedFrame: marco local de una ciudad dentro del planeta (origen, ejes tangentes rotados por `heading`, cota base, huella, semilla).
   - makeCityHook / blendHeight: el terreno del planeta bajo la huella sigue el terreno de la ciudad (plano tangente + curvatura) y se funde con el natural.
   - roadEnds: donde las carreteras del planeta cruzan el borde de la huella (se recortan alli y se enlazan con una calle de la ciudad).
   - padTarget / villagePadSite: circulo de aterrizaje (ciudad real o campo marcado de un pueblo).
   - landingPlan: trayectoria determinista de ~60 s (orbita -> reentrada -> frenado -> estacionario -> descenso vertical) con claves cada 0,25 s.
   - manualStep, classifyTouchdown: modelo de vuelo manual sencillo y criterio de aterrizaje.
   Misma semilla + mismo planeta = mismas claves (no usa Math.random ni el reloj). */
import { sstep, mix, clamp, hash3 } from './noise3.js';
import { padLayout, PAD } from '../padLayout.js';
import { CITY_SIZES } from '../citySize.js';
import { ROAD_KINDS } from './roads.js';

export const EMBED_MARGIN = 700; /* Pulido 85: 350 -> 700 (costura mas suave); m de fundido planeta<-ciudad fuera del cuadrado de la ciudad */
export const OFF_DEPTH = 1.5; /* el terreno del planeta queda 1,5 m bajo la malla de la ciudad (la malla gana siempre) */
export const RING = PAD.RING; /* 55 m: anillo de aterrizaje */
export const TOUCH_VV = 3; /* m/s: velocidad vertical maxima para un aterrizaje correcto */
export const LOAD_DIST = 3000, DROP_DIST = 6000; /* m: genera la ciudad a < 3 km; la elimina a > 6 km (histeresis) */
export const SHIP = { len: 65.5, wid: 51.6, hull: 14, gear: 7.5, contact: 8.2 }; /* Leopard: contorno de padLayout; contact = altura del casco sobre el suelo con el tren extendido */
export const embeds = (city) => !!city && city.cat <= 1 && !city.noEmbed; /* solo ciudad y mediana incrustan; pueblos/aldeas: campo marcado */

const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
export { V as vec3 };

/* base tangente (este, norte) en una direccion unitaria (igual que settleView.basis) */
export function tangentBasis(d) {
  let e = [-d[2], 0, d[0]]; const l = Math.hypot(e[0], e[2]); if (l < 1e-8) e = [1, 0, 0]; else e = [e[0] / l, 0, e[2] / l]; const n = V.norm(V.cross(d, e)); return { e, n };
}

/* ---------- marco de incrustacion ---------- */
/* city: asentamiento del planeta ({id, dir, hc, heading, size, faction, citySeed, cat}); opts.size fuerza otro tamano (pruebas). */
export function cityEmbedFrame(planet, city, opts = {}) {
  const size = opts.size || city.size, sizeM = (CITY_SIZES[size] || CITY_SIZES.large).size, half = sizeM / 2, R = planet.P.R, up = V.norm(city.dir), { e, n } = tangentBasis(up);
  const th = city.heading || 0, ex = V.norm(V.add(V.mul(e, Math.cos(th)), V.mul(n, Math.sin(th)))), ez = V.norm(V.cross(ex, up)), hc = city.hc, margin = EMBED_MARGIN;
  const rFoot = half * Math.SQRT2, reach = rFoot + margin + 60;
  return { kind: 'city', id: city.id, size, sizeM, half, margin, R, up, ex, ez, hc, hRef: 0, origin: V.mul(up, R + hc), citySeed: city.citySeed, faction: city.faction, rFoot, cosMax: Math.cos(Math.min(1.5, reach / R)), offDepth: OFF_DEPTH };
}
/* cota de referencia de la ciudad (media del terreno de la ciudad sobre el cuadrado, rejilla 9x9): lo que se ve en el origen del marco es la cota hc del planeta */
export function cityRefHeight(T) { let s = 0, n = 0; const h = T.size / 2; for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) { s += T.heightAt(-h + i * T.size / 8, -h + j * T.size / 8); n++; } return s / n; }

/* ciudad (x, y, z locales de la ciudad) -> sistema del planeta; y = cota de la ciudad (se resta hRef) */
export function cityToPlanet(f, x, y, z, out = [0, 0, 0]) { const yy = y - f.hRef; for (let k = 0; k < 3; k++) out[k] = f.origin[k] + x * f.ex[k] + yy * f.up[k] + z * f.ez[k]; return out; }
export function planetToCity(f, p, out = [0, 0, 0]) { const v = [p[0] - f.origin[0], p[1] - f.origin[1], p[2] - f.origin[2]]; out[0] = V.dot(v, f.ex); out[2] = V.dot(v, f.ez); out[1] = V.dot(v, f.up) + f.hRef; return out; }
/* distancia con signo al cuadrado de la ciudad (negativa dentro) */
export const squareSD = (x, z, half) => { const ax = Math.abs(x) - half, az = Math.abs(z) - half; return ax > 0 || az > 0 ? Math.hypot(Math.max(ax, 0), Math.max(az, 0)) : Math.max(ax, az); };

/* Fusion de alturas: hPlanet natural, hCity altura de la malla de la ciudad (radial, sobre el mar), sd distancia con signo al cuadrado.
   Dentro: ciudad menos `off` m (bajo la malla, que gana) desvaneciendose en los 20 m del borde; fuera: smoothstep hacia el natural en `margin` m. */
export function blendHeight(hPlanet, hCity, sd, margin = EMBED_MARGIN, off = OFF_DEPTH) {
  const w = 1 - sstep(0, margin, sd), hc = hCity - off * sstep(-4, -24, sd); return hPlanet + (hc - hPlanet) * w;
}

/* Gancho de altura del planeta: F.cityHook(x,y,z,h) -> h. T = terreno de la ciudad generada (heightAt). Cada llamada resuelve h con 3 iteraciones de punto fijo. */
export function makeCityHook(f, T) {
  const { up, ex, ez, R, hc, half, margin, cosMax, hRef, offDepth } = f, Rc = R + hc;
  const solve = (x, y, z, withOff) => {
    let hh = hc, px = 0, pz = 0, sd = 0, yc = 0;
    for (let it = 0; it < 3; it++) { const r = R + hh; px = r * (x * ex[0] + y * ex[1] + z * ex[2]); pz = r * (x * ez[0] + y * ez[1] + z * ez[2]); sd = squareSD(px, pz, half); yc = T.heightAt(px, pz) - hRef; if (withOff) yc -= offDepth * sstep(-4, -24, sd); hh = Math.hypot(Rc + yc, px, pz) - R; }
    solve.sd = sd; solve.px = px; solve.pz = pz; return hh;
  };
  const hook = (x, y, z, h) => { if (x * up[0] + y * up[1] + z * up[2] < cosMax) return h; const hh = solve(x, y, z, true), w = 1 - sstep(0, margin, solve.sd); return h + (hh - h) * w; };
  hook.kind = 'city'; hook.frame = f;
  /* superficie de la malla de la ciudad (radial) o null si cae fuera del cuadrado; para el suelo de la nave */
  hook.surface = (x, y, z) => { if (x * up[0] + y * up[1] + z * up[2] < cosMax) return null; const hh = solve(x, y, z, false); return solve.sd < 0 ? hh : null; };
  hook.sdAt = (x, y, z) => { if (x * up[0] + y * up[1] + z * up[2] < cosMax) return 1e9; solve(x, y, z, false); return solve.sd; };
  hook.inside = (x, y, z, pad = 0) => hook.sdAt(x, y, z) < pad; /* recorte de carreteras y bosques */
  return hook;
}
/* Gancho de un campo marcado (pueblos/aldeas): disco plano r0 a cota hc con fundido hasta r1. */
export function makeDiscHook(f) {
  const { up, R, hc, r0, r1 } = f, cosMax = Math.cos(Math.min(1.5, (r1 + 60) / R));
  const hook = (x, y, z, h) => { const c = x * up[0] + y * up[1] + z * up[2]; if (c < cosMax) return h; const d = Math.acos(Math.min(1, c)) * R, w = 1 - sstep(r0, r1, d); return h + (hc - h) * w; };
  hook.kind = 'field'; hook.frame = f;
  hook.surface = (x, y, z) => { const c = x * up[0] + y * up[1] + z * up[2]; return c >= cosMax && Math.acos(Math.min(1, c)) * R < r0 ? hc : null; };
  hook.sdAt = (x, y, z) => { const c = x * up[0] + y * up[1] + z * up[2]; return c < cosMax ? 1e9 : Math.acos(Math.min(1, c)) * R - r0; };
  hook.inside = (x, y, z, pad = 0) => hook.sdAt(x, y, z) < pad;
  return hook;
}

/* ---------- carreteras del planeta que llegan a la huella ---------- */
/* Devuelve [{ road, kind, hw, side:'a'|'b', k (ultima muestra FUERA), x, z (locales de la ciudad), tx, tz (rumbo hacia el interior), keep:[i0,i1] }].
   Las muestras dentro del cuadrado se recortan; la carretera termina en la ultima muestra exterior (< 1 muestra = 24 m del borde). */
export function roadEnds(planet, f, inside = (x, z) => squareSD(x, z, f.half) < 0) {
  const out = [], R = planet.P.R, hit = [0, 0, 0], p = [0, 0, 0];
  for (const r of planet.roads.roads) {
    const n = r.n, D = r.dirs; let any = false; const ins = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const dx = D[3 * i], dy = D[3 * i + 1], dz = D[3 * i + 2]; if (dx * f.up[0] + dy * f.up[1] + dz * f.up[2] < f.cosMax) continue; const rr = R + r.hr[i]; p[0] = dx * rr; p[1] = dy * rr; p[2] = dz * rr; planetToCity(f, p, hit); if (inside(hit[0], hit[2])) { ins[i] = 1; any = true; } }
    if (!any) continue;
    for (let i = 0; i < n; i++) if (ins[i]) { let j = i; while (j + 1 < n && ins[j + 1]) j++; const K = ROAD_KINDS[r.kind];
      for (const [k, kin, side] of [[i - 1, i, 'a'], [j + 1, j, 'b']]) { if (k < 0 || k >= n) continue; if ((side === 'a' && i === 0) || (side === 'b' && j === n - 1)) { /* extremo de la carretera dentro: solo una entrada */ }
        const rr = R + r.hr[k]; p[0] = D[3 * k] * rr; p[1] = D[3 * k + 1] * rr; p[2] = D[3 * k + 2] * rr; planetToCity(f, p, hit); const x = hit[0], z = hit[2], rk = R + r.hr[kin]; const q = [D[3 * kin] * rk, D[3 * kin + 1] * rk, D[3 * kin + 2] * rk], hi = planetToCity(f, q, [0, 0, 0]); let tx = hi[0] - x, tz = hi[2] - z; const tl = Math.hypot(tx, tz) || 1;
        out.push({ road: r.id, kind: r.kind, hw: K.hw, end: side === 'a' ? i : j, k, x, z, tx: tx / tl, tz: tz / tl, cut: [i, j] }); }
      i = j; }
  }
  return out;
}

/* ---------- circulo de aterrizaje ---------- */
/* Pad del espaciopuerto de una ciudad generada (coordenadas locales de la ciudad). n = 1 | 2. */
export function padTarget(world, n = 1) {
  const b = world.buildings.find((q) => q.archetype === 'landing_pad'); if (!b) return null;
  const L = padLayout(b.dimensions.width, b.dimensions.depth, b.ring || undefined), c = L.circles.find((q) => q.n === n) || L.circles[0], cs = Math.cos(b.rotation), sn = Math.sin(b.rotation), P = b.position;
  const lay = (lx, lz) => [P.x + cs * lx + sn * lz, P.z - sn * lx + cs * lz], q = lay(c.x, c.z), nose = [sn, cs];
  return { x: q[0], z: q[1], y: P.y + .5, r: c.r, n: c.n, circles: L.circles.map((o) => { const w = lay(o.x, o.z); return { n: o.n, x: w[0], z: w[1], r: o.r }; }), nose, w: b.dimensions.width, d: b.dimensions.depth, rect: { x: P.x, z: P.z, rot: b.rotation } };
}
/* Campo marcado junto a un pueblo/aldea: 12 candidatos a 100 m del anillo de la terraza; gana el mas llano y seco (determinista). */
export function villagePadSite(planet, city, nCand = 12) {
  const F = planet.F, R = planet.P.R, up = V.norm(city.dir), { e, n } = tangentBasis(up), seed = planet.P.seed, d0 = city.r1 + 110, o = { h: 0, W: 0 };
  let best = null; const th0 = hash3(seed, city.id, 53, 9) * Math.PI * 2;
  for (let k = 0; k < nCand; k++) {
    const a = th0 + k * Math.PI * 2 / nCand, sx = Math.cos(a), sz = Math.sin(a), at = (dx, dz) => { const v = V.norm(V.add(V.add(V.mul(up, R), V.mul(e, dx)), V.mul(n, dz))); return v; };
    const c = at(sx * d0, sz * d0); let hmin = 1e9, hmax = -1e9, sum = 0, cnt = 0, wet = false;
    for (const [rr, m] of [[0, 1], [RING * .8, 8], [RING * 1.5, 8]]) for (let i = 0; i < m; i++) { const b = i * Math.PI * 2 / m, p = V.norm(V.add(V.add(V.mul(up, R), V.mul(e, sx * d0 + Math.cos(b) * rr)), V.mul(n, sz * d0 + Math.sin(b) * rr))); F.sample(p[0], p[1], p[2], 6, o, true); if (o.W > -Infinity || o.h < 3) wet = true; hmin = Math.min(hmin, o.h); hmax = Math.max(hmax, o.h); sum += o.h; cnt++; }
    const sc = (hmax - hmin) + (wet ? 1e4 : 0) + k * .01; if (!best || sc < best.score) best = { score: sc, dir: c, hc: sum / cnt, relief: hmax - hmin };
  }
  const up2 = best.dir, tb = tangentBasis(up2), th = hash3(seed, city.id, 17, 3) * Math.PI;
  const ex = V.norm(V.add(V.mul(tb.e, Math.cos(th)), V.mul(tb.n, Math.sin(th)))), ez = V.norm(V.cross(ex, up2));
  return { kind: 'field', id: city.id, size: city.size, R, up: up2, ex, ez, hc: best.hc, hRef: 0, origin: V.mul(up2, R + best.hc), r0: RING + 28, r1: RING + 28 + 90, relief: best.relief, citySeed: city.citySeed, faction: city.faction };
}

/* ---------- trayectoria de aterrizaje ---------- */
const hermite = (ts, ys, ms) => (t) => { let i = 0; while (i < ts.length - 2 && t > ts[i + 1]) i++; const h = ts[i + 1] - ts[i], u = clamp((t - ts[i]) / h, 0, 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * ms[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * ms[i + 1]; };
/* pendientes monotonas (Fritsch-Carlson sencillo) con extremos fijados */
function slopes(ts, ys, m0, mN) {
  const n = ts.length, d = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (ts[i + 1] - ts[i]));
  m[0] = m0; m[n - 1] = mN; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return m;
}
/* cuaternion (x,y,z,w) de la base (x=derecha, y=arriba, z=morro) */
function quatFromBasis(r, u, f) {
  const m00 = r[0], m01 = u[0], m02 = f[0], m10 = r[1], m11 = u[1], m12 = f[1], m20 = r[2], m21 = u[2], m22 = f[2], tr = m00 + m11 + m22; let x, y, z, w;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = s / 4; y = (m01 + m10) / s; z = (m02 + m20) / s; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = s / 4; z = (m12 + m21) / s; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = s / 4; }
  const l = Math.hypot(x, y, z, w) || 1; return [x / l, y / l, z / l, w / l];
}
export const shipBasis = (up, fwdH, pitch) => { const c = Math.cos(pitch), s = Math.sin(pitch); const fwd = V.norm(V.add(V.mul(fwdH, c), V.mul(up, s))), u2 = V.norm(V.sub(V.mul(up, c), V.mul(fwdH, s))), right = V.norm(V.cross(u2, fwd)); return { right, up: u2, fwd }; };

/* Perfil de altura de la atmosfera del visor: H = 0,06 R (la referencia "60 km" de la Tierra escalada al radio daria 1 km a R = 120 km: invisible; se usa H) */
export const atmoH = (R) => R * .06;
export const PHASES = ['orbita', 'reentrada', 'frenado', 'estacionario', 'descenso'];

/* landingPlan(planet, city, pad?, opts?) -> { duration, keys[], at(t), frame, pad, target }
   pad: { x, z, y, nose:[x,z] } en coordenadas locales del marco (ciudad generada, o campo marcado: x=z=0). Sin pad se apunta al centro del marco. */
export function landingPlan(planet, city, pad = null, opts = {}) {
  const frame = opts.frame || (embeds(city) ? cityEmbedFrame(planet, city) : villagePadSite(planet, city)), R = planet.P.R, H = atmoH(R), T = opts.duration || 60, dtk = opts.dt || .25, F = planet.F;
  const pp = pad || { x: 0, z: 0, y: frame.hRef + .45, nose: [0, 1] }, contact = (opts.contact ?? SHIP.contact), clearance = opts.clearance ?? 150;
  // punto de contacto en el planeta
  const tp = cityToPlanet(frame, pp.x, pp.y, pp.z), tl = V.len(tp), dT = V.mul(tp, 1 / tl), hSurf = tl - R;
  const tb = tangentBasis(dT), alpha = hash3(planet.P.seed, city.id, 41, 7) * Math.PI * 2, a = V.norm(V.add(V.mul(tb.e, Math.cos(alpha)), V.mul(tb.n, Math.sin(alpha)))); // la nave llega desde el lado +a
  const A0 = clamp(.4 * R, 12000, 48000), rho0 = 1.35 * A0, k = .3, vEnd = 1.8, A5 = 120, tauF = Math.log(1 + k * A5 / vEnd) / k, s = T / 60, t5 = T - tauF;
  // nodos (t, alt sobre el pad, rho = distancia al pad en el suelo); desde t5: aproximacion exponencial a vEnd
  const tn = [0, 14 * s, 28 * s, 38 * s, 44 * s, t5], an = [A0, .34 * A0, Math.max(1260, Math.min(.075 * A0, 3600)), 900, 330, A5], rn = [rho0, .62 * rho0, 4000, 900, 150, 0];
  const altF = hermite(tn, an, slopes(tn, an, -A0 * .5 / (14 * s), -(vEnd + k * A5))), rhoF = hermite(tn, rn, slopes(tn, rn, -rho0 * .55 / (14 * s), 0));
  const altAt = (t) => (t >= t5 ? (A5 + vEnd / k) * Math.exp(-k * (t - t5)) - vEnd / k : altF(t)), rhoAt = (t) => (t >= t5 ? 0 : Math.max(0, rhoF(t)));
  // pose a partir del perfil
  const noseP = V.norm(V.add(V.mul(V.sub(frame.ex, V.mul(dT, V.dot(frame.ex, dT))), pp.nose[0]), V.mul(V.sub(frame.ez, V.mul(dT, V.dot(frame.ez, dT))), pp.nose[1])));
  const keys = [], N = Math.round(T / dtk), pose = (t) => {
    const ph = rhoAt(t) / R, dir = V.norm(V.add(V.mul(dT, Math.cos(ph)), V.mul(a, Math.sin(ph)))); let alt = altAt(t);
    if (t < t5) { const g = F.height(dir[0], dir[1], dir[2], 14), need = g - hSurf + clearance * (1 - .6 * sstep(28 * s, t5, t)); alt = Math.max(alt, need); }
    const pos = V.mul(dir, hSurf + R + alt + contact), upL = dir; /* contact: el casco queda a `contact` m sobre el suelo con el tren abajo */
    const tanA = V.norm(V.sub(a, V.mul(upL, V.dot(a, upL)))), appr = V.mul(tanA, -1), nose0 = V.norm(V.sub(noseP, V.mul(upL, V.dot(noseP, upL)))), fh = V.norm(V.add(V.mul(appr, 1 - sstep(38 * s, t5 + 4, t)), V.mul(nose0, sstep(38 * s, t5 + 4, t))));
    const pitch = (38 * sstep(0, 6 * s, t) * (1 - sstep(24 * s, 38 * s, t)) + 7 * sstep(28 * s, 36 * s, t) * (1 - sstep(38 * s, t5, t))) * Math.PI / 180;
    return { pos, dir, alt, fh, pitch };
  };
  let prev = null;
  for (let i = 0; i <= N; i++) {
    const t = Math.min(T, i * dtk), P = pose(t), up = P.dir, B = shipBasis(up, V.norm(V.sub(P.fh, V.mul(up, V.dot(P.fh, up)))), P.pitch); const vel = prev ? V.mul(V.sub(P.pos, prev.pos), 1 / dtk) : [0, 0, 0], vv = V.dot(vel, up), sp = V.len(vel);
    const altG = P.alt, plasma = sstep(1.9 * H, 1.4 * H, altG) * (1 - sstep(.7 * H, .3 * H, altG)), gear = 1 - sstep(90, 250, altG), phase = t < 14 * s ? 0 : t < 28 * s ? 1 : t < 38 * s ? 2 : t < t5 ? 3 : 4;
    const thr = phase < 1 ? 0 : phase === 1 ? sstep(20 * s, 28 * s, t) * .6 : phase === 2 ? .95 : phase === 3 ? .7 : .55, fuel = 100 - 52 * Math.pow(t / T, .85);
    keys.push({ t, pos: P.pos, dir: up, q: quatFromBasis(B.right, B.up, B.fwd), alt: altG, vv: i === 0 ? 0 : vv, speed: i === 0 ? 0 : sp, vel, gear, thr, plasma: plasma * clamp(sp / 400, .25, 1), phase, fuel, rho: rhoAt(t), pitch: P.pitch });
    prev = P;
  }
  keys[0].vv = keys[1].vv; keys[0].vel = keys[1].vel; keys[0].speed = keys[1].speed;
  const at = (t) => { t = clamp(t, 0, T); const x = t / dtk, i = Math.min(N - 1, Math.floor(x)), u = x - i, A = keys[i], B = keys[i + 1], L = (p, q) => p + (q - p) * u; return { t, pos: [L(A.pos[0], B.pos[0]), L(A.pos[1], B.pos[1]), L(A.pos[2], B.pos[2])], q: nlerp(A.q, B.q, u), alt: L(A.alt, B.alt), vv: L(A.vv, B.vv), speed: L(A.speed, B.speed), vel: [L(A.vel[0], B.vel[0]), L(A.vel[1], B.vel[1]), L(A.vel[2], B.vel[2])], gear: L(A.gear, B.gear), thr: L(A.thr, B.thr), plasma: L(A.plasma, B.plasma), phase: A.phase, fuel: L(A.fuel, B.fuel), rho: L(A.rho, B.rho), pitch: L(A.pitch, B.pitch) }; };
  return { duration: T, dt: dtk, keys, at, frame, pad: pp, target: { pos: tp, dir: dT, hSurf }, approach: a, contact, touchdown: keys[N], t5 };
}
function nlerp(a, b, u) { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1, o = [a[0] + (s * b[0] - a[0]) * u, a[1] + (s * b[1] - a[1]) * u, a[2] + (s * b[2] - a[2]) * u, a[3] + (s * b[3] - a[3]) * u], l = Math.hypot(o[0], o[1], o[2], o[3]) || 1; return [o[0] / l, o[1] / l, o[2] / l, o[3] / l]; }
/* despegue = la misma trayectoria al reves (la nave sube sin plasma, tren recogido al pasar los 250 m) */
export function takeoffPlan(plan) { const T = plan.duration; return { duration: T, at: (t) => { const s = plan.at(T - t); return { ...s, vv: -s.vv, vel: [-s.vel[0], -s.vel[1], -s.vel[2]], plasma: 0, thr: s.phase >= 3 ? .8 : s.phase === 2 ? .9 : .3, fuel: s.fuel, phase: 4 - s.phase }; } }; }

/* ---------- vuelo manual sencillo ---------- */
export const FLIGHT = { g: 6, aMax: 12, aH: 14, yawRate: .9, drag: .05 };
/* estado: { p:[3], v:[3], fwd:[3] (tangente), pitch, fuel (0..100), thr, gear }. inp: { fwd, side, up (+1 espacio / -1 shift), yaw (+1 der), pitch }, assist: estabilizacion. Devuelve el estado mutado. */
export function manualStep(s, inp, dt, env) {
  const up = V.norm(s.p), vv = V.dot(s.v, up); let vh = V.sub(s.v, V.mul(up, vv));
  const fuelOk = s.fuel > 0, assist = env.assist !== false, g = FLIGHT.g, rho = Math.exp(-Math.max(0, env.alt) / (.35 * env.H));
  // vertical: con asistencia el control mantiene vv=0 sin tocar nada; espacio/shift piden +-6 m/s
  const want = assist ? (inp.up || 0) * 6 : null; let aUp;
  if (assist) aUp = g + clamp((want - vv) * 1.6, -g * .9, FLIGHT.aMax - g); else { s.thr = clamp((s.thr ?? g / FLIGHT.aMax) + (inp.up || 0) * dt * .6, 0, 1); aUp = s.thr * FLIGHT.aMax; }
  if (!fuelOk) aUp = 0; const thrTot = Math.abs(aUp) / FLIGHT.aMax;
  // horizontal: acelera segun el morro; la asistencia frena sola
  const right = V.norm(V.cross(up, s.fwd)); let ax = V.add(V.mul(s.fwd, (inp.fwd || 0) * FLIGHT.aH), V.mul(right, (inp.side || 0) * FLIGHT.aH * .6)); if (!fuelOk) ax = [0, 0, 0];
  const hl = V.len(vh); if (assist && !inp.fwd && !inp.side && hl > 0) ax = V.add(ax, V.mul(vh, -Math.min(1, .9 * dt) / Math.max(dt, 1e-3) * .5));
  const dragK = FLIGHT.drag * rho * V.len(s.v); const acc = V.add(V.add(ax, V.mul(up, aUp - g)), V.mul(s.v, -dragK));
  s.v = V.add(s.v, V.mul(acc, dt)); s.p = V.add(s.p, V.mul(s.v, dt));
  // actitud: guinada con flechas; cabeceo visual segun la aceleracion
  const up2 = V.norm(s.p), yaw = (inp.yaw || 0) * FLIGHT.yawRate * dt; if (yaw) { const c = Math.cos(yaw), sn = Math.sin(yaw), r2 = V.norm(V.cross(up2, s.fwd)); s.fwd = V.norm(V.add(V.mul(s.fwd, c), V.mul(r2, sn))); }
  s.fwd = V.norm(V.sub(s.fwd, V.mul(up2, V.dot(s.fwd, up2)))); const tp = (assist ? 0 : 0) + clamp(((inp.fwd || 0) * -.18) + (inp.pitch || 0) * .3, -.5, .5); s.pitch += (tp - s.pitch) * Math.min(1, 3 * dt);
  s.fuel = Math.max(0, s.fuel - dt * (.12 + .55 * thrTot + .25 * Math.abs(inp.fwd || 0)));
  s.thrNow = fuelOk ? clamp(thrTot, 0, 1) : 0; return s;
}
/* criterio de aterrizaje: velocidad vertical < 3 m/s y dentro del anillo (y sin deslizar ni ir muy inclinada) */
export function classifyTouchdown({ vv, hv = 0, dist, ring = RING, tilt = 0 }) {
  if (Math.abs(vv) >= TOUCH_VV) return { ok: false, reason: 'velocidad vertical ' + Math.abs(vv).toFixed(1) + ' m/s (máx. ' + TOUCH_VV + ')' };
  if (dist > ring) return { ok: false, reason: 'fuera del anillo (' + dist.toFixed(0) + ' m del centro)' };
  if (hv > 5) return { ok: false, reason: 'deslizando a ' + hv.toFixed(1) + ' m/s' };
  if (tilt > .2) return { ok: false, reason: 'demasiado inclinada' };
  return { ok: true, reason: 'aterrizaje correcto' };
}
