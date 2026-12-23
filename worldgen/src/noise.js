import { mulberry32 } from './rng.js';
export function makeNoise(seed) {
  const p = new Uint8Array(512), r = mulberry32(seed), a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const grad = (h, x, y) => { switch (h & 7) { case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y; case 4: return x; case 5: return -x; case 6: return y; default: return -y; } };
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a2, b, t) => a2 + (b - a2) * t;
  const noise = (x, y) => { const xf = Math.floor(x), yf = Math.floor(y), X = xf & 255, Y = yf & 255; x -= xf; y -= yf; const u = f(x), v = f(y), A = p[X] + Y, B = p[X + 1] + Y;
    return lerp(lerp(grad(p[A], x, y), grad(p[B], x - 1, y), u), lerp(grad(p[A + 1], x, y - 1), grad(p[B + 1], x - 1, y - 1), u), v) * 1.41; };
  const fbm = (x, y, oct = 5, lac = 2, gain = .5) => { let s = 0, amp = 1, fr = 1, n = 0; for (let i = 0; i < oct; i++) { s += noise(x * fr, y * fr) * amp; n += amp; amp *= gain; fr *= lac; } return s / n; };
  const ridged = (x, y, oct = 5) => { let s = 0, amp = 1, fr = 1, n = 0; for (let i = 0; i < oct; i++) { s += (1 - Math.abs(noise(x * fr, y * fr))) * amp; n += amp; amp *= .5; fr *= 2; } return s / n; };
  return { noise, fbm, ridged };
}
