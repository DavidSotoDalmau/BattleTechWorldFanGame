/* Planeta · cubo-esfera (6 caras, proyeccion de angulo igual). Funciones puras sin THREE.
   Cara f: p = n + a*s + b*t con a,b en [-1,1]; direccion = normalize(p). Orientacion s x t = n (triangulos hacia fuera). */
export const FACES = [
  { n: [1, 0, 0], s: [0, 0, -1], t: [0, 1, 0] }, { n: [-1, 0, 0], s: [0, 0, 1], t: [0, 1, 0] },
  { n: [0, 1, 0], s: [1, 0, 0], t: [0, 0, -1] }, { n: [0, -1, 0], s: [1, 0, 0], t: [0, 0, 1] },
  { n: [0, 0, 1], s: [1, 0, 0], t: [0, 1, 0] }, { n: [0, 0, -1], s: [-1, 0, 0], t: [0, 1, 0] },
];
const QP = Math.PI / 4;
/* a en [-1,1] -> coordenada de plano del cubo (tan). Los extremos son exactos (+-1) para que las costuras entre caras coincidan al bit. */
export const warp = (a) => (a === 1 ? 1 : a === -1 ? -1 : Math.tan(a * QP));
const unwarp = (x) => Math.atan(x) / QP;

/* (cara, a, b) -> direccion unitaria en out[0..2] */
export function faceDir(f, a, b, out) {
  const F = FACES[f], x = warp(a), y = warp(b);
  let px = F.n[0] + x * F.s[0] + y * F.t[0], py = F.n[1] + x * F.s[1] + y * F.t[1], pz = F.n[2] + x * F.s[2] + y * F.t[2];
  const l = Math.sqrt(px * px + py * py + pz * pz); out[0] = px / l; out[1] = py / l; out[2] = pz / l; return out;
}
/* direccion -> { face, a, b } (a,b en [-1,1]); en empates gana la primera cara por orden */
export function dirToFace(x, y, z, out = {}) {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  let f;
  if (ax >= ay && ax >= az) f = x > 0 ? 0 : 1; else if (ay >= az) f = y > 0 ? 2 : 3; else f = z > 0 ? 4 : 5;
  const F = FACES[f], d = F.n[0] * x + F.n[1] * y + F.n[2] * z;
  out.face = f; out.a = unwarp((F.s[0] * x + F.s[1] * y + F.s[2] * z) / d); out.b = unwarp((F.t[0] * x + F.t[1] * y + F.t[2] * z) / d); return out;
}

/* Malla global de analisis: 6 x N x N celdas. Indice = f*N*N + j*N + i. */
export function makeGrid(N, R) {
  const M = 6 * N * N, dir = new Float64Array(M * 3), area = new Float64Array(M), tmp = [0, 0, 0], fo = {};
  const cs = Math.PI / (2 * N) * R; // lado nominal de celda (m)
  for (let f = 0; f < 6; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = f * N * N + j * N + i, a = (i + .5) / N * 2 - 1, b = (j + .5) / N * 2 - 1; faceDir(f, a, b, tmp);
    dir[3 * c] = tmp[0]; dir[3 * c + 1] = tmp[1]; dir[3 * c + 2] = tmp[2];
    const xa = Math.tan(a * QP), xb = Math.tan(b * QP); area[c] = (1 + xa * xa) * (1 + xb * xb) / Math.pow(1 + xa * xa + xb * xb, 1.5); // relativa (1 en el centro de la cara)
  }
  const cellOf = (x, y, z) => { dirToFace(x, y, z, fo); let i = Math.floor((fo.a + 1) / 2 * N), j = Math.floor((fo.b + 1) / 2 * N); if (i < 0) i = 0; else if (i >= N) i = N - 1; if (j < 0) j = 0; else if (j >= N) j = N - 1; return fo.face * N * N + j * N + i; };
  /* 8 vecinos (CSR); fuera de la cara se resuelve por la direccion extendida del plano del cubo */
  const nStart = new Int32Array(M + 1), nTmp = new Int32Array(M * 8); let np = 0; const seen = new Set();
  for (let f = 0; f < 6; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = f * N * N + j * N + i; nStart[c] = np; seen.clear(); seen.add(c);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ii = i + di, jj = j + dj; let n2;
      if (ii >= 0 && ii < N && jj >= 0 && jj < N) n2 = f * N * N + jj * N + ii;
      else { const F = FACES[f], x = Math.tan(((ii + .5) / N * 2 - 1) * QP), y = Math.tan(((jj + .5) / N * 2 - 1) * QP); const px = F.n[0] + x * F.s[0] + y * F.t[0], py = F.n[1] + x * F.s[1] + y * F.t[1], pz = F.n[2] + x * F.s[2] + y * F.t[2]; const l = Math.sqrt(px * px + py * py + pz * pz); n2 = cellOf(px / l, py / l, pz / l); }
      if (!seen.has(n2)) { seen.add(n2); nTmp[np++] = n2; }
    }
  }
  nStart[M] = np; const nbr = nTmp.slice(0, np);
  const dist = (a, b) => { const d = dir[3 * a] * dir[3 * b] + dir[3 * a + 1] * dir[3 * b + 1] + dir[3 * a + 2] * dir[3 * b + 2]; return Math.acos(Math.max(-1, Math.min(1, d))) * R; };
  return { N, M, R, cs, dir, area, cellOf, nStart, nbr, dist, neighbors(c) { const o = []; for (let k = nStart[c]; k < nStart[c + 1]; k++) o.push(nbr[k]); return o; } };
}
