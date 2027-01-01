/* Pulido 95: viaje jugable entre ciudades del planeta (THREE). Orquesta la fisica de travelPhys.js: vehiculos procedurales, camara de persecucion,
   piloto automatico, baliza del destino y datos del HUD. Modos: walk | mech | car | boat | vtol. Estados: idle | drive | llegada. */
import * as THREE from 'three';
import { VEH, newState, step, makeEnv, findWater, rumboInicial, bearingTo, worldPos } from './travelPhys.js';

const V3 = THREE.Vector3, CAMS = ['trasera', 'lejana', 'cabina'];
const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, metalness: .2 }, o));
const box = (g, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
const cyl = (g, r, h, x, y, z, m, rz = true, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); if (rz) o.rotation.z = Math.PI / 2; o.castShadow = true; g.add(o); return o; };

/* modelos con la proa hacia -Z, suelo en y=0; `anim(dist, t, speed)` los anima */
export function buildVehicle(mode, color = 0x5a6a44) {
  const g = new THREE.Group(), body = mat(color), dark = mat(0x22262b, { roughness: .9 }), glass = mat(0x8fb7d8, { roughness: .2, metalness: .6 }), accent = mat(0xe0a33a); let anim = () => {};
  if (mode === 'walk') {
    const skin = mat(0xd9b08c), cloth = mat(0x4a5a6a); box(g, .5, .7, .28, 0, 1.15, 0, cloth); const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), skin); head.position.set(0, 1.62, 0); g.add(head);
    const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * .13, .8, 0); box(l, .17, .8, .2, 0, -.4, 0, mat(0x2f3844)); g.add(l); return l; }), arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * .33, 1.45, 0); box(a, .12, .6, .14, 0, -.28, 0, cloth); g.add(a); return a; });
    anim = (d, t, sp) => { const w = Math.sin(d * 1.9) * Math.min(1, sp / 3) * .8; legs[0].rotation.x = w; legs[1].rotation.x = -w; arms[0].rotation.x = -w * .8; arms[1].rotation.x = w * .8; };
  } else if (mode === 'car') {
    box(g, 2, .7, 4.6, 0, .75, 0, body); box(g, 1.75, .62, 2.3, 0, 1.4, .3, body); box(g, 1.6, .5, .05, 0, 1.42, -.86, glass); box(g, 1.7, .08, .5, 0, .95, -2.2, dark);
    for (const x of [-.9, .9]) for (const z of [-1.4, 1.5]) cyl(g, .38, .3, x, .38, z, dark).userData.wheel = true; for (const x of [-.7, .7]) box(g, .3, .15, .06, x, .85, -2.31, mat(0xfff3c0, { emissive: 0xfff3c0, emissiveIntensity: 1.4 }));
    anim = (d) => { g.children.forEach((c) => { if (c.userData.wheel) c.rotation.x = d / .38; }); };
  } else if (mode === 'mech') {
    const torso = new THREE.Group(); torso.position.y = 7.3; g.add(torso); box(torso, 4, 3, 3.2, 0, 0, 0, body); box(torso, 2, 1.2, 1.4, 0, .6, -1.9, mat(0x2a3440, { emissive: 0x16324a, emissiveIntensity: .8 })); box(torso, 1.6, 1.3, 1.8, 0, 2, .3, body);
    for (const s of [-1, 1]) { box(torso, 1.1, 2.6, 1.3, s * 2.7, -.2, -.2, dark); box(torso, .7, .7, 3.2, s * 2.7, -1.1, -1.6, accent); }
    const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 1.3, 5.6, 0); box(l, 1.3, 3, 1.5, 0, -1.4, 0, body); const k = new THREE.Group(); k.position.set(0, -3, 0); box(k, 1.1, 3, 1.3, 0, -1.4, .3, dark); box(k, 1.7, .6, 2.6, 0, -3, -.5, dark); l.add(k); l.userData.k = k; g.add(l); return l; });
    anim = (d, t, sp) => { const w = Math.sin(d * .42) * Math.min(1, sp / 6) * .7; legs[0].rotation.x = w; legs[1].rotation.x = -w; legs[0].userData.k.rotation.x = Math.max(0, -w) * .9; legs[1].userData.k.rotation.x = Math.max(0, w) * .9; torso.position.y = 7.3 + Math.abs(Math.sin(d * .42)) * .25 * Math.min(1, sp / 6); torso.rotation.z = Math.sin(d * .42) * .03; };
  } else if (mode === 'boat') {
    box(g, 3, 1.3, 7, 0, .65, 1, body); const bow = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 4), body); bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, .5); bow.position.set(0, .65, -4); bow.castShadow = true; g.add(bow);
    box(g, 2.2, 1.5, 2.6, 0, 2, 1.6, mat(0xdfe4ea)); box(g, 2, .5, .05, 0, 2.3, .28, glass); box(g, .2, 2.5, .2, 0, 3.6, 2, dark); box(g, 3, .12, 7, 0, 1.33, 1, accent);
    anim = (d, t) => { g.userData.bob = Math.sin(t * 1.6) * .25; };
  } else { /* vtol */
    box(g, 2.6, 2.4, 9, 0, 1.6, 0, body); box(g, 2, 1, 2.6, 0, 2.2, -3.6, glass); box(g, 14, .28, 2.4, 0, 2.1, .5, dark); box(g, .3, 2.4, 1.6, 0, 3, 4, body); box(g, 4, .2, 1.2, 0, 3.6, 4.2, dark);
    const rot = [-1, 1].map((s) => { const n = new THREE.Group(); n.position.set(s * 6.6, 2.5, .5); cyl(n, .7, 2.4, 0, 0, 0, dark, false); const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), new THREE.MeshBasicMaterial({ color: 0xcfd8e0, transparent: true, opacity: .22, side: THREE.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.y = 1.3; n.add(disc); const bl = box(n, 6.4, .06, .35, 0, 1.3, 0, dark); n.userData.bl = bl; g.add(n); return n; });
    anim = (d, t) => { rot.forEach((n) => { n.userData.bl.rotation.y = t * 40; }); };
  }
  g.userData.anim = anim; return g;
}

export class TravelSession {
  constructor(pv) {
    this.pv = pv; this.state = 'idle'; this.group = new THREE.Group(); this.group.visible = false; pv.scene.add(this.group); this.veh = null; this.hud = { state: 'idle' }; this.camIdx = 0; this.auto = false; this.t = 0; this.msg = ''; this.msgT = 0; this.onDone = null;
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 2600, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc04a, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); this.beacon.frustumCulled = false; this.beacon.visible = false; this.group.add(this.beacon); this.camPos = new V3(); this._m = new THREE.Matrix4();
  }
  get active() { return this.state !== 'idle'; }
  dispose() { this.stop(true); this.pv.scene.remove(this.group); }
  say(m) { this.msg = m; this.msgT = 4; }
  /* {mode, from:id, to:id, color}: devuelve false si no hay sitio donde empezar (p. ej. un barco sin agua cerca) */
  start({ mode, from, to, color }) {
    const pv = this.pv, list = pv.model.settle.list, A = list.find((s) => s.id === from), B = list.find((s) => s.id === to); if (!A || !B || !VEH[mode]) return false;
    if (pv.landing && pv.landing.active) pv.landing.abort(true); this.stop(true);
    const env = this.env || (this.env = makeEnv(pv.model)), spec = VEH[mode], R = pv.R; let dir = A.dir.slice();
    if (spec.water) { const w = findWater(env, dir, 7000, 2.5, 100); if (!w) return false; dir = w.dir; }
    else { /* fuera del casco: 260 m hacia el destino (fuera de edificios del pueblo) */ const f0 = rumboInicial(dir, B.dir), a = 260 / R, c = Math.cos(a), s = Math.sin(a); dir = [dir[0] * c + f0[0] * s, dir[1] * c + f0[1] * s, dir[2] * c + f0[2] * s]; }
    let fwd = rumboInicial(dir, B.dir); if (spec.water) { const sea = rumboInicial(dir, A.dir); const back = [-sea[0], -sea[1], -sea[2]]; /* proa mar adentro (lejos del muelle) si el destino queda por tierra */ const tgt = B.dir, dd = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (dd(rumboInicial(dir, tgt), back) < 0 && dd(A.dir, dir) < .99999999) fwd = back; } this.st = newState(mode, dir, fwd, env); this.A = A; this.B = B; this.spec = spec; this.mode = mode; this.arc0 = Math.acos(Math.max(-1, Math.min(1, A.dir[0] * B.dir[0] + A.dir[1] * B.dir[1] + A.dir[2] * B.dir[2])));
    if (this.veh) this.group.remove(this.veh); this.veh = buildVehicle(mode, color); this.group.add(this.veh); this.group.visible = true; this.beacon.visible = true;
    this.arriveR = spec.water ? 1800 : Math.max(420, (B.r1 || 300) * .7); this.state = 'drive'; this.t = 0; this.auto = false; this.camIdx = 0; this.smoothQ = null; this.pitchS = 0; this.rollS = 0; this.say('W/S acelerar · A/D girar · Mayús turbo · B piloto automático · C cámara · Esc abortar' + (spec.fly ? ' · Espacio/X altura' : '')); pv.mode = 'travel'; this.place(0); return true;
  }
  stop(silent) { if (this.state === 'idle') return; this.state = 'idle'; this.group.visible = false; this.beacon.visible = false; this.hud = { state: 'idle' }; if (!silent && this.pv.mode === 'travel') this.pv.camMode('orbit', true); }
  abort() { if (!this.active) return; const cb = this.onDone; this.stop(); cb && cb({ ok: false }); }
  onKey(code) { if (!this.active) return false; if (code === 'KeyC') { this.camIdx = (this.camIdx + 1) % 3; return true; } if (code === 'KeyB') { this.auto = !this.auto; this.say(this.auto ? 'Piloto automático' : 'Control manual'); return true; } if (code === 'Escape') { this.abort(); return true; } return false; }
  /* mueve el grupo del vehiculo y orienta el modelo; devuelve la posicion mundial */
  place(dt) {
    const pv = this.pv, st = this.st, R = pv.R, wp = worldPos(st, R), up = new V3(...st.dir), fwd = new V3(...st.fwd), right = new V3().crossVectors(fwd, up).normalize();
    this.pitchS += (Math.atan(st.slopeNow || 0) * (this.spec.fly ? 0 : 1) + (this.spec.fly ? -st.speed / (this.spec.v * 3) * .35 : 0) - this.pitchS) * Math.min(1, dt * 5); this.rollS += ((this.spec.fly ? -st.yaw * .45 : -st.yaw * Math.min(1, st.speed / this.spec.v) * .25) - this.rollS) * Math.min(1, dt * 4);
    const bob = this.veh.userData.bob || 0, u2 = up.clone(), f2 = fwd.clone().applyAxisAngle(right, this.pitchS); u2.applyAxisAngle(right, this.pitchS); u2.applyAxisAngle(f2, this.rollS); const r2 = new V3().crossVectors(f2, u2).normalize();
    this.veh.quaternion.setFromRotationMatrix(this._m.makeBasis(r2, u2, f2.clone().negate())); this.wp = new V3(...wp); this.upv = up; this.fwdv = fwd; this.bobv = bob; this.veh.userData.anim(st.dist, this.t, Math.abs(st.speed));
    this.veh.position.set(0, 0, 0); return this.wp;
  }
  stepCamera(dt) {
    const pv = this.pv, R = pv.R; dt = Math.min(dt, .1); if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) this.msg = ''; } const K = pv.keys, st = this.st, spec = this.spec, env = this.env; this.t += dt;
    if (this.state === 'drive') {
      let thr = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), steer = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), up = (K.Space ? 1 : 0) - (K.KeyX || K.ControlLeft ? 1 : 0); const boost = !!(K.ShiftLeft || K.ShiftRight), manual = thr || steer;
      if (manual && this.auto) { this.auto = false; this.say('Control manual'); }
      const br = bearingTo(st.dir, st.fwd, this.B.dir); if (this.auto) { steer = Math.max(-1, Math.min(1, br.ang * 2.2)); thr = Math.abs(br.ang) > 1.2 ? .35 : 1; if (spec.fly) { const want = 140; up = Math.max(-1, Math.min(1, (want - st.alt) / 60)); } }
      const n = Math.max(1, Math.ceil(dt / .03)); for (let i = 0; i < n; i++) step(st, { thr, steer, up, boost }, dt / n, env);
      this.blocked = st.blocked; if (st.blocked && this.msgT <= 0) this.say(st.blocked === 'agua' ? 'Agua demasiado profunda: busca otro paso' : st.blocked === 'pendiente' ? 'Pendiente demasiado fuerte' : 'Aguas poco profundas'); 
      const arc = br.arc * R; if (arc < this.arriveR && (!spec.fly || st.alt < 400)) { this.state = 'llegada'; this.tArr = 0; st.speed = 0; this.say('Has llegado a ' + this.B.name); }
      this.hudUpdate(br, arc, boost);
    } else if (this.state === 'llegada') { this.tArr += dt; st.speed *= Math.max(0, 1 - dt * 2); if (this.tArr > 2.2 && !this.fired) { this.fired = true; const res = { ok: true, km: this.arc0 * R / 1000, mode: this.mode }, cb = this.onDone; setTimeout(() => { this.fired = false; cb && cb(res); }, 0); } this.hud.state = 'llegada'; }
    const wp = this.place(dt); this.camera(dt, wp);
  }
  camera(dt, wp) {
    const pv = this.pv, R = pv.R, up = this.upv, fwd = this.fwdv, size = this.spec.size, right = new V3().crossVectors(fwd, up).normalize(), ci = this.camIdx; let back, high, aim;
    if (ci === 0) { back = size * 2.6 + 5; high = size * .95 + 2.2; aim = size * .5; } else if (ci === 1) { back = size * 5.5 + 16; high = size * 2.6 + 7; aim = size * .4; } else { back = -size * .05; high = size * (this.mode === 'walk' ? .9 : this.mode === 'mech' ? .85 : .42) + .9; aim = 0; }
    const sp = Math.abs(this.st.speed) / this.spec.v, lag = ci === 2 ? 1 : 1 - Math.exp(-dt * (6 - sp * 2)), target = this.wp.clone().addScaledVector(fwd, -back).addScaledVector(up, high + (this.bobv || 0));
    if (!this.camInit || this.camPos.distanceTo(target) > 300) { this.camPos.copy(target); this.camInit = true; } else this.camPos.lerp(target, lag);
    /* la camara no baja del suelo */
    const cu = this.camPos.clone().normalize(), g = pv.groundAt(cu), ln = this.camPos.length(), minR = R + g + 1.2; if (ln < minR) this.camPos.multiplyScalar(minR / ln);
    const look = this.wp.clone().addScaledVector(fwd, ci === 2 ? size * 30 : size * 1.5).addScaledVector(up, aim), dirv = look.sub(this.camPos).normalize(), up2 = this.camPos.clone().normalize();
    pv.pos.copy(this.camPos); const r2 = new V3().crossVectors(dirv, up2).normalize(), cu2 = new V3().crossVectors(r2, dirv).normalize(); pv.cam.quaternion.setFromRotationMatrix(this._m.makeBasis(r2, cu2, dirv.clone().negate())); pv.cam.position.set(0, 0, 0);
    pv.fwd.copy(dirv).addScaledVector(up2, -dirv.dot(up2)).normalize(); pv.pitch = Math.asin(Math.max(-1, Math.min(1, dirv.dot(up2)))); pv.alt = this.camPos.length() - R - g; pv.ground = g;
    this.veh.visible = ci !== 2 || this.mode === 'vtol'; this.veh.position.copy(this.wp).sub(pv.pos);
    const bp = new V3(...this.B.dir).multiplyScalar(R + (this.B.hc || 0) + 1300); this.beacon.position.copy(bp).sub(pv.pos); this.beacon.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(...this.B.dir)); this.beacon.visible = this.state === 'drive';
    this.group.position.set(0, 0, 0);
  }
  hudUpdate(br, arc, boost) {
    const st = this.st, total = this.arc0 * this.pv.R; this.hud = { state: this.state, mode: this.mode, label: this.spec.label, kmh: Math.round(Math.abs(st.speed) * 3.6), kmLeft: arc / 1000, progress: Math.max(0, Math.min(1, 1 - arc / Math.max(1, total))), angDeg: br.ang * 180 / Math.PI, alt: this.spec.fly ? st.alt : null, auto: this.auto, cam: CAMS[this.camIdx], boost, road: st.onRoad, msg: this.msg, to: this.B.name, from: this.A.name, blocked: st.blocked };
  }
}
