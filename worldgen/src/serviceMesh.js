/* Pulido 76: aspecto de hospitales y comisarias (world.services, ver services.js). Se anade ENCIMA del edificio ya existente: cruz y marquesina,
   rotulo azul con luces, banderas, ambulancias / coches patrulla aparcados delante y, en hospitales, helipuerto en la azotea con caseta de acceso. Solo PC. */
import * as THREE from 'three';
import { planInterior } from './interior/decorate.js';
import { makeRoofPad } from './play/roofPad.js';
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

export function buildServices(V, world, group) {
  V.servicePads = []; if (!world.services || !world.services.length) return null;
  const root = new THREE.Group(); root.name = 'services'; group.add(root); const byId = new Map(world.buildings.map((b) => [b.id, b]));
  for (const sv of world.services) {
    const b = byId.get(sv.buildingId); if (!b) continue; let main = { x: 0, z: b.dimensions.depth / 2, nx: 0, nz: 1 };
    try { const pl = planInterior(world, b); if (pl && pl.enterable && pl.main) main = pl.main; } catch (e) { /* sin plano: puerta por defecto */ }
    const g = new THREE.Group(); g.position.set(b.position.x, b.position.y, b.position.z); g.rotation.y = b.rotation; root.add(g);
    const nx = main.nx, nz = main.nz, tx = nz, tz = -nx, yaw = Math.atan2(nx, nz), at = (d, s, y) => [main.x + nx * d + tx * s, y, main.z + nz * d + tz * s], H = b.dimensions.height;
    const face = (m, w, h, d, dd, ss, y) => { const q = box(w, h, d, m, ...at(dd, ss, y), g); q.rotation.y = yaw; return q; };
    if (sv.kind === 'hospital') {
      const white = std('#f3f3f0'), red = std('#d4202c', { emissive: '#8a0f18', emissiveIntensity: .5 }), top = Math.min(H - 2.4, 9.5);
      face(white, 6.4, 6.4, .35, .2, 0, top); face(red, 4.4, 1.3, .4, .25, 0, top); face(red, 1.3, 4.4, .4, .25, 0, top);
      face(white, 8, .35, 4, 2, 0, 3.7); face(red, 8.05, .2, .2, 4, 0, 3.7); for (const s of [-3.7, 3.7]) face(std('#cfd3d6'), .25, 3.6, .25, 3.8, s, 1.8);
      for (const s of [-1, 1]) { const a = emergencyVehicle('ambulance'); a.position.set(...at(8.5, s * 5.2, 0)); a.rotation.y = yaw + (s > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI; g.add(a); }
      if (sv.helipad !== false && H >= 10) { const pad = makeRoofPad(b, { red: true }); pad.group.position.set(b.position.x, pad.data.top, b.position.z); root.add(pad.group); V.servicePads.push(pad.data); }
    } else {
      const blue = std('#1b3f94', { emissive: '#0e2358', emissiveIntensity: .6 }), white = std('#f3f3f0');
      face(blue, 4.6, 1.0, .3, .2, 0, 4.4); face(white, 4.6, .16, .32, .2, 0, 4.4); face(std('#2a5aff', { emissive: '#2a5aff', emissiveIntensity: 1.6 }), .5, .5, .5, .3, -2.9, 4.4); face(std('#ff2a2a', { emissive: '#ff2a2a', emissiveIntensity: 1.6 }), .5, .5, .5, .3, 2.9, 4.4);
      face(blue, 5.4, .3, 2.6, 1.5, 0, 3.5); const pole = box(.14, 7, .14, std('#bfc4c9'), ...at(1.2, 4.6, 3.5), g); const flag = box(.04, 1.0, 1.7, std('#1b3f94'), ...at(1.2, 4.6 + .9, 6.4), g); flag.rotation.y = yaw; void pole;
      for (const s of [-1, 1]) { const c = emergencyVehicle('patrol'); c.position.set(...at(8, s * 5, 0)); c.rotation.y = yaw + (s > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI; g.add(c); }
    }
  }
  return root;
}
