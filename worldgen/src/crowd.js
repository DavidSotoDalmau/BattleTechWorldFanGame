/* Pulido 72: peatones con modelos GLB riggeados (aportados por el usuario, recortados a ~6k tris con scripts/peopleBake.mjs).
   La animacion de caminar se hornea al cargar en una textura de vertices (VAT): un InstancedMesh por modelo, una llamada de dibujo cada uno. Solo PC. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { bakeExtra, trackWalk, CLIPS_INT } from './play/poseBake.js';

/* peso por faccion: [modelo, peso] (los no listados pesan 0 en esa faccion) */
const JP = [['ninja', 5], ['kunoichi', 5], ['man-in-t-shirt', 1], ['woman-base-character', 1], ['business-woman', 1.2], ['man-base-character', 1], ['teen-girl', .8], ['guitarist', .8], ['fisherman', .8]];
const WEST = [['hiker', 2], ['fisherman', 2], ['mechanic', 2], ['female-mechanic', 1.5], ['man-in-t-shirt', 2.5], ['guitarist', 1.5], ['business-woman', 2], ['woman-base-character', 2], ['man-base-character', 2], ['teen-girl', 1.5], ['jungle-explorer', 1], ['female-pilot', .8], ['female-soldier', .6]];
export const CROWD_WEIGHTS = { kurita: JP, liao: JP, davion: WEST, steiner: WEST, marik: [...WEST.map(([n, w]) => [n, w * .8]), ['cyberpunk-character', .8], ['ninja', .4], ['kunoichi', .4]] };
export const WALK_CYCLE_M = 1.5; /* metros por ciclo de paso */
const F = 16;

const decode = (url) => { const s = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const parse = (loader, buf) => new Promise((res, rej) => loader.parse(buf, '', res, rej));

/* hornea el ciclo en un DataTexture float RGBA: texel (idx % W, idx / W), idx = frame * V + vertice */
export function bakeVAT(gltf, frames = F, opts = {}) {
  let mesh = null; gltf.scene.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; }); if (!mesh || !gltf.animations.length) return null;
  const clip = gltf.animations[0], mixer = new THREE.AnimationMixer(gltf.scene); mixer.clipAction(clip).play();
  const pos = mesh.geometry.attributes.position, V = pos.count, W = 2048, H = Math.ceil(V * frames / W), data = new Float32Array(W * H * 4), v3 = new THREE.Vector3();
  const mean = []; let minY = 1e9, maxY = -1e9;
  for (let f = 0; f < frames; f++) {
    mixer.setTime(clip.duration * f / frames); gltf.scene.updateMatrixWorld(true); mesh.skeleton.update(); let mx = 0, mz = 0;
    for (let v = 0; v < V; v++) { v3.fromBufferAttribute(pos, v); mesh.applyBoneTransform(v, v3); v3.applyMatrix4(mesh.matrixWorld); const o = (f * V + v) * 4; data[o] = v3.x; data[o + 1] = v3.y; data[o + 2] = v3.z; mx += v3.x; mz += v3.z; if (f === 0) { if (v3.y < minY) minY = v3.y; if (v3.y > maxY) maxY = v3.y; } }
    mean.push([mx / V, mz / V]);
  }
  /* si el esqueleto avanza (movimiento de raiz) se recentra cada fotograma; si no, se deja tal cual */
  let drift = 0; for (const m of mean) drift = Math.max(drift, Math.hypot(m[0] - mean[0][0], m[1] - mean[0][1]));
  if (drift > .12) for (let f = 0; f < frames; f++) for (let v = 0; v < V; v++) { const o = (f * V + v) * 4; data[o] -= mean[f][0] - mean[0][0]; data[o + 2] -= mean[f][1] - mean[0][1]; }
  const base = { minY, height: maxY - minY }; let extra = null, walkTrack = null;
  if (opts.interior) { extra = bakeExtra(gltf, mesh, clip, frames, base, drift > .12, CLIPS_INT); }
  if (opts.combat) { extra = bakeExtra(gltf, mesh, clip, frames, base, drift > .12); if (extra) { walkTrack = trackWalk(gltf, mesh, clip, frames, mean, drift > .12, minY); } }
  const total = frames + (extra ? extra.total : 0), H2 = Math.ceil(V * total / W), full = extra ? new Float32Array(W * H2 * 4) : data; if (extra) { full.set(data.subarray(0, V * frames * 4)); full.set(extra.data, V * frames * 4); }
  const tex = new THREE.DataTexture(full, W, extra ? H2 : H, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const clips = extra ? { ...extra.clips, walk: { start: 0, count: frames, loop: true, sync: false, track: walkTrack } } : null;
  return { tex, V, W, frames: total, walkFrames: frames, height: maxY - minY, minY, geo: mesh.geometry, map: mesh.material.map, cycle: clip.duration, drift, clips };
}

const inject = (sh, u) => { Object.assign(sh.uniforms, u);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPh; attribute vec4 aRng; uniform sampler2D uVat; uniform vec4 uD; /* V, W, frames, ground */\nvec3 vatAt(int f, int v){ int i = f * int(uD.x) + v; return texelFetch(uVat, ivec2(i % int(uD.y), i / int(uD.y)), 0).xyz; }')
    .replace('#include <begin_vertex>', 'int cn = int(aRng.y); int cs = int(aRng.x); float fp = aRng.z > .5 ? fract(aPh) * aRng.y : clamp(aPh, 0., 1.) * (aRng.y - 1.); int f0 = int(floor(fp)); int f1 = aRng.z > .5 ? (f0 + 1) % cn : min(f0 + 1, cn - 1); f0 = f0 % cn; vec3 transformed = mix(vatAt(cs + f0, gl_VertexID), vatAt(cs + f1, gl_VertexID), fract(fp)); transformed.y -= uD.w;'); };

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), BAKED = new Map(); /* modelo -> VAT ya horneado (lo comparten peatones y compradores) */
export async function buildCrowd(V, items, group, assets, faction, opts = {}) {
  const wts = (opts.only ? [[opts.only, 1]] : (CROWD_WEIGHTS[faction] || CROWD_WEIGHTS.marik)).filter(([n]) => Object.keys(assets).some((k) => k.endsWith('/' + n + '.glb')));
  if (!wts.length || !items.length) return null;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), baked = {};
  for (const [n] of wts) { const k = Object.keys(assets).find((q) => q.endsWith('/' + n + '.glb')); try { if (opts.alive && !opts.alive()) return null; await new Promise((r) => setTimeout(r, 0)); const ck = assets[k] + (opts.combat ? '|c' : '') + (opts.interior ? '|i' : ''); let b = BAKED.get(ck); if (!b) { b = bakeVAT(await parse(loader, decode(assets[k])), F, { combat: !!opts.combat, interior: !!opts.interior }); if (b) BAKED.set(ck, b); } if (b) baked[n] = b; } catch (e) { console.warn('crowd', n, e); } }
  const names = wts.map(([n]) => n).filter((n) => baked[n]); if (!names.length) return null;
  const tw = names.reduce((a, n) => a + wts.find((w) => w[0] === n)[1], 0), hash = (i) => { let h = Math.imul(i + 1, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const pick = (i) => { let u = hash(i) * tw; for (const n of names) { u -= wts.find((w) => w[0] === n)[1]; if (u <= 0) return n; } return names[0]; };
  const by = {}; items.forEach((it, i) => { const n = pick(i); it.gm = n; it.gs = by[n] = (by[n] || 0); by[n]++; it.gsc = .93 + hash(i + 999) * .16; });
  const ims = {}, mats = [];
  for (const n of names) { if (!by[n]) continue; const b = baked[n], geo = b.geo.clone(), ph = new THREE.InstancedBufferAttribute(new Float32Array(by[n]), 1); ph.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aPh', ph); const rng = new THREE.InstancedBufferAttribute(new Float32Array(by[n] * 4), 4); rng.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < by[n]; i++) rng.array.set([0, b.walkFrames || F, 1, 0], i * 4); geo.setAttribute('aRng', rng);
    const sc = 1.75 / b.height, u = { uVat: { value: b.tex }, uD: { value: new THREE.Vector4(b.V, b.W, b.frames, b.minY) } };
    const mat = new THREE.MeshStandardMaterial({ map: b.map, roughness: .85, metalness: 0 }); mat.customProgramCacheKey = () => 'crowd'; mat.onBeforeCompile = (sh) => inject(sh, u);
    const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.customProgramCacheKey = () => 'crowdD'; dep.onBeforeCompile = (sh) => inject(sh, u);
    const im = new THREE.InstancedMesh(geo, mat, by[n]); im.frustumCulled = false; im.castShadow = true; im.customDepthMaterial = dep; im.userData.k = sc; group.add(im); ims[n] = { im, ph, rng, sc }; }
  const qt = new THREE.Quaternion(), xAx = new THREE.Vector3(1, 0, 0), tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p3 = new THREE.Vector3(), hT = V.world.terrain.heightAt, yawOff = opts.yawOffset || 0;
  const phase = new Map(); items.forEach((it, i) => phase.set(it, hash(i + 31)));
  return { ims, items, update(dt) { for (const it of items) { const m = ims[it.gm]; if (!m) continue; if (it.hide) { m.im.setMatrixAt(it.gs, ZERO); continue; } const moving = it.mode !== 'wait', sp = moving ? (it.sp || 1.3) : 0, b = baked[it.gm];
        let ph = phase.get(it) + dt * sp / (WALK_CYCLE_M); ph -= Math.floor(ph); phase.set(it, ph); const cl = it.clip && it.clip !== 'walk' && b.clips && b.clips[it.clip]; let pv = moving ? ph : 0;
        if (cl) { m.rng.array.set([cl.start, cl.count, cl.loop ? 1 : 0, 0], it.gs * 4); pv = cl.sync ? pv : Math.max(0, Math.min(1, it.ct || 0)); } else m.rng.array.set([0, b.walkFrames || F, 1, 0], it.gs * 4); m.ph.array[it.gs] = pv; it.cph = pv;
        q.setFromAxisAngle(up, it.hd + yawOff); if (it.tilt) q.multiply(qt.setFromAxisAngle(xAx, it.tilt)); const k = m.sc * it.gsc * (it.hsc || 1); tmp.compose(p3.set(it.x, hT(it.x, it.z) + it.yo + (it.dy || 0), it.z), q, s.set(k, k, k)); m.im.setMatrixAt(it.gs, tmp); }
      for (const n in ims) { ims[n].im.instanceMatrix.needsUpdate = true; ims[n].ph.needsUpdate = true; ims[n].rng.needsUpdate = true; } },
    /* posicion y direccion de la mano derecha del item (mundo) segun su clip y fotograma; null si el modelo no se horneo con poses */
    handAt(it, out = {}) { const m = ims[it.gm], b = baked[it.gm], cl = b && b.clips && b.clips[it.clip && b.clips[it.clip] ? it.clip : 'walk']; if (!m || !cl || !cl.track) return null; const ph = it.cph || 0, fi = cl.loop ? Math.floor(ph * cl.count) % cl.count : Math.round(Math.max(0, Math.min(1, ph)) * (cl.count - 1)), t = cl.track, o = fi * 6, k = m.sc * it.gsc * (it.hsc || 1), c = Math.cos(it.hd + yawOff), s2 = Math.sin(it.hd + yawOff), tw = (it.clip && cl.sync) || !cl.sync ? 1 : 1, y0 = hT(it.x, it.z) + it.yo + (it.dy || 0); void tw;
      out.x = it.x + (t[o] * c + t[o + 2] * s2) * k; out.y = y0 + t[o + 1] * k; out.z = it.z + (-t[o] * s2 + t[o + 2] * c) * k; out.dx = t[o + 3] * c + t[o + 5] * s2; out.dy = t[o + 4]; out.dz = -t[o + 3] * s2 + t[o + 5] * c; return out; } };
}
