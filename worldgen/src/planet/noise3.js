/* Planeta · ruido simplex 3D determinista (sin THREE). Rango ~[-1,1]. Misma semilla = mismos valores bit a bit. */
import { mulberry32 } from '../rng.js';

const GX = new Int8Array([1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0]);
const GY = new Int8Array([1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1]);
const GZ = new Int8Array([0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1]);

export function makeNoise3(seed) {
  const perm = new Uint8Array(512), pm12 = new Uint8Array(512), r = mulberry32(seed >>> 0), a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  for (let i = 0; i < 512; i++) { perm[i] = a[i & 255]; pm12[i] = perm[i] % 12; }
  const F3 = 1 / 3, G3 = 1 / 6;
  return function n3(x, y, z) {
    const s = (x + y + z) * F3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) * G3;
    const x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) { if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; } else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; } }
    else { if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; } else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; } else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3, x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3, x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let n = 0, q;
    q = .6 - x0 * x0 - y0 * y0 - z0 * z0; if (q > 0) { const g = pm12[ii + perm[jj + perm[kk]]]; q *= q; n += q * q * (GX[g] * x0 + GY[g] * y0 + GZ[g] * z0); }
    q = .6 - x1 * x1 - y1 * y1 - z1 * z1; if (q > 0) { const g = pm12[ii + i1 + perm[jj + j1 + perm[kk + k1]]]; q *= q; n += q * q * (GX[g] * x1 + GY[g] * y1 + GZ[g] * z1); }
    q = .6 - x2 * x2 - y2 * y2 - z2 * z2; if (q > 0) { const g = pm12[ii + i2 + perm[jj + j2 + perm[kk + k2]]]; q *= q; n += q * q * (GX[g] * x2 + GY[g] * y2 + GZ[g] * z2); }
    q = .6 - x3 * x3 - y3 * y3 - z3 * z3; if (q > 0) { const g = pm12[ii + 1 + perm[jj + 1 + perm[kk + 1]]]; q *= q; n += q * q * (GX[g] * x3 + GY[g] * y3 + GZ[g] * z3); }
    return 32 * n;
  };
}

/* fbm 3D con n octavas (lacunaridad 2.03 y desfase por octava para romper la alineacion con la rejilla). Normalizado por la suma fija del infinito: las octavas bajas no cambian al anadir altas. */
export function fbm3(n3, x, y, z, oct = 5, gain = .5) {
  let s = 0, a = 1;
  for (let i = 0; i < oct; i++) { s += a * n3(x, y, z); a *= gain; x = x * 2.03 + 17.1; y = y * 2.03 - 9.3; z = z * 2.03 + 5.7; }
  return s * (1 - gain);
}
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
/* hash entero 3D -> [0,1) (no depende de la plataforma) */
export function hash3(seed, a, b, c) { let h = (seed ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647)) >>> 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; }
