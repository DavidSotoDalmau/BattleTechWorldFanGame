/* Pulido 73: BattleMech procedural (~11 m). Patas bipedas con rodilla y pie, torso giratorio con cabina, dos brazos con laser y un lanzamisiles en el hombro.
   Morro +z, pies en y=0. pose(st, aimPitch, dt) anima la marcha (st.phase) y el giro del torso respecto a las patas; muzzle(i) da la boca de cada arma en el mundo. */
import * as THREE from 'three';

export function buildMech(accent = '#c9a227') {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#6f7a86', roughness: .55, metalness: .55 }), dark = new THREE.MeshStandardMaterial({ color: '#2a2e35', roughness: .6, metalness: .5 }), acc = new THREE.MeshStandardMaterial({ color: accent, roughness: .5, metalness: .35 }),
    glass = new THREE.MeshStandardMaterial({ color: '#16303f', roughness: .1, metalness: .8, emissive: '#0b2330' });
  const box = (w, h, d, mat, x, y, z, par) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  const cyl = (r, h, mat, x, y, z, par, rx = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; par.add(m); return m; };
  const pelvis = new THREE.Group(); pelvis.position.y = 5.6; g.add(pelvis); box(3.6, 1.5, 2.6, steel, 0, .1, 0, pelvis); box(2.2, .8, 2.9, dark, 0, -.5, 0, pelvis);
  const legs = [];
  for (const sx of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(sx * 1.75, -.4, 0); pelvis.add(hip); cyl(.62, 1.3, dark, 0, 0, 0, hip, Math.PI / 2).rotation.z = Math.PI / 2;
    box(1.15, 2.9, 1.5, steel, 0, -1.5, 0, hip); box(1.25, 1.1, 1.6, acc, 0, -.7, .05, hip);
    const knee = new THREE.Group(); knee.position.y = -3; hip.add(knee); cyl(.5, 1.2, dark, 0, 0, 0, knee).rotation.z = Math.PI / 2; box(1.0, 2.9, 1.2, steel, 0, -1.45, -.15, knee); box(1.1, .5, .9, dark, 0, -2.3, .55, knee);
    const foot = new THREE.Group(); foot.position.y = -2.95; knee.add(foot); box(1.9, .55, 3.0, dark, 0, .27, .55, foot); box(1.4, .25, 1.0, steel, 0, .6, 1.4, foot);
    legs.push({ hip, knee, foot }); }
  const torso = new THREE.Group(); torso.position.y = .75; pelvis.add(torso);
  box(4.8, 3.0, 3.6, steel, 0, 1.6, 0, torso); box(5.2, 1.1, 2.2, acc, 0, 2.6, .5, torso); box(3.2, 1.6, .6, dark, 0, 1.2, 1.85, torso); box(3.6, 1.0, 3.9, dark, 0, -.1, 0, torso);
  const head = box(1.7, 1.15, 1.8, steel, 0, 3.55, 1.0, torso); box(1.5, .62, .12, glass, 0, 3.62, 1.93, torso); box(1.0, .2, 1.1, acc, 0, 4.2, 1.0, torso);
  const arms = [];
  for (const sx of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(sx * 3.15, 2.4, .2); torso.add(sh); box(1.5, 1.5, 1.7, acc, 0, 0, 0, sh); box(1.0, 2.2, 1.1, steel, 0, -1.4, 0, sh); box(1.3, .6, 1.3, dark, 0, -2.6, 0, sh);
    const gun = new THREE.Group(); gun.position.set(0, -2.7, .2); sh.add(gun); box(1.1, 1.1, 2.4, dark, 0, 0, 1.0, gun); cyl(.28, 3.4, steel, 0, -.1, 2.6, gun, Math.PI / 2); cyl(.36, .5, acc, 0, -.1, 4.2, gun, Math.PI / 2); const tip = new THREE.Object3D(); tip.position.set(0, -.1, 4.5); gun.add(tip);
    arms.push({ sh, gun, tip, sx }); }
  /* lanzamisiles sobre el hombro izquierdo */
  const pod = new THREE.Group(); pod.position.set(-3.2, 4.0, .3); torso.add(pod); box(1.9, 1.5, 2.3, dark, 0, 0, 0, pod); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const t = cyl(.26, .3, steel, -.6 + c * .6, -.3 + r * .65, 1.17, pod, Math.PI / 2); t.material = dark; }
  const podTip = new THREE.Object3D(); podTip.position.set(0, 0, 1.4); pod.add(podTip);
  /* antena */ cyl(.05, 2.4, dark, 1.9, 5.4, -.8, torso);
  const _v = new THREE.Vector3(), ud = { jets: 0 };
  /* llamas de los jets */
  const flames = []; for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(.55, 3, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9a3a', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); f.position.set(sx * 1.6, -2.4, -1.5); f.rotation.x = Math.PI; f.visible = false; pelvis.add(f); flames.push(f); }
  return { group: g, muzzles: [arms[0].tip, arms[1].tip, podTip], head,
    /* st: {hd, torso, phase, v, onGround}; aimPitch: cabeceo del apuntado (+ arriba) */
    pose(st, aimPitch = 0, jet = false, t = 0) { const ph = st.phase, A = Math.min(.55, .1 + Math.abs(st.v) * .035), sp = Math.min(1, Math.abs(st.v) / 6);
      g.rotation.y = st.hd; pelvis.position.y = 5.6 + (st.onGround ? Math.abs(Math.cos(ph)) * .35 * sp : 0); torso.rotation.y = Math.atan2(Math.sin(st.torso - st.hd), Math.cos(st.torso - st.hd)); torso.rotation.z = Math.sin(ph) * .035 * sp; pelvis.rotation.y = Math.sin(ph) * .08 * sp;
      legs.forEach((L, i) => { const p = ph + i * Math.PI, up = -A * Math.sin(p) * sp, kn = st.onGround ? (.15 + .95 * Math.max(0, Math.cos(p))) * sp * A * 2 : .5; L.hip.rotation.x = st.onGround ? up : -.35 + i * .25; L.knee.rotation.x = st.onGround ? kn : .7; L.foot.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x); });
      arms.forEach((a, i) => { a.sh.rotation.x = -aimPitch * .85 * .5 + Math.sin(ph + (i ? 0 : Math.PI)) * .08 * sp; a.gun.rotation.x = -aimPitch * .5; });
      flames.forEach((f, i) => { f.visible = jet; if (jet) { f.scale.set(1, .7 + .5 * Math.sin(t * 60 + i), 1); } }); },
    muzzle(i, out = _v.clone()) { this.muzzles[i].getWorldPosition(out); return out; } };
}
