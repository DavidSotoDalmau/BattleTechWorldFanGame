/* Pulido 53 · medidas puras del espaciopuerto (`landing_pad`): rectangulo girado, intrusiones de calzadas y escala frente a una Leopard. Sin THREE. */
export const GATE_W = 14; /* ancho de la puerta de la valla (buildingGeo) */
export const MARGIN = 6;  /* margen de seguridad alrededor de la valla donde no debe pisar ninguna calzada (salvo el corredor de la puerta) */

/* marco local del pad: lx = a lo ancho, lz = hacia la puerta (+z local) */
export function padFrame(pad) {
  const c = Math.cos(pad.rotation), s = Math.sin(pad.rotation), P = pad.position, w = pad.dimensions.width, d = pad.dimensions.depth;
  return { w, d, P, c, s, local: (x, z) => { const dx = x - P.x, dz = z - P.z; return [dx * c - dz * s, dx * s + dz * c]; }, toW: (lx, lz) => [P.x + c * lx + s * lz, P.z - s * lx + c * lz] };
}
/* ¿(x,z) pisa la zona prohibida del pad? zona = rectangulo de la valla (w/2+2, d/2+2) + margen m. El corredor de la puerta
   (|lx| <= corridor, lz >= d/2+2, o sea ya fuera de la valla) queda permitido. */
export function inForbidden(F, x, z, m = MARGIN, corridor = GATE_W / 2 + 6) {
  const [lx, lz] = F.local(x, z), fw = F.w / 2 + 2, fd = F.d / 2 + 2;
  if (!(Math.abs(lx) < fw + m && Math.abs(lz) < fd + m)) return false;
  if (lz >= fd - 0.5 && Math.abs(lx) <= corridor) return false; /* tramo de entrada por la puerta, desde la valla hacia fuera */
  return true;
}
export function samplePoly(pts, step = 2) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } if (pts.length) out.push(pts[pts.length - 1]); return out; }
/* todas las calzadas del mundo como { id, kind, pts } (carreteras, accesos del pad, rodajes, accesos de aerodromo; las rampas/pistas como poligonos aparte) */
export function allRoadways(w) {
  const N = w.roads.nodes, out = [];
  for (const e of w.roads.edges) out.push({ id: 'edge_' + e.id, kind: 'road', pts: [[N[e.a].x, N[e.a].z], [N[e.b].x, N[e.b].z]] });
  for (const a of w.padAccess || []) out.push({ id: 'padAccess', kind: 'padAccess', pts: a.pts });
  for (const af of w.airfields || []) { for (const t of af.taxiways) out.push({ id: af.id + '/' + t.id, kind: 'taxiway:' + t.kind, pts: t.pts }); if (af.access) out.push({ id: af.id + '/access', kind: 'afAccess', pts: af.access.pts }); }
  return out;
}
export function allPolygons(w) { const out = []; for (const af of w.airfields || []) { for (const r of af.runways) out.push({ id: af.id + '/' + r.id, kind: 'runway', poly: r.corners }); for (const a of af.aprons) out.push({ id: af.id + '/' + a.id, kind: 'apron', poly: a.corners }); if (af.parking) out.push({ id: af.id + '/parking', kind: 'parking', poly: af.parking.corners }); } return out; }
/* intrusiones: muestreo de polilineas y poligonos contra el rectangulo del pad. Devuelve lista de { id, kind, n, minDepth } */
export function padIntrusions(w, m = MARGIN) {
  const pad = w.buildings.find((b) => b.archetype === 'landing_pad'); if (!pad) return { pad: null, hits: [] };
  const F = padFrame(pad), hits = [];
  for (const r of allRoadways(w)) { let n = 0; for (const p of samplePoly(r.pts, 2)) if (inForbidden(F, p[0], p[1], m)) n++; if (n) hits.push({ id: r.id, kind: r.kind, n }); }
  for (const g of allPolygons(w)) { let n = 0; const xs = g.poly.map((p) => p[0]), zs = g.poly.map((p) => p[1]); for (let x = Math.min(...xs); x <= Math.max(...xs); x += 6) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 6) { if (Math.abs(x - F.P.x) > 260 || Math.abs(z - F.P.z) > 260) continue; if (!inPoly([x, z], g.poly)) continue; if (inForbidden(F, x, z, m)) n++; } if (n) hits.push({ id: g.id, kind: g.kind, n }); }
  return { pad, hits };
}
const inPoly = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };

/* --- escala: circulos de aterrizaje y cajas de naves --- */
export const SHIPS = { 'Leopard CV': [70.2, 53], 'Leopard': [65.5, 51.6], 'Union (ref.)': [100, 80], 'Overlord (ref.)': [127, 90] }; /* largo x ancho (m); solo Leopard debe caber */
/* metricas de circulos del pad a partir de su geometria publica (padLayout) */
export function padScale(pad, layout) {
  const L = layout, out = { w: pad.dimensions.width, d: pad.dimensions.depth, circles: L.circles.map((c) => ({ ...c, diam: c.r * 2 })) };
  const [c1, c2] = L.circles; out.freeDiam = c1.rClear * 2; out.gapBetween = c2 ? Math.hypot(c1.x - c2.x, c1.z - c2.z) - c1.r - c2.r : null;
  let gf = 1e9; for (const c of L.circles) gf = Math.min(gf, c.x - c.r + pad.dimensions.width / 2, pad.dimensions.width / 2 - (c.x + c.r), c.z - c.r + pad.dimensions.depth / 2, pad.dimensions.depth / 2 - (c.z + c.r)); out.edgeGap = gf;
  let gs = 1e9; for (const o of L.objects) for (const c of L.circles) gs = Math.min(gs, Math.hypot(o.x - c.x, o.z - c.z) - o.r - c.r); out.objGap = gs;
  out.fit = {}; for (const [n, [len, wid]] of Object.entries(SHIPS)) { const diag = Math.hypot(len, wid); out.fit[n] = { diag: +diag.toFixed(1), marginPerSide: +((c1.r * 2 - diag) / 2).toFixed(1), fits: c1.r * 2 >= diag }; }
  return out;
}

/* --- emplazamiento: el rectangulo vallado (+ margen) no pisa agua, pendiente, edificios ni sale del mundo --- */
export function padSite(w, m = 4) {
  const pad = w.buildings.find((b) => b.archetype === 'landing_pad'); if (!pad) return null; const F = padFrame(pad), T = w.terrain, fw = F.w / 2 + 2 + m, fd = F.d / 2 + 2 + m;
  let water = 0, outside = 0, hmax = 0, smax = 0, nan = 0, samples = 0;
  for (let lx = -fw; lx <= fw; lx += 8) for (let lz = -fd; lz <= fd; lz += 8) { const [x, z] = F.toW(lx, lz); samples++; if (!T.inWorld(x, z)) { outside++; continue; } const h = T.heightAt(x, z); if (!isFinite(h)) { nan++; continue; } if (h < .5) water++; hmax = Math.max(hmax, Math.abs(h - pad.position.y)); smax = Math.max(smax, T.slopeAt(x, z)); }
  let bld = 0; for (const b of w.buildings) { if (b === pad || Math.hypot(b.position.x - F.P.x, b.position.z - F.P.z) > 330) continue; const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2;
    for (const [ax, az] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]]) { const [lx, lz] = F.local(b.position.x + ax * c + az * s, b.position.z - ax * s + az * c); if (Math.abs(lx) < fw && Math.abs(lz) < fd) { bld++; break; } } }
  return { pad, samples, water, outside, nan, maxDh: +hmax.toFixed(2), maxSlope: +smax.toFixed(3), buildings: bld };
}
