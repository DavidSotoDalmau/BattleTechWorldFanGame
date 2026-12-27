/* Planeta · materiales y shaders (THREE). Posiciones relativas a la camara (origen flotante): `uCam` = posicion de la camara en el sistema del planeta. */
import * as THREE from 'three';

const imgs = import.meta.glob('../tex/*.webp', { eager: true, query: '?url', import: 'default' });
const loader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;
const cache = {};
export function planetTex(id) { // albedo 'd' de las texturas CC0 de src/tex (en Node, sin DOM: textura gris de 1x1)
  if (cache[id]) return cache[id]; if (!loader) { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (cache[id] = t); } const t = loader.load(imgs['../tex/' + id + '_d.webp']); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return (cache[id] = t);
}

export const shared = { uCam: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 }, uSky: { value: new THREE.Color(0x6fa8e0) }, uRip: { value: 1 },
  /* Pulido 85: tinte del terreno del planeta hacia el suelo de la ciudad incrustada (uCityK = 0: apagado) */
  uCityK: { value: 0 }, uCityC: { value: new THREE.Vector3() }, uCityX: { value: new THREE.Vector3(1, 0, 0) }, uCityZ: { value: new THREE.Vector3(0, 0, 1) }, uCityGeo: { value: new THREE.Vector2(500, 600) }, uCityCol: { value: new THREE.Color(.3, .4, .2) } };

export function makeTerrainMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCam = shared.uCam; for (const k of ['uCityK', 'uCityC', 'uCityX', 'uCityZ', 'uCityGeo', 'uCityCol']) sh.uniforms[k] = shared[k]; sh.uniforms.tGrass = { value: planetTex('grass_path_2') }; sh.uniforms.tRock = { value: planetTex('rock_boulder_cracked') };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLava;varying float vLava;varying vec3 vPP;varying vec3 vNW;uniform vec3 uCam;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLava=aLava;vec4 wpP=modelMatrix*vec4(position,1.);vPP=wpP.xyz+uCam;vNW=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tGrass;uniform sampler2D tRock;uniform float uCityK;uniform vec3 uCityC;uniform vec3 uCityX;uniform vec3 uCityZ;uniform vec2 uCityGeo;uniform vec3 uCityCol;float vHH;float vNear;varying float vLava;varying vec3 vPP;varying vec3 vNW;\n'
      + 'vec3 triT(sampler2D t,vec3 p,vec3 w,float s){return texture2D(t,p.zy*s).rgb*w.x+texture2D(t,p.xz*s).rgb*w.y+texture2D(t,p.xy*s).rgb*w.z;}')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 Nw=normalize(vNW); vec3 Up=normalize(vPP); float sl=1.-dot(Nw,Up); float dist=length(vViewPosition);
        float fade=1.-smoothstep(90.,650.,dist); float far=1.-smoothstep(500.,3200.,dist);
        /* Pulido 84: manchas a gran escala (rompen el color plano de vertice), antirrepeticion con dos escalas y estratos en pendiente */
        float m1=sin(vPP.x*.0031+sin(vPP.z*.0027)*2.1)*sin(vPP.z*.0036+sin(vPP.y*.0023)*1.7), m2=sin(vPP.x*.017+vPP.z*.013)*sin(vPP.z*.019-vPP.y*.011);
        diffuseColor.rgb*=1.+.09*m1*far+.05*m2*far;
        float hh=0.;
        if(uCityK>0.){ vec3 dc=vPP-uCityC; float dsq=max(abs(dot(dc,uCityX)),abs(dot(dc,uCityZ)))-uCityGeo.x; float cw=(1.-smoothstep(-40.,uCityGeo.y,dsq))*uCityK;
          float lum=dot(diffuseColor.rgb,vec3(.3333)); diffuseColor.rgb=mix(diffuseColor.rgb,uCityCol*(.75+.5*lum/max(dot(uCityCol,vec3(.3333)),.05)),cw*.85); }
        if(fade>0.001||far>0.001){ vec3 w=pow(abs(Nw),vec3(4.)); w/=(w.x+w.y+w.z);
          vec3 g=triT(tGrass,vPP,w,.21); vec3 gm=texture2D(tGrass,vPP.xz*.004).rgb; float gl=dot(g,vec3(.3333))/max(dot(gm,vec3(.3333)),.05);
          vec3 r=triT(tRock,vPP,w,.09); vec3 rm=texture2D(tRock,vPP.xz*.0035).rgb; float rl=dot(r,vec3(.3333))/max(dot(rm,vec3(.3333)),.05);
          vec3 g2=triT(tGrass,vPP+vec3(37.,11.,53.),w,.047); float gl2=dot(g2,vec3(.3333))/max(dot(gm,vec3(.3333)),.05);
          vec3 r2=triT(tRock,vPP+vec3(19.,71.,5.),w,.021); float rl2=dot(r2,vec3(.3333))/max(dot(rm,vec3(.3333)),.05);
          float rw=smoothstep(.1,.3,sl); float dl=mix(gl*gl2,rl*rl2,rw); float dl2=mix(gl2,rl2,rw);
          diffuseColor.rgb*=mix(1.,clamp(dl,.4,1.8),fade*.9); diffuseColor.rgb*=mix(1.,clamp(dl2,.55,1.5),(1.-fade)*far*.7);
          hh=mix(dl,dl2,1.-fade)*(.35+.65*rw+.4); }
        /* estratos y roca desnuda en pendientes fuertes (solo tinte; el color de bioma sigue mandando) */
        float st=smoothstep(.25,.6,sl); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.8,.74)*(.88+.12*sin(dot(vPP,Up)*.45+m1*2.)),st*far*.6);
        diffuseColor.rgb*=.94+.06*sin(vPP.x*.013)*sin(vPP.z*.011+vPP.y*.007);
        vHH=hh; vNear=1.-smoothstep(60.,420.,dist); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 dh=vec2(dFdx(vHH),dFdy(vHH)); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float det=dot(sx,R1);
        vec3 gr=sign(det)*(dh.x*R1+dh.y*R2); normal=normalize(abs(det)*normal-gr*.9*vNear); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.7,.46,.08)*vLava*(.75+.25*sin(vPP.x*.05+vPP.z*.04));');
    m.userData.shader = sh;
  };
  return m;
}

const WV = `attribute float aDep;attribute float aIce;varying float vDep;varying float vIce;varying vec3 vW;varying vec3 vPP;uniform vec3 uCam;
#include <fog_pars_vertex>
void main(){vDep=aDep;vIce=aIce;vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vPP=wp.xyz+uCam;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const WF = `uniform vec3 uSun;uniform float uTime;uniform vec3 uSky;uniform float uRip;varying float vDep;varying float vIce;varying vec3 vW;varying vec3 vPP;
#include <fog_pars_fragment>
void main(){
 float a=smoothstep(0.,1.4,vDep); if(a<.004) discard;
 vec3 U=normalize(vPP); vec3 V=normalize(-vW); float dist=length(vW);
 float t=uTime; vec3 p=vPP; vec3 n=U+.045*uRip*vec3(sin(p.x*.31+t*1.3)+sin(p.z*.17-t),sin(p.y*.23+t*1.1)+sin(p.x*.13+t*.7),sin(p.z*.29+t*.9)+sin(p.y*.19-t*1.2));
 n=normalize(mix(U,normalize(n),1.-smoothstep(250.,2500.,dist)));
 float day=clamp(dot(U,uSun)*3.+.35,0.,1.); float ndl=max(dot(n,uSun),0.);
 vec3 shallow=vec3(.10,.50,.52),deep=vec3(.012,.06,.15); float k=1.-exp(-vDep*.045); vec3 base=mix(shallow,deep,k);
 float fres=pow(1.-max(dot(n,V),0.),4.)*.85+.03; vec3 H=normalize(uSun+V); float spec=pow(max(dot(n,H),0.),140.)*1.6*day;
 vec3 col=base*(.06+.94*ndl*day)+uSky*fres*(.15+.85*day);
 col=mix(col,vec3(.84,.91,.96)*(.12+.88*ndl*day),vIce);
 float alpha=mix(clamp(a*.92+smoothstep(6.,60.,vDep)*.08,0.,1.),1.,vIce); gl_FragColor=vec4(col+vec3(spec)*(1.-vIce),alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
export function makeWaterMaterial(fogUniforms) {
  const m = new THREE.ShaderMaterial({ vertexShader: WV, fragmentShader: WF, transparent: true, depthWrite: true, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uCam: shared.uCam, uSun: shared.uSun, uTime: shared.uTime, uSky: shared.uSky, uRip: shared.uRip }]) });
  /* UniformsUtils.merge CLONA los valores: se reenlazan los uniformes compartidos para que el agua vea la camara, el sol y la hora actuales */
  for (const k of ['uCam', 'uSun', 'uTime', 'uSky', 'uRip']) m.uniforms[k] = shared[k]; return m;
}

/* lineas lejanas (rios, carreteras): posicion en el sistema del planeta menos la camara; se levantan en radial segun la distancia para no hundirse */
export function makeFarLineMaterial(color, near = 1500, lift = .0025) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uCam: shared.uCam, uColor: { value: new THREE.Color(color) }, uOp: { value: 1 }, uLift: { value: lift }, uNear: { value: near } },
    vertexShader: 'uniform vec3 uCam;uniform float uLift;uniform float uNear;varying float vA;void main(){vec3 rel=position-uCam;float d=length(rel);vec3 up=normalize(position);vA=smoothstep(uNear,uNear*3.,d);vec4 mv=viewMatrix*vec4(rel+up*(2.+d*uLift),1.);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 uColor;uniform float uOp;varying float vA;void main(){gl_FragColor=vec4(uColor,uOp*vA);\n#include <colorspace_fragment>\n}' });
}

/* luces de ciudad vistas desde lejos (puntos aditivos con tamaño en pantalla) */
export function makeCityLightMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uCam: shared.uCam, uSun: shared.uSun, uScale: { value: 800 }, uDay: { value: 0 } },
    vertexShader: 'attribute float aSize;uniform vec3 uCam;uniform vec3 uSun;uniform float uScale;varying float vA;void main(){vec3 rel=position-uCam;float d=length(rel);vec3 up=normalize(position);float night=smoothstep(.08,-.12,dot(up,uSun));float vis=dot(normalize(-rel),up);vA=night*smoothstep(0.,.06,vis)*smoothstep(8000.,40000.,d);gl_PointSize=clamp(aSize*uScale/d,2.,26.);gl_Position=projectionMatrix*viewMatrix*vec4(rel,1.);}',
    fragmentShader: 'varying float vA;void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;float a=smoothstep(1.,0.,r);gl_FragColor=vec4(vec3(1.,.82,.5)*a*vA*1.2,a*vA);}' });
}

/* halo atmosferico (concha invertida; intensidad segun el parametro de impacto del rayo respecto al planeta) */
export function makeAtmosphereMaterial(R, H) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uCam: shared.uCam, uSun: shared.uSun, uR: { value: R }, uH: { value: H }, uAlt: { value: 1 }, uTint: { value: new THREE.Color(0x5b9ae8) } },
    vertexShader: 'varying vec3 vW;void main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader: `uniform vec3 uCam;uniform vec3 uSun;uniform float uR;uniform float uH;uniform float uAlt;uniform vec3 uTint;varying vec3 vW;
      void main(){vec3 rd=normalize(vW);vec3 c=-uCam;vec3 q=cross(c,rd);float b=length(q);float t=clamp((b-uR)/uH,0.,1.);float I=pow(1.-t,2.2)*step(uR,b);
        vec3 pc=uCam+rd*max(dot(c,rd),0.);vec3 up=normalize(pc);float lit=smoothstep(-.25,.35,dot(up,uSun));
        vec3 col=mix(vec3(1.,.55,.3),uTint,smoothstep(-.05,.4,dot(up,uSun)));gl_FragColor=vec4(col*I*lit*.9*uAlt,I*lit*uAlt);}` });
}
