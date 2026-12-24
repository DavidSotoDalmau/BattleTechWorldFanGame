import { FACTIONS } from './factions.js';
import { stream } from './rng.js';
import { generateTerrain } from './terrain.js';
import { findCore, generateDistricts } from './districts.js';
import { placeLandmarks } from './landmarks.js';
import { generateRoads, planarize, roadGraph, roadMask } from './roads.js';
import { generateBuildings } from './buildings.js';
import { generateProps } from './props.js';
import { computePadAccess } from './padAccess.js';
import { commercialLampProps } from './commercialLights.js';
import { generateFarmland } from './farmland.js';
import { detectRoundabouts, roundaboutLamps, roundaboutTrees } from './roundabout.js';
import { applyCastleRing } from './castleRing.js';
import { identityPass, identityProps } from './identityBuildings.js';
export const GENERATOR_VERSION = '0.1.0';

/* Modelo de mundo compartido: terreno, distritos, red viaria, parcelas/edificios, hitos, navegacion, spawns.
   Independiente de Three.js: el mismo objeto sirve para la vista aerea, la primera persona, vehiculos, mechs, tactica y destruccion. */
export function generateWorld(seed = 1, factionId = 'kurita', config = {}) {
  const F = FACTIONS[factionId]; if (!F) throw new Error('Facción desconocida: ' + factionId);
  const S = (n) => stream(seed, factionId + ':' + n + ':' + GENERATOR_VERSION);
  const terrain = generateTerrain(seed, F, S('terrain'), config);
  const core = findCore(terrain);
  const districts = generateDistricts(terrain, F, core, S('districts'));
  const lm = placeLandmarks(terrain, F, districts, core, S('landmarks'));
  const { segs, ident } = generateRoads(terrain, F, districts, core, lm.landmarks, lm.zones, S('roads'), lm.axis);
  const g0 = planarize(segs, terrain), castleStats = lm.castle ? applyCastleRing(g0, terrain, lm.castle, lm.zones) : null; /* Pulido 45 */
  const graph = roadGraph(g0, terrain, F, lm.axis);
  if (castleStats) graph.edges.forEach((e) => { if (e.kind === 'castle_ring' || e.kind === 'castle_link') { graph.nodes[e.a].ring = true; graph.nodes[e.b].ring = true; } });
  /* rotondas (Pulido 37): antes de la mascara y del SDF, que las incluyen; cada nodo-rotonda lleva su ficha en node.rb */
  graph.roundabouts = detectRoundabouts(graph, terrain, { at: districts.at, districts: districts.districts }, lm.zones, { seed });
  graph.roundabouts.forEach((r) => { graph.nodes[r.node].rb = r; });
  const mask = roadMask(graph);
  if (ident && ident.gate) { lm.zones.push({ x: ident.gate.x, z: ident.gate.z, r: 32 }); for (const p of ident.pailou) lm.zones.push({ x: p.x, z: p.z, r: 20 }); } /* Pulido 39: reserva de sitio para la puerta y los pailou */
  const buildings = generateBuildings(terrain, F, districts, graph, mask, lm.zones, lm.landmarks, core, S('buildings'), seed);
  /* torii kurita sobre vias principales */
  if (factionId === 'kurita') { const r = S('decor'), mains = graph.edges.filter((e) => e.type === 'main' && e.length > 60 && !e.bridge); for (let k = 0; k < ((F.identity && F.identity.torii) || 3) && mains.length; k++) { const e = mains.splice(Math.floor(r.next() * mains.length), 1)[0], A = graph.nodes[e.a], B = graph.nodes[e.b], x = (A.x + B.x) / 2, z = (A.z + B.z) / 2;
      buildings.push({ id: 'building_t' + k, faction: F.id, district: 'infrastructure', archetype: 'torii', landmark: true, position: { x, y: terrain.heightAt(x, z), z }, rotation: Math.atan2(B.x - A.x, B.z - A.z), dimensions: { width: e.width + 8, height: 11, depth: 3 }, structure: { material: 'wood', integrity: 600, maxIntegrity: 600, armor: 40 }, tactical: { blocksLineOfSight: false, coverValue: .1, traversable: true }, destructionState: 'intact', foundation: { level: terrain.heightAt(x, z), depth: 0 } }); } }
  /* Pulido 39: elementos emblematicos de identidad (pailou, puerta, soportales, muros de contencion, chimeneas...) */
  const identityStats = identityPass({ T: terrain, F, Dm: districts, graph, mask, buildings, core, ident, landmarks: lm.landmarks, zones: lm.zones });
  /* zona agricola (despues de calles y edificios); la vegetacion generica no invade campos ni patios */
  const farmland = generateFarmland(terrain, F, districts, graph, mask, lm.zones, buildings, core, S('farmland'));
  const props = generateProps(terrain, F, districts, graph, mask, buildings, lm.zones, S('decor2')).filter((p) => !farmland.farms.length || !(p.type === 'tree' || p.type === 'lamp' || p.type === 'car') || !farmland.occupied(p.x, p.z, 3));
  props.push(...identityProps({ T: terrain, graph, mask, buildings, props }));
  props.push(...commercialLampProps(terrain, districts, graph, props, buildings, lm.zones).filter((p) => !farmland.farms.length || !farmland.occupied(p.x, p.z, 3))); /* farolas extra del distrito comercial (tampoco sobre campos) */
  /* farolas y arboles de las rotondas (despues del resto de props para no alterar su azar) */
  { const rbKind = F.vegetation.kind, tmp = { roundabouts: graph.roundabouts, terrain, roads: graph }; props.push(...roundaboutLamps(tmp), ...roundaboutTrees(tmp, typeof rbKind === 'string' ? rbKind : 'broadleaf')); }
  /* navegacion y spawns */
  const sp = S('spawns'), nodeNear = (x, z) => { let b = 0, bd = 1e18; graph.nodes.forEach((n, i) => { if (n.rb) return; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); return graph.nodes[b]; };
  const start = nodeNear(core.x, core.z), spawns = { player: { x: start.x, y: start.y + 1, z: start.z, nodeId: start.id }, vehicles: [], mechs: [], aircraft: [] };
  graph.edges.filter((e) => e.type === 'main' && e.length > 40 && !e.bridge).forEach((e, i) => { if (i % 3) return; const A = graph.nodes[e.a], B = graph.nodes[e.b]; { const lat = (F.drive === 'left' ? 1 : -1) * Math.min(e.width * .19, 3), vx = (A.x + B.x) / 2 + (B.z - A.z) / e.length * lat, vz = (A.z + B.z) / 2 - (B.x - A.x) / e.length * lat; spawns.vehicles.push({ edge: e.id, x: vx, z: vz, y: terrain.heightAt(vx, vz), heading: Math.atan2(B.x - A.x, B.z - A.z), kind: sp.pick(['car', 'car', 'truck', 'transport']) }); } });
  for (const d of districts.districts.filter((q) => q.type === 'military')) { const n = nodeNear(d.cx, d.cz); spawns.mechs.push({ x: n.x, y: n.y, z: n.z, district: d.id }); }
  for (const d of districts.districts.filter((q) => q.type === 'spaceport')) { const n = nodeNear(d.cx, d.cz); spawns.aircraft.push({ x: n.x, y: n.y + .5, z: n.z, kind: 'vtol' }); }
  const world = { drive: F.drive || 'right', driveSide: F.drive === 'left' ? -1 : 1, roundabouts: graph.roundabouts, seed, faction: factionId, version: GENERATOR_VERSION, config, terrain, core, districts: districts.districts, districtAt: districts.at, landmarks: lm.landmarks, zones: lm.zones, roads: graph, roadMask: mask, buildings, farmland, props, navigation: { nodes: graph.nodes, edges: graph.edges, mechEdges: graph.edges.filter((e) => e.mechPassable).map((e) => e.id) }, spawns, castle: lm.castle ? { ...lm.castle, stats: castleStats } : null, identity: { axis: lm.axis, ...ident, stats: identityStats } };
  world.padAccess = computePadAccess(world);
  world.stats = { buildings: buildings.length, roadEdges: graph.edges.length, roadLengthKm: +(graph.edges.reduce((a, e) => a + e.length, 0) / 1000).toFixed(1), districts: districts.districts.length, cars: props.filter((p) => p.type === 'car').length, trees: props.filter((p) => p.type === 'tree').length, lamps: props.filter((p) => p.type === 'lamp').length, farms: farmland.farms.length, fields: farmland.fields.length, river: !!terrain.hasRiver };
  return world;
}
export { FACTIONS };
