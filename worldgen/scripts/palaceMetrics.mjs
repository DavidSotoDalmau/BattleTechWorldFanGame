/* Pulido 56: arnes Node del palacio imperial de Liao. Uso: node scripts/palaceMetrics.mjs [--json]
   Cuenta piezas, triangulos totales y por parte (PC y movil), caja envolvente, Gran Sala, LOD1 (regla de viewer.js) y comprueba NaN. */
import * as THREE from 'three';
import { buildParts } from '../src/buildingGeo.js';
import { FACTIONS } from '../src/factions.js';
import { PAL, HALL } from '../src/palaceCompound.js';

export function palaceBuilding(lite = false, seed = 7) { return { archetype: 'imperial_palace', seed, landmark: true, lite, dimensions: { width: PAL.W, height: 40, depth: PAL.D }, rotation: 0, position: { x: 0, y: 0, z: 0 } }; }
const tris = (p) => p.geo.attributes.position.count / 3;
export function bboxOf(parts) { const bb = new THREE.Box3(); for (const p of parts) { p.geo.computeBoundingBox(); bb.union(p.geo.boundingBox); } return bb; }
export function measure(lite = false) {
  const t0 = performance.now(), parts = buildParts(palaceBuilding(lite), FACTIONS.liao.palette, FACTIONS.liao), ms = performance.now() - t0; let nan = false, total = 0, l1 = 0, l1p = 0;
  parts.forEach((p, i) => { const a = p.geo.attributes.position.array; for (let k = 0; k < a.length; k++) if (!Number.isFinite(a[k])) nan = true; total += tris(p);
    let inL1 = i < 2 || p.l1; if (!inL1) { p.geo.computeBoundingBox(); const bb = p.geo.boundingBox; inL1 = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) > 5.5; } if (p.noL1 && i >= 2) inL1 = false; if (inL1) { l1 += tris(p); l1p++; } });
  const by = {}; for (const [name, rs] of Object.entries(parts.report || {})) { let t = 0, n = 0; for (const [a, b] of rs) for (let i = a; i < b; i++) { t += tris(parts[i]); n++; } by[name] = { piezas: n, tris: t }; }
  const bb = bboxOf(parts), salaBox = parts.report && parts.report.gran_sala ? bboxOf(parts.slice(...parts.report.gran_sala[0])) : null, sala = salaBox && { w: +(salaBox.max.x - salaBox.min.x).toFixed(2), d: +(salaBox.max.z - salaBox.min.z).toFixed(2), h: +salaBox.max.y.toFixed(2), base: +salaBox.min.y.toFixed(2) }, kinds = {}; for (const p of parts) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
  return { lite, ms: Math.round(ms), piezas: parts.length, tris: total, lod1: { piezas: l1p, tris: l1 }, nan, por_parte: by, bbox: bb, sala, kinds, parts, lights: parts.lights ? parts.lights.length : 0 };
}
if (process.argv[1] && process.argv[1].endsWith('palaceMetrics.mjs')) {
  for (const lite of [false, true]) { const m = measure(lite); const { parts, bbox, ...r } = m; const sala = null; r.bbox = { min: bbox.min.toArray().map((v) => +v.toFixed(1)), max: bbox.max.toArray().map((v) => +v.toFixed(1)) };
    console.log(JSON.stringify(r, null, 1)); }
}

/* ---- emplazamiento del palacio en un mundo generado: solapes con edificios/calles/agua y conexion con la avenida ---- */
export function placement(w) {
  const L = w.landmarks.find((l) => l.archetype === 'imperial_palace'), out = { ok: false, issues: [] }; if (!L) { out.issues.push('sin palacio'); return out; }
  const B = w.buildings.find((b) => b.archetype === 'imperial_palace'); if (!B) { out.issues.push('sin edificio'); return out; }
  const c = Math.cos(B.rotation), s = Math.sin(B.rotation), loc = (x, z) => [(x - B.position.x) * c - (z - B.position.z) * s, (x - B.position.x) * s + (z - B.position.z) * c], hw = PAL.W / 2, hd = PAL.D / 2;
  out.onAxis = L.rot !== undefined; if (!out.onAxis) out.issues.push('fuera del eje');
  let nb = 0; for (const b of w.buildings) { if (b === B) continue; const bc = Math.cos(b.rotation), bs = Math.sin(b.rotation), pw = b.dimensions.width / 2, pd = b.dimensions.depth / 2; let bad = false;
    for (const [a, d] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const wx = b.position.x + bc * a * pw + bs * d * pd, wz = b.position.z - bs * a * pw + bc * d * pd, [lx, lz] = loc(wx, wz); if (Math.abs(lx) < hw + 6 && Math.abs(lz) < hd + 6) bad = true; }
    if (bad && !['ceremonial_square', 'cn_admin_mega'].includes(b.archetype)) nb++; else if (bad) { /* hitos vecinos: solo se tolera el contacto del borde */ const [lx, lz] = loc(b.position.x, b.position.z); if (Math.abs(lx) < hw && Math.abs(lz) < hd) nb++; } }
  out.buildingsInside = nb; if (nb) out.issues.push(nb + ' edificios a < 6 m del muro');
  let rd = 0; for (const e of w.roads.edges) { const A = w.roads.nodes[e.a], Bn = w.roads.nodes[e.b], n = Math.max(1, Math.ceil(e.length / 4)); for (let k = 0; k <= n; k++) { const [lx, lz] = loc(A.x + (Bn.x - A.x) * k / n, A.z + (Bn.z - A.z) * k / n); if (Math.abs(lx) < 54 + e.width / 2 && Math.abs(lz) < 67 + e.width / 2) { rd++; break; } /* caja del muro (x +-53,6; z +-66,3) + media calzada */ } }
  out.roadsInside = rd; if (rd) out.issues.push(rd + ' calles cruzan el recinto');
  let wet = 0; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const lx = (i / 4 - 1) * hw * .9, lz = (j / 4 - 1) * hd * .9, x = B.position.x + lx * c + lz * s, z = B.position.z - lx * s + lz * c; if (w.terrain.heightAt(x, z) < B.position.y - .6 || w.terrain.heightAt(x, z) < 1.2) { wet++; out.wetAt = (out.wetAt || []).concat([[lx | 0, lz | 0, +w.terrain.heightAt(x, z).toFixed(2), +B.position.y.toFixed(2)]]); } }
  out.wetSamples = wet; if (wet) out.issues.push(wet + ' muestras de suelo bajo el nivel/agua');
  /* avenida: extremo mas cercano al frente del palacio, sobre el eje */
  let best = null; for (const e of w.roads.edges) if (e.kind === 'avenue') for (const nid of [e.a, e.b]) { const n = w.roads.nodes[nid], [lx, lz] = loc(n.x, n.z); if (lz > hd && Math.abs(lx) < 3 && (!best || lz < best.lz)) best = { lx, lz }; }
  out.avenue = best && { lateral: +best.lx.toFixed(1), frente: +(best.lz - hd).toFixed(1) }; if (!best || Math.abs(best.lx) > 3 || best.lz - hd > 140) out.issues.push('la avenida no conecta con el eje del palacio');
  out.ok = out.issues.length === 0; return out;
}
if (process.argv[1] && process.argv[1].endsWith('palaceMetrics.mjs') && process.argv.includes('--world')) {
  const { generateWorld } = await import('../src/world.js'); const arg = process.argv[process.argv.indexOf('--world') + 1], seeds = arg.split(',').map(Number); let tot = 0;
  for (const sd of seeds) { const t = performance.now(), w = generateWorld(sd, 'liao', { airfield: false }), ms = performance.now() - t; tot += ms; const r = placement(w); console.log(sd, Math.round(ms) + 'ms', r.ok ? 'OK' : 'FALLO', JSON.stringify({ ...r, ok: undefined })); }
  console.log('total ms', Math.round(tot));
}
