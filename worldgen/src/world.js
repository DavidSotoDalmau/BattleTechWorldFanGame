import { FACTIONS } from './factions.js';
import { stream } from './rng.js';
import { generateTerrain } from './terrain.js';
import { findCore, generateDistricts } from './districts.js';
import { placeLandmarks } from './landmarks.js';
import { generateRoads, planarize, roadGraph, roadMask } from './roads.js';
import { generateBuildingsGen } from './buildings.js';
import { generateProps } from './props.js';
import { computePadAccess } from './padAccess.js';
import { commercialLampProps } from './commercialLights.js';
import { generateFarmland } from './farmland.js';
import { detectRoundabouts, roundaboutLamps, roundaboutTrees } from './roundabout.js';
import { applyCastleRing } from './castleRing.js';
import { identityPass, identityProps } from './identityBuildings.js';
import { trimProps } from './mobileProfile.js';
import { planAirfields } from './airfield.js';
import { planVenues } from './venues.js';
import { planParks } from './parks.js';
import { planServices } from './services.js';
import { planPort } from './port.js';
import { resolveCitySize, sizeFaction, sizeParams } from './citySize.js';
const LITE_ARCH = ['imperial_palace', 'imperial_hall', 'temple', 'cn_gate', 'jp_castle', 'pagoda', 'cn_pagoda', 'jp_house', 'neoclassical', 'palace', 'university', 'renaissance_palace', 'domed_hall', 'government_palace', 'commercial_exchange']; /* arquetipos con version `lite` (<= 30 % de triangulos) en el perfil movil */
export const GENERATOR_VERSION = '0.1.0';

/* Modelo de mundo compartido: terreno, distritos, red viaria, parcelas/edificios, hitos, navegacion, spawns.
   Independiente de Three.js: el mismo objeto sirve para la vista aerea, la primera persona, vehiculos, mechs, tactica y destruccion. */
export function generateWorld(seed = 1, factionId = 'kurita', config = {}) { const it = worldSteps(seed, factionId, config); let r; while (!(r = it.next()).done); return r.value; }
/* Version no bloqueante: cede al navegador entre fases (misma logica y mismo consumo de RNG que generateWorld) */
export async function generateWorldAsync(seed = 1, factionId = 'kurita', config = {}, onProgress = null, tick = () => new Promise((r) => setTimeout(r, 0))) {
  const it = worldSteps(seed, factionId, config); let r, t0 = performance.now(); while (!(r = it.next()).done) { if (onProgress) onProgress(r.value[0], r.value[1]); if (performance.now() - t0 >= 6) { await tick(); t0 = performance.now(); } } return r.value; } /* Pulido 83: solo cede el hilo cada ~6 ms de trabajo (los pasos finos no pagan un setTimeout cada uno) */
/* Generador por fases: cada yield es [mensaje, fraccion]. Solo el perfil movil (config.profile.mobile) recorta; sin perfil el resultado es el de siempre. */
function* worldSteps(seed, factionId, config) {
  const F0 = FACTIONS[factionId]; if (!F0) throw new Error('Facción desconocida: ' + factionId);
  const P = config && config.profile && config.profile.mobile ? config.profile : null;
  /* Pulido 57: tamano de ciudad (config.citySize; 'large' = la ciudad de siempre y F === F0) */
  const SZ = resolveCitySize(config && config.citySize, !!P), SP = sizeParams(SZ.id), F = sizeFaction(F0, SZ.id);
  yield ['Generando terreno', .02];
  const S = (n) => stream(seed, factionId + ':' + n + ':' + GENERATOR_VERSION);
  const terrain = generateTerrain(seed, F, S('terrain'), config, SZ.size);
  const core = findCore(terrain);
  yield ['Trazando distritos', .12];
  const districts = generateDistricts(terrain, F, core, S('districts'), SP.districts);
  yield ['Colocando hitos', .18];
  const lm = placeLandmarks(terrain, F, districts, core, S('landmarks'));
  yield ['Trazando calles', .24];
  const { segs, ident } = generateRoads(terrain, F, districts, core, lm.landmarks, lm.zones, S('roads'), lm.axis, SP.roads);
  yield ['Uniendo cruces y rotondas', .38];
  const g0 = planarize(segs, terrain), castleStats = lm.castle ? applyCastleRing(g0, terrain, lm.castle, lm.zones) : null; /* Pulido 45 */
  const graph = roadGraph(g0, terrain, F, lm.axis);
  if (castleStats) graph.edges.forEach((e) => { if (e.kind === 'castle_ring' || e.kind === 'castle_link') { graph.nodes[e.a].ring = true; graph.nodes[e.b].ring = true; } });
  /* rotondas (Pulido 37): antes de la mascara y del SDF, que las incluyen; cada nodo-rotonda lleva su ficha en node.rb */
  /* Pulido 51: la puerta y los pailou de la avenida de Liao (ident) reservan sitio mas abajo; la deteccion ya los ve como zonas para no poner una rotonda encima */
  const rbZones = ident && ident.gate ? [...lm.zones, { x: ident.gate.x, z: ident.gate.z, r: 32 }, ...ident.pailou.map((p) => ({ x: p.x, z: p.z, r: 20 }))] : lm.zones;
  graph.roundabouts = detectRoundabouts(graph, terrain, { at: districts.at, districts: districts.districts }, rbZones, { seed });
  graph.roundabouts.forEach((r) => { graph.nodes[r.node].rb = r; });
  const mask = roadMask(graph, terrain.size);
  if (ident && ident.gate) { lm.zones.push({ x: ident.gate.x, z: ident.gate.z, r: 32 }); for (const p of ident.pailou) lm.zones.push({ x: p.x, z: p.z, r: 20 }); } /* Pulido 39: reserva de sitio para la puerta y los pailou */
  yield ['Levantando edificios', .46];
  const buildings = yield* generateBuildingsGen(terrain, F, districts, graph, mask, lm.zones, lm.landmarks, core, S('buildings'), seed, P ? { maxD: P.radius + 40, cx: core.x, cz: core.z } : undefined, SP.build);
  /* torii kurita sobre vias principales */
  if (factionId === 'kurita') { const r = S('decor'), mains = graph.edges.filter((e) => e.type === 'main' && e.length > 60 && !e.bridge); for (let k = 0; k < ((F.identity && F.identity.torii) || 3) && mains.length; k++) { const e = mains.splice(Math.floor(r.next() * mains.length), 1)[0], A = graph.nodes[e.a], B = graph.nodes[e.b], x = (A.x + B.x) / 2, z = (A.z + B.z) / 2;
      buildings.push({ id: 'building_t' + k, faction: F.id, district: 'infrastructure', archetype: 'torii', landmark: true, position: { x, y: terrain.heightAt(x, z), z }, rotation: Math.atan2(B.x - A.x, B.z - A.z), dimensions: { width: e.width + 8, height: 11, depth: 3 }, structure: { material: 'wood', integrity: 600, maxIntegrity: 600, armor: 40 }, tactical: { blocksLineOfSight: false, coverValue: .1, traversable: true }, destructionState: 'intact', foundation: { level: terrain.heightAt(x, z), depth: 0 } }); } }
  /* Pulido 39: elementos emblematicos de identidad (pailou, puerta, soportales, muros de contencion, chimeneas...) */
  yield ['Detalles de identidad', .72];
  const identityStats = identityPass({ T: terrain, F, Dm: districts, graph, mask, buildings, core, ident, landmarks: lm.landmarks, zones: lm.zones });
  if (P) for (const b of buildings) if (LITE_ARCH.includes(b.archetype)) b.lite = true; /* Pulido 56/59: palacio, sala imperial, templo... en version `lite` en movil */
  /* zona agricola (despues de calles y edificios); la vegetacion generica no invade campos ni patios */
  yield ['Zona agrícola y vegetación', .78];
  const farmland = P ? emptyFarmland() : generateFarmland(terrain, F, districts, graph, mask, lm.zones, buildings, core, S('farmland'));
  const props = generateProps(terrain, F, districts, graph, mask, buildings, lm.zones, S('decor2')).filter((p) => !farmland.farms.length || !(p.type === 'tree' || p.type === 'lamp' || p.type === 'car') || !farmland.occupied(p.x, p.z, 3));
  props.push(...identityProps({ T: terrain, graph, mask, buildings, props }));
  props.push(...commercialLampProps(terrain, districts, graph, props, buildings, lm.zones).filter((p) => !farmland.farms.length || !farmland.occupied(p.x, p.z, 3))); /* farolas extra del distrito comercial (tampoco sobre campos) */
  /* farolas y arboles de las rotondas (despues del resto de props para no alterar su azar) */
  { const rbKind = F.vegetation.kind, tmp = { roundabouts: graph.roundabouts, terrain, roads: graph }; props.push(...roundaboutLamps(tmp), ...roundaboutTrees(tmp, typeof rbKind === 'string' ? rbKind : 'broadleaf')); }
  /* perfil movil: solo el entorno del nucleo (los mas cercanos primero, orden determinista) */
  if (P) { const R2 = (P.radius + 40) ** 2, keep = buildings.map((b, i) => [(b.position.x - core.x) ** 2 + (b.position.z - core.z) ** 2, i]).filter((q) => q[0] <= R2).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, P.maxBuildings), ks = new Set(keep.map((q) => q[1])), kept = buildings.filter((b, i) => ks.has(i)); buildings.splice(0, buildings.length, ...kept); const tp = trimProps(props, core, P); props.splice(0, props.length, ...tp); }
  yield ['Navegación y salida', .92];
  /* navegacion y spawns */
  const sp = S('spawns'), nodeNear = (x, z) => { let b = 0, bd = 1e18; graph.nodes.forEach((n, i) => { if (n.rb) return; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); return graph.nodes[b]; };
  const start = nodeNear(core.x, core.z), spawns = { player: { x: start.x, y: start.y + 1, z: start.z, nodeId: start.id }, vehicles: [], mechs: [], aircraft: [] };
  graph.edges.filter((e) => e.type === 'main' && e.length > 40 && !e.bridge).forEach((e, i) => { if (i % 3) return; const A = graph.nodes[e.a], B = graph.nodes[e.b]; { const lat = (F.drive === 'left' ? 1 : -1) * Math.min(e.width * .19, 3), vx = (A.x + B.x) / 2 + (B.z - A.z) / e.length * lat, vz = (A.z + B.z) / 2 - (B.x - A.x) / e.length * lat; spawns.vehicles.push({ edge: e.id, x: vx, z: vz, y: terrain.heightAt(vx, vz), heading: Math.atan2(B.x - A.x, B.z - A.z), kind: sp.pick(['car', 'car', 'truck', 'transport']) }); } });
  for (const d of districts.districts.filter((q) => q.type === 'military')) { const n = nodeNear(d.cx, d.cz); spawns.mechs.push({ x: n.x, y: n.y, z: n.z, district: d.id }); }
  for (const d of districts.districts.filter((q) => q.type === 'spaceport')) { const n = nodeNear(d.cx, d.cz); spawns.aircraft.push({ x: n.x, y: n.y + .5, z: n.z, kind: 'vtol' }); }
  const world = { citySize: SZ.id, size: terrain.size, drive: F.drive || 'right', driveSide: F.drive === 'left' ? -1 : 1, roundabouts: graph.roundabouts, seed, faction: factionId, version: GENERATOR_VERSION, config, terrain, core, districts: districts.districts, districtAt: districts.at, landmarks: lm.landmarks, zones: lm.zones, roads: graph, roadMask: mask, buildings, farmland, props, navigation: { nodes: graph.nodes, edges: graph.edges, mechEdges: graph.edges.filter((e) => e.mechPassable).map((e) => e.id) }, spawns, castle: lm.castle ? { ...lm.castle, stats: castleStats } : null, identity: { axis: lm.axis, ...ident, stats: identityStats } };
  world.padAccess = computePadAccess(world);
  /* Pulido 55: puerto maritimo si hay mar (config.port=false: ciudad sola; nunca en movil). RNG propio; remodela solo la huella del puerto y su acceso. */
  world.port = null; world.portStats = null;
  if (!P && SP.port && terrain.coastX != null && !(config && config.port === false)) { const t0 = Date.now(), pr = planPort(world, S('port')); world.port = pr.port; world.portStats = { ...pr.stats, genMs: Date.now() - t0 }; }
  /* Pulido 52: parques, plazas y fuentes (RNG propio S('parks'); sustituyen solares; config.parks=false = ciudad de antes). Movil: solo nivel 0 (P.parks), bolsillo y sin props. */
  world.parks = []; world.parkStats = null;
  if (!(config && config.parks === false) && (!P || P.parks)) { const pk = planParks(world, S('parks'), P ? { max: P.parks.max, radius: P.radius - 40, pocketAll: true, lite: true, tries: 200 } : (SP.parks ? SP.parks(buildings.length) : {})); world.parks = pk.parks; world.parkStats = pk.stats; }
  /* Pulido 50: aerodromos en una periferia fuera del cuadrado de la ciudad; despues de todo lo demas y con su propio RNG (la ciudad no cambia). Nunca en movil. */
  world.airfields = []; world.airfieldStats = null;
  if (!P && SP.airfield && !(config && config.airfield === false)) { const af = planAirfields(world, S('airfield')); world.airfields = af.airfields; world.airfieldStats = af.stats; if (af.spawns.length) world.spawns.runway = af.spawns; }
  /* Pulido 54: locales de ocio y restauracion (RNG propio; config.venues=false = ciudad de antes; en movil solo si el perfil lo pide) */
  world.venues = []; world.venueStats = null; world.venueSitters = [];
  if (!(config && config.venues === false) && (!P || P.venues)) { const vn = planVenues(world, S('venues'), P ? { ...P.venues, cx: core.x, cz: core.z, maxD: P.radius + 40 } : null, SP.venues); world.venues = vn.venues; world.venueStats = vn.stats; world.venueSitters = vn.sitters; }
  /* Pulido 76: hospitales y comisarias (etiquetan edificios existentes; no cambian edificios ni digest; config.services=false = sin ellos; nunca en movil) */
  world.coreXZ = core; world.services = []; if (!P && !(config && config.services === false)) { const sv = planServices(world, S('services')); world.services = sv.services; world.serviceStats = sv.stats; }
  if (P) world.mobile = { radius: P.radius, level: P.level || 0 };
  world.stats = { buildings: buildings.length, roadEdges: graph.edges.length, roadLengthKm: +(graph.edges.reduce((a, e) => a + e.length, 0) / 1000).toFixed(1), districts: districts.districts.length, cars: props.filter((p) => p.type === 'car').length, trees: props.filter((p) => p.type === 'tree').length, lamps: props.filter((p) => p.type === 'lamp').length, farms: farmland.farms.length, fields: farmland.fields.length, river: !!terrain.hasRiver }; if (world.parks.length) world.stats.parks = world.parks.length;
  yield ['Listo', 1];
  return world;
}
function emptyFarmland() { return { farms: [], fields: [], buildings: [], enclosures: [], troughs: [], trees: [], bales: [], tractors: [], pens: [], animals: [], occupied: () => false, stats: { farms: 0, fields: 0 } }; }
export { FACTIONS };
