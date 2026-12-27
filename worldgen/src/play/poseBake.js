/* Pulido 79: poses de combate HORNEADAS en el VAT de la multitud (modulo THREE sin DOM; probado en Node con GLB sin texturas).
   Los GLB solo traen el ciclo de andar. Aqui se parte del esqueleto (Mixamo: Hips, Spine, RightArm, RightForeArm, RightHand...) y se fuerzan los huesos
   del brazo/torso/piernas hacia direcciones del mundo para fabricar clips extra, que se hornean como fotogramas mas en la misma textura:
     aim1 / aim2  16 fotogramas sincronizados con el andar (piernas del ciclo, brazos apuntando: pistola a dos manos / arma larga al hombro)
     swing        12 fotogramas, golpe de arma blanca con giro de torso     hit   6 fotogramas, sacudida al recibir un impacto
     die          18 fotogramas, flexion de rodillas, caida de espaldas y cuerpo tumbado (se queda en el ultimo)
   Ademas se guarda la TRAYECTORIA de la mano derecha y del antebrazo por fotograma (tambien para andar), para pegar el arma a la mano. */
import * as THREE from 'three';

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion();
const n3 = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
export const lerpDir = (a, b, s) => a.clone().lerp(b, s).normalize();
export const sm = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

export function findBones(scene) { const B = {}; scene.traverse((o) => { if (o.isBone) B[o.name] = o; }); return B; }
/* gira `b` (sin mover su origen) para que el eje hacia `child` apunte a dir (mundo) */
export function pointBone(b, child, dir) {
  b.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
  const cur = child.getWorldPosition(V2).sub(b.getWorldPosition(V1)).normalize(); Q1.setFromUnitVectors(cur, dir);
  const wq = b.getWorldQuaternion(Q2).premultiply(Q1), pq = b.parent.getWorldQuaternion(Q3); b.quaternion.copy(pq.invert().multiply(wq)); b.updateMatrixWorld(true);
}
/* gira el hueso (y sus hijos) un angulo alrededor de un eje del MUNDO */
export function spinBone(b, axis, ang) { b.updateWorldMatrix(true, false); const wq = b.getWorldQuaternion(Q2); Q1.setFromAxisAngle(axis, ang); wq.premultiply(Q1); const pq = b.parent.getWorldQuaternion(Q3); b.quaternion.copy(pq.invert().multiply(wq)); b.updateMatrixWorld(true); }
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0);
const armDir = (B, side) => { const a = B[side + 'Arm'], f = B[side + 'ForeArm'], h = B[side + 'Hand']; return { a: f.getWorldPosition(new THREE.Vector3()).sub(a.getWorldPosition(new THREE.Vector3())).normalize(), f: h.getWorldPosition(new THREE.Vector3()).sub(f.getWorldPosition(new THREE.Vector3())).normalize() }; };
function setArm(B, side, a, f) { pointBone(B[side + 'Arm'], B[side + 'ForeArm'], a.clone().normalize()); pointBone(B[side + 'ForeArm'], B[side + 'Hand'], f.clone().normalize()); }
/* el personaje mira a +z; su derecha es -x */
export const POSES = {
  aim1(B) { setArm(B, 'Right', n3(-.1, -.03, 1), n3(-.05, .02, 1)); setArm(B, 'Left', n3(.16, -.12, 1), n3(-.14, .01, 1)); spinBone(B.Spine, AY, -.12); },
  aim2(B) { setArm(B, 'Right', n3(-.3, -.35, .9), n3(-.12, .15, 1)); setArm(B, 'Left', n3(.35, -.15, 1), n3(-.38, .02, 1)); spinBone(B.Spine, AY, -.22); },
  swing(B, t, rest) { /* 0-.3 armar, .3-.6 golpear, .6-1 recuperar */
    const W = { a: n3(-.35, .85, -.2), f: n3(-.12, .9, .3) }, S = { a: n3(.1, -.4, .9), f: n3(.05, -.15, 1) };
    let a, f, tw; if (t < .3) { const s = sm(t / .3); a = lerpDir(rest.a, W.a, s); f = lerpDir(rest.f, W.f, s); tw = .55 * s; } else if (t < .6) { const s = sm((t - .3) / .3); a = lerpDir(W.a, S.a, s); f = lerpDir(W.f, S.f, s); tw = .55 - 1.0 * s; } else { const s = sm((t - .6) / .4); a = lerpDir(S.a, rest.a, s); f = lerpDir(S.f, rest.f, s); tw = -.45 * (1 - s); }
    spinBone(B.Spine, AY, tw); setArm(B, 'Right', a, f); setArm(B, 'Left', n3(.35, -.5, .4), n3(.2, -.3, .7)); },
  hit(B, t) { const k = Math.sin(Math.PI * Math.min(1, t * 1.15)); spinBone(B.Spine01, AX, -.3 * k); spinBone(B.Spine02, AX, -.2 * k); spinBone(B.Head, AX, .25 * k); },
  die(B, t) { const s = sm(t / .55), k = sm(t / .9); spinBone(B.Spine, AX, -.45 * s); spinBone(B.Spine02, AX, -.2 * s);
    spinBone(B.LeftUpLeg, AX, -.35 * s); spinBone(B.RightUpLeg, AX, -.25 * s); spinBone(B.LeftLeg, AX, .5 * s); spinBone(B.RightLeg, AX, .4 * s);
    setArm(B, 'Right', n3(-.9, -.15 * k, -.2 - .25 * k), n3(-.9, -.1, -.25)); setArm(B, 'Left', n3(.9, -.15 * k, -.2 - .25 * k), n3(.9, -.1, -.25)); },
};
/* Pulido 87: poses de INTERIOR (gente sentada, trabajando, rezando, durmiendo) horneadas como clips de 1 fotograma. Mismos huesos Mixamo. */
POSES.sit = (B) => { for (const sd of ['Left', 'Right']) { spinBone(B[sd + 'UpLeg'], AX, -1.42); spinBone(B[sd + 'Leg'], AX, 1.5); } setArm(B, 'Right', n3(-.12, -.9, .25), n3(-.05, -.5, .85)); setArm(B, 'Left', n3(.12, -.9, .25), n3(.05, -.5, .85)); };
POSES.work = (B) => { for (const sd of ['Left', 'Right']) { spinBone(B[sd + 'UpLeg'], AX, -1.42); spinBone(B[sd + 'Leg'], AX, 1.5); } spinBone(B.Spine, AX, .12); setArm(B, 'Right', n3(-.14, -.75, .55), n3(.04, -.12, 1)); setArm(B, 'Left', n3(.14, -.75, .55), n3(-.04, -.12, 1)); };
POSES.pray = (B) => { for (const sd of ['Left', 'Right']) { spinBone(B[sd + 'UpLeg'], AX, -.08); spinBone(B[sd + 'Leg'], AX, 2.75); } spinBone(B.Spine, AX, .3); setArm(B, 'Right', n3(-.1, -.6, .8), n3(.45, .2, 1)); setArm(B, 'Left', n3(.1, -.6, .8), n3(-.45, .2, 1)); };
POSES.sleep = (B) => { setArm(B, 'Right', n3(-.2, -1, 0), n3(-.12, -1, .08)); setArm(B, 'Left', n3(.2, -1, 0), n3(.12, -1, .08)); };
export const CLIPS_INT = [['sit', 1, false], ['work', 1, false], ['pray', 1, false], ['sleep', 1, false]];
export const CLIPS = [['aim1', 16, true], ['aim2', 16, true], ['swing', 12, false], ['hit', 6, false], ['die', 18, false]];

/* hornea los clips extra: devuelve { data (Float32Array RGBA con V*total fotogramas), clips: {name:{start,count,loop,sync,track}}, walkTrack } */
export function bakeExtra(gltf, mesh, walkClip, walkFrames, base, corrOn = false, list = CLIPS) {
  const B = findBones(gltf.scene); if (!B.RightHand || !B.Spine || !B.Hips) return null;
  const mixer = new THREE.AnimationMixer(gltf.scene); mixer.clipAction(walkClip).play(); const pos = mesh.geometry.attributes.position, V = pos.count, v3 = new THREE.Vector3();
  const total = list.reduce((a, c) => a + c[1], 0), data = new Float32Array(V * total * 4), clips = {}, minY = base.minY; let at = 0;
  const hand = () => { const h = B.RightHand.getWorldPosition(new THREE.Vector3()), f = B.RightForeArm.getWorldPosition(new THREE.Vector3()); const d = h.clone().sub(f).normalize(); return [h.x, h.y - minY, h.z, d.x, d.y, d.z]; };
  let hip0 = null; const hipRef = (() => { mixer.setTime(0); gltf.scene.updateMatrixWorld(true); return B.Hips.getWorldPosition(new THREE.Vector3()); })();
  /* AnimationMixer solo reescribe un hueso si su valor cambio entre llamadas, asi que las poses forzadas se quedarian pegadas: se guarda cada fotograma limpio del ciclo y se restaura a mano */
  const bones = []; gltf.scene.traverse((o) => { if (o.isBone) bones.push(o); }); const snap = [];
  for (let f = 0; f < walkFrames; f++) { mixer.setTime(f / walkFrames * walkClip.duration); gltf.scene.updateMatrixWorld(true); snap.push(bones.map((b) => [b.position.clone(), b.quaternion.clone(), b.scale.clone()])); }
  const walkAt = (t) => { const f = Math.round(t / walkClip.duration * walkFrames) % walkFrames; bones.forEach((b, i) => { b.position.copy(snap[f][i][0]); b.quaternion.copy(snap[f][i][1]); b.scale.copy(snap[f][i][2]); }); gltf.scene.updateMatrixWorld(true); };
  for (const [name, count, loop] of list) {
    const track = new Float32Array(count * 6); clips[name] = { start: walkFrames + at, count, loop, sync: name.startsWith('aim'), track };
    for (let f = 0; f < count; f++) {
      const t = count > 1 ? f / (count - 1) : 0; walkAt((name.startsWith('aim') ? f / count : 0) * walkClip.duration); const rest = armDir(B, 'Right'), hp = B.Hips.getWorldPosition(new THREE.Vector3()); if (f === 0) hip0 = hip0 || (name.startsWith('aim') ? hp.clone() : null); const dx = corrOn && name.startsWith('aim') && hip0 ? hp.x - hipRef.x : 0, dz = corrOn && name.startsWith('aim') && hip0 ? hp.z - hipRef.z : 0;
      POSES[name](B, name.startsWith('aim') ? 0 : t, rest); gltf.scene.updateMatrixWorld(true); mesh.skeleton.update(); { const hh = hand(); hh[0] -= dx; hh[2] -= dz; track.set(hh, f * 6); }
      let low = 1e9; const o0 = (at + f) * V * 4, P = []; for (let v = 0; v < V; v++) { v3.fromBufferAttribute(pos, v); mesh.applyBoneTransform(v, v3); v3.applyMatrix4(mesh.matrixWorld); P.push(v3.x - dx, v3.y, v3.z - dz); }
      if (name === 'die') { const th = -Math.PI / 2 * sm((t - .2) / .75), c = Math.cos(th), s = Math.sin(th), cy = minY, ys = []; for (let v = 0; v < V; v++) { const y = P[v * 3 + 1] - cy, z = P[v * 3 + 2]; const y2 = y * c - z * s, z2 = y * s + z * c; P[v * 3 + 1] = y2 + cy; P[v * 3 + 2] = z2; low = Math.min(low, y2 + cy); } const lift = Math.max(0, minY - low); for (let v = 0; v < V; v++) P[v * 3 + 1] += lift; }
      if (name === 'sit' || name === 'work') { const hy = B.Hips.getWorldPosition(new THREE.Vector3()).y, sc = 1.75 / (base.height || 1.75), sh = minY + .46 / sc - hy; for (let v = 0; v < V; v++) P[v * 3 + 1] += sh; }
      if (name === 'pray') { let lo = 1e9; for (let v = 0; v < V; v++) lo = Math.min(lo, P[v * 3 + 1]); for (let v = 0; v < V; v++) P[v * 3 + 1] += minY - lo; }
      if (name === 'sleep') { let lo = 1e9; for (let v = 0; v < V; v++) { const y = P[v * 3 + 1] - minY, z = P[v * 3 + 2]; P[v * 3 + 1] = z + minY; P[v * 3 + 2] = -y; lo = Math.min(lo, z + minY); } for (let v = 0; v < V; v++) P[v * 3 + 1] += minY - lo; }
      for (let v = 0; v < V; v++) { const o = o0 + v * 4; data[o] = P[v * 3]; data[o + 1] = P[v * 3 + 1]; data[o + 2] = P[v * 3 + 2]; }
    }
    at += count;
  }
  return { data, clips, total };
}
/* trayectoria de la mano derecha en el ciclo de andar (con la misma correccion de deriva que el VAT) */
export function trackWalk(gltf, mesh, clip, frames, mean, corr, minY) {
  const B = findBones(gltf.scene), mixer = new THREE.AnimationMixer(gltf.scene); mixer.clipAction(clip).play(); const tr = new Float32Array(frames * 6), h = new THREE.Vector3(), fa = new THREE.Vector3();
  for (let f = 0; f < frames; f++) { mixer.setTime(clip.duration * f / frames); gltf.scene.updateMatrixWorld(true); B.RightHand.getWorldPosition(h); B.RightForeArm.getWorldPosition(fa); const d = h.clone().sub(fa).normalize(), cx = corr ? mean[f][0] - mean[0][0] : 0, cz = corr ? mean[f][1] - mean[0][1] : 0; tr.set([h.x - cx, h.y - minY, h.z - cz, d.x, d.y, d.z], f * 6); }
  return tr;
}
