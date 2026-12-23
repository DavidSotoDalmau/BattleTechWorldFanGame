import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildParts } from './buildingGeo.js';
import { FACTIONS } from './factions.js';

const TOD = {
  morning: { sky: '#9ec3e0', fog: '#b9cfe0', sun: '#ffe2b8', si: 2.2, sp: [-300, 220, 200], hemi: .9, win: 0 },
  noon: { sky: '#7fb2e6', fog: '#c7dcef', sun: '#fff6e6', si: 3, sp: [100, 480, 120], hemi: 1.1, win: 0 },
  sunset: { sky: '#d98a62', fog: '#d9a37e', sun: '#ffb070', si: 2.6, sp: [380, 230, 200], hemi: 1.1, win: .35, hc: '#e8e4ee' },
  night: { sky: '#070b18', fog: '#0b1022', sun: '#6a82c8', si: .35, sp: [-200, 300, 100], hemi: .25, win: 1.2 },
};
function winTex(emissive) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = emissive ? '#000' : '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const lit = ((x * 7 + y * 3 + 1) % 3) !== 0; g.fillStyle = emissive ? (lit ? '#ffd58a' : '#000') : '#26323d'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 34); if (!emissive) { g.fillStyle = '#4e6377'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 6); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = emissive ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export class Viewer {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true }); this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .5, 6000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6a645c, 1); this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -300; sc.right = sc.top = 300; sc.near = 10; sc.far = 1400; this.scene.add(this.hemi, this.sun, this.sun.target);
    this.mats = { win: new THREE.MeshStandardMaterial({ vertexColors: true, map: winTex(false), emissiveMap: winTex(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .75, metalness: .05 }),
      plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .05 }) };
    this.orbit = new OrbitControls(this.cam, canvas); this.orbit.maxPolarAngle = 1.5;
    this.keys = {}; this.yaw = 0; this.pitch = 0; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.onGround = false; this.mode = 'aerial'; this.worldGroup = null; this.canvas = canvas;
    addEventListener('keydown', (e) => { this.keys[e.code] = true; }); addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    canvas.addEventListener('click', () => { if (this.mode !== 'aerial') canvas.requestPointerLock?.(); });
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { this.yaw -= e.movementX * .0022; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * .0022)); } });
    addEventListener('resize', () => this.resize()); this.resize(); this.setTod('sunset'); this.last = performance.now(); this.fps = 60;
    this.r.setAnimationLoop(() => this.frame());
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  setTod(k) { const t = TOD[k]; this.tod = t; this.scene.background = new THREE.Color(t.sky); this.scene.fog = new THREE.Fog(t.fog, 400, this.fogFar || 2600); this.sun.color.set(t.sun); this.sun.intensity = t.si; this.sun.position.set(...t.sp); this.hemi.intensity = t.hemi; this.hemi.color.set(t.hc || t.sky); this.hemi.groundColor.set('#6a645c'); this.mats.win.emissiveIntensity = t.win; }
  setQuality(q) { this.quality = q; this.sun.castShadow = q !== 'low'; this.sun.shadow.mapSize.set(q === 'high' ? 4096 : 2048, q === 'high' ? 4096 : 2048); this.fogFar = q === 'low' ? 1400 : q === 'high' ? 3600 : 2600; this.scene.fog.far = this.fogFar; this.r.setPixelRatio(q === 'low' ? 1 : Math.min(devicePixelRatio, 2)); }

  load(world, dbgMode = 'none') {
    if (this.worldGroup) { this.scene.remove(this.worldGroup); this.worldGroup.traverse((o) => { o.geometry?.dispose?.(); }); }
    this.world = world; const F = FACTIONS[world.faction], g = new THREE.Group(); this.worldGroup = g; this.scene.add(g);
    g.add(this.terrainMesh(world, F, dbgMode)); g.add(this.waterMesh(world)); g.add(this.roadMesh(world)); this.buildingMeshes(world, F, g);
    if (dbgMode === 'parcels') g.add(this.parcelDebug(world));
    this.index(world); this.setCamera(this.mode, true);
  }
  terrainMesh(w, F, dbg) {
    const T = w.terrain, st = 2, n = Math.floor((T.n - 1) / st) + 1, pos = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), idx = [], c = new THREE.Color(), half = T.size / 2;
    const grass = new THREE.Color(F.id === 'steiner' ? '#5d6e52' : F.id === 'marik' ? '#9a9a62' : F.id === 'davion' ? '#6a8f4e' : '#587a46'), rock = new THREE.Color('#7b756c'), snow = new THREE.Color('#e9eef2'), sand = new THREE.Color('#bfb08a'), urban = new THREE.Color('#6d6a62');
    const dcol = ['#a0522d', '#d2b48c', '#cd5c5c', '#4682b4', '#9370db', '#708090', '#556b2f', '#daa520', '#2e8b57', '#00ced1'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + i * st * T.cell, z = -half + j * st * T.cell, h = T.heightAt(x, z), k = (j * n + i) * 3; pos[k] = x; pos[k + 1] = h; pos[k + 2] = z; const s = T.slopeAt(x, z), ty = T.typeAt(x, z);
      c.copy(grass); if (ty === 'shore' || ty === 'water') c.copy(sand); else if (ty === 'snow') c.copy(snow); else if (s > .4 || ty === 'mountain') c.copy(rock); else if (s > .22) c.lerp(rock, .5);
      const di = w.districtAt(x, z); if (di >= 0 && ty !== 'water') { c.lerp(urban, dbg === 'districts' ? 0 : .55); if (dbg === 'districts') c.set(dcol[['historical', 'residential_low', 'residential_high', 'commercial', 'government', 'industrial', 'military', 'cultural', 'park', 'spaceport'].indexOf(w.districts[di].type)]); if (w.districts[di].type === 'park') c.lerp(grass, .8); }
      c.multiplyScalar(.92 + .16 * ((Math.sin(x * .13) * Math.cos(z * .11)) * .5 + .5)); colr[k] = c.r; colr[k + 1] = c.g; colr[k + 2] = c.b; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, d = a + n, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; return m;
  }
  waterMesh(w) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w.terrain.size, w.terrain.size), new THREE.MeshStandardMaterial({ color: '#2d5f7a', roughness: .15, metalness: .1, transparent: true, opacity: .82 })); m.rotation.x = -Math.PI / 2; m.position.y = -.05; return m; }
  roadMesh(w) {
    const T = w.terrain, nodes = w.roads.nodes, pos = [], col = [], idx = [], cc = new THREE.Color(), COL = { main: '#2c2e33', residential: '#3a3c40', pedestrian: '#8a8478', industrial: '#34363a', military: '#2a2d2c', bridge: '#4a4c52' };
    const add = (A, B, wid, color, dy) => { const L = Math.hypot(B.x - A.x, B.z - A.z), steps = Math.max(1, Math.ceil(L / 8)), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * wid / 2, nz = ux * wid / 2; cc.set(color);
      for (let s = 0; s <= steps; s++) { const t = s / steps, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t, base = pos.length / 3; let y = T.heightAt(x, z) + dy; if (A.bridge) y = Math.max(.9, A.y + (B.y - A.y) * t) + dy + .6;
        pos.push(x + nx, y, z + nz, x - nx, y, z - nz); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); if (s) idx.push(base - 2, base, base - 1, base - 1, base, base + 1); } };
    for (const e of w.roads.edges) { const A = { ...nodes[e.a], bridge: e.bridge }, B = nodes[e.b]; if (e.bridge) { A.y = Math.max(A.y, 1.2); const Bb = { ...B, y: Math.max(B.y, 1.2) }; add(A, Bb, e.width, COL.bridge, .15); } else { add(A, B, e.width + 4, '#8c877c', .07); add(A, B, e.width, COL[e.type] || COL.residential, .13); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; return m; }
  buildingMeshes(w, F, group) {
    const pal = F.palette, chunks = new Map(), CH = 200;
    for (const b of w.buildings) { const parts = buildParts(b, pal, F), rot = new THREE.Matrix4().makeRotationY(b.rotation), tr = new THREE.Matrix4().makeTranslation(b.position.x, b.position.y, b.position.z), M = tr.multiply(rot);
      const key = Math.floor(b.position.x / CH) + ',' + Math.floor(b.position.z / CH); let c = chunks.get(key); if (!c) chunks.set(key, c = { win: [], plain: [], roof: [] });
      if (b.foundation.depth > .3) { const fg = new THREE.BoxGeometry(b.dimensions.width, b.foundation.depth + .6, b.dimensions.depth); fg.translate(0, -b.foundation.depth / 2 + .3 - .0, 0); const fa = fg.toNonIndexed(); const cl = new THREE.Color('#77736a'), ar = new Float32Array(fa.attributes.position.count * 3); for (let i = 0; i < ar.length; i += 3) { ar[i] = cl.r; ar[i + 1] = cl.g; ar[i + 2] = cl.b; } fa.setAttribute('color', new THREE.BufferAttribute(ar, 3)); fa.applyMatrix4(M); c.plain.push(fa); }
      for (const p of parts) { const gg = p.geo.clone(); gg.applyMatrix4(M); c[p.kind].push(gg); } }
    this.chunks = [];
    for (const [k, c] of chunks) for (const kind of ['win', 'plain', 'roof']) { if (!c[kind].length) continue; const geo = mergeGeometries(c[kind], false); if (!geo) continue; const m = new THREE.Mesh(geo, this.mats[kind]); m.castShadow = true; m.receiveShadow = true; group.add(m); }
  }
  parcelDebug(w) { const pts = []; for (const b of w.buildings) { const { width: a, depth: d } = b.dimensions, c = Math.cos(b.rotation), s = Math.sin(b.rotation), p = b.position, cn = [[-a / 2, -d / 2], [a / 2, -d / 2], [a / 2, d / 2], [-a / 2, d / 2]].map(([x, z]) => [p.x + x * c + z * s, p.y + .6, p.z - x * s + z * c]); for (let i = 0; i < 4; i++) pts.push(...cn[i], ...cn[(i + 1) % 4]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffe14a })); }
  /* indice espacial para colisiones del jugador */
  index(w) { this.grid = new Map(); const K = 40; this.K = K; for (const b of w.buildings) { if (b.tactical.traversable) continue; const R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 2; for (let i = Math.floor((b.position.x - R) / K); i <= Math.floor((b.position.x + R) / K); i++) for (let j = Math.floor((b.position.z - R) / K); j <= Math.floor((b.position.z + R) / K); j++) { const k = i + ',' + j; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(b); } } }
  collide(p, r) { const K = this.K, l = this.grid.get(Math.floor(p.x / K) + ',' + Math.floor(p.z / K)); if (!l) return; for (const b of l) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = p.x - b.position.x, dz = p.z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c, hw = b.dimensions.width / 2 + r, hd = b.dimensions.depth / 2 + r;
      if (Math.abs(lx) < hw && Math.abs(lz) < hd && p.y < b.position.y + b.dimensions.height) { const px = hw - Math.abs(lx), pz = hd - Math.abs(lz); let nx = 0, nz = 0; if (px < pz) nx = Math.sign(lx) * px; else nz = Math.sign(lz) * pz; p.x += nx * c + nz * s; p.z += -nx * s + nz * c; } } }

  setCamera(mode, reset) {
    this.mode = mode; this.orbit.enabled = mode === 'aerial'; if (document.pointerLockElement && mode === 'aerial') document.exitPointerLock();
    const w = this.world; if (!w) return;
    if (mode === 'aerial') { if (reset) { this.cam.position.set(w.core.x + 500, 650, w.core.z + 700); this.orbit.target.set(w.core.x, 20, w.core.z); this.orbit.update(); } }
    else if (mode === 'walk') { const s = w.spawns.player; this.pos.set(s.x, s.y + 3, s.z); this.vel.set(0, 0, 0); this.yaw = 0; this.pitch = 0; }
    else if (mode === 'fly') { this.pos.set(w.core.x, w.terrain.heightAt(w.core.x, w.core.z) + 60, w.core.z - 200); this.yaw = Math.PI; this.pitch = -.2; }
  }
  step(dt) {
    if (this.mode === 'aerial') { this.orbit.update(); return; }
    const k = this.keys, f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), sprint = k.ShiftLeft || k.ShiftRight;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    if (this.mode === 'fly') { const sp = (sprint ? 220 : 70) * dt, fy = Math.sin(this.pitch), fc = Math.cos(this.pitch); this.pos.x += (fx * fc * f + rx * s) * sp; this.pos.z += (fz * fc * f + rz * s) * sp; this.pos.y += (fy * f + ((k.Space ? 1 : 0) - (k.ControlLeft ? 1 : 0))) * sp; }
    else { const sp = sprint ? 8.5 : 4.5, ground = this.world.terrain.heightAt(this.pos.x, this.pos.z), eye = 1.7; const tx = (fx * f + rx * s) * sp, tz = (fz * f + rz * s) * sp, a = this.onGround ? 14 : 3; this.vel.x += (tx - this.vel.x) * Math.min(1, a * dt); this.vel.z += (tz - this.vel.z) * Math.min(1, a * dt);
      if (k.Space && this.onGround) { this.vel.y = 6; this.onGround = false; } this.vel.y -= 18 * dt; const old = ground; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vel.y * dt;
      const q = { x: this.pos.x, y: this.pos.y - eye, z: this.pos.z }; this.collide(q, .45); this.pos.x = q.x; this.pos.z = q.z;
      const g2 = this.world.terrain.heightAt(this.pos.x, this.pos.z), slope = this.world.terrain.slopeAt(this.pos.x, this.pos.z); if (this.pos.y - eye <= Math.max(g2, .05)) { if (this.vel.y < -14) this.fallDamage = (this.fallDamage || 0) + (-this.vel.y - 14) * 4; this.pos.y = Math.max(g2, .05) + eye; this.vel.y = Math.max(0, this.vel.y); this.onGround = true; } else this.onGround = false; if (slope > .9) { /* limite de pendiente */ this.pos.x -= this.vel.x * dt; this.pos.z -= this.vel.z * dt; } }
    this.cam.position.copy(this.pos); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
  frame() { const now = performance.now(), dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.fps += (1 / Math.max(dt, 1e-3) - this.fps) * .1; this.step(dt);
    if (this.world) { this.sun.target.position.set(this.cam.position.x, 0, this.cam.position.z); this.sun.position.set(this.cam.position.x + this.tod.sp[0], this.tod.sp[1], this.cam.position.z + this.tod.sp[2]); }
    this.r.render(this.scene, this.cam); }
}
