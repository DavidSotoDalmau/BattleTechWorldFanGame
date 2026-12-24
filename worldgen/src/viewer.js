import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildParts, mk } from './buildingGeo.js';
import { FACTIONS } from './factions.js';
import { addDetail } from './materials.js';
import { roadSdf } from './roadSdf.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const TOD = {
  morning: { ex: .92, zen: '#5d8fc4', sky: '#9ec3e0', fog: '#b9cfe0', sun: '#ffe2b8', si: 2.2, sp: [-300, 220, 200], hemi: .9, win: 0 },
  noon: { ex: .78, zen: '#3f7fd0', sky: '#7fb2e6', fog: '#c7dcef', sun: '#fff6e6', si: 3, sp: [100, 480, 120], hemi: 1.1, win: 0 },
  sunset: { zen: '#3a4f8a', sky: '#d98a62', fog: '#d9a37e', sun: '#ffb070', si: 2.6, sp: [380, 230, 200], hemi: 1.1, win: .35, hc: '#e8e4ee' },
  night: { zen: '#050a1c', sky: '#0d1530', fog: '#141c38', sun: '#7f98e0', si: .9, sp: [-200, 300, 100], hemi: .55, hc: '#44507a', win: .55 },
};
const H32 = (x, y, s) => { let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function winTex(kind) { // 'c' color, 'e' emisiva, 'rm' rugosidad(G)/metal(B); 8x8 ventanas con encendido aleatorio por planta y ventana
  const N = 8, C = 128, S = N * C, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = kind === 'e' ? '#000' : kind === 'rm' ? 'rgb(0,235,0)' : '#ffffff'; g.fillRect(0, 0, S, S);
  const WARM = ['#ffd9a0', '#ffe9c4', '#fff4e0', '#ffc880', '#ffb070', '#cfe3ff', '#fff0b8'];
  for (let y = 0; y < N; y++) { const rowB = Math.pow(H32(0, y, 3), 1.6); for (let x = 0; x < N; x++) { const X = x * C + 26, Y = y * C + 22, W = 76, H = 74, colB = H32(x, 0, 5) * .25, lit = H32(x, y, 1) < .08 + rowB * .55 + colB;
    if (kind === 'e') { if (lit) { const col = WARM[Math.floor(H32(x, y, 2) * WARM.length)], br = .45 + H32(x, y, 4) * .55; g.globalAlpha = br; g.fillStyle = col; g.fillRect(X + 3, Y + 3, W - 6, H - 6);
        const cur = H32(x, y, 6); if (cur < .3) { g.globalAlpha = .75; g.fillStyle = '#1a1208'; g.fillRect(X + 3, Y + 3, W - 6, (H - 6) * (.3 + cur * 1.2)); } g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(X + W / 2 - 1.5, Y, 3, H); g.fillRect(X, Y + H * .38, W, 3); } continue; }
    if (kind === 'rm') { g.fillStyle = 'rgb(0,18,200)'; g.fillRect(X, Y, W, H); continue; }
    g.fillStyle = '#9a9a98'; g.fillRect(X - 5, Y - 5, W + 10, H + 10);
    const gr = g.createLinearGradient(X, Y, X + W, Y + H); gr.addColorStop(0, '#41566b'); gr.addColorStop(.5, '#1d2a37'); gr.addColorStop(1, '#2d4054'); g.fillStyle = gr; g.fillRect(X, Y, W, H);
    g.fillStyle = '#b8b8b4'; g.fillRect(X + W / 2 - 1.5, Y, 3, H); g.fillRect(X, Y + H * .38, W, 3); g.fillStyle = '#6e6e6a'; g.fillRect(X - 8, Y + H + 5, W + 16, 5); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = kind === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }

function bannerTex(F) { const W = 256, H = 768, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), [c0, c1] = F.palette.banner;
  g.fillStyle = c0; g.fillRect(0, 0, W, H);
  const bc = document.createElement('canvas'); bc.width = W; bc.height = H; const b = bc.getContext('2d'); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 4) { b.fillStyle = (y / 4) % 2 ? '#a0a0a0' : '#606060'; b.fillRect(0, y, W, 2); } for (let x = 0; x < W; x += 4) { b.fillStyle = (x / 4) % 2 ? 'rgba(200,200,200,.5)' : 'rgba(40,40,40,.5)'; b.fillRect(x, 0, 2, H); }
  g.globalAlpha = .13; for (let y = 0; y < H; y += 4) { g.fillStyle = y % 8 ? '#000' : '#fff'; g.fillRect(0, y, W, 1); } for (let x = 0; x < W; x += 4) { g.fillStyle = x % 8 ? '#000' : '#fff'; g.fillRect(x, 0, 1, H); } g.globalAlpha = 1;
  g.strokeStyle = c1; g.lineWidth = 8; g.strokeRect(14, 14, W - 28, H - 70); g.lineWidth = 2; g.strokeRect(26, 26, W - 52, H - 94);
  const cx = W / 2, cy = 250, R = 78; g.fillStyle = c1; g.strokeStyle = c1; g.lineWidth = 7; const id = F.id;
  g.beginPath(); g.arc(cx, cy, R + 16, 0, 7); g.stroke();
  if (id === 'kurita') { g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 52, cy + 52); g.bezierCurveTo(cx - 90, cy, cx + 10, cy + 5, cx - 5, cy - 32); g.bezierCurveTo(cx - 18, cy - 62, cx + 52, cy - 68, cx + 54, cy - 28); g.stroke(); g.beginPath(); g.moveTo(cx + 54, cy - 28); g.lineTo(cx + 76, cy - 22); g.lineTo(cx + 58, cy - 6); g.fill(); g.lineWidth = 5; for (const [dx, dy] of [[-30, 28], [10, 18], [-2, -18]]) { g.beginPath(); g.moveTo(cx + dx, cy + dy); g.lineTo(cx + dx + 14, cy + dy + 12); g.stroke(); } }
  else if (id === 'steiner') { for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.beginPath(); g.moveTo(cx + Math.cos(a - .12) * 40, cy + Math.sin(a - .12) * 40); g.lineTo(cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6)); g.lineTo(cx + Math.cos(a + .12) * 40, cy + Math.sin(a + .12) * 40); g.fill(); } g.beginPath(); g.arc(cx, cy, 36, 0, 7); g.fillStyle = c0; g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(cx - 18, cy - 20); g.lineTo(cx + 18, cy - 20); g.lineTo(cx + 12, cy + 18); g.lineTo(cx - 12, cy + 18); g.fill(); }
  else if (id === 'davion') { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r2 = k % 2 ? R - 8 : R + 4; g.beginPath(); g.moveTo(cx + Math.cos(a - .1) * 34, cy + Math.sin(a - .1) * 34); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.lineTo(cx + Math.cos(a + .1) * 34, cy + Math.sin(a + .1) * 34); g.fill(); } g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill(); g.fillStyle = c0; g.fillRect(cx - 4, cy - 58, 8, 90); g.fillRect(cx - 20, cy - 24, 40, 7); }
  else if (id === 'liao') { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, r2 = k % 2 ? 26 : R + 6; g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); } g.closePath(); g.fill(); g.beginPath(); g.arc(cx, cy, 18, 0, 7); g.fillStyle = c0; g.fill(); }
  else { g.beginPath(); g.moveTo(cx, cy + 50); g.lineTo(cx - 80, cy - 40); g.lineTo(cx - 40, cy - 22); g.lineTo(cx - 52, cy + 8); g.lineTo(cx - 20, cy - 10); g.lineTo(cx, cy + 20); g.lineTo(cx + 20, cy - 10); g.lineTo(cx + 52, cy + 8); g.lineTo(cx + 40, cy - 22); g.lineTo(cx + 80, cy - 40); g.closePath(); g.fill(); g.beginPath(); g.arc(cx, cy - 44, 14, 0, 7); g.fill(); }
  g.fillStyle = c1; for (let k = 0; k < 5; k++) { g.fillRect(cx - 60 + k * 30, 420, 14, 14 + (k % 2) * 30); } g.fillRect(cx - 60, 540, 120, 10); g.fillRect(cx - 40, 570, 80, 8);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, H); g.lineTo(W / 2, H - 70); g.lineTo(W, H); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
  const map = new THREE.CanvasTexture(c), bump = new THREE.CanvasTexture(bc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { map, bump }; }
function glassTex(emissive) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = emissive ? '#000' : '#cfd6dc'; g.fillRect(0, 0, 256, 256);
  const WARM = ['#ffd9a0', '#ffe9c4', '#fff4e0', '#ffc880', '#cfe3ff'];
  for (let y = 0; y < 8; y++) { const rowB = Math.pow(H32(1, y, 13), 1.6); for (let x = 0; x < 8; x++) { const lit = H32(x, y, 11) < .06 + rowB * .5;
    if (emissive) { if (lit) { g.globalAlpha = .45 + H32(x, y, 14) * .55; g.fillStyle = WARM[Math.floor(H32(x, y, 12) * WARM.length)]; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); g.globalAlpha = 1; } }
    else { const gr = g.createLinearGradient(0, y * 32, 0, y * 32 + 32); gr.addColorStop(0, H32(x, y, 15) < .3 ? '#8fb4cf' : '#a9c8de'); gr.addColorStop(1, '#6f97b8'); g.fillStyle = gr; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = emissive ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const SKY_VS = 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_FS = 'uniform vec3 top,hor,sunC,sunD;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(normalize(vP),normalize(sunD)),0.);c+=sunC*(pow(s,600.)*2.+pow(s,8.)*.25);gl_FragColor=vec4(c,1.);}';
export class Viewer {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true }); this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .5, 6000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6a645c, 1); this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .5;
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -300; sc.right = sc.top = 300; sc.near = 10; sc.far = 1400; this.scene.add(this.hemi, this.sun, this.sun.target);
    this.mats = { win: new THREE.MeshStandardMaterial({ vertexColors: true, map: winTex('c'), emissiveMap: winTex('e'), roughnessMap: winTex('rm'), metalnessMap: winTex('rm'), emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1 }),
      plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, map: glassTex(false), emissiveMap: glassTex(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .14, metalness: .7 }), roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .05 }) };
    this.pmrem = new THREE.PMREMGenerator(this.r); this.wet = { value: .5 }; this.neon = { value: 0 };
    this.orbit = new OrbitControls(this.cam, canvas); this.orbit.maxPolarAngle = 1.5;
    this.keys = {}; this.yaw = 0; this.pitch = 0; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.onGround = false; this.mode = 'aerial'; this.worldGroup = null; this.canvas = canvas;
    addEventListener('keydown', (e) => { this.keys[e.code] = true; }); addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    canvas.addEventListener('click', () => { if (this.mode !== 'aerial') canvas.requestPointerLock?.(); });
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { this.yaw -= e.movementX * .0022; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * .0022)); } });
    addEventListener('resize', () => this.resize()); this.resize(); this.sky = new THREE.Mesh(new THREE.SphereGeometry(4800, 24, 12), new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() } } })); this.sky.renderOrder = -1; this.scene.add(this.sky); this.setTod('sunset'); this.last = performance.now(); this.fps = 60;
    this.r.setAnimationLoop(() => this.frame());
  }
  updateEnv(t) { if (!this.sky || !this.pmrem) return; const p = this.sky.position.clone(); this.sky.position.set(0, 0, 0); const sc = new THREE.Scene(); sc.add(this.sky); const rt = this.pmrem.fromScene(sc, 0.02, 1, 9000); this.scene.add(this.sky); this.sky.position.copy(p); this.scene.environment?.dispose?.(); this.scene.environment = rt.texture; this.wet.value = t.win > .5 ? .9 : t.win > 0 ? .3 : .12; const k = t.win > 1 ? .5 : t.win > 0 ? .9 : 1; for (const m of Object.values(this.mats || {})) m.envMapIntensity = k; if (this.extraMats) for (const m of this.extraMats) m.envMapIntensity = k; }
  setupMaterials(F) {
    const brick = ['steiner', 'davion', 'marik'].includes(F.id), M = this.mats;
    this.extraMats = []; this.neon.value = 0;
    addDetail(M.win, { a: brick ? 'brick_wall_02' : 'concrete_wall_008', topDark: true, scaleA: brick ? .45 : .35, str: .95, nk: 1, streak: .7, fade: 320 });
    addDetail(M.plain, { a: 'concrete_wall_008', topDark: true, scaleA: .3, str: .9, nk: 1, streak: .6, fade: 300 });
    addDetail(M.roof, { a: 'roof_tiles_14', scaleA: .3, str: .5, nk: .5, fade: 200 });
    addDetail(M.glass, { a: 'concrete_wall_008', topDark: true, scaleA: .5, str: .2, nk: 0, streak: .5, fade: 200 });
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
  setTod(k) { const t = TOD[k]; this.tod = t; this.scene.background = new THREE.Color(t.fog); const u = this.sky.material.uniforms; u.top.value.set(t.zen || t.sky); u.hor.value.set(t.fog); u.sunC.value.set(t.sun).multiplyScalar(.6); u.sunD.value.set(...t.sp); this.updateEnv(t); this.applyFx?.(); this.r.toneMappingExposure = t.ex || 1.15; this.scene.fog = new THREE.Fog(t.fog, 400, this.fogFar || 2600); this.sun.color.set(t.sun); this.sun.intensity = t.si; this.sun.position.set(...t.sp); this.hemi.intensity = t.hemi; this.hemi.color.set(t.hc || t.sky); this.hemi.groundColor.set('#6a645c'); this.mats.win.emissiveIntensity = t.win; this.mats.glass.emissiveIntensity = t.win; }
  setQuality(q) { this.quality = q; queueMicrotask(() => this.applyFx()); this.sun.castShadow = q !== 'low'; this.sun.shadow.mapSize.set(q === 'high' ? 4096 : 2048, q === 'high' ? 4096 : 2048); this.fogFar = q === 'low' ? 1400 : q === 'high' ? 3600 : 2600; this.scene.fog.far = this.fogFar; this.r.setPixelRatio(q === 'low' ? 1 : Math.min(devicePixelRatio, 2)); }

  load(world, dbgMode = 'none') {
    if (this.worldGroup) { this.scene.remove(this.worldGroup); this.worldGroup.traverse((o) => { o.geometry?.dispose?.(); }); }
    this.world = world; const F = FACTIONS[world.faction], g = new THREE.Group(); this.worldGroup = g; this.scene.add(g);
    this.setupMaterials(F); g.add(this.terrainMesh(world, F, dbgMode)); g.add(this.waterMesh(world)); g.add(this.roadMesh(world)); g.add(this.curbMesh(world), this.sidewalkMesh(world)); g.add(this.bridgeMesh(world, F)); this.buildingMeshes(world, F, g);
    if (dbgMode === 'parcels') g.add(this.parcelDebug(world));
    this.index(world); this.setCamera(this.mode, true);
  }
  terrainMesh(w, F, dbg) {
    const T = w.terrain, st = 1, n = Math.floor((T.n - 1) / st) + 1, pos = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), idx = [], c = new THREE.Color(), half = T.size / 2;
    const grass = new THREE.Color(F.id === 'steiner' ? '#5d6e52' : F.id === 'marik' ? '#9a9a62' : F.id === 'davion' ? '#6a8f4e' : '#587a46'), rock = new THREE.Color('#7b756c'), snow = new THREE.Color('#e9eef2'), sand = new THREE.Color('#bfb08a'), urban = new THREE.Color('#6d6a62');
    const dcol = ['#a0522d', '#d2b48c', '#cd5c5c', '#4682b4', '#9370db', '#708090', '#556b2f', '#daa520', '#2e8b57', '#00ced1'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + i * st * T.cell, z = -half + j * st * T.cell, h = T.heightAt(x, z), k = (j * n + i) * 3; pos[k] = x; pos[k + 1] = h; pos[k + 2] = z; const s = T.slopeAt(x, z), ty = T.typeAt(x, z);
      c.copy(grass); if (ty === 'shore' || ty === 'water') c.copy(sand); else if (ty === 'snow') c.copy(snow); else if (s > .4 || ty === 'mountain') c.copy(rock); else if (s > .22) c.lerp(rock, .5);
      const di = w.districtAt(x, z); if (di >= 0 && ty !== 'water') { c.lerp(urban, dbg === 'districts' ? 0 : .55); if (dbg === 'districts') c.set(dcol[['historical', 'residential_low', 'residential_high', 'commercial', 'government', 'industrial', 'military', 'cultural', 'park', 'spaceport'].indexOf(w.districts[di].type)]); if (w.districts[di].type === 'park') c.lerp(grass, .8); }
      c.multiplyScalar(.92 + .16 * ((Math.sin(x * .13) * Math.cos(z * .11)) * .5 + .5)); colr[k] = c.r; colr[k + 1] = c.g; colr[k + 2] = c.b; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, d = a + n, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const tm = addDetail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { a: 'grass_path_2', b: 'rock_boulder_cracked', scaleA: .22, scaleB: .12, str: .9, nk: 1, fade: 380, wet: this.wet, road: (() => { const S = this.sdf = w.roads._sdf || roadSdf(w.roads, w.terrain.size, 1.5), d = new Uint8Array(S.n * S.n); for (let i = 0; i < d.length; i++) d[i] = Math.round((Math.max(-S.clampD, Math.min(S.clampD, S.data[i])) + S.clampD) / (2 * S.clampD) * 255); const t = new THREE.DataTexture(d, S.n, S.n, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return { tex: t, size: S.n * S.res, half: S.half, off: S.res * .5 }; })() }); (this.extraMats || (this.extraMats = [])).push(tm); const m = new THREE.Mesh(g, tm); m.receiveShadow = true; return m;
  }
  waterMesh(w) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w.terrain.size, w.terrain.size), new THREE.MeshStandardMaterial({ color: '#2d5f7a', roughness: .06, metalness: .25, transparent: true, opacity: .86 })); m.rotation.x = -Math.PI / 2; m.position.y = -.05; return m; }
  roadMesh(w) {
    const T = w.terrain, nodes = w.roads.nodes, pos = [], col = [], idx = [], cc = new THREE.Color(), COL = { main: '#4a4d54', residential: '#585a5f', pedestrian: '#9a9488', industrial: '#505358', military: '#464a47', bridge: '#62656c' };
    const add = (A, B, wid, color, dy) => { const L = Math.hypot(B.x - A.x, B.z - A.z), steps = Math.max(1, Math.ceil(L / 8)), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * wid / 2, nz = ux * wid / 2; cc.set(color);
      for (let s = 0; s <= steps; s++) { const t = s / steps, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t, base = pos.length / 3; let y = T.heightAt(x, z) + dy; if (A.bridge) y = Math.max(.9, A.y + (B.y - A.y) * t) + dy + .6;
        pos.push(x + nx, y, z + nz, x - nx, y, z - nz); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); if (s) idx.push(base - 2, base, base - 1, base - 1, base, base + 1); } };
    /* los puentes se construyen en bridgeMesh */
    /* marcas viales: linea central discontinua en vias anchas */
    for (const e of w.roads.edges) { if (e.width < 10 || e.pedestrian) continue; const A = nodes[e.a], B = nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * .14, nz = ux * .14; cc.set('#d8d2a6');
      const m0 = e.width / 2 + 4; for (let t = m0; t < L - m0 - 3.2; t += 7) { const x0 = A.x + ux * t, z0 = A.z + uz * t, x1 = x0 + ux * 3.2, z1 = z0 + uz * 3.2, y0 = (e.bridge ? Math.max(1.2, A.y + (B.y - A.y) * t / L) + .75 : T.heightAt(x0, z0)) + .14, y1 = (e.bridge ? Math.max(1.2, A.y + (B.y - A.y) * (t + 3.2) / L) + .75 : T.heightAt(x1, z1)) + .14, base = pos.length / 3;
        pos.push(x0 + nx, y0, z0 + nz, x0 - nx, y0, z0 - nz, x1 + nx, y1, z1 + nz, x1 - nx, y1, z1 - nz); for (let k = 0; k < 4; k++) col.push(cc.r, cc.g, cc.b); idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); } }
    /* pasos de cebra en las bocacalles (nodos con 3+ tramos) */
    { const deg = new Uint8Array(nodes.length), mw = new Float32Array(nodes.length); for (const e of w.roads.edges) { if (e.bridge) continue; deg[e.a]++; deg[e.b]++; for (const n of [e.a, e.b]) mw[n] = Math.max(mw[n], e.width); } cc.set('#e6e2d2');
      for (const e of w.roads.edges) { if (e.bridge || e.type === 'pedestrian' || e.width < 6.5) continue; for (const end of [0, 1]) { const n = end ? e.b : e.a; if (deg[n] < 3) continue; const A = nodes[end ? e.b : e.a], B = nodes[end ? e.a : e.b], L = e.length, t0 = mw[n] / 2 + 3.5; if (L < t0 * 2 + 4) continue; const ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, px = -uz, pz = ux;
          for (let s = -(e.width / 2 - 1); s <= e.width / 2 - 1 + .01; s += 1.15) for (const [d0, d1] of [[t0, t0 + 3]]) { const x0 = A.x + ux * d0 + px * s, z0 = A.z + uz * d0 + pz * s, x1 = A.x + ux * d1 + px * s, z1 = A.z + uz * d1 + pz * s, hw = .28, base = pos.length / 3, y0 = T.heightAt(x0, z0) + .14, y1 = T.heightAt(x1, z1) + .14;
            pos.push(x0 + px * hw, y0, z0 + pz * hw, x0 - px * hw, y0, z0 - pz * hw, x1 + px * hw, y1, z1 + pz * hw, x1 - px * hw, y1, z1 - pz * hw); for (let k = 0; k < 4; k++) col.push(cc.r, cc.g, cc.b); idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0); }
    const m = new THREE.Mesh(g, addDetail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { a: 'asphalt_02', b: 'concrete_pavement', selB: true, scaleA: .22, scaleB: .3, str: .95, nk: 1, fade: 260, wet: this.wet, neon: this.neon })); m.receiveShadow = true; return m; }
  bridgeMesh(w, F) {
    const nodes = w.roads.nodes, T = w.terrain, geos = [], col = (g, c) => { const cl = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = cl.r; a[i + 1] = cl.g; a[i + 2] = cl.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const accent = ['kurita', 'liao'].includes(F.id) ? (F.id === 'kurita' ? '#a3262a' : '#8a2f24') : '#8d8a82';
    const place = (g, cx, cy, cz, head, pitch) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, head, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); return g; };
    for (const e of w.roads.edges) { if (!e.bridge) continue; const A = nodes[e.a], B = nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, head = Math.atan2(ux, uz), yA = Math.max(1.2, A.y) + .75, yB = Math.max(1.2, B.y) + .75, pitch = Math.atan2(yB - yA, L), len = Math.hypot(L, yB - yA), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, my = (yA + yB) / 2, W = e.width;
      geos.push(place(col(new THREE.BoxGeometry(W, .9, len + .6).toNonIndexed(), '#8b8d92'), mx, my - .45, mz, head, pitch)); // tablero
      geos.push(place(col(new THREE.BoxGeometry(W - 5.2, .1, len + .6).toNonIndexed(), '#3c3f46'), mx, my + .05, mz, head, pitch)); // asfalto
      for (const s of [-1, 1]) { geos.push(place(col(new THREE.BoxGeometry(.32, 1.05, len + .6).toNonIndexed(), accent), mx + Math.cos(head) * s * (W / 2 - .16), my + .52 - 0, mz - Math.sin(head) * s * (W / 2 - .16), head, pitch)); // pretil
        for (let t = 2; t < len - 1; t += 6) { const px = A.x + ux * t * (L / len) + Math.cos(head) * s * (W / 2 - .16), pz = A.z + uz * t * (L / len) + (-Math.sin(head)) * s * (W / 2 - .16), py = yA + (yB - yA) * t / len; geos.push(col(new THREE.BoxGeometry(.5, 1.6, .5).toNonIndexed(), '#3a3d42').translate(px, py + .8, pz)); } }
      const n = Math.max(1, Math.floor(len / 22)); for (let k = 1; k <= n; k++) { const t = len * k / (n + 1), px = A.x + ux * t * (L / len), pz = A.z + uz * t * (L / len), py = yA + (yB - yA) * t / len, base = Math.min(T.heightAt(px, pz), -1) - 2;
        geos.push(place(col(new THREE.BoxGeometry(W * .7, py - .9 - base, 1.8).toNonIndexed(), '#7d7f84'), px, (py - .9 + base) / 2, pz, head + Math.PI / 2, 0)); } }
    if (!geos.length) return new THREE.Group(); const m = new THREE.Mesh(mergeGeometries(geos, false), this.mats.plain); m.castShadow = true; m.receiveShadow = true; return m; }
  sidewalkMesh(w) { /* acera elevada a nivel de bordillo (.15 m), recortada del SDF por marching squares */
    const S = this.sdf, T = w.terrain, n = S.n, res = S.res, half = S.half, CH = 200, chunks = new Map(), col = new THREE.Color('#b9b4a8'), CB = .15, D = S.data;
    const clip = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s: a.s + (b.s - a.s) * t }); } } return out; };
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const s00 = D[j * n + i], s10 = D[j * n + i + 1], s01 = D[(j + 1) * n + i], s11 = D[(j + 1) * n + i + 1]; const mn = Math.min(s00, s10, s01, s11), mx = Math.max(s00, s10, s01, s11); if (mx < 0 || mn > 3) continue;
      const x0 = -half + i * res, z0 = -half + j * res, P = [{ x: x0, z: z0, s: s00 }, { x: x0 + res, z: z0, s: s10 }, { x: x0 + res, z: z0 + res, s: s11 }, { x: x0, z: z0 + res, s: s01 }];
      for (const tri of [[P[0], P[1], P[2]], [P[0], P[2], P[3]]]) { let poly = clip(tri, (p) => p.s); if (poly.length < 3) continue; poly = clip(poly, (p) => 3 - p.s); if (poly.length < 3) continue;
        const key = Math.floor(x0 / CH) + ',' + Math.floor(z0 / CH); let c = chunks.get(key); if (!c) chunks.set(key, c = []);
        for (let k = 1; k < poly.length - 1; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) c.push(p.x, T.heightAt(p.x, p.z) + CB * (1 - sm(2.55, 3, p.s)) + .01, p.z); } }
    const grp = new THREE.Group(), mat = addDetail(new THREE.MeshStandardMaterial({ color: col, roughness: .95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { a: 'concrete_pavement', scaleA: .45, str: .8, nk: 1, fade: 200 }); (this.extraMats || (this.extraMats = [])).push(mat);
    for (const arr of chunks.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const nr = g.attributes.normal; for (let k = 0; k < nr.count; k++) if (nr.getY(k) < 0) nr.setXYZ(k, -nr.getX(k), -nr.getY(k), -nr.getZ(k)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; grp.add(m); }
    return grp; }
  curbMesh(w) {
    const T = w.terrain, S = this.sdf, nodes = w.roads.nodes, geos = [], c = new THREE.Color('#a8a396');
    for (const e of w.roads.edges) { if (e.bridge || e.type === 'pedestrian') continue; const A = nodes[e.a], B = nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, hw = e.width / 2;
      for (let t = 1; t < L; t += 2) for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side, x = A.x + ux * t + nx * (hw + .12), z = A.z + uz * t + nz * (hw + .12);
        if (Math.abs(S.at(x - nx * .12, z - nz * .12)) > .3 || S.at(x - nx * 1.2, z - nz * 1.2) > -.6 || S.at(x + nx * 1.2, z + nz * 1.2) < .6) continue; const y = T.heightAt(x, z);
        const g = new THREE.BoxGeometry(.28, .34, 2.05).toNonIndexed(), dy = (T.heightAt(x + ux, z + uz) - T.heightAt(x - ux, z - uz)) / 2, fw = new THREE.Vector3(ux, dy, uz).normalize(), rg = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fw).normalize(), up2 = new THREE.Vector3().crossVectors(fw, rg); g.applyMatrix4(new THREE.Matrix4().makeBasis(rg, up2, fw)); g.translate(x, y, z); const col = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < col.length; k += 3) { col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g); } }
    if (!geos.length) return new THREE.Group(); const m = new THREE.Mesh(mergeGeometries(geos, false), addDetail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), { a: 'concrete_pavement', scaleA: .6, str: .7, nk: 1, fade: 150 })); m.receiveShadow = true; m.castShadow = false; return m; }
  buildingMeshes(w, F, group) {
    const pal = F.palette, chunks = new Map(), CH = 200;
    const toNI = (fa, color) => { const cl = new THREE.Color(color), ar = new Float32Array(fa.attributes.position.count * 3); for (let i = 0; i < ar.length; i += 3) { ar[i] = cl.r; ar[i + 1] = cl.g; ar[i + 2] = cl.b; } fa.setAttribute('color', new THREE.BufferAttribute(ar, 3)); return fa; };
    for (const b of w.buildings) { const parts = buildParts(b, pal, F), M = new THREE.Matrix4().makeTranslation(b.position.x, b.position.y, b.position.z).multiply(new THREE.Matrix4().makeRotationY(b.rotation));
      const key = Math.floor(b.position.x / CH) + ',' + Math.floor(b.position.z / CH); let c = chunks.get(key); if (!c) chunks.set(key, c = { x: (Math.floor(b.position.x / CH) + .5) * CH, z: (Math.floor(b.position.z / CH) + .5) * CH, lod0: { win: [], glass: [], plain: [], roof: [] }, lod1: { win: [], glass: [], plain: [], roof: [] } });
      if (b.foundation.depth > .3) { const fg = new THREE.BoxGeometry(b.dimensions.width, b.foundation.depth + .6, b.dimensions.depth); fg.translate(0, -b.foundation.depth / 2 + .3, 0); const fa = toNI(fg.toNonIndexed(), '#77736a'); fa.applyMatrix4(M); c.lod0.plain.push(fa); c.lod1.plain.push(fa.clone()); }
      parts.forEach((p, i) => { const gg = p.geo.clone(); { const ps = gg.attributes.position, cl = gg.attributes.color; if (cl && ps) for (let q = 0; q < ps.count; q++) { const ao = .6 + .4 * Math.min(1, Math.max(0, ps.getY(q) / 7)); cl.setXYZ(q, cl.getX(q) * ao, cl.getY(q) * ao, cl.getZ(q) * ao); } } gg.applyMatrix4(M); c.lod0[p.kind].push(gg); if (i < 2 || p.l1) c.lod1[p.kind].push(gg.clone()); }); }
    this.chunks = [];
    for (const c of chunks.values()) { const rec = { x: c.x, z: c.z, lod0: [], lod1: [] };
      for (const lod of ['lod0', 'lod1']) for (const kind of ['win', 'glass', 'plain', 'roof']) { const arr = c[lod][kind]; if (!arr.length) continue; const geo = mergeGeometries(arr, false); if (!geo) continue; const m = new THREE.Mesh(geo, this.mats[kind]); m.castShadow = lod === 'lod0'; m.receiveShadow = true; m.visible = lod === 'lod0'; group.add(m); rec[lod].push(m); }
      this.chunks.push(rec); }
    this.propMeshes(w, F, group);
  }
  propMeshes(w, F, group) {
    const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
    const blob = (x, y, z, r, c0, c1, seed, sy = .85) => { const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(c0), B = new THREE.Color(c1), t = new THREE.Color();
      for (let k = 0; k < p.count; k++) { const px = p.getX(k), py = p.getY(k), pz = p.getZ(k), n = 1 + (rnd(Math.round(px * 7 + seed) + Math.round(py * 11) * 3 + Math.round(pz * 13) * 5) - .5) * .5; p.setXYZ(k, px * n, py * n * sy, pz * n); const hgt = (py / r + 1) / 2; t.copy(A).lerp(B, hgt); col[k * 3] = t.r * (.55 + .45 * hgt); col[k * 3 + 1] = t.g * (.55 + .45 * hgt); col[k * 3 + 2] = t.b * (.55 + .45 * hgt); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(x, y, z); g.computeVertexNormals(); return g; };
    const trunk = (h, r0, r1, c) => { const g = new THREE.CylinderGeometry(r1, r0, h, 6).toNonIndexed(); g.translate(0, h / 2, 0); const col = new Float32Array(g.attributes.position.count * 3), cc = new THREE.Color(c); for (let k = 0; k < col.length; k += 3) { col[k] = cc.r; col[k + 1] = cc.g; col[k + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
    const cone = (y, r, h, c0, c1) => { const g = new THREE.ConeGeometry(r, h, 9, 1, true).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(c0), B = new THREE.Color(c1), t = new THREE.Color(); for (let k = 0; k < p.count; k++) { const f = p.getY(k) / h + .5, a = Math.atan2(p.getZ(k), p.getX(k)); const n = 1 + (rnd(Math.round(a * 4) + y * 3) - .5) * .25; p.setXYZ(k, p.getX(k) * n, p.getY(k) - (1 - f) * .25, p.getZ(k) * n); t.copy(A).lerp(B, f); col[k * 3] = t.r * (.5 + .5 * f); col[k * 3 + 1] = t.g * (.5 + .5 * f); col[k * 3 + 2] = t.b * (.5 + .5 * f); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(0, y + h / 2, 0); g.computeVertexNormals(); return g; };
    const leafTex = (pal, shape) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 150; i++) { const x = R() * 256, y = R() * 256, r = shape === 'petal' ? 6 + R() * 9 : 5 + R() * 8; g.fillStyle = pal[Math.floor(R() * pal.length)]; g.save(); g.translate(x, y); g.rotate(R() * 6.28); g.beginPath(); if (shape === 'petal') g.ellipse(0, 0, r, r * .75, 0, 0, 6.28); else g.ellipse(0, 0, r * 1.5, r * .6, 0, 0, 6.28); g.fill(); g.restore(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const cards = (list, n, size, seed, c0, c1, stretch = 1) => { const geos = [], A = new THREE.Color(c0), B = new THREE.Color(c1), t = new THREE.Color();
      for (const [cx, cy, cz, R] of list) for (let i = 0; i < n; i++) { const r1 = rnd(seed + i * 3.1 + cx), r2 = rnd(seed + i * 5.7 + cy), r3 = rnd(seed + i * 7.3 + cz), th = r1 * 6.283, ph = Math.acos(2 * r2 - 1), rr = R * (.35 + .65 * Math.cbrt(r3)), x = cx + rr * Math.sin(ph) * Math.cos(th), y = cy + rr * Math.cos(ph) * .8, z = cz + rr * Math.sin(ph) * Math.sin(th);
        const g = new THREE.PlaneGeometry(size, size * stretch).toNonIndexed(); g.rotateX((r1 - .5) * 2.6); g.rotateY(r2 * 6.28); g.rotateZ((r3 - .5) * 1.6); g.translate(x, y, z); const hgt = (rr * Math.cos(ph) / R + 1) / 2, ao = .5 + .5 * (rr / R) * .6 + .3 * hgt; t.copy(A).lerp(B, hgt); const col = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < col.length; k += 3) { col[k] = t.r * ao; col[k + 1] = t.g * ao; col[k + 2] = t.b * ao; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g); }
      return geos; };
    const PET = ['#f6c4d4', '#fbd9e4', '#f2a9c0', '#fde9f0', '#ee98b6'], LEAF = ['#4f8a34', '#6aa142', '#3f7a2c', '#7db04a', '#5c9638'], MAPL = ['#c4491f', '#e1802a', '#a3321a', '#ecab3a'], WILL = ['#8fb35a', '#a7c46e', '#7aa04a'];
    const CARDS = { conifer: { tex: ['leaf', ['#1f4a30', '#2c5e3a', '#17391f', '#3a7048']], g: () => cards([[0, 2.0, 0, 1.9], [0, 3.4, 0, 1.6], [0, 4.8, 0, 1.2], [0, 6.1, 0, .8]], 30, 1.5, 21, '#1f4a30', '#5f9c68') }, cherry: { tex: ['petal', PET], g: () => cards([[0, 4.6, 0, 1.9], [1.8, 4.1, .4, 1.5], [-1.7, 4.3, -.5, 1.5], [.5, 4.2, 1.8, 1.4], [-.4, 4.3, -1.8, 1.4], [1.2, 5.4, -.8, 1.3], [-1.2, 5.3, .9, 1.3], [2.3, 3.5, -.9, 1.1], [-2.2, 3.6, .8, 1.1]], 22, 1.7, 3, '#f0a8c0', '#ffffff') },
      broadleaf: { tex: ['leaf', LEAF], g: () => cards([[0, 4.4, 0, 2.3], [1.5, 3.9, .6, 1.7], [-1.4, 4.1, -.7, 1.7], [.2, 5.6, .3, 1.5]], 26, 1.6, 5, '#5f9a3c', '#c8e69a') },
      maple: { tex: ['leaf', MAPL], g: () => cards([[0, 4.2, 0, 2.2], [1.4, 3.7, .5, 1.6], [-1.3, 3.9, -.6, 1.6]], 26, 1.5, 9, '#b8501f', '#ffd08a') },
      willow: { tex: ['leaf', WILL], g: () => cards([[0, 4.3, 0, 2.5], [0, 2.8, 0, 3]], 30, 1.1, 13, '#7aa04a', '#d6ecaa', 2.6) },
      cypress: { tex: ['leaf', ['#2c5a39', '#3b6b45', '#244a31']], g: () => cards([[0, 3.2, 0, 1.0], [0, 5, 0, .9], [0, 6.6, 0, .7], [0, 7.9, 0, .45]], 14, 1.2, 17, '#2c5a39', '#5d8f68', 1.6) } };
    const brn = (ax, az, len, r, y0, c = '#3a2a22') => { const g = new THREE.CylinderGeometry(r * .55, r, len, 5).toNonIndexed(); g.translate(0, len / 2, 0); g.rotateX(az); g.rotateZ(ax); g.translate(0, y0, 0); const col = new Float32Array(g.attributes.position.count * 3), cc2 = new THREE.Color(c); for (let k = 0; k < col.length; k += 3) { col[k] = cc2.r; col[k + 1] = cc2.g; col[k + 2] = cc2.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
    const KINDS = {
      conifer: () => [trunk(1.8, .3, .2, '#4a3426'), cone(1.2, 1.7, 3, '#17391f', '#27522f'), cone(2.8, 1.4, 2.8, '#17391f', '#2a5833'), cone(4.4, 1.05, 2.6, '#1a4024', '#2d5e37'), cone(5.9, .7, 2.4, '#1a4024', '#306440')],
      broadleaf: () => [trunk(3.2, .34, .2, '#4a3a2c'), brn(.7, 0, 2, .14, 2.8, '#4a3a2c'), brn(-.8, .3, 2, .14, 2.7, '#4a3a2c'), brn(0, -.8, 1.8, .12, 2.9, '#4a3a2c')],
      cherry: () => { const pet = []; for (let i = 0; i < 16; i++) { const a = rnd(i * 3.3) * 6.28, d = 1 + rnd(i * 7.1) * 2.6, g = new THREE.PlaneGeometry(.9 + rnd(i) * .7, .9 + rnd(i * 2) * .7).toNonIndexed(); g.rotateX(-Math.PI / 2); g.rotateY(rnd(i * 5) * 6.28); g.translate(Math.cos(a) * d, .05, Math.sin(a) * d); const col = new Float32Array(g.attributes.position.count * 3).fill(.95); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); pet.push(g); }
        return { solid: [trunk(2.7, .38, .22, '#3a2a22'), brn(.8, 0, 2.3, .15, 2.3), brn(-.9, .3, 2.5, .15, 2.2), brn(.1, -.9, 2.2, .14, 2.4), brn(0, .95, 2.1, .13, 2.5)], petals: pet }; },
      maple: () => [trunk(2.9, .3, .18, '#4a3326'), brn(.7, 0, 1.8, .12, 2.6, '#4a3326'), brn(-.8, .3, 1.8, .12, 2.5, '#4a3326')],
      willow: () => [trunk(3.2, .32, .2, '#4a3a28'), brn(.8, 0, 2, .13, 2.8, '#4a3a28')],
      cypress: () => [trunk(1.2, .2, .15, '#4a3426')],
    };
    const by = {}; for (const p of w.props) if (p.type === 'tree') (by[p.kind] || (by[p.kind] = [])).push(p);
    const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), pos = new THREE.Vector3(), cc = new THREE.Color();
    this.mats.foliage = this.mats.foliage || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide }); (this.extraMats || (this.extraMats = [])).push(this.mats.foliage);
    this.leafMats = this.leafMats || {};
    const addIM = (geo, mat, list, shadow, jit) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); const s = p.s * (p.kind === 'cypress' ? .9 : 1); sc.set(s * (.9 + (i % 5) * .05), s * (.92 + (i % 7) * .035), s * (.9 + (i % 3) * .06)); tmp.compose(pos.set(p.x, p.y - .1, p.z), q, sc); im.setMatrixAt(i, tmp); cc.setHSL(0, 0, .85 + (i * 37 % 23) / 23 * (jit || .25)); im.setColorAt(i, cc); }); im.castShadow = shadow; im.frustumCulled = false; group.add(im); return im; };
    for (const [k, list] of Object.entries(by)) { let r = KINDS[k](); const solid = Array.isArray(r) ? r : r.solid, petals = Array.isArray(r) ? null : r.petals;
      addIM(mergeGeometries(solid.map((g) => (g.index ? g.toNonIndexed() : g)), false), this.mats.foliage, list, this.quality !== 'low');
      const cd = CARDS[k]; if (cd) { const key = k; if (!this.leafMats[key]) { this.leafMats[key] = new THREE.MeshStandardMaterial({ vertexColors: true, map: leafTex(cd.tex[1], cd.tex[0]), alphaTest: .5, side: THREE.DoubleSide, roughness: .85 }); this.extraMats.push(this.leafMats[key]); }
        addIM(mergeGeometries(cd.g(), false), this.leafMats[key], list, this.quality !== 'low', .3); if (petals) addIM(mergeGeometries(petals, false), this.leafMats[key], list, false, .2); } }
    /* coches aparcados */
    let geoCar, matCar; const PALC = ['#c9ccd2', '#1b1d22', '#8a1c1c', '#27406b', '#e6e6e2', '#3d3f44', '#2d5a3d', '#b78a2a'];
    const cars = w.props.filter((p) => p.type === 'car');
    if (cars.length) { const parts = [], bx = (x, y, z, W, H, D, c) => { const g = new THREE.BoxGeometry(W, H, D).toNonIndexed(), col = new Float32Array(g.attributes.position.count * 3), t = new THREE.Color(c); for (let k = 0; k < col.length; k += 3) { col[k] = t.r; col[k + 1] = t.g; col[k + 2] = t.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(x, y, z); parts.push(g); };
      bx(0, .62, 0, 1.8, .55, 4.3, '#ffffff'); bx(0, 1.12, -.1, 1.6, .5, 2.3, '#ffffff'); bx(0, 1.12, -.1, 1.62, .34, 2.1, '#1b232b'); bx(0, 1.04, 1.5, 1.7, .18, .6, '#ffffff');
      for (const sx of [-.88, .88]) for (const sz of [-1.35, 1.35]) bx(sx, .33, sz, .22, .66, .66, '#0c0c0e');
      const geo = mergeGeometries(parts, false), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .65 }); this.extraMats.push(mat); geoCar = geo; matCar = mat; const im = new THREE.InstancedMesh(geo, mat, cars.length), PAL = ['#c9ccd2', '#1b1d22', '#8a1c1c', '#27406b', '#e6e6e2', '#3d3f44', '#2d5a3d', '#b78a2a'];
      cars.forEach((p, i) => { this.carBasis(p.x, p.z, Math.sin(p.rot), Math.cos(p.rot), tmp); tmp.scale(sc.set(p.s, p.s, p.s)); im.setMatrixAt(i, tmp); im.setColorAt(i, cc.set(PAL[p.c % 8])); }); im.castShadow = true; im.frustumCulled = false; group.add(im); }
    { this.traffic = null; const es = w.roads.edges.filter((e) => !e.bridge && e.length > 40 && e.width >= 7 && e.type !== 'pedestrian' && e.type !== 'military'), nodes = w.roads.nodes;
      if (es.length && typeof geoCar !== 'undefined') { let N = Math.min(180, es.length * 2); let s = 12345; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, items = [];
        for (let i = 0, tries = 0; i < N && tries < N * 8; tries++) { const it = { e: es[Math.floor(R() * es.length)], t: .08 + R() * .84, dir: R() < .5 ? 1 : -1, sp: 6 + R() * 7, c: Math.floor(R() * 8) }; if (items.some((o) => o.e === it.e && o.dir === it.dir && Math.abs(o.t - it.t) * it.e.length < 14)) continue; items.push(it); i++; } N = items.length;
        const im = new THREE.InstancedMesh(geoCar, matCar, N); items.forEach((it, i) => im.setColorAt(i, cc.set(PALC[it.c]))); im.castShadow = true; im.frustumCulled = false; group.add(im); const deg = new Uint8Array(nodes.length), mw = new Float32Array(nodes.length); for (const e of w.roads.edges) { if (e.bridge) continue; deg[e.a]++; deg[e.b]++; for (const n of [e.a, e.b]) mw[n] = Math.max(mw[n], e.width); } const hl = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), N * 2), tl = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, .12, .05), new THREE.MeshBasicMaterial({ color: 0xff2a20 }), N * 2);
        const bc = document.createElement('canvas'); bc.width = 64; bc.height = 128; { const g2 = bc.getContext('2d'); for (let yy = 0; yy < 128; yy++) { const a = Math.pow(1 - yy / 128, 1.6); const gr = g2.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(.5, `rgba(255,240,200,${a})`); gr.addColorStop(1, 'rgba(255,240,200,0)'); g2.fillStyle = gr; g2.fillRect(0, yy, 64, 1); } }
        const bt = new THREE.CanvasTexture(bc), bgm = new THREE.PlaneGeometry(4.2, 18); bgm.rotateX(-Math.PI / 2); bgm.rotateY(Math.PI); bgm.translate(0, .12, 2.4 + 9);
        const bm = new THREE.InstancedMesh(bgm, new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), N);
        for (const o of [hl, tl, bm]) { o.frustumCulled = false; group.add(o); }
        const spots = []; for (let k = 0; k < 4; k++) { const sp = new THREE.SpotLight(0xfff0cc, 0, 38, .5, .6, 1.2); sp.visible = false; group.add(sp, sp.target); spots.push(sp); }
        const adj = new Map(); for (const e of es) for (const n of [e.a, e.b]) (adj.get(n) || adj.set(n, []).get(n)).push(e); this.traffic = { im, items, nodes, deg, mw, hl, tl, bm, spots, adj }; this.updateTraffic(0); } }
    { this.peds = null; const es = w.roads.edges.filter((e) => !e.bridge && e.length > 30 && e.width >= 6 && e.type !== 'military'), nodes = w.roads.nodes;
      if (es.length) { const N = Math.min(260, es.length * 3); let s = 777; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, items = [], g = mk({});
        for (const sx of [-.1, .1]) g.box(sx, 0, 0, .15, .85, .2, '#2a2d33', 'plain'); g.box(0, .85, 0, .46, .62, .26, '#ffffff', 'plain'); for (const sx of [-.3, .3]) g.box(sx, .87, 0, .12, .55, .16, '#ffffff', 'plain'); g.box(0, 1.47, 0, .2, .24, .2, '#d8b090', 'plain'); g.box(0, 1.69, 0, .22, .08, .22, '#2b2118', 'plain');
        const geo = mergeGeometries(g.parts.map((p) => p.geo), false), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }); this.extraMats.push(mat); const PC = ['#8a2f24', '#2f5a7a', '#3d6b4a', '#b0843a', '#6a3a6e', '#d9d4c8', '#33363c', '#c9a64a'];
        for (let i = 0; i < N; i++) items.push({ e: es[Math.floor(R() * es.length)], t: R(), dir: R() < .5 ? 1 : -1, side: R() < .5 ? 1 : -1, sp: 1.1 + R() * .7, ph: R() * 6.28 });
        const im = new THREE.InstancedMesh(geo, mat, N); items.forEach((it, i) => im.setColorAt(i, cc.set(PC[i % 8]))); im.frustumCulled = false; im.castShadow = true; group.add(im); this.peds = { im, items, nodes }; this.updatePeds(0); } }
    const gar = w.props.filter((p) => p.type === 'garage');
    if (gar.length) { const g = mk({}); g.box(0, 0, .1, 6, 4.2, .25, '#07080a', 'plain'); for (const sx of [-3.25, 3.25]) g.box(sx, 0, .18, .5, 4.9, .5, '#6b6a66', 'plain'); g.box(0, 4.2, .18, 7, .8, .55, '#6b6a66', 'plain'); g.box(0, 3.1, .22, 6, 1.1, .08, '#8a8d92', 'plain'); g.box(0, 4.3, .48, 1.3, .55, .05, '#1f4fa8', 'plain');
      for (let k = -3; k <= 3; k++) g.box(k * .8, 4.0, .5, .4, .18, .05, k % 2 ? '#e8c020' : '#1c1c1e', 'plain');
      const geo = mergeGeometries(g.parts.map((p) => p.geo), false), im = new THREE.InstancedMesh(geo, this.mats.plain, gar.length), sg = new THREE.BoxGeometry(5.4, .12, .12), sm = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), gar.length);
      gar.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); tmp.compose(pos.set(p.x, p.y, p.z), q, sc.set(p.w / 6, 1, 1)); im.setMatrixAt(i, tmp); const lp = new THREE.Vector3(0, 3.9, .3).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z)); tmp.compose(lp, q, sc.set(p.w / 6, 1, 1)); sm.setMatrixAt(i, tmp); });
      im.frustumCulled = sm.frustumCulled = false; im.castShadow = true; group.add(im, sm); }
    const fences = w.props.filter((p) => p.type === 'fence');
    if (fences.length) { const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0); const fm = addDetail(new THREE.MeshStandardMaterial({ roughness: 1 }), { a: fences[0].hedge ? 'grass_path_2' : 'rock_boulder_cracked', scaleA: fences[0].hedge ? .9 : .35, str: 1, nk: 1, fade: 120 }); this.extraMats.push(fm); const im = new THREE.InstancedMesh(bg, fm, fences.length), col = new THREE.Color();
      fences.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); tmp.compose(pos.set(p.x, p.y - .1, p.z), q, sc.set(p.len, p.hedge ? .95 : .9, p.hedge ? .7 : .3)); im.setMatrixAt(i, tmp); col.set(p.hedge ? ['#3f6b34', '#4a7a3a', '#35602f'][p.v] : ['#8a8478', '#6e6a62', '#a39a88'][p.v]); im.setColorAt(i, col); });
      im.instanceColor.needsUpdate = true; im.castShadow = true; im.frustumCulled = false; group.add(im); }
    this.sigs = null; this.simT = 0; const sigs = w.props.filter((p) => p.type === 'signal');
    if (sigs.length) { const g = mk({}); g.cyl(0, 0, 0, .1, 5.2, '#2f3136', 'plain', 6); g.box(0, 5.0, 1.6, .12, .12, 3.2, '#2f3136', 'plain'); g.box(0, 4.55, 3.1, .42, 1.15, .36, '#1c1d21', 'plain'); g.box(0, 3.0, .2, .3, .8, .26, '#1c1d21', 'plain');
      const geo = mergeGeometries(g.parts.map((p) => p.geo), false), im = new THREE.InstancedMesh(geo, this.mats.plain, sigs.length), lg = new THREE.SphereGeometry(.12, 8, 6), cols = [0xff3b2f, 0xffb52e, 0x39e06b], lights = cols.map((c) => new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: c }), sigs.length * 2)); lights.forEach((l) => { l.count = 0; });
      sigs.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); tmp.compose(pos.set(p.x, p.y, p.z), q, sc.set(1, 1, 1)); im.setMatrixAt(i, tmp); });
      this.sigs = { list: sigs, lights, last: -1 };
      im.castShadow = true; im.frustumCulled = false; group.add(im); lights.forEach((l) => { l.frustumCulled = false; group.add(l); }); }
    const lamps = w.props.filter((p) => p.type === 'lamp'); this.lampNight = null;
    if (lamps.length) { const g = mk({}), D = '#2b2d31';
      g.cyl(0, 0, 0, .24, .4, D, 'plain', 8); g.cyl(0, .4, 0, .14, 5.8, '#34373c', 'plain', 8, .08); g.cyl(0, 1.6, 0, .17, .14, D, 'plain', 8); g.cyl(0, 4.4, 0, .15, .1, D, 'plain', 8);
      g.box(0, 6.0, .25, .11, .1, .7, '#34373c', 'plain'); g.box(0, 6.12, .85, .1, .1, .7, '#34373c', 'plain'); g.box(0, 6.24, 1.35, .09, .09, .6, '#34373c', 'plain');
      g.box(0, 6.2, 1.55, .5, .14, 1.0, D, 'plain'); g.box(0, 6.34, 1.55, .38, .07, .84, '#3d4046', 'plain'); g.box(0, 5.45, .6, .06, .08, 1.0, D, 'plain'); g.box(0, 2.65, .6, .05, .06, 1.0, D, 'plain');
      const geo = mergeGeometries(g.parts.map((p) => p.geo), false), im = new THREE.InstancedMesh(geo, this.mats.plain, lamps.length);
      const hm = new THREE.InstancedMesh(new THREE.SphereGeometry(.22, 10, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), lamps.length); this.lampMat = hm.material; const hq = new THREE.Vector3();
      /* banderas: tela con tejido, emblema de la faccion y cola en V */
      const bn = lamps.filter((p) => p.banner), tex = bannerTex(F), bgm = new THREE.PlaneGeometry(.9, 2.7, 6, 18); { const ps = bgm.attributes.position; for (let k = 0; k < ps.count; k++) { const u = ps.getX(k) / .9 + .5, vv = ps.getY(k) / 2.7 + .5; ps.setZ(k, .07 * Math.sin(vv * 7 + u * 3) * (1 - vv * .5) * (.4 + u)); } bgm.computeVertexNormals(); }
      const bm = new THREE.InstancedMesh(bgm, new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: .3, alphaTest: .5, side: THREE.DoubleSide, roughness: .92 }), bn.length || 1); bm.count = bn.length; let bi = 0;
      /* luz nocturna: piscina de luz en el suelo, cono tenue y focos reales para las farolas cercanas */
      const pc = document.createElement('canvas'); pc.width = pc.height = 128; { const c2 = pc.getContext('2d'), gr = c2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(.25, 'rgba(255,200,130,.62)'); gr.addColorStop(.6, 'rgba(255,190,110,.2)'); gr.addColorStop(1, 'rgba(255,180,100,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128); }
      const pg = new THREE.PlaneGeometry(14, 14); pg.rotateX(-Math.PI / 2); const pool = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), lamps.length);
      const cc2 = document.createElement('canvas'); cc2.width = 8; cc2.height = 64; { const c2 = cc2.getContext('2d'), gr = c2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); c2.fillStyle = gr; c2.fillRect(0, 0, 8, 64); }
      const cg = new THREE.ConeGeometry(3.6, 6, 20, 1, true); cg.translate(0, -3, 0); const cone = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: 0xffd9a0, alphaMap: new THREE.CanvasTexture(cc2), transparent: true, opacity: .055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), lamps.length);
      const heads = [];
      lamps.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); const P0 = new THREE.Vector3(p.x, p.y, p.z); tmp.compose(pos.set(p.x, p.y, p.z), q, sc.set(1, 1, 1)); im.setMatrixAt(i, tmp);
        const hp = new THREE.Vector3(0, 6.14, 1.55).applyQuaternion(q).add(P0); tmp.compose(hp, q, sc.set(1.1, .3, 2.1)); hm.setMatrixAt(i, tmp); heads.push(hp);
        tmp.compose(hq.set(hp.x, p.y + .14, hp.z), new THREE.Quaternion(), sc.set(1, 1, 1)); pool.setMatrixAt(i, tmp); tmp.compose(hp, new THREE.Quaternion(), sc.set(1, 1, 1)); cone.setMatrixAt(i, tmp);
        if (p.banner) { const bp = new THREE.Vector3(0, 4.05, .6).applyQuaternion(q).add(P0); const qq = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2)); tmp.compose(bp, qq, sc.set(1, 1, 1)); bm.setMatrixAt(bi++, tmp); } });
      const spots = []; for (let k = 0; k < 6; k++) { const sp = new THREE.SpotLight(0xffd7a0, 0, 24, 1.0, 1, 1.3); sp.visible = false; group.add(sp, sp.target); spots.push(sp); }
      im.castShadow = true; for (const o of [im, hm, bm, pool, cone]) o.frustumCulled = false; pool.visible = cone.visible = false; group.add(im, hm, bm, pool, cone); this.lampNight = { pool, cone, spots, heads, on: false, k: 0 }; }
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
  sigState(n, ax) { const ph = (this.simT + n * 3.7 + (ax ? 11 : 0)) % 22; return ph < 9 ? 2 : ph < 11 ? 1 : 0; } /* 0 rojo 1 ambar 2 verde */
  updateSignals() { const S = this.sigs; if (!S) return; const k = Math.floor(this.simT * 2); if (k === S.last) return; S.last = k; S.lights.forEach((l) => { l.count = 0; });
    const tmp = this._tm || (this._tm = new THREE.Matrix4()), q = this._tq || (this._tq = new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), hq = new THREE.Quaternion(), pp = new THREE.Vector3();
    for (const p of S.list) { q.setFromAxisAngle(up, p.rot); const ci = this.sigState(p.n, p.ax); for (const sx of [-.23, .23]) { const l = S.lights[ci]; pp.set(sx, 5.45 - ci * .3, 3.1).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z)); tmp.compose(pp, hq, sc); l.setMatrixAt(l.count++, tmp); } }
    S.lights.forEach((l) => { l.instanceMatrix.needsUpdate = true; }); }
  carBasis(x, z, fx, fz, out) { const hT = this.world.terrain.heightAt, L = 2.1, Wd = .9, rx = fz, rz = -fx, yf = hT(x + fx * L, z + fz * L), yb = hT(x - fx * L, z - fz * L), yr = hT(x + rx * Wd, z + rz * Wd), yl = hT(x - rx * Wd, z - rz * Wd), fw = new THREE.Vector3(fx, (yf - yb) / (2 * L), fz).normalize(), rg0 = new THREE.Vector3(rx, (yr - yl) / (2 * Wd), rz).normalize(), up = new THREE.Vector3().crossVectors(fw, rg0).normalize(), rg = new THREE.Vector3().crossVectors(up, fw);
    out.makeBasis(rg, up, fw); out.setPosition(x, (yf + yb + yr + yl) / 4 + .05, z); return out; }
  updateLampNight() { const L = this.lampNight; if (!L) return; const night = !!this.tod && this.tod.win >= .3; if (night !== L.on) { L.on = night; L.pool.visible = L.cone.visible = night; L.spots.forEach((s) => { s.visible = night; }); }
    if (!night || (L.k = (L.k + 1) % 8) !== 0) return; const cp = this.cam.position, idx = L.heads.map((h, i) => [(h.x - cp.x) ** 2 + (h.z - cp.z) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, L.spots.length);
    L.spots.forEach((sp, k) => { const e = idx[k]; if (!e || e[0] > 90 * 90) { sp.intensity = 0; return; } const h = L.heads[e[1]]; sp.intensity = 55; sp.position.set(h.x, h.y - .1, h.z); sp.target.position.set(h.x, h.y - 6.2, h.z); sp.target.updateMatrixWorld(); }); }
  updateTraffic(dt) { const T = this.traffic; if (!T) return; const night = !!this.tod && this.tod.win >= .3; if (night !== T.night) { T.night = night; for (const o of [T.hl, T.tl, T.bm]) o.visible = night; T.spots.forEach((s) => { s.visible = night; }); } const m2 = this._m2 || (this._m2 = new THREE.Matrix4()), m3 = this._m3 || (this._m3 = new THREE.Matrix4()); const tmp = this._tm || (this._tm = new THREE.Matrix4()), q = this._tq || (this._tq = new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3(), hT = this.world.terrain.heightAt;
    const bk = new Map(); for (const it of T.items) (bk.get(it.e) || bk.set(it.e, []).get(it.e)).push(it);
    const prog = (o) => (o.dir > 0 ? o.t : 1 - o.t) * o.e.length; /* metros recorridos en el sentido de marcha */
    const lead = (it, e, dir, from, lim) => { let g = 1e9, lv = 0; for (const o of bk.get(e) || []) { if (o === it || o.dir !== dir) continue; const d = prog(o) - from; if (d > .3 && d < g && d < lim) { g = d; lv = o.v ?? o.sp; } } return [g, lv]; };
    T.items.forEach((it, i) => { let e = it.e, A = T.nodes[e.a], B = T.nodes[e.b], L = e.length; const nid = it.dir > 0 ? e.b : e.a, s0 = prog(it), dn = L - s0, ax = Math.abs(B.x - A.x) > Math.abs(B.z - A.z) ? 0 : 1, nw = (T.mw && T.mw[nid]) || e.width, stopAt = nw / 2 + 5, red = T.deg[nid] >= 3 && dn < stopAt + 6 && dn > stopAt - 1.5 && this.sigState(nid, ax) < 2;
      it.v = it.v ?? it.sp; let tgt = red ? 0 : it.sp; let [g, lv] = lead(it, e, it.dir, s0, 60);
      if (g > 40 && dn < 40 && it.nx) { const nd = it.nx.a === nid ? 1 : -1; const [g2, lv2] = lead(it, it.nx, nd, -dn, 60); if (g2 < 1e8) { g = g2 + 0; lv = lv2; } }
      if (g < 1e8) { const safe = 5.5 + it.v * .9; if (g < 4.2) tgt = 0; else if (g < safe) tgt = Math.min(tgt, lv * (g - 4.2) / (safe - 4.2)); }
      it.v += (tgt - it.v) * Math.min(1, (tgt < it.v ? 6 : 2.5) * dt); if (it.v < .02) it.v = 0;
      it.t += it.dir * it.v * dt / L;
      if (it.t > 1 || it.t < 0) { const n = it.t > 1 ? e.b : e.a, over = (it.t > 1 ? it.t - 1 : -it.t) * L, opts = (T.adj.get(n) || []).filter((o) => o !== e), nx = opts.length ? opts[Math.floor(((i * 7 + Math.floor(this.simT)) * 2654435761 >>> 0) / 4294967296 * opts.length)] : e;
        const nd = nx === e ? -it.dir : (nx.a === n ? 1 : -1), free = nx === e || !(bk.get(nx) || []).some((o) => o.dir === nd && prog(o) < 10 && o !== it); it.w = (it.w || 0) + dt;
        if (free || it.w > 5) { it.w = 0; const li = bk.get(e); if (li) li.splice(li.indexOf(it), 1); it.e = nx; it.dir = nd; (bk.get(nx) || bk.set(nx, []).get(nx)).push(it); it.t = nd > 0 ? Math.min(1, over / nx.length) : Math.max(0, 1 - over / nx.length); it.nx = null; e = nx; A = T.nodes[e.a]; B = T.nodes[e.b]; L = e.length; }
        else { it.t = it.dir > 0 ? 1 : 0; it.v = 0; } }
      if (!it.nx) { const n2 = it.dir > 0 ? it.e.b : it.e.a, o2 = (T.adj.get(n2) || []).filter((o) => o !== it.e); it.nx = o2.length ? o2[(i * 5 + Math.floor(n2 * 3)) % o2.length] : null; }
      const ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, lane = it.dir * e.width * .22, tx = uz * lane, tz = -ux * lane; if (it.ox === undefined) { it.ox = tx; it.oz = tz; it.hd = Math.atan2(ux * it.dir, uz * it.dir); } const kk = Math.min(1, 3 * dt); it.ox += (tx - it.ox) * kk; it.oz += (tz - it.oz) * kk;
      const th = Math.atan2(ux * it.dir, uz * it.dir); let dh = th - it.hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); it.hd += dh * Math.min(1, 5 * dt);
      const x = A.x + (B.x - A.x) * it.t + it.ox, z = A.z + (B.z - A.z) * it.t + it.oz;
      this.carBasis(x, z, Math.sin(it.hd), Math.cos(it.hd), tmp); T.im.setMatrixAt(i, tmp); it.px = x; it.pz = z; if (T.night) { T.bm.setMatrixAt(i, tmp); let k = 0; for (const [lx, ly, lz, M] of [[-.62, .68, 2.16, T.hl], [.62, .68, 2.16, T.hl], [-.65, .75, -2.16, T.tl], [.65, .75, -2.16, T.tl]]) { m2.makeTranslation(lx, ly, lz); m3.multiplyMatrices(tmp, m2); M.setMatrixAt(i * 2 + (k++ & 1), m3); } } });
    if (T.night) { T.hl.instanceMatrix.needsUpdate = T.tl.instanceMatrix.needsUpdate = T.bm.instanceMatrix.needsUpdate = true; const cp = this.cam.position, near = T.items.map((it, i) => [Math.hypot((it.px || 0) - cp.x, (it.pz || 0) - cp.z), it]).sort((a, b) => a[0] - b[0]).slice(0, T.spots.length); T.spots.forEach((sp, k) => { const c = near[k] && near[k][1]; if (!c || near[k][0] > 160) { sp.intensity = 0; return; } const e = c.e, A = T.nodes[e.a], B = T.nodes[e.b], ux = (B.x - A.x) / e.length * c.dir, uz = (B.z - A.z) / e.length * c.dir, y = this.world.terrain.heightAt(c.px, c.pz); sp.intensity = 90; sp.position.set(c.px + ux * 2, y + .8, c.pz + uz * 2); sp.target.position.set(c.px + ux * 14, y, c.pz + uz * 14); sp.target.updateMatrixWorld(); }); } T.im.instanceMatrix.needsUpdate = true; }
  updatePeds(dt) { const T = this.peds; if (!T) return; this.pt = (this.pt || 0) + dt; const tmp = this._tm || (this._tm = new THREE.Matrix4()), q = this._tq || (this._tq = new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3(), hT = this.world.terrain.heightAt;
    T.items.forEach((it, i) => { const e = it.e, A = T.nodes[e.a], B = T.nodes[e.b], L = e.length; it.t += it.dir * it.sp * dt / L; if (it.t > 1) it.t -= 1; if (it.t < 0) it.t += 1; const ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, off = it.side * (e.width / 2 + 1.5), tt = (e.width / 2 + 9) / L + it.t * (1 - 2 * (e.width / 2 + 9) / L), x = A.x + (B.x - A.x) * tt + uz * off, z = A.z + (B.z - A.z) * tt - ux * off, bob = Math.abs(Math.sin(this.pt * 7 + it.ph)) * .05;
      q.setFromAxisAngle(up, Math.atan2(ux * it.dir, uz * it.dir)); tmp.compose(pos.set(x, hT(x, z) + .15 + bob, z), q, sc); T.im.setMatrixAt(i, tmp); }); T.im.instanceMatrix.needsUpdate = true; }
  frame() { this.r.info.autoReset = false; this.r.info.reset(); const now = performance.now(), dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.fps += (1 / Math.max(dt, 1e-3) - this.fps) * .1; this.step(dt); this.simT = (this.simT || 0) + dt; this.updateLampNight(); this.updateSignals(); this.updateTraffic(dt); this.updatePeds(dt);
    if (this.world) { this.sun.target.position.set(this.cam.position.x, 0, this.cam.position.z); this.sun.position.set(this.cam.position.x + this.tod.sp[0], this.tod.sp[1], this.cam.position.z + this.tod.sp[2]); }
    this.sky.position.copy(this.cam.position); if (this.chunks && (this.lodK = ((this.lodK || 0) + 1) % 10) === 0) for (const c of this.chunks) { const far = Math.hypot(c.x - this.cam.position.x, c.z - this.cam.position.z) > (this.quality === 'low' ? 380 : 560); for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; }
    if (this.useFx && this.composer) this.composer.render(dt); else this.r.render(this.scene, this.cam); }
}
