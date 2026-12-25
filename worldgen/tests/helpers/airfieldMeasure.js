/* Medidas puras (sin THREE) de los aerodromos de un mundo: pendiente, solapes, agua, calles, conexion, distancia al espaciopuerto. */
import { airfieldBoxes, fencePieces } from '../../src/airfield.js';
const inPoly = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)); return Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]); };
const obbDist = (x, z, b) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = x - b.position.x, dz = z - b.position.z, lx = Math.abs(dx * c - dz * s) - b.dimensions.width / 2, lz = Math.abs(dx * s + dz * c) - b.dimensions.depth / 2; return Math.hypot(Math.max(0, lx), Math.max(0, lz)) + Math.min(0, Math.max(lx, lz)); };
export function measureAirfield(w) {
  const T = w.terrain, sdf = w.roads._sdf, pad = w.buildings.find((b) => b.archetype === 'landing_pad'), out = [];
  for (const af of w.airfields) { const f = af._f, r = af.runways[0], m = { id: af.id, kind: af.kind, length: r.length, width: r.width, numbers: r.threshold.map((t) => t.number).join('/'), elevation: +r.elevation.toFixed(1), side: af.side };
    /* pendiente bajo la pista (rejilla 10 x 5 m): desnivel total, pendiente longitudinal maxima en tramos de 20 m, transversal */
    let hmin = 1e9, hmax = -1e9, lon = 0, cross = 0, nan = 0;
    for (let a = -r.length / 2; a <= r.length / 2; a += 10) { for (let v = -r.width / 2; v <= r.width / 2; v += 5) { const [x, z] = f.W(a, r.v + v), h = T.heightAt(x, z); if (!isFinite(h)) nan++; hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); } }
    for (let a = -r.length / 2; a < r.length / 2 - 20; a += 20) { const h0 = T.heightAt(...f.W(a, r.v)), h1 = T.heightAt(...f.W(a + 20, r.v)); lon = Math.max(lon, Math.abs(h1 - h0) / 20); }
    for (let a = -r.length / 2; a <= r.length / 2; a += 50) cross = Math.max(cross, Math.abs(T.heightAt(...f.W(a, r.v + r.width / 2)) - T.heightAt(...f.W(a, r.v - r.width / 2))) / r.width);
    m.relief = +(hmax - hmin).toFixed(3); m.slopeLon = +(lon * 100).toFixed(2); m.slopeCross = +(cross * 100).toFixed(2); m.nan = nan;
    m.inWorld = r.corners.every((c) => T.inWorld(c[0], c[1])) && af.fence.poly.every((c) => T.inWorld(c[0], c[1]));
    /* solape con edificios de la ciudad / agua / calles: superficies fijas (pista, rodajes no-enlace, rampas, aparcamiento) */
    const surf = [...af.runways.map((q) => q.corners), ...af.aprons.map((q) => q.corners), ...(af.parking ? [af.parking.corners] : [])]; let bld = 0, water = 0, road = 0, samples = 0;
    for (const poly of surf) { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); for (let x = Math.min(...xs); x <= Math.max(...xs); x += 12) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 12) { if (!inPoly([x, z], poly)) continue; samples++; if (T.heightAt(x, z) < .15) water++; if (sdf.at(x, z) < 1.5) road++; for (const b of w.buildings) if (Math.abs(b.position.x - x) < 80 && obbDist(x, z, b) < 0) bld++; } }
    m.overlapBuildings = bld; m.overlapWater = water; m.overlapRoads = road; m.surfaceSamples = samples;
    /* estructuras del aerodromo: solape entre si (cajas) y con pistas/rampas/rodajes */
    let sov = 0; const boxes = airfieldBoxes(af).filter((q) => q.type === 'building'); for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (boxes[i].pts.some((p) => inPoly(p, boxes[j].pts)) || boxes[j].pts.some((p) => inPoly(p, boxes[i].pts))) sov++;
    for (const b of af.buildings) for (const rw of af.runways) if (b.a !== undefined && boxes.length) { const c = af.buildings.indexOf(b); if (airfieldBoxes(af).find((q) => q.id === b.id).pts.some((p) => inPoly(p, rw.corners))) sov++; }
    m.overlapStructures = sov;
    /* calles de rodaje enlace / acceso: separacion a edificios y calzadas cruzadas */
    const link = af.taxiways.find((t) => t.kind === 'link'); if (link) { let minD = 1e9, wet = 0; const pts = []; for (let i = 0; i < link.pts.length - 1; i++) { const a = link.pts[i], b = link.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      let maxSlope = 0; for (const p of pts) { if (!T.inWorld(p[0], p[1])) wet += 100; if (T.heightAt(p[0], p[1]) < .15) wet++; maxSlope = Math.max(maxSlope, T.slopeAt(p[0], p[1])); for (const b of w.buildings) { if (b === pad || Math.abs(b.position.x - p[0]) > 90 || Math.abs(b.position.z - p[1]) > 90) continue; minD = Math.min(minD, obbDist(p[0], p[1], b)); } }
      m.link = { length: af.padLink.length, crossings: af.padLink.crossings, minBuildingGap: minD > 1e8 ? null : +(minD - link.width / 2).toFixed(1), badSamples: wet, maxSlope: +maxSlope.toFixed(2), steep: !!af.padLink.steep, ringHangars: (af.ringHangars || []).length }; } else m.link = null;
    m.padDistance = pad ? Math.round(Math.hypot(r.x - pad.position.x, r.z - pad.position.z)) : null;
    m.access = af.access ? { length: af.access.length, nodeDist: af.access.nodeDist, endOnRoad: sdf.at(...af.access.pts[af.access.pts.length - 1]) < 2 } : null;
    m.counts = { hangars: af.buildings.filter((b) => b.archetype === 'hangar').length, aircraft: af.aircraft.length, stands: af.aprons.reduce((n, a) => n + a.stands.length, 0), gates: af.gates.length, windsocks: af.windsocks.length, tower: !!af.tower, fencePieces: fencePieces(af).length, parkedCars: af.parking ? af.parking.cars.length : 0, taxiways: af.taxiways.length };
    out.push(m); }
  return out;
}
import { createHash } from 'node:crypto';
const r2 = (v, d = 2) => +(+v).toFixed(d);
/* huella determinista de los aerodromos (solo lo nuevo): pistas, rodajes, edificios, puertas, enlace, accesos, spawns y muestras del terreno de la periferia */
export function airfieldDigest(w) {
  const T = w.terrain, parts = { af: (w.airfields || []).map((a) => [a.id, a.kind, r2(a.level), a.runways.map((q) => [r2(q.x), r2(q.z), q.length, q.width, r2(q.heading, 3), q.threshold.map((t) => t.number)]), a.taxiways.map((t) => [t.id, t.pts.map((p) => [r2(p[0]), r2(p[1])])]), a.buildings.map((b) => [b.archetype, r2(b.position.x), r2(b.position.z)]), a.gates.map((g) => [g.id, r2(g.x), r2(g.z)]), a.aircraft.length, a.access && a.access.pts.map((p) => [r2(p[0]), r2(p[1])]), a.parking ? a.parking.cars.length : 0]), spawns: w.spawns.runway || [] };
  parts.ext = T.exts.map((e) => { let s = 0; for (let k = 0; k < e.H.length; k += 97) s += e.H[k]; return [e.nx, e.nz, e.w, e.h, r2(s, 1)]; });
  return createHash('sha1').update(JSON.stringify(parts)).digest('hex').slice(0, 16);
}
