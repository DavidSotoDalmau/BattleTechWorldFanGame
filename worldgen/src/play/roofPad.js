/* Pulido 76: helipuerto de azotea (plataforma H con balizas y haz ambar + caseta de escalera con puerta verde).
   makeRoofPad(b) -> { group, data }; group va en el sistema del mundo (posicion/rotacion del edificio), data lo usan roofAt/roofPush/roofDoorNear de Play.
   Lo comparten Play (edificios altos de techo plano) y los hospitales (services). */
import * as THREE from 'three';
import { buildParts } from '../buildingGeo.js';
const MAT = (() => { let m = null; return () => m || (m = { disc: new THREE.MeshStandardMaterial({ color: '#2f343b', roughness: .85 }), amber: new THREE.MeshBasicMaterial({ color: '#e0a33a' }), lamp: new THREE.MeshBasicMaterial({ color: '#ff5a3a' }), hut: new THREE.MeshStandardMaterial({ color: '#8d9096', roughness: .9 }), door: new THREE.MeshStandardMaterial({ color: '#2d4a3a', roughness: .6 }), ok: new THREE.MeshBasicMaterial({ color: '#7dff9a' }), beam: new THREE.MeshBasicMaterial({ color: '#e0a33a', transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }) }); })();
/* Pulido 86: rectangulo REAL de la azotea (local al edificio): las torres con zocalo/retranqueo o gemelas no llenan su huella, y la caseta
   (esquina de la huella) quedaba volando. Se toma la mayor pieza cuya cima llega a la altura del edificio. null si no se puede medir. */
/* area de caras horizontales a menos de 70 cm de la cima (parapetos) de la pieza */
function flatTop(g, ymax) {
  const P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count; let A = 0; const v = [0, 0, 0].map(() => [0, 0, 0]);
  for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) { const j = ix ? ix.getX(i + k) : i + k; v[k][0] = P.getX(j); v[k][1] = P.getY(j); v[k][2] = P.getZ(j); }
    if (v[0][1] < ymax - .7 || v[1][1] < ymax - .7 || v[2][1] < ymax - .7) continue; A += Math.abs((v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) - (v[2][0] - v[0][0]) * (v[1][2] - v[0][2])) / 2; }
  return A;
}
export function roofRect(b, F) {
  if (!F) return null; let parts; try { parts = buildParts(b, F.palette, F); } catch (e) { return null; } const h = b.dimensions.height; let best = null;
  for (const p of parts) { const g = p.geo; if (!g || !g.attributes || !g.attributes.position) continue; g.computeBoundingBox(); const bb = g.boundingBox; if (bb.max.y < h - 1.6 || bb.max.y > h + 1.2) continue;
    const W = bb.max.x - bb.min.x, D = bb.max.z - bb.min.z, A = W * D; if (W < 6 || D < 6) continue; if (flatTop(g, bb.max.y) < .45 * A) continue; /* Pulido 90: cubiertas curvas (hangares) o inclinadas: la caseta flotaba */ if (!best || A > best.A) best = { A, x: (bb.max.x + bb.min.x) / 2, z: (bb.max.z + bb.min.z) / 2, W, D }; }
  return best;
}
/* azotea apta para helipuerto: se midio y mide >= 13 m por lado */
export function roofOk(b, F) { const r = roofRect(b, F); return !!r && Math.min(r.W, r.D) >= 13; }
export function makeRoofPad(b, opt = {}) {
  const M = MAT(), top = b.position.y + b.dimensions.height, g = new THREE.Group(); const RR = roofRect(b, opt.F), cosr = Math.cos(b.rotation), sinr = Math.sin(b.rotation), rx = RR ? RR.x : 0, rz = RR ? RR.z : 0, RW = RR ? RR.W : b.dimensions.width, RD = RR ? RR.D : b.dimensions.depth, sc = Math.min(1, Math.max(.45, (Math.min(RW, RD) - 2.6) / 16.8));
  g.position.set(b.position.x + rx * cosr + rz * sinr, top, b.position.z - rx * sinr + rz * cosr); g.rotation.y = b.rotation;
  const pg = new THREE.Group(); pg.scale.set(sc, 1, sc); g.add(pg); const slab = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 8.4, .3, 40), M.disc); slab.position.y = .15; pg.add(slab);
  const ring = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.4, 40), opt.red ? new THREE.MeshBasicMaterial({ color: '#d63a3a' }) : M.amber); ring.rotation.x = -Math.PI / 2; ring.position.y = .32; pg.add(ring);
  for (const [bx, bz, w2, d2] of [[-1.7, 0, .7, 5], [1.7, 0, .7, 5], [0, 0, 3.4, .7]]) { const h = new THREE.Mesh(new THREE.PlaneGeometry(w2, d2), M.amber); h.rotation.x = -Math.PI / 2; h.position.set(bx, .33, bz); pg.add(h); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, l = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), M.lamp); l.position.set(Math.cos(a) * 8, .45, Math.sin(a) * 8); pg.add(l); }
  /* caseta de escalera en una esquina: la puerta mira al helipuerto; E la abre y entras por la ultima planta */
  const dir = -1, bx0 = RW / 2 - 1.9, bz0 = RD / 2 - 1.7;
  const hut = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 2.6), M.hut); hut.position.set(bx0, 1.3, bz0); g.add(hut);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2), M.door); door.position.set(bx0 + dir * 1.51, 1.05, bz0); door.rotation.y = dir * Math.PI / 2; g.add(door);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), M.ok); lamp.position.set(bx0 + dir * 1.55, 2.25, bz0); g.add(lamp);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 3.2, 60, 16, 1, true), M.beam); beam.position.y = 30; g.add(beam);
  const data = { id: b.id, x: g.position.x, z: g.position.z, top, c: Math.cos(b.rotation), s: Math.sin(b.rotation), hw: RW / 2 - 1, hd: RD / 2 - 1, padR: 8.2 * sc, hut: { x: bx0, z: bz0, hx: 1.5, hz: 1.3 }, door: { x: bx0 + dir * 3.1, z: bz0 } };
  return { group: g, data };
}
