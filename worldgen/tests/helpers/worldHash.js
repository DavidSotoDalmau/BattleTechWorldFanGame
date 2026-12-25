/* Huella determinista del mundo (edificios, calles, props, granjas, trafico) para demostrar que el perfil de escritorio no cambia. */
import { createHash } from 'node:crypto';
import { createTraffic } from '../../src/traffic.js';

const r = (v, d = 2) => +(+v).toFixed(d);
export function worldDigest(w) {
  const parts = {};
  parts.stats = w.stats;
  parts.buildings = w.buildings.map((b) => [b.id, b.archetype, b.district, r(b.position.x), r(b.position.y), r(b.position.z), r(b.rotation, 3), b.dimensions.width, b.dimensions.height, b.dimensions.depth, b.door ? [b.door.side, r(b.door.drop)] : 0, b.frontSides || 0]);
  parts.nodes = w.roads.nodes.map((n) => [r(n.x), r(n.z), r(n.y)]);
  parts.edges = w.roads.edges.map((e) => [e.id, e.a, e.b, r(e.width), e.type, r(e.length), e.lanes, e.oneway, e.parking ? 1 : 0, e.bridge ? 1 : 0]);
  parts.props = w.props.map((p) => [p.type, p.kind || '', r(p.x), r(p.z), r(p.rot ?? 0, 3), r(p.s ?? 0, 2), r(p.len ?? 0)]);
  parts.farm = [w.farmland.farms.length, w.farmland.fields.length, (w.farmland.buildings || []).length, w.farmland.farms.map((f) => [r(f.x ?? 0), r(f.z ?? 0)])];
  { const { runway, ...sp } = w.spawns; parts.spawns = sp; } /* Pulido 50: spawns.runway es una entidad nueva (aerodromos); el resto de spawns debe ser identico */
  if (w.port) { const P = w.port; parts.port = [P.stats, P.containers.length, P.containers.reduce((n, c) => n + c[0] * .01 + c[1] * .02 + c[2], 0).toFixed(2), P.ships.map((q) => [q.model, r(q.x), r(q.z), r(q.heading, 3), q.length]), P.boats.map((q) => [q.model, r(q.x), r(q.z)]), P.cranes.map((q) => [q.kind, r(q.x), r(q.z)]), P.access.pts.map((q) => [r(q.x ?? q[0]), r(q[1])]), P.access.ys.map((y) => r(y))]; } /* Pulido 55: solo existe en mundos con puerto; el resto de huellas no cambia */
  parts.pad = (w.padAccess || []).map((a) => a.pts.map((p) => [r(p[0]), r(p[1])]));
  parts.lm = w.landmarks.map((l) => [l.key, r(l.x), r(l.z)]);
  /* trafico: misma configuracion que viewer.js (180 coches, 260 peatones) */
  const cars = w.props.filter((p) => p.type === 'car');
  const sim = createTraffic({ edges: w.roads.edges, nodes: w.roads.nodes, hT: w.terrain.heightAt, statics: cars, nCars: 180, nPeds: 260, drive: w.drive });
  const snap = () => [sim.cars.map((c) => [r(c.x), r(c.z), r(c.hd, 3), c.state]), sim.peds.map((p) => [r(p.x), r(p.z), r(p.hd, 3)])];
  parts.t0 = snap(); for (let i = 0; i < 150; i++) { sim.stepCars(.1, i * .1); sim.stepPeds(.1, i * .1); } parts.t1 = snap();
  const h = {}; for (const k of Object.keys(parts)) h[k] = createHash('sha1').update(JSON.stringify(parts[k])).digest('hex').slice(0, 12);
  h.all = createHash('sha1').update(JSON.stringify(h)).digest('hex').slice(0, 16);
  return h;
}
