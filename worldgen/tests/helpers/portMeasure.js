/* Medidas puras (sin THREE) del puerto de un mundo (Pulido 55): solapes, agua, calles, acceso, terreno, NaN y diferencias con la ciudad sin puerto. */
import { portBoxes, shipBox, obbOverlap } from '../../src/port.js';
const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2)); return Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz); };
const polyD = (px, pz, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segD(px, pz, pts[i], pts[i + 1])); return d; };
const aabb = (pts) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), z0: Math.min(...pts.map((p) => p[1])), z1: Math.max(...pts.map((p) => p[1])) });
const aOvl = (A, B, m = 0) => A.x0 < B.x1 + m && A.x1 > B.x0 - m && A.z0 < B.z1 + m && A.z1 > B.z0 - m;
const bPts = (b) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2; return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]].map(([lx, lz]) => [b.position.x + lx * c + lz * s, b.position.z - lx * s + lz * c]); };
const nanScan = (o, depth = 0) => { let n = 0; if (depth > 6 || o == null) return 0; if (typeof o === 'number') return Number.isFinite(o) ? 0 : 1; if (typeof o !== 'object') return 0; for (const k of Object.keys(o)) { if (k === 'W') continue; n += nanScan(o[k], depth + 1); } return n; };

export function measurePort(w) {
  const P = w.port; if (!P) return { present: false, reason: w.portStats && w.portStats.reason };
  const T = w.terrain, sdf = w.roads._sdf, y = P.yard, out = { present: true, ...P.stats };
  /* terreno bajo el patio: cota exacta */
  let dev = 0; for (let x = y.x0 + 2; x <= y.x1 - 2; x += 8) for (let z = y.z0 + 2; z <= y.z1 - 2; z += 8) dev = Math.max(dev, Math.abs(T.heightAt(x, z) - P.level)); out.yardDev = +dev.toFixed(3);
  /* edificios de la ciudad (no del puerto) dentro de la huella, la calzada de acceso o sobre las estructuras del puerto */
  const yr = { x0: y.x0 - 3, x1: y.x1 + 3, z0: y.z0 - 3, z1: y.z1 + 3 }, A = P.access; let bld = 0, bldAcc = 0, road = 0;
  for (const b of w.buildings) { if (b.port) continue; const pts = bPts(b); if (pts.some((p) => p[0] > yr.x0 && p[0] < yr.x1 && p[1] > yr.z0 && p[1] < yr.z1)) bld++; if (pts.some((p) => polyD(p[0], p[1], A.pts) < A.hw)) bldAcc++; }
  for (let x = y.x0; x <= y.x1; x += 6) for (let z = y.z0; z <= y.z1; z += 6) if (sdf.at(x, z) < 1.5) road++;
  out.overlapBuildings = bld; out.overlapAccessBuildings = bldAcc; out.overlapRoads = road;
  /* props que quedan sobre el patio / calzada (arboles, coches, farolas del mundo antiguo) */
  out.propsOnYard = w.props.filter((p) => !p.port && p.x > yr.x0 && p.x < yr.x1 && p.z > yr.z0 && p.z < yr.z1).length; out.propsOnAccess = w.props.filter((p) => !p.port && polyD(p.x, p.z, A.pts) < A.hw + .5 && Math.hypot(p.x - A.end[0], p.z - A.end[1]) > 22).length;
  /* agua: cada estructura/contenedor sobre tierra (terreno >= nivel) y cada barco sobre agua (y fuera de cubiertas/muelles/rompeolas/cantil) */
  const land = (x, z) => T.heightAt(x, z) >= P.level - .3 || P.deckAt(x, z) != null; let badLand = 0;
  for (const b of portBoxes(P)) if (b.type !== 'crane' || true) for (const p of b.pts) if (!land(p[0], p[1])) badLand++;
  for (const c of P.containers) if (!land(c[0], c[1])) badLand++;
  for (const t of P.trucks.concat(P.wagons)) if (!land(t.x, t.z)) badLand++;
  out.objectsOnWater = badLand;
  let badSea = 0, shipHit = 0, shipPier = 0, shipBw = 0, shipDeep = 0; const items = P.ships.concat(P.boats);
  for (let i = 0; i < items.length; i++) { const s = items[i], bb = shipBox(s);
    for (const [fx, fz] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]]) { const x = s.x + bb.ux * bb.hx * fx - bb.uz * bb.hz * fz, z = s.z + bb.uz * bb.hx * fx + bb.ux * bb.hz * fz; if (T.heightAt(x, z) > -1.2 || P.deckAt(x, z) != null) badSea++; if (T.heightAt(x, z) > -2.5) shipDeep++; }
    for (let j = i + 1; j < items.length; j++) if (obbOverlap(bb, shipBox(items[j]), .5)) shipHit++;
    for (const p of P.piers) if (obbOverlap(bb, { cx: (p.deck.x0 + p.deck.x1) / 2, cz: (p.deck.z0 + p.deck.z1) / 2, hx: (p.deck.x1 - p.deck.x0) / 2, hz: (p.deck.z1 - p.deck.z0) / 2, ux: 1, uz: 0 }, .3)) shipPier++;
    for (const bw of P.breakwaters) { for (let k = -s.length / 2; k <= s.length / 2; k += 6) for (const sg of [-1, 1]) { const x = s.x + bb.ux * k - bb.uz * sg * bb.hz, z = s.z + bb.uz * k + bb.ux * sg * bb.hz; if (polyD(x, z, bw.pts) < bw.width / 2 + 5) { shipBw++; k = 1e9; break; } } } }
  out.shipsOnLand = badSea; out.shipOverlaps = shipHit; out.shipPierOverlaps = shipPier; out.shipBreakwaterOverlaps = shipBw; out.shipsShallow = shipDeep;
  /* cajas propias: sin solapes entre edificios/estructuras/tanques/silos/gruas/pilas */
  const bx = portBoxes(P).map((b) => ({ ...b, ...aabb(b.pts) })); let own = 0; const pairs = [];
  for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { if (aOvl(bx[i], bx[j], -.05)) { own++; pairs.push(bx[i].id + '~' + bx[j].id); } }
  out.ownOverlaps = own; out.ownOverlapPairs = pairs.slice(0, 5);
  /* contenedores dentro de su pila y fuera de edificios */
  let cOut = 0; for (const c of P.containers) { const a = { x0: c[0] - 1.3, x1: c[0] + 1.3, z0: c[1] - c[3] / 2, z1: c[1] + c[3] / 2 }; if (bx.some((b) => b.type !== 'block' && aOvl(a, b, -.05))) cOut++; } out.containersOnStructures = cOut;
  /* acceso: conectado a la calzada, rasante y consistencia con el terreno */
  const end = A.end; let hdev = 0, maxSlope = 0; for (let i = 0; i < A.pts.length; i++) { hdev = Math.max(hdev, Math.abs(T.heightAt(A.pts[i][0], A.pts[i][1]) - A.ys[i])); }
  for (let i = 3; i < A.pts.length; i++) maxSlope = Math.max(maxSlope, Math.abs(A.ys[i] - A.ys[i - 1]) / Math.max(1, Math.hypot(A.pts[i][0] - A.pts[i - 1][0], A.pts[i][1] - A.pts[i - 1][1])));
  let nearRoad = 0; for (const q of A.pts) if (Math.hypot(q[0] - end[0], q[1] - end[1]) > 24 && sdf.at(q[0], q[1]) < A.width / 2 + 1) nearRoad++;
  out.access = { length: A.length, endOnRoad: sdf.at(end[0], end[1]) < 2, nodeDist: A.nodeDist, grade: A.grade, maxSlope: +maxSlope.toFixed(3), heightDev: +hdev.toFixed(2), roadContacts: nearRoad, startAtYard: Math.hypot(A.pts[0][0] - A.gate[0], A.pts[0][1] - A.gate[1]) < 8 };
  out.nan = nanScan(P) + w.props.filter((p) => p.port).reduce((n, p) => n + nanScan(p), 0);
  /* cuentas */
  out.counts = { piers: P.piers.length, cranes: P.cranes.length, ships: P.ships.length, boats: P.boats.length, containers: P.containers.length, outer: P.ships.filter((s) => s.slot === 'outer').length, buildings: P.buildings.length, lamps: P.lamps.length };
  return out;
}

/* diferencias con la ciudad sin puerto: celdas de terreno, edificios y props cambiados, y si todas caen dentro de la zona del puerto */
export function diffAgainst(w1, w0) {
  const P = w1.port, T1 = w1.terrain, T0 = w0.terrain, y = P.yard, A = P.access, n = T1.n, half = T1.size / 2; let cells = 0, outside = 0, maxd = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, d = Math.abs(T1.heights[o] - T0.heights[o]); if (d < .01) continue; cells++; maxd = Math.max(maxd, d); const x = -half + i * T1.cell, z = -half + j * T1.cell;
    const inYard = x > y.x0 - 64 && x < y.x1 + 64 && z > y.z0 - 64 && z < y.z1 + 64, inCorr = polyD(x, z, A.pts) < A.hw + 72; if (!inYard && !inCorr) outside++; }
  const ids0 = new Map(w0.buildings.map((b) => [b.id, b])), ids1 = new Set(w1.buildings.map((b) => b.id)), removed = w0.buildings.filter((b) => !ids1.has(b.id)), added = w1.buildings.filter((b) => !ids0.has(b.id));
  const bAt = (b) => { const p = b.position; return (p.x > y.x0 - 40 && p.x < y.x1 + 40 && p.z > y.z0 - 40 && p.z < y.z1 + 40) || polyD(p.x, p.z, A.pts) < A.hw + 70; };
  const k = (p) => p.type + ':' + p.x.toFixed(2) + ':' + p.z.toFixed(2), set0 = new Map(w0.props.map((p) => [k(p), p])), set1 = new Set(w1.props.map(k)); const propsRemoved = w0.props.filter((p) => !set1.has(k(p))), propsAdded = w1.props.filter((p) => !set0.has(k(p)));
  const changedOld = w1.buildings.filter((b) => !b.port && ids0.has(b.id) && JSON.stringify(b.position) !== JSON.stringify(ids0.get(b.id).position)).length;
  return { terrainCellsChanged: cells, terrainCellsOutsideZone: outside, maxHeightChange: +maxd.toFixed(1), buildingsRemoved: removed.length, removedOutsideZone: removed.filter((b) => !bAt(b)).length, removedArchetypes: [...new Set(removed.map((b) => b.archetype))], buildingsAdded: added.length, addedNotPort: added.filter((b) => !b.port).length, oldBuildingsMoved: changedOld, propsRemoved: propsRemoved.length, propsRemovedOutsideZone: propsRemoved.filter((p) => !(p.x > y.x0 - 40 && p.x < y.x1 + 40 && p.z > y.z0 - 40 && p.z < y.z1 + 40) && polyD(p.x, p.z, A.pts) > A.hw + 72).length, propsAdded: propsAdded.length, propsAddedNotPortLamp: propsAdded.filter((p) => !p.port).length };
}
