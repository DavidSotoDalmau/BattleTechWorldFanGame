/* Flores y plantas ornamentales (Pulido 31).
   - generateFlowers(world): planificacion determinista y SIN Three (parterres de parques, hito 'garden', patios de cn_courtyard).
   - FlowerLayer: dibujo con InstancedMesh (una malla cercana + una lejana por especie, material y atlas compartidos),
     balanceo por viento en el vertex shader, LOD por distancia y presupuesto de triangulos segun calidad. */
import * as THREE from 'three';
import { stream } from './rng.js';
import { makeNoise } from './noise.js';
import { roadSdf } from './roadSdf.js';
import { ROW, cellUV, makeAtlas } from './flowerTex.js';

export const SPECIES = ['daisy', 'tulip', 'poppy', 'lavender', 'rose', 'cosmos', 'azalea', 'iris', 'lily', 'hydrangea', 'moss', 'fern', 'bamboo', 'maple', 'cherry'];
export const STRIDE = 8; /* x, y, z, giro, escala, variante, rango(0..1, para adelgazar por calidad), reservado */
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* separacion media (m) y escala de cada especie dentro de un parterre */
const PLANT = { daisy: { sp: .4, s: [.85, 1.25] }, tulip: { sp: .36, s: [.9, 1.2] }, poppy: { sp: .4, s: [.85, 1.2] }, lavender: { sp: .62, s: [.85, 1.2] }, rose: { sp: .95, s: [.8, 1.2] }, cosmos: { sp: .5, s: [.85, 1.25] }, azalea: { sp: 1.15, s: [.8, 1.3] }, iris: { sp: .5, s: [.85, 1.2] }, lily: { sp: .6, s: [.85, 1.2] }, hydrangea: { sp: 1.2, s: [.8, 1.2] } };

/* estilo del patio de cn_courtyard: se reproduce el flujo del generador de geometria (stream 'geo': 2 elecciones de color y la de estilo). */
export function courtyardStyle(b) { const r = stream(b.seed || 1, 'geo'); r.pick([0, 1, 2]); r.pick([0, 1, 2]); return r.pick(['zen', 'garden', 'tatami']); }

/* mezclas por faccion: baja (borde), media y alta (centro del parterre) */
const POOLS = {
  davion: { low: [['daisy', 3], ['tulip', 3], ['poppy', 1]], mid: [['lavender', 3], ['cosmos', 2]], tall: [['rose', 4], ['hydrangea', 2]] },
  steiner: { low: [['daisy', 3], ['tulip', 4]], mid: [['lavender', 3], ['cosmos', 1]], tall: [['hydrangea', 3], ['rose', 2]] },
  marik: { low: [['daisy', 2], ['poppy', 4], ['tulip', 1]], mid: [['lavender', 5], ['cosmos', 2]], tall: [['rose', 3], ['hydrangea', 1]] },
  kurita: { low: [['daisy', 2], ['tulip', 1]], mid: [['cosmos', 2], ['lily', 2], ['iris', 1]], tall: [['azalea', 5], ['hydrangea', 2]] },
  liao: { low: [['daisy', 2], ['tulip', 1]], mid: [['cosmos', 3], ['lily', 2]], tall: [['azalea', 3], ['hydrangea', 3], ['rose', 2]] },
};

class Planter {
  constructor(rng) { this.rng = rng; this.d = {}; for (const s of SPECIES) this.d[s] = []; this.count = 0; this.reject = null; }
  add(sp, x, y, z, v = 0, s = 1) { if (this.reject && this.reject(x, z)) return; this.d[sp].push(x, y, z, this.rng.next() * TAU, s, v, this.rng.next(), 0); this.count++; }
}

function makeCtx(world) {
  const T = world.terrain, sdf = world.roads._sdf || (world.roads._sdf = roadSdf(world.roads, T.size, 1.5)), K = 40, grid = new Map(), TK = 8, tg = new Map();
  for (const b of world.buildings) { const R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 2; for (let i = Math.floor((b.position.x - R) / K); i <= Math.floor((b.position.x + R) / K); i++) for (let j = Math.floor((b.position.z - R) / K); j <= Math.floor((b.position.z + R) / K); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(b); } }
  for (const p of world.props) if (p.type === 'tree') { const k = Math.floor(p.x / TK) + ',' + Math.floor(p.z / TK); (tg.get(k) || tg.set(k, []).get(k)).push(p); }
  const inBuilding = (x, z, m = 1) => { const l = grid.get(Math.floor(x / K) + ',' + Math.floor(z / K)); if (!l) return false; for (const b of l) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = x - b.position.x, dz = z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < b.dimensions.width / 2 + m && Math.abs(lz) < b.dimensions.depth / 2 + m) return true; } return false; };
  const nearTree = (x, z, r) => { for (let i = Math.floor((x - r) / TK); i <= Math.floor((x + r) / TK); i++) for (let j = Math.floor((z - r) / TK); j <= Math.floor((z + r) / TK); j++) for (const p of tg.get(i + ',' + j) || []) if (Math.hypot(p.x - x, p.z - z) < r + .25 * p.s) return true; return false; };
  const free = (x, z) => sdf.at(x, z) > 2.8 && world.roadMask.at(x, z) === 0 && !world.zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r) && !inBuilding(x, z, .8);
  const ok = (x, z) => { const h = T.heightAt(x, z); return h > .9 && T.slopeAt(x, z) < .38 && free(x, z); };
  return { T, sdf, inBuilding, nearTree, free, ok };
}

const pickW = (rng, list) => rng.weighted(list);
const shuf = (rng) => { const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---- parques ---- */
function planPark(world, F, ctx, pl, D, rng, N) {
  const { T } = ctx, pool = POOLS[F.id] || POOLS.davion, Dm = world.districtAt;
  const poly = D.polygon && D.polygon.length ? D.polygon : [[D.cx - 40, D.cz - 40], [D.cx + 40, D.cz + 40]];
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const inD = (x, z) => Dm(x, z) === D.id, nz = (x, z, f, o) => clamp(N.noise(x * f + o, z * f - o * .7) * .5 + .5, 0, 1);
  /* parterres: centros por Poisson */
  const beds = [], nb = clamp(Math.round(D.area / 900), 2, 24); let tries = 0;
  while (beds.length < nb && tries++ < nb * 40) {
    const x = rng.range(x0, x1), z = rng.range(z0, z1); if (!inD(x, z) || !ctx.ok(x, z)) continue;
    const R = rng.range(3.4, 8.2), asp = rng.range(.55, 1), ph = rng.range(0, Math.PI); if (beds.some((q) => Math.hypot(q.x - x, q.z - z) < q.R + R + 5)) continue;
    let good = 0; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; if (ctx.ok(x + Math.cos(a) * R * .8, z + Math.sin(a) * R * .8)) good++; } if (good < 6) continue;
    const vo = shuf(rng), th = { low: pickW(rng, pool.low), mid: pickW(rng, pool.mid), tall: pickW(rng, pool.tall) };
    beds.push({ x, z, R, asp, ph, k: rng.range(0, 99), vo, th });
  }
  for (const B of beds) {
    const c = Math.cos(B.ph), s = Math.sin(B.ph), step = .42, ext = B.R * 1.45;
    for (let gx = -ext; gx <= ext; gx += step) for (let gz = -ext; gz <= ext; gz += step) {
      const lx = gx + rng.range(-.2, .2), lz = gz + rng.range(-.2, .2), u = lx * c + lz * s, w = -lx * s + lz * c, r = Math.hypot(u / B.R, w / (B.R * B.asp)), th = Math.atan2(w, u);
      const bnd = 1 + .26 * N.noise(Math.cos(th) * 1.4 + B.k, Math.sin(th) * 1.4 + B.k) + .1 * Math.sin(3 * th + B.k), rho = r / bnd; if (rho >= 1) continue;
      const x = B.x + lx, z = B.z + lz, tt = clamp(.5 * nz(x, z, .33, B.k) + .5 * (1 - rho) + (rng.next() - .5) * .08, 0, 1), sp = tt < .36 ? B.th.low : tt < .64 ? B.th.mid : B.th.tall, P = PLANT[sp];
      if (rng.next() > Math.min(1, (step / P.sp) ** 2) * sstep(1, .62, rho)) continue; if (!ctx.ok(x, z) || ctx.nearTree(x, z, .8)) continue;
      const n = nz(x, z, .42, B.k * 3.1 + SPECIES.indexOf(sp) * 9), tq = clamp((n - .3) / .4, 0, 1); let v = tq < .5 ? B.vo[0] : tq < .8 ? B.vo[1] : tq < .95 ? B.vo[2] : B.vo[3]; if (rng.next() < .04) v = Math.floor(rng.next() * 4);
      pl.add(sp, x, T.heightAt(x, z), z, v, rng.range(P.s[0], P.s[1]) * (1 - .22 * rho));
    }
  }
  /* pradera: margaritas silvestres en manchas */
  for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) { if (!inD(x, z)) continue; const n = nz(x, z, .045, 55), wetN = nz(x, z, .06, 91);
    const h = T.heightAt(x, z);
    if (n > .58 && rng.next() < (n - .58) * 3.2) { const px = x + rng.range(-1.5, 1.5), pz = z + rng.range(-1.5, 1.5); if (inD(px, pz) && ctx.ok(px, pz) && !ctx.nearTree(px, pz, .6)) pl.add('daisy', px, T.heightAt(px, pz), pz, rng.next() < .65 ? 0 : rng.next() < .6 ? 2 : 1, rng.range(.5, .85)); }
    /* orillas: iris y lirios junto al agua */
    if (h > .2 && h < 1.35 && wetN > .45) { let wet = false; for (const [dx, dz] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) if (T.heightAt(x + dx, z + dz) < .12) wet = true;
      if (wet && ctx.free(x, z) && !ctx.inBuilding(x, z, 1.5)) for (let k = 0; k < 2; k++) { const px = x + rng.range(-1.4, 1.4), pz = z + rng.range(-1.4, 1.4), ph = T.heightAt(px, pz); if (ph < .2 || !inD(px, pz) || !ctx.free(px, pz)) continue; if (rng.next() < .7) pl.add(nz(px, pz, .3, 7) > .5 ? 'iris' : 'lily', px, ph, pz, Math.floor(nz(px, pz, .22, 13) * 3.99), rng.range(.9, 1.3)); } } }
  /* sotobosque japones/chino: helechos y musgo al pie de los arboles */
  if (F.id === 'kurita' || F.id === 'liao') for (const p of world.props) { if (p.type !== 'tree' || Dm(p.x, p.z) !== D.id || rng.next() > .4) continue;
    const nf = rng.int(2, 4); for (let k = 0; k < nf; k++) { const a = rng.range(0, TAU), r = rng.range(1.1, 2.1), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (ctx.ok(x, z)) pl.add('fern', x, T.heightAt(x, z), z, 0, rng.range(.8, 1.3)); }
    for (let k = 0; k < 3; k++) { const a = rng.range(0, TAU), r = rng.range(.7, 1.6), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (ctx.ok(x, z)) pl.add('moss', x, T.heightAt(x, z), z, rng.int(0, 3), rng.range(.9, 1.7)); } }
}

/* ---- rellenos en coordenadas locales de un edificio ---- */
const tfOf = (b) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation); return (lx, lz) => [b.position.x + lx * c + lz * s, b.position.z - lx * s + lz * c]; };

/* parterre rectangular/eliptico con tres alturas, manchas de color por ruido */
function fillBed(pl, rng, N, tf, base, o) {
  const { cx, cz, hw, hd, y, th, vo = [0, 1, 2, 3], k = 0, step = .4, shape = 'rect', excl = () => false, edge = .55, hAt = null, dens = 1 } = o, nzf = (x, z, f, off) => clamp(N.noise(x * f + off, z * f - off * .7) * .5 + .5, 0, 1);
  for (let gx = -hw; gx <= hw; gx += step) for (let gz = -hd; gz <= hd; gz += step) {
    const lx = gx + rng.range(-.18, .18), lz = gz + rng.range(-.18, .18), rho = shape === 'rect' ? Math.max(Math.abs(lx) / hw, Math.abs(lz) / hd) : Math.hypot(lx / hw, lz / hd); if (rho >= 1) continue;
    const X = cx + lx, Z = cz + lz; if (excl(X, Z)) continue; const [wx, wz] = tf(X, Z);
    const tt = clamp(.5 * nzf(wx, wz, .4, k) + .5 * (1 - rho) + (rng.next() - .5) * .08, 0, 1), sp = tt < .36 ? th.low : tt < .64 ? th.mid : th.tall, P = PLANT[sp];
    if (rng.next() > Math.min(1, (step / (P.sp / dens)) ** 2) * sstep(1, edge, rho)) continue;
    const n = nzf(wx, wz, .5, k * 3.1 + SPECIES.indexOf(sp) * 9), tq = clamp((n - .3) / .4, 0, 1); let v = tq < .5 ? vo[0] : tq < .8 ? vo[1] : tq < .95 ? vo[2] : vo[3]; if (rng.next() < .04) v = Math.floor(rng.next() * 4);
    pl.add(sp, wx, hAt ? hAt(wx, wz) + y : base + y, wz, v, rng.range(P.s[0], P.s[1]) * (1 - .15 * rho));
  }
}

/* Pulido 52: parterres y matas de los parques (world.parks); RNG propio y despues de todo lo anterior */
function planParkBeds(p, world, pl, rng, N) {
  const T = world.terrain, tf = (lx, lz) => [p.x + lx * Math.cos(p.rotation) + lz * Math.sin(p.rotation), p.z - lx * Math.sin(p.rotation) + lz * Math.cos(p.rotation)], hAt = (x, z) => T.heightAt(x, z), L = p.layout, mini = p.kind === 'pocket';
  /* Pulido 60: macizos mas densos (paso .3/.34 m = ~11/8 matas por m2, 4-11 tallos cada una) con helechos de relleno entre las flores; en jardineras elevadas las flores arrancan sobre la tierra */
  for (const b of L.beds) { const by = b.y > .4 ? b.y + .04 : b.y || .2, o = { cx: b.cx, cz: b.cz, hw: b.hw, hd: b.hd, y: by, th: b.th, vo: shuf(rng), k: b.k || 0, step: mini ? .34 : .3, dens: 1.7, shape: b.shape === 'ell' ? 'ell' : 'rect', edge: .7, hAt }; fillBed(pl, rng, N, tf, 0, o);
    const nf = Math.round(b.hw * b.hd * (b.shape === 'ell' ? .785 : 1) * 4 * .45); for (let i = 0; i < nf; i++) { const lx = b.cx + rng.range(-1, 1) * b.hw * .92, lz = b.cz + rng.range(-1, 1) * b.hd * .92; if (b.shape === 'ell' && ((lx - b.cx) / b.hw) ** 2 + ((lz - b.cz) / b.hd) ** 2 > .85) continue; const [wx, wz] = tf(lx, lz); pl.add('fern', wx, hAt(wx, wz) + by - .02, wz, 0, rng.range(.55, .85)); } }
  for (const q of L.plants || []) for (let i = 0; i < q.n; i++) { const a = rng.range(0, TAU), r = Math.sqrt(rng.next()) * q.r, [wx, wz] = tf(q.cx + Math.cos(a) * r, q.cz + Math.sin(a) * r); pl.add(q.sp, wx, hAt(wx, wz), wz, q.sp === 'moss' ? rng.int(0, 3) : 0, rng.range(.85, 1.3)); }
}

/* ---- hito 'garden' ---- */
function planGarden(b, F, pl, rng, N) {
  const w = b.dimensions.width, d = b.dimensions.depth, tf = tfOf(b), base = b.position.y, pr = Math.min(w, d) * .2, nzf = (x, z, f, off) => clamp(N.noise(x * f + off, z * f - off * .7) * .5 + .5, 0, 1);
  const themes = [{ low: 'tulip', mid: 'lavender', tall: 'rose' }, { low: 'daisy', mid: 'cosmos', tall: 'hydrangea' }, { low: 'poppy', mid: 'lavender', tall: 'rose' }, { low: 'tulip', mid: 'cosmos', tall: 'hydrangea' }];
  let qi = 0;
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const th = themes[qi++]; fillBed(pl, rng, N, tf, base, { cx: sx * w * .3, cz: sz * d * .3, hw: w * .1 * .92, hd: d * .1 * .92, y: .78, th, vo: shuf(rng), k: qi * 7.3, step: .38, edge: .7 }); }
  const lawnY = .22, onPath = (x, z) => Math.abs(x) < 2.1 || Math.abs(z) < 2.1, inBasin = (x, z) => Math.hypot(x, z) < pr + 3.2;
  const bench = (x, z) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { if (Math.abs(x - sx * w * .43) < 1.3 && Math.abs(z - sz * 2.8) < 2.1) return true; if (Math.abs(x - sx * 2.8) < 2.1 && Math.abs(z - sz * d * .43) < 1.3) return true; } return false; };
  const inBed = (x, z) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (Math.abs(x - sx * w * .3) < w * .1 + .3 && Math.abs(z - sz * d * .3) < d * .1 + .3) return true; return false; };
  /* lavanda flanqueando los dos ejes */
  for (let s = 0; s < 4; s++) { const ax = s < 2, dir = s % 2 ? 1 : -1, len = (ax ? w : d) * .46;
    for (let t = pr + 3.6; t < len; t += .46) for (const side of [-1, 1]) for (let o = 2.3; o < 3.7; o += .5) { const a = dir * t + rng.range(-.12, .12), c = side * o + rng.range(-.12, .12), lx = ax ? a : c, lz = ax ? c : a; if (bench(lx, lz) || inBed(lx, lz) || rng.next() > .55) continue;
      const [wx, wz] = tf(lx, lz), v = nzf(wx, wz, .3, 5) > .5 ? 0 : 1, sp = o > 3.2 ? 'daisy' : 'lavender'; pl.add(sp, wx, base + lawnY, wz, sp === 'daisy' ? (rng.next() < .7 ? 0 : 2) : v, rng.range(.9, 1.25)); } }
  /* anillo de iris y lirios alrededor de la fuente */
  for (let a = 0; a < TAU; a += .045) for (let r = pr + 3.5; r < pr + 5.6; r += .55) { const aa = a + rng.range(-.03, .03), rr = r + rng.range(-.15, .15), lx = Math.cos(aa) * rr, lz = Math.sin(aa) * rr; if (onPath(lx, lz) || rng.next() > .5) continue; const [wx, wz] = tf(lx, lz), n = nzf(wx, wz, .35, 3);
    pl.add(n > .5 ? 'iris' : 'lily', wx, base + lawnY, wz, Math.floor(nzf(wx, wz, .25, 11) * 3.99), rng.range(.9, 1.3)); }
  /* borde exterior: hortensias y rosales */
  for (const sx of [-1, 1]) for (let lz = -d * .46; lz < d * .46; lz += .62) for (const o of [0, .55, 1.1]) { const lx = sx * (w * .405 + o * 1.2 + rng.range(-.1, .1)), z = lz + rng.range(-.2, .2); if (onPath(lx, z) || bench(lx, z) || rng.next() > .7) continue; const [wx, wz] = tf(lx, z), tall = o < .6;
    pl.add(tall ? 'hydrangea' : 'rose', wx, base + lawnY, wz, Math.floor(nzf(wx, wz, .2, 17) * 3.99), rng.range(.9, 1.25)); }
  for (const sz of [-1, 1]) for (let lx = -w * .4; lx < w * .4; lx += .62) { const z = sz * (d * .405 + rng.range(0, 1.2)), x = lx + rng.range(-.2, .2); if (onPath(x, z) || bench(x, z) || rng.next() > .6) continue; const [wx, wz] = tf(x, z);
    pl.add(rng.next() < .5 ? 'hydrangea' : 'rose', wx, base + lawnY, wz, Math.floor(nzf(wx, wz, .2, 21) * 3.99), rng.range(.9, 1.25)); }
}

/* ---- patio de cn_courtyard (geometria replicada de buildingGeo.js, caso 'cn_courtyard') ---- */
function planCourtyard(b, F, pl, rng, N) {
  const sty = courtyardStyle(b); if (sty === 'tatami') return;
  const w = b.dimensions.width, d = b.dimensions.depth, tw = Math.max(2.2, w * .15), dN = d * .26, zfN = -d / 2 + .6 + dN, zg = d / 2 - .6 - 1.2, cw = w - 2 * (.6 + tw) - 1.6, c0 = (zfN + 1.4 + zg - .6) / 2, cl = zg - .6 - zfN - 1.4;
  if (!(cw > 3 && cl > 3)) return;
  const tf = tfOf(b), base = b.position.y, y0 = .25, nzf = (x, z, f, off) => clamp(N.noise(x * f + off, z * f - off * .7) * .5 + .5, 0, 1), hx = cw / 2 - .22, z0 = c0 - cl / 2 + .22, z1 = c0 + cl / 2 - .22;
  if (sty === 'zen') {
    const gy = y0 + .03, steps = Math.floor(cl / 1.5), pine = [cw * .36, c0 - cl * .12], basin = [-cw * .36, c0 + cl * .22], lant = [-cw * .36, c0 - cl * .3];
    const bad = (x, z, m = 0) => (Math.abs(x) < cw * .36 + .2 + m && Math.abs(z - c0) < cl * .33 + .2 + m) || (Math.abs(x) < .6 + m && z > zfN + 1.4 && z < zfN + 1.6 + steps * 1.5) || Math.hypot(x - pine[0], z - pine[1]) < 1.4 + m || Math.hypot(x - basin[0], z - basin[1]) < 1.8 + m || Math.hypot(x - lant[0], z - lant[1]) < .75 + m;
    /* musgo en manchas, mas denso junto a piedras */
    for (let x = -hx; x <= hx; x += .5) for (let z = z0; z <= z1; z += .5) { const lx = x + rng.range(-.2, .2), lz = z + rng.range(-.2, .2); if (Math.abs(lx) > hx || lz < z0 || lz > z1 || bad(lx, lz)) continue; const [wx, wz] = tf(lx, lz), n = nzf(wx, wz, .55, 4);
      const near = Math.min(Math.hypot(lx - pine[0], lz - pine[1]), Math.hypot(lx - basin[0], lz - basin[1]), Math.hypot(lx - lant[0], lz - lant[1])), pr = clamp(.14 + (n - .45) * 1.8 + (near < 3 ? .35 : 0), 0, .9); if (rng.next() > pr) continue;
      pl.add('moss', wx, base + gy, wz, nzf(wx, wz, .3, 9) > .55 ? 2 : nzf(wx, wz, .3, 2) > .5 ? 0 : 3, rng.range(.8, 1.5)); }
    /* helechos en los rincones y al pie de la sala */
    for (let k = 0; k < 7; k++) { const sx = rng.next() < .5 ? -1 : 1, cx = sx * rng.range(hx * .45, hx), cz = k < 4 ? rng.range(z0, z0 + cl * .22) : rng.range(z0, z1), nf = rng.int(3, 5); for (let q = 0; q < nf; q++) { const lx = cx + rng.range(-.55, .55), lz = cz + rng.range(-.5, .5); if (Math.abs(lx) > hx || lz < z0 || lz > z1 || bad(lx, lz, .1)) continue; const [wx, wz] = tf(lx, lz); pl.add('fern', wx, base + gy, wz, 0, rng.range(.75, 1.25)); } }
    /* bambu en las esquinas del fondo, cerezo en flor y arces pequenos */
    for (const sx of [-1, 1]) if (rng.next() < .85) { const lx = sx * (hx - .45), lz = z0 + .45, [wx, wz] = tf(lx, lz); pl.add('bamboo', wx, base + gy, wz, 0, rng.range(.85, 1.2)); if (rng.next() < .5) { const [qx, qz] = tf(lx - sx * .5, lz + .5); pl.add('bamboo', qx, base + gy, qz, 0, rng.range(.7, 1)); } }
    { const sx = rng.next() < .5 ? -1 : 1, lx = sx * cw * .16, lz = z0 + .8, [wx, wz] = tf(lx, lz); if (rng.next() < .9 && !bad(lx, lz, -.4)) pl.add('cherry', wx, base + gy, wz, rng.int(0, 3), rng.range(.85, 1.1)); }
    for (const sx of [-1, 1]) if (rng.next() < .6) { const lx = sx * (hx - .7), lz = z1 - .8; if (bad(lx, lz, .2)) continue; const [wx, wz] = tf(lx, lz); pl.add('maple', wx, base + gy, wz, rng.next() < .65 ? rng.int(1, 2) : 0, rng.range(.8, 1.1)); }
    return;
  }
  /* estilo jardin: cesped, 2 parterres elevados, pasillo central, estanque y pinos */
  const lawnY = y0 + .09, pond = [0, c0 + cl * .1], bedTop = y0 + .38, ex = cw * .47, ez = cl * .47, bz = c0 - cl * .26;
  const bad = (x, z) => Math.abs(x) < .75 || Math.abs(z - pond[1]) < .75 || Math.hypot(x - pond[0], z - pond[1]) < 1.65 || Math.hypot(Math.abs(x) - cw * .34, z - (c0 + cl * .26)) < 1.2 || Math.hypot(x + cw * .38, z - (c0 + cl * .3)) < .8 || (Math.abs(Math.abs(x) - cw * .3) < cw * .115 && Math.abs(z - bz) < cl * .105);
  const themes = [{ low: 'daisy', mid: 'lavender', tall: 'rose' }, { low: 'tulip', mid: 'cosmos', tall: 'hydrangea' }];
  [-1, 1].forEach((sx, i) => fillBed(pl, rng, N, tf, base, { cx: sx * cw * .3, cz: bz, hw: cw * .1 * .95, hd: cl * .09 * .95, y: bedTop, th: themes[i], vo: shuf(rng), k: i * 5.1 + 2, step: .3, edge: .72 }));
  /* borde del cesped: hortensias y azaleas al fondo, lavanda y margaritas flanqueando el camino */
  for (let x = -ex; x <= ex; x += .45) for (const [zz, tall] of [[c0 - ez + .35, true], [c0 - ez + .95, false]]) { const lx = x + rng.range(-.15, .15), lz = zz + rng.range(-.15, .15); if (bad(lx, lz) || rng.next() > .62) continue; const [wx, wz] = tf(lx, lz);
    if (tall) pl.add(rng.next() < .55 ? 'hydrangea' : 'azalea', wx, base + lawnY, wz, Math.floor(nzf(wx, wz, .25, 3) * 3.99), rng.range(.85, 1.2)); else pl.add(nzf(wx, wz, .4, 8) > .5 ? 'cosmos' : 'daisy', wx, base + lawnY, wz, Math.floor(nzf(wx, wz, .3, 6) * 3.99), rng.range(.9, 1.2)); }
  for (const sx of [-1, 1]) for (let z = c0 - ez + 1.5; z < c0 + ez; z += .4) for (const o of [.95, 1.45]) { const lx = sx * (o + rng.range(-.1, .1)), lz = z + rng.range(-.1, .1); if (bad(lx, lz) || Math.abs(lz - pond[1]) < 1.3 || rng.next() > .6) continue; const [wx, wz] = tf(lx, lz); pl.add(o < 1.2 ? 'lavender' : 'daisy', wx, base + lawnY, wz, o < 1.2 ? (nzf(wx, wz, .4, 1) > .5 ? 0 : 1) : (rng.next() < .7 ? 0 : 2), rng.range(.9, 1.2)); }
  /* anillo de iris y lirios en el estanque */
  for (let a = 0; a < TAU; a += .12) for (let r = 1.75; r < 2.5; r += .38) { const lx = pond[0] + Math.cos(a + rng.range(-.05, .05)) * (r + rng.range(-.1, .1)), lz = pond[1] + Math.sin(a) * r; if (Math.abs(lx) < .6 || Math.abs(lz - pond[1]) < .6 || Math.abs(lx) > ex || lz > c0 + ez || bad(lx, lz) && Math.hypot(lx - pond[0], lz - pond[1]) < 1.7 || rng.next() > .6) continue; const [wx, wz] = tf(lx, lz); pl.add(nzf(wx, wz, .6, 4) > .5 ? 'iris' : 'lily', wx, base + lawnY, wz, Math.floor(nzf(wx, wz, .4, 12) * 3.99), rng.range(.85, 1.15)); }
}

export function generateFlowers(world) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0, F = { id: world.faction }, rng = stream(world.seed, world.faction + ':flowers:1'), N = makeNoise((world.seed ^ 0xf10e) >>> 0), pl = new Planter(rng), ctx = makeCtx(world);
  /* ninguna flor sobre calzada (hitos 'garden' atravesados por una calle) ni sobre campos/patios/corrales de la zona agricola */
  const fm = world.farmland; pl.reject = (x, z) => ctx.sdf.at(x, z) < .3 || (fm && fm.farms.length && fm.occupied(x, z, 1));
  for (const D of world.districts) if (D.type === 'park') planPark(world, F, ctx, pl, D, rng, N);
  for (const b of world.buildings) { if (b.archetype === 'garden') planGarden(b, F, pl, rng, N); else if (b.archetype === 'cn_courtyard') planCourtyard(b, F, pl, rng, N); }
  if (world.parks && world.parks.length) { const rp = stream(world.seed, world.faction + ':parkflowers:1'); pl.rng = rp; for (const p of world.parks) planParkBeds(p, world, pl, rp, N); }
  const out = {}; for (const s of SPECIES) out[s] = new Float32Array(pl.d[s]);
  return { species: out, total: pl.count, ms: typeof performance !== 'undefined' ? performance.now() - t0 : 0 };
}

/* ====================================================================================================================
   GEOMETRIA
   ==================================================================================================================== */
const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const UP = [0, 1, 0];
const bent = (n, k = .9) => v3.norm([n[0] * .5, n[1] * .5 + k, n[2] * .5]); /* normal "inflada" hacia arriba: sombreado suave y coherente por las dos caras */
const rot = (v, ax, a) => { const c = Math.cos(a), s = Math.sin(a), d = v3.dot(ax, v), cr = v3.cross(ax, v); return [v[0] * c + cr[0] * s + ax[0] * d * (1 - c), v[1] * c + cr[1] * s + ax[1] * d * (1 - c), v[2] * c + cr[2] * s + ax[2] * d * (1 - c)]; };
const mulC = (c, k) => [c[0] * k, c[1] * k, c[2] * k], lerpC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rngOf = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

class GB {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.M = []; this.W = []; }
  get n() { return this.P.length / 3; }
  vert(p, nr, u, v, c, m = 0) { this.P.push(p[0], p[1], p[2]); this.N.push(nr[0], nr[1], nr[2]); this.U.push(u, v); this.C.push(c[0], c[1], c[2]); this.M.push(m); return this.n - 1; }
  tri(a, b, c) { this.I.push(a, b, c); }
  /* tira a lo largo de una polilinea: right[i] y hw[i] por punto; uv de una fila de atlas */
  strip(pts, rights, hws, row, c0, c1, m = 0, nrm = null) {
    const { u0, u1, v0, v1 } = cellUV(row), K = pts.length - 1, base = this.n;
    for (let i = 0; i <= K; i++) { const t = i / K, p = pts[i], tg = v3.norm(v3.sub(pts[Math.min(K, i + 1)], pts[Math.max(0, i - 1)])), fn = nrm ? nrm : bent(v3.cross(rights[i], tg)), c = lerpC(c0, c1, t), v = v0 + (v1 - v0) * t;
      this.vert(v3.add(p, v3.mul(rights[i], -hws[i])), fn, u0, v, c, m); this.vert(v3.add(p, v3.mul(rights[i], hws[i])), fn, u1, v, c, m); }
    for (let i = 0; i < K; i++) { const a = base + i * 2; this.tri(a, a + 1, a + 2); this.tri(a + 1, a + 3, a + 2); }
  }
  /* cinta fina para tallos: una sola cara, color solido */
  ribbon(pts, hw, col, facing) { const right = [Math.cos(facing), 0, Math.sin(facing)], rs = pts.map(() => right); const c = cellUV(ROW.solid), uc = (c.u0 + c.u1) / 2, vc = (c.v0 + c.v1) / 2, base = this.n, K = pts.length - 1;
    for (let i = 0; i <= K; i++) { const tg = v3.norm(v3.sub(pts[Math.min(K, i + 1)], pts[Math.max(0, i - 1)])), nr = bent(v3.cross(right, tg), 1.2), cc = mulC(col, .8 + .2 * i / K); this.vert(v3.add(pts[i], v3.mul(right, -hw)), nr, uc, vc, cc); this.vert(v3.add(pts[i], v3.mul(right, hw)), nr, uc, vc, cc); }
    for (let i = 0; i < K; i++) { const a = base + i * 2; this.tri(a, a + 1, a + 2); this.tri(a + 1, a + 3, a + 2); } void rs; }
  tube(pts, radii, sides, cols) { const c = cellUV(ROW.solid), uc = (c.u0 + c.u1) / 2, vc = (c.v0 + c.v1) / 2, K = pts.length - 1, base = this.n;
    for (let i = 0; i <= K; i++) { const tg = v3.norm(v3.sub(pts[Math.min(K, i + 1)], pts[Math.max(0, i - 1)])); let a = v3.cross(tg, Math.abs(tg[0]) < .9 ? [1, 0, 0] : [0, 0, 1]); a = v3.norm(a); const bb = v3.cross(tg, a);
      for (let j = 0; j < sides; j++) { const th = j / sides * TAU, dir = v3.add(v3.mul(a, Math.cos(th)), v3.mul(bb, Math.sin(th))); this.vert(v3.add(pts[i], v3.mul(dir, radii[i])), v3.norm(v3.add(dir, [0, .35, 0])), uc, vc, cols[i]); } }
    for (let i = 0; i < K; i++) for (let j = 0; j < sides; j++) { const a = base + i * sides + j, b = base + i * sides + (j + 1) % sides, c2 = a + sides, d2 = b + sides; this.tri(a, b, c2); this.tri(b, d2, c2); } }
  /* cabeza plana en abanico (margarita, cosmos, flor de azalea): uv circular sobre la celda */
  fan(c, axis, R, segs, lift, row, col, m = 1, spin = 0, droop = .1) {
    const { u0, u1, v0, v1 } = cellUV(row), uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, hu = (u1 - u0) / 2, hv = (v1 - v0) / 2; let e1 = v3.norm(v3.cross(axis, Math.abs(axis[1]) > .9 ? [1, 0, 0] : UP)); e1 = rot(e1, axis, spin); const e2 = v3.cross(axis, e1), nr = bent(axis, .7);
    const ci = this.vert(v3.add(c, v3.mul(axis, R * lift)), nr, uc, vc, col, m), ring = [];
    for (let i = 0; i < segs; i++) { const a = i / segs * TAU, ca = Math.cos(a), sa = Math.sin(a); ring.push(this.vert(v3.add(v3.add(c, v3.mul(axis, -R * droop)), v3.add(v3.mul(e1, ca * R), v3.mul(e2, sa * R))), nr, uc + ca * hu, vc + sa * hv, mulC(col, .93), m)); }
    for (let i = 0; i < segs; i++) this.tri(ci, ring[i], ring[(i + 1) % segs]); }
  /* copa de varios anillos (rosa, amapola): rings = [[fraccion de radio, altura relativa]] de fuera adentro */
  cup(c, axis, R, segs, rings, ch, row, col, m = 1, spin = 0) {
    const { u0, u1, v0, v1 } = cellUV(row), uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, hu = (u1 - u0) / 2, hv = (v1 - v0) / 2; let e1 = v3.norm(v3.cross(axis, Math.abs(axis[1]) > .9 ? [1, 0, 0] : UP)); e1 = rot(e1, axis, spin); const e2 = v3.cross(axis, e1), nr = bent(axis, .7), rs = [];
    for (const [rf, hf] of rings) { const ids = []; for (let i = 0; i < segs; i++) { const a = i / segs * TAU, ca = Math.cos(a), sa = Math.sin(a); ids.push(this.vert(v3.add(v3.add(c, v3.mul(axis, hf * R)), v3.add(v3.mul(e1, ca * R * rf), v3.mul(e2, sa * R * rf))), nr, uc + ca * hu * rf, vc + sa * hv * rf, mulC(col, .8 + .2 * (1 - rf) + .1), m)); } rs.push(ids); }
    for (let k = 0; k < rs.length - 1; k++) for (let i = 0; i < segs; i++) { const a = rs[k][i], b = rs[k][(i + 1) % segs], c2 = rs[k + 1][i], d2 = rs[k + 1][(i + 1) % segs]; this.tri(a, b, c2); this.tri(b, d2, c2); }
    const ci = this.vert(v3.add(c, v3.mul(axis, ch * R)), nr, uc, vc, mulC(col, .8), m), last = rs[rs.length - 1]; for (let i = 0; i < segs; i++) this.tri(ci, last[i], last[(i + 1) % segs]); }
  /* nube de tarjetas sobre un elipsoide (copas, arbustos): normales hacia fuera para un volumen coherente */
  cards(center, rad, n, size, row, c0, c1, rnd, m = 0, flat = 0) {
    const { u0, u1, v0, v1 } = cellUV(row);
    for (let i = 0; i < n; i++) { let d = v3.norm([rnd() * 2 - 1, rnd() * 2 - 1 + .25, rnd() * 2 - 1]); const rr = .55 + .45 * Math.cbrt(rnd()), p = [center[0] + d[0] * rad[0] * rr, center[1] + d[1] * rad[1] * rr, center[2] + d[2] * rad[2] * rr];
      const nf = v3.norm(v3.add(d, [0, flat, 0])); let r1 = v3.norm(v3.cross(nf, Math.abs(nf[1]) > .95 ? [1, 0, 0] : UP)); r1 = rot(r1, nf, rnd() * TAU); const u2 = v3.cross(nf, r1), s = size * (.75 + .5 * rnd()) / 2, nr = v3.norm([d[0] * .6, d[1] * .6 + .5, d[2] * .6]);
      const col = mulC(lerpC(c0, c1, d[1] * .5 + .5), .62 + .38 * rr), a = this.vert(v3.add(p, v3.add(v3.mul(r1, -s), v3.mul(u2, -s))), nr, u0, v0, col, m), b = this.vert(v3.add(p, v3.add(v3.mul(r1, s), v3.mul(u2, -s))), nr, u1, v0, col, m), cc = this.vert(v3.add(p, v3.add(v3.mul(r1, s), v3.mul(u2, s))), nr, u1, v1, col, m), dd = this.vert(v3.add(p, v3.add(v3.mul(r1, -s), v3.mul(u2, s))), nr, u0, v1, col, m); this.tri(a, b, cc); this.tri(a, cc, dd); } }
  /* esfera facetada (bola de hortensia): proyeccion planar por cara */
  ball(c, R, detail, row, col, m = 1, rnd) { const ico = detail ? new THREE.IcosahedronGeometry(R, 0) : new THREE.OctahedronGeometry(R, 0), pa = ico.attributes.position, { u0, u1, v0, v1 } = cellUV(row); const sp = rnd() * TAU;
    for (let f = 0; f < pa.count; f += 3) { const P = [0, 1, 2].map((k) => [pa.getX(f + k), pa.getY(f + k), pa.getZ(f + k)]), fn = v3.norm(v3.add(v3.add(P[0], P[1]), P[2])), ax = Math.abs(fn[0]) > Math.abs(fn[2]) ? 0 : 2; const ids = P.map((p) => { const a = ax === 0 ? p[2] : p[0], b = p[1], ca = Math.cos(sp), sa = Math.sin(sp), uu = (a * ca - b * sa) / R * .5 + .5, vv = (a * sa + b * ca) / R * .5 + .5; return this.vert(v3.add(c, p), v3.norm(v3.add(v3.norm(p), [0, .35, 0])), u0 + (u1 - u0) * uu, v0 + (v1 - v0) * vv, mulC(col, .75 + .25 * (p[1] / R * .5 + .5)), m); }); this.tri(ids[0], ids[1], ids[2]); } ico.dispose(); }
  disc(c, R, segs, lift, row, col, m = 1, spin = 0) { this.fan(c, UP, R, segs, lift, row, col, m, spin, 0); }
  geometry(ampAbs) {
    const g = new THREE.BufferGeometry(), n = this.n, fx = new Float32Array(n * 2); let H = 0.001; for (let i = 0; i < n; i++) H = Math.max(H, this.P[i * 3 + 1]);
    const col = new Float32Array(this.C); for (let i = 0; i < n; i++) { const y = this.P[i * 3 + 1] / H, ao = .52 + .48 * sstep(0, .45, y); col[i * 3] *= ao; col[i * 3 + 1] *= ao; col[i * 3 + 2] *= ao; fx[i * 2] = ampAbs * Math.pow(y, 2); fx[i * 2 + 1] = this.M[i]; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.U), 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 2));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.I), 1)); g.userData.tris = this.I.length / 3; g.boundingSphere = null; g.computeBoundingSphere(); return g; }
}

/* curva de un tallo: de (x,0,z) a una altura H con inclinacion (lx,lz) */
const stemPts = (x, z, H, lx, lz, K, bow = 0, bf = 0) => { const p = []; for (let i = 0; i <= K; i++) { const t = i / K, e = Math.pow(t, 1.7); p.push([x + lx * e + Math.cos(bf) * bow * Math.sin(Math.PI * t), H * t, z + lz * e + Math.sin(bf) * bow * Math.sin(Math.PI * t)]); } return p; };
const tanAt = (pts) => v3.norm(v3.sub(pts[pts.length - 1], pts[pts.length - 2]));
const arcPts = (base, h, reach, rise, droop, K) => { const p = []; for (let i = 0; i <= K; i++) { const t = i / K; p.push([base[0] + Math.cos(h) * reach * t, base[1] + rise * t - droop * t * t, base[2] + Math.sin(h) * reach * t]); } return p; };
/* hoja/petalo en arco: strip con anchura hw (con forma lenticular dada por la textura) */
function arcStrip(g, base, h, reach, rise, droop, hw, K, row, c0, c1, roll = 0, m = 0) { const pts = arcPts(base, h, reach, rise, droop, K), side0 = [-Math.sin(h), 0, Math.cos(h)], rights = pts.map((p, i) => { const tg = v3.norm(v3.sub(pts[Math.min(K, i + 1)], pts[Math.max(0, i - 1)])); return rot(side0, tg, roll); }); g.strip(pts, rights, pts.map(() => hw), row, c0, c1, m); }
const GREEN = { stem: [.34, .5, .22], dark: [.26, .38, .18], white: [1, 1, 1], leaf: [.9, 1, .86] };

const AMP = { daisy: .035, tulip: .03, poppy: .05, lavender: .03, rose: .02, cosmos: .06, azalea: .012, iris: .03, lily: .03, hydrangea: .015, moss: 0, fern: .03, bamboo: .2, maple: .05, cherry: .06 };

/* cada constructor recibe lod (0 cercano, 1 lejano) y devuelve un GB; el generador de azar se reinicia por especie para que ambos LOD coincidan */
const BUILD = {
  daisy(lod, g, r) { const ns = lod ? 3 : 5, K = lod ? 2 : 3;
    for (let i = 0; i < ns; i++) { const a = r() * TAU, off = .02 + r() * .07, H = .24 + r() * .16, la = r() * TAU, lean = .03 + r() * .09, pts = stemPts(Math.cos(a) * off, Math.sin(a) * off, H, Math.cos(la) * lean, Math.sin(la) * lean, K, .01, r() * TAU), tg = tanAt(pts);
      g.ribbon(pts, .0026, GREEN.stem, r() * TAU); const hz = r() * TAU, ax = v3.norm(v3.add(v3.add(v3.mul(tg, .35), [0, .8, 0]), [Math.cos(hz) * .3, 0, Math.sin(hz) * .3])); g.fan(v3.add(pts[K], v3.mul(ax, .004)), ax, .026 + r() * .01, lod ? 7 : 11, .16, ROW.daisy, GREEN.white, 1, r() * TAU); }
    const nl = lod ? 2 : 4; for (let j = 0; j < nl; j++) arcStrip(g, [0, 0, 0], r() * TAU, .1 + r() * .05, .05 + r() * .04, .06, .016, lod ? 1 : 2, ROW.broad, GREEN.leaf, GREEN.leaf, 0); },
  tulip(lod, g, r) { const ns = lod ? 3 : 4;
    for (let i = 0; i < ns; i++) { const a = r() * TAU, off = .02 + r() * .06, H = .3 + r() * .12, la = r() * TAU, lean = .02 + r() * .05, pts = stemPts(Math.cos(a) * off, Math.sin(a) * off, H, Math.cos(la) * lean, Math.sin(la) * lean, lod ? 1 : 3, .012, r() * TAU); g.ribbon(pts, .0033, [.36, .52, .3], r() * TAU);
      const top = pts[pts.length - 1], np = lod ? 2 : 4, sp = r() * TAU; for (let q = 0; q < np; q++) { const h = sp + q / np * TAU, rd = [.004, .021, .006], ht = [0, .038, .072]; if (lod) { const ps = [0, 1, 2].map((k) => [top[0] + Math.cos(h) * rd[k], top[1] + ht[k], top[2] + Math.sin(h) * rd[k]]), sd = [-Math.sin(h), 0, Math.cos(h)]; g.strip(ps, ps.map(() => sd), [.021, .021, .021], ROW.tulip, GREEN.white, GREEN.white, 1); }
        else { const ps = [0, 1, 2].map((k) => [top[0] + Math.cos(h) * rd[k], top[1] + ht[k], top[2] + Math.sin(h) * rd[k]]), sd = [-Math.sin(h), 0, Math.cos(h)]; g.strip(ps, ps.map(() => sd), [.017, .022, .013], ROW.tulip, GREEN.white, GREEN.white, 1); } } }
    const nl = lod ? 2 : 3; for (let j = 0; j < nl; j++) arcStrip(g, [0, 0, 0], r() * TAU, .1 + r() * .05, .17 + r() * .06, .06, .028, lod ? 1 : 3, ROW.blade, [.82, .98, .92], [.82, .98, .92], r() * .6 - .3); },
  poppy(lod, g, r) { const ns = lod ? 2 : 3;
    for (let i = 0; i < ns; i++) { const a = r() * TAU, off = .02 + r() * .08, H = .36 + r() * .16, la = r() * TAU, lean = .04 + r() * .1, pts = stemPts(Math.cos(a) * off, Math.sin(a) * off, H, Math.cos(la) * lean, Math.sin(la) * lean, lod ? 2 : 3, .02, r() * TAU); g.ribbon(pts, .0022, [.42, .5, .34], r() * TAU);
      const tg = tanAt(pts), hz = r() * TAU, ax = v3.norm(v3.add(v3.add(v3.mul(tg, .3), [0, .75, 0]), [Math.cos(hz) * .4, 0, Math.sin(hz) * .4])), R = .04 + r() * .012;
      g.cup(v3.add(pts[pts.length - 1], v3.mul(ax, .004)), ax, R, lod ? 6 : 9, [[1, .3], [.55, .08]], 0, ROW.poppy, GREEN.white, 1, r() * TAU); }
    const nl = lod ? 2 : 4; for (let j = 0; j < nl; j++) arcStrip(g, [0, 0, 0], r() * TAU, .09 + r() * .05, .1 + r() * .05, .05, .032, lod ? 1 : 2, ROW.fine, [.85, .95, .8], [.85, .95, .8], 0); },
  lavender(lod, g, r) { const ns = lod ? 6 : 11;
    for (let i = 0; i < ns; i++) { const a = r() * TAU, off = r() * .12, H = .4 + r() * .16, lean = .05 + r() * .12, pts = stemPts(Math.cos(a) * off, Math.sin(a) * off, H, Math.cos(a) * lean, Math.sin(a) * lean, 2, 0, 0); g.ribbon(pts, .0022, [.42, .52, .36], r() * TAU);
      const top = pts[2], tg = tanAt(pts), sl = .1 + r() * .04, tip = v3.add(top, v3.mul(tg, sl)), f = r() * TAU, rt = [[Math.cos(f), 0, Math.sin(f)], [-Math.sin(f), 0, Math.cos(f)]];
      for (let q = 0; q < (lod ? 1 : 2); q++) g.strip([v3.add(top, v3.mul(tg, -.012)), tip], [rt[q], rt[q]], [.017, .011], ROW.lavender, GREEN.white, GREEN.white, 1); }
    const nl = lod ? 4 : 9; for (let j = 0; j < nl; j++) arcStrip(g, [0, 0, 0], r() * TAU, .14 + r() * .1, .1 + r() * .08, .06, .013, lod ? 1 : 2, ROW.blade, [.7, .86, .72], [.62, .78, .64], 0); },
  rose(lod, g, r) { const ns = lod ? 3 : 5, tops = [];
    for (let i = 0; i < ns; i++) { const a = r() * TAU, off = r() * .08, H = .5 + r() * .3, lean = .08 + r() * .2, pts = stemPts(Math.cos(a) * off, Math.sin(a) * off, H, Math.cos(a) * lean, Math.sin(a) * lean, lod ? 1 : 3, 0, 0); g.ribbon(pts, .006, [.32, .3, .16], r() * TAU); tops.push(pts[pts.length - 1]); }
    g.cards([0, .46, 0], [.34, .28, .34], lod ? 9 : 22, .15, ROW.compound, [.92, 1, .88], [1, 1, .95], r, 0, .3);
    const nb = lod ? 3 : 6; for (let i = 0; i < nb; i++) { const tp = tops[i % tops.length], hz = r() * TAU, ax = v3.norm([Math.cos(hz) * .45, .85, Math.sin(hz) * .45]), R = .034 + r() * .012, c = v3.add(tp, [(r() - .5) * .12, (r() - .5) * .08 - .03 * (i >= ns), (r() - .5) * .12]);
      if (lod) g.fan(c, ax, R * 1.1, 6, .55, ROW.rose, GREEN.white, 1, r() * TAU, .15); else g.cup(c, ax, R, 8, [[1, .05], [.72, .32], [.4, .5]], .6, ROW.rose, GREEN.white, 1, r() * TAU); } },
  cosmos(lod, g, r) { const ns = lod ? 3 : 5;
    for (let i = 0; i < ns; i++) { const a = r() * TAU, off = r() * .1, H = .7 + r() * .3, la = r() * TAU, lean = .06 + r() * .16, pts = stemPts(Math.cos(a) * off, Math.sin(a) * off, H, Math.cos(la) * lean, Math.sin(la) * lean, lod ? 2 : 3, .02, r() * TAU); g.ribbon(pts, .0028, [.38, .52, .28], r() * TAU);
      const tg = tanAt(pts), hz = r() * TAU, ax = v3.norm(v3.add(v3.add(v3.mul(tg, .3), [0, .7, 0]), [Math.cos(hz) * .45, 0, Math.sin(hz) * .45])); g.fan(v3.add(pts[pts.length - 1], v3.mul(ax, .004)), ax, .036 + r() * .01, lod ? 6 : 9, .1, ROW.cosmos, GREEN.white, 1, r() * TAU, .08); }
    const nf = lod ? 3 : 7; for (let j = 0; j < nf; j++) arcStrip(g, [0, .02 + r() * .2, 0], r() * TAU, .06 + r() * .05, .2 + r() * .2, .04, .05, 1, ROW.fine, [.9, 1, .85], [.9, 1, .85], 0); },
  azalea(lod, g, r) { g.cards([0, .3, 0], [.4, .27, .4], lod ? 8 : 20, .27, ROW.shrub, [.85, .98, .85], [1, 1, .92], r, 0, .2);
    const nf = lod ? 11 : 28; for (let i = 0; i < nf; i++) { const d = v3.norm([r() * 2 - 1, r() * .9 + .15, r() * 2 - 1]), p = [d[0] * .42, .28 + d[1] * .3, d[2] * .42], ax = v3.norm(v3.add(d, [0, .5, 0])); g.fan(p, ax, .036 + r() * .012, lod ? 4 : 5, .22, ROW.azalea, GREEN.white, 1, r() * TAU, .1); } },
  iris(lod, g, r) { const nl = lod ? 4 : 7; for (let j = 0; j < nl; j++) arcStrip(g, [(r() - .5) * .06, 0, (r() - .5) * .06], r() * TAU, .08 + r() * .1, .45 + r() * .2, .03, .03, lod ? 1 : 3, ROW.blade, [.84, 1, .8], [.9, 1, .85], (r() - .5) * .6);
    const ns = lod ? 1 : 2; for (let i = 0; i < ns; i++) { const a = r() * TAU, H = .62 + r() * .2, lean = .03 + r() * .05, pts = stemPts(Math.cos(a) * .03, Math.sin(a) * .03, H, Math.cos(a) * lean, Math.sin(a) * lean, 2, 0, 0); g.ribbon(pts, .004, [.34, .5, .26], r() * TAU); const top = pts[2], sp = r() * TAU;
      for (let q = 0; q < (lod ? 2 : 3); q++) { const h = sp + q / (lod ? 2 : 3) * TAU; arcStrip(g, top, h, .065, .01, .06, .036, lod ? 1 : 2, ROW.iris, GREEN.white, GREEN.white, 0, 1); arcStrip(g, v3.add(top, [0, .01, 0]), h + Math.PI / 3, .012, .075, .01, .026, 1, ROW.iris, mulC(GREEN.white, .95), GREEN.white, 0, 1); } } },
  lily(lod, g, r) { const nl = lod ? 4 : 7; for (let j = 0; j < nl; j++) arcStrip(g, [0, 0, 0], r() * TAU, .26 + r() * .16, .3 + r() * .1, .24, .028, lod ? 2 : 3, ROW.blade, [.8, 1, .72], [.86, 1, .76], (r() - .5) * .5);
    const ns = lod ? 1 : 2; for (let i = 0; i < ns; i++) { const a = r() * TAU, H = .55 + r() * .22, lean = .05 + r() * .1, pts = stemPts(0, 0, H, Math.cos(a) * lean, Math.sin(a) * lean, 2, 0, 0); g.ribbon(pts, .0035, [.36, .5, .26], r() * TAU); const top = pts[2];
      for (let f = 0; f < (lod ? 1 : 2); f++) { const c = v3.add(top, [(r() - .5) * .07, -f * .06, (r() - .5) * .07]), sp = r() * TAU, nt = lod ? 4 : 6; for (let q = 0; q < nt; q++) arcStrip(g, c, sp + q / nt * TAU, .07, .025, .035, .026, lod ? 1 : 2, ROW.lily, GREEN.white, GREEN.white, 0, 1); } } },
  hydrangea(lod, g, r) { g.cards([0, .36, 0], [.36, .3, .36], lod ? 6 : 14, .19, ROW.broad, [.88, 1, .85], [1, 1, .95], r, 0, .25);
    const nb = lod ? 3 : 6; for (let i = 0; i < nb; i++) { const a = r() * TAU, rd = .05 + r() * .26, c = [Math.cos(a) * rd, .5 + r() * .22 - rd * .3, Math.sin(a) * rd]; g.ball(c, .09 + r() * .035, lod ? 0 : 1, ROW.hydra, GREEN.white, 1, r); } },
  moss(lod, g, r) { const R = .4; g.fan([0, .004, 0], UP, R, lod ? 6 : 9, .14, ROW.moss, [.95, 1, .95], 1, r() * TAU, 0); if (!lod) g.fan([.12, .03, -.08], UP, R * .62, 7, .2, ROW.moss, [1, 1, 1], 1, r() * TAU, 0); },
  fern(lod, g, r) { const nf = lod ? 5 : 9; for (let j = 0; j < nf; j++) arcStrip(g, [0, .01, 0], j / nf * TAU + r() * .5, .26 + r() * .16, .2 + r() * .12, .24, .085, lod ? 2 : 4, ROW.fern, [.86, 1, .86], [1, 1, .95], (r() - .5) * .5); },
  bamboo(lod, g, r) { const nc = lod ? 4 : 6, sides = lod ? 3 : 5, K = lod ? 4 : 7;
    for (let i = 0; i < nc; i++) { const a = r() * TAU, off = Math.sqrt(r()) * .5, H = 3.1 + r() * 1.4, la = a + (r() - .5) * .8, lean = .3 + r() * .5, x = Math.cos(a) * off, z = Math.sin(a) * off, pts = [], rad = [], cols = [];
      for (let k = 0; k <= K; k++) { const t = k / K, e = Math.pow(t, 2.2); pts.push([x + Math.cos(la) * lean * e, H * t, z + Math.sin(la) * lean * e]); rad.push(.026 * (1 - t * .55) * (k % 2 ? 1 : 1.18)); cols.push(k % 2 ? [.43, .55, .22] : [.58, .62, .3]); }
      g.tube(pts, rad, sides, cols); const top = pts[K];
      g.cards(v3.add(top, [0, -.5, 0]), [.55, .8, .55], lod ? 4 : 9, .62, ROW.bamboo, [.9, 1, .85], [1, 1, .95], r, 0, .1); } },
  maple(lod, g, r) { const H = 1.7 + r() * .4, sides = lod ? 3 : 5, K = lod ? 2 : 4, pts = [], rad = [], cols = [];
    for (let k = 0; k <= K; k++) { const t = k / K; pts.push([Math.sin(t * 2.2) * .12, H * t, Math.cos(t * 1.7) * .06]); rad.push(.055 * (1 - t * .6)); cols.push([.26, .2, .17]); } g.tube(pts, rad, sides, cols);
    const br = lod ? 2 : 3; for (let i = 0; i < br; i++) { const a = r() * TAU + i * 2.1, y0 = H * (.5 + r() * .2), s = pts[Math.min(K, Math.round(K * y0 / H))], p2 = [s[0] + Math.cos(a) * .55, y0 + .45, s[2] + Math.sin(a) * .55]; g.tube([[s[0], y0, s[2]], v3.mul(v3.add([s[0], y0, s[2]], p2), .5), p2], [.026, .02, .012], 3, [[.26, .2, .17], [.26, .2, .17], [.26, .2, .17]]);
      g.cards(v3.add(p2, [0, .1, 0]), [.55, .32, .55], lod ? 6 : 15, .4, ROW.maple, [.78, .8, .78], [1, 1, 1], r, 1, .2); }
    g.cards([pts[K][0], H + .12, pts[K][2]], [.6, .34, .6], lod ? 6 : 15, .4, ROW.maple, [.78, .8, .78], [1, 1, 1], r, 1, .2); },
  cherry(lod, g, r) { const H = 2.0 + r() * .4, sides = lod ? 3 : 6, K = lod ? 2 : 4, pts = [], rad = [], cols = [];
    for (let k = 0; k <= K; k++) { const t = k / K; pts.push([Math.sin(t * 2.6) * .16, H * t, Math.cos(t * 2) * .08]); rad.push(.085 * (1 - t * .62)); cols.push([.2, .15, .13]); } g.tube(pts, rad, sides, cols);
    const br = lod ? 3 : 5; for (let i = 0; i < br; i++) { const a = i / br * TAU + r() * .8, y0 = H * (.52 + r() * .2), s = pts[Math.min(K, Math.round(K * y0 / H))], p2 = [s[0] + Math.cos(a) * .85, y0 + .5, s[2] + Math.sin(a) * .85]; g.tube([[s[0], y0, s[2]], v3.mul(v3.add([s[0], y0, s[2]], p2), .5), p2], [.035, .026, .016], 3, [[.2, .15, .13], [.2, .15, .13], [.2, .15, .13]]);
      g.cards(v3.add(p2, [0, .12, 0]), [.7, .42, .7], lod ? 5 : 14, .42, ROW.cherry, [.9, .88, .9], [1, 1, 1], r, 1, .15); }
    g.cards([pts[K][0], H + .1, pts[K][2]], [.75, .45, .75], lod ? 5 : 14, .42, ROW.cherry, [.9, .88, .9], [1, 1, 1], r, 1, .15);
    if (!lod) for (let i = 0; i < 9; i++) { const a = r() * TAU, d = .3 + r() * 1.3; g.disc([Math.cos(a) * d, .012, Math.sin(a) * d], .09 + r() * .04, 5, 0, ROW.cherry, [.95, .93, .95], 1, r() * TAU); } },
};
/* la geometria de hierba/hojas de la cara lejana es mas ligera; presupuesto indicativo de triangulos por instancia se mide al construir */
const CAST = new Set(['azalea', 'hydrangea', 'bamboo', 'maple', 'cherry', 'rose']);
const QCFG = { low: { rn: 16, rf: 46, dens: .42, trisN: 45000, trisF: 35000 }, medium: { rn: 26, rf: 72, dens: .75, trisN: 120000, trisF: 80000 }, high: { rn: 38, rf: 105, dens: 1, trisN: 240000, trisF: 170000 } };
const CELL = 24;

/* ====================================================================================================================
   RENDER
   ==================================================================================================================== */
export class FlowerLayer {
  constructor(viewer, world) {
    this.viewer = viewer; this.world = world; this.group = new THREE.Group(); this.group.name = 'flores'; this.sp = []; this.enabled = true; this.lastQ = null; this.lastCam = new THREE.Vector3(1e9, 0, 1e9); this.dirty = true; this.frame = 0;
    const data = world.flowers || (world.flowers = generateFlowers(world)); this.data = data;
    this.atlas = makeAtlas(); this.U = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFade: { value: new THREE.Vector2(60, 72) }, uWind: { value: 1 } };
    const U = this.U; const mat = new THREE.MeshStandardMaterial({ map: this.atlas, vertexColors: true, alphaTest: .12, alphaToCoverage: !/[?&]a2c=0/.test(location.search), side: THREE.DoubleSide, roughness: .8, metalness: 0 });
    mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFx; attribute float aVar; uniform float uTime, uWind; uniform vec3 uCam; uniform vec2 uFade;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv.x += aVar * aFx.y * 0.25;\n#endif')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = instanceMatrix[3].xyz; float ph = ip.x * .37 + ip.z * .53;
          float gust = sin(uTime * 1.15 + ip.x * .05 + ip.z * .035) * .6 + sin(uTime * 2.3 + ph) * .4;
          float fl = sin(uTime * 4.1 + ph * 2. + position.y * 3.) * .25;
          vec3 wd = vec3(gust * uWind + fl * .3, 0., (gust * .55 * uWind + fl * .2)) * aFx.x;
          mat3 im = mat3(instanceMatrix); transformed += (wd * im) / max(dot(im[0], im[0]), 1e-4);
          float fade = 1. - smoothstep(uFade.x, uFade.y, distance(ip.xz, uCam.xz)); transformed *= fade; }`);
      sh.fragmentShader = sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); };
    mat.customProgramCacheKey = () => 'flowers31'; this.mat = mat; (viewer.extraMats || (viewer.extraMats = [])).push(mat);
    this.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.atlas, alphaTest: .45, side: THREE.DoubleSide });
    for (const name of SPECIES) { const arr = data.species[name]; if (!arr || !arr.length) continue; this.addSpecies(name, arr); }
  }
  addSpecies(name, arr) {
    const n = arr.length / STRIDE, cells = new Map();
    for (let i = 0; i < n; i++) { const cx = Math.floor(arr[i * STRIDE] / CELL), cz = Math.floor(arr[i * STRIDE + 2] / CELL), k = cx * 4096 + cz; let c = cells.get(k); if (!c) cells.set(k, c = { x: (cx + .5) * CELL, z: (cz + .5) * CELL, idx: [] }); c.idx.push(i); }
    const rec = { name, arr, cells: [...cells.values()], n, meshes: [], tris: [0, 0], cand: [[], []] };
    for (let lod = 0; lod < 2; lod++) { const g = new GB(); BUILD[name](lod, g, rngOf(SPECIES.indexOf(name) * 7919 + 13)); const geo = g.geometry(AMP[name]); rec.tris[lod] = geo.userData.tris;
      const cap = Math.min(n, lod ? 14000 : 5000), mesh = new THREE.InstancedMesh(geo, this.mat, Math.max(1, cap)); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 3), 3); const av = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap)), 1); geo.setAttribute('aVar', av); mesh.userData.av = av; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'flores_' + name + (lod ? '_lejos' : '_cerca');
      if (!lod && CAST.has(name)) mesh.customDepthMaterial = this.depthMat; rec.meshes.push(mesh); this.group.add(mesh); }
    this.sp.push(rec);
  }
  setEnabled(on) { this.enabled = on; this.group.visible = on; }
  stats() { let near = 0, far = 0, tn = 0, tf = 0; for (const s of this.sp) { near += s.meshes[0].count; far += s.meshes[1].count; tn += s.meshes[0].count * s.tris[0]; tf += s.meshes[1].count * s.tris[1]; } return { total: this.data.total, near, far, trisNear: tn, trisFar: tf, tris: tn + tf }; }
  rebuild(cam, q) {
    const cfg = QCFG[q] || QCFG.medium, rn2 = cfg.rn * cfg.rn, rf2 = cfg.rf * cfg.rf, px = cam.x, pz = cam.z, shadow = q !== 'low';
    let totN = 0, totF = 0;
    for (const s of this.sp) { const cn = s.cand[0], cf = s.cand[1]; cn.length = 0; cf.length = 0; const a = s.arr;
      for (const c of s.cells) { const dc = Math.hypot(c.x - px, c.z - pz) - CELL * .75; if (dc > cfg.rf) continue; for (const i of c.idx) { const dx = a[i * STRIDE] - px, dz = a[i * STRIDE + 2] - pz, d2 = dx * dx + dz * dz; if (d2 < rn2) cn.push(i); else if (d2 < rf2) cf.push(i); } }
      totN += cn.length * s.tris[0] * cfg.dens; totF += cf.length * s.tris[1] * cfg.dens; }
    const thN = Math.min(1, cfg.trisN / Math.max(1, totN)), thF = Math.min(1, cfg.trisF / Math.max(1, totF));
    for (const s of this.sp) for (let lod = 0; lod < 2; lod++) { const mesh = s.meshes[lod], list = s.cand[lod], keepF = cfg.dens * (lod ? thF : thN), a = s.arr, cap = mesh.instanceMatrix.count, M = mesh.instanceMatrix.array, C = mesh.instanceColor.array, V = mesh.userData.av.array; let k = 0;
      for (let q2 = 0; q2 < list.length && k < cap; q2++) { const i = list[q2], o = i * STRIDE, rank = a[o + 6]; if (rank >= keepF) continue; const sc = a[o + 4], sy = sc * (.92 + .16 * ((rank * 13.7) % 1)), ca = Math.cos(a[o + 3]) * sc, sa = Math.sin(a[o + 3]) * sc, m = k * 16;
        M[m] = ca; M[m + 1] = 0; M[m + 2] = -sa; M[m + 3] = 0; M[m + 4] = 0; M[m + 5] = sy; M[m + 6] = 0; M[m + 7] = 0; M[m + 8] = sa; M[m + 9] = 0; M[m + 10] = ca; M[m + 11] = 0; M[m + 12] = a[o]; M[m + 13] = a[o + 1]; M[m + 14] = a[o + 2]; M[m + 15] = 1;
        const br = .84 + .3 * ((rank * 29.1) % 1), hu = ((rank * 7.7) % 1 - .5) * .08; C[k * 3] = br * (1 + hu); C[k * 3 + 1] = br; C[k * 3 + 2] = br * (1 - hu); V[k] = a[o + 5]; k++; }
      mesh.count = k; mesh.visible = k > 0; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.userData.av.needsUpdate = true; mesh.castShadow = !lod && shadow && CAST.has(s.name); }
    this.U.uFade.value.set(cfg.rf - 14, cfg.rf);
  }
  update(dt) {
    if (!this.enabled || !this.sp.length) return; const v = this.viewer, cam = v.cam.position, q = v.quality || 'medium'; this.U.uTime.value += dt; this.U.uCam.value.copy(cam);
    if (this.dirty || q !== this.lastQ || ((++this.frame % 6) === 0 && Math.hypot(cam.x - this.lastCam.x, cam.z - this.lastCam.z) > 3)) { this.rebuild(cam, q); this.lastQ = q; this.lastCam.copy(cam); this.dirty = false; }
  }
  dispose() { this.group.traverse((o) => { o.geometry?.dispose?.(); }); this.atlas.dispose(); this.mat.dispose(); this.depthMat.dispose(); const ex = this.viewer.extraMats, i = ex ? ex.indexOf(this.mat) : -1; if (i >= 0) ex.splice(i, 1); this.group.parent?.remove(this.group); }
}

/* para pruebas y metricas: geometria de una especie sin necesidad de DOM */
export function buildSpeciesGeometry(name, lod) { const g = new GB(); BUILD[name](lod, g, rngOf(SPECIES.indexOf(name) * 7919 + 13)); return g.geometry(AMP[name]); }
