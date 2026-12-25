import { makeNoise } from './noise.js';
import { hash2, hashStr } from './rng.js';
export const WORLD_SIZE = 1800, CELL = 4;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* Rio opcional: 'si' | 'no' | 'auto' (auto: ~50% de las semillas, determinista por semilla y faccion) */
export function riverPresent(seed, faction, mode = 'auto') { if (!faction.terrain.river || mode === 'no') return false; if (mode === 'si') return true; return hash2(seed, hashStr(faction.id), 0x7172) < .5; }
/* Pulido 57: `size` = lado de la ciudad en m (900 | 1300 | 1800 | 2400); con 1800 (WORLD_SIZE) el terreno es el de siempre bit a bit (k = 1) */
export function generateTerrain(seed, faction, rng, config = {}, size = WORLD_SIZE) {
  const P = faction.terrain, N = makeNoise(seed ^ 0x51ed), N2 = makeNoise(seed ^ 0x9e37), S = size, n = S / CELL + 1, half = S / 2, kS = half / 900, AMP = P.amp * Math.min(1, Math.max(.55, kS)); /* AMP: la relieve baja en ciudades pequenas para que las pendientes no se disparen (1800 m: AMP) */ /* kS: escala de lago, canales, costa y cuenco respecto a la ciudad grande */
  const hasRiver = riverPresent(seed, faction, config.river), H = new Float32Array(n * n), river = [], phase = rng.range(0, 6.28), rx0 = rng.range(-140, 140);
  const riverX = (z) => rx0 + 150 * Math.sin(z / 300 + phase) + 60 * N2.noise(z / 160, 3.1) ;
  if (hasRiver) for (let z = -half; z <= half; z += 30) river.push([riverX(z), z]);
  const riverW = 26, lake = P.lake ? { x: rng.range(220, 360) * kS * (rng.chance(.5) ? 1 : -1), z: rng.range(-300, 300) * kS, r: 130 * kS } : null;
  /* Pulido 55: config.sea = true | false | 'auto' (por defecto: el de la faccion). Permite probar el puerto en todas las facciones; 'auto' no cambia nada. */
  const seaOn = config.sea === true ? true : config.sea === false ? false : !!P.sea;
  const coastX = seaOn ? -half * .62 + 80 * kS * N2.noise(0, 5) : -1e9;
  const canals = P.canals ? [-360, -120, 130, 380].map((k) => k * kS + rng.range(-12, 12)) : [];
  /* Pulido 50: altura base como funcion pura de (seed, x, z): la misma que rellena la rejilla de la ciudad y la que usa la periferia (aeropuertos) */
  const baseH = (x, z) => {
    const d = Math.hypot(x, z);
    let a = N.fbm(x * P.scale, z * P.scale, 5) * .5 + .5;
    if (P.ridged) a = lerp(a, N.ridged(x * P.scale * .8 + 11, z * P.scale * .8 - 7, 5), P.ridged);
    let h = a * AMP;
    if (P.bowl) h *= .15 + .85 * sm(180 * kS, 900 * kS, d); else h = lerp(AMP * .22, h, sm(P.coreFlat * .5, P.coreFlat * (P.coreBlend ? 4.2 : 2.4), d)); /* Pulido 46: con coreBlend el llano del nucleo sube suavemente hacia las colinas (sin muro de ladera a 80 m) */
    if (P.terrace) { const q = h / P.terraceStep, f = q - Math.floor(q), st = (Math.floor(q) + sm(.25, .75, f)) * P.terraceStep; h = lerp(h, st, P.coreBlend ? P.terrace * sm(P.coreFlat * 1.3, P.coreFlat * 2.8, d) : P.terrace); } /* Pulido 46: coreBlend funde las terrazas con el nucleo plano (sin anillos de escalones alrededor del nucleo) */
    h += 3;
    if (hasRiver) { const dr = Math.abs(x - riverX(z)); h = lerp(h, 2.6, sm(150, riverW + 8, dr)); h = lerp(h, -3.2, sm(riverW + 8, riverW - 6, dr)); }
    if (lake) { const dl = Math.hypot(x - lake.x, z - lake.z); h = lerp(h, 2.4, sm(lake.r + 90, lake.r + 8, dl)); h = lerp(h, -3, sm(lake.r + 8, lake.r - 8, dl)); }
    if (seaOn) h = lerp(h, -8, sm(coastX + 70, coastX - 30, x)) ;
    for (const c of canals) { const dc = Math.abs(x - c); if (Math.abs(z) < 520 * kS) { h = lerp(h, 1.8, sm(26, 7, dc)); h = lerp(h, -2.5, sm(6, 4, dc)); } }
    return h;
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = baseH(-half + i * CELL, -half + j * CELL);
  const idx = (x, z) => { const fx = (x + half) / CELL, fz = (z + half) / CELL; return [fx, fz]; };
  const exts = []; /* periferias (Pulido 50): parches rectangulares pegados al borde de la ciudad; vacio = comportamiento de siempre */
  const heightAt = (x, z) => { if (exts.length && (x > half || x < -half || z > half || z < -half)) for (const e of exts) if (x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1) return e.at(x, z);
    let [fx, fz] = idx(x, z); fx = Math.max(0, Math.min(n - 1.001, fx)); fz = Math.max(0, Math.min(n - 1.001, fz)); const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * n + i;
    return (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + n] * (1 - u) + H[o + n + 1] * u) * v; };
  const slopeAt = (x, z) => { const e = 3, dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e); return Math.hypot(dx, dz); };
  const isWater = (x, z) => heightAt(x, z) < .15;
  const typeAt = (x, z) => { const h = heightAt(x, z), s = slopeAt(x, z); if (h < .15) return 'water'; if (h < 1.4) return 'shore';
    if (P.snow && h > AMP * .72) return 'snow'; if (s > .42 || h > AMP * .8) return 'mountain'; if (s > .14) return 'hill'; return 'plain'; };
  /* nivelacion para hitos / cimentaciones grandes */
  const flatten = (cx, cz, r, level, blend = r * .6) => { const i0 = Math.floor((cx - r - blend + half) / CELL), i1 = Math.ceil((cx + r + blend + half) / CELL), j0 = Math.floor((cz - r - blend + half) / CELL), j1 = Math.ceil((cz + r + blend + half) / CELL);
    for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) { const x = -half + i * CELL, z = -half + j * CELL, d = Math.hypot(x - cx, z - cz); if (d > r + blend) continue; const t = 1 - sm(r, r + blend, d); H[j * n + i] = lerp(H[j * n + i], level, t); } };
  /* Pulido 50 · periferia: parche de terreno fuera del cuadrado de la ciudad (lado {nx,nz} unitario). Misma funcion de altura base (mismo ruido/semilla) fundida hacia
     una meseta de cota `level` a lo largo de `ramp` m desde el borde, asi que la ciudad (|x|,|z| <= 900) no cambia y la costura es continua. */
  const extend = (nx, nz, depth, level, ramp = 110, keep = .93) => { const D = Math.ceil(depth / CELL) * CELL, e = { nx, nz, depth: D, level, ramp };
    if (nx) { e.x0 = nx > 0 ? half : -half - D; e.x1 = nx > 0 ? half + D : -half; e.z0 = -half; e.z1 = half; } else { e.z0 = nz > 0 ? half : -half - D; e.z1 = nz > 0 ? half + D : -half; e.x0 = -half; e.x1 = half; }
    e.w = Math.round((e.x1 - e.x0) / CELL) + 1; e.h = Math.round((e.z1 - e.z0) / CELL) + 1; e.H = new Float32Array(e.w * e.h);
    const vOf = (x, z) => (nx ? (x - (nx > 0 ? half : -half)) * nx : (z - (nz > 0 ? half : -half)) * nz);
    for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) { const x = e.x0 + i * CELL, z = e.z0 + j * CELL, m = keep * sm(0, ramp, vOf(x, z)); e.H[j * e.w + i] = lerp(baseH(x, z), level, m); }
    e.vOf = vOf; e.at = (x, z) => { let fx = (x - e.x0) / CELL, fz = (z - e.z0) / CELL; fx = Math.max(0, Math.min(e.w - 1.001, fx)); fz = Math.max(0, Math.min(e.h - 1.001, fz)); const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * e.w + i; return (e.H[o] * (1 - u) + e.H[o + 1] * u) * (1 - v) + (e.H[o + e.w] * (1 - u) + e.H[o + e.w + 1] * u) * v; };
    exts.push(e); return e; };
  /* nivela una banda rectangular (centro, eje unitario (ux,uz), semilongitud hl, semianchura hw) a `level` con transicion suave `blend`; solo toca las periferias */
  const flattenRect = (cx, cz, ux, uz, hl, hw, level, blend) => { for (const e of exts) { const rx = Math.max(e.x0, cx - hl - hw - blend), rX = Math.min(e.x1, cx + hl + hw + blend), rz = Math.max(e.z0, cz - hl - hw - blend), rZ = Math.min(e.z1, cz + hl + hw + blend); if (rX < rx || rZ < rz) continue;
      for (let j = Math.max(0, Math.floor((rz - e.z0) / CELL)); j <= Math.min(e.h - 1, Math.ceil((rZ - e.z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((rx - e.x0) / CELL)); i <= Math.min(e.w - 1, Math.ceil((rX - e.x0) / CELL)); i++) { const x = e.x0 + i * CELL, z = e.z0 + j * CELL, a = (x - cx) * ux + (z - cz) * uz, b = -(x - cx) * uz + (z - cz) * ux, d = Math.hypot(Math.max(0, Math.abs(a) - hl), Math.max(0, Math.abs(b) - hw)); if (d >= blend) continue; const o = j * e.w + i; e.H[o] = lerp(e.H[o], level, 1 - sm(0, blend, d)); } } };
  /* Pulido 55 · remodelado de la rejilla de la CIUDAD para el puerto (solo lo llama port.js, despues de calles/edificios; sin remodelar no cambia nada).
     snapshot/restore permiten probar un emplazamiento y deshacerlo; heightFrom(arr,x,z) = heightAt sobre una copia. */
  const snapshot = () => H.slice(), restore = (s) => { H.set(s); };
  const heightFrom = (A, x, z) => { let [fx, fz] = idx(x, z); fx = Math.max(0, Math.min(n - 1.001, fx)); fz = Math.max(0, Math.min(n - 1.001, fz)); const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * n + i; return (A[o] * (1 - u) + A[o + 1] * u) * (1 - v) + (A[o + n] * (1 - u) + A[o + n + 1] * u) * v; };
  /* plataforma rectangular (ejes del mundo) a cota `level`; fuera del rectangulo el terreno que queda por encima se recorta con talud k (m de altura por m) = "daylight" de desmonte; el que queda por debajo no se rellena. Devuelve {x0,x1,z0,z1} afectado. */
  const gradePlatform = (x0, x1, z0, z1, level, k = .5, reach = 90) => { const i0 = Math.max(0, Math.floor((x0 - reach + half) / CELL)), i1 = Math.min(n - 1, Math.ceil((x1 + reach + half) / CELL)), j0 = Math.max(0, Math.floor((z0 - reach + half) / CELL)), j1 = Math.min(n - 1, Math.ceil((z1 + reach + half) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -half + i * CELL, z = -half + j * CELL, o = j * n + i, d = Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1)); if (d === 0) H[o] = level; else if (H[o] > level) H[o] = Math.min(H[o], level + k * d); }
    return { x0: -half + i0 * CELL, x1: -half + i1 * CELL, z0: -half + j0 * CELL, z1: -half + j1 * CELL }; };
  /* corredor (carretera en desmonte/terraplen): pts [[x,z]] densos (<= ~3 m) con cotas ys; dentro de hw cota exacta; fuera, talud k hacia el terreno natural en ambos sentidos. */
  /* re-nivela solo las celdas dentro del rectangulo (tras el corredor, que puede rozar el patio) */
  const levelRect = (x0, x1, z0, z1, level) => { const i0 = Math.max(0, Math.floor((x0 + half) / CELL)), i1 = Math.min(n - 1, Math.ceil((x1 + half) / CELL)), j0 = Math.max(0, Math.floor((z0 + half) / CELL)), j1 = Math.min(n - 1, Math.ceil((z1 + half) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -half + i * CELL, z = -half + j * CELL; if (x >= x0 && x <= x1 && z >= z0 && z <= z1) H[j * n + i] = level; } };
  const gradeCorridor = (pts, ys, hw, k = .5, margin = 70) => { const R2 = (hw + margin) * (hw + margin), bd = new Float64Array(n * n).fill(1e9), by = new Float64Array(n * n), touched = []; let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
    for (let s = 0; s < pts.length; s++) { const [px, pz] = pts[s], y = ys[s]; const i0 = Math.max(0, Math.floor((px - hw - margin + half) / CELL)), i1 = Math.min(n - 1, Math.ceil((px + hw + margin + half) / CELL)), j0 = Math.max(0, Math.floor((pz - hw - margin + half) / CELL)), j1 = Math.min(n - 1, Math.ceil((pz + hw + margin + half) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -half + i * CELL, z = -half + j * CELL, d2 = (x - px) * (x - px) + (z - pz) * (z - pz); if (d2 > R2) continue; const o = j * n + i; if (d2 < bd[o] * bd[o]) { const d = Math.sqrt(d2); if (bd[o] === 1e9) touched.push(o); bd[o] = d; by[o] = y; } } }
    for (const o of touched) { const d = bd[o], y = by[o], h0 = H[o]; let h = h0; if (d <= hw) h = y; else if (h0 > y) h = Math.min(h0, y + k * (d - hw)); else if (h0 < y) h = Math.max(h0, y - k * (d - hw)); if (h !== h0) { H[o] = h; const i = o % n, j = (o / n) | 0, x = -half + i * CELL, z = -half + j * CELL; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); } }
    return { x0: bx0, x1: bx1, z0: bz0, z1: bz1 }; };
  const inWorld = (x, z) => (x >= -half && x <= half && z >= -half && z <= half) || exts.some((e) => x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1);
  return { size: S, cell: CELL, exts, extend, flattenRect, inWorld, baseHeight: baseH, n, heights: H, heightAt, slopeAt, typeAt, isWater, flatten, river, hasRiver, riverWidth: riverW, lake, canals, coastX: seaOn ? coastX : null, waterLevel: 0, snapshot, restore, heightFrom, gradePlatform, gradeCorridor, levelRect };
}
