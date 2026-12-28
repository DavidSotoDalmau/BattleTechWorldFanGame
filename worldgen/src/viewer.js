import { buildBridge } from './bridgeGeo.js';
import { SM, MOB, ANI } from './mat.js';
import { nextResScale2, lowFpsTracker } from './mobileProfile.js';
import { createBlobShadows } from './blobShadow.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildParts, mk, indRamp } from './buildingGeo.js';
import { IDENTITY_NODOOR, IDENTITY_ARCHETYPES } from './identityGeo.js';
import { FACTIONS } from './factions.js';
import { addDetail, logoUrl } from './materials.js';
import { facadeParts, FACADE_ARCHETYPES } from './facadeDetail.js';
import { roadSdf } from './roadSdf.js';
import { roundaboutMeshGen } from './roundaboutMesh.js';
import { createTraffic, sigPhase } from './traffic.js';
import { FlowerLayer } from './flowers.js';
import { buildCarModel, CAR_MODEL_COUNT, CAR_PALETTE, hash32, pickCarModel, pickCarColor } from './carModels.js';
import { createShoppers } from './shoppers.js';
import { buildServicesGen } from './serviceMesh.js';
import { buildCrowd } from './crowd.js';
import { CROWD_ASSETS } from './crowdAssets.js';
import { CAR_META, loadCarPack } from './carAssets.js';
import { loadCarVariants, carMaterial, pickVariant } from './carsGlb.js';
import { createCommercialLightsGen } from './commercialLights.js';
import { createVenues } from './venueMesh.js';
import { InteriorController } from './interior/controller.js';
import { buildFarmland } from './farmlandMesh.js';
import { buildAirfieldGroup, buildExtTerrain } from './airfieldGeo.js';
import { fencePieces } from './airfield.js';
import { buildParksGroup } from './parkGeo.js';
import { makeParkMaterials } from './parkMats.js';
import { palaceColliders } from './palaceCompound.js';
import { buildPalaceLights } from './palaceLights.js';
import { buildPortGroup } from './portGeo.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { makeGradePass, tuneGrade } from './gradePass.js';

const TOD = {
  morning: { ex: .92, zen: '#5d8fc4', sky: '#9ec3e0', fog: '#b9cfe0', sun: '#ffe2b8', si: 2.2, sp: [-300, 220, 200], hemi: .9, win: 0 },
  noon: { ex: .78, zen: '#3f7fd0', sky: '#7fb2e6', fog: '#c7dcef', sun: '#fff6e6', si: 3, sp: [100, 480, 120], hemi: 1.1, win: 0 },
  sunset: { zen: '#3a4f8a', sky: '#d98a62', fog: '#d9a37e', sun: '#ffb070', si: 2.6, sp: [380, 230, 200], hemi: 1.1, win: .35, hc: '#e8e4ee' },
  night: { zen: '#050a1c', sky: '#0d1530', fog: '#141c38', sun: '#7f98e0', si: .9, sp: [-200, 300, 100], hemi: .55, hc: '#44507a', win: .55 },
};
const H32 = (x, y, s) => { let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const LAMP_RED = new THREE.Color(1, .22, .16), LAMP_WHITE = new THREE.Color(1, 1, 1); /* Pulido 39: farolas rojas de la avenida ceremonial */
function winTex(kind) { // 'c' color, 'e' emisiva, 'rm' rugosidad(G)/metal(B); 8x8 ventanas con encendido aleatorio por planta y ventana
  const N = 8, C = 128, S = N * C, k = MOB.on ? MOB.win / 128 : 1, c = document.createElement('canvas'); c.width = c.height = S * k; const g = c.getContext('2d'); if (k !== 1) g.scale(k, k);
  g.fillStyle = kind === 'e' ? '#000' : kind === 'rm' ? 'rgb(0,235,0)' : '#ffffff'; g.fillRect(0, 0, S, S);
  const WARM = ['#ffd9a0', '#ffe9c4', '#fff4e0', '#ffc880', '#ffb070', '#cfe3ff', '#fff0b8'];
  for (let y = 0; y < N; y++) { const rowB = Math.pow(H32(0, y, 3), 1.6); for (let x = 0; x < N; x++) { const X = x * C + 26, Y = y * C + 22, W = 76, H = 74, colB = H32(x, 0, 5) * .25, lit = H32(x, y, 1) < .08 + rowB * .55 + colB;
    if (kind === 'e') { if (lit) { const col = WARM[Math.floor(H32(x, y, 2) * WARM.length)], br = .45 + H32(x, y, 4) * .55; g.globalAlpha = br; g.fillStyle = col; g.fillRect(X + 3, Y + 3, W - 6, H - 6);
        if (!MOB.on) { /* Pulido 71 (solo PC): interiores variados: tele azulada, lampara de techo, siluetas de personas, lamparas y muebles */
          g.globalAlpha = 1; if (H32(x, y, 10) < .14) { g.globalAlpha = br; g.fillStyle = H32(x, y, 11) < .5 ? '#8fb8ff' : '#b7a0ff'; g.fillRect(X + 3, Y + 3, W - 6, H - 6); g.globalAlpha = 1; }
          const lg = g.createLinearGradient(0, Y, 0, Y + H); lg.addColorStop(0, 'rgba(255,255,255,.32)'); lg.addColorStop(.6, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = lg; g.fillRect(X + 3, Y + 3, W - 6, H - 6);
          const sv = H32(x, y, 12), px = X + 14 + H32(x, y, 13) * (W - 34); g.fillStyle = 'rgba(18,12,8,.88)';
          if (sv < .22) { g.beginPath(); g.arc(px, Y + H * .52, 6, 0, 6.3); g.fill(); g.fillRect(px - 9, Y + H * .52 + 6, 18, H * .48 - 9); }
          else if (sv < .36) { g.fillRect(px, Y + H * .45, 3, H * .55 - 4); g.beginPath(); g.moveTo(px - 8, Y + H * .45); g.lineTo(px + 11, Y + H * .45); g.lineTo(px + 7, Y + H * .3); g.lineTo(px - 4, Y + H * .3); g.fill(); }
          else if (sv < .48) g.fillRect(X + W * .55, Y + H * .62, W * .4, H * .38 - 4); }
        const cur = H32(x, y, 6); if (cur < .3) { g.globalAlpha = .75; g.fillStyle = '#1a1208'; g.fillRect(X + 3, Y + 3, W - 6, (H - 6) * (.3 + cur * 1.2)); } g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(X + W / 2 - 1.5, Y, 3, H); g.fillRect(X, Y + H * .38, W, 3); } continue; }
    if (kind === 'rm') { g.fillStyle = 'rgb(0,18,200)'; g.fillRect(X, Y, W, H); continue; }
    g.fillStyle = '#9a9a98'; g.fillRect(X - 5, Y - 5, W + 10, H + 10);
    const gr = g.createLinearGradient(X, Y, X + W, Y + H); gr.addColorStop(0, '#41566b'); gr.addColorStop(.5, '#1d2a37'); gr.addColorStop(1, '#2d4054'); g.fillStyle = gr; g.fillRect(X, Y, W, H);
    if (!MOB.on) { /* Pulido 71 (solo PC): reflejo de cielo en el cristal, persianas/cortinas por ventana y sombra de la jamba (profundidad) */
      const sk = g.createLinearGradient(X, Y, X, Y + H); sk.addColorStop(0, 'rgba(150,185,225,.42)'); sk.addColorStop(.45, 'rgba(110,140,175,.12)'); sk.addColorStop(1, 'rgba(10,18,28,.0)'); g.fillStyle = sk; g.fillRect(X, Y, W, H);
      g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(X + W * .15, Y + H); g.lineTo(X + W * .45, Y); g.lineTo(X + W * .6, Y); g.lineTo(X + W * .3, Y + H); g.fill();
      const ty = H32(x, y, 8), bl = H32(x, y, 9) * H; if (ty < .3) { g.fillStyle = ty < .15 ? 'rgba(232,226,210,.82)' : 'rgba(205,190,160,.8)'; g.fillRect(X + 2, Y + 2, W - 4, bl * .8 + 6); g.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = Y + 4; yy < Y + bl * .8 + 6; yy += 5) g.fillRect(X + 2, yy, W - 4, 1); }
      else if (ty < .45) { g.fillStyle = 'rgba(170,70,60,.55)'; g.fillRect(X + 2, Y + 2, W * .22, H - 4); g.fillRect(X + W - W * .22 - 2, Y + 2, W * .22, H - 4); }
      g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(X, Y, W, 5); g.fillRect(X, Y, 4, H); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(X + W - 3, Y, 3, H); }
    g.fillStyle = '#b8b8b4'; g.fillRect(X + W / 2 - 1.5, Y, 3, H); g.fillRect(X, Y + H * .38, W, 3); g.fillStyle = '#6e6e6a'; g.fillRect(X - 8, Y + H + 5, W + 16, 5); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = kind === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = ANI(8); return t; }

function bannerTex(F) { const W = 256, H = 768, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), [c0, c1] = F.palette.banner;
  g.fillStyle = c0; g.fillRect(0, 0, W, H);
  const bc = document.createElement('canvas'); bc.width = W; bc.height = H; const b = bc.getContext('2d'); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 4) { b.fillStyle = (y / 4) % 2 ? '#a0a0a0' : '#606060'; b.fillRect(0, y, W, 2); } for (let x = 0; x < W; x += 4) { b.fillStyle = (x / 4) % 2 ? 'rgba(200,200,200,.5)' : 'rgba(40,40,40,.5)'; b.fillRect(x, 0, 2, H); }
  g.globalAlpha = .13; for (let y = 0; y < H; y += 4) { g.fillStyle = y % 8 ? '#000' : '#fff'; g.fillRect(0, y, W, 1); } for (let x = 0; x < W; x += 4) { g.fillStyle = x % 8 ? '#000' : '#fff'; g.fillRect(x, 0, 1, H); } g.globalAlpha = 1;
  g.strokeStyle = c1; g.lineWidth = 8; g.strokeRect(14, 14, W - 28, H - 70); g.lineWidth = 2; g.strokeRect(26, 26, W - 52, H - 94);
  const cx = W / 2, cy = 250, LS = 196, id = F.id; g.strokeStyle = c1; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, LS / 2 + 14, 0, 7); g.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = ANI(8); const url = logoUrl(id); if (url) { const im = new Image(); im.onload = () => { g.drawImage(im, cx - LS / 2, cy - LS / 2, LS, LS); map.needsUpdate = true; }; im.src = url; }
  g.fillStyle = c1; for (let k = 0; k < 5; k++) { g.fillRect(cx - 60 + k * 30, 420, 14, 14 + (k % 2) * 30); } g.fillRect(cx - 60, 540, 120, 10); g.fillRect(cx - 40, 570, 80, 8);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, H); g.lineTo(W / 2, H - 70); g.lineTo(W, H); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
  const bump = new THREE.CanvasTexture(bc); return { map, bump }; }
function glassTex(emissive) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = emissive ? '#000' : '#cfd6dc'; g.fillRect(0, 0, 256, 256);
  const WARM = ['#ffd9a0', '#ffe9c4', '#fff4e0', '#ffc880', '#cfe3ff'];
  for (let y = 0; y < 8; y++) { const rowB = Math.pow(H32(1, y, 13), 1.6); for (let x = 0; x < 8; x++) { const lit = H32(x, y, 11) < .06 + rowB * .5;
    if (emissive) { if (lit) { g.globalAlpha = .45 + H32(x, y, 14) * .55; g.fillStyle = WARM[Math.floor(H32(x, y, 12) * WARM.length)]; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); g.globalAlpha = 1; } }
    else { const gr = g.createLinearGradient(0, y * 32, 0, y * 32 + 32); gr.addColorStop(0, H32(x, y, 15) < .3 ? '#8fb4cf' : '#a9c8de'); gr.addColorStop(1, '#6f97b8'); g.fillStyle = gr; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = emissive ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = ANI(8); return t; }
const SKY_VS = 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_FS = 'uniform vec3 top,hor,sunC,sunD;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(normalize(vP),normalize(sunD)),0.);c+=sunC*(pow(s,600.)*2.+pow(s,8.)*.25);gl_FragColor=vec4(c,1.);}';
export class Viewer {
  constructor(canvas, profile = null, opts = {}) {
    const EMB = !!opts.renderer; /* Pulido 63: modo incrustado (planeta): renderer ajeno, sin bucle propio, sin controles, sin ajustes globales del renderer */
    this.embed = EMB;
    const P = this.P = profile && profile.mobile ? profile : null; MOB.on = !!P; MOB.win = P ? P.winCell : 128; this.resScale = P && P.resStart || 1; /* perfil movil: solo si profile.mobile; sin perfil todo queda como siempre */
    this.r = opts.renderer || new THREE.WebGLRenderer(P ? { canvas, antialias: !!P.antialias, powerPreference: 'high-performance', alpha: false, stencil: false } : { canvas, antialias: true }); if (!EMB) { this.r.setPixelRatio(P ? P.dprMax : Math.min(devicePixelRatio, 2)); this.r.shadowMap.enabled = !P; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15; }
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, P ? 1 : .5, 6000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6a645c, 1); this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.castShadow = !P; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .5;
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -300; sc.right = sc.top = 300; sc.near = 10; sc.far = 1800; this.scene.add(this.hemi, this.sun, this.sun.target); if (!P && !EMB) this.initClouds();
    const grain = (metal) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = metal ? '#cfcfcf' : '#d6d6d6'; g.fillRect(0, 0, 256, 256); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; if (metal) { for (let y = 0; y < 256; y++) { g.fillStyle = `rgba(${R() < .5 ? 255 : 0},${R() < .5 ? 255 : 0},${R() < .5 ? 255 : 0},${.03 + R() * .07})`; g.fillStyle = R() < .5 ? `rgba(255,255,255,${.04 + R() * .1})` : `rgba(0,0,0,${.03 + R() * .08})`; g.fillRect(0, y, 256, 1); } } else { for (let k = 0; k < 140; k++) { const x = R() * 256, w = .6 + R() * 2.2; g.strokeStyle = R() < .6 ? `rgba(0,0,0,${.05 + R() * .16})` : `rgba(255,255,255,${.04 + R() * .08})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) g.lineTo(x + Math.sin(y * .05 + k) * 3 + (R() - .5) * 2, y); g.stroke(); } for (let k = 0; k < 4; k++) { const x = R() * 256, y = R() * 256; g.strokeStyle = 'rgba(0,0,0,.18)'; for (let q = 1; q < 5; q++) { g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 2 + q * 2.2, 9 + q * 7, 0, 0, 7); g.stroke(); } } } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI(8); return t; };
    this.winU = { uH: { value: 20 }, uT: { value: 0 } };
    this.winPatch = (m) => { const prevC = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { prevC.call(m, sh, rr); sh.uniforms.uH = this.winU.uH; sh.uniforms.uT = this.winU.uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float bid; varying float vBid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBid = bid;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBid; uniform float uH, uT; float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 s = floor(vEmissiveMapUv * 8.) + floor(vBid + .5) * vec2(1.37, 2.11); float a = hh(s), b = hh(s + 7.3), c = hh(s + 13.1), d = hh(s + 3.7), H = uH;
        float onT = 17.8 + a * 3.2, bed = c > .86 ? 33. : 22. + b * 5., wake = 29.5 + d * 2.;
        float f = smoothstep(onT, onT + .2, H) * (1. - smoothstep(bed, bed + .2, H));
        f = max(f, smoothstep(wake, wake + .2, H) * step(c, .5) * (1. - smoothstep(31.2, 31.6, H)));
        f = max(f, step(.93, a) * step(bed, H) * step(H, wake) * step(fract(H * 1.3 + b * 7.), .16));
        float tv = step(a, .1) * step(.4, f); float fl = tv * (.7 + .3 * sin(uT * 9. + b * 60.) * sin(uT * 5.3 + d * 40.));
        totalEmissiveRadiance *= f * (tv > .5 ? fl : 1.) * mix(vec3(1.), vec3(.65, .8, 1.15), tv); } `); }; };
    const plankTex = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 4; k++) { const x0 = k * 64, t = 196 + Math.floor(R() * 40); g.fillStyle = `rgb(${t},${t - 6},${t - 14})`; g.fillRect(x0, 0, 64, 256);
        for (let s = 0; s < 26; s++) { const x = x0 + 4 + R() * 56; g.strokeStyle = R() < .65 ? `rgba(40,20,5,${.06 + R() * .16})` : `rgba(255,240,210,${.05 + R() * .08})`; g.lineWidth = .6 + R() * 1.8; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) g.lineTo(x + Math.sin(y * .03 + s + k) * 2 + (R() - .5), y); g.stroke(); }
        if (R() < .6) { const ky = 30 + R() * 190, kx = x0 + 14 + R() * 36; g.fillStyle = 'rgba(50,25,8,.35)'; g.beginPath(); g.ellipse(kx, ky, 3 + R() * 2, 6 + R() * 4, 0, 0, 6.3); g.fill(); }
        g.fillStyle = 'rgba(25,12,4,.8)'; g.fillRect(x0 + 62, 0, 2, 256); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x0, 0, 1, 256); }
      const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI(4); return t; };
    this.mats = { plank: new SM({ vertexColors: true, map: P ? undefined : plankTex(), roughness: .88 }), floor: new SM({ vertexColors: true, roughness: .92 }), wood: new SM({ vertexColors: true, map: P ? undefined : grain(false), roughness: .72 }), metal: new SM({ vertexColors: true, map: P ? undefined : grain(true), roughness: .34, metalness: .85 }), win: new SM({ vertexColors: true, map: winTex('c'), emissiveMap: winTex('e'), roughnessMap: P ? undefined : winTex('rm'), metalnessMap: P ? undefined : winTex('rm'), emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1 }),
      plain: new SM({ vertexColors: true, roughness: .85 }), glass: new SM({ vertexColors: true, map: glassTex(false), emissiveMap: glassTex(true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .14, metalness: .7 }), roof: new SM({ vertexColors: true, roughness: .7, metalness: .05 }), pane: new SM({ vertexColors: true, transparent: true, opacity: .2, roughness: .03, metalness: .25, depthWrite: false }) };
    if (P) for (const k of Object.keys(P.kindMap)) this.mats[k] = this.mats.plain; /* movil: menos materiales = menos draw calls */
    this.pmrem = new THREE.PMREMGenerator(this.r); this.wet = { value: .5 }; this.neon = { value: 0 };
    this.orbit = EMB ? null : new OrbitControls(this.cam, canvas); if (!EMB) this.orbit.maxPolarAngle = 1.5; if (P && !EMB) { this.orbit.minDistance = 25; this.orbit.maxDistance = 1100; }
    this.keys = {}; this.yaw = 0; this.pitch = 0; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.onGround = false; this.mode = 'aerial'; this.worldGroup = null; this.canvas = canvas;
    if (!EMB) {
    addEventListener('keydown', (e) => { this.keys[e.code] = true; }); addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    canvas.addEventListener('click', () => { if (!P && this.mode !== 'aerial') canvas.requestPointerLock?.(); });
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { this.yaw -= e.movementX * .0022; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * .0022)); } }); }
    if (EMB) { this.quality = 'medium'; this.useFx = false; this.applyFx = () => { this.useFx = false; }; } else { addEventListener('resize', () => this.resize()); this.resize(); }
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4800, 24, 12), new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() } } })); this.sky.renderOrder = -1; this.scene.add(this.sky); this.setTod('sunset'); this.last = performance.now(); this.fps = 60;
    if (!P || P.interior) this.interior = new InteriorController(this); /* Pulido 64: solo escucha la tecla E; no hace nada hasta entrar */
    if (!EMB) this.r.setAnimationLoop(() => this.frame());
  }
  updateEnv(t) { if (this.P) { this.wet.value = t.win > .5 ? .9 : t.win > 0 ? .3 : .12; return; } if (!this.sky || !this.pmrem) return; const p = this.sky.position.clone(); this.sky.position.set(0, 0, 0); const sc = new THREE.Scene(); sc.add(this.sky);
    { /* Pulido 71: el entorno que reflejan cristales y metales incluye suelo y una linea de edificios lejanos (no solo cielo liso) */
      if (!this._envX) { const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x777777, side: THREE.DoubleSide, fog: false }), gmat = new THREE.MeshBasicMaterial({ color: 0x555555, side: THREE.BackSide, fog: false });
        g.add(new THREE.Mesh(new THREE.SphereGeometry(4000, 24, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gmat));
        const bx = []; let sd = 17; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2 + R() * .03, h = 25 + Math.pow(R(), 2.2) * 380, w = 60 + R() * 90, geo = new THREE.BoxGeometry(w, h, 60 + R() * 80); geo.translate(0, h / 2 - 20, 0); geo.rotateY(-a); geo.translate(Math.cos(a) * 2600, 0, Math.sin(a) * 2600); bx.push(geo); }
        g.add(new THREE.Mesh(mergeGeometries(bx, false), mat)); this._envX = { g, mat, gmat }; }
      const hc = new THREE.Color(t.fog), night = t.win > 1; this._envX.mat.color.copy(hc).multiplyScalar(night ? .5 : .62); this._envX.gmat.color.copy(hc).multiplyScalar(night ? .35 : .5).lerp(new THREE.Color('#4a453d'), .4); sc.add(this._envX.g); }
    const rt = this.pmrem.fromScene(sc, 0.02, 1, 9000); this.scene.add(this.sky); this.sky.position.copy(p); this.scene.environment?.dispose?.(); this.scene.environment = rt.texture; this.wet.value = t.win > .5 ? .9 : t.win > 0 ? .3 : .12; const k = t.win > 1 ? .5 : t.win > 0 ? .9 : 1; for (const m of Object.values(this.mats || {})) m.envMapIntensity = k; if (this.extraMats) for (const m of this.extraMats) m.envMapIntensity = k; }
  setupMaterials(F) {
    const brick = ['steiner', 'davion', 'marik'].includes(F.id), M = this.mats;
    this.extraMats = []; this.neon.value = 0;
    addDetail(M.win, { a: brick ? 'brick_wall_02' : 'concrete_wall_008', topDark: true, scaleA: brick ? .45 : .35, str: .95, nk: 1, streak: .7, fade: 320 });
    addDetail(M.plain, { a: 'concrete_wall_008', topDark: true, scaleA: .3, str: .9, nk: 1, streak: .6, fade: 300 });
    if (!this.P) addDetail(M.floor, { a: 'concrete_pavement', scaleA: .35, str: .8, nk: 1, fade: 220 });
    addDetail(M.roof, { a: 'roof_tiles_14', scaleA: .3, str: .5, nk: .5, fade: 200 });
    addDetail(M.glass, { a: 'concrete_wall_008', topDark: true, scaleA: .5, str: .2, nk: 0, streak: .5, fade: 200 });
    /* Pulido 66: al estar dentro de un edificio se recorta su huella exterior (suelos, aleros, techos) para que no atraviesen las salas */
    this.cutA = this.cutA || { value: new THREE.Vector4(0, 0, 0, 0) }; this.cutB = this.cutB || { value: new THREE.Vector4(1, 0, 0, 0) };
    for (const k of new Set(['win', 'glass', 'plain', 'roof', 'wood', 'metal', 'floor', 'plank'].map((q) => M[q]))) { if (k.userData.cutPatched) continue; k.userData.cutPatched = true; const prevC = k.onBeforeCompile; k.onBeforeCompile = (sh, rr) => { prevC.call(k, sh, rr); sh.uniforms.uCutA = this.cutA; sh.uniforms.uCutB = this.cutB;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutP = transformed;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutP; uniform vec4 uCutA, uCutB;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uCutB.w > .5 && vCutP.y > uCutB.z) { vec2 d = vCutP.xz - uCutA.xy; vec2 l = vec2(d.x * uCutB.x - d.y * uCutB.y, d.x * uCutB.y + d.y * uCutB.x); float m = vCutP.y > uCutB.z + 2.4 ? 3.2 : .45; if (abs(l.x) < uCutA.z + m && abs(l.y) < uCutA.w + m) discard; }'); };
      k.customProgramCacheKey = ((o) => () => (o ? o.call(k) : '') + 'cut')(k.customProgramCacheKey); k.needsUpdate = true; }
    this.setCut = (b) => { if (!b) { this.cutB.value.w = 0; return; } this.cutA.value.set(b.position.x, b.position.z, b.dimensions.width / 2, b.dimensions.depth / 2); this.cutB.value.set(Math.cos(b.rotation), Math.sin(b.rotation), b.position.y - .5, 1); };
    this.winPatch(M.win); this.winPatch(M.glass);
    M.glass.envMapIntensity = 1.6; M.glass.needsUpdate = M.win.needsUpdate = M.plain.needsUpdate = M.roof.needsUpdate = true;
  }
  initFx() {
    if (this.composer) return; const sz = this.r.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.r, rt); this.composer.setPixelRatio(this.r.getPixelRatio()); this.passRender = new RenderPass(this.scene, this.cam); this.composer.addPass(this.passRender);
    this.passSsao = new SSAOPass(this.scene, this.cam, sz.x, sz.y); this.passSsao.kernelRadius = 6; this.passSsao.minDistance = .004; this.passSsao.maxDistance = .08; this.composer.addPass(this.passSsao);
    this.passBloom = new UnrealBloomPass(sz, .3, .35, 1.4); this.composer.addPass(this.passBloom); this.composer.addPass(new OutputPass()); this.passGrade = makeGradePass(); this.composer.addPass(this.passGrade);
  }
  applyFx() { if (this.P) { this.useFx = false; return; } const q = this.quality; this.useFx = q !== 'low'; if (!this.useFx) return; this.initFx(); this.passSsao.enabled = q !== 'low'; this.passSsao.kernelRadius = q === 'high' ? 6 : 5; if (this.passGrade) tuneGrade(this.passGrade, this.todKey); this.passBloom.enabled = true; this.passBloom.strength = this.tod && this.tod.win > .3 ? .32 : .15; }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.composer?.setSize(w, h); }
  initClouds() { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), im = g.createImageData(256, 256); let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const G = 16, gr = []; for (let i = 0; i <= G * G; i++) gr.push(R());
      const vn = (x, y, f) => { const X = x * f, Y = y * f, xi = Math.floor(X), yi = Math.floor(Y), tx = X - xi, ty = Y - yi, h = (a, b) => gr[((a % f + f) % f) + ((b % f + f) % f) * G], sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy; };
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 256, w = y / 256, d = Math.hypot(u - .5, w - .5) * 2, n = vn(u, w, 4) * .5 + vn(u, w, 8) * .3 + vn(u, w, 16) * .2, a = Math.max(0, Math.min(1, (n - .22 - d * d * .55) * 3.2)), k = (y * 256 + x) * 4, sh = 205 + (1 - n) * 50 | 0; im.data[k] = sh; im.data[k + 1] = sh; im.data[k + 2] = Math.min(255, sh + 6); im.data[k + 3] = a * 255 | 0; }
    g.putImageData(im, 0, 0); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const N = 64, geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    this.cloudMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: .92 }); const m = new THREE.InstancedMesh(geo, this.cloudMat, N); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 5;
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .45, side: THREE.DoubleSide });
    this.cloudData = Array.from({ length: N }, () => ({ x: (R() - .5) * 3400, z: (R() - .5) * 3400, y: 380 + R() * 160, s: 110 + R() * 190, r: R() * 6.28, e: .6 + R() * .5 })); this.clouds = m; this.scene.add(m); this.updateClouds(0); }
  updateClouds(dt) { const m = this.clouds; if (!m) return; const q = this._cq || (this._cq = new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0), mt = this._cm || (this._cm = new THREE.Matrix4()), p = new THREE.Vector3(), s = new THREE.Vector3(); this.cloudData.forEach((c, i) => { c.x += 5 * dt; c.z += 2 * dt; if (c.x > 1800) c.x -= 3600; if (c.z > 1800) c.z -= 3600; q.setFromAxisAngle(up, c.r); mt.compose(p.set(c.x, c.y, c.z), q, s.set(c.s, 1, c.s * c.e)); m.setMatrixAt(i, mt); }); m.instanceMatrix.needsUpdate = true; }
  setTod(k) { const t = TOD[k]; this.tod = t; this.todKey = k; this.scene.background = new THREE.Color(t.fog); const u = this.sky.material.uniforms; u.top.value.set(t.zen || t.sky); u.hor.value.set(t.fog); u.sunC.value.set(t.sun).multiplyScalar(.6); u.sunD.value.set(...t.sp); this.updateEnv(t); this.updateWater?.(t); this.blob?.setTod(t); this.applyFx?.(); this.r.toneMappingExposure = t.ex || 1.15; this.scene.fog = new THREE.Fog(t.fog, this.P ? this.P.fogNear : 400, this.fogFar || (this.P ? this.P.fogFar : 2600)); this.sun.color.set(t.sun); this.sun.intensity = t.si; this.sun.position.set(...t.sp); this.hemi.intensity = t.hemi; this.hemi.color.set(t.hc || t.sky); this.hemi.groundColor.set('#6a645c'); this.mats.win.emissiveIntensity = t.win; this.mats.glass.emissiveIntensity = t.win; this.airfieldApi?.set(t.win); this.palaceApi?.set(t.win); this.portApi?.set(t.win); if (this.cloudMat) { this.cloudMat.color.set(t.sun).lerp(new THREE.Color(t.fog), .45).multiplyScalar(Math.min(1.1, .3 + t.si * .45)); } }

  setRes(s) { this.resScale = s; if (this._rs) this._rs.scale = s; this.r.setPixelRatio(this.P.dprMax * s); }
  safeIdx(g) { return this.noUint32 && g.index && g.attributes.position.count > 65535 ? g.toNonIndexed() : g; } /* movil sin OES_element_index_uint: sin indices de 32 bit */
  inR(x, z, m = 0) { const R = this.rad; return !R || Math.hypot(x - R.x, z - R.z) <= R.r + m; }
  edgeIn(e, nodes) { const R = this.rad; if (!R) return true; const A = nodes[e.a], B = nodes[e.b]; return this.inR((A.x + B.x) / 2, (A.z + B.z) / 2, e.length / 2); }
  /* perfil movil: tope de fps y escalado dinamico de resolucion; devuelve false si hay que saltarse este frame */
  mobileGate() { const now = performance.now(), P = this.P; if (this.paused) return false; if (this._lastR && now - this._lastR < 1000 / P.fpsCap - 3) return false; this._lastR = now; this._fw = (this._fw || 0) + 1; if (!this._f0) this._f0 = now;
    if (now - this._f0 >= 1000) { const fps = this._fw * 1000 / (now - this._f0); this._fw = 0; this._f0 = now; this.fpsMeasured = fps;
      if (now > (this._warm || 0)) { if (!this.noDynRes) { const s = nextResScale2(this._rs || (this._rs = { scale: this.resScale }), fps, now, { cap: P.fpsCap, min: P.resMin, max: 1 }); this._rs = s; if (s.scale !== this.resScale) this.setRes(s.scale); }
        const lt = this._lt = lowFpsTracker(this._lt, fps, this.noDynRes ? P.resMin : this.resScale, P.resMin, now); if (lt.drop && !this._lowFired) { this._lowFired = true; if (this.onLowFps) this.onLowFps(fps); } } } return true; }
  setQuality(q) { if (this.P) { this.quality = 'low'; this.sun.castShadow = false; this.fogFar = this.P.fogFar; this.scene.fog.far = this.fogFar; this.setRes(this.resScale); return; } this.quality = q; queueMicrotask(() => this.applyFx()); this.sun.castShadow = q !== 'low'; this.sun.shadow.mapSize.set(q === 'high' ? 4096 : 2048, q === 'high' ? 4096 : 2048); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.sun.shadow.normalBias = q === 'high' ? .3 : .5; this.sun.shadow.bias = q === 'high' ? -.0002 : -.0004; this.fogFar = q === 'low' ? 1400 : q === 'high' ? 3600 : 2600; this.scene.fog.far = this.fogFar; this.r.setPixelRatio(q === 'low' ? 1 : Math.min(devicePixelRatio, 2)); }

  /* movil nivel 0: las aceras en relieve solo se dibujan cerca de la camara (lejos basta la acera pintada en el shader del terreno) */
  contactShadows(w) { /* anillo degradado oscuro alrededor de cada huella; sigue el terreno */
    const pos = [], col = [], T = w.terrain, W0 = 2.1, A0 = .46;
    for (const b of w.buildings) { if (b.dimensions.width > 70 || b.dimensions.depth > 70 || b.dimensions.height < 4) continue; const hw = b.dimensions.width / 2 + .06, hd = b.dimensions.depth / 2 + .06, cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), at = (lx, lz, k) => { const m = k * W0, ox = lx + Math.sign(lx) * m, oz = lz + Math.sign(lz) * m, x = b.position.x + ox * cr + oz * sr, z = b.position.z - ox * sr + oz * cr; return [x, T.heightAt(x, z) + .05, z]; };
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) { const [a, bq] = [c[i], c[(i + 1) % 4]], i0 = at(a[0] * hw, a[1] * hd, 0), i1 = at(bq[0] * hw, bq[1] * hd, 0), o0 = at(a[0] * hw, a[1] * hd, 1), o1 = at(bq[0] * hw, bq[1] * hd, 1);
        const push = (p, al) => { pos.push(...p); col.push(0, 0, 0, al); }; push(i0, A0); push(i1, A0); push(o1, 0); push(i0, A0); push(o1, 0); push(o0, 0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })); m.renderOrder = 1; m.frustumCulled = false; m.name = 'contactShadows'; return m; }
  updateNearVis() { const L = this.nearMeshes; if (!L || !this.P) return; const cp = this.cam.position, R = this.P.sideDist + (this.P.sideChunk || this.P.chunk) * .7; for (const m of L) m.visible = Math.hypot(m.userData.c[0] - cp.x, m.userData.c[1] - cp.z) < R; }
  load(world, dbgMode = 'none') { for (const _ of this.loadSteps(world, dbgMode)); }
  /* version no bloqueante (movil): cede al navegador entre fases y notifica el progreso */
  async loadAsync(world, dbgMode = 'none', onProgress = null, tick = () => new Promise((r) => setTimeout(r, 0))) { const it = this.loadSteps(world, dbgMode); let r; while (!(r = it.next()).done) { if (onProgress) onProgress(r.value[0], r.value[1]); await tick(); } }
  *loadSteps(world, dbgMode = 'none') {
    this.interior?.teardown();
    this.flowers?.dispose(); this.flowers = null; this.nearMeshes = null; this.parkApi = null;
    if (this.worldGroup) { this.scene.remove(this.worldGroup); this.worldGroup.traverse((o) => { o.geometry?.dispose?.(); }); }
    this.rad = this.P ? { x: world.core.x, z: world.core.z, r: this.P.radius + 40 } : null;
    this.world = world; const F = FACTIONS[world.faction], g = new THREE.Group(); this.worldGroup = g; this.scene.add(g);
    yield ['Preparando materiales', .02]; this.setupMaterials(F); yield ['Modelando terreno', .08]; g.add(this.terrainMesh(world, F, dbgMode)); g.add(this.waterMesh(world));
    yield ['Pintando calles', .2]; g.add(this.roadMesh(world), this.padAccessMesh(world)); yield ['Aceras y rotondas', .3]; g.add(yield* this.curbMesh(world)); yield ['Aceras y rotondas', .33]; g.add(this.sidewalkMesh(world)); yield ['Aceras y rotondas', .37]; g.add(yield* roundaboutMeshGen(world, this.sdf, world.faction)); yield ['Puentes', .41];
    g.add(yield* this.bridgeMesh(world, F)); yield ['Construyendo edificios', .45]; yield* this.buildingMeshes(world, F, g); yield ['Árboles, coches y farolas', .75]; yield* this.propMeshes(world, F, g); yield ['Caminos y campos', .8]; g.add(this.pathMesh(world)); yield ['Caminos y campos', .82]; this.farm = this.P ? null : buildFarmland(this, world, g); yield ['Flores y parques', .85];
    if (!this.P && !/[?&]flores=0/.test(location.search)) { this.flowers = new FlowerLayer(this, world); g.add(this.flowers.group); } yield ['Flores y parques', .87];
    /* Pulido 52: parques, plazas y fuentes (world.parks; vacio con config.parks=false o en movil nivel 1+) */
    if (world.parks && world.parks.length) { const pk = buildParksGroup(this, world, makeParkMaterials); g.add(pk.group); this.parkApi = pk; yield ['Flores y parques', .89]; }
    /* Pulido 50: periferia y aerodromos (solo escritorio; world.airfields vacio en movil) */
    this.airfieldApi = null; if (!this.P && world.airfields && world.airfields.length) { yield ['Aerodromos', .9]; g.add(buildExtTerrain(this, world)); const ar = buildAirfieldGroup(this, world); g.add(ar.group); this.airfieldApi = ar.api; ar.api.set(this.tod ? this.tod.win : 0); }
    yield ['Palacio y puerto', .91]; this.palaceApi = null; { const pl = this.P ? null : buildPalaceLights(this, world); if (pl) { g.add(pl.group); this.palaceApi = pl.api; pl.api.set(this.tod ? this.tod.win : 0); } } /* Pulido 56: farolillos del palacio de Liao */
    /* Pulido 55: puerto maritimo (solo escritorio; world.port es null sin mar y en movil) */
    this.portApi = null; if (!this.P && world.port) { yield ['Puerto', .92]; const pr = buildPortGroup(this, world); g.add(pr.group); this.portApi = pr; pr.set(this.tod ? this.tod.win : 0); }
    if (dbgMode === 'parcels') g.add(this.parcelDebug(world));
    yield ['Colisiones', .95]; yield* this.index(world); this.setCamera(this.mode, true); this.updateNearVis();
  }
  terrainMesh(w, F, dbg) {
    const T = w.terrain, st = this.P ? this.P.terrainStride : 1, n = Math.floor((T.n - 1) / st) + 1, pos = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), idx = [], c = new THREE.Color(), half = T.size / 2;
    const grass = new THREE.Color(F.id === 'steiner' ? '#5d6e52' : F.id === 'marik' ? '#9a9a62' : F.id === 'davion' ? '#6a8f4e' : '#587a46'), rock = new THREE.Color('#7b756c'), snow = new THREE.Color('#e9eef2'), sand = new THREE.Color('#bfb08a'), urban = new THREE.Color('#6d6a62');
    const impC = w.landmarks.find((l) => l.archetype === 'jp_palace_compound'), impP = w.landmarks.find((l) => l.archetype === 'jp_plaza'), gravel = new THREE.Color('#b8b09a'), paved = new THREE.Color('#8f8c84'); /* Pulido 46: suelo del nucleo imperial de Kurita */
    const dcol = ['#a0522d', '#d2b48c', '#cd5c5c', '#4682b4', '#9370db', '#708090', '#556b2f', '#daa520', '#2e8b57', '#00ced1', '#c8b84a'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + i * st * T.cell, z = -half + j * st * T.cell, h = T.heightAt(x, z), k = (j * n + i) * 3; pos[k] = x; pos[k + 1] = h - (this.P ? this.P.terrainBias : 0); pos[k + 2] = z; const s = T.slopeAt(x, z), ty = T.typeAt(x, z);
      c.copy(grass); if (ty === 'shore' || ty === 'water') c.copy(sand); else if (ty === 'snow') c.copy(snow); else if (s > .4 || ty === 'mountain') c.copy(rock); else if (s > .22) c.lerp(rock, .5);
      const di = w.districtAt(x, z); if (di >= 0 && ty !== 'water') { c.lerp(urban, dbg === 'districts' ? 0 : .55); if (dbg === 'districts') c.set(dcol[['historical', 'residential_low', 'residential_high', 'commercial', 'government', 'industrial', 'military', 'cultural', 'park', 'spaceport', 'agricultural'].indexOf(w.districts[di].type)]); if (w.districts[di].type === 'park' || w.districts[di].type === 'agricultural') c.lerp(grass, .8); }
      if (impC && ty !== 'water') { /* Pulido 46: grava alrededor del recinto y del torii; resto del distrito de gobierno en parches de cesped, grava y pavimento (adios al disco gris) */
        if (di >= 0 && w.districts[di].type === 'government') { const hh = Math.sin(Math.floor(x / 14) * 12.9898 + Math.floor(z / 14) * 78.233) * 43758.5453, q = hh - Math.floor(hh); c.lerp(q < .5 ? grass : q < .78 ? gravel : paved, .55); }
        for (const L of impP ? [impC, impP] : [impC]) { const dd = Math.hypot(x - L.x, z - L.z), k = Math.max(0, Math.min(1, (L.radius + 26 - dd) / 22)); if (k > 0) c.lerp(L === impC ? gravel : paved, k * .9); } }
      if (w.castle) { const C = w.castle, dd = Math.hypot(x - C.x, z - C.z); if (dd < C.base + 12) { const th = Math.atan2(z - C.z, x - C.x), rr = C.base + C.amp[0] * Math.sin(th + C.ph[0]) + C.amp[1] * Math.sin(2 * th + C.ph[1]) + C.amp[2] * Math.sin(3 * th + C.ph[2]); if (ty !== 'water') c.lerp(grass, 1 - Math.min(1, Math.max(0, (dd - (rr - 8)) / 3))); } } /* Pulido 45: cesped de la explanada */
      c.multiplyScalar(.92 + .16 * ((Math.sin(x * .13) * Math.cos(z * .11)) * .5 + .5)); colr[k] = c.r; colr[k + 1] = c.g; colr[k + 2] = c.b; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, d = a + n, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const tm = addDetail(new SM({ vertexColors: true, roughness: 1 }), { a: 'grass_path_2', b: 'rock_boulder_cracked', scaleA: .22, scaleB: .12, str: .9, nk: 1, fade: 380, wet: this.wet, road: (() => { const S = this.sdf = w.roads._sdf || roadSdf(w.roads, w.terrain.size, 1.5), d = new Uint8Array(S.n * S.n); for (let i = 0; i < d.length; i++) d[i] = Math.round((Math.max(-S.clampD, Math.min(S.clampD, S.data[i])) + S.clampD) / (2 * S.clampD) * 255); const t = new THREE.DataTexture(d, S.n, S.n, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return { tex: t, size: S.n * S.res, half: S.half, off: S.res * .5 }; })() }); (this.extraMats || (this.extraMats = [])).push(tm); const m = new THREE.Mesh(g, tm); m.receiveShadow = true; return m;
  }
  /* Pulido 70: agua con shader propio (PC). Profundidad real desde una textura de alturas del terreno: color somero->profundo, borde que se
     funde con la orilla (sin costuras), espuma de costa animada, reflejo de cielo con fresnel, destello del sol y oleaje analitico que se atenua con la distancia. */
  waterMesh(w) {
    const SZ = w.terrain.size, mkOld = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new SM({ color: '#2d5f7a', roughness: .06, metalness: .25, transparent: true, opacity: .86 })); m.rotation.x = -Math.PI / 2; m.position.y = -.05; return m; };
    if (this.P) return mkOld();
    const N = 384, DMAX = 8, data = new Uint8Array(N * N * 4), T = w.terrain, RV = T.river || [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / N * SZ - SZ / 2, z = (j + .5) / N * SZ - SZ / 2, d = Math.max(0, Math.min(DMAX, -.05 - T.heightAt(x, z))), k = (j * N + i) * 4; data[k] = Math.round(d / DMAX * 255);
      let fx = 0, fz = 0, mk = 0; if (T.hasRiver && d > 0 && RV.length > 2) { const q = Math.max(1, Math.min(RV.length - 2, Math.round((z + SZ / 2) / 30))), a = RV[q - 1], b = RV[q + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, dr = Math.abs(x - RV[q][0]); fx = dx / l; fz = dz / l; mk = Math.max(0, Math.min(1, (T.riverWidth + 22 - dr) / 14)); } /* corriente: hacia +z siguiendo la tangente del cauce */
      data[k + 1] = Math.round((fx * .5 + .5) * 255); data[k + 2] = Math.round((fz * .5 + .5) * 255); data[k + 3] = Math.round(mk * 255); }
    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
    const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { tDepth: { value: tex }, size: { value: SZ }, dmax: { value: DMAX }, time: { value: 0 }, sunDir: { value: new THREE.Vector3(.3, 1, .3).normalize() }, sunCol: { value: new THREE.Color('#fff6e6') }, skyTop: { value: new THREE.Color('#3f7fd0') }, skyHor: { value: new THREE.Color('#9ec3e0') }, shallow: { value: new THREE.Color('#3fa7a0') }, deep: { value: new THREE.Color('#0d3552') }, amb: { value: 1 } }]);
    const mat = new THREE.ShaderMaterial({ uniforms: U, fog: true, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vW; \n#include <fog_pars_vertex>\n void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition; \n#include <fog_vertex>\n }',
      fragmentShader: `uniform sampler2D tDepth; uniform float size, dmax, time, amb; uniform vec3 sunDir, sunCol, skyTop, skyHor, shallow, deep; varying vec3 vW;
      #include <fog_pars_fragment>
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      vec2 waves(vec2 p, float t){ vec2 g = vec2(0.); /* gradiente analitico de 5 ondas direccionales */
        const vec4 W[5] = vec4[5](vec4(.9, .3, .55, 1.1), vec4(-.4, .8, .8, .9), vec4(.2, -.9, 1.3, 1.4), vec4(-.8, -.5, 2.1, 1.9), vec4(.6, .7, 3.4, 2.6));
        for (int i = 0; i < 5; i++) { vec2 d = normalize(W[i].xy); float k = W[i].z, ph = dot(d, p) * k + t * W[i].w, a = .045 / (.6 + k); g += d * k * a * cos(ph); } return g; }
      void main(){
        vec2 uv = vW.xz / size + .5; if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) discard;
        vec4 tx = texture2D(tDepth, uv); float depth = tx.r * dmax; if (depth < .02) discard;
        float mask = tx.a; vec2 F = (tx.gb * 2. - 1.) * mask * 1.7; /* corriente (m/s) solo en el rio */
        float ph0 = fract(time * .22), ph1 = fract(time * .22 + .5), w0 = 1. - abs(2. * ph0 - 1.), w1 = 1. - abs(2. * ph1 - 1.);
        vec2 P0 = vW.xz - F * ph0 * 4.5, P1 = vW.xz - F * ph1 * 4.5, Fd = normalize(F + vec2(1e-4)), Fp = vec2(-Fd.y, Fd.x);
        float dist = length(cameraPosition - vW), fade = 1. / (1. + dist / 140.);
        vec2 g = (waves(P0, time) * w0 + waves(P1, time) * w1) * fade * (1. + .7 * mask) + (vec2(vn(P0 * 1.7 + time * .3), vn(P0 * 1.7 - time * .25 + 9.)) - .5) * .06 * fade * w0 + (vec2(vn(P1 * 1.7 + time * .3), vn(P1 * 1.7 - time * .25 + 9.)) - .5) * .06 * fade * w1;
        float streak = 0.; if (mask > .01) { vec2 A = vec2(dot(P0, Fd) * .35, dot(P0, Fp) * 2.4), B = vec2(dot(P1, Fd) * .35, dot(P1, Fp) * 2.4); streak = (vn(A * 1.) * w0 + vn(B * 1.) * w1) * mask * fade * 1.4 + (vn(A * 2.7) * w0 + vn(B * 2.7) * w1) * mask * fade * .6; }
        vec3 n = normalize(vec3(-g.x * 1.6, 1., -g.y * 1.6)), V = normalize(cameraPosition - vW), R = reflect(-V, n);
        float fr = .03 + .97 * pow(1. - max(dot(n, vec3(0., 1., 0.) * .0 + V), 0.), 5.); fr = clamp(fr * .9 + .05, 0., 1.);
        vec3 sky = mix(skyHor, skyTop, pow(clamp(R.y, 0., 1.), .6)) * amb;
        float dk = 1. - exp(-depth * .5); vec3 body = mix(shallow, deep, dk) * mix(.55, 1., amb);
        body *= .85 + .3 * vn(vW.xz * .09 + time * .02); /* turbidez suave */
        vec3 col = mix(body, sky, fr); col *= 1. + (streak - .55) * .45; /* estrias de corriente */
        float sp = pow(max(dot(R, normalize(sunDir)), 0.), 900.) * 3.2 + pow(max(dot(R, normalize(sunDir)), 0.), 60.) * .12; col += sunCol * sp * amb;
        float shore = 1. - smoothstep(.0, .7, depth), nz = (vn(P0 * 2.3 + vec2(time * .12, -time * .09)) * .6 + vn(P0 * 6. - time * .15) * .4) * w0 + (vn(P1 * 2.3 + vec2(time * .12, -time * .09)) * .6 + vn(P1 * 6. - time * .15) * .4) * w1;
        float band = smoothstep(.3, .75, nz + shore * .75 + .08 * sin(time * 1.3 + nz * 6.)) * shore; col = mix(col, vec3(.93, .96, .97) * mix(.5, 1., amb), clamp(band * .85, 0., .9));
        float a = mix(.5, .97, 1. - exp(-depth * 1.6)) * smoothstep(.02, .25, depth); a = max(a, band * .9 * smoothstep(.02, .15, depth));
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), mat); m.rotation.x = -Math.PI / 2; m.position.y = -.05; m.renderOrder = 1; this.waterU = U; if (this.tod) this.updateWater(this.tod); return m; }
  updateWater(t) { const U = this.waterU; if (!U) return; const night = t.win > 1, dusk = !night && t.win > 0; U.sunDir.value.set(...t.sp).normalize(); U.sunCol.value.set(t.sun).multiplyScalar(night ? .12 : 1); U.skyTop.value.set(t.zen || t.sky); U.skyHor.value.set(t.sky); U.amb.value = night ? .3 : dusk ? .75 : 1; }
  roadMesh(w) {
    const T = w.terrain, nodes = w.roads.nodes, pos = [], col = [], idx = [], cc = new THREE.Color(), COL = { main: '#4a4d54', residential: '#585a5f', pedestrian: '#9a9488', industrial: '#505358', military: '#464a47', bridge: '#62656c' };
    const add = (A, B, wid, color, dy) => { const L = Math.hypot(B.x - A.x, B.z - A.z), steps = Math.max(1, Math.ceil(L / 8)), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * wid / 2, nz = ux * wid / 2; cc.set(color);
      for (let s = 0; s <= steps; s++) { const t = s / steps, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t, base = pos.length / 3; let y = T.heightAt(x, z) + dy; if (A.bridge) y = Math.max(.9, A.y + (B.y - A.y) * t) + dy + .6;
        pos.push(x + nx, y, z + nz, x - nx, y, z - nz); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); if (s) idx.push(base - 2, base, base - 1, base - 1, base, base + 1); } };
    /* los puentes se construyen en bridgeMesh */
    /* marcas viales: linea central discontinua en vias anchas */
    for (const e of w.roads.edges) { if (e.width < 10 || e.pedestrian || !this.edgeIn(e, nodes)) continue; const A = nodes[e.a], B = nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz * .14, nz = ux * .14; cc.set('#d8d2a6');
      const rbA = nodes[e.a].rb, rbB = nodes[e.b].rb, mA = rbA ? rbA.radius + 11 : e.width / 2 + 4, mB = rbB ? rbB.radius + 11 : e.width / 2 + 4; for (let t = mA; t < L - mB - 3.2; t += 7) { const x0 = A.x + ux * t, z0 = A.z + uz * t, x1 = x0 + ux * 3.2, z1 = z0 + uz * 3.2, y0 = (e.bridge ? Math.max(1.2, A.y + (B.y - A.y) * t / L) + .75 : T.heightAt(x0, z0)) + .14, y1 = (e.bridge ? Math.max(1.2, A.y + (B.y - A.y) * (t + 3.2) / L) + .75 : T.heightAt(x1, z1)) + .14, base = pos.length / 3;
        pos.push(x0 + nx, y0, z0 + nz, x0 - nx, y0, z0 - nz, x1 + nx, y1, z1 + nz, x1 - nx, y1, z1 - nz); for (let k = 0; k < 4; k++) col.push(cc.r, cc.g, cc.b); idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); } }
    /* pasos de cebra en las bocacalles (nodos con 3+ tramos) */
    { const deg = new Uint8Array(nodes.length), mw = new Float32Array(nodes.length); for (const e of w.roads.edges) { if (e.bridge) continue; deg[e.a]++; deg[e.b]++; for (const n of [e.a, e.b]) mw[n] = Math.max(mw[n], e.width); } cc.set('#e6e2d2');
      for (const e of w.roads.edges) { if (e.bridge || e.type === 'pedestrian' || e.width < 6.5 || !this.edgeIn(e, nodes)) continue; for (const end of [0, 1]) { const n = end ? e.b : e.a; if (deg[n] < 3) continue; const A = nodes[end ? e.b : e.a], B = nodes[end ? e.a : e.b], L = e.length, rbN = A.rb, rbO = B.rb, t0 = rbN ? rbN.radius + 10 : mw[n] / 2 + 3.5; if (rbN || rbO ? L < t0 + (rbO ? rbO.radius + 10 : mw[end ? e.a : e.b] / 2 + 3.5) + 7 : L < t0 * 2 + 4) continue; const ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, px = -uz, pz = ux;
          for (let s = -(e.width / 2 - 1); s <= e.width / 2 - 1 + .01; s += 1.15) for (const [d0, d1] of [[t0, t0 + 3]]) { const x0 = A.x + ux * d0 + px * s, z0 = A.z + uz * d0 + pz * s, x1 = A.x + ux * d1 + px * s, z1 = A.z + uz * d1 + pz * s, hw = .28, base = pos.length / 3, y0 = T.heightAt(x0, z0) + .14, y1 = T.heightAt(x1, z1) + .14;
            pos.push(x0 + px * hw, y0, z0 + pz * hw, x0 - px * hw, y0, z0 - pz * hw, x1 + px * hw, y1, z1 + pz * hw, x1 - px * hw, y1, z1 - pz * hw); for (let k = 0; k < 4; k++) col.push(cc.r, cc.g, cc.b); idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0); }
    const m = new THREE.Mesh(this.safeIdx(g), addDetail(new SM({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { a: 'asphalt_02', b: 'concrete_pavement', selB: true, scaleA: .22, scaleB: .3, str: .95, nk: 1, fade: 260, wet: this.wet, neon: this.neon })); m.receiveShadow = true; return m; }
  *bridgeMesh(w, F) { /* Pulido 44: estructura por faccion y longitud (src/bridgeGeo.js); la cubierta conserva su cota */
    const nodes = w.roads.nodes, T = w.terrain, grp = new THREE.Group(); this.bridgeMeta = [];
    for (const e of w.roads.edges) { yield ['Puentes', .42]; if (!e.bridge || !this.edgeIn(e, nodes)) continue;
      const r = buildBridge({ A: nodes[e.a], B: nodes[e.b], width: e.width, length: e.length, faction: F.id, seed: w.seed, id: e.id, heightAt: (x, z) => T.heightAt(x, z), waterLevel: T.waterLevel || 0 }); this.bridgeMeta.push({ id: e.id, ...r.meta, parts: undefined });
      for (const p of r.parts) { const m = new THREE.Mesh(p.geo, this.mats[p.kind] || this.mats.plain); m.castShadow = true; m.receiveShadow = true; grp.add(m); } }
    return grp; }
  sidewalkMesh(w) { /* acera elevada a nivel de bordillo (.15 m), recortada del SDF por marching squares */
    if (this.P && !this.P.sidewalks) return new THREE.Group(); /* movil: la acera ya se pinta en el shader del terreno (SDF); ahorra ~120k triangulos (nivel 0: aceras en relieve, recortadas al radio) */
    const S = this.sdf, T = w.terrain, n = S.n, res = S.res, half = S.half, CH = this.P ? (this.P.sideChunk || this.P.chunk) : 200, chunks = new Map(), col = new THREE.Color('#b9b4a8'), CB = .15, D = S.data;
    const clip = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s: a.s + (b.s - a.s) * t }); } } return out; };
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { if (this.rad && !this.inR(-half + i * res, -half + j * res)) continue; const s00 = D[j * n + i], s10 = D[j * n + i + 1], s01 = D[(j + 1) * n + i], s11 = D[(j + 1) * n + i + 1]; const mn = Math.min(s00, s10, s01, s11), mx = Math.max(s00, s10, s01, s11); if (mx < 0 || mn > 3) continue;
      const x0 = -half + i * res, z0 = -half + j * res, P = [{ x: x0, z: z0, s: s00 }, { x: x0 + res, z: z0, s: s10 }, { x: x0 + res, z: z0 + res, s: s11 }, { x: x0, z: z0 + res, s: s01 }];
      for (const tri of [[P[0], P[1], P[2]], [P[0], P[2], P[3]]]) { let poly = clip(tri, (p) => p.s); if (poly.length < 3) continue; poly = clip(poly, (p) => 3 - p.s); if (poly.length < 3) continue;
        const key = Math.floor(x0 / CH) + ',' + Math.floor(z0 / CH); let c = chunks.get(key); if (!c) chunks.set(key, c = []);
        for (let k = 1; k < poly.length - 1; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) c.push(p.x, T.heightAt(p.x, p.z) + CB * (1 - sm(2.55, 3, p.s)) + .01, p.z); } }
    const grp = new THREE.Group(), mat = addDetail(new SM({ color: col, roughness: .95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { a: 'concrete_pavement', scaleA: .45, str: .8, nk: 1, fade: 200 }); (this.extraMats || (this.extraMats = [])).push(mat);
    for (const [key, arr] of chunks) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const nr = g.attributes.normal; for (let k = 0; k < nr.count; k++) if (nr.getY(k) < 0) nr.setXYZ(k, -nr.getX(k), -nr.getY(k), -nr.getZ(k)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; if (this.P && this.P.sideDist) { const [kx, kz] = key.split(',').map(Number); m.userData.c = [(kx + .5) * CH, (kz + .5) * CH]; (this.nearMeshes || (this.nearMeshes = [])).push(m); } grp.add(m); }
    return grp; }
  pathMesh(w) { /* caminos de losas/tierra desde cada puerta hasta la acera */
    if (this.P) return new THREE.Group();
    const T = w.terrain, S = this.sdf, geos = [], c = new THREE.Color(), EX = new Set(['torii', 'garden', 'civic_plaza', 'historic_monument', 'pagoda', 'cn_pagoda', 'landing_pad', 'cn_gate', ...IDENTITY_NODOOR]);
    for (const b of w.buildings) { if (EX.has(b.archetype) || (b.door && b.door.side)) continue; const cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), IND = ['hangar', 'warehouse', 'factory', 'mech_factory', 'heavy_industrial_complex', 'port_crane_shed'].includes(b.archetype), crt = b.archetype === 'cn_courtyard', big = b.dimensions.height > 30 || b.dimensions.width > 22;
      const zf = b.archetype === 'jp_house' ? b.dimensions.depth * .41 : b.dimensions.depth / 2, wd = crt ? 3.4 : IND ? 4.5 : big ? 3 : 1.5, z0 = zf + (crt ? 0 : IND ? (b.door && b.door.drop > .12 ? 6.2 + indRamp(b.door.drop).L : 5.4) : (b.door && b.door.drop > .12 ? 1.8 + Math.min(9, Math.ceil(b.door.drop / .2)) * .3 : 1.2));
      const P = (lz, lx = 0) => [b.position.x + lx * cr + lz * sr, b.position.z - lx * sr + lz * cr]; let end = -1;
      for (let lz = z0; lz < z0 + 30; lz += .5) { const [x, z] = P(lz); if (S.at(x, z) < 3.1) { end = lz + .6; break; } }
      if (end < 0 || end - z0 < .8) continue; const n = Math.ceil((end - z0) / (crt ? .9 : IND ? 1.6 : .8)), dz = (end - z0) / n, stone = !IND && !big;
      for (let i = 0; i < n; i++) { const lz = z0 + dz * (i + .5), [x, z] = P(lz), y = T.heightAt(x, z) + .05, h = .08 + (i % 3) * .01, g = new THREE.BoxGeometry(wd * (stone ? .86 : 1), h, dz * (stone ? .8 : 1.02)); g.translate(0, h / 2, 0); g.rotateY(b.rotation + (stone ? ((i * 37) % 7 - 3) * .02 : 0)); g.translate(x + (stone ? ((i * 53) % 5 - 2) * .04 : 0), y, z);
        const k = IND ? .55 : stone ? .6 + ((i * 29) % 5) * .03 : .66; c.setRGB(k, k * .98, k * .93); const ng = g.toNonIndexed(), col = new Float32Array(ng.attributes.position.count * 3); for (let q = 0; q < col.length; q += 3) { col[q] = c.r; col[q + 1] = c.g; col[q + 2] = c.b; } ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!ng.attributes.uv) ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ng.attributes.position.count * 2), 2)); geos.push(ng); }
      if (stone) { for (const sx of [-1, 1]) for (let i = 0; i < n; i += 2) { const lz = z0 + dz * (i + .5), [x, z] = P(lz, sx * (wd / 2 + .15)), g = new THREE.BoxGeometry(.2, .06, .2); g.translate(x, T.heightAt(x, z) + .03, z); const ng = g.toNonIndexed(), col = new Float32Array(ng.attributes.position.count * 3).fill(.3); ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(ng); } } }
    if (!geos.length) return new THREE.Group(); const m = new THREE.Mesh(mergeGeometries(geos.map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }), false), addDetail(new SM({ vertexColors: true, roughness: .95 }), { a: 'concrete_pavement', scaleA: .5, str: .8, nk: 1, fade: 150 })); m.receiveShadow = true; m.castShadow = false; return m; }
  /* calzada de acceso al espaciopuerto (world.padAccess): cinta plana sobre el terreno, hormigon con bordes y linea central */
  padAccessMesh(w) {
    const T = w.terrain, pos = [], col = [], idx = [], cc = new THREE.Color(), grp = new THREE.Group();
    const ribbon = (pts, wid, color, dy, off = 0) => { cc.set(color); const b0 = pos.length / 3; pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, cx = p[0] + nx * off, cz = p[1] + nz * off;
        for (const sg of [1, -1]) { const x = cx + nx * wid / 2 * sg, z = cz + nz * wid / 2 * sg; pos.push(x, T.heightAt(x, z) + dy, z); col.push(cc.r, cc.g, cc.b); } if (k) { const i = b0 + k * 2; idx.push(i - 2, i, i - 1, i - 1, i, i + 1); } }); };
    for (const A of w.padAccess || []) { const pts = []; for (let k = 0; k < A.pts.length - 1; k++) { const a = A.pts[k], b = A.pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); } pts.push(A.pts[A.pts.length - 1]);
      ribbon(pts, A.width + 1.2, '#9a978e', .1); ribbon(pts, A.width, '#6f6e69', .13); ribbon(pts, .25, '#d8c24a', .16, -.3); ribbon(pts, .25, '#d8c24a', .16, .3); }
    if (!idx.length) return grp; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); { const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0); }
    const m = new THREE.Mesh(g, new SM({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; grp.add(m); return grp; }
  *curbMesh(w) { /* Pulido 83: generador (cede por calle) */
    const YC = ['Aceras y rotondas', .31];
    if (this.P && !this.P.curbs) return new THREE.Group(); /* movil: sin bordillos sueltos (la acera ya va elevada) */
    const T = w.terrain, S = this.sdf, nodes = w.roads.nodes, geos = [], c = new THREE.Color('#a8a396');
    for (const e of w.roads.edges) { yield YC; if (e.bridge || e.type === 'pedestrian' || (this.rad && !this.edgeIn(e, nodes))) continue; const A = nodes[e.a], B = nodes[e.b], L = e.length, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, hw = e.width / 2;
      for (let t = 1; t < L; t += 2) for (const side of [1, -1]) { const nx = -uz * side, nz = ux * side, x = A.x + ux * t + nx * (hw + .12), z = A.z + uz * t + nz * (hw + .12);
        if (Math.abs(S.at(x - nx * .12, z - nz * .12)) > .3 || S.at(x - nx * 1.2, z - nz * 1.2) > -.6 || S.at(x + nx * 1.2, z + nz * 1.2) < .6) continue; const y = T.heightAt(x, z);
        const g = new THREE.BoxGeometry(.28, .34, 2.05).toNonIndexed(), dy = (T.heightAt(x + ux, z + uz) - T.heightAt(x - ux, z - uz)) / 2, fw = new THREE.Vector3(ux, dy, uz).normalize(), rg = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fw).normalize(), up2 = new THREE.Vector3().crossVectors(fw, rg); g.applyMatrix4(new THREE.Matrix4().makeBasis(rg, up2, fw)); g.translate(x, y, z); const col = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < col.length; k += 3) { col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g); } }
    if (!geos.length) return new THREE.Group(); const m = new THREE.Mesh(mergeGeometries(geos, false), addDetail(new SM({ vertexColors: true, roughness: .9 }), { a: 'concrete_pavement', scaleA: .6, str: .7, nk: 1, fade: 150 })); m.receiveShadow = true; m.castShadow = false; return m; }
  *buildingMeshes(w, F, group) {
    const BM = ['Construyendo edificios', .45]; /* Pulido 83: generador; cede el control entre edificios y chunks para no congelar el descenso al planeta */
    const pal = F.palette, chunks = new Map(), CH = this.P ? this.P.chunk : 200, normG = (g0) => { let g = g0.index ? g0.toNonIndexed() : g0; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'bid'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
    const toNI = (fa, color) => { const cl = new THREE.Color(color), ar = new Float32Array(fa.attributes.position.count * 3); for (let i = 0; i < ar.length; i += 3) { ar[i] = cl.r; ar[i + 1] = cl.g; ar[i + 2] = cl.b; } fa.setAttribute('color', new THREE.BufferAttribute(ar, 3)); return fa; };
    let bi_ = 0; for (const b of w.buildings) { yield BM; const bh_ = (Math.imul(++bi_, 2654435761) >>> 8) % 9973, tagB = (g) => { g.setAttribute('bid', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(bh_), 1)); if (!this.P) { const ps = g.attributes.position, hb = new Float32Array(ps.count); for (let q = 0; q < ps.count; q++) hb[q] = ps.getY(q) - b.position.y; g.setAttribute('hb', new THREE.BufferAttribute(hb, 1)); } }; if (!['torii', 'garden', 'civic_plaza', 'historic_monument', 'pagoda', 'cn_pagoda', ...IDENTITY_NODOOR].includes(b.archetype)) { const hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2, cr = Math.cos(b.rotation), sr = Math.sin(b.rotation), jp = b.archetype === 'jp_house' ? .41 / .5 : 1; const gAt = (lx, lz) => w.terrain.heightAt(b.position.x + lx * cr + lz * sr, b.position.z - lx * sr + lz * cr); const dps = [0, 1, 3].map((sd) => { const sg = sd === 1 ? 1 : -1; return { side: sd, drop: -((sd ? gAt(sg * (hw * jp + 2.2), 0) : gAt(0, hd * jp + 2.2)) + .15 - b.position.y) }; }); let best = dps[0]; if (best.drop > 1 || best.drop < -.25) { const ok = dps.filter((q) => q.drop >= -.25).sort((a, q) => a.drop - q.drop); best = ok[0] || dps.sort((a, q) => q.drop - a.drop)[0]; } b.door = { side: best.side, drop: Math.max(0, best.drop) }; } let parts = buildParts(b, pal, F).filter((q) => this.P ? !q.pc : !q.mob); if (!this.P && !b.lite && FACADE_ARCHETYPES.has(b.archetype)) parts = parts.concat(facadeParts(b)); /* Pulido 67: detalle a escala humana (solo PC) */ const isId = !!b.landmark || IDENTITY_ARCHETYPES.includes(b.archetype), M = new THREE.Matrix4().makeTranslation(b.position.x, b.position.y, b.position.z).multiply(new THREE.Matrix4().makeRotationY(b.rotation));
      const key = Math.floor(b.position.x / CH) + ',' + Math.floor(b.position.z / CH); let c = chunks.get(key); if (!c) chunks.set(key, c = { x: (Math.floor(b.position.x / CH) + .5) * CH, z: (Math.floor(b.position.z / CH) + .5) * CH, lod0: { win: [], glass: [], pane: [], plain: [], roof: [], wood: [], metal: [], floor: [], plank: [] }, lod1: { win: [], glass: [], pane: [], plain: [], roof: [], wood: [], metal: [], floor: [], plank: [] } });
      if (b.foundation.depth > .3) { const fg = new THREE.BoxGeometry(b.dimensions.width, b.foundation.depth + .6, b.dimensions.depth); fg.translate(0, -b.foundation.depth / 2 + .3, 0); const fa = toNI(fg.toNonIndexed(), '#77736a'); fa.applyMatrix4(M); tagB(fa); const fb = this.P ? normG(fa) : fa; c.lod0.plain.push(fb); c.lod1.plain.push(fb.clone()); }
      parts.forEach((p, i) => { const gg = p.geo.clone(); { const ps = gg.attributes.position, cl = gg.attributes.color; if (cl && ps) for (let q = 0; q < ps.count; q++) { const ao = .6 + .4 * Math.min(1, Math.max(0, ps.getY(q) / 7)); cl.setXYZ(q, cl.getX(q) * ao, cl.getY(q) * ao, cl.getZ(q) * ao); } } gg.applyMatrix4(M); tagB(gg); const kd = this.P ? (this.P.kindMap[p.kind] || p.kind) : p.kind, g2 = this.P ? normG(gg) : gg; c.lod0[kd].push(g2); let inL1 = i < 2 || p.l1; if (!inL1 && isId) { /* Pulido 49: los hitos de identidad (castillo, catedral, recintos...) tienen la losa y el foso como primeras piezas; sin esto en LOD1 desaparecian al alejarse del centro del chunk */ const bb = (p.geo.boundingBox || (p.geo.computeBoundingBox(), p.geo.boundingBox)); inL1 = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) > 5.5; } if (p.noL1 && i >= 2) inL1 = false; /* Pulido 56: detalle fino (balaustres, mensulas, columnas) fuera del LOD1 */ if (inL1) c.lod1[kd].push(g2.clone()); }); }
    this.chunks = [];
    for (const c of chunks.values()) { yield BM; const rec = { x: c.x, z: c.z, lod0: [], lod1: [] };
      for (const lod of ['lod0', 'lod1']) for (const kind of ['win', 'glass', 'pane', 'plain', 'roof', 'wood', 'metal', 'floor', 'plank']) { const arr = c[lod][kind]; if (!arr.length) continue; const geo = mergeGeometries(arr, false); if (!geo) continue; const m = new THREE.Mesh(geo, this.mats[kind]); m.castShadow = lod === 'lod0' && !this.P && kind !== 'pane'; m.receiveShadow = kind !== 'pane'; if (kind === 'pane') m.renderOrder = 2; m.visible = lod === 'lod0'; group.add(m); rec[lod].push(m); }
      this.chunks.push(rec); }
    if (!this.P) group.add(this.contactShadows(w)); /* Pulido 67: sombras de contacto al pie de los edificios */
  }
  *propMeshes(w, F, group) {
    const PM = ['Árboles, coches y farolas', .75];
    const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
    yield PM;
    const blob = (x, y, z, r, c0, c1, seed, sy = .85) => { const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(c0), B = new THREE.Color(c1), t = new THREE.Color();
      for (let k = 0; k < p.count; k++) { const px = p.getX(k), py = p.getY(k), pz = p.getZ(k), n = 1 + (rnd(Math.round(px * 7 + seed) + Math.round(py * 11) * 3 + Math.round(pz * 13) * 5) - .5) * .5; p.setXYZ(k, px * n, py * n * sy, pz * n); const hgt = (py / r + 1) / 2; t.copy(A).lerp(B, hgt); col[k * 3] = t.r * (.55 + .45 * hgt); col[k * 3 + 1] = t.g * (.55 + .45 * hgt); col[k * 3 + 2] = t.b * (.55 + .45 * hgt); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(x, y, z); g.computeVertexNormals(); return g; };
    yield PM;
    const trunk = (h, r0, r1, c) => { const g = new THREE.CylinderGeometry(r1, r0, h, 6).toNonIndexed(); g.translate(0, h / 2, 0); const col = new Float32Array(g.attributes.position.count * 3), cc = new THREE.Color(c); for (let k = 0; k < col.length; k += 3) { col[k] = cc.r; col[k + 1] = cc.g; col[k + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
    yield PM;
    const cone = (y, r, h, c0, c1) => { const g = new THREE.ConeGeometry(r, h, 9, 1, true).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(c0), B = new THREE.Color(c1), t = new THREE.Color(); for (let k = 0; k < p.count; k++) { const f = p.getY(k) / h + .5, a = Math.atan2(p.getZ(k), p.getX(k)); const n = 1 + (rnd(Math.round(a * 4) + y * 3) - .5) * .25; p.setXYZ(k, p.getX(k) * n, p.getY(k) - (1 - f) * .25, p.getZ(k) * n); t.copy(A).lerp(B, f); col[k * 3] = t.r * (.5 + .5 * f); col[k * 3 + 1] = t.g * (.5 + .5 * f); col[k * 3 + 2] = t.b * (.5 + .5 * f); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(0, y + h / 2, 0); g.computeVertexNormals(); return g; };
    yield PM;
    const leafTex = (pal, shape) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < (this.P ? 150 : 190); i++) { const x = R() * 256, y = R() * 256, r = shape === 'petal' ? 6 + R() * 9 : 5 + R() * 8; g.fillStyle = pal[Math.floor(R() * pal.length)]; g.save(); g.translate(x, y); g.rotate(R() * 6.28); g.beginPath(); if (shape === 'petal') g.ellipse(0, 0, r, r * .75, 0, 0, 6.28); else g.ellipse(0, 0, r * 1.5, r * .6, 0, 0, 6.28); g.fill(); if (shape !== 'petal' && !this.P) { g.lineWidth = .7; g.strokeStyle = 'rgba(0,0,0,.28)'; g.stroke(); g.strokeStyle = 'rgba(255,255,225,.38)'; g.beginPath(); g.moveTo(-r * 1.4, 0); g.lineTo(r * 1.4, 0); g.stroke(); } g.restore(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI(4); return t; };
    yield PM;
    const LK = this.P && this.P.leafK || 1, cards = (list, n0, size, seed, c0, c1, stretch = 1) => { const n = LK === 1 ? n0 : Math.max(6, Math.round(n0 * LK)), geos = [], A = new THREE.Color(c0), B = new THREE.Color(c1), t = new THREE.Color();
      for (const [cx, cy, cz, R] of list) for (let i = 0; i < n; i++) { const r1 = rnd(seed + i * 3.1 + cx), r2 = rnd(seed + i * 5.7 + cy), r3 = rnd(seed + i * 7.3 + cz), th = r1 * 6.283, ph = Math.acos(2 * r2 - 1), rr = R * (.35 + .65 * Math.cbrt(r3)), x = cx + rr * Math.sin(ph) * Math.cos(th), y = cy + rr * Math.cos(ph) * .8, z = cz + rr * Math.sin(ph) * Math.sin(th);
        const g = new THREE.PlaneGeometry(size, size * stretch).toNonIndexed(); g.rotateX((r1 - .5) * 2.6); g.rotateY(r2 * 6.28); g.rotateZ((r3 - .5) * 1.6); g.translate(x, y, z); const hgt = (rr * Math.cos(ph) / R + 1) / 2, ao = .5 + .5 * (rr / R) * .6 + .3 * hgt; t.copy(A).lerp(B, hgt); const col = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < col.length; k += 3) { col[k] = t.r * ao; col[k + 1] = t.g * ao; col[k + 2] = t.b * ao; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g); }
      return geos; };
    yield PM;
    const PET = ['#f6c4d4', '#fbd9e4', '#f2a9c0', '#fde9f0', '#ee98b6'], LEAF = ['#4f8a34', '#6aa142', '#3f7a2c', '#7db04a', '#5c9638'], MAPL = ['#c4491f', '#e1802a', '#a3321a', '#ecab3a'], WILL = ['#8fb35a', '#a7c46e', '#7aa04a'];
    yield PM;
    const CARDS = { conifer: { tex: ['leaf', ['#1f4a30', '#2c5e3a', '#17391f', '#3a7048']], g: () => cards([[0, 2.0, 0, 1.9], [0, 3.4, 0, 1.6], [0, 4.8, 0, 1.2], [0, 6.1, 0, .8]], 30, 1.5, 21, '#1f4a30', '#5f9c68') }, cherry: { tex: ['petal', PET], g: () => cards([[0, 4.6, 0, 1.9], [1.8, 4.1, .4, 1.5], [-1.7, 4.3, -.5, 1.5], [.5, 4.2, 1.8, 1.4], [-.4, 4.3, -1.8, 1.4], [1.2, 5.4, -.8, 1.3], [-1.2, 5.3, .9, 1.3], [2.3, 3.5, -.9, 1.1], [-2.2, 3.6, .8, 1.1]], 22, 1.7, 3, '#f0a8c0', '#ffffff') },
      broadleaf: { tex: ['leaf', LEAF], g: () => cards([[0, 4.4, 0, 2.3], [1.5, 3.9, .6, 1.7], [-1.4, 4.1, -.7, 1.7], [.2, 5.6, .3, 1.5]], 26, 1.6, 5, '#5f9a3c', '#c8e69a') },
      maple: { tex: ['leaf', MAPL], g: () => cards([[0, 4.2, 0, 2.2], [1.4, 3.7, .5, 1.6], [-1.3, 3.9, -.6, 1.6]], 26, 1.5, 9, '#b8501f', '#ffd08a') },
      willow: { tex: ['leaf', WILL], g: () => cards([[0, 4.3, 0, 2.5], [0, 2.8, 0, 3]], 30, 1.1, 13, '#7aa04a', '#d6ecaa', 2.6) },
      palm: { map: () => frondTex(), tex: [null, null], g: () => palmFronds(7.2, .9, 13, 3.6, 31) },
      cypress: { tex: ['leaf', ['#2c5a39', '#3b6b45', '#244a31']], g: () => cards([[0, 2.1, 0, 1.05], [0, 3.5, 0, 1.0], [0, 4.9, 0, .9], [0, 6.2, 0, .7], [0, 7.3, 0, .45]], 16, 1.2, 17, '#3a7046', '#7aaa7e', 1.6) } };
    /* Pulido 70: palmera. Tronco curvo con anillos de cicatrices y frondas plumosas arqueadas (tarjetas con alfa, nervio central y foliolos). */
    yield PM;
    const frondTex = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.clearRect(0, 0, 128, 256); g.lineCap = 'round';
      g.strokeStyle = '#d9e8b0'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(64, 256); g.lineTo(64, 4); g.stroke();
      for (let y = 250; y > 6; y -= 5.2) { const t = 1 - y / 256, len = 62 * Math.sin(Math.PI * Math.min(1, .12 + t * .9)) ** .7 + 3, dy = 16 + 10 * (1 - t); for (const sd of [-1, 1]) { g.strokeStyle = (Math.round(y) % 2 ? '#cfe3a4' : '#ffffff'); g.lineWidth = 2.1 * (1 - t * .5) + .6; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + sd * len * .55, y - dy * .25, 64 + sd * len, y - dy); g.stroke(); } }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI(4); return t; };
    yield PM;
    const palmTrunk = (h, r0, r1, lean) => { const NS = 12, NR = 8, pos = [], col = [], idx = [], A = new THREE.Color('#8a7556'), B = new THREE.Color('#5a4a38');
      for (let i = 0; i <= NS; i++) { const t = i / NS, cx = lean * t * t * h * .16, r = r0 + (r1 - r0) * t + (i === 0 ? .08 : 0), ring = (i % 2 ? A : B).clone().lerp(new THREE.Color('#3d3226'), t * .25); for (let j = 0; j <= NR; j++) { const a = j / NR * Math.PI * 2; pos.push(cx + Math.cos(a) * r, t * h, Math.sin(a) * r); col.push(ring.r, ring.g, ring.b); } }
      for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng; };
    yield PM;
    const palmFronds = (h, lean, n, L, seed) => { const geos = [], top = lean * h * .16, SEG = 8; for (let f = 0; f < n; f++) { const a = f / n * Math.PI * 2 + rnd(seed + f) * .5, ca = Math.cos(a), sa = Math.sin(a), pitch = .55 + rnd(seed + f * 2.3) * .5, len = L * (.8 + rnd(seed + f * 4.1) * .4), wd = 1.15 + rnd(seed + f * 5.9) * .35, droop = 1.1 + rnd(seed + f * 7.7) * .5;
        const pos = [], uv = [], col = [], idx = [], c0 = new THREE.Color('#3f6b2a'), c1 = new THREE.Color('#7fae47'), tmpC = new THREE.Color();
        for (let j = 0; j <= SEG; j++) { const s = j / SEG, ox = ca * s * len * .88, oz = sa * s * len * .88, oy = len * (Math.sin(pitch) * s - droop * s * s * .55), w = wd * (.35 + .65 * Math.sin(Math.PI * Math.min(1, .1 + s * .9))) * .5; tmpC.copy(c0).lerp(c1, s * .8 + rnd(seed + f) * .15);
          for (const sd of [-1, 1]) { pos.push(top + ox - sa * sd * w, h + oy + w * .25, oz + ca * sd * w); uv.push(sd < 0 ? 0 : 1, s); col.push(tmpC.r, tmpC.g, tmpC.b); } }
        for (let j = 0; j < SEG; j++) { const a0 = j * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const ng = g.toNonIndexed(); ng.computeVertexNormals(); geos.push(ng); }
      return geos; };
    yield PM;
    const brn = (ax, az, len, r, y0, c = '#3a2a22') => { const g = new THREE.CylinderGeometry(r * .55, r, len, 5).toNonIndexed(); g.translate(0, len / 2, 0); g.rotateX(az); g.rotateZ(ax); g.translate(0, y0, 0); const col = new Float32Array(g.attributes.position.count * 3), cc2 = new THREE.Color(c); for (let k = 0; k < col.length; k += 3) { col[k] = cc2.r; col[k + 1] = cc2.g; col[k + 2] = cc2.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
    yield PM;
    const KINDS = {
      conifer: () => [trunk(1.8, .3, .2, '#4a3426'), cone(1.2, 1.7, 3, '#17391f', '#27522f'), cone(2.8, 1.4, 2.8, '#17391f', '#2a5833'), cone(4.4, 1.05, 2.6, '#1a4024', '#2d5e37'), cone(5.9, .7, 2.4, '#1a4024', '#306440')],
      broadleaf: () => [trunk(3.2, .34, .2, '#4a3a2c'), brn(.7, 0, 2, .14, 2.8, '#4a3a2c'), brn(-.8, .3, 2, .14, 2.7, '#4a3a2c'), brn(0, -.8, 1.8, .12, 2.9, '#4a3a2c')],
      cherry: () => { const pet = []; for (let i = 0; i < 16; i++) { const a = rnd(i * 3.3) * 6.28, d = 1 + rnd(i * 7.1) * 2.6, g = new THREE.PlaneGeometry(.9 + rnd(i) * .7, .9 + rnd(i * 2) * .7).toNonIndexed(); g.rotateX(-Math.PI / 2); g.rotateY(rnd(i * 5) * 6.28); g.translate(Math.cos(a) * d, .05, Math.sin(a) * d); const col = new Float32Array(g.attributes.position.count * 3).fill(.95); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); pet.push(g); }
        return { solid: [trunk(2.7, .38, .22, '#3a2a22'), brn(.8, 0, 2.3, .15, 2.3), brn(-.9, .3, 2.5, .15, 2.2), brn(.1, -.9, 2.2, .14, 2.4), brn(0, .95, 2.1, .13, 2.5)], petals: pet }; },
      maple: () => [trunk(2.9, .3, .18, '#4a3326'), brn(.7, 0, 1.8, .12, 2.6, '#4a3326'), brn(-.8, .3, 1.8, .12, 2.5, '#4a3326')],
      willow: () => [trunk(3.2, .32, .2, '#4a3a28'), brn(.8, 0, 2, .13, 2.8, '#4a3a28')],
      cypress: () => [trunk(1.2, .2, .15, '#4a3426')],
      palm: () => [palmTrunk(7.2, .3, .17, .9)],
    };
    yield PM;
    const by = {}, PALMF = !this.P && (w.faction === 'marik' || w.faction === 'davion') ? (w.faction === 'marik' ? .3 : .12) : 0; for (const p of w.props) if (p.type === 'tree') { const kk = PALMF && p.kind === 'broadleaf' && rnd(p.x * 3.17 + p.z * 1.91) < PALMF ? 'palm' : p.kind; (by[kk] || (by[kk] = [])).push(p); } /* Pulido 70: palmeras (solo visual) */
    yield PM;
    const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), pos = new THREE.Vector3(), cc = new THREE.Color();
    this.mats.foliage = this.mats.foliage || new SM({ vertexColors: true, roughness: .92, side: THREE.DoubleSide }); (this.extraMats || (this.extraMats = [])).push(this.mats.foliage);
    this.leafMats = this.leafMats || {};
    yield PM;
    const addIM = (geo, mat, list, shadow, jit) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); const s = p.s * (p.kind === 'cypress' ? .9 : 1); sc.set(s * (.9 + (i % 5) * .05), s * (.92 + (i % 7) * .035), s * (.9 + (i % 3) * .06)); tmp.compose(pos.set(p.x, p.y - .1, p.z), q, sc); im.setMatrixAt(i, tmp); cc.setHSL(0, 0, .85 + (i * 37 % 23) / 23 * (jit || .25)); im.setColorAt(i, cc); }); im.castShadow = shadow; im.frustumCulled = false; group.add(im); return im; };
    yield PM;
    for (const [k, list] of Object.entries(by)) { yield PM; let r = KINDS[k](); const solid = Array.isArray(r) ? r : r.solid, petals = Array.isArray(r) ? null : r.petals;
      addIM(mergeGeometries(solid.map((g) => (g.index ? g.toNonIndexed() : g)), false), this.mats.foliage, list, this.quality !== 'low');
      const cd = CARDS[k]; if (cd) { const key = k; if (!this.leafMats[key]) { this.leafMats[key] = new SM({ vertexColors: true, map: cd.map ? cd.map() : leafTex(cd.tex[1], cd.tex[0]), alphaTest: .5, side: THREE.DoubleSide, roughness: .85 }); this.extraMats.push(this.leafMats[key]); }
        addIM(mergeGeometries(cd.g(), false), this.leafMats[key], list, this.quality !== 'low', .3); if (petals) addIM(mergeGeometries(petals, false), this.leafMats[key], list, false, .2); } }
    /* coches aparcados */
    yield PM;
    let matCar; const PALC = CAR_PALETTE, CG = []; this._parked = []; this._carGroup = group;
    yield PM;
    const cars = w.props.filter((p) => p.type === 'car');
    yield PM;
    if (cars.length) { matCar = new SM({ vertexColors: true, roughness: .32, metalness: .65 }); this.extraMats.push(matCar);
      for (let m = 0; m < (this.P ? Math.min(CAR_MODEL_COUNT, this.P.carModels) : CAR_MODEL_COUNT); m++) CG.push(buildCarModel(m));
      /* coches aparcados: modelo y color deterministas por posición y color base; escala acotada para no pasar de ~5,2 m */
      const buckets = CG.map(() => []); cars.forEach((p) => { const h = hash32(Math.round(p.x * 4), Math.round(p.z * 4), p.c), m = this.P ? pickCarModel(h) % CG.length : pickCarModel(h); buckets[m].push([p, pickCarColor(m, p.c, h)]); });
      buckets.forEach((list, m) => { if (!list.length) return; const im = new THREE.InstancedMesh(CG[m].geo, matCar, list.length);
        list.forEach(([p, ci], i) => { const sk = Math.min(p.s, 5.2 / CG[m].L); this.carBasis(p.x, p.z, Math.sin(p.rot), Math.cos(p.rot), tmp); tmp.scale(sc.set(sk, sk, sk)); im.setMatrixAt(i, tmp); im.setColorAt(i, cc.set(PALC[ci])); }); im.castShadow = true; im.frustumCulled = false; group.add(im); this._parked.push({ im, list, m }); }); }
    yield PM;
    { this.traffic = null; this.sim = null; const nodes = w.roads.nodes;
      if (CG.length && w.roads.edges.length) { this.sim = createTraffic({ edges: this.P ? w.roads.edges.filter((e) => this.edgeIn(e, nodes)) : w.roads.edges, nodes, hT: w.terrain.heightAt, statics: cars, nCars: this.P ? this.P.maxCars : 180, nPeds: this.P ? this.P.maxPeds : 260, drive: w.drive }); const items = this.sim.cars, N = items.length;
        /* un InstancedMesh por modelo; it.model/it.ci deterministas por índice y color base (traffic.js no se toca) */
        items.forEach((it, i) => { const h = hash32(i, it.c, 77); it.model = this.P ? pickCarModel(h) % CG.length : pickCarModel(h); it.ci = pickCarColor(it.model, it.c, h); });
        const cnt = CG.map(() => 0); items.forEach((it) => { it.slot = cnt[it.model]++; });
        const ims = CG.map((g, m) => { if (!cnt[m]) return null; const im = new THREE.InstancedMesh(g.geo, matCar, cnt[m]); im.castShadow = true; im.frustumCulled = false; group.add(im); return im; });
        items.forEach((it) => ims[it.model].setColorAt(it.slot, cc.set(PALC[it.ci])));
        const hl = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), N * 2), tl = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, .12, .05), new THREE.MeshBasicMaterial({ color: 0xff2a20 }), N * 2);
        const bc = document.createElement('canvas'); bc.width = 64; bc.height = 128; { const g2 = bc.getContext('2d'); for (let yy = 0; yy < 128; yy++) { const a = Math.pow(1 - yy / 128, 1.6); const gr = g2.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(.5, `rgba(255,240,200,${a})`); gr.addColorStop(1, 'rgba(255,240,200,0)'); g2.fillStyle = gr; g2.fillRect(0, yy, 64, 1); } }
        const bt = new THREE.CanvasTexture(bc), bgm = new THREE.PlaneGeometry(4.2, 18); bgm.rotateX(-Math.PI / 2); bgm.rotateY(Math.PI); bgm.translate(0, .12, 2.4 + 9 - 2.16);
        const bm = new THREE.InstancedMesh(bgm, new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), N);
        for (const o of [hl, tl, bm]) { o.frustumCulled = false; group.add(o); }
        const spots = []; for (let k = 0; k < (this.P ? 0 : 4); k++) { const sp = new THREE.SpotLight(0xfff0cc, 0, 38, .5, .6, 1.2); sp.visible = false; group.add(sp, sp.target); spots.push(sp); }
        this.traffic = { ims, CG, items, hl, tl, bm, spots }; this.updateTraffic(0); } }
    /* Pulido 72: coches GLB (solo PC); si la carga falla quedan los procedurales */
    yield PM;
    if (!this.P && !this.noCrowd && (this._parked.length || this.traffic)) { const tk = this._carTok = {}; loadCarPack().then((A) => (Object.keys(A).length && this._carTok === tk ? loadCarVariants(A, CAR_META, () => this._carTok === tk) : null)).then((V) => { if (V && this._carTok === tk) this.applyCarVariants(V); }).catch((e) => console.warn('cars', e)); }
    yield PM;
    { this.peds = null; this.crowd = null; if (this.sim && this.sim.peds.length) { const items = this.sim.peds, N = items.length, g = mk({});
        for (const sx of [-.1, .1]) g.box(sx, 0, 0, .15, .85, .2, '#2a2d33', 'plain'); g.box(0, .85, 0, .46, .62, .26, '#ffffff', 'plain'); for (const sx of [-.3, .3]) g.box(sx, .87, 0, .12, .55, .16, '#ffffff', 'plain'); g.box(0, 1.47, 0, .2, .24, .2, '#d8b090', 'plain'); g.box(0, 1.69, 0, .22, .08, .22, '#2b2118', 'plain');
        const geo = mergeGeometries(g.parts.map((p) => p.geo), false), mat = new SM({ vertexColors: true, roughness: .9 }); this.extraMats.push(mat); const PC = ['#8a2f24', '#2f5a7a', '#3d6b4a', '#b0843a', '#6a3a6e', '#d9d4c8', '#33363c', '#c9a64a'];
        const im = new THREE.InstancedMesh(geo, mat, N); items.forEach((it, i) => im.setColorAt(i, cc.set(PC[i % 8]))); im.frustumCulled = false; im.castShadow = true; group.add(im); this.peds = { im, items }; this.updatePeds(0);
        /* Pulido 72: peatones GLB riggeados (solo PC); si la carga falla quedan los procedurales */
        if (!this.P && !this.noCrowd && Object.keys(CROWD_ASSETS).length) { const tok = this._crowdTok = {}; buildCrowd(this, items, group, CROWD_ASSETS, w.faction, { alive: () => this._crowdTok === tok }).then((c) => { if (c && this._crowdTok === tok) { this.crowd = c; im.visible = false; c.update(0); } }).catch((e) => console.warn('crowd', e)); } } }
    yield PM;
    const gar = w.props.filter((p) => p.type === 'garage');
    yield PM;
    if (gar.length) { const g = mk({}); g.box(0, 0, .1, 6, 4.2, .25, '#07080a', 'plain'); for (const sx of [-3.25, 3.25]) g.box(sx, 0, .18, .5, 4.9, .5, '#6b6a66', 'plain'); g.box(0, 4.2, .18, 7, .8, .55, '#6b6a66', 'plain'); g.box(0, 3.1, .22, 6, 1.1, .08, '#8a8d92', 'plain'); g.box(0, 4.3, .48, 1.3, .55, .05, '#1f4fa8', 'plain');
      for (let k = -3; k <= 3; k++) g.box(k * .8, 4.0, .5, .4, .18, .05, k % 2 ? '#e8c020' : '#1c1c1e', 'plain');
      const geo = mergeGeometries(g.parts.map((p) => p.geo), false), im = new THREE.InstancedMesh(geo, this.mats.plain, gar.length), sg = new THREE.BoxGeometry(5.4, .12, .12), sm = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), gar.length);
      gar.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); tmp.compose(pos.set(p.x, p.y, p.z), q, sc.set(p.w / 6, 1, 1)); im.setMatrixAt(i, tmp); const lp = new THREE.Vector3(0, 3.9, .3).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z)); tmp.compose(lp, q, sc.set(p.w / 6, 1, 1)); sm.setMatrixAt(i, tmp); });
      im.frustumCulled = sm.frustumCulled = false; im.castShadow = true; group.add(im, sm); }
    yield PM;
    const fences = w.props.filter((p) => p.type === 'fence' && !p.wood), wfences = w.props.filter((p) => p.type === 'fence' && p.wood);
    yield PM;
    if (fences.length) { const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0); const fm = addDetail(new SM({ roughness: 1 }), { a: fences[0].hedge ? 'grass_path_2' : 'rock_boulder_cracked', scaleA: fences[0].hedge ? .9 : .35, str: 1, nk: 1, fade: 120 }); this.extraMats.push(fm); const im = new THREE.InstancedMesh(bg, fm, fences.length), col = new THREE.Color();
      fences.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); tmp.compose(pos.set(p.x, p.y - .1, p.z), q, sc.set(p.len, p.hedge ? .95 : .9, p.hedge ? .7 : .3)); im.setMatrixAt(i, tmp); col.set(p.hedge ? ['#3f6b34', '#4a7a3a', '#35602f'][p.v] : ['#8a8478', '#6e6a62', '#a39a88'][p.v]); im.setColorAt(i, col); });
      im.instanceColor.needsUpdate = true; im.castShadow = true; im.frustumCulled = false; group.add(im); }
    /* vallas de madera (casas jp/cn): tablero de listones verticales (UV en metros, ~.2 m por tablon), postes cada ~2.4 m y travesanos */
    yield PM;
    if (wfences.length) { const parts = [], cl = new THREE.Color(), mkBox = (w_, h_, d_, ox, oy, oz, hex, f, uvm) => { const g = new THREE.BoxGeometry(w_, h_, d_), dims = [[d_, h_], [d_, h_], [w_, d_], [w_, d_], [w_, h_], [w_, h_]], uv = g.attributes.uv;
        for (let k = 0; k < 6; k++) for (let m = 0; m < 4; m++) { const i = k * 4 + m; uv.setXY(i, uv.getX(i) * dims[k][0] / uvm, uv.getY(i) * dims[k][1] / uvm); }
        g.translate(ox, oy, oz); g.applyMatrix4(f); const ng = g.toNonIndexed(), n = ng.attributes.position.count, ca = new Float32Array(n * 3); cl.set(hex); for (let i = 0; i < n; i++) { ca[i * 3] = cl.r; ca[i * 3 + 1] = cl.g; ca[i * 3 + 2] = cl.b; } ng.setAttribute('color', new THREE.BufferAttribute(ca, 3)); parts.push(ng); };
      const BR = ['#8a5a36', '#7a4e2e', '#96653c'], DK = ['#4d3320', '#44301f', '#553a24'];
      for (const p of wfences) { q.setFromAxisAngle(up, p.rot); const f = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y - .05, p.z), q, new THREE.Vector3(1, 1, 1)), np = Math.max(2, Math.round(p.len / 2.4) + 1);
        mkBox(p.len, 1.0, .05, 0, .5, 0, BR[p.v], f, .8); mkBox(p.len + .1, .09, .12, 0, 1.12, 0, DK[p.v], f, 1.2); mkBox(p.len, .07, .1, 0, .22, 0, DK[p.v], f, 1.2);
        for (let k = 0; k < np; k++) mkBox(.13, 1.28, .13, -p.len / 2 + p.len * k / (np - 1), .64, 0, DK[p.v], f, 1.2); }
      const m = new THREE.Mesh(mergeGeometries(parts, false), this.mats.plank); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
    this.sigs = null; this.simT = 0; const sigs = w.props.filter((p) => p.type === 'signal');
    yield PM;
    if (sigs.length) { const g = mk({}); g.cyl(0, 0, 0, .1, 5.2, '#2f3136', 'plain', 6); g.box(0, 5.0, 1.6, .12, .12, 3.2, '#2f3136', 'plain'); g.box(0, 4.55, 3.1, .42, 1.15, .36, '#1c1d21', 'plain'); g.box(0, 2.5, .25, .36, .75, .24, '#1c1d21', 'plain'); g.box(0, 3.27, .25, .42, .06, .3, '#2f3136', 'plain');
      const geo = mergeGeometries(g.parts.map((p) => p.geo), false), im = new THREE.InstancedMesh(geo, this.mats.plain, sigs.length), lg = new THREE.SphereGeometry(.12, 8, 6), cols = [0xff3b2f, 0xffb52e, 0x39e06b], lights = cols.map((c) => new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: c }), sigs.length * 2)); lights.forEach((l) => { l.count = 0; }); const pg_ = new THREE.BoxGeometry(.2, .2, .04), pl = [0xff3b2f, 0x39e06b].map((c) => new THREE.InstancedMesh(pg_, new THREE.MeshBasicMaterial({ color: c }), sigs.length)); pl.forEach((l) => { l.count = 0; l.frustumCulled = false; group.add(l); }); this._pl = pl;
      sigs.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); tmp.compose(pos.set(p.x, p.y, p.z), q, sc.set(1, 1, 1)); im.setMatrixAt(i, tmp); });
      this.sigs = { list: sigs, lights, last: -1 };
      im.castShadow = true; im.frustumCulled = false; group.add(im); lights.forEach((l) => { l.frustumCulled = false; group.add(l); }); }
    yield PM;
    const lamps = w.props.filter((p) => p.type === 'lamp'); this.lampNight = null;
    yield PM;
    if (lamps.length) { const g = mk({}), D = '#2b2d31';
      g.cyl(0, 0, 0, .24, .4, D, 'plain', 8); g.cyl(0, .4, 0, .14, 5.8, '#34373c', 'plain', 8, .08); g.cyl(0, 1.6, 0, .17, .14, D, 'plain', 8); g.cyl(0, 4.4, 0, .15, .1, D, 'plain', 8);
      g.box(0, 6.0, .25, .11, .1, .7, '#34373c', 'plain'); g.box(0, 6.12, .85, .1, .1, .7, '#34373c', 'plain'); g.box(0, 6.24, 1.35, .09, .09, .6, '#34373c', 'plain');
      g.box(0, 6.2, 1.55, .5, .14, 1.0, D, 'plain'); g.box(0, 6.34, 1.55, .38, .07, .84, '#3d4046', 'plain'); g.box(0, 5.45, .6, .06, .08, 1.0, D, 'plain'); g.box(0, 2.65, .6, .05, .06, 1.0, D, 'plain');
      yield PM; const geo = mergeGeometries(g.parts.map((p) => p.geo), false), im = new THREE.InstancedMesh(geo, this.mats.plain, lamps.length);
      const hm = new THREE.InstancedMesh(new THREE.SphereGeometry(.22, 10, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), lamps.length); this.lampMat = hm.material; const hq = new THREE.Vector3();
      /* banderas: tela con tejido, emblema de la faccion y cola en V */
      const bn = lamps.filter((p) => p.banner), tex = bannerTex(F), bgm = new THREE.PlaneGeometry(.9, 2.7, 6, 18); { const ps = bgm.attributes.position; for (let k = 0; k < ps.count; k++) { const u = ps.getX(k) / .9 + .5, vv = ps.getY(k) / 2.7 + .5; ps.setZ(k, .07 * Math.sin(vv * 7 + u * 3) * (1 - vv * .5) * (.4 + u)); } bgm.computeVertexNormals(); } yield PM;
      const bm = new THREE.InstancedMesh(bgm, new SM({ map: tex.map, bumpMap: tex.bump, bumpScale: .3, alphaTest: .5, side: THREE.DoubleSide, roughness: .92 }), bn.length || 1); bm.count = bn.length; let bi = 0;
      /* luz nocturna: piscina de luz en el suelo, cono tenue y focos reales para las farolas cercanas */
      const pc = document.createElement('canvas'); pc.width = pc.height = 128; { const c2 = pc.getContext('2d'), gr = c2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(.25, 'rgba(255,200,130,.62)'); gr.addColorStop(.6, 'rgba(255,190,110,.2)'); gr.addColorStop(1, 'rgba(255,180,100,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128); }
      const pg = new THREE.PlaneGeometry(14, 14); pg.rotateX(-Math.PI / 2); const pool = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), lamps.length);
      const cc2 = document.createElement('canvas'); cc2.width = 8; cc2.height = 64; { const c2 = cc2.getContext('2d'), gr = c2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); c2.fillStyle = gr; c2.fillRect(0, 0, 8, 64); }
      const cg = new THREE.ConeGeometry(3.6, 6, 20, 1, true); cg.translate(0, -3, 0); const cone = this.P ? new THREE.Object3D() : new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: 0xffd9a0, alphaMap: new THREE.CanvasTexture(cc2), transparent: true, opacity: .055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), lamps.length);
      const heads = [];
      for (let i = 0; i < lamps.length; i++) { const p = lamps[i]; if (i % 300 === 0) yield PM; q.setFromAxisAngle(up, p.rot); const P0 = new THREE.Vector3(p.x, p.y, p.z); tmp.compose(pos.set(p.x, p.y, p.z), q, sc.set(1, 1, 1)); im.setMatrixAt(i, tmp);
        const hp = new THREE.Vector3(0, 6.14, 1.55).applyQuaternion(q).add(P0); tmp.compose(hp, q, sc.set(1.1, .3, 2.1)); hm.setMatrixAt(i, tmp); heads.push(hp); hm.setColorAt(i, p.red ? LAMP_RED : LAMP_WHITE);
        tmp.compose(hq.set(hp.x, p.y + .14, hp.z), new THREE.Quaternion(), sc.set(1, 1, 1)); pool.setMatrixAt(i, tmp); tmp.compose(hp, new THREE.Quaternion(), sc.set(1, 1, 1)); if (!this.P) cone.setMatrixAt(i, tmp);
        if (p.banner) { const bp = new THREE.Vector3(0, 4.05, .6).applyQuaternion(q).add(P0); const qq = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2)); tmp.compose(bp, qq, sc.set(1, 1, 1)); bm.setMatrixAt(bi++, tmp); } }
      const spots = []; for (let k = 0; k < (this.P ? 0 : 6); k++) { const sp = new THREE.SpotLight(0xffd7a0, 0, 24, 1.0, 1, 1.3); sp.visible = false; group.add(sp, sp.target); spots.push(sp); }
      im.castShadow = true; for (const o of [im, hm, bm, pool, cone]) o.frustumCulled = false; pool.visible = cone.visible = false; group.add(im, hm, bm, pool, cone); this.lampNight = { pool, cone, spots, heads, on: false, k: 0 }; }
    yield PM; this.shoppers = createShoppers(this, w, group); yield PM; this.servicePads = []; if (!this.P && w.services && w.services.length) { try { yield* buildServicesGen(this, w, group); } catch (e) { console.warn('services', e); } } if (this.shoppers && !this.P && !this.noCrowd && Object.keys(CROWD_ASSETS).length) { const sh = this.shoppers, px = sh.sim.people.map((p) => ({ x: 0, z: 0, hd: 0, yo: 0, dy: 0, mode: 'walk', sp: 1.2, hide: true, hsc: 1 })), tk = this._crowdTok; buildCrowd(this, px, group, CROWD_ASSETS, w.faction, { alive: () => this._crowdTok === tk }).then((c) => { if (c && this._crowdTok === tk) { sh.glb = { c, px }; sh.body.visible = false; } }).catch((e) => console.warn('shoppers glb', e)); } yield PM; this.commercial = this.P && !this.P.commercial ? null : yield* createCommercialLightsGen(this, w, group, this.P ? this.P.commercial : null); yield PM; this.blob = this.P && this.P.blob ? createBlobShadows(this, w, group) : null; /* Pulido 33: distrito comercial */
    yield PM; this.venues = this.P && !this.P.venues ? null : createVenues(this, w, group, this.P ? this.P.venues : null); /* Pulido 54: locales de ocio */
  }
  parcelDebug(w) { const pts = []; for (const b of w.buildings) { const { width: a, depth: d } = b.dimensions, c = Math.cos(b.rotation), s = Math.sin(b.rotation), p = b.position, cn = [[-a / 2, -d / 2], [a / 2, -d / 2], [a / 2, d / 2], [-a / 2, d / 2]].map(([x, z]) => [p.x + x * c + z * s, p.y + .6, p.z - x * s + z * c]); for (let i = 0; i < 4; i++) pts.push(...cn[i], ...cn[(i + 1) % 4]); }
    for (const p of w.parks || []) { const c = Math.cos(p.rotation), s = Math.sin(p.rotation), cn = [[-p.w / 2, -p.d / 2], [p.w / 2, -p.d / 2], [p.w / 2, p.d / 2], [-p.w / 2, p.d / 2]].map(([x, z]) => [p.x + x * c + z * s, (p.y || 0) + 1.2, p.z - x * s + z * c]); for (let i = 0; i < 4; i++) pts.push(...cn[i], ...cn[(i + 1) % 4]); } /* Pulido 52: contorno de los parques en la depuracion */
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffe14a })); }
  /* indice espacial para colisiones del jugador */
  *index(w) { const IX = ['Colisiones', .95]; this.grid = new Map(); const K = 40; this.K = K; const afB = []; if (w.port) for (const q of w.port.structures) afB.push({ position: { x: q.x, y: q.y, z: q.z }, rotation: q.rot, dimensions: { width: q.w, height: q.h, depth: q.d }, tactical: { traversable: false } }); if (w.port) for (const q of w.port.tanks.concat(w.port.silos)) afB.push({ position: { x: q.x, y: q.y, z: q.z }, rotation: 0, dimensions: { width: q.r * 2, height: q.h, depth: q.r * 2 }, tactical: { traversable: false } }); /* Pulido 55: estructuras del puerto */
    for (const af of w.airfields || []) { afB.push(...af.buildings); for (const pc of fencePieces(af)) afB.push({ position: { x: pc.x, y: af.level, z: pc.z }, rotation: pc.rot, dimensions: { width: pc.len, height: 2.4, depth: .5 }, tactical: { traversable: false } }); } /* Pulido 50: aerodromos */
    for (const b of w.buildings) if (b.archetype === 'imperial_palace' && b.landmark && b.dimensions.depth >= 100) afB.push(...palaceColliders(b)); /* Pulido 56: muros con vanos y salas en lugar de un bloque macizo */
    for (const b of w.buildings.concat(w.farmland ? w.farmland.buildings : [], afB)) { yield IX; if (b.tactical.traversable || (b.archetype === 'imperial_palace' && b.dimensions.depth >= 100)) continue; const R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 2; for (let i = Math.floor((b.position.x - R) / K); i <= Math.floor((b.position.x + R) / K); i++) for (let j = Math.floor((b.position.z - R) / K); j <= Math.floor((b.position.z + R) / K); j++) { const k = i + ',' + j; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(b); } } }
  collide(p, r) { const K = this.K, l = this.grid.get(Math.floor(p.x / K) + ',' + Math.floor(p.z / K)); if (!l) return; for (const b of l) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = p.x - b.position.x, dz = p.z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c, hw = b.dimensions.width / 2 + r, hd = b.dimensions.depth / 2 + r;
      if (Math.abs(lx) < hw && Math.abs(lz) < hd && p.y < b.position.y + b.dimensions.height) { const px = hw - Math.abs(lx), pz = hd - Math.abs(lz); let nx = 0, nz = 0; if (px < pz) nx = Math.sign(lx) * px; else nz = Math.sign(lz) * pz; p.x += nx * c + nz * s; p.z += -nx * s + nz * c; } } }

  /* Pulido 50: coloca la camara de vuelo libre/infanteria en un punto de aparicion de pista (spawns.runway): kind 'player'|'fighter'|'vtol'|'mech' */
  toRunway(kind = 'player', airfield = null) { const w = this.world, s = w && w.spawns.runway && w.spawns.runway.find((q) => q.kind === kind && (!airfield || q.airfield === airfield)); if (!s) return false; this.mode = kind === 'player' || kind === 'mech' ? 'walk' : 'fly'; this.orbit.enabled = false; this.pos.set(s.x, s.y + (this.mode === 'walk' ? 2.5 : 12), s.z); this.vel.set(0, 0, 0); this.yaw = s.heading + Math.PI; this.pitch = this.mode === 'fly' ? -.1 : 0; return true; }
  /* Pulido 64: interiores. Se crean al primer uso; sin ellos nada cambia. */
  enterBuilding(id, opt = {}) { if (!this.interior) return false; return this.interior.enter(id, { sync: true, ...opt }); }
  exitBuilding() { this.interior?.exitNow(); }
  setCamera(mode, reset) {
    this.mode = mode; this.orbit.enabled = mode === 'aerial'; if (document.pointerLockElement && mode === 'aerial') document.exitPointerLock();
    const w = this.world; if (!w) return;
    if (mode === 'aerial') { if (reset) { { const a = this.P ? this.P.aerial : [500, 650, 700], kz = this.P ? 1 : w.terrain.size / 1800; /* Pulido 57: la vista aerea escala con el tamano de la ciudad (1 con 1800 m) */ this.cam.position.set(w.core.x + a[0] * kz, a[1] * kz, w.core.z + a[2] * kz); } this.orbit.target.set(w.core.x, 20, w.core.z); this.orbit.update(); } }
    else if (mode === 'walk') { const s = w.spawns.player; this.pos.set(s.x, s.y + 3, s.z); this.vel.set(0, 0, 0); this.yaw = 0; this.pitch = 0; }
    else if (mode === 'fly') { this.pos.set(w.core.x, w.terrain.heightAt(w.core.x, w.core.z) + 60, w.core.z - 200); this.yaw = Math.PI; this.pitch = -.2; }
  }
  step(dt) {
    if (this.waterU) this.waterU.time.value += dt;
    if (this.interior && this.interior.active) { this.interior.step(dt); return; }
    if (this.mode === 'aerial') { this.orbit.update(); return; }
    const k = this.keys, f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + (this.analog ? this.analog.f : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + (this.analog ? this.analog.s : 0), sprint = k.ShiftLeft || k.ShiftRight;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    if (this.mode === 'fly') { const sp = (sprint ? 220 : 70) * dt, fy = Math.sin(this.pitch), fc = Math.cos(this.pitch); this.pos.x += (fx * fc * f + rx * s) * sp; this.pos.z += (fz * fc * f + rz * s) * sp; this.pos.y += (fy * f + ((k.Space ? 1 : 0) - (k.ControlLeft ? 1 : 0))) * sp; }
    else { const sp = sprint ? 8.5 : 4.5, ground = Math.max(this.world.terrain.heightAt(this.pos.x, this.pos.z), this.world.port?.deckAt(this.pos.x, this.pos.z) ?? -9), eye = 1.7; const tx = (fx * f + rx * s) * sp, tz = (fz * f + rz * s) * sp, a = this.onGround ? 14 : 3; this.vel.x += (tx - this.vel.x) * Math.min(1, a * dt); this.vel.z += (tz - this.vel.z) * Math.min(1, a * dt);
      if (k.Space && this.onGround) { this.vel.y = 6; this.onGround = false; } this.vel.y -= 18 * dt; const old = ground; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vel.y * dt;
      const q = { x: this.pos.x, y: this.pos.y - eye, z: this.pos.z }; this.collide(q, .45); this.pos.x = q.x; this.pos.z = q.z;
      const g2 = Math.max(this.world.terrain.heightAt(this.pos.x, this.pos.z), this.world.port?.deckAt(this.pos.x, this.pos.z) ?? -9), slope = this.world.terrain.slopeAt(this.pos.x, this.pos.z); if (this.pos.y - eye <= Math.max(g2, .05)) { if (this.vel.y < -14) this.fallDamage = (this.fallDamage || 0) + (-this.vel.y - 14) * 4; this.pos.y = Math.max(g2, .05) + eye; this.vel.y = Math.max(0, this.vel.y); this.onGround = true; } else this.onGround = false; if (slope > .9) { /* limite de pendiente */ this.pos.x -= this.vel.x * dt; this.pos.z -= this.vel.z * dt; } }
    this.cam.position.copy(this.pos); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
  sigOf(p) { return this.sim ? this.sim.sig.ofProp(this.simT || 0, p) : sigPhase(this.simT || 0, p.n, p.ax); } /* Pulido 58: estado del poste = el de su rama en el plan de fases del trafico. state: 0 rojo 1 ambar 2 verde */
  updateSignals() { const S = this.sigs; if (!S) return; const k = Math.floor(this.simT * 2); if (k === S.last) return; S.last = k; S.lights.forEach((l) => { l.count = 0; }); this._pl.forEach((l) => { l.count = 0; });
    const tmp = this._tm || (this._tm = new THREE.Matrix4()), q = this._tq || (this._tq = new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), hq = new THREE.Quaternion(), pp = new THREE.Vector3();
    for (const p of S.list) { q.setFromAxisAngle(up, p.rot); const ph = this.sigOf(p), ci = ph.state; { const walk = ph.state === 0 && ph.redLeft > 6, blink = ph.state === 0 && ph.redLeft <= 6 && (k & 1), gi = walk || blink ? 1 : 0, l2 = this._pl[gi]; pp.set(0, gi ? 2.72 : 3.0, .38).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z)); tmp.compose(pp, q, sc); l2.setMatrixAt(l2.count++, tmp); } for (const sx of [-.23, .23]) { const l = S.lights[ci]; pp.set(sx, 5.45 - ci * .3, 3.1).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z)); tmp.compose(pp, hq, sc); l.setMatrixAt(l.count++, tmp); } }
    S.lights.forEach((l) => { l.instanceMatrix.needsUpdate = true; }); this._pl.forEach((l) => { l.instanceMatrix.needsUpdate = true; }); }
  /* sustituye, por clase, los coches procedurales por variantes GLB (V = { clase: [{ geo, map, L, w, id }] }) */
  applyCarVariants(V) { const group = this._carGroup, T = this.traffic, tmp = new THREE.Matrix4(), sc = new THREE.Vector3(), mk = (v, n) => { const im = new THREE.InstancedMesh(v.geo, (v.mat = v.mat || carMaterial(v.map)), n); im.castShadow = true; im.frustumCulled = false; group.add(im); return im; };
    if (T) { for (const c of Object.keys(V)) for (const v of V[c]) { v.idx = T.CG.length; T.CG.push({ geo: v.geo, L: v.L, W: T.CG[c].W, H: T.CG[c].H, lights: T.CG[c].lights, id: v.id, glb: true }); }
      const cnt = {}; T.items.forEach((it, i) => { if (!V[it.model]) return; const v = pickVariant(V[it.model], hash32(i, it.c, 313)); it.model = v.idx; it.slot = cnt[v.idx] = (cnt[v.idx] ?? -1) + 1; });
      for (const c of Object.keys(V)) { if (T.ims[c]) T.ims[c].visible = false; for (const v of V[c]) if (cnt[v.idx] !== undefined) T.ims[v.idx] = mk(v, cnt[v.idx] + 1); } }
    for (const pk of this._parked) { const vs = V[pk.m]; if (!vs) continue; pk.im.visible = false; const by = new Map();
      pk.list.forEach(([p]) => { const v = pickVariant(vs, hash32(Math.round(p.x * 4), Math.round(p.z * 4), 555)); (by.get(v) || by.set(v, []).get(v)).push(p); });
      for (const [v, ps] of by) { const im = mk(v, ps.length); ps.forEach((p, i) => { (pk.ref || (pk.ref = new Map())).set(p, { im, i }); const sk = Math.min(p.s, 5.2 / v.L); this.carBasis(p.x, p.z, Math.sin(p.rot), Math.cos(p.rot), tmp); tmp.scale(sc.set(sk, sk, sk)); im.setMatrixAt(i, tmp); }); } }
    for (const p of [...(this._hiddenProps || [])]) this.hideParkedProp(p); }
  /* Pulido 89: un coche aparcado robado desaparece de su plaza (instancia a escala 0) */
  hideParkedProp(p) { (this._hiddenProps || (this._hiddenProps = new Set())).add(p); const z = this._zm || (this._zm = new THREE.Matrix4().makeScale(0, 0, 0));
    for (const pk of this._parked || []) { const r = pk.ref && pk.ref.get(p); if (r) { r.im.setMatrixAt(r.i, z); r.im.instanceMatrix.needsUpdate = true; return; } const i = pk.list.findIndex((q) => q[0] === p); if (i >= 0) { pk.im.setMatrixAt(i, z); pk.im.instanceMatrix.needsUpdate = true; return; } } }
  carBasis(x, z, fx, fz, out, yd = null, sy = 0) { if (yd != null) { /* sobre la cubierta de un puente: altura y pendiente de la cubierta, sin terreno */ const fw = new THREE.Vector3(fx, sy, fz).normalize(), rg0 = new THREE.Vector3(fz, 0, -fx), up = new THREE.Vector3().crossVectors(fw, rg0).normalize(), rg = new THREE.Vector3().crossVectors(up, fw); out.makeBasis(rg, up, fw); out.setPosition(x, yd, z); return out; }
    const hT = this.world.terrain.heightAt, L = 2.1, Wd = .9, rx = fz, rz = -fx, yf = hT(x + fx * L, z + fz * L), yb = hT(x - fx * L, z - fz * L), yr = hT(x + rx * Wd, z + rz * Wd), yl = hT(x - rx * Wd, z - rz * Wd), fw = new THREE.Vector3(fx, (yf - yb) / (2 * L), fz).normalize(), rg0 = new THREE.Vector3(rx, (yr - yl) / (2 * Wd), rz).normalize(), up = new THREE.Vector3().crossVectors(fw, rg0).normalize(), rg = new THREE.Vector3().crossVectors(up, fw);
    out.makeBasis(rg, up, fw); out.setPosition(x, (yf + yb + yr + yl) / 4 + .05, z); return out; }
  updateLampNight() { const L = this.lampNight; if (!L) return; const night = !!this.tod && this.tod.win >= .3; if (night !== L.on) { L.on = night; L.pool.visible = L.cone.visible = night; L.spots.forEach((s) => { s.visible = night; }); }
    if (!night || (L.k = (L.k + 1) % 8) !== 0) return; const cp = this.cam.position, idx = L.heads.map((h, i) => [(h.x - cp.x) ** 2 + (h.z - cp.z) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, L.spots.length);
    L.spots.forEach((sp, k) => { const e = idx[k]; if (!e || e[0] > 90 * 90) { sp.intensity = 0; return; } const h = L.heads[e[1]]; sp.intensity = 55; sp.position.set(h.x, h.y - .1, h.z); sp.target.position.set(h.x, h.y - 6.2, h.z); sp.target.updateMatrixWorld(); }); }
  updateTraffic(dt) { const T = this.traffic; if (!T) return; const night = !!this.tod && this.tod.win >= .3; if (night !== T.night) { T.night = night; for (const o of [T.hl, T.tl, T.bm]) o.visible = night; T.spots.forEach((s) => { s.visible = night; }); }
    this.sim.stepCars(dt, this.simT || 0); const tmp = this._tm || (this._tm = new THREE.Matrix4()), m2 = this._m2 || (this._m2 = new THREE.Matrix4()), m3 = this._m3 || (this._m3 = new THREE.Matrix4()), zero = this._zm || (this._zm = new THREE.Matrix4().makeScale(0, 0, 0));
    T.items.forEach((it, i) => { if (it.stolen) { T.ims[it.model].setMatrixAt(it.slot, zero); if (T.night) for (const [M, n] of [[T.bm, 1], [T.hl, 2], [T.tl, 2]]) for (let q = 0; q < n; q++) M.setMatrixAt(i * n + q, zero); return; } this.carBasis(it.x, it.z, Math.sin(it.hd), Math.cos(it.hd), tmp, it.yd, it.sy); T.ims[it.model].setMatrixAt(it.slot, tmp); it.px = it.x; it.pz = it.z;
      if (T.night) { const off = it.state === 'parked'; const lg = T.CG[it.model].lights; if (off) T.bm.setMatrixAt(i, zero); else { m2.makeTranslation(0, 0, lg.hz); m3.multiplyMatrices(tmp, m2); T.bm.setMatrixAt(i, m3); } let k = 0; for (const [lx, ly, lz, M] of [[-lg.hx, lg.hy, lg.hz, T.hl], [lg.hx, lg.hy, lg.hz, T.hl], [-lg.tx, lg.ty, lg.tz, T.tl], [lg.tx, lg.ty, lg.tz, T.tl]]) { m2.makeTranslation(lx, ly, lz); m3.multiplyMatrices(tmp, m2); M.setMatrixAt(i * 2 + (k++ & 1), off && M === T.hl ? zero : m3); } } });
    for (const im of T.ims) if (im) im.instanceMatrix.needsUpdate = true; this.blob?.updateCars();
    if (T.night) { T.hl.instanceMatrix.needsUpdate = T.tl.instanceMatrix.needsUpdate = T.bm.instanceMatrix.needsUpdate = true; const cp = this.cam.position, near = T.items.filter((c) => c.state !== 'parked').map((it) => [Math.hypot(it.x - cp.x, it.z - cp.z), it]).sort((a, b) => a[0] - b[0]).slice(0, T.spots.length);
      T.spots.forEach((sp, k) => { const c = near[k] && near[k][1]; if (!c || near[k][0] > 160) { sp.intensity = 0; return; } const ux = Math.sin(c.hd), uz = Math.cos(c.hd), y = c.yd != null ? c.yd - .05 : this.world.terrain.heightAt(c.x, c.z); sp.intensity = 90; sp.position.set(c.x + ux * T.CG[c.model].lights.hz, y + .8, c.z + uz * T.CG[c.model].lights.hz); sp.target.position.set(c.x + ux * 14, y, c.z + uz * 14); sp.target.updateMatrixWorld(); }); } }
  updatePeds(dt) { const T = this.peds; if (!T) return; this.sim.stepPeds(dt, this.simT || 0); this.pt = (this.pt || 0) + dt; const tmp = this._tm || (this._tm = new THREE.Matrix4()), q = this._tq || (this._tq = new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3(), hT = this.world.terrain.heightAt;
    if (this.crowd) { this.crowd.update(dt); return; } T.items.forEach((p, i) => { const bob = p.mode === 'wait' ? 0 : Math.abs(Math.sin(this.pt * 7 + p.ph)) * .05; q.setFromAxisAngle(up, p.hd); tmp.compose(pos.set(p.x, hT(p.x, p.z) + p.yo + bob, p.z), q, sc); T.im.setMatrixAt(i, tmp); }); T.im.instanceMatrix.needsUpdate = true; }
  frame() { if (this.P && !this.mobileGate()) return; this.r.info.autoReset = false; this.r.info.reset(); const now = performance.now(), dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.fps += (1 / Math.max(dt, 1e-3) - this.fps) * .1; this.step(dt); this.simT = (this.simT || 0) + dt; { const h0 = { morning: 7, noon: 12, sunset: 18.5, night: 21.5 }[this.todKey] ?? 21; this.winU.uH.value = 18 + (((h0 < 18 ? h0 + 24 : h0) - 18 + this.simT / 25) % 13); this.winU.uT.value = this.simT; } this.updateLampNight(); this.updateSignals(); if (this.interior?.active) { /* Pulido 64: dentro de un edificio el exterior se congela (trafico, peatones, compradores, locales) */ } else { this.updateTraffic(dt); this.updatePeds(dt); this.farm?.update(this.cam.position, this.simT); this.shoppers?.update(dt); this.portApi?.update(dt, this.simT || 0); this.commercial?.update(dt); this.venues?.update(dt); this.interior?.update(dt); }

    if (this.world) { const sp = this.tod.sp, ln = Math.hypot(sp[0], sp[1], sp[2]) || 1, dx = sp[0] / ln, dy = sp[1] / ln, dz = sp[2] / ln; let rx = dz, rz = -dx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; const ux = dy * rz * -1 * -1, uy = dz * rx - dx * rz, uz = -dy * rx; const ul = Math.hypot(ux, uy, uz) || 1, tex = 600 / this.sun.shadow.mapSize.x; let tx = this.cam.position.x, tz = this.cam.position.z; const pr = tx * rx + tz * rz, pu = (tx * ux + tz * uz) / ul; const sr = pr - Math.round(pr / tex) * tex, su = pu - Math.round(pu / tex) * tex; tx -= sr * rx + su * ux / ul; tz -= sr * rz + su * uz / ul; const ty = -su * uy / ul; this.sun.target.position.set(tx, ty, tz); this.sun.position.set(tx + sp[0], ty + sp[1], tz + sp[2]); this.updateClouds?.(dt); }
    this.sky.position.copy(this.cam.position); if (this.chunks && (this.lodK = ((this.lodK || 0) + 1) % 10) === 0) for (const c of this.chunks) { const far = Math.hypot(c.x - this.cam.position.x, c.z - this.cam.position.z) > (this.P ? this.P.lodDist : this.quality === 'low' ? 380 : 560); for (const m of c.lod0) m.visible = !far; for (const m of c.lod1) m.visible = far; }
    if (this.nearMeshes && this.lodK === 0) this.updateNearVis();
    this.flowers?.update(dt); if (this.parkApi && !this.P) this.parkApi.update(now / 1000);
    if (this.useFx && this.composer) { if (this.passGrade) this.passGrade.uniforms.t.value = (performance.now() % 1e4) * .001; this.composer.render(dt); } else this.r.render(this.scene, this.cam); }
}
