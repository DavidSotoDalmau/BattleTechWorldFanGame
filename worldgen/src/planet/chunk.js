/* Planeta · generacion de parches (chunks) de terreno y agua: funcion pura de (modelo, cara, nivel, ix, iy), sin THREE.
   Rejilla fija de (GRID+1)^2 vertices por parche + faldon perimetral (sin grietas entre LOD). Las alturas de borde son identicas entre parches vecinos
   del mismo nivel porque height() solo depende de la direccion (las costuras entre caras usan coordenadas +-1 exactas). */
import { faceDir, FACES, warp } from './cubesphere.js';
import { groundColor, COL, lin } from './climate.js';
import { clamp, sstep, mix } from './noise3.js';

export const GRID = 32, NV = GRID + 1;
export const faceArc = (R) => Math.PI / 2 * R;
export const edgeOf = (R, L) => faceArc(R) / (1 << L);
export const spacingOf = (R, L) => edgeOf(R, L) / GRID;
export const maxLevelFor = (R, finest = 3) => Math.ceil(Math.log2(faceArc(R) / (GRID * finest)));
export const keyOf = (f, L, ix, iy) => ((f * 14 + L) * 4096 + ix) * 4096 + iy;
export function parseKey(k) { const iy = k % 4096; k = (k - iy) / 4096; const ix = k % 4096; k = (k - ix) / 4096; const L = k % 14; return { f: (k - L) / 14, L, ix, iy }; }
/* direccion del centro del parche */
export function patchCenterDir(f, L, ix, iy, out = [0, 0, 0]) { const n = 1 << L; return faceDir(f, -1 + 2 * (ix + .5) / n, -1 + 2 * (iy + .5) / n, out); }

const rockL = lin(COL.rockl), snowL = lin(COL.snow), sandL = lin(COL.sand), seabedL = lin(COL.seabed), saltL = lin(COL.salt), ashL = lin(COL.ash), basaltL = lin(COL.basalt), ripL = lin(COL.riparian), rockD = lin(COL.rock), iceL = lin(COL.ice);
const waterFar = [.05, .22, .32];
const tmpC = [0, 0, 0], clim = { t: 0, m: 0, vw: 0 };

/* Color de un vertice (lineal). nd = coseno entre normal y radial (pendiente). Devuelve lava en out[3]. */
export function vertexColor(model, x, y, z, s, nd, spacing, out, cb) { // cb: clima base interpolado {t,m,vw} (sin altitud)
  const F = model.F, S = model.P.S, h = s.h; const t = clamp(cb.t - F.lapse(h), 0, 1), m = cb.m, vw = cb.vw;
  groundColor(t, m, tmpC); let r = Math.pow(tmpC[0], 2.2), g = Math.pow(tmpC[1], 2.2), b = Math.pow(tmpC[2], 2.2);
  const sl = 1 - nd;
  // variacion de albedo (ruido barato reutilizando el ruido de erosion)
  const k = .88 + .24 * (F.nF(x * 260, y * 260, z * 260) * .5 + .5); r *= k; g *= k; b *= k;
  // lecho marino / playa
  if (h < 0) { const f = sstep(0, -60 * S, h); r = mix(sandL[0] * .8, seabedL[0], f); g = mix(sandL[1] * .8, seabedL[1], f); b = mix(sandL[2] * .8, seabedL[2], f); }
  else { const bw = 1 - sstep(.5, 7 * S + 2, h); if (bw > 0 && t > .12) { r = mix(r, sandL[0], bw * .9); g = mix(g, sandL[1], bw * .9); b = mix(b, sandL[2], bw * .9); } }
  // alpino: por encima del limite arboreo la roca asoma
  const alp = sstep(.3, .14, t) * sstep(0, .4, h); if (alp > 0) { const a = alp * .7; r = mix(r, rockL[0], a); g = mix(g, rockL[1], a); b = mix(b, rockL[2], a); }
  // sal (cuencas cerradas)
  const cell = model.G.cellOf(x, y, z); if (model.hyd.salt[cell] && h > 0) { const sa = .85 * (.6 + .4 * k); r = mix(r, saltL[0], sa); g = mix(g, saltL[1], sa); b = mix(b, saltL[2], sa); }
  // ceniza (zonas volcanicas)
  const ash = sstep(.3, .75, vw) * (h > 0 ? 1 : 0); if (ash > 0) { r = mix(r, ashL[0], ash * .7); g = mix(g, ashL[1], ash * .7); b = mix(b, ashL[2], ash * .7); }
  // pendiente: roca
  const rw = sstep(.1, .3, sl) * (h > 0 ? 1 : .3); if (rw > 0) { r = mix(r, rockD[0] * k, rw); g = mix(g, rockD[1] * k, rw); b = mix(b, rockD[2] * k, rw); }
  // nieve: por temperatura (latitud + altitud); en pendiente muy fuerte se queda menos
  const sn = sstep(.15, .06, t) * (h > 0 ? 1 : 0) * (1 - .6 * sstep(.35, .6, sl)); if (sn > 0) { r = mix(r, snowL[0], sn); g = mix(g, snowL[1], sn); b = mix(b, snowL[2], sn); }
  // ribera y rios (vista lejana)
  if (s.rip > 0 && h > 0) { const a = s.rip * .6 * (1 - sn); r = mix(r, ripL[0], a); g = mix(g, ripL[1], a); b = mix(b, ripL[2], a); }
  if (s.rpaint > 0 && h > 0) { r = mix(r, waterFar[0], s.rpaint); g = mix(g, waterFar[1], s.rpaint); b = mix(b, waterFar[2], s.rpaint); }
  // lava
  const L = F.lavaAt(x, y, z, h, vw); if (L > 0) { const a = Math.min(1, L * 1.4); r = mix(r, basaltL[0], a * .9); g = mix(g, basaltL[1], a * .9); b = mix(b, basaltL[2], a * .9); }
  out[0] = r; out[1] = g; out[2] = b; out[3] = L; out[4] = t; out[5] = m; return out;
}

/* Construye un parche. opts.noColor para tests de costura/rendimiento. */
export function buildPatch(model, f, L, ix, iy, opts = {}) {
  const F = model.F, R = model.P.R, S = model.P.S, spacing = spacingOf(R, L), n = 1 << L, a0 = -1 + 2 * ix / n, b0 = -1 + 2 * iy / n, da = 2 / n / GRID;
  const G3 = GRID + 3, tot = G3 * G3, P3 = new Float64Array(tot * 3), H = new Float64Array(tot), Wt = new Float64Array(tot), RIP = new Float32Array(tot), RP = new Float32Array(tot), D3 = new Float64Array(tot * 3); const o = { h: 0, W: 0, rip: 0, rpaint: 0, hb: 0 }, d = [0, 0, 0]; let minH = 1e9, maxH = -1e9, wetN = 0;
  for (let j = 0; j < G3; j++) for (let i = 0; i < G3; i++) {
    const a = a0 + (i - 1) * da, b = b0 + (j - 1) * da, k = j * G3 + i; faceDir(f, a, b, d); F.sample(d[0], d[1], d[2], spacing, o, true);
    H[k] = o.h; Wt[k] = o.W; RIP[k] = o.rip; RP[k] = o.rpaint; D3[3 * k] = d[0]; D3[3 * k + 1] = d[1]; D3[3 * k + 2] = d[2]; const rr = R + o.h; P3[3 * k] = d[0] * rr; P3[3 * k + 1] = d[1] * rr; P3[3 * k + 2] = d[2] * rr;
  }
  const cd = patchCenterDir(f, L, ix, iy), center = [cd[0] * R, cd[1] * R, cd[2] * R];
  const nvMain = NV * NV, nSkirt = 4 * NV, nvTot = nvMain + nSkirt;
  const pos = new Float32Array(nvTot * 3), nor = new Float32Array(nvTot * 3), col = opts.noColor ? null : new Float32Array(nvTot * 3), lava = opts.noColor ? null : new Float32Array(nvTot);
  const idx = (i, j) => (j + 1) * G3 + (i + 1);
  // clima regional (campo suave): se evalua en nodos cada 4 vertices y se interpola bilinealmente (los nodos incluyen los bordes: costuras coherentes)
  const NN = GRID / 4 + 1, CT = new Float32Array(NN * NN), CM = new Float32Array(NN * NN), CV = new Float32Array(NN * NN);
  if (col) for (let nj = 0; nj < NN; nj++) for (let ni = 0; ni < NN; ni++) { const k = idx(ni * 4, nj * 4); F.climate(D3[3 * k], D3[3 * k + 1], D3[3 * k + 2], null, clim); CT[nj * NN + ni] = clim.t; CM[nj * NN + ni] = clim.m; CV[nj * NN + ni] = clim.vw; }
  const cbase = { t: 0, m: 0, vw: 0 }, bil = (A, i, j) => { const fi = i / 4, fj = j / 4, i0 = Math.min(NN - 2, Math.floor(fi)), j0 = Math.min(NN - 2, Math.floor(fj)), u = fi - i0, v = fj - j0; return (A[j0 * NN + i0] * (1 - u) + A[j0 * NN + i0 + 1] * u) * (1 - v) + (A[(j0 + 1) * NN + i0] * (1 - u) + A[(j0 + 1) * NN + i0 + 1] * u) * v; };
  const skirt = spacing * 1.6 + 2, vcol = [0, 0, 0, 0, 0, 0]; let rad2 = 0;
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
    const k = idx(i, j), v = j * NV + i, x = P3[3 * k] - center[0], y = P3[3 * k + 1] - center[1], z = P3[3 * k + 2] - center[2]; pos[3 * v] = x; pos[3 * v + 1] = y; pos[3 * v + 2] = z; rad2 = Math.max(rad2, x * x + y * y + z * z);
    const kl = idx(i - 1, j), kr = idx(i + 1, j), kd = idx(i, j - 1), ku = idx(i, j + 1);
    const ux = P3[3 * kr] - P3[3 * kl], uy = P3[3 * kr + 1] - P3[3 * kl + 1], uz = P3[3 * kr + 2] - P3[3 * kl + 2], vx = P3[3 * ku] - P3[3 * kd], vy = P3[3 * ku + 1] - P3[3 * kd + 1], vz = P3[3 * ku + 2] - P3[3 * kd + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; const nd = nx * D3[3 * k] + ny * D3[3 * k + 1] + nz * D3[3 * k + 2]; if (nd < 0) { nx = -nx; ny = -ny; nz = -nz; }
    nor[3 * v] = nx; nor[3 * v + 1] = ny; nor[3 * v + 2] = nz; const h = H[k]; if (h < minH) minH = h; if (h > maxH) maxH = h; if (Wt[k] > -Infinity) wetN++;
    if (col) { const s = { h, rip: RIP[k], rpaint: RP[k] }; cbase.t = bil(CT, i, j); cbase.m = bil(CM, i, j); cbase.vw = bil(CV, i, j); vertexColor(model, D3[3 * k], D3[3 * k + 1], D3[3 * k + 2], s, Math.abs(nd), spacing, vcol, cbase); col[3 * v] = vcol[0]; col[3 * v + 1] = vcol[1]; col[3 * v + 2] = vcol[2]; lava[v] = vcol[3]; }
  }
  // faldones: copia del perimetro bajada hacia el centro del planeta
  const sk = []; for (let i = 0; i < NV; i++) sk.push([i, 0]); for (let j = 0; j < NV; j++) sk.push([NV - 1, j]); for (let i = NV - 1; i >= 0; i--) sk.push([i, NV - 1]); for (let j = NV - 1; j >= 0; j--) sk.push([0, j]);
  // (perimetro con esquinas repetidas: 4*NV vertices; se recorre como cuatro lados independientes)
  const sides = [[(t) => [t, 0]], [(t) => [NV - 1, t]], [(t) => [NV - 1 - t, NV - 1]], [(t) => [0, NV - 1 - t]]];
  for (let sd = 0; sd < 4; sd++) for (let t = 0; t < NV; t++) { const [i, j] = sides[sd][0](t), v = j * NV + i, w = nvMain + sd * NV + t, k = idx(i, j), dd = skirt; pos[3 * w] = pos[3 * v] - D3[3 * k] * dd; pos[3 * w + 1] = pos[3 * v + 1] - D3[3 * k + 1] * dd; pos[3 * w + 2] = pos[3 * v + 2] - D3[3 * k + 2] * dd; nor[3 * w] = nor[3 * v]; nor[3 * w + 1] = nor[3 * v + 1]; nor[3 * w + 2] = nor[3 * v + 2]; if (col) { col[3 * w] = col[3 * v]; col[3 * w + 1] = col[3 * v + 1]; col[3 * w + 2] = col[3 * v + 2]; lava[w] = lava[v]; } }
  const out = { f, L, ix, iy, key: keyOf(f, L, ix, iy), center, spacing, minH, maxH, radius: Math.sqrt(rad2) + skirt, terrain: null, water: null, deepOnly: maxH < -60 * S };
  if (!out.deepOnly) out.terrain = { pos, nor, col, lava };
  if (wetN > 0 || minH < 0) { // agua: misma rejilla; vertices sin agua quedan 0,5 m bajo el terreno
    const wpos = new Float32Array(nvTot * 3), wdep = new Float32Array(nvTot), wice = new Float32Array(nvTot);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const k = idx(i, j), v = j * NV + i, W = Wt[k] > -Infinity ? Wt[k] : H[k] - .5, rr = R + W; wpos[3 * v] = D3[3 * k] * rr - center[0]; wpos[3 * v + 1] = D3[3 * k + 1] * rr - center[1]; wpos[3 * v + 2] = D3[3 * k + 2] * rr - center[2]; wdep[v] = Wt[k] > -Infinity ? Math.max(Wt[k] - H[k], -.5) : -.5;
      if (opts.noColor) continue; if (wdep[v] > 0 && Math.abs(D3[3 * k + 1]) > .55) { F.climate(D3[3 * k], D3[3 * k + 1], D3[3 * k + 2], 0, clim); wice[v] = clim.t < .1 ? 1 : 0; } }
    for (let sd = 0; sd < 4; sd++) for (let t = 0; t < NV; t++) { const [i, j] = sides[sd][0](t), v = j * NV + i, w = nvMain + sd * NV + t, k = idx(i, j); wpos[3 * w] = wpos[3 * v] - D3[3 * k] * skirt; wpos[3 * w + 1] = wpos[3 * v + 1] - D3[3 * k + 1] * skirt; wpos[3 * w + 2] = wpos[3 * v + 2] - D3[3 * k + 2] * skirt; wdep[w] = wdep[v]; wice[w] = wice[v]; }
    if (out.deepOnly || wdep.some((x) => x > 0)) out.water = { pos: wpos, dep: wdep, ice: wice };
  }
  return out;
}

/* indices compartidos por todos los parches: rejilla + faldones (4 lados) */
let _idx = null;
export function patchIndices() {
  if (_idx) return _idx; const ind = []; const nvMain = NV * NV;
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const a = j * NV + i, b = a + 1, c = a + NV, d = c + 1; ind.push(a, b, d, a, d, c); }
  // faldon: lado s con NV vertices del perimetro (arriba) y NV copias (abajo); el sentido evita caras traseras hacia fuera
  const top = [(t) => t, (t) => t * NV + NV - 1, (t) => (NV - 1) * NV + (NV - 1 - t), (t) => (NV - 1 - t) * NV];
  for (let sd = 0; sd < 4; sd++) for (let t = 0; t < GRID; t++) { const a = top[sd](t), b = top[sd](t + 1), c = nvMain + sd * NV + t, d = nvMain + sd * NV + t + 1; ind.push(a, c, b, b, c, d, a, b, c, b, d, c); }
  return (_idx = new Uint32Array(ind));
}
