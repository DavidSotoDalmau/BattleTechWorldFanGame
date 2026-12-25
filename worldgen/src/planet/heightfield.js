/* Planeta · campo de altura determinista y puro: height(seed, params, dir). Sin THREE.
   Todo es funcion de la direccion unitaria (x,y,z): evaluable en cualquier punto y a cualquier resolucion.
   El LOD solo AÑADE octavas finas (minWave): las octavas bajas no cambian. Alturas en metros sobre el nivel del mar (0 = mar). */
import { makeNoise3, fbm3, clamp, sstep, mix, hash3 } from './noise3.js';
import { CLIMAS, CLIMA_IDS, EDADES, EDAD_IDS, regionalWeights } from './climate.js';
import { mulberry32 } from '../rng.js';

const TAU = Math.PI * 2;
export function fibDir(i, n, out) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963229728653; out[0] = Math.cos(th) * r; out[1] = y; out[2] = Math.sin(th) * r; return out; }

export function makeField(P) {
  const { R, S, seed } = P, C = P.C, A = P.A;
  const nA = makeNoise3(seed ^ 0x1badf00d), nA2 = makeNoise3(seed ^ 0x2c0ffee1), nB = makeNoise3(seed ^ 0x3b1a5ed7), nC = makeNoise3(seed ^ 0x4c11a7e5), nD = makeNoise3(seed ^ 0x5d00dad5), nE = makeNoise3(seed ^ 0x6e7ec7ed), nF = makeNoise3(seed ^ 0x7f10a7ed);
  const F = { P, R, S, T: 0, nF };
  /* ---- campo continental (placas): ruido de baja frecuencia con deformacion de dominio; las islas mezclan una escala menor ---- */
  const wi = C.islands, CF = C.cf || 1.6;
  /* continentes: nc "cascos" esfericos repelidos entre si (radio angular segun la fraccion de tierra objetivo) + deformacion de dominio + ruido de costa;
     el umbral T (solveSea) fija despues la fraccion de mar exacta. Garantiza varios continentes separados por mar. */
  const NC = ({ humedo: 6, templado: 5, arido: 5, volcanico: 5, oceanico: 4, glacial: 5, tropical: 6 })[P.clima] || 4, caps = [], prnd = mulberry32(seed ^ 0x9e3779b1);
  { const pts = []; for (let i = 0; i < NC; i++) { const u = prnd() * 2 - 1, th = prnd() * TAU, r = Math.sqrt(1 - u * u); pts.push([Math.cos(th) * r, u, Math.sin(th) * r]); }
    for (let it = 0; it < 80; it++) for (let i = 0; i < NC; i++) { let fx = 0, fy = 0, fz = 0; for (let j = 0; j < NC; j++) if (j !== i) { const d = 1 - (pts[i][0] * pts[j][0] + pts[i][1] * pts[j][1] + pts[i][2] * pts[j][2]) + .05; fx += (pts[i][0] - pts[j][0]) / (d * d); fy += (pts[i][1] - pts[j][1]) / (d * d); fz += (pts[i][2] - pts[j][2]) / (d * d); }
      let x = pts[i][0] + fx * .02, y = pts[i][1] + fy * .02, z = pts[i][2] + fz * .02; const l = Math.hypot(x, y, z); pts[i] = [x / l, y / l, z / l]; }
    const ws = pts.map(() => .65 + prnd() * .7), ws0 = ws.reduce((a, b) => a + b, 0), land = 1 - C.sea;
    pts.forEach((p, i) => { const frac = Math.min(.9, land * ws[i] / ws0 * .8); caps.push({ x: p[0], y: p[1], z: p[2], r: Math.acos(1 - 2 * frac) }); }); }
  function cont(x, y, z) {
    const wx = nA(x * 1.7 + 3.1, y * 1.7, z * 1.7), wy = nA(x * 1.7, y * 1.7 + 7.7, z * 1.7 - 2.3), wz = nA(x * 1.7 - 5.2, y * 1.7, z * 1.7 + 1.1);
    const px = x + .2 * wx, py = y + .2 * wy, pz = z + .2 * wz, pl = 1 / Math.hypot(px, py, pz);
    let f = -9; for (let i = 0; i < NC; i++) { const c = caps[i], d = (px * c.x + py * c.y + pz * c.z) * pl, th = Math.acos(d > 1 ? 1 : d < -1 ? -1 : d), v = 1 - th / c.r; if (v > f) f = v; }
    const big = fbm3(nA, px * CF, py * CF, pz * CF, 5, .5), small = fbm3(nA2, px * 3.4, py * 3.4, pz * 3.4, 4, .52);
    return (1 - wi) * (f * .9 + big * .6) + wi * (f * .55 + small * 1.7 * (.55 + .45 * big * 1.6));
  }
  F.cont = cont;
  /* batimetria y tierra baja en funcion de c = cont - T */
  const landK = 1300 * S;
  const hb = (c) => {
    if (c >= 0) return landK * c;
    const a = -c, a1 = .05; // plataforma continental: ~120 m en el primer 5 %, luego talud hasta el abismo
    if (a < a1) return -120 * S * Math.pow(a / a1, 1.4);
    const x = (a - a1) * 6000 * S; return -(120 * S + 5200 * S * Math.tanh(x / (5200 * S)));
  };
  const lfOf = (c) => sstep(-.02, .1, c);
  F.hb = hb;
  /* ---- pesos regionales de edad (viejo/normal/nuevo) y de clima ---- */
  function ageW(x, y, z, out) {
    const k = 1.35; let sum = 0;
    for (let i = 0; i < 3; i++) { const w = (EDAD_IDS[i] === P.edad ? .74 : .13) * Math.exp(1.25 * nD(x * k + i * 11.3, y * k - i * 5.1, z * k + i * 3.7)); out[i] = w; sum += w; }
    out[0] /= sum; out[1] /= sum; out[2] /= sum; return out;
  }
  const aW = new Float64Array(3), cW = new Float64Array(7);
  F.ageW = ageW;
  function climW(x, y, z, out) {
    const k = 1.1; let sum = 0;
    for (let i = 0; i < 7; i++) { const w = (CLIMA_IDS[i] === P.clima ? .74 : .26 / 6) * Math.exp(1.25 * nC(x * k + i * 7.9, y * k + 2.1 * i, z * k - i * 3.3)); out[i] = w; sum += w; }
    for (let i = 0; i < 7; i++) out[i] /= sum; return out;
  }
  F.climW = climW;
  const CLs = CLIMA_IDS.map((id) => CLIMAS[id]), ADs = EDAD_IDS.map((id) => EDADES[id]);
  const RM = ADs.map((a) => a.Rm * R), GG = ADs.map((a) => a.g), SH = ADs.map((a) => a.sharp), FL = ADs.map((a) => a.floor), MT = [0, .12, .2];
  /* ---- volcanes (lista determinista, se genera tras resolver el umbral T) ---- */
  F.volcanoes = [];
  function cones(x, y, z) {
    let h = 0; const V = F.volcanoes;
    for (let i = 0; i < V.length; i++) { const v = V[i], d = x * v.x + y * v.y + z * v.z; if (d < v.cosR) continue; const dist = Math.acos(d > 1 ? 1 : d) * R, t = dist / v.r; if (t >= 1) continue;
      let c = v.H * Math.pow(1 - t, 1.6); if (t < v.cf) c *= mix(.35, 1, (t / v.cf) * (t / v.cf)); h += c; }
    return h;
  }
  F.cones = cones;
  /* ---- altura base (sin rios, terrazas ni carreteras). st recibe el estado del bucle de octavas para continuarlo (octavas finas) ---- */
  const MAXO = 22, ST = new Float64Array(12);
  function relief(x, y, z, minWave, st) { // devuelve la suma de relieve normalizada [0..~1.2] de las octavas con longitud de onda >= minWave
    ageW(x, y, z, aW); const Rm = aW[0] * RM[0] + aW[1] * RM[1] + aW[2] * RM[2], g = aW[0] * GG[0] + aW[1] * GG[1] + aW[2] * GG[2], sharp = aW[0] * SH[0] + aW[1] * SH[1] + aW[2] * SH[2], fl = aW[0] * FL[0] + aW[1] * FL[1] + aW[2] * FL[2], mT = aW[0] * MT[0] + aW[1] * MT[1] + aW[2] * MT[2];
    const oro = fbm3(nB, x * 2.2 + 31.7, y * 2.2, z * 2.2 - 8.1, 3, .5) * 1.7, m = fl + (1 - fl) * sstep(mT - .1, mT + .4, oro);
    st[0] = Rm; st[1] = g; st[2] = sharp; st[3] = m; // parametros locales
    const Fm = 4, lam0 = R / Fm; let px = x * Fm, py = y * Fm, pz = z * Fm, amp = 1, sum = 0, k = 0, lam = lam0;
    while (k < MAXO && lam >= minWave) {
      const n = nE(px, py, pz), r = 1 - Math.abs(n), v = sharp * r * r + (1 - sharp) * (n * .5 + .5);
      sum += amp * v; amp *= g; lam *= .5; k++; const qx = px, qy = py, qz = pz; px = (qx * .8 - qz * .6) * 2.03 + 17.1; py = qy * 2.03 - 9.3; pz = (qx * .6 + qz * .8) * 2.03 + 5.7;
    }
    st[4] = px; st[5] = py; st[6] = pz; st[7] = amp; st[8] = lam; st[9] = k; st[10] = sum;
    return sum * (1 - g);
  }
  function reliefMore(st, minWave) { // continua desde el estado: octavas con lam >= minWave
    const g = st[1], sharp = st[2]; let px = st[4], py = st[5], pz = st[6], amp = st[7], lam = st[8], k = st[9], sum = st[10];
    while (k < MAXO && lam >= minWave) {
      const n = nE(px, py, pz), r = 1 - Math.abs(n), v = sharp * r * r + (1 - sharp) * (n * .5 + .5);
      sum += amp * v; amp *= g; lam *= .5; k++; const qx = px, qy = py, qz = pz; px = (qx * .8 - qz * .6) * 2.03 + 17.1; py = qy * 2.03 - 9.3; pz = (qx * .6 + qz * .8) * 2.03 + 5.7;
    }
    st[4] = px; st[5] = py; st[6] = pz; st[7] = amp; st[8] = lam; st[9] = k; st[10] = sum; return sum * (1 - g);
  }
  const abyss = (x, y, z) => fbm3(nF, x * 5.3, y * 5.3, z * 5.3, 4, .5) * 160 * S;
  /* altura base gruesa: octavas >= minWave. Rellena st para poder continuar con reliefMore (octavas finas) */
  function baseCoarse(x, y, z, minWave, st) {
    const c = cont(x, y, z) - F.T, lf = lfOf(c);
    let h = hb(c);
    const rel = relief(x, y, z, minWave, st), Rm = st[0], m = st[3];
    h += lf * Rm * m * rel * 1.3 * A.uplift * (c > 0 ? (1 + Math.min(c, .5) * .6) : 1);
    if (c < 0) h += abyss(x, y, z) * sstep(-.05, -.25, c) + 0;
    h += cones(x, y, z);
    st[11] = lf * Rm * m * 1.3 * A.uplift * (c > 0 ? (1 + Math.min(c, .5) * .6) : 1); // factor para las octavas finas
    return h;
  }
  F.baseHeight = (x, y, z, minWave = 3) => { const st = ST; let h = baseCoarse(x, y, z, minWave, st); return h; };
  /* ---- clima local: temperatura y humedad efectivas [0,1] y vulcanismo regional ---- */
  const tmpC = new Float64Array(7);
  const lapse = (h) => (h > 0 ? .42 * h / (.045 * R) : 0);
  F.lapse = lapse;
  function climate(x, y, z, h, out) {
    climW(x, y, z, tmpC); let T = 0, H = 0, V = 0, I = 0;
    for (let i = 0; i < 7; i++) { const c = CLs[i]; T += tmpC[i] * c.T; H += tmpC[i] * c.H; V += tmpC[i] * c.volc; }
    const cl = Math.sqrt(Math.max(0, 1 - y * y)), lat = Math.asin(clamp(y, -1, 1));
    let t = .02 + .98 * Math.pow(cl, 1.25) + T + .1 * nC(x * 2.5 + 5, y * 2.5, z * 2.5 - 3) - lapse(h);
    let m = .5 + H + .26 * fbm3(nC, x * 1.8 - 9, y * 1.8, z * 1.8 + 4, 2, .5) * 1.6 + .12 * Math.cos(6.4 * lat) - .22 * sstep(1, 1.5, Math.abs(lat));
    out.t = h === null ? t : clamp(t, 0, 1); out.m = clamp(m, 0, 1); out.vw = clamp(V, 0, 1); return out;
  }
  F.climate = climate;
  /* ---- umbral de mar T: biseccion para que la fraccion de mar sea la objetivo ---- */
  F.solveSea = function () {
    const K = P.N > 100 ? 9000 : 5000, c0 = new Float64Array(K), extra = new Float64Array(K), d = [0, 0, 0], st = new Float64Array(12), wl = F.coarseWave < 1e8 ? F.coarseWave : 3000 * S;
    F.T = 0; let sea = C.sea + ({ bajo: -.1, medio: 0, alto: .1 }[P.mar] || 0) + (hash3(seed, 7, 11, 13) - .5) * .06; sea = clamp(sea, .05, .93); F.seaTarget = sea;
    for (let i = 0; i < K; i++) { fibDir(i, K, d); c0[i] = cont(d[0], d[1], d[2]); relief(d[0], d[1], d[2], wl, st); extra[i] = st[0] * st[3] * st[10] * (1 - st[1]) * 1.3 * A.uplift; }
    const frac = (T) => { let n = 0; for (let i = 0; i < K; i++) { const c = c0[i] - T, h = hb(c) + lfOf(c) * extra[i] * (c > 0 ? (1 + Math.min(c, .5) * .6) : 1); if (h <= 0) n++; } return n / K; };
    let lo = -2.5, hi = 2.5; for (let it = 0; it < 34; it++) { const mid = (lo + hi) / 2; if (frac(mid) < sea) lo = mid; else hi = mid; } F.T = (lo + hi) / 2;
    // volcanes
    const nV = Math.round(S * S * (C.volc * 34 + ({ viejo: .3, normal: 1.5, nuevo: 3.5 }[P.edad])) + (C.volc > .5 ? 2 : 0)), rnd = mulberry32(seed ^ 0x70c4a1);
    F.volcanoes = []; const cand = nV * 14 + 20; const kind = C.volc > .5;
    for (let i = 0; i < cand && F.volcanoes.length < nV; i++) {
      const u = rnd() * 2 - 1, th = rnd() * TAU, r = Math.sqrt(1 - u * u), x = Math.cos(th) * r, y = u, z = Math.sin(th) * r, c = cont(x, y, z) - F.T; if (c < .03) continue;
      const rr = (kind ? 2600 + rnd() * 4200 : 2200 + rnd() * 3200) * Math.sqrt(S), H = rr * (.2 + rnd() * .22);
      F.volcanoes.push({ x, y, z, r: rr, H, cf: .13 + rnd() * .1, cosR: Math.cos(rr / R) });
    }
    return F.T;
  };
  /* ---- lava: campos de lava (volcanico) y coladas alrededor de los conos; intensidad 0..1 ---- */
  function lavaAt(x, y, z, h, vw) {
    if (h < 1) return 0; let L = 0; const V = F.volcanoes;
    for (let i = 0; i < V.length; i++) { const v = V[i], d = x * v.x + y * v.y + z * v.z; if (d < v.cosR) continue; const t = Math.acos(d > 1 ? 1 : d) * R / v.r; if (t >= .85) continue; if (t < v.cf * .8) { L = 1; break; }
      const rr = 1 - Math.abs(nE(x * R / 2200, y * R / 2200, z * R / 2200)); L = Math.max(L, (1 - t) * sstep(.72, .92, rr) * 1.3); }
    const lf = sstep(.5, .85, vw); if (lf > .02) { const rr = 1 - Math.abs(nE(x * R / 2600 + 3, y * R / 2600, z * R / 2600 - 1)), cr = 1 - Math.abs(nE(x * R / 140, y * R / 140, z * R / 140)); L = Math.max(L, lf * sstep(.84, .96, rr) * (.55 + .45 * sstep(.8, .95, cr))); }
    return clamp(L, 0, 1);
  }
  F.lavaAt = lavaAt;
  F.fieldsAt = (x, y, z) => cont(x, y, z) - F.T;
  F.reliefState = relief; F.reliefMore = reliefMore; F.baseCoarse = baseCoarse;
  /* ---- ganchos humanos y de agua (los rellena planet.js) ---- */
  F.rivers = null; F.cityHook = null; F.sett = null; F.roads = null; F.lakeLevel = null; F.saltAt = null;
  const rv = { d: 0, hw: 0, vr: 0, surf: 0, depth: 0, w: 0 }, sv = { d: 0, r0: 0, r1: 0, hc: 0, k: 0 }, rd = { d: 0, hw: 0, sh: 0, hr: 0, bridge: 0 }, stS = new Float64Array(12);
  F.rv = rv; F.rd = rd;
  /* ---- muestreo completo (spacing = separacion de vertices en metros; define las octavas y la visibilidad del surco) ----
     o.h altura final; o.W nivel de agua (-Infinity = seco); o.rip ribera 0..1; o.rpaint pintura de rio (vista lejana); o.hb altura base */
  F.sample = function (x, y, z, spacing, o, human = true) {
    const minWave = Math.max(2 * spacing, 2.5), st = stS, WC = F.coarseWave;
    let h = baseCoarse(x, y, z, Math.max(minWave, WC), st); o.hb = h; let fine = 0, damp = 1, W = -Infinity, rip = 0, rpaint = 0, riv = 0;
    const fineOn = minWave < WC, fineMul = st[11];
    // rios
    let rOn = false, bed = 0, rs = 1;
    if (human && F.rivers && F.rivers.at(x, y, z, rv, A.meander)) {
      const fade = sstep(.4 * spacing, 2.2 * spacing, rv.vr), tw = (1 - sstep(rv.hw * .9, rv.vr, rv.d)) * fade;
      damp = 1 - .85 * tw; rip = (1 - sstep(rv.hw, rv.hw * 3 + 30 + .4 * spacing, rv.d)) * (rv.w > 0 ? 1 : 0);
      const hwp = Math.max(rv.hw, .55 * spacing), wp = clamp(rv.hw / (.35 * spacing), 0, 1); rpaint = wp * (1 - sstep(hwp * .7, hwp, rv.d));
      if (fade > 0) { rOn = true; bed = rv.surf - rv.depth; rs = 1 - fade * (1 - sstep(rv.hw * .8, rv.vr, rv.d)); }
    }
    if (fineOn) { const s0 = st[10] * (1 - st[1]); fine = (reliefMore(st, minWave) - s0) * fineMul; h += fine * damp; }
    if (rOn) { h = mix(bed, h, rs); if (rv.d < rv.hw * 1.05 && h < rv.surf) { W = rv.surf; riv = 1; } }
    if (human) {
      if (F.sett && F.sett.at(x, y, z, sv)) { const w = (1 - sstep(sv.r0, sv.r1, sv.d)) * sv.k; if (w > 0) h = mix(h, sv.hc, w); }
      if (F.roads && F.roads.at(x, y, z, rd) && !rd.bridge) { const w = 1 - sstep(rd.hw, rd.hw + rd.sh, rd.d); if (w > 0) h = mix(h, rd.hr, w); }
      if (F.cityHook) h = F.cityHook(x, y, z, h); /* Pulido 63: ciudad incrustada / campo de aterrizaje (null por defecto) */
    }
    if (h < 0 && W < 0) W = 0; else if (h < 0 && W > -Infinity) W = Math.max(W, 0);
    if (F.lakeLevel) { const L = F.lakeLevel(x, y, z); if (L > h && L > W) W = L; }
    o.h = h; o.W = W; o.rip = rip; o.rpaint = rpaint; o.riv = riv; return o;
  };
  F.coarseWave = 1e9; // el modelo lo fija a ~2.2 celdas de la malla global al construirse; 1e9 = todo es grueso (sin octavas finas)
  F.height = (x, y, z, spacing = 4) => { const o = hs; F.sample(x, y, z, spacing, o); return o.h; };
  const hs = { h: 0, W: 0, rip: 0, rpaint: 0, hb: 0 };
  return F;
}
