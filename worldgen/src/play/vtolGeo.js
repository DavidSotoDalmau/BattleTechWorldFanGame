/* Pulido 73: VTOL procedural (convertiplano de dos ventiladores). Morro en +z, patines en y=0. update(dt, st) inclina las gondolas (st.fan: 0 estacionario, 1 crucero) y gira las palas. */
import * as THREE from 'three';

export function buildVtol(accent = '#e0a33a') {
  const g = new THREE.Group(), grey = new THREE.MeshStandardMaterial({ color: '#59616b', roughness: .55, metalness: .45 }), dark = new THREE.MeshStandardMaterial({ color: '#2c3138', roughness: .6, metalness: .35 }),
    glass = new THREE.MeshStandardMaterial({ color: '#0e1b27', roughness: .08, metalness: .8 }), acc = new THREE.MeshStandardMaterial({ color: accent, roughness: .5, metalness: .2 });
  const add = (geo, mat, x, y, z, parent = g, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m; };
  const fus = add(new THREE.CapsuleGeometry(1.1, 6.2, 6, 14), grey, 0, 2.15, 0); fus.rotation.x = Math.PI / 2; fus.scale.set(.95, 1, .88);
  add(new THREE.SphereGeometry(1, 14, 10), glass, 0, 2.55, 3.2, g, 1.02, .82, 1.45); /* cabina */
  add(new THREE.BoxGeometry(.5, .5, 2.3), dark, 0, 2.6, -4.6); /* cola */
  const tail = add(new THREE.BoxGeometry(.7, .6, 3.4), grey, 0, 2.7, -5.2); tail.rotation.x = -.06;
  for (const sx of [-1, 1]) { const fin = add(new THREE.BoxGeometry(.14, 2.1, 1.7), grey, sx * 1.35, 3.5, -6.4); fin.rotation.z = sx * -.12; add(new THREE.BoxGeometry(.16, .5, 1.1), acc, sx * 1.4, 4.1, -6.5).rotation.z = sx * -.12; }
  add(new THREE.BoxGeometry(3.6, .14, 1.2), grey, 0, 2.9, -6.3); /* estabilizador */
  add(new THREE.BoxGeometry(11.4, .28, 2.3), grey, 0, 2.55, .5); /* ala */
  add(new THREE.BoxGeometry(3.4, .3, .5), acc, 0, 2.7, 1.3); /* franja */
  for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(.12, .12, 1.2), new THREE.MeshBasicMaterial({ color: sx > 0 ? '#ff2a2a' : '#34ff7a' }), sx * 5.7, 2.7, .5); }
  /* tren: dos patines */
  for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(.18, .14, 5.2), dark, sx * 1.15, .1, .4); for (const z of [-1.4, 2]) { const st = add(new THREE.BoxGeometry(.12, 1.5, .12), dark, sx * 1.1, .85, z); st.rotation.z = sx * .12; } }
  /* gondolas basculantes con ventilador */
  const nac = [], fans = []; const bladeGeo = new THREE.BoxGeometry(.13, 1.5, .035), discGeo = new THREE.CircleGeometry(1.55, 28), discMat = new THREE.MeshBasicMaterial({ color: '#cfe0ee', transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false });
  for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 5.6, 2.7, .5); g.add(piv); nac.push(piv);
    const body = add(new THREE.CylinderGeometry(.62, .72, 2.6, 14), dark, 0, 0, 0, piv); body.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(1.62, .09, 6, 30), grey, 0, 0, 1.35, piv);
    const rot = new THREE.Group(); rot.position.z = 1.35; piv.add(rot); fans.push(rot); for (let i = 0; i < 5; i++) { const b = add(bladeGeo, dark, 0, 0, 0, rot); b.position.set(0, 0, 0); const pv = new THREE.Group(); pv.rotation.z = i / 5 * Math.PI * 2; rot.add(pv); pv.add(b); b.position.y = .85; b.rotation.y = .35; }
    const disc = new THREE.Mesh(discGeo, discMat); disc.position.z = 1.35; piv.add(disc); fans.push(null); piv.userData.disc = disc; }
  g.userData.spin = 0;
  return { group: g, update(dt, st, engine = 1) { const spin = g.userData.spin += dt * (14 + 70 * engine), tilt = -(1 - st.fan) * Math.PI / 2; nac.forEach((n, i) => { n.rotation.x = tilt; n.userData.disc.material.opacity = .06 + .1 * engine; }); fans.filter(Boolean).forEach((r, i) => { r.rotation.z = spin * (i ? -1 : 1) % (Math.PI * 2); }); } };
}
