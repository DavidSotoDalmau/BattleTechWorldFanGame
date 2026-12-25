/* Pulido 60 · Texturas procedurales de parques (cesped, hojas, mantillo, grava rastrillada, madera, ondas de agua).
   Todo teselable, determinista y SOLO de escritorio (el perfil movil no llama a este modulo).
   Convencion de las texturas reales de src/tex: albedo "normalizado" (media ~0.5, se multiplica por 2 en el shader) y normal GL.
   parkTexture(kind) -> { d: DataTexture albedo, n: DataTexture normal } (cacheadas; se generan al primer uso). */
import * as THREE from 'three';
import { mulberry32 } from './rng.js';
import { ANI } from './mat.js';

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const CACHE = {};

/* ruido de valor periodico con retículas fx x fy (permite vetas alargadas) */
function noise(N, fx, fy, rnd, oct = 3) {
  const out = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const gx = fx << o, gy = fy << o, g = new Float32Array(gx * gy); for (let i = 0; i < g.length; i++) g[i] = rnd();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * gx, v = y / N * gy, x0 = Math.floor(u), y0 = Math.floor(v), tx = u - x0, ty = v - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[(y0 % gy) * gx + x0 % gx], b = g[(y0 % gy) * gx + (x0 + 1) % gx], c = g[((y0 + 1) % gy) * gx + x0 % gx], d = g[((y0 + 1) % gy) * gx + (x0 + 1) % gx];
      out[y * N + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
    }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
/* estampa una mancha (elipse girada) con envoltura toroidal: fn(dx,dy,t) recibe coordenadas normalizadas */
function stamp(N, cx, cy, rx, ry, ang, f) {
  const R = Math.ceil(Math.max(rx, ry)) + 1, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = (i * ca + j * sa) / rx, v = (-i * sa + j * ca) / ry, q = u * u + v * v; if (q >= 1) continue; f(((Math.round(cx) + i) % N + N) % N, ((Math.round(cy) + j) % N + N) % N, q, u, v); }
}
function pack(N, R, G, B, H, nStr, rough = 255) {
  const d = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, k = i * 4; d[k] = clamp(R[i]) * 255; d[k + 1] = clamp(G[i]) * 255; d[k + 2] = clamp(B[i]) * 255; d[k + 3] = rough;
    const xm = (x + N - 1) % N, xp = (x + 1) % N, ym = (y + N - 1) % N, yp = (y + 1) % N, dx = (H[y * N + xp] - H[y * N + xm]) * nStr, dy = (H[yp * N + x] - H[ym * N + x]) * nStr, l = Math.hypot(dx, dy, 1);
    n[k] = (-dx / l * .5 + .5) * 255; n[k + 1] = (-dy / l * .5 + .5) * 255; n[k + 2] = (1 / l * .5 + .5) * 255; n[k + 3] = 255;
  }
  const mk = (data) => { const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = ANI(8); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
  return { d: mk(d), n: mk(n) };
}
const seedOf = (k) => k.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 977);

const GEN = {
  /* cesped: briznas finas orientadas, manchas de seco y de sombra, treboles y margaritillas */
  lawn(N, rnd) {
    const lo = noise(N, 3, 3, rnd, 4), mid = noise(N, 12, 12, rnd, 3), bl = noise(N, 96, 40, rnd, 2), bl2 = noise(N, 40, 110, rnd, 2), n = N * N, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), H = new Float32Array(n);
    for (let i = 0; i < n; i++) { const blade = (bl[i] + bl2[i]) * .5, dry = Math.max(0, lo[i] - .6) * 2.2, shade = (lo[i] - .5) * .34 + (mid[i] - .5) * .2; const l = .5 + shade + (blade - .5) * .42; H[i] = blade * .8 + mid[i] * .2; R[i] = l + dry * .1; G[i] = l + .02 - dry * .02; B[i] = l - .035 - dry * .08; }
    for (let k = 0; k < 130; k++) { const cx = rnd() * N, cy = rnd() * N, s = 4 + rnd() * 4, ro = rnd() * 6.28;
      for (let lobe = 0; lobe < 3; lobe++) { const a = ro + lobe * 2.094, px = cx + Math.cos(a) * s * .55, py = cy + Math.sin(a) * s * .55; stamp(N, px, py, s * .55, s * .5, a, (x, y, q) => { const i = y * N + x, t = 1 - q; R[i] += .03 * t; G[i] += .11 * t; B[i] -= .02 * t; H[i] += .35 * t; }); } }
    for (let k = 0; k < 24; k++) { const cx = rnd() * N, cy = rnd() * N; stamp(N, cx, cy, 1.6, 1.6, 0, (x, y, q) => { const i = y * N + x, t = 1 - q; R[i] += .34 * t; G[i] += .34 * t; B[i] += .3 * t; H[i] += .2 * t; }); }
    return pack(N, R, G, B, H, 2.4, 235);
  },
  /* follaje recortado: hojas pequeñas solapadas sobre fondo oscuro de sombra */
  leaf(N, rnd) {
    const n = N * N, R = new Float32Array(n).fill(.26), G = new Float32Array(n).fill(.29), B = new Float32Array(n).fill(.2), H = new Float32Array(n), lo = noise(N, 4, 4, rnd, 3);
    for (let k = 0; k < 520; k++) { const cx = rnd() * N, cy = rnd() * N, ang = rnd() * 6.28, rx = 5 + rnd() * 4.5, ry = 2.2 + rnd() * 1.6, tone = .42 + rnd() * .3 + (lo[(Math.floor(cy) % N) * N + Math.floor(cx) % N] - .5) * .25, hue = rnd();
      stamp(N, cx, cy, rx, ry, ang, (x, y, q, u) => { const i = y * N + x, t = 1 - q, vein = Math.abs(u) < .06 ? .08 : 0, l = tone * (.8 + .3 * t) + vein; R[i] = l * (.92 + hue * .1); G[i] = l * (1.02 + hue * .05); B[i] = l * .78; H[i] = .4 + t * .6 + k * .0004; }); }
    return pack(N, R, G, B, H, 3.2, 220);
  },
  /* mantillo / corteza triturada */
  mulch(N, rnd) {
    const n = N * N, fine = noise(N, 64, 64, rnd, 2), lo = noise(N, 4, 4, rnd, 3), R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), H = new Float32Array(n);
    for (let i = 0; i < n; i++) { const l = .27 + (fine[i] - .5) * .1 + (lo[i] - .5) * .1; R[i] = l * 1.08; G[i] = l; B[i] = l * .86; H[i] = .1 + fine[i] * .15; }
    for (let k = 0; k < 900; k++) { const cx = rnd() * N, cy = rnd() * N, ang = rnd() * 6.28, rx = 3 + rnd() * 5, ry = 1.3 + rnd() * 1.4, tone = .34 + rnd() * .3;
      stamp(N, cx, cy, rx, ry, ang, (x, y, q) => { const i = y * N + x, t = 1 - q; R[i] = tone * 1.08 * (.82 + .25 * t); G[i] = tone * (.82 + .25 * t); B[i] = tone * .8 * (.82 + .25 * t); H[i] = .35 + t * .55 + k * .0003; }); }
    return pack(N, R, G, B, H, 3.4, 250);
  },
  /* grava rastrillada: surcos paralelos al eje u cada 12,5 cm (1 m de tesela), grano fino y piedrecillas */
  rake(N, rnd) {
    const n = N * N, fine = noise(N, 96, 96, rnd, 2), wob = noise(N, 3, 2, rnd, 2), R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), H = new Float32Array(n);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, ph = (y / N + (wob[i] - .5) * .018) * 8 * Math.PI * 2, g = .5 + .5 * Math.cos(ph), l = .5 + (fine[i] - .5) * .2 - (1 - g) * .1; H[i] = g * .75 + fine[i] * .25; R[i] = l; G[i] = l * .995; B[i] = l * .96; }
    for (let k = 0; k < 160; k++) { const cx = rnd() * N, cy = rnd() * N, s = 1.2 + rnd() * 1.6, tone = .4 + rnd() * .3; stamp(N, cx, cy, s * 1.2, s, rnd() * 3, (x, y, q) => { const i = y * N + x, t = 1 - q; R[i] = tone; G[i] = tone * .99; B[i] = tone * .95; H[i] += .5 * t; }); }
    return pack(N, R, G, B, H, 2.6, 245);
  },
  /* madera: veta larga a lo largo de u, anillos suaves y nudos */
  wood(N, rnd) {
    const n = N * N, g1 = noise(N, 2, 40, rnd, 3), g2 = noise(N, 3, 130, rnd, 2), lo = noise(N, 2, 5, rnd, 3), R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), H = new Float32Array(n);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, ring = .5 + .5 * Math.sin((y / N * 26 + g1[i] * 4) * Math.PI), l = .44 + (g1[i] - .5) * .22 + (g2[i] - .5) * .16 + ring * .1 + (lo[i] - .5) * .1; H[i] = g2[i] * .6 + ring * .4; R[i] = l * 1.06; G[i] = l * .98; B[i] = l * .86; }
    for (let k = 0; k < 4; k++) { const cx = rnd() * N, cy = rnd() * N; stamp(N, cx, cy, 9, 4.5, 0, (x, y, q) => { const i = y * N + x, t = 1 - q; R[i] *= 1 - .35 * t; G[i] *= 1 - .35 * t; B[i] *= 1 - .3 * t; H[i] -= .25 * t; }); }
    return pack(N, R, G, B, H, 1.8, 215);
  },
  /* ondas de agua: solo normal util (el albedo es neutro) */
  water(N, rnd) {
    const n = N * N, a = noise(N, 6, 6, rnd, 4), b = noise(N, 14, 14, rnd, 3), R = new Float32Array(n).fill(.5), G = new Float32Array(n).fill(.5), B = new Float32Array(n).fill(.5), H = new Float32Array(n);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; H[i] = a[i] * .7 + b[i] * .3 + .06 * Math.sin((x / N * 5 + a[i] * 2) * Math.PI * 2) * Math.cos((y / N * 4) * Math.PI * 2); }
    return pack(N, R, G, B, H, 5.5, 20);
  },
};
const SIZE = { lawn: 512 };
export function parkTexture(kind) {
  if (CACHE[kind]) return CACHE[kind];
  const rnd = mulberry32(seedOf(kind));
  return (CACHE[kind] = GEN[kind](SIZE[kind] || 256, rnd));
}
export const PARK_TEX_KINDS = Object.keys(GEN);
