/* Texturas procedurales (teselables) y shader de detalle triplanar en espacio mundo. */
import * as THREE from 'three';
import { mulberry32 } from './rng.js';

const N = 512;
/* ruido de valor periodico: lattice f x f envuelto */
function tile(f, rnd, oct = 4) {
  const out = new Float32Array(N * N);
  let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const fr = f << o, g = new Float32Array(fr * fr); for (let i = 0; i < g.length; i++) g[i] = rnd();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * fr, v = y / N * fr, x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = g[(y0 % fr) * fr + x0 % fr], b = g[(y0 % fr) * fr + (x0 + 1) % fr], c = g[((y0 + 1) % fr) * fr + x0 % fr], d = g[((y0 + 1) % fr) * fr + (x0 + 1) % fr];
      out[y * N + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
    }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
const clamp = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
function make(fn) { // fn(x,y) -> [lum 0..1 (0.5 neutral), rough 0..1]
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [l, r] = fn(x, y), k = (y * N + x) * 4; d[k] = d[k + 1] = d[k + 2] = clamp(l) * 255; d[k + 3] = clamp(r) * 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const cache = {};
export function procTex(kind) {
  if (cache[kind]) return cache[kind];
  const rnd = mulberry32(kind.split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
  const lo = tile(3, rnd, 4), hi = tile(64, rnd, 2), mid = tile(8, rnd, 3), rid = tile(5, rnd, 3);
  let t;
  if (kind === 'asphalt') t = make((x, y) => { const i = y * N + x, crack = Math.abs(rid[i] - .5) < .004 && mid[i] > .6 ? .16 : 0, sp = hi[i] > .9 ? .12 : 0, patch = mid[i] > .62 ? -.05 : 0; return [.5 + (hi[i] - .5) * .22 + (lo[i] - .5) * .2 + sp + patch - crack, .62 + hi[i] * .3 + (mid[i] > .62 ? .12 : 0) - crack]; });
  else if (kind === 'concrete') t = make((x, y) => { const i = y * N + x, jx = x % 256 < 3 || y % 128 < 3 ? -.09 : 0, stain = Math.max(0, lo[i] - .55) * .6; return [.55 + (hi[i] - .5) * .2 + (mid[i] - .5) * .2 + jx - stain, .8 + hi[i] * .2]; });
  else if (kind === 'brick') t = make((x, y) => { const i = y * N + x, row = Math.floor(y / 32), bx = (x + (row % 2) * 32) % 64, mort = bx < 3 || y % 32 < 3, br = ((Math.floor((x + (row % 2) * 32) / 64) * 7 + row * 13) % 11) / 11; return mort ? [.7 + hi[i] * .1, .95] : [.42 + br * .22 + (hi[i] - .5) * .25 + (lo[i] - .5) * .2, .75 + hi[i] * .2]; });
  else if (kind === 'plaster') t = make((x, y) => { const i = y * N + x; return [.58 + (hi[i] - .5) * .14 + (mid[i] - .5) * .14 + (lo[i] - .5) * .1, .85 + hi[i] * .15]; });
  else if (kind === 'roof') t = make((x, y) => { const i = y * N + x, row = y % 16, col = (x + (Math.floor(y / 32) % 2) * 8) % 16, edge = row < 2 || col < 1 ? -.2 : row > 12 ? -.06 : 0; return [.5 + edge + (hi[i] - .5) * .25 + (mid[i] - .5) * .25, .7 + hi[i] * .2]; });
  else if (kind === 'grass') t = make((x, y) => { const i = y * N + x; return [.5 + (hi[i] - .5) * .3 + (mid[i] - .5) * .25 + (lo[i] - .5) * .25, .9 + hi[i] * .1]; });
  else if (kind === 'rock') t = make((x, y) => { const i = y * N + x, ri = 1 - Math.abs(rid[i] - .5) * 2; return [.4 + ri * ri * .35 + (hi[i] - .5) * .3 + (mid[i] - .5) * .25, .9]; });
  else if (kind === 'sidewalk') t = make((x, y) => { const i = y * N + x, j = x % 128 < 3 || y % 128 < 3 ? -.14 : 0; return [.56 + (hi[i] - .5) * .3 + (mid[i] - .5) * .25 + j, .85]; });
  cache[kind] = t; return t;
}

/* Inyecta detalle triplanar (color + rugosidad + relieve) a un MeshStandardMaterial.
   o: { a: tex, scaleA, b: tex (caras empinadas), scaleB, macro: tex, str, bump, streak, fade, wet } */
export function addDetail(mat, o) {
  const u = { dA: { value: o.a }, dB: { value: o.b || o.a }, dM: { value: o.macro || o.a }, sA: { value: o.scaleA || .25 }, sB: { value: o.scaleB || .2 }, str: { value: o.str ?? .9 }, bump: { value: o.bump ?? 0 }, streak: { value: o.streak ?? 0 }, fadeD: { value: o.fade ?? 260 }, wet: o.wet || { value: 0 }, rough: { value: o.rough ?? .5 } };
  mat.userData.detail = u;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;varying vec3 vWN;uniform sampler2D dA,dB,dM;uniform float sA,sB,str,bump,streak,fadeD,rough;uniform float wet;
vec4 tri(sampler2D t,vec3 p,vec3 w,float s){return texture2D(t,p.zy*s)*w.x+texture2D(t,p.xz*s)*w.y+texture2D(t,p.xy*s)*w.z;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 tw=pow(abs(normalize(vWN)),vec3(4.));tw/=(tw.x+tw.y+tw.z);
float dist=length(vViewPosition);float fd=1.-smoothstep(fadeD*.4,fadeD,dist);
vec4 dd=tri(dA,vWP,tw,sA);
#ifdef DETAIL_B
float steep=1.-smoothstep(.55,.85,normalize(vWN).y);dd=mix(dd,tri(dB,vWP,tw,sB),steep);
#endif
vec4 dmac=tri(dM,vWP,tw,sA*.07);
vec4 dmi=tri(dA,vWP,tw,sA*7.3);float lum=dd.r*(.75+dmac.r*.5)*(.85+dmi.r*.3);
diffuseColor.rgb*=mix(1.,lum*2.,str*mix(.25,1.,fd));
if(streak>0.){float sk=texture2D(dM,vec2((vWP.x+vWP.z)*.05,vWP.y*.012)).r;float wall=1.-abs(normalize(vWN).y);diffuseColor.rgb*=1.-streak*wall*smoothstep(.45,.8,sk)*.55;}
float dh=dd.r+(dmi.r-.5)*.6*(1.-smoothstep(8.,40.,dist));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor*(.6+dd.a*.8),.05,1.);
if(wet>0.){float pd=smoothstep(.56,.7,dmac.r+dd.r*.12);roughnessFactor=mix(roughnessFactor,.08,pd*wet);diffuseColor.rgb*=1.-.35*pd*wet;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(bump>0.){float bh=dh*bump*fd;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec3 r1=cross(q1,normal),r0=cross(normal,q0);float det=dot(q0,r1);vec3 gr=sign(det)*(dFdx(bh)*r1+dFdy(bh)*r0);normal=normalize(abs(det)*normal-gr);}`);
    if (o.b) sh.fragmentShader = '#define DETAIL_B\n' + sh.fragmentShader;
  };
  mat.customProgramCacheKey = () => 'det' + (o.b ? 'B' : '') + (o.streak ? 'S' : '');
  return mat;
}
