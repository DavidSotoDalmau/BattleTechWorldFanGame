/* Planeta · etiquetado de continentes/islas por componentes conexas de la malla global (8 vecinos). Puro. */
export function labelContinents(G, h) {
  const M = G.M, id = new Int16Array(M).fill(-1), comps = []; const stack = new Int32Array(M);
  for (let s = 0; s < M; s++) {
    if (h[s] <= 0 || id[s] >= 0) continue; const k = comps.length; let sp = 0, n = 0, area = 0, cx = 0, cy = 0, cz = 0; stack[sp++] = s; id[s] = k;
    while (sp) { const c = stack[--sp]; n++; area += G.area[c]; cx += G.dir[3 * c] * G.area[c]; cy += G.dir[3 * c + 1] * G.area[c]; cz += G.dir[3 * c + 2] * G.area[c];
      for (let q = G.nStart[c]; q < G.nStart[c + 1]; q++) { const nb = G.nbr[q]; if (h[nb] > 0 && id[nb] < 0) { id[nb] = k; stack[sp++] = nb; } } }
    const l = Math.hypot(cx, cy, cz) || 1; comps.push({ raw: k, cells: n, areaKm2: area * G.cs * G.cs / 1e6, dir: [cx / l, cy / l, cz / l] });
  }
  const totalKm2 = 4 * Math.PI * G.R * G.R / 1e6, order = comps.map((c, i) => i).sort((a, b) => comps[b].areaKm2 - comps[a].areaKm2 || a - b), remap = new Int16Array(comps.length), list = [];
  order.forEach((o, i) => { remap[o] = i; const c = comps[o]; list.push({ id: i, cells: c.cells, areaKm2: c.areaKm2, frac: c.areaKm2 / totalKm2, dir: c.dir, kind: c.areaKm2 / totalKm2 >= .02 ? 'continente' : c.cells >= 3 ? 'isla' : 'islote' }); });
  for (let c = 0; c < M; c++) if (id[c] >= 0) id[c] = remap[id[c]];
  return { id, list, continents: list.filter((c) => c.kind === 'continente').length, islands: list.filter((c) => c.kind === 'isla').length };
}
