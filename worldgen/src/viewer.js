import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildParts, mk } from './buildingGeo.js';
import { FACTIONS } from './factions.js';
import { addDetail } from './materials.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const TOD = {
  morning: { zen: '#5d8fc4', sky: '#9ec3e0', fog: '#b9cfe0', sun: '#ffe2b8', si: 2.2, sp: [-300, 220, 200], hemi: .9, win: 0 },
  noon: { zen: '#3f7fd0', sky: '#7fb2e6', fog: '#c7dcef', sun: '#fff6e6', si: 3, sp: [100, 480, 120], hemi: 1.1, win: 0 },
  sunset: { zen: '#3a4f8a', sky: '#d98a62', fog: '#d9a37e', sun: '#ffb070', si: 2.6, sp: [380, 230, 200], hemi: 1.1, win: .35, hc: '#e8e4ee' },
  night: { zen: '#050a1c', sky: '#0d1530', fog: '#141c38', sun: '#7f98e0', si: .9, sp: [-200, 300, 100], hemi: .55, hc: '#44507a', win: .55 },
};
function winTex(kind) { // 'c' color, 'e' emisiva, 'rm' rugosidad(G)/metal(B)
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = kind === 'e' ? '#000' : kind === 'rm' ? 'rgb(0,235,0)' : '#ffffff'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const X = x * 128 + 26, Y = y * 128 + 22, W = 76, H = 74, lit = ((x * 7 + y * 3 + 1) % 3) !== 0;
    if (kind === 'e') { if (lit) { const gr = g.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, '#ffe3a6'); gr.addColorStop(1, '#e0a460'); g.fillStyle = gr; g.fillRect(X + 3, Y + 3, W - 6, H - 6); g.fillStyle = '#000'; g.fillRect(X + W / 2 - 1.5, Y, 3, H); g.fillRect(X, Y + H * .38, W, 3); } continue; }
    if (kind === 'rm') { g.fillStyle = 'rgb(0,18,200)'; g.fillRect(X, Y, W, H); continue; }
    g.fillStyle = '#9a9a98'; g.fillRect(X - 5, Y - 5, W + 10, H + 10); // marco
    const gr = g.createLinearGradient(X, Y, X + W, Y + H); gr.addColorStop(0, '#41566b'); gr.addColorStop(.5, '#1d2a37'); gr.addColorStop(1, '#2d4054'); g.fillStyle = gr; g.fillRect(X, Y, W, H);
    g.fillStyle = '#b8b8b4'; g.fillRect(X + W / 2 - 1.5, Y, 3, H); g.fillRect(X, Y + H * .38, W, 3); g.fillStyle = '#6e6e6a'; g.fillRect(X - 8, Y + H + 5, W + 16, 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = kind === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }

function glassTex(emissive) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = emissive ? '#000' : '#9fb4c4'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const lit = ((x * 5 + y * 3) % 4) === 0; if (emissive) { if (lit) { g.fillStyle = '#ffe0a0'; g.fillRect(x * 32 + 2, y * 16 + 2, 28, 12); } } else { g.fillStyle = (x + y) % 3 ? '#3d5a72' : '#4c6e88'; g.fillRect(x * 32 + 2, y * 16 + 2, 28, 12); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = emissive ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const SKY_VS = 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_FS = 'uniform vec3 top,hor,sunC,sunD;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(normalize(vP),normalize(sunD)),0.);c+=sunC*(pow(s,600.)*2.+pow(s,8.)*.25);gl_FragColor=vec4(c,1.);}';
export class Viewer {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true }); this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .5, 6000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6a645c, 1); this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -300; sc.right = sc.top = 300; sc.near = 10; sc.far = 1400; this.scene.add(this.hemi, this.sun, this.sun.target);
    this.mats = { win: new THREE.MeshStandardMaterial({ vertexColors: true, map: winTex('c'), emissiveMap: winTex('e'), roughnessMap: winTex('rm'), metalnessMap: winTex('rm'), emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1 }),
      plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, map: glassTex(false), emissiveMap: glassTex(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .22, metalness: .55 }), roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .05 }) };
    this.pmrem = new THREE.PMREMGenerator(this.r); this.wet = { value: .5 }; this.neon = { value: 0 };
    this.orbit = new OrbitControls(this.cam, canvas); this.orbit.maxPolarAngle = 1.5;
    this.keys = {}; this.yaw = 0; this.pitch = 0; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.onGround = false; this.mode = 'aerial'; this.worldGroup = null; this.canvas = canvas;
    addEventListener('keydown', (e) => { this.keys[e.code] = true; }); addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    canvas.addEventListener('click', () => { if (this.mode !== 'aerial') canvas.requestPointerLock?.(); });
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { this.yaw -= e.movementX * .0022; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * .0022)); } });
    addEventListener('resize', () => this.resize()); this.resize(); this.sky = new THREE.Mesh(new THREE.SphereGeometry(4800, 24, 12), new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() } } })); this.sky.renderOrder = -1; this.scene.add(this.sky); this.setTod('sunset'); this.last = performance.now(); this.fps = 60;
    this.r.setAnimationLoop(() => this.frame());
  }
  updateEnv(t) { if (!this.sky || !this.pmrem) return; const p = this.sky.position.clone(); this.sky.position.set(0, 0, 0); const sc = new THREE.Scene(); sc.add(this.sky); const rt = this.pmrem.fromScene(sc, 0.02, 1, 9000); this.scene.add(this.sky); this.sky.position.copy(p); this.scene.environment?.dispose?.(); this.scene.environment = rt.texture; this.wet.value = t.win > 1 ? .9 : t.win > 0 ? .55 : .25; const k = t.win > 1 ? .5 : t.win > 0 ? .9 : 1; for (const m of Object.values(this.mats || {})) m.envMapIntensity = k; if (this.extraMats) for (const m of this.extraMats) m.envMapIntensity = k; }
  setupMaterials(F) {
    const brick = ['steiner', 'davion', 'marik'].includes(F.id), M = this.mats;
    this.extraMats = []; this.neon.value = ['kurita', 'liao'].includes(F.id) ? 1 : 0;
    addDetail(M.win, { a: brick ? 'brick_wall_02' : 'concrete_wall_008', scaleA: brick ? .45 : .35, str: .95, nk: 1, streak: .7, fade: 320 });
    addDetail(M.plain, { a: 'concrete_wall_008', scaleA: .3, str: .9, nk: 1, streak: .6, fade: 300 });
    addDetail(M.roof, { a: 'roof_tiles_14', scaleA: .45, str: .95, nk: 1, fade: 300 });
    addDetail(M.glass, { a: 'concrete_wall_008', scaleA: .5, str: .2, nk: 0, streak: .5, fade: 200 });
    M.glass.envMapIntensity = 1.6; M.glass.needsUpdate = M.win.needsUpdate = M.plain.needsUpdate = M.roof.needsUpdate = true;
  }
  initFx() {
    if (this.composer) return; const sz = this.r.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.r, rt); this.composer.setPixelRatio(this.r.getPixelRatio()); this.passRender = new RenderPass(this.scene, this.cam); this.composer.addPass(this.passRender);
    this.passSsao = new SSAOPass(this.scene, this.cam, sz.x, sz.y); this.passSsao.kernelRadius = 6; this.passSsao.minDistance = .004; this.passSsao.maxDistance = .08; this.composer.addPass(this.passSsao);
    this.passBloom = new UnrealBloomPass(sz, .3, .35, 1.4); this.composer.addPass(this.passBloom); this.composer.addPass(new OutputPass());
  }
  applyFx() { const q = this.quality; this.useFx = q !== 'low'; if (!this.useFx) return; this.initFx(); this.passSsao.enabled = q === 'high'; this.passBloom.enabled = true; this.passBloom.strength = this.tod && this.tod.win > .3 ? .32 : .15; }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.composer?.setSize(w, h); }
  setTod(k) { const t = TOD[k]; this.tod = t; this.scene.background = new THREE.Color(t.fog); const u = this.sky.material.uniforms; u.top.value.set(t.zen || t.sky); u.hor.value.set(t.fog); u.sunC.value.set(t.sun).multiplyScalar(.6); u.sunD.value.set(...t.sp); this.updateEnv(t); this.applyFx?.(); this.scene.fog = new THREE.Fog(t.fog, 400, this.fogFar || 2600); this.sun.color.set(t.sun); this.sun.intensity = t.si; this.sun.position.set(...t.sp); this.hemi.intensity = t.hemi; this.hemi.color.set(t.hc || t.sky); this.hemi.groundColor.set('#6a645c'); this.mats.win.emissiveIntensity = t.win; this.mats.glass.emissiveIntensity = t.win; }
  setQuality(q) { this.quality = q; queueMicrotask(() => this.applyFx()); this.sun.castShadow = q !== 'low'; this.sun.shadow.mapSize.set(q === 'high' ? 4096 : 2048, q === 'high' ? 4096 : 2048); this.fogFar = q === 'low' ? 1400 : q === 'high' ? 3600 : 2600; this.scene.fog.far = this.fogFar; this.r.setPixelRatio(q === 'low' ? 1 : Math.min(devicePixelRatio, 2)); }

  load(world, dbgMode = 'none') {
    if (this.worldGroup) { this.scene.remove(this.worldGroup); this.worldGroup.traverse((o) => { o.geometry?.dispose?.(); }); }
    this.world = world; const F = FACTIONS[world.faction], g = new THREE.Group(); this.worldGroup = g; this.scene.add(g);
    this.setupMaterials(F); g.add(this.terrainMesh(world, F, dbgMode)); g.add(this.waterMesh(world)); g.add(this.roadMesh(world)); this.buildingMeshes(world, F, g);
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
    const tm = addDetail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { a: 'grass_path_2', b: 'rock_boulder_cracked', scaleA: .22, scaleB: .12, str: .9, nk: 1, fade: 380 }); (this.extraMats || (this.extraMats = [])).push(tm); const m = new THREE.Mesh(g, tm); m.receiveShadow = true; return m;
  }
  waterMesh(w) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w.terrain.size, w.terrain.size), new THREE.MeshStandardMaterial({ color: '#2d5f7a', roughness: .06, metalness: .25, transparent: true, opacity: .86 })); m.rotation.x = -Math.PI / 2; m.position.y = -.05; return m; }
  roadMesh(w) {
    const T = w.terrain, nodes = w.roads.nodes, pos = [], col = [], idx = [], cc = new THREE.Color(), COL = { main: '#4a4d54', residential: '#585a5f', pedestrian: '#9a9488', industrial: '#505358', military: '#464a47', bridge: '#62656c' };
    const add = (A, B, wid, color, dy) => { const L = Math.hypot(B.x - A.x, B.z - A.z), steps = Math.max(1, Math.ceil(L / 8)), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * wid / 2, nz = ux * wid / 2; cc.set(color);
      for (let s = 0; s <= steps; s++) { const t = s / steps, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t, base = pos.length / 3; let y = T.heightAt(x, z) + dy; if (A.bridge) y = Math.max(.9, A.y + (B.y - A.y) * t) + dy + .6;
        pos.push(x + nx, y, z + nz, x - nx, y, z - nz); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); if (s) idx.push(base - 2, base, base - 1, base - 1, base, base + 1); } };
    for (const e of w.roads.edges) { const A = { ...nodes[e.a], bridge: e.bridge }, B = nodes[e.b]; if (e.bridge) { A.y = Math.max(A.y, 1.2); const Bb = { ...B, y: Math.max(B.y, 1.2) }; add(A, Bb, e.width, COL.bridge, .15); } else { add(A, B, e.width + 3, '#a39e92', .07); add(A, B, e.width, COL[e.type] || COL.residential, .13); } }
    /* marcas viales: linea central discontinua en vias anchas */
    for (const e of w.roads.edges) { if (e.width < 10 || e.pedestrian) continue; const A = nodes[e.a], B = nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * .14, nz = ux * .14; cc.set('#d8d2a6');
      for (let t = 1; t < L - 4; t += 7) { const x0 = A.x + ux * t, z0 = A.z + uz * t, x1 = x0 + ux * 3.2, z1 = z0 + uz * 3.2, y0 = (e.bridge ? Math.max(1.2, A.y + (B.y - A.y) * t / L) + .75 : T.heightAt(x0, z0)) + .19, y1 = (e.bridge ? Math.max(1.2, A.y + (B.y - A.y) * (t + 3.2) / L) + .75 : T.heightAt(x1, z1)) + .19, base = pos.length / 3;
        pos.push(x0 + nx, y0, z0 + nz, x0 - nx, y0, z0 - nz, x1 + nx, y1, z1 + nz, x1 - nx, y1, z1 - nz); for (let k = 0; k < 4; k++) col.push(cc.r, cc.g, cc.b); idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0); }
    const m = new THREE.Mesh(g, addDetail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { a: 'asphalt_02', b: 'concrete_pavement', selB: true, scaleA: .22, scaleB: .3, str: .95, nk: 1, fade: 260, wet: this.wet, neon: this.neon })); m.receiveShadow = true; return m; }
  buildingMeshes(w, F, group) {
    const pal = F.palette, chunks = new Map(), CH = 200;
    const toNI = (fa, color) => { const cl = new THREE.Color(color), ar = new Float32Array(fa.attributes.position.count * 3); for (let i = 0; i < ar.length; i += 3) { ar[i] = cl.r; ar[i + 1] = cl.g; ar[i + 2] = cl.b; } fa.setAttribute('color', new THREE.BufferAttribute(ar, 3)); return fa; };
    for (const b of w.buildings) { const parts = buildParts(b, pal, F), M = new THREE.Matrix4().makeTranslation(b.position.x, b.position.y, b.position.z).multiply(new THREE.Matrix4().makeRotationY(b.rotation));
      const key = Math.floor(b.position.x / CH) + ',' + Math.floor(b.position.z / CH); let c = chunks.get(key); if (!c) chunks.set(key, c = { x: (Math.floor(b.position.x / CH) + .5) * CH, z: (Math.floor(b.position.z / CH) + .5) * CH, lod0: { win: [], glass: [], plain: [], roof: [] }, lod1: { win: [], glass: [], plain: [], roof: [] } });
      if (b.foundation.depth > .3) { const fg = new THREE.BoxGeometry(b.dimensions.width, b.foundation.depth + .6, b.dimensions.depth); fg.translate(0, -b.foundation.depth / 2 + .3, 0); const fa = toNI(fg.toNonIndexed(), '#77736a'); fa.applyMatrix4(M); c.lod0.plain.push(fa); c.lod1.plain.push(fa.clone()); }
      parts.forEach((p, i) => { const gg = p.geo.clone(); { const ps = gg.attributes.position, cl = gg.attributes.color; if (cl && ps) for (let q = 0; q < ps.count; q++) { const ao = .6 + .4 * Math.min(1, Math.max(0, ps.getY(q) / 7)); cl.setXYZ(q, cl.getX(q) * ao, cl.getY(q) * ao, cl.getZ(q) * ao); } } gg.applyMatrix4(M); c.lod0[p.kind].push(gg); if (i < 2) c.lod1[p.kind].push(gg.clone()); }); }
    this.chunks = [];
    for (const c of chunks.values()) { const rec = { x: c.x, z: c.z, lod0: [], lod1: [] };
      for (const lod of ['lod0', 'lod1']) for (const kind of ['win', 'glass', 'plain', 'roof']) { const arr = c[lod][kind]; if (!arr.length) continue; const geo = mergeGeometries(arr, false); if (!geo) continue; const m = new THREE.Mesh(geo, this.mats[kind]); m.castShadow = lod === 'lod0'; m.receiveShadow = true; m.visible = lod === 'lod0'; group.add(m); rec[lod].push(m); }
      this.chunks.push(rec); }
    this.propMeshes(w, F, group);
  }
  propMeshes(w, F, group) {
    const KINDS = { conifer: (g) => { g.cone(0, 1.5, 0, 2.2, 5, '#2f5a3a', 7); g.cone(0, 4, 0, 1.7, 4.2, '#376a42', 7); g.cone(0, 6.2, 0, 1.2, 3.4, '#3f7a4a', 7); g.cyl(0, 0, 0, .25, 1.6, '#4a3426', 'plain', 5); },
      broadleaf: (g) => { g.cyl(0, 0, 0, .3, 3, '#4a3426', 'plain', 6); g.dome(0, 2.6, 0, 2.6, '#4f7d3a'); g.dome(.8, 3.4, .4, 1.9, '#5f8f45'); }, cherry: (g) => { g.cyl(0, 0, 0, .3, 2.6, '#3e2c22', 'plain', 6); g.dome(0, 2.2, 0, 2.6, '#f2a2bd'); g.dome(.9, 3, .3, 1.8, '#f7bcd0'); },
      willow: (g) => { g.cyl(0, 0, 0, .3, 3.2, '#4a3a28', 'plain', 6); g.dome(0, 3, 0, 2.8, '#7a9a52'); g.cone(0, 0.2, 0, 3.1, 3.1, '#86a45a', 10); }, cypress: (g) => { g.cyl(0, 0, 0, .2, 1, '#4a3426', 'plain', 5); g.cone(0, 1, 0, 1.1, 9, '#2e4a32', 8); } };
    const by = {}; for (const p of w.props) if (p.type === 'tree') (by[p.kind] || (by[p.kind] = [])).push(p);
    const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), pos = new THREE.Vector3();
    for (const [k, list] of Object.entries(by)) { const g = mk({}); KINDS[k](g); const geo = mergeGeometries(g.parts.map((p) => p.geo), false); const im = new THREE.InstancedMesh(geo, this.mats.plain, list.length);
      list.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); sc.set(p.s, p.s, p.s); tmp.compose(pos.set(p.x, p.y - .1, p.z), q, sc); im.setMatrixAt(i, tmp); }); im.castShadow = this.quality !== 'low'; im.frustumCulled = false; group.add(im); }
    const lamps = w.props.filter((p) => p.type === 'lamp');
    if (lamps.length) { const g = mk({}); g.cyl(0, 0, 0, .09, 6.2, '#3a3d42', 'plain', 5); g.box(0, 6.1, .6, .14, .12, 1.4, '#3a3d42', 'plain'); const geo = mergeGeometries(g.parts.map((p) => p.geo), false); const im = new THREE.InstancedMesh(geo, this.mats.plain, lamps.length);
      const hg = new THREE.SphereGeometry(.22, 8, 6); const hm = new THREE.InstancedMesh(hg, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), lamps.length); this.lampMat = hm.material;
      const bn = lamps.filter((p) => p.banner), bg = new THREE.PlaneGeometry(1.1, 3.4), bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: F.palette.banner[0], side: THREE.DoubleSide, roughness: .8 }), bn.length || 1); bm.count = bn.length; let bi = 0;
      lamps.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); tmp.compose(pos.set(p.x, p.y, p.z), q, sc.set(1, 1, 1)); im.setMatrixAt(i, tmp); const hp = new THREE.Vector3(0, 6.05, 1.25).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z)); tmp.compose(hp, new THREE.Quaternion(), sc.set(1, 1, 1)); hm.setMatrixAt(i, tmp);
        if (p.banner) { const bp = new THREE.Vector3(0, 3.6, .25).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z)); const qq = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2)); tmp.compose(bp, qq, sc.set(1, 1, 1)); bm.setMatrixAt(bi++, tmp); } });
      im.castShadow = true; im.frustumCulled = false; hm.frustumCulled = false; bm.frustumCulled = false; group.add(im, hm, bm); }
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
  frame() { this.r.info.autoReset = false; this.r.info.reset(); const now = performance.now(), dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.fps += (1 / Math.max(dt, 1e-3) - this.fps) * .1; this.step(dt);
    if (this.world) { this.sun.target.position.set(this.cam.position.x, 0, this.cam.position.z); this.sun.position.set(this.cam.position.x + this.tod.sp[0], this.tod.sp[1], this.cam.position.z + this.tod.sp[2]); }
    this.sky.position.copy(this.cam.position); if (this.chunks && (this.lodK = ((this.lodK || 0) + 1) % 10) === 0) for (const c of this.chunks) { const far = Math.hypot(c.x - this.cam.position.x, c.z - this.cam.position.z) > (this.quality === 'low' ? 380 : 560); for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; }
    if (this.useFx && this.composer) this.composer.render(dt); else this.r.render(this.scene, this.cam); }
}
