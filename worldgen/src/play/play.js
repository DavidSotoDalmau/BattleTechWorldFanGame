/* Trozo jugable (Pulido 73): jugador en tercera persona + coches conducibles sobre una ciudad generada, dentro de un cuadrado de 300x300 m.
   Se engancha al Viewer (render, mundo, colisiones con edificios, trafico); la fisica esta en physics.js (pura, con tests). Solo PC. */
import * as THREE from 'three';
import { carStep, walkStep, clampSlice, chaseCam, easeYaw, WALK, vtolStep, VTOL } from './physics.js';
import { buildVtol } from './vtolGeo.js';
import { buildCrowd } from '../crowd.js';
import { loadCarVariants, carMaterial } from '../carsGlb.js';

export const SLICE_HALF = 150;

export class Play {
  constructor(viewer, { people, cars, carMeta, faction = 'marik', person = 'hiker' }) {
    this.v = viewer; this.people = people; this.cars = cars; this.carMeta = carMeta; this.faction = faction; this.person = person; this.active = false;
    this.p = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, hd: 0, onGround: true }; this.veh = null; this.vehicles = []; this.item = null;
    this.camYaw = 0; this.camPitch = -.25; this.msg = ''; this.msgT = 0; this.hud = null;
    this._key = (e) => { if (!this.active || e.repeat) return; if (e.code === 'KeyE') this.interact(); if (e.code === 'KeyR') this.respawn(); }; addEventListener('keydown', this._key);
  }
  async init() {
    const v = this.v, w = v.world, s = w.spawns.player; this.cx = s.x; this.cz = s.z; const ground = (x, z) => w.terrain.heightAt(x, z); this.ground = ground;
    /* persona: un modelo GLB riggeado con la animacion de caminar horneada (misma maquinaria que la multitud) */
    this.item = { x: s.x, z: s.z, hd: 0, mode: 'wait', sp: 0, yo: 0, dy: 0 }; const grp = new THREE.Group(); v.scene.add(grp); this.grp = grp;
    try { this.crowd = await buildCrowd(v, [this.item], grp, this.people, this.faction, { only: this.person }); } catch (e) { console.warn('play: persona', e); }
    if (!this.crowd) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.3, 1.1, 4, 8), new THREE.MeshStandardMaterial({ color: '#d9a441' })); m.position.y = .85; this.fallback = new THREE.Group(); this.fallback.add(m); grp.add(this.fallback); }
    /* coches */
    const V = await loadCarVariants(this.cars, this.carMeta); const list = Object.values(V).flat(); this.carList = list;
    list.forEach((c, i) => { const mesh = new THREE.Mesh(c.geo, carMaterial(c.map)); mesh.castShadow = true; mesh.receiveShadow = false; grp.add(mesh);
      const a = (i / list.length) * Math.PI * 2 + .6, d = 9 + (i % 2) * 5; let x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; const q = { x, y: ground(x, z), z }; v.collide(q, 2.6); x = q.x; z = q.z;
      this.vehicles.push({ id: c.id, L: c.L, mesh, st: { x, z, hd: a + Math.PI / 2, v: 0, steer: 0 }, y: ground(x, z), pitch: 0, roll: 0 }); });
    this.vehicles.forEach((c) => this.placeVeh(c, 0));
    this.buildVtolPad(); this.respawn(); this.border(); this.makeHud();
  }
  /* helipuerto con el VTOL: busca un solar plano y libre cerca del inicio */
  buildVtolPad() { const v = this.v, w = v.world, s = w.spawns.player; let site = null;
    for (let r = 14; r <= 90 && !site; r += 8) for (let a = 0; a < 16 && !site; a++) { const x = s.x + Math.cos(a * .393) * r, z = s.z + Math.sin(a * .393) * r, q = { x, y: this.ground(x, z), z }; v.collide(q, 9); if (q.x === x && q.z === z && w.terrain.slopeAt(x, z) < .06 && Math.abs(x - this.cx) < SLICE_HALF - 20 && Math.abs(z - this.cz) < SLICE_HALF - 20) site = { x, z }; }
    site = site || { x: s.x + 20, z: s.z }; const y = this.ground(site.x, site.z), pad = new THREE.Group(); pad.position.set(site.x, y + .06, site.z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(8, 40), new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: .9 })); disc.rotation.x = -Math.PI / 2; pad.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.6, 7.2, 40), new THREE.MeshBasicMaterial({ color: '#e0a33a' })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; pad.add(ring);
    for (const [bx, bz, w2, d2] of [[-1.6, 0, .6, 4.4], [1.6, 0, .6, 4.4], [0, 0, 3.2, .6]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w2, d2), new THREE.MeshBasicMaterial({ color: '#e0a33a' })); b.rotation.x = -Math.PI / 2; b.position.set(bx, .03, bz); pad.add(b); }
    this.grp.add(pad); const geo = buildVtol(), hd = Math.atan2(this.cx - site.x, this.cz - site.z); this.grp.add(geo.group);
    this.vtol = { id: 'VTOL', kind: 'vtol', geo, home: { x: site.x, z: site.z, hd }, st: { x: site.x, y: y + VTOL.clear, z: site.z, hd, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, fan: 0, onGround: true, speed: 0 } }; this.placeVtol(0); }
  placeVtol(dt) { const c = this.vtol, st = c.st; c.geo.update(dt, st, this.veh === c ? 1 : Math.max(0, 1 - (c._idle = (c._idle || 0) + dt) * .5)); c.geo.group.position.set(st.x, st.y - VTOL.clear, st.z); c.geo.group.rotation.set(st.pitch, st.hd, st.roll, 'YXZ'); }
  border() { const v = this.v, h = SLICE_HALF, pts = [], steps = 40, g = (x, z) => this.ground(x, z) + .3, at = (t) => { const u = ((t % 4) + 4) % 4, f = u % 1; return [[-h + 2 * h * f, -h], [h, -h + 2 * h * f], [h - 2 * h * f, h], [-h, h - 2 * h * f]][Math.floor(u)]; };
    const pos = [], idx = []; for (let i = 0; i <= steps * 4; i++) { const [x, z] = at(i / steps), X = this.cx + x, Z = this.cz + z, y = g(X, Z); pos.push(X, y - 1, Z, X, y + 9, Z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    const cur = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying float vy; void main(){ vy = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); vh = vec2(position.x, position.z); }'.replace('varying float vy;', 'varying float vy; varying vec2 vh;'), fragmentShader: 'varying float vy; varying vec2 vh; uniform float t; void main(){ float s = step(.5, fract((vh.x + vh.y) * .08 + t * .15)); gl_FragColor = vec4(1., .35, .15, .16 + .1 * s); }' }));
    cur.frustumCulled = false; this.grp.add(cur); this.curtain = cur; }
  makeHud() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;pointer-events:none;font:14px system-ui,sans-serif;color:#fff;text-shadow:0 0 4px #000,0 0 8px #000;text-align:center;padding-bottom:18px'; d.innerHTML = '<div id="pp" style="font-size:18px;min-height:24px"></div><div id="pm" style="min-height:20px;color:#ffd36a"></div><div id="pc" style="opacity:.8;margin-top:4px;font-size:12px"></div>'; document.body.appendChild(d); this.hud = d;
    const sp = document.createElement('div'); sp.style.cssText = 'position:fixed;right:18px;bottom:18px;pointer-events:none;font:700 38px system-ui,sans-serif;color:#fff;text-shadow:0 0 6px #000;text-align:right;display:none'; document.body.appendChild(sp); this.spd = sp; }
  respawn() { const s = this.v.world.spawns.player; this.exitVeh(true); Object.assign(this.p, { x: s.x, z: s.z, y: this.ground(s.x, s.z), vx: 0, vz: 0, vy: 0, onGround: true, hd: 0 }); this.camYaw = Math.PI; this.camPitch = -.25; this.v.yaw = this.camYaw; this.v.pitch = this.camPitch; }
  nearVeh(r = 4.5) { let best = null, bd = r * r; for (const c of this.vehicles.concat(this.vtol ? [this.vtol] : [])) { const d = (c.st.x - this.p.x) ** 2 + (c.st.z - this.p.z) ** 2 + (c.kind === 'vtol' ? ((c.st.y - VTOL.clear - this.p.y) * .5) ** 2 : 0); if (d < bd) { bd = d; best = c; } } return best; }
  interact() { if (this.veh) { this.exitVeh(); return; } const c = this.nearVeh(); if (c) this.enterVeh(c); }
  enterVeh(c) { this.veh = c; if (c.kind === 'vtol') { c._idle = 0; this.v.pitch = -.2; this.say('VTOL: Espacio subir · C/Ctrl bajar · W/S adelante/atrás · A/D girar · Mayús turbo · aterriza y pulsa E para bajar'); } else { c.st.v = 0; this.say('Conduciendo: W/S acelerar y frenar, A/D girar, Espacio freno de mano, E bajar'); } }
  exitVeh(quiet) { const c = this.veh; if (!c) return; if (c.kind === 'vtol' && !quiet && !(c.st.onGround && c.st.speed < 3)) { this.say('Aterriza para bajar'); return; } if (c.kind === 'vtol' && quiet) { Object.assign(c.st, { x: c.home.x, z: c.home.z, hd: c.home.hd, y: this.ground(c.home.x, c.home.z) + VTOL.clear, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, fan: 0, onGround: true, speed: 0 }); this.veh = null; this.placeVtol(0); return; } const side = c.st.hd + Math.PI / 2; this.p.x = c.st.x + Math.sin(side) * 2.4; this.p.z = c.st.z + Math.cos(side) * 2.4; const q = { x: this.p.x, y: 0, z: this.p.z }; this.v.collide(q, .5); this.p.x = q.x; this.p.z = q.z; this.p.y = this.ground(this.p.x, this.p.z); this.p.vx = this.p.vz = this.p.vy = 0; this.p.hd = c.st.hd; c.st.v = 0; this.veh = null; if (!quiet) this.say(''); }
  say(t) { this.msg = t; this.msgT = t ? 6 : 0; }
  placeVeh(c, dt) { const g = this.ground, st = c.st, fx = Math.sin(st.hd), fz = Math.cos(st.hd), h = c.L * .35, yf = g(st.x + fx * h, st.z + fz * h), yb = g(st.x - fx * h, st.z - fz * h), y = (yf + yb) / 2, pitch = Math.atan2(yf - yb, h * 2);
    c.y += (y - c.y) * Math.min(1, dt ? 14 * dt : 1); c.pitch += (pitch - c.pitch) * Math.min(1, dt ? 10 * dt : 1); c.roll += ((-st.steer * st.v * .006) - c.roll) * Math.min(1, dt ? 6 * dt : 1);
    c.mesh.position.set(st.x, c.y + .02, st.z); c.mesh.rotation.set(0, 0, 0); c.mesh.rotateY(st.hd); c.mesh.rotateX(-c.pitch); c.mesh.rotateZ(c.roll); }
  step(dt) {
    const v = this.v, k = v.keys, p = this.p; if (v.waterU) v.waterU.time.value += dt; this.curtain && (this.curtain.material.uniforms.t.value += dt);
    this.camYaw = v.yaw; this.camPitch = Math.max(-1.1, Math.min(.5, v.pitch));
    if (this.veh && this.veh.kind === 'vtol') { const c = this.veh, st = c.st; vtolStep(st, { f: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), yaw: (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0), up: (k.Space ? 1 : 0) - (k.KeyC || k.ControlLeft ? 1 : 0), boost: k.ShiftLeft || k.ShiftRight }, dt, this.ground, (q, r) => v.collide(q, r));
      if (clampSlice(st, this.cx, this.cz, SLICE_HALF - 4)) { st.vx *= .5; st.vz *= .5; this.say('Límite del trozo jugable'); } this.placeVtol(dt); Object.assign(p, { x: st.x, z: st.z, y: st.y - VTOL.clear });
      if (Math.abs(v.yaw - (this._ly ?? v.yaw)) > 1e-4) this.mouseT = .9; this.mouseT = (this.mouseT || 0) - dt; if (this.mouseT <= 0 && st.speed > 5) { this.camYaw = easeYaw(this.camYaw, st.hd + Math.PI, dt * 1.4); v.yaw = this.camYaw; } this._ly = v.yaw; }
    else if (this.veh) { const c = this.veh, st = c.st; st.y = c.y; carStep(st, { thr: k.KeyW ? 1 : 0, brake: k.KeyS ? 1 : 0, steer: (k.KeyD ? -1 : 0) + (k.KeyA ? 1 : 0), hand: k.Space }, dt, (q, r) => v.collide(q, r)); if (clampSlice(st, this.cx, this.cz, SLICE_HALF - 2)) { st.v *= .5; this.say('Límite del trozo jugable'); }
      this.placeVeh(c, dt); Object.assign(p, { x: st.x, z: st.z, y: c.y }); if (Math.abs(v.yaw - (this._ly ?? v.yaw)) > 1e-4) this.mouseT = .9; this.mouseT = (this.mouseT || 0) - dt; if (this.mouseT <= 0 && Math.abs(st.v) > 3) { this.camYaw = easeYaw(this.camYaw, st.hd + Math.PI, dt * 1.6); v.yaw = this.camYaw; } this._ly = v.yaw; }
    else { this._ly = undefined; const mv = walkStep(p, { f: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), sprint: k.ShiftLeft || k.ShiftRight, jump: k.Space, yaw: this.camYaw }, dt, this.ground, (q, r) => v.collide(q, r)); if (clampSlice(p, this.cx, this.cz, SLICE_HALF - 1)) this.say('Límite del trozo jugable');
      Object.assign(this.item, { x: p.x, z: p.z, hd: p.hd, dy: p.y - this.ground(p.x, p.z), mode: mv.speed > .4 ? 'walk' : 'wait', sp: Math.max(.8, mv.speed) }); }
    for (const c of this.vehicles) if (c !== this.veh) { if (Math.abs(c.st.v) > .1) carStep(c.st, {}, dt, (q, r) => v.collide(q, r)); this.placeVeh(c, dt); }
    if (this.vtol && this.veh !== this.vtol) this.placeVtol(dt);
    if (this.crowd) { this.crowd.update(dt); const im = Object.values(this.crowd.ims)[0]?.im; if (im) im.visible = !this.veh; } else if (this.fallback) { this.fallback.visible = !this.veh; this.fallback.position.set(p.x, p.y, p.z); }
    /* camara */
    const tgt = { x: p.x, y: p.y + (this.veh ? (this.veh.kind === 'vtol' ? 3.6 : 1.6) : 1.55), z: p.z }, dist = this.veh ? (this.veh.kind === 'vtol' ? 17 : 7.5) : 4.2, c3 = chaseCam(tgt, this.camYaw, this.camPitch, dist), gy = this.ground(c3.x, c3.z) + .6; if (c3.y < gy) c3.y = gy; v.cam.position.set(c3.x, c3.y, c3.z); v.cam.lookAt(tgt.x, tgt.y, tgt.z); v.pos.set(c3.x, c3.y, c3.z);
    /* hud */
    this.msgT -= dt; const pp = this.hud.querySelector('#pp'), pm = this.hud.querySelector('#pm'), pc = this.hud.querySelector('#pc'); const near = !this.veh && this.nearVeh();
    pp.textContent = this.veh ? '' : near ? `E: subir al ${near.id}` : ''; pm.textContent = this.msgT > 0 ? this.msg : ''; pc.textContent = this.veh ? '' : 'WASD mover · Mayús correr · Espacio saltar · ratón mirar (clic para capturar) · E subir/bajar · R reaparecer';
    this.spd.style.display = this.veh ? 'block' : 'none'; if (this.veh) this.spd.textContent = this.veh.kind === 'vtol' ? Math.round(this.veh.st.speed * 3.6) + ' km/h · ' + Math.round(this.veh.st.y - VTOL.clear - this.ground(this.veh.st.x, this.veh.st.z)) + ' m' : Math.round(Math.abs(this.veh.st.v) * 3.6) + ' km/h';
  }
  dispose() { removeEventListener('keydown', this._key); this.hud?.remove(); this.spd?.remove(); this.grp?.removeFromParent(); }
}
