/* Planeta · visor (THREE): quadtree de parches con origen flotante, agua, atmosfera, cielo/estrellas, camara orbital y de vuelo, capas de carreteras/bosques/ciudades.
   No toca el DOM (la UI vive en mainPlanet.js); acepta un renderer inyectado para poder ejercitarlo en Node con un renderer falso. */
import * as THREE from 'three';
import { GRID, buildPatch, keyOf, parseKey, edgeOf, maxLevelFor, patchIndices, patchCenterDir } from './chunk.js';
import { selectPatches } from './quadtree.js';
import { makeTerrainMaterial, makeWaterMaterial, makeAtmosphereMaterial, makeCityLightMaterial, shared } from './planetMats.js';
import { buildFarLines, RoadRibbons } from './roadView.js';
import { TreeLayer } from './trees.js';
import { SettlementView } from './settleView.js';
import { CATS } from './settlements.js';
import { dirToFace } from './cubesphere.js';
import { CityEmbed } from './cityEmbed.js';
import { LandingSession } from './landingView.js';
import { TravelSession } from './travelView.js';

export const QUALITY = {
  bajo: { K: 1.7, minL: 2, budget: 6, pr: 1, trees: 0, ripple: 0, shadow: false, roads: 3000 },
  medio: { K: 2.3, minL: 3, budget: 9, pr: 1.25, trees: 800, ripple: 1, shadow: false, roads: 5200 },
  alto: { K: 3.0, minL: 3, budget: 12, pr: 1.5, trees: 1700, ripple: 1, shadow: true, roads: 8000 },
};
const V3 = THREE.Vector3;

export class PlanetViewer {
  constructor(canvas, opts = {}) {
    this.canvas = canvas; this.r = opts.renderer || new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .5, 1e6); this.scene.add(this.cam);
    this.scene.fog = new THREE.FogExp2(0x9fc3e8, 0); this.scene.background = new THREE.Color(0x000000);
    this.hemi = new THREE.HemisphereLight(0xbcd4f2, 0x4a4338, .5); this.scene.add(this.hemi); this.sunL = new THREE.DirectionalLight(0xfff1dc, 3.0); this.scene.add(this.sunL, this.sunL.target);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.terrainMat = makeTerrainMaterial(); this.waterMat = makeWaterMaterial(); this.index = new THREE.BufferAttribute(patchIndices(), 1);
    this.quality = 'medio'; this.q = QUALITY.medio; this.mode = 'orbit'; this.keys = {}; this.pos = new V3(); this.fwd = new V3(0, 0, -1); this.pitch = -.5; this.lon = .5; this.lat = .3; this.dist = 4e5; this.speedK = 1; this.hour = 'atardecer'; this.auto = false;
    this.model = null; this.entries = new Map(); this.reqs = new Map(); this.active = []; this.frameN = 0; this.genMs = 0; this.genN = 0; this.stats = {}; this.size(opts.width || 800, opts.height || 600); this.t0 = 0; this.alt = 0; this.ground = 0;
    this.sunDir = new V3(1, .2, .3).normalize(); this.stars = this.makeStars(); this.scene.add(this.stars); this.showRoads = true; this.showRivers = true;
    if (typeof addEventListener === 'function') this.bind();
  }
  size(w, h) { this.w = w; this.h = h; if (this.r.setSize) this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  setQuality(id) { this.quality = QUALITY[id] ? id : 'medio'; this.q = QUALITY[this.quality]; if (this.r.setPixelRatio && typeof devicePixelRatio !== 'undefined') this.r.setPixelRatio(Math.min(devicePixelRatio, this.q.pr)); if (this.trees) this.trees.setRadius(this.q.trees); if (this.roadsR) this.roadsR.range = this.q.roads; shared.uRip.value = this.q.ripple;
    if (this.r.shadowMap) { this.r.shadowMap.enabled = this.q.shadow; this.sunL.castShadow = this.q.shadow; if (this.q.shadow) { const c = this.sunL.shadow.camera; c.left = c.bottom = -450; c.right = c.top = 450; c.near = 1; c.far = 3500; this.sunL.shadow.mapSize.set(2048, 2048); this.sunL.shadow.bias = -.0004; } } }
  makeStars() { const n = 1800, p = new Float32Array(n * 3); let s = 1234567; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, t = rnd() * 6.2832, r = Math.sqrt(1 - u * u); p[3 * i] = Math.cos(t) * r; p[3 * i + 1] = u; p[3 * i + 2] = Math.sin(t) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.boundingSphere = new THREE.Sphere(new V3(), 2); const m = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 1, depthWrite: false, depthTest: true, fog: false }); const pt = new THREE.Points(g, m); pt.renderOrder = -10; pt.frustumCulled = false; return pt; }

  /* ---------- modelo ---------- */
  load(model, quality) {
    this.clear(); this.model = model; const R = model.P.R, S = model.P.S; this.R = R; this.H = R * .06; this.maxL = maxLevelFor(R); this.maxH = Math.max(1500, model.stats.hMax * 1.15 + 500);
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(R + this.H * 1.02, 64, 32), makeAtmosphereMaterial(R, this.H)); this.atmo.renderOrder = 5; this.atmo.frustumCulled = false; this.scene.add(this.atmo);
    const far = buildFarLines(model); this.far = far; this.root.add(far.group); this.roadsR = new RoadRibbons(model, this.root); this.trees = new TreeLayer(model, this.root, this.maxL); this.settleV = new SettlementView(model, this.root);
    // luces de ciudades vistas desde lejos
    { const L = model.settle.list, pos = new Float32Array(L.length * 3), sz = new Float32Array(L.length), SZ = [3000, 1600, 700, 300]; L.forEach((s, i) => { pos[3 * i] = s.dir[0] * (R + s.hc); pos[3 * i + 1] = s.dir[1] * (R + s.hc); pos[3 * i + 2] = s.dir[2] * (R + s.hc); sz[i] = SZ[s.cat] * (s.size === 'metropolis' ? 1.5 : 1); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1)); g.boundingSphere = new THREE.Sphere(new V3(), R * 2); this.cityLights = new THREE.Points(g, makeCityLightMaterial()); this.cityLights.frustumCulled = false; this.cityLights.renderOrder = 4; this.root.add(this.cityLights); }
    this.embed = new CityEmbed(this); this.landing = new LandingSession(this); this.travel = new TravelSession(this); /* Pulido 63 / 95 */
    this.setQuality(quality || this.quality); this.camMode('orbit', true); this.setHour(this.hour);
    // niveles bajos de forma sincrona (la esfera completa siempre existe)
    for (let L = 0; L <= 2; L++) { const n = 1 << L; for (let f = 0; f < 6; f++) for (let ix = 0; ix < n; ix++) for (let iy = 0; iy < n; iy++) this.generate(f, L, ix, iy); }
  }
  clear() {
    if (this.travel) { this.travel.dispose(); this.travel = null; }
    if (this.landing) { this.landing.abort(true); if (this.landing.ship) { this.landing.ship.dispose(); this.landing.smoke.dispose(); this.landing.fire.dispose(); this.landing.root.parent && this.landing.root.parent.remove(this.landing.root); } this.landing = null; } if (this.embed) { this.embed.dispose(); this.embed = null; }
    for (const e of this.entries.values()) this.freeEntry(e); this.entries.clear(); this.reqs.clear(); this.active = [];
    for (const o of ['atmo', 'cityLights']) if (this[o]) { this[o].parent && this[o].parent.remove(this[o]); this[o].geometry.dispose(); this[o].material.dispose(); this[o] = null; }
    for (const o of ['roadsR', 'trees', 'settleV']) if (this[o]) { this[o].dispose(); this[o] = null; } if (this.far) { this.root.remove(this.far.group); this.far.roads.geometry.dispose(); this.far.rivers.geometry.dispose(); this.far = null; }
  }
  freeEntry(e) { for (const m of [e.tm, e.wm]) if (m) { this.root.remove(m); m.geometry.dispose(); } }

  /* ---------- parches ---------- */
  generate(f, L, ix, iy) {
    const key = keyOf(f, L, ix, iy); if (this.entries.has(key)) return this.entries.get(key); const t0 = performance.now(), d = buildPatch(this.model, f, L, ix, iy), e = { data: d, tm: null, wm: null, used: this.frameN };
    const sph = new THREE.Sphere(new V3(), d.radius);
    if (d.terrain) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.terrain.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.terrain.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(d.terrain.col, 3)); g.setAttribute('aLava', new THREE.BufferAttribute(d.terrain.lava, 1)); g.setIndex(this.index); g.boundingSphere = sph; const m = new THREE.Mesh(g, this.terrainMat); m.visible = false; m.matrixAutoUpdate = true; this.root.add(m); e.tm = m; }
    if (d.water) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.water.pos, 3)); g.setAttribute('aDep', new THREE.BufferAttribute(d.water.dep, 1)); g.setAttribute('aIce', new THREE.BufferAttribute(d.water.ice, 1)); g.setIndex(this.index); g.boundingSphere = sph.clone(); const m = new THREE.Mesh(g, this.waterMat); m.visible = false; m.renderOrder = 1; this.root.add(m); e.wm = m; }
    this.entries.set(key, e); this.genMs += performance.now() - t0; this.genN++; return e;
  }
  processQueue(budgetMs) {
    if (!this.reqs.size) return; const t0 = performance.now(), list = [...this.reqs.values()].sort((a, b) => a.prio - b.prio);
    for (const r of list) { if (performance.now() - t0 > budgetMs) break; this.reqs.delete(r.key); if (!this.entries.has(r.key)) this.generate(r.f, r.L, r.ix, r.iy); }
  }
  evict() {
    const MAXP = 900; if (this.entries.size <= MAXP) return; const old = [...this.entries.entries()].filter(([k, e]) => e.data.L > 2 && this.frameN - e.used > 90).sort((a, b) => a[1].used - b[1].used);
    for (const [k, e] of old.slice(0, this.entries.size - MAXP + 100)) { this.freeEntry(e); this.entries.delete(k); }
  }

  /* ---------- camara ---------- */
  camMode(mode, reset) {
    if (mode !== 'landing' && this.landing && this.landing.active) this.landing.abort(true);
    if (mode !== 'travel' && this.travel && this.travel.active) this.travel.stop(true);
    if (this.mode === 'landing') this.mode = 'fly'; /* la camara parte de donde estaba la nave */
    if (!this.model) { this.mode = mode; return; } const R = this.R;
    if (mode === 'orbit') { if (this.mode === 'fly' || reset) { const p = this.pos, l = p.length() || 1; if (reset) { this.lon = .6; this.lat = .35; this.dist = R * 3.3; } else { this.lon = Math.atan2(p.z, p.x); this.lat = Math.asin(Math.max(-1, Math.min(1, p.y / l))); this.dist = Math.max(l * 1.0, R * 1.3); } } this.mode = 'orbit'; }
    else { if (this.mode === 'orbit') { const dir = this.orbitPos().normalize(), g = this.groundAt(dir), alt = Math.max(500, Math.min(12000, (this.dist - R - g) * .25)); this.pos.copy(dir).multiplyScalar(R + g + alt); const up = dir, n = new V3(0, 1, 0); this.fwd.copy(n).addScaledVector(up, -n.dot(up)); if (this.fwd.lengthSq() < 1e-6) this.fwd.set(1, 0, 0); this.fwd.normalize(); this.pitch = -.45; } this.mode = 'fly'; }
  }
  orbitPos(out = new V3()) { return out.set(Math.cos(this.lat) * Math.cos(this.lon), Math.sin(this.lat), Math.cos(this.lat) * Math.sin(this.lon)).multiplyScalar(this.dist); }
  groundAt(dir) { const F = this.model.F; let h = F.height(dir.x, dir.y, dir.z, 20); if (F.cityHook) { const s = F.cityHook.surface(dir.x, dir.y, dir.z); if (s != null && s > h) h = s; } return Math.max(0, h); } /* con una ciudad incrustada, el suelo es la malla de la ciudad */
  /* descarta los parches finos (L >= 4) que tocan un circulo de radio r (m) en torno a la direccion `up`: se rehacen con el gancho activo/inactivo */
  invalidateNear(up, r, R) { for (const [k, e] of [...this.entries]) { if (e.data.L < 4) continue; const c = e.data.center, cl = Math.hypot(c[0], c[1], c[2]) || 1, dd = Math.acos(Math.min(1, (c[0] * up[0] + c[1] * up[1] + c[2] * up[2]) / cl)) * R; if (dd < r + e.data.radius) { this.freeEntry(e); this.entries.delete(k); } } this.reqs.clear(); this.active = []; }
  /* teletransporta a una posicion de vuelo a `alt` m sobre una direccion, mirando hacia `lookDir` (o al norte) */
  goTo(dir, alt = 900, back = 1500, lookAt = null) {
    if (this.landing && this.landing.active) this.landing.abort(true);
    const d = new V3(dir[0], dir[1], dir[2]).normalize(), g = this.groundAt(d), R = this.R; let east = new V3(-d.z, 0, d.x); if (east.lengthSq() < 1e-8) east.set(1, 0, 0); east.normalize(); const north = new V3().crossVectors(d, east).normalize();
    const p = d.clone().multiplyScalar(R + g).addScaledVector(north, -back / 1); p.normalize().multiplyScalar(R + g + alt); this.pos.copy(p); const to = d.clone().multiplyScalar(R + g).sub(p); const up = p.clone().normalize(); to.addScaledVector(up, -to.dot(up)); this.fwd.copy(to.lengthSq() > 1 ? to.normalize() : north); this.pitch = -Math.atan2(alt, Math.max(back, 1)) * .9; this.mode = 'fly'; this.speedK = 1; if (!this.auto) this.setHour(this.hour); /* la hora elegida se aplica en el destino */ }
  stepCamera(dt) {
    const R = this.R, k = this.keys;
    if (this.mode === 'landing') { this.landing.stepCamera(dt); return; }
    if (this.mode === 'travel' && this.travel) { this.travel.stepCamera(dt); return; }
    if (this.mode === 'walk') { this.stepWalk(dt); return; }
    if (this.mode === 'orbit') { const p = this.orbitPos(this.pos); const g = this.groundAt(p.clone().normalize()); this.dist = Math.max(this.dist, R + g + 250); this.orbitPos(this.pos); this.alt = this.dist - R - g; this.ground = g;
      const fx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), fy = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), sp = dt * Math.min(2, Math.max(.05, (this.dist - R) / R)) * .6; this.lon += fx * sp; this.lat = Math.max(-1.45, Math.min(1.45, this.lat + fy * sp)); this.cam.position.set(0, 0, 0);
      const up = new V3(0, 1, 0), m = new THREE.Matrix4().lookAt(new V3(0, 0, 0), this.pos.clone().negate().normalize(), up); this.cam.quaternion.setFromRotationMatrix(m); return; }
    // vuelo
    const pos = this.pos, up = pos.clone().normalize(), g = this.groundAt(up); let alt = pos.length() - R - g; const speed = Math.min(60000, Math.max(5, alt * .9)) * this.speedK * ((k.ShiftLeft || k.ShiftRight) ? 6 : 1);
    const right = new V3().crossVectors(this.fwd, up).normalize(), look = this.fwd.clone().multiplyScalar(Math.cos(this.pitch)).addScaledVector(up, Math.sin(this.pitch));
    const mv = new V3(); const f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), u = (k.Space ? 1 : 0) - (k.ControlLeft || k.KeyC ? 1 : 0) + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
    mv.addScaledVector(look, f).addScaledVector(right, s).addScaledVector(up, u); if (mv.lengthSq() > 0) { mv.normalize().multiplyScalar(speed * dt); pos.add(mv); }
    const up2 = pos.clone().normalize(), g2 = this.groundAt(up2), minAlt = 2; const ln = pos.length(), hs = R + g2 + minAlt; if (ln < hs) pos.multiplyScalar(hs / ln);
    this.fwd.addScaledVector(up2, -this.fwd.dot(up2)); if (this.fwd.lengthSq() < 1e-10) this.fwd.set(1, 0, 0).addScaledVector(up2, -up2.x); this.fwd.normalize(); this.alt = pos.length() - R - g2; this.ground = g2;
    const l2 = this.fwd.clone().multiplyScalar(Math.cos(this.pitch)).addScaledVector(up2, Math.sin(this.pitch)), r2 = new V3().crossVectors(this.fwd, up2).normalize(), cu = new V3().crossVectors(r2, l2).normalize(); const m = new THREE.Matrix4().makeBasis(r2, cu, l2.clone().negate()); this.cam.quaternion.setFromRotationMatrix(m); this.cam.position.set(0, 0, 0);
  }
  look(dx, dy) { if (this.mode === 'walk') { const h = this.embed && this.embed.host; if (h) { h.yaw -= dx * .0022; h.pitch = Math.max(-1.5, Math.min(1.5, h.pitch - dy * .0022)); } } else if (this.mode === 'fly') { const up = this.pos.clone().normalize(); this.fwd.applyAxisAngle(up, -dx * .0022); this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - dy * .0022)); } else { this.lon -= dx * .004 * Math.min(1.5, (this.dist - this.R) / this.R + .05); this.lat = Math.max(-1.45, Math.min(1.45, this.lat + dy * .004 * Math.min(1.5, (this.dist - this.R) / this.R + .05))); } }
  wheel(dy) { if (this.mode === 'orbit') { const alt = this.dist - this.R; this.dist = this.R + alt * Math.exp(dy * .0015); this.dist = Math.min(this.dist, this.R * 12); } else this.speedK = Math.max(.05, Math.min(20, this.speedK * Math.exp(-dy * .001))); }
  bind() {
    const cv = this.canvas; let drag = false;
    addEventListener('keydown', (e) => { if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; this.keys[e.code] = true; if (this.mode === 'walk') { if (e.code === 'KeyT' && !(this.embed.host && this.embed.host.interior && this.embed.host.interior.active)) this.stopWalk(); return; } if (e.code === 'KeyG' && this.mode === 'fly' && this.alt < 900) { this.startWalk(); return; } if (this.travel && this.travel.active) { this.travel.onKey(e.code); return; } if (this.landing && this.landing.onKey(e.code)) return; if (e.code === 'KeyF') this.camMode(this.mode === 'orbit' ? 'fly' : 'orbit'); }); addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    cv.addEventListener('mousedown', (e) => { drag = true; this.dragMoved = 0; }); addEventListener('mouseup', () => { drag = false; });
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === cv) this.look(e.movementX, e.movementY); else if (drag) { this.dragMoved += Math.abs(e.movementX) + Math.abs(e.movementY); this.look(e.movementX, e.movementY); } });
    cv.addEventListener('click', () => { if ((this.mode === 'fly' || this.mode === 'walk') && !this.dragMoved) cv.requestPointerLock && cv.requestPointerLock(); }); cv.addEventListener('wheel', (e) => { e.preventDefault(); this.wheel(e.deltaY); }, { passive: false });
    addEventListener('resize', () => this.size(innerWidth, innerHeight));
  }

  /* ---------- a pie por la ciudad incrustada (Pulido 65) ---------- */
  canWalk() { const e = this.embed; return !!(e && e.state === 'ready' && e.target && e.target.kind === 'city' && e.host && e.host.world); }
  startWalk() {
    if (!this.canWalk()) return false; const e = this.embed, f = e.target.frame, h = e.host, T = h.world.terrain, p = this.pos;
    const v3 = (a) => new V3(a[0], a[1], a[2]), ex = v3(f.ex), up = v3(f.up), ez = v3(f.ez), rel = p.clone().sub(v3(f.origin));
    let lx = rel.dot(ex), lz = rel.dot(ez); const lim = T.size / 2 - 20; lx = Math.max(-lim, Math.min(lim, lx)); lz = Math.max(-lim, Math.min(lim, lz));
    const fw = this.fwd; h.yaw = Math.atan2(-fw.dot(ex), -fw.dot(ez)); h.pitch = 0; h.pos.set(lx, T.heightAt(lx, lz) + 1.8, lz); h.vel.set(0, 0, 0); h.onGround = false; h.mode = 'walk'; h.keys = this.keys;
    e.pinned = true; this.mode = 'walk'; this.speedK = 1; document.exitPointerLock && document.exitPointerLock(); return true;
  }
  stopWalk() { const e = this.embed; if (this.mode !== 'walk') return; if (e) e.pinned = false; this.mode = 'fly'; this.pitch = -.2; if (e && e.host) e.host.mode = 'aerial'; }
  stepWalk(dt) {
    const e = this.embed, h = e && e.host, t = e && e.target; if (!h || !t || t.kind !== 'city') { this.stopWalk(); return; }
    const f = t.frame, ex = new V3(...f.ex), up = new V3(...f.up), ez = new V3(...f.ez); h.keys = this.keys; h.step(dt); if (h.interior && h.interior.update) h.interior.update(dt);
    this.pos.set(f.origin[0], f.origin[1], f.origin[2]).addScaledVector(ex, h.pos.x).addScaledVector(up, h.pos.y - f.hRef).addScaledVector(ez, h.pos.z);
    const qb = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, up, ez)), ql = new THREE.Quaternion().setFromEuler(new THREE.Euler(h.pitch, h.yaw, 0, 'YXZ'));
    this.cam.quaternion.copy(qb).multiply(ql); this.cam.position.set(0, 0, 0); this.fwd.set(-Math.sin(h.yaw), 0, -Math.cos(h.yaw)); this.fwd.set(0, 0, 0).addScaledVector(ex, -Math.sin(h.yaw)).addScaledVector(ez, -Math.cos(h.yaw)); this.pitch = h.pitch;
    const g = this.groundAt(this.pos.clone().normalize()); this.alt = Math.max(1, this.pos.length() - this.R - g); this.ground = g;
  }

  /* ---------- hora y cielo ---------- */
  setHour(id) {
    this.hour = id; this.auto = id === 'auto'; const R = this.R || 1, p = this.mode === 'orbit' ? this.orbitPos(new V3()) : this.pos.clone(); const up = p.lengthSq() ? p.clone().normalize() : new V3(1, 0, 0); let east = new V3(-up.z, 0, up.x); if (east.lengthSq() < 1e-8) east.set(1, 0, 0); east.normalize();
    const E = { manana: [.3, 1], mediodia: [1.2, 1], atardecer: [.1, -1], noche: [-.65, -1], auto: [.6, 1] }[id] || [.3, 1]; this.sunDir.copy(up).multiplyScalar(Math.sin(E[0])).addScaledVector(east, Math.cos(E[0]) * E[1]).normalize();
  }
  skyUpdate(dt) {
    const H = this.H, cp = this.pos, up = cp.clone().normalize(), dayL = this.sunDir.dot(up), alt = Math.max(0, this.alt);
    if (this.auto) { const a = dt * Math.PI * 2 / 600, c = Math.cos(a), s = Math.sin(a), x = this.sunDir.x, z = this.sunDir.z; this.sunDir.x = x * c - z * s; this.sunDir.z = x * s + z * c; this.sunDir.normalize(); }
    const day = THREE.MathUtils.smoothstep(dayL, -.12, .22), dusk = Math.max(0, 1 - Math.abs(dayL) / .22) * (dayL > -.25 ? 1 : 0), space = THREE.MathUtils.smoothstep(alt, H * .5, H * 2.6);
    const zen = new THREE.Color(0x03060f).lerp(new THREE.Color(0x4f8fe0), day), hor = new THREE.Color(0x07101f).lerp(new THREE.Color(0xa9cdef), day).lerp(new THREE.Color(0xf0a066), dusk * .65);
    const bg = zen.clone().lerp(new THREE.Color(0x000000), space); this.scene.background.copy(bg); this.scene.fog.color.copy(hor).lerp(bg, space);
    const fog = 2.4e-5 * Math.exp(-alt / (H * .9)) * (this.q === QUALITY.bajo ? 1.4 : 1); this.scene.fog.density = fog * (1 - space); shared.uSky.value.copy(hor).lerp(zen, .4); shared.uSun.value.copy(this.sunDir);
    this.sunL.position.copy(this.sunDir).multiplyScalar(2000); this.sunL.target.position.set(0, 0, 0); this.sunL.color.setRGB(1, .96 - dusk * .22, .88 - dusk * .45); this.sunL.intensity = 3.2 * Math.max(0, Math.min(1, (this.sunDir.dot(up) + .05) * 6 + (space > .5 ? 1 : 0))) ;
    if (this.mode === 'walk' && this.embed && this.embed.host && this.embed.host.interior && this.embed.host.interior.active) this.sunL.intensity = 0; /* interior: sin sol a traves de los muros */
    this.hemi.intensity = .06 + .5 * day * (1 - space * .6); this.hemi.color.copy(zen).lerp(new THREE.Color(0xffffff), .35); this.hemi.groundColor.setRGB(.28 * (.3 + day), .24 * (.3 + day), .2 * (.3 + day));
    this.stars.material.opacity = Math.max(0, Math.min(1, space + (1 - day) * (1 - space))); this.stars.visible = this.stars.material.opacity > .02;
    if (this.atmo) this.atmo.material.uniforms.uAlt.value = THREE.MathUtils.smoothstep(alt, H * .3, H * 1.5);
    if (this.cityLights) this.cityLights.material.uniforms.uScale.value = this.h / (2 * Math.tan(this.cam.fov * Math.PI / 360));
  }

  /* ---------- bucle ---------- */
  update(dt) {
    if (!this.model) return; this.frameN++; shared.uTime.value += dt; this.stepCamera(dt); const R = this.R, cam = this.pos; shared.uCam.value.copy(cam);
    // near/far dinamicos
    const alt = Math.max(1, this.alt), cl = cam.length(), horizon = Math.sqrt(Math.max(0, cl * cl - R * R)) + Math.sqrt(2 * R * this.maxH) + 3000; this.cam.near = Math.max(.3, Math.min(alt * .04, 30000)); this.cam.far = Math.min(horizon * 1.25 + this.cam.near, 2e6); this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld(); this.skyUpdate(dt); const sc = this.cam.far * .8; this.stars.scale.setScalar(sc);
    // seleccion
    const frustum = this._fr || (this._fr = new THREE.Frustum()), pm = this._pm || (this._pm = new THREE.Matrix4()); pm.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); const sph = this._sp || (this._sp = new THREE.Sphere());
    const out = []; const reqs = this.reqs;
    selectPatches({ R, maxL: this.maxL, minL: this.q.minL, cam: [cam.x, cam.y, cam.z], K: this.q.K, maxH: this.maxH, isReady: (k) => this.entries.has(k), request: (k, f, L, ix, iy, prio) => { const o = reqs.get(k); if (!o) reqs.set(k, { key: k, f, L, ix, iy, prio }); else if (prio < o.prio) o.prio = prio; },
      visible: (cx, cy, cz, rad) => { sph.center.set(cx - cam.x, cy - cam.y, cz - cam.z); sph.radius = rad * 1.1; return frustum.intersectsSphere(sph); }, out });
    for (const e of this.active) { if (e.tm) e.tm.visible = false; if (e.wm) e.wm.visible = false; } this.active = []; let tris = 0;
    const fine = this.maxL - 2;
    for (const k of out) { const e = this.entries.get(k); if (!e) continue; e.used = this.frameN; this.active.push(e); const c = e.data.center, x = c[0] - cam.x, y = c[1] - cam.y, z = c[2] - cam.z;
      if (e.tm) { e.tm.visible = true; e.tm.position.set(x, y, z); tris += 2048 + 512; const sh = this.q.shadow && e.data.L >= fine; e.tm.castShadow = e.tm.receiveShadow = sh; } if (e.wm) { e.wm.visible = true; e.wm.position.set(x, y, z); tris += 2048 + 512; } }
    this.processQueue(this.q.budget); this.evict();
    this.trees && this.trees.update(cam, 2); this.roadsR && this.showRoads && this.roadsR.update(cam, 2); if (this.roadsR) this.roadsR.group.visible = this.showRoads; if (this.far) { this.far.roads.visible = this.showRoads; this.far.rivers.visible = this.showRivers; }
    if (this.embed) { const dl = this.sunDir.dot(cam.clone().normalize()); this.embed.update(dt, cam, 1 - THREE.MathUtils.smoothstep(dl, -.15, .1), dl); } if (this.landing) this.landing.idleUpdate(dt);
    if (this.settleV) { const night = 1 - THREE.MathUtils.smoothstep(this.sunDir.dot(cam.clone().normalize()), -.15, .1); this.settleV.night = night; this.settleV.update(cam, this.sunDir); }
    this.stats = { patches: this.active.length, cached: this.entries.size, pending: this.reqs.size, tris: tris + (this.trees ? this.trees.count * 28 : 0) + (this.settleV ? this.settleV.tris : 0), genMs: this.genN ? this.genMs / this.genN : 0, trees: this.trees ? this.trees.count : 0, towns: this.settleV ? this.settleV.visible : 0 };
  }
  startLanding(id, opts) { return this.landing ? this.landing.start(id, opts) : false; } /* Pulido 63: tambien window.planetViewer.startLanding(id) */
  get landingState() { return this.landing ? this.landing.hud : null; }
  render() { this.r.render(this.scene, this.cam); }
  /* proyeccion a pantalla de un punto del sistema del planeta; devuelve null si queda detras o tapado por el planeta */
  screenOf(p, out = { x: 0, y: 0, d: 0 }) {
    const c = this.pos, R = this.R, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, dd = dx * dx + dy * dy + dz * dz || 1, t = -(c.x * dx + c.y * dy + c.z * dz) / dd;
    if (t > 0 && t < 1) { const qx = c.x + dx * t, qy = c.y + dy * t, qz = c.z + dz * t; if (Math.hypot(qx, qy, qz) < R * .997) return null; } // tapado por el planeta
    const rel = new V3(dx, dy, dz), q = rel.clone().applyQuaternion(this.cam.quaternion.clone().invert()); if (q.z > -.01) return null; const v = rel.applyMatrix4(this.cam.matrixWorldInverse).applyMatrix4(this.cam.projectionMatrix);
    out.x = (v.x * .5 + .5) * this.w; out.y = (1 - (v.y * .5 + .5)) * this.h; out.d = Math.sqrt(dd); return out;
  }
  /* datos de depuracion en el punto bajo la camara */
  probe() {
    const m = this.model; if (!m) return null; const dir = this.pos.clone().normalize(), c = m.cellInfo(dir.x, dir.y, dir.z), F = m.F, cl = { t: 0, m: 0, vw: 0 }, h = F.height(dir.x, dir.y, dir.z, 8); F.climate(dir.x, dir.y, dir.z, h, cl);
    let best = null, bd = 1e18; for (const s of m.settle.list) { const d = Math.acos(Math.min(1, dir.x * s.dir[0] + dir.y * s.dir[1] + dir.z * s.dir[2])) * this.R; if (d < bd) { bd = d; best = s; } }
    return { h, lat: Math.asin(dir.y) * 57.2958, lon: Math.atan2(dir.z, dir.x) * 57.2958, t: cl.t, m: cl.m, cont: c.cont, near: best, nearD: bd };
  }
  dispose() { this.clear(); this.terrainMat.dispose(); this.waterMat.dispose(); }
}
