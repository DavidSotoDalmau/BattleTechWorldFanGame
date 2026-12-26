/* Planeta · sesion de aterrizaje (THREE): maquina de estados, nave, camaras de persecucion, vuelo automatico/manual y datos del HUD.
   Estados: idle | preparando | descenso | manual | aterrizado | duro | despegue. La fisica pura vive en landing.js; aqui solo se orquesta.
   Globales de depuracion (mainPlanet.js): planetViewer.landingState, planetViewer.startLanding(id). */
import * as THREE from 'three';
import { landingPlan, takeoffPlan, manualStep, classifyTouchdown, cityToPlanet, SHIP, RING, FLIGHT, atmoH, shipBasis, vec3 } from './landing.js';
import { Dropship, Trail } from './dropship.js';
import { FACTIONS } from '../factions.js';

const V3 = THREE.Vector3, CAMS = ['lejana', 'lateral', 'cabina'];
const PHASE_LABEL = ['Órbita', 'Reentrada', 'Frenado', 'Estacionario', 'Descenso final'];
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 - .5); /* azar solo visual (humo) */

export class LandingSession {
  constructor(pv) {
    this.pv = pv; this.state = 'idle'; this.mode = 'auto'; this.camIdx = 0; this.t = 0; this.plan = null; this.take = null; this.city = null; this.ship = null; this.hud = { state: 'idle' }; this.msg = ''; this.listeners = [];
    this.pose = { pos: new V3(), q: new THREE.Quaternion(), vel: new V3(), gear: 0, thr: 0, plasma: 0, alt: 0, vv: 0, fuel: 100, pitch: 0, fwd: new V3() }; this.man = null; this.camPos = new V3(); this._m = new THREE.Matrix4(); this.timeScale = 2.5; this.pendingCam = null;
  }
  get active() { return this.state !== 'idle'; }
  onKey(code) {
    if (!this.active) return false;
    if (code === 'KeyC') { this.camIdx = (this.camIdx + 1) % 3; return true; }
    if (code === 'KeyM') { this.toggleManual(); return true; }
    if (code === 'KeyH' && this.state === 'manual') { this.assist = !this.assist; this.say('Estabilización ' + (this.assist ? 'activada' : 'desactivada')); return true; }
    if (code === 'Escape') { this.abort(); return true; }
    return false;
  }
  say(m) { this.msg = m; this.msgT = 4; }
  setCam(c) { const i = typeof c === 'number' ? c : CAMS.indexOf(String(c)); if (i >= 0 && i < 3) this.camIdx = i; }

  /* ---------- inicio / fin ---------- */
  start(id, opts = {}) {
    const pv = this.pv, m = pv.model; if (!m) return false; const city = m.settle.list.find((s) => s.id === +id); if (!city) return false;
    this.abort(true); this.keepShip = false; this.city = city; this.state = 'preparando'; this.mode = 'auto'; this.t = 0; this.plan = null; this.take = null; this.man = null; this.assist = true; this.fuel = 100; this.msg = ''; if (opts.cam != null) this.setCam(opts.cam);
    pv.embed.request(city, { pin: true }); pv.mode = 'landing'; if (!this.ship) { this.root = new THREE.Group(); this.root.name = 'nave'; pv.scene.add(this.root); this.ship = new Dropship(this.root); this.smoke = new Trail(this.root, 420, false); this.fire = new Trail(this.root, 360, true); }
    this.ship.group.visible = false; this.smoke.clear(); this.fire.clear(); pv.setHour(pv.hour); return true;
  }
  abort(silent) { const pv = this.pv; if (this.state === 'idle') return; this.state = 'idle'; if (this.ship) { this.ship.group.visible = false; this.smoke.clear(); this.fire.clear(); } if (pv.embed) { pv.embed.pinned = false; } if (!silent) { pv.camMode('orbit', true); } }
  /* despues de aterrizar: salir al vuelo libre (a pie/vuelo) sobre la plataforma */
  explore() {
    if (this.state !== 'aterrizado' && this.state !== 'duro') return; const pv = this.pv, p = this.pose.pos, up = p.clone().normalize(); this.state = 'idle'; this.ship.group.visible = true; this.keepShip = true; pv.embed.pinned = false;
    const alt = 40; pv.pos.copy(p).addScaledVector(up, alt - SHIP.contact * (this.k || 1) + 2); pv.fwd.copy(this.pose.fwd).addScaledVector(up, -this.pose.fwd.dot(up)).normalize(); pv.pitch = -.25; pv.mode = 'fly'; pv.speedK = .3; pv.setHour(pv.hour);
  }
  takeoff() {
    if (this.state !== 'aterrizado' && this.state !== 'duro' && this.state !== 'manual') return; const p = this.pose.pos;
    const tp = this.plan && this.plan.touchdown && new V3(...this.plan.touchdown.pos);
    if (tp && this.plan && p.distanceTo(tp) < RING * (this.k || 1) && this.state !== 'manual') { this.take = takeoffPlan(this.plan); this.t = 0; this.state = 'despegue'; this.pv.embed.pinned = false; this.say('Despegando'); this.smoke.clear(); }
    else this.retry();
  }
  /* reintento tras un aterrizaje duro o desde fuera del anillo: sube a 250 m en manual */
  retry() { const up = this.pose.pos.clone().normalize(); this.man = { p: this.pose.pos.clone().addScaledVector(up, 250).toArray(), v: [0, 0, 0], fwd: this.pose.fwd.toArray(), pitch: 0, fuel: Math.max(35, this.pose.fuel), thr: .5 }; this.state = 'manual'; this.mode = 'manual'; this.assist = true; this.pose.gear = 1; this.say('Reintento: ascendiendo a 250 m'); }
  toggleManual() {
    if (this.state === 'manual') { this.say('El piloto automático no puede retomar el descenso; reintenta con Despegar'); return; }
    if (this.state !== 'descenso') return; const s = this.plan.at(this.t); if (s.alt > 800 || s.speed > 90) { this.say('Manual disponible por debajo de 800 m y 90 m/s'); return; }
    const up = new V3(...s.pos).normalize(), fwd = new V3(...shipBasisFwd(s.q)); fwd.addScaledVector(up, -fwd.dot(up)).normalize(); this.man = { p: s.pos.slice(), v: s.vel.slice(), fwd: fwd.toArray(), pitch: s.pitch, fuel: s.fuel, thr: .5 }; this.state = 'manual'; this.mode = 'manual'; this.assist = true; this.say('Mando manual: W/S, A/D, flechas, Espacio/Mayús; H estabilización');
  }

  /* ---------- por fotograma ---------- */
  stepCamera(dt) {
    const pv = this.pv, R = pv.R; dt = Math.min(dt, .1); if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) this.msg = ''; }
    const emb = pv.embed;
    if (this.state === 'preparando') {
      if (emb.state === 'failed') { this.say('No se pudo generar la ciudad: ' + emb.failed); this.state = 'idle'; pv.camMode('orbit', true); return; }
      if (emb.ready) { const t = emb.target; this.k = Math.max(.4, Math.min(4, (t.pad.r || RING) / RING)); this.ship.group.scale.setScalar(this.k); this.plan = landingPlan(pv.model, this.city, t.pad, { frame: t.frame, contact: SHIP.contact * this.k, clearance: 150 * Math.max(1, this.k) }); this.t = 0; this.state = 'descenso'; this.ship.group.visible = true; this.fuel = 100; }
      else { // vista orbital sobre la ciudad mientras se genera
        const d = new V3(...this.city.dir), eye = d.clone().multiplyScalar(R * 1.55); this.pos(eye, d.clone().negate(), new V3(0, 1, 0)); this.hudUpdate(null); return; }
    }
    const k = this.pose; let s = null;
    if (this.state === 'descenso') { this.t += dt * this.timeScale; if (this.t >= this.plan.duration) { this.t = this.plan.duration; s = this.plan.at(this.t); this.setPoseFromPlan(s); this.touchdown({ vv: s.vv, hv: 0, dist: 0.5, tilt: 0 }); } else { s = this.plan.at(this.t); this.setPoseFromPlan(s); } }
    else if (this.state === 'despegue') { this.t += dt * this.timeScale; s = this.take.at(Math.min(this.t, this.take.duration)); this.setPoseFromPlan(s); if (this.t >= this.take.duration) { this.state = 'idle'; this.ship.group.visible = false; pv.embed.pinned = false; pv.camMode('orbit', true); this.say('En órbita'); return; } }
    else if (this.state === 'manual') this.stepManual(dt);
    else if (this.state === 'aterrizado' || this.state === 'duro') { k.thr = 0; k.plasma = 0; }
    this.camera(dt); this.shipFx(dt); this.hudUpdate(s);
  }
  setPoseFromPlan(s) {
    const k = this.pose; k.pos.set(...s.pos); k.q.set(...s.q); k.vel.set(...s.vel); k.gear = s.gear; k.thr = s.thr; k.plasma = s.plasma; k.alt = s.alt; k.vv = s.vv; k.fuel = s.fuel; k.pitch = s.pitch; k.fwd.set(0, 0, 1).applyQuaternion(k.q);
  }
  stepManual(dt) {
    const pv = this.pv, M = this.man, K = pv.keys, k = this.pose, R = pv.R, H = atmoH(R); const inp = { fwd: (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), side: (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), up: (K.Space ? 1 : 0) - (K.ShiftLeft || K.ShiftRight ? 1 : 0), yaw: (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), pitch: (K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0) };
    const up0 = vec3.norm(M.p), gnd = pv.groundAt(new V3(...up0)) + SHIP.contact * (this.k || 1), alt0 = vec3.len(M.p) - R - gnd; manualStep(M, inp, dt, { alt: alt0, H, assist: this.assist });
    const p = new V3(...M.p), up = p.clone().normalize(), g2 = pv.groundAt(up) + SHIP.contact * (this.k || 1), alt = p.length() - R - g2, vv = vec3.dot(M.v, up.toArray());
    if (alt <= 0) { // contacto
      const hv = Math.hypot(...vec3.sub(M.v, vec3.mul(up.toArray(), vv))), pad = this.padPos(), dist = pad ? this.horizDist(p, pad) : 1e9; p.copy(up).multiplyScalar(R + g2); M.p = p.toArray();
      this.setPoseFromMan(M, up, vv, 0, hv, dist); this.touchdown({ vv, hv, dist, tilt: Math.abs(M.pitch) }); return;
    }
    this.setPoseFromMan(M, up, vv, alt, 0, 0); k.thr = Math.max(M.thrNow || 0, Math.abs(inp.fwd) * .35); k.gear = Math.max(k.gear, 1 - Math.min(1, Math.max(0, (alt - 90) / 160)));
  }
  setPoseFromMan(M, up, vv, alt) { const k = this.pose, B = shipBasis(up.toArray(), M.fwd, M.pitch); this._m.makeBasis(new V3(...B.right), new V3(...B.up), new V3(...B.fwd)); k.q.setFromRotationMatrix(this._m); k.pos.set(...M.p); k.vel.set(...M.v); k.alt = alt; k.vv = vv; k.fuel = M.fuel; k.pitch = M.pitch; k.fwd.set(...B.fwd); k.plasma = 0; }
  padPos() { const t = this.pv.embed.target; if (!t || !t.pad) return null; return cityToPlanet(t.frame, t.pad.x, t.pad.y, t.pad.z, [0, 0, 0]); }
  horizDist(p, pad) { const pn = vec3.norm(pad), d = vec3.sub(p.toArray(), pad), vv = vec3.dot(d, pn); return Math.hypot(...vec3.sub(d, vec3.mul(pn, vv))); }
  touchdown(info) {
    const r = classifyTouchdown({ ...info, ring: RING * (this.k || 1) }), k = this.pose; this.state = r.ok ? 'aterrizado' : 'duro'; k.thr = 0; k.plasma = 0; k.gear = 1;
    this.say(r.ok ? `Has aterrizado en ${this.city.name} (${(FACTIONS[this.city.faction] ? FACTIONS[this.city.faction].name : this.city.faction)})` : 'Aterrizaje duro: ' + r.reason + ' (sin daños). Pulsa Reintentar'); this.landed = { ok: r.ok, reason: r.reason, vv: info.vv, dist: info.dist };
  }

  /* ---------- camaras ---------- */
  pos(eye, look, up) { const pv = this.pv; pv.pos.copy(eye); pv.cam.position.set(0, 0, 0); this._m.lookAt(new V3(), look.clone().normalize(), up); pv.cam.quaternion.setFromRotationMatrix(this._m); const g = pv.groundAt(eye.clone().normalize()); pv.ground = g; pv.alt = eye.length() - pv.R - g; }
  camera(dt) {
    const k = this.pose, p = k.pos, up = p.clone().normalize(), F = new V3(0, 0, 1).applyQuaternion(k.q), U = new V3(0, 1, 0).applyQuaternion(k.q), Rr = new V3(1, 0, 0).applyQuaternion(k.q), v = k.vel.clone(), sp = v.length(); let eye, look, upv = up;
    const hdir = sp > 20 ? v.clone().multiplyScalar(1 / sp) : F.clone();
    if (this.camIdx === 0) { eye = p.clone().addScaledVector(hdir, -170).addScaledVector(up, 55 + Math.min(40, k.alt * .02)); look = p.clone().sub(eye); }
    else if (this.camIdx === 1) { eye = p.clone().addScaledVector(Rr, 135).addScaledVector(up, 14).addScaledVector(F, -8); look = p.clone().sub(eye); }
    else { eye = p.clone().addScaledVector(F, 28).addScaledVector(U, 9); const a = .5 * Math.min(1, Math.max(0, (700 - k.alt) / 600)); look = F.clone().multiplyScalar(Math.cos(a)).addScaledVector(U, -Math.sin(a)); upv = U; }
    // no atravesar el suelo con la camara de persecucion
    const g = this.pv.groundAt(eye.clone().normalize()), minR = this.pv.R + g + 3, er = eye.length(); if (er < minR) eye.multiplyScalar(minR / er);
    this.pos(eye, look, upv); this.camPos.copy(eye);
  }
  shipFx(dt) {
    const pv = this.pv, k = this.pose, ship = this.ship, cam = this.camPos, rel = [k.pos.x - cam.x, k.pos.y - cam.y, k.pos.z - cam.z];
    ship.update(dt, rel, [k.q.x, k.q.y, k.q.z, k.q.w], k); const scale = pv.h / (2 * Math.tan(pv.cam.fov * Math.PI / 360)); this.smoke.mat.uniforms.uScale.value = this.fire.mat.uniforms.uScale.value = scale;
    const v = k.vel, F = new V3(0, 0, 1).applyQuaternion(k.q), U = new V3(0, 1, 0).applyQuaternion(k.q);
    if (k.thr > .12 && k.alt < 4500 && dt > 0) { const n = ship.nozzleWorld([]); for (const w of n) { const dn = k.alt < 250 ? 3 : 1.4; for (let i = 0; i < dn; i++) this.smoke.emit([w.x + cam.x + rnd() * 3, w.y + cam.y + rnd() * 3, w.z + cam.z + rnd() * 3], [v.x * .15 + rnd() * 6, v.y * .15 + rnd() * 6, v.z * .15 + rnd() * 6], 2.4 + rnd(), 9 + rnd() * 5, [.62, .6, .57]); } }
    if (k.plasma > .12 && dt > 0) for (let i = 0; i < 3; i++) { const o = k.pos.clone().addScaledVector(F, 24 + rnd() * 10).addScaledVector(U, -3 + rnd() * 4); this.fire.emit([o.x + rnd() * 10, o.y + rnd() * 10, o.z + rnd() * 10], [v.x * .3, v.y * .3, v.z * .3], 1.4, 22 + rnd() * 14, [1, .6 + .25 * rnd(), .22]); }
    this.smoke.update(dt, cam, scale); this.fire.update(dt, cam, scale);
  }
  /* nave aparcada tras 'Explorar': sigue anclada a su sitio mientras la camara vuela libre */
  idleUpdate(dt) { if (!this.keepShip || !this.ship) return; const c = this.pv.pos, k = this.pose; this.ship.update(dt, [k.pos.x - c.x, k.pos.y - c.y, k.pos.z - c.z], [k.q.x, k.q.y, k.q.z, k.q.w], { gear: 1, thr: 0, plasma: 0 }); }
  /* ---------- HUD ---------- */
  hudUpdate(s) {
    const emb = this.pv.embed, k = this.pose, pad = this.padPos(), R = this.pv.R; const dist = pad && this.state !== 'preparando' ? this.horizDist(k.pos, pad) : null, st = this.state;
    const ph = this.plan && st === 'descenso' ? PHASE_LABEL[this.plan.at(this.t).phase] : st === 'manual' ? 'Manual' : st === 'despegue' ? 'Despegue' : st === 'aterrizado' ? 'En tierra' : st === 'duro' ? 'Aterrizaje duro' : 'Preparando';
    this.hud = { state: st, mode: this.mode, cam: CAMS[this.camIdx], phase: ph, alt: st === 'preparando' ? null : k.alt, vv: k.vv, speed: k.vel.length(), fuel: k.fuel, dist, gear: k.gear > .98 ? 'extendido' : k.gear < .02 ? 'recogido' : k.gear > .5 ? 'extendiéndose' : 'recogiéndose', loading: st === 'preparando' ? emb.progress : null, msg: this.msg, city: this.city && { id: this.city.id, name: this.city.name, faction: this.city.faction }, t: this.t, duration: this.plan ? this.plan.duration : 0, landed: this.landed || null, manualOk: st === 'descenso' && s ? s.alt < 800 && s.speed < 90 : st === 'manual', assist: this.assist, embed: emb.state };
  }
}
function shipBasisFwd(q) { const v = new V3(0, 0, 1).applyQuaternion(new THREE.Quaternion(q[0], q[1], q[2], q[3])); return [v.x, v.y, v.z]; }
