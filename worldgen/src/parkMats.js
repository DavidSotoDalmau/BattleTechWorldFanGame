/* Pulido 60 · Materiales de los parques de escritorio (texturas reales CC0 de src/tex + procedurales de parkTex.js).
   makeParkMaterials(viewer) -> { mats:{cubo: Material}, update(t), textured:[cubos con mapa] }
   Todos usan UV por parque (metros locales * escala del cubo, ver UVK en parkGeo.js), color de vertice como tinte y un shader comun que
   mezcla dos escalas de la textura y una variacion de tono a gran escala (sin repeticion visible). El perfil movil NO pasa por aqui. */
import * as THREE from 'three';
import { SM } from './mat.js';
import { realTex } from './materials.js';
import { parkTexture } from './parkTex.js';

const NOISE = `float pkH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float pkN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pkH(i),pkH(i+vec2(1,0)),f.x),mix(pkH(i+vec2(0,1)),pkH(i+vec2(1,1)),f.x),f.y);}`;

/* o: { mul (2 = textura normalizada), s2 (escala de la 2a lectura), mix (peso del claroscuro grande), macro (variacion de tono) } */
function surf(mat, o = {}) {
  const mul = (o.mul ?? 2).toFixed(2), s2 = (o.s2 ?? .17).toFixed(3), mx = (o.mix ?? .5).toFixed(2), mac = (o.macro ?? .22).toFixed(2);
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <map_fragment>', `
#ifdef USE_MAP
{ vec4 s1=texture2D(map,vMapUv); vec2 u2=vec2(vMapUv.x*.62-vMapUv.y*.78,vMapUv.x*.78+vMapUv.y*.62)*${s2}+vec2(.37,.11); vec4 s2=texture2D(map,u2);
  float big=dot(s2.rgb,vec3(.3333))*2.; float mt=pkN(vMapUv*.045)+.5*pkN(vMapUv*.19); float tone=1.+(mt-.75)*${mac};
  diffuseColor.rgb*=s1.rgb*${mul}*mix(1.,big,${mx})*tone; }
#endif`);
  };
  mat.customProgramCacheKey = () => 'pk' + mul + s2 + mx + mac;
  return mat;
}
function tex(map, nrm, k = 1) { map.anisotropy = 8; return { map, normalMap: nrm, normalScale: new THREE.Vector2(k, k) }; }

export function makeParkMaterials(viewer) {
  const ext = (viewer.extraMats || (viewer.extraMats = [])), mats = {}, textured = [];
  const add = (k, m, withTex = true) => { mats[k] = m; ext.push(m); if (withTex) textured.push(k); return m; };
  const std = (p, t, o, k) => surf(new SM({ vertexColors: true, ...p, ...tex(t.map, t.nrm, k) }), o);
  const T = (kind) => { const t = parkTexture(kind); return { map: t.d, nrm: t.n }; };
  const R = (id) => ({ map: realTex(id, 'd'), nrm: realTex(id, 'n') });
  const off = { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
  add('lawn', std({ roughness: .95, ...off }, T('lawn'), { s2: .13, mix: .55, macro: .3 }, .8));
  add('fringe', std({ roughness: .95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, T('lawn'), { s2: .13, mix: .55, macro: .3 }, .8));
  add('ground', std({ roughness: .98, ...off }, T('mulch'), { s2: .21, mix: .4, macro: .25 }, 1.1));
  add('path', std({ roughness: .96, ...off }, R('grass_path_2'), { s2: .19, mix: .5, macro: .2 }, 1));
  add('paved', std({ roughness: .88, ...off }, R('concrete_pavement'), { s2: .15, mix: .4, macro: .16 }, 1));
  add('gravel', std({ roughness: .97, ...off }, T('rake'), { s2: .5, mix: 0, macro: .12 }, 1.2));
  add('stone', std({ roughness: .86 }, R('concrete_wall_008'), { s2: .2, mix: .35, macro: .2 }, 1));
  add('rock', std({ roughness: .95 }, R('rock_boulder_cracked'), { s2: .23, mix: .4, macro: .3 }, 1.2));
  add('brick', std({ roughness: .9 }, R('brick_wall_02'), { s2: .17, mix: .3, macro: .15 }, 1));
  add('roof', std({ roughness: .75, side: THREE.DoubleSide }, R('roof_tiles_14'), { s2: .2, mix: .3, macro: .15 }, 1));
  add('wood', std({ roughness: .8 }, T('wood'), { s2: .31, mix: .25, macro: .2 }, .8));
  add('hedge', std({ roughness: .92, side: THREE.DoubleSide }, T('leaf'), { s2: .3, mix: .35, macro: .35 }, 1));
  add('foliage', std({ roughness: .92, side: THREE.DoubleSide }, T('leaf'), { s2: .3, mix: .35, macro: .3 }, 1));
  add('metal', new SM({ vertexColors: true, roughness: .42, metalness: .65 }), false);
  add('deco', new SM({ vertexColors: true, roughness: .7, side: THREE.DoubleSide }), false);
  /* agua: color de vertice (gradiente de profundidad + espuma de orilla), normal animada con dos capas, fresnel sobre la opacidad */
  const wt = parkTexture('water'), W = new SM({ vertexColors: true, roughness: .05, metalness: .1, transparent: true, opacity: .86, normalMap: wt.n, normalScale: new THREE.Vector2(.5, .5), envMapIntensity: 1.4, emissive: new THREE.Color('#0d5f78'), emissiveIntensity: .08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), uT = { value: 0 };
  W.onBeforeCompile = (sh) => { sh.uniforms.uT = uT;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP_TANGENTSPACE
{ vec3 n1=texture2D(normalMap,vNormalMapUv+vec2(uT*.021,uT*.013)).xyz*2.-1.; vec3 n2=texture2D(normalMap,vNormalMapUv*1.73-vec2(uT*.017,-uT*.024)).xyz*2.-1.;
  vec3 mapN=normalize(vec3((n1.xy+n2.xy)*normalScale,1.)); normal=normalize(tbn*mapN); }
#endif`)
      .replace('#include <opaque_fragment>', 'float pkF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.); diffuseColor.a=clamp(diffuseColor.a*.8+pkF*.45,0.,1.);\n#include <opaque_fragment>'); };
  W.customProgramCacheKey = () => 'pkwater'; add('water', W);
  add('spray', new SM({ vertexColors: true, roughness: .2, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color('#9fd8e8'), emissiveIntensity: .25 }), false);
  const update = (t) => { uT.value = t; W.emissiveIntensity = .08 + .04 * Math.sin(t * 1.6); mats.spray.opacity = .52 + .1 * Math.sin(t * 7.3) * Math.sin(t * 2.9); };
  return { mats, update, textured };
}
