/* Arnes Node (Pulido 52): parques por faccion x semilla. Uso: node scripts/parksMetrics.mjs [faccion|all] [segundosTrafico]
   Mide: parques por estilo, fuentes por diseño, solapes (edificios, calzada, agua, espaciopuerto, otros parques), tiempo de generacion con/sin parques,
   triangulos anadidos (malla de parques + arboles como props) y, si segundosTrafico>0, coches en marcha y solapes. */
import { generateWorld, FACTIONS } from '../src/world.js';
import { buildPark } from '../src/parkGeo.js';
import { parkObb } from '../src/parks.js';
import { measure } from './driveMetrics.mjs';
const fs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : Object.keys(FACTIONS), secs = +process.argv[3] || 0;
const sat = (a, b) => { const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z; for (const q of ax.concat(bx)) { const ra = a.hw * Math.abs(q[0] * a.tx + q[1] * a.tz) + a.hd * Math.abs(q[0] * -a.tz + q[1] * a.tx), rb = b.hw * Math.abs(q[0] * b.tx + q[1] * b.tz) + b.hd * Math.abs(q[0] * -b.tz + q[1] * b.tx); if (Math.abs(dx * q[0] + dz * q[1]) > ra + rb) return false; } return true; };
export function overlaps(w) { const o = { bld: 0, road: 0, water: 0, pad: 0, park: 0, near: 1e9 }, sdf = w.roads._sdf;
  for (const p of w.parks) { const r = parkObb(p, .2), c = Math.cos(p.rotation), s = Math.sin(p.rotation);
    for (const b of w.buildings) { if (Math.hypot(b.position.x - p.x, b.position.z - p.z) > 150) continue; if (sat(r, { x: b.position.x, z: b.position.z, tx: Math.cos(b.rotation), tz: -Math.sin(b.rotation), hw: b.dimensions.width / 2, hd: b.dimensions.depth / 2 })) { o.bld++; if (b.archetype === 'landing_pad') o.pad++; } }
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const lx = (i / 8 - .5) * p.w, lz = (j / 8 - .5) * p.d, x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c; if (w.roadMask.at(x, z) === 2) o.road++; if (w.terrain.heightAt(x, z) < 1.3) o.water++; if (sdf) o.near = Math.min(o.near, sdf.at(x, z)); }
    for (const q of w.parks) if (q !== p && sat(parkObb(p, 0), parkObb(q, 0))) o.park++; }
  return o; }
if (process.argv[1] && process.argv[1].endsWith('parksMetrics.mjs')) for (const f of fs) for (const s of [11, 12, 14]) {
  let t = performance.now(); const w0 = generateWorld(s, f, { airfield: false, parks: false }), ms0 = performance.now() - t; t = performance.now(); const w = generateWorld(s, f, { airfield: false }), ms1 = performance.now() - t;
  const hAt = (x, z) => w.terrain.heightAt(x, z); let tris = 0, trees = 0; const per = []; for (const p of w.parks) { const r = buildPark(p, hAt, {}); tris += r.tris; per.push(p.kind[0] + Math.round(r.tris)); } trees = w.props.filter((q) => q.park).length - w.props.filter((q) => q.park && q.type === 'lamp').length;
  const styles = new Set(w.parks.map((p) => p.style)), des = new Set(w.parks.flatMap((p) => p.fountains)), ov = overlaps(w);
  const out = { f, s, parks: w.parks.length, styles: styles.size, fountains: des.size, nF: w.parks.reduce((a, p) => a + p.fountains.length, 0), removedB: w0.buildings.length - w.buildings.length, ms0: Math.round(ms0), ms1: Math.round(ms1), parkMs: Math.round(w.parkStats.ms), tris, trees, ov: JSON.stringify(ov), per: per.join(',') };
  if (secs) { const m = measure(f, s, secs); out.movPct = m.movPct; out.carOverlap = m.overlap; }
  console.log(JSON.stringify(out)); }
