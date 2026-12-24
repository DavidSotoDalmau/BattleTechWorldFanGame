/* Campo de distancia con signo a la calzada (m): <0 dentro del asfalto, 0..acera en la acera.
   Se interpola bilinealmente, asi los bordes salen rectos y suaves aunque la rejilla sea gruesa. */
export function roadSdf(graph, size = 1800, res = 1.5, clampD = 8) {
  const n = Math.ceil(size / res), half = size / 2, data = new Float32Array(n * n).fill(clampD), nodes = graph.nodes;
  for (const e of graph.edges) { if (e.bridge) continue; const A = nodes[e.a], B = nodes[e.b], hw = e.width / 2, m = clampD + 1, dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(A.x, B.x) - m - hw + half) / res)), i1 = Math.min(n - 1, Math.ceil((Math.max(A.x, B.x) + m + hw + half) / res)), j0 = Math.max(0, Math.floor((Math.min(A.z, B.z) - m - hw + half) / res)), j1 = Math.min(n - 1, Math.ceil((Math.max(A.z, B.z) + m + hw + half) / res));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -half + i * res, z = -half + j * res, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / L2)), d = Math.hypot(A.x + dx * t - x, A.z + dz * t - z) - hw; if (d < data[j * n + i]) data[j * n + i] = d; } }
  /* rotondas: anillo = disco de radio R (SDF = r - R); la isla queda como 'calzada' (negativo) y se cubre con su propia malla */
  for (const r of graph.roundabouts || []) { const m = clampD + 1, i0 = Math.max(0, Math.floor((r.x - r.radius - m + half) / res)), i1 = Math.min(n - 1, Math.ceil((r.x + r.radius + m + half) / res)), j0 = Math.max(0, Math.floor((r.z - r.radius - m + half) / res)), j1 = Math.min(n - 1, Math.ceil((r.z + r.radius + m + half) / res));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(-half + i * res - r.x, -half + j * res - r.z) - r.radius; if (d < data[j * n + i]) data[j * n + i] = d; } }
  const at = (x, z) => { const u = (x + half) / res, v = (z + half) / res, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return clampD; const fu = u - i, fv = v - j, a = data[j * n + i], b = data[j * n + i + 1], c = data[(j + 1) * n + i], d = data[(j + 1) * n + i + 1]; return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv; };
  return { n, res, half, size: n * res, data, at, clampD };
}
