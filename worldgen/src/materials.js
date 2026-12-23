/* Texturas procedurales (teselables) y shader de detalle triplanar en espacio mundo. */
import * as THREE from 'three';
import { mulberry32 } from './rng.js';

const N = 256;
const imgs = import.meta.glob('./tex/*.webp', { eager: true, query: '?url', import: 'default' });
const loader = new THREE.TextureLoader();
const REAL = {};
export function realTex(id, kind) { // kind 'd' (albedo normalizado + rugosidad en alfa) o 'n' (normal GL)
  const k = id + '_' + kind; if (REAL[k]) return REAL[k];
  const t = loader.load(imgs['./tex/' + k + '.webp']); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return (REAL[k] = t);
}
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

/* Detalle triplanar en espacio mundo con texturas reales (albedo normalizado + rugosidad, normal GL).
   o: { a:id, b:id (caras empinadas o, con selB, zonas claras del vertex color), scaleA, scaleB, str, nk (fuerza normal), streak, fade, wet, selB } */
let UID = 0;
export function addDetail(mat, o) {
  const macro = procTex('plaster');
  const u = { dA: { value: realTex(o.a, 'd') }, nA: { value: realTex(o.a, 'n') }, dB: { value: realTex(o.b || o.a, 'd') }, nB: { value: realTex(o.b || o.a, 'n') }, dM: { value: macro }, sA: { value: o.scaleA || .4 }, sB: { value: o.scaleB || .3 }, str: { value: o.str ?? .9 }, nk: { value: o.nk ?? 1 }, streak: { value: o.streak ?? 0 }, fadeD: { value: o.fade ?? 260 }, wet: o.wet || { value: 0 }, neon: o.neon || { value: 0 } };
  mat.userData.detail = u;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
    const defs = (o.topDark ? '#define TOPDARK\n' : '') + (o.b ? '#define DETAIL_B\n' : '') + (o.selB ? '#define SEL_B\n' : '');
    sh.fragmentShader = defs + sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;varying vec3 vWN;uniform sampler2D dA,nA,dB,nB,dM;uniform float sA,sB,str,nk,streak,fadeD,wet,neon;
vec4 tri(sampler2D t,vec3 p,vec3 w,float s){return texture2D(t,p.zy*s)*w.x+texture2D(t,p.xz*s)*w.y+texture2D(t,p.xy*s)*w.z;}
vec3 triN(sampler2D t,vec3 p,vec3 w,float s,vec3 n){
vec3 tx=texture2D(t,p.zy*s).xyz*2.-1.,ty=texture2D(t,p.xz*s).xyz*2.-1.,tz=texture2D(t,p.xy*s).xyz*2.-1.;
tx=vec3(tx.xy+n.zy,abs(tx.z)*n.x);ty=vec3(ty.xy+n.xz,abs(ty.z)*n.y);tz=vec3(tz.xy+n.xy,abs(tz.z)*n.z);
return normalize(tx.zyx*w.x+ty.xzy*w.y+tz.xyz*w.z);}
float sel;float pdv;vec3 wN;vec3 tw;float fdist;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
wN=normalize(vWN);tw=pow(abs(wN),vec3(4.));tw/=(tw.x+tw.y+tw.z);
float dist=length(vViewPosition);fdist=1.-smoothstep(fadeD*.4,fadeD,dist);
sel=0.;pdv=0.;
#ifdef DETAIL_B
#ifdef SEL_B
sel=step(.42,dot(diffuseColor.rgb,vec3(.33)));
#else
sel=1.-smoothstep(.55,.85,wN.y);
#endif
#endif
vec4 dd=tri(dA,vWP,tw,sA);
#ifdef DETAIL_B
dd=mix(dd,tri(dB,vWP,tw,sB),sel);
#endif
float mac=tri(dM,vWP,tw,.012).r;
vec3 alb=mix(vec3(1.),dd.rgb*2.,str*mix(.3,1.,fdist));
diffuseColor.rgb*=alb*(.8+mac*.4);
#ifdef TOPDARK
diffuseColor.rgb*=mix(1.,.36,smoothstep(.6,.9,wN.y));
#endif
if(streak>0.){float sk=texture2D(dM,vec2((vWP.x+vWP.z)*.05,vWP.y*.012)).r;float wall=1.-abs(wN.y);diffuseColor.rgb*=1.-streak*wall*smoothstep(.45,.8,sk)*.5;}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor*mix(1.,dd.a*1.25,.9),.05,1.);
if(wet>0.){float pd=smoothstep(.56,.68,mac+dd.r*.1);pdv=pd;roughnessFactor=mix(roughnessFactor,.07,pd*wet);diffuseColor.rgb*=1.-.3*pd*wet;}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(neon>0.&&wet>0.){vec2 q=vWP.xz*.045;float h1=sin(q.x*3.1+sin(q.y*2.3)*2.)*.5+.5,h2=sin(q.y*2.7-q.x*1.9+1.7)*.5+.5;vec3 nc=mix(vec3(1.,.15,.5),vec3(.1,.85,1.),h1);nc=mix(nc,vec3(1.,.65,.15),smoothstep(.55,.9,h2));totalEmissiveRadiance+=nc*pdv*wet*neon*fdist*smoothstep(.5,.85,h1*h2+.35)*.22;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 wn=triN(nA,vWP,tw,sA,wN);
#ifdef DETAIL_B
wn=normalize(mix(wn,triN(nB,vWP,tw,sB,wN),sel));
#endif
vec3 vn=normalize((viewMatrix*vec4(wn,0.)).xyz);
normal=normalize(mix(normal,vn,clamp(nk*fdist,0.,1.)));}`);
  };
  const uid = 'det' + (++UID); mat.customProgramCacheKey = () => uid + (o.b ? 'B' : '') + (o.selB ? 'L' : '') + (o.streak ? 'S' : '') + (o.topDark ? 'T' : '');
  return mat;
}
