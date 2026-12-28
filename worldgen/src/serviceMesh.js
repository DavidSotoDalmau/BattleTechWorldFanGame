/* Pulido 76: aspecto de hospitales y comisarias (world.services, ver services.js). Se anade ENCIMA del edificio ya existente: cruz y marquesina,
   rotulo azul con luces, banderas, ambulancias / coches patrulla aparcados delante y, en hospitales, helipuerto en la azotea con caseta de acceso. Solo PC. */
import * as THREE from 'three';
import { pointBlocked } from './doorSide.js';
import { planInterior } from './interior/decorate.js';
import { makeRoofPad, roofOk } from './play/roofPad.js';
import { FACTIONS } from './factions.js';
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: .05, ...o }), basic = (color) => new THREE.MeshBasicMaterial({ color });
const box = (w, h, d, m, x, y, z, parent) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; parent.add(q); return q; };

/* vehiculo de emergencia de cajas (frente = +z local): 'ambulance' | 'patrol' */
export function emergencyVehicle(kind) {
  const g = new THREE.Group(), amb = kind === 'ambulance', body = std(amb ? '#f1f1ee' : '#f4f6f8'), dark = std('#12161c', { roughness: .3 }), red = std('#c8202a'), blue = std('#1f4fb8'), tyre = std('#17181b', { roughness: .9 });
  if (amb) { box(2.05, 1.55, 3.4, body, 0, 1.25, -.8, g); box(2.0, 1.15, 1.3, body, 0, .95, 1.55, g); box(1.7, .5, .06, dark, 0, 1.35, 2.2, g); box(2.07, .22, 4.5, red, 0, .85, 0, g); box(.9, .16, .5, std('#ff2a2a', { emissive: '#ff2a2a', emissiveIntensity: 1.4 }), 0, 2.1, 0, g); box(.9, .16, .5, std('#2a5aff', { emissive: '#2a5aff', emissiveIntensity: 1.4 }), 0, 2.1, .6, g); }
  else { box(1.9, .8, 4.5, body, 0, .75, 0, g); box(1.6, .6, 2.1, dark, 0, 1.4, -.2, g); box(1.92, .26, 4.5, blue, 0, .85, 0, g); box(1.2, .15, .35, std('#2a5aff', { emissive: '#2a5aff', emissiveIntensity: 1.5 }), 0, 1.78, -.2, g); box(.5, .15, .35, std('#ff2a2a', { emissive: '#ff2a2a', emissiveIntensity: 1.5 }), .35, 1.78, -.2, g); }
  for (const sx of [-.95, .95]) for (const z of amb ? [-1.7, 1.5] : [-1.5, 1.5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .26, 14), tyre); w.rotation.z = Math.PI / 2; w.position.set(sx, .36, z); g.add(w); }
  return g;
}

export function buildServices(V, world, group) { const it = buildServicesGen(V, world, group); let r; while (!(r = it.next()).done); return r.value; }
/* Pulido 83: version por pasos (una estancia de servicio por paso) para que el montaje de la ciudad incrustada no congele el descenso */
export function* buildServicesGen(V, world, group) {
  V.servicePads = []; if (!world.services || !world.services.length) return null;
  const root = new THREE.Group(); root.name = 'services'; group.add(root); const byId = new Map(world.buildings.map((b) => [b.id, b]));
  for (const sv of world.services) {
    yield ['Servicios', .75]; const b = byId.get(sv.buildingId); if (!b) continue; let main = { x: 0, z: b.dimensions.depth / 2, nx: 0, nz: 1 };
    try { const pl = planInterior(world, b); if (pl && pl.enterable && pl.main) main = pl.main; } catch (e) { /* sin plano: puerta por defecto */ }
    const g = new THREE.Group(); g.position.set(b.position.x, b.position.y, b.position.z); g.rotation.y = b.rotation; root.add(g);
    /* Pulido 92: los vehiculos de emergencia se apoyan en el terreno (antes flotaban si bajaba) y no se aparcan contra un muro */
    const crb = Math.cos(b.rotation), srb = Math.sin(b.rotation), wpos = (p) => [b.position.x + p[0] * crb + p[2] * srb, b.position.z - p[0] * srb + p[2] * crb], park = (veh, p, yaw2) => { const [wx, wz] = wpos(p); if (pointBlocked(world, b, wx, wz)) return; veh.position.set(p[0], Math.max(-8, Math.min(2, world.terrain.heightAt(wx, wz) - b.position.y)), p[2]); veh.rotation.y = yaw2; g.add(veh); };
    const nx = main.nx, nz = main.nz, tx = nz, tz = -nx, yaw = Math.atan2(nx, nz), at = (d, s, y) => [main.x + nx * d + tx * s, y, main.z + nz * d + tz * s], H = b.dimensions.height;
    const face = (m, w, h, d, dd, ss, y) => { const q = box(w, h, d, m, ...at(dd, ss, y), g); q.rotation.y = yaw; return q; };
    if (sv.kind === 'hospital') {
      const white = std('#f3f3f0'), red = std('#d4202c', { emissive: '#8a0f18', emissiveIntensity: .5 }), top = Math.min(H - 2.4, 9.5);
      face(white, 6.4, 6.4, .35, .2, 0, top); face(red, 4.4, 1.3, .4, .25, 0, top); face(red, 1.3, 4.4, .4, .25, 0, top);
      face(white, 8, .35, 4, 2, 0, 3.7); face(red, 8.05, .2, .2, 4, 0, 3.7); for (const s of [-3.7, 3.7]) face(std('#cfd3d6'), .25, 3.6, .25, 3.8, s, 1.8);
      for (const s of [-1, 1]) { park(emergencyVehicle('ambulance'), at(8.5, s * 5.2, 0), yaw + (s > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI); }
      if (sv.helipad !== false && H >= 10 && roofOk(b, FACTIONS[world.faction])) { const pad = makeRoofPad(b, { red: true, F: FACTIONS[world.faction] }); root.add(pad.group); V.servicePads.push(pad.data); }
    } else if (sv.kind === 'police') {
      const blue = std('#1b3f94', { emissive: '#0e2358', emissiveIntensity: .6 }), white = std('#f3f3f0');
      face(blue, 4.6, 1.0, .3, .2, 0, 4.4); face(white, 4.6, .16, .32, .2, 0, 4.4); face(std('#2a5aff', { emissive: '#2a5aff', emissiveIntensity: 1.6 }), .5, .5, .5, .3, -2.9, 4.4); face(std('#ff2a2a', { emissive: '#ff2a2a', emissiveIntensity: 1.6 }), .5, .5, .5, .3, 2.9, 4.4);
      face(blue, 5.4, .3, 2.6, 1.5, 0, 3.5); const pole = box(.14, 7, .14, std('#bfc4c9'), ...at(1.2, 4.6, 3.5), g); const flag = box(.04, 1.0, 1.7, std('#1b3f94'), ...at(1.2, 4.6 + .9, 6.4), g); flag.rotation.y = yaw; void pole;
      for (const s of [-1, 1]) { park(emergencyVehicle('patrol'), at(8, s * 5, 0), yaw + (s > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI); }
    } else {
      const n0 = g.children.length; lodgingFacade(sv, g, { b, main, nx, nz, tx, tz, yaw, at, face, H, faction: world.faction });
      /* Pulido 92: el mobiliario exterior (farolas, macetas, banderas, sacos, garitas, barrera) se apoya en el terreno, no en el suelo del edificio; la marquesina y el cartel (userData.keep) se quedan en la puerta y sus columnas se alargan hasta el suelo */
      for (let i = n0; i < g.children.length; i++) { const q = g.children[i], wx = b.position.x + q.position.x * crb + q.position.z * srb, wz = b.position.z - q.position.x * srb + q.position.z * crb, o = Math.max(-6, Math.min(1, world.terrain.heightAt(wx, wz) - b.position.y));
        if (q.userData.keep) { if (q.userData.pillar && o < -.05) { q.scale.y = (4.1 - o) / 4.1; q.position.y += o / 2; } continue; } q.position.y += o; }
    }
  }
  return root;
}

/* Pulido 81: fachada de hotel (marquesina, rotulo vertical luminoso, banderas, macetas, farolas), pension (cartel colgante, linternas, banco) y cuartel
   (mastil con bandera de la facción, garitas, sacos terreros, barrera). Solo geometria curva / planos finos (sin cajas macizas de adorno). */
const FCOL = { davion: '#d4a017', kurita: '#b3202a', steiner: '#2a6a4a', marik: '#6a2a8a', liao: '#c02222' };
const cyl = (r, h, m, x, y, z, parent, seg = 12) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); q.position.set(x, y, z); q.castShadow = true; parent.add(q); return q; };
function lodgingFacade(sv, g, C) {
  const { main, nx, nz, tx, tz, yaw, at, face, H } = C, col = FCOL[C.faction] || '#d4a017', glow = (c, i = 1.6) => std(c, { emissive: c, emissiveIntensity: i }), metal = std('#2b2e33', { metalness: .6, roughness: .4 }), gold = std('#c9a24a', { metalness: .7, roughness: .3 });
  const lamp = (d, s, y = 0) => { const p = at(d, s, 0); cyl(.07, 3.6, metal, p[0], 1.8, p[2], g, 8); const l = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 8), glow('#ffd9a0', 1.8)); l.position.set(p[0], 3.75, p[2]); g.add(l); };
  const flag = (d, s, h, c) => { const p = at(d, s, 0); cyl(.06, h, metal, p[0], h / 2, p[2], g, 8); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), std(c, { side: THREE.DoubleSide })); f.position.set(p[0] + tx * .9 * 0 + nx * 0, h - .6, p[2]); f.rotation.y = yaw + Math.PI / 2; f.position.x += tx * .85; f.position.z += tz * .85; g.add(f); };
  const planter = (d, s) => { const p = at(d, s, 0); cyl(.5, .6, std('#6a4a36'), p[0], .3, p[2], g, 14); const b = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 8), std('#3d7a3a', { roughness: .9 })); b.position.set(p[0], .95, p[2]); g.add(b); };
  if (sv.kind === 'hotel') {
    const top = Math.min(H - 3, 14);
    const K = (q, pil) => { q.userData.keep = true; if (pil) q.userData.pillar = true; return q; };
    K(face(std('#1d1a17'), 11, .3, 4.2, 2.2, 0, 4.2)); K(face(gold, 11.1, .16, .16, 4.3, 0, 4.15)); for (const s of [-4.8, 4.8]) { const p = at(4.1, s, 0); K(cyl(.1, 4.1, gold, p[0], 2.05, p[2], g, 10), true); }
    K(face(glow('#ffcf7a', 1.4), 7, .8, .3, .25, 0, 5.3)); K(face(glow(col, 1.2), .9, 5.6, .3, .3, 6.2, top - 2.6)); K(face(std('#f2ead8'), .5, 5.2, .2, .45, 6.2, top - 2.6));
    for (const s of [-1, 1]) { lamp(3.4, s * 6.4); planter(3.2, s * 3.2); flag(2.4, s * 8.4, 7, col); }
  } else if (sv.kind === 'inn') {
    const K = (q) => { q.userData.keep = true; return q; };
    K(face(std('#5a3b28'), 5.2, .25, 2.2, 1.2, 0, 3.2)); K(face(glow('#ffbf66', 1.3), 3.4, .6, .25, .2, 0, 3.9));
    const p = at(.6, 3.0, 0); K(cyl(.05, 1.6, metal, p[0], 3.0, p[2], g, 6)); const sg = K(face(std('#7a5230'), .12, 1.0, 1.3, .6, 3.0, 2.4)); sg.position.set(p[0] + nx * .6, 2.3, p[2] + nz * .6);
    for (const s of [-1, 1]) { const q = at(1.2, s * 2.3, 0); const l = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), glow('#ffb347', 1.8)); l.position.set(q[0], 2.6, q[2]); g.add(l); }
    const bn = face(std('#6a4a30'), 1.8, .12, .5, 1.4, -3.6, .5); planter(1.4, 3.8);
  } else { /* barracks */
    flag(4, 8.5, 11, col); { const p = at(7, 6.5, 0); cyl(.05, 2.6, metal, p[0], 1.3, p[2], g, 8); }
    for (const s of [-1, 1]) { const q = at(3.2, s * 4.2, 0); const hut = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.4, 10), std('#4a5a3a', { roughness: .8 })); hut.position.set(q[0], 1.2, q[2]); hut.castShadow = true; g.add(hut); const cap = new THREE.Mesh(new THREE.ConeGeometry(1.25, .7, 10), std('#2d3a28')); cap.position.set(q[0], 2.75, q[2]); g.add(cap); lamp(2.4, s * 6.2); }
    for (let i = -3; i <= 3; i++) { for (let r = 0; r < 2; r++) { const q = at(5.4 + r * .5, 9 + i * .62 + (r ? .3 : 0), 0); const bag = cyl(.3, .62, std('#8a7a56', { roughness: 1 }), q[0], .3 + r * .38, q[2], g, 8); bag.rotation.z = Math.PI / 2; bag.rotation.y = yaw; } }
    const bp = at(6.5, 0, 0); const bar = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 6, 8), std('#e8e8e8')); bar.rotation.z = Math.PI / 2; bar.rotation.y = yaw; bar.position.set(bp[0], 1.0, bp[2]); g.add(bar);
    for (let i = 0; i < 4; i++) { const stripe = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .55, 8), std('#c8202a')); stripe.rotation.z = Math.PI / 2; stripe.rotation.y = yaw; stripe.position.set(bp[0] + tx * (i * 1.5 - 2.2), 1.0, bp[2] + tz * (i * 1.5 - 2.2)); g.add(stripe); }
  }
}
