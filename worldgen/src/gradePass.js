/* Pulido 70 · gradacion de color final (PC): curva en S suave, saturacion, viraje dividido (sombras frias / luces calidas segun el sol),
   vineta, aberracion cromatica minima en los bordes y grano de pelicula casi imperceptible. Va DESPUES de OutputPass (espacio sRGB). */
import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, contrast: { value: 1.1 }, sat: { value: 1.1 }, vig: { value: .3 }, warm: { value: new THREE.Vector3(1.03, 1.0, .95) }, cool: { value: new THREE.Vector3(.97, 1.0, 1.04) }, grain: { value: .018 }, ca: { value: .0009 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, contrast, sat, vig, grain, ca; uniform vec3 warm, cool; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t) * 43758.5453); }
    void main(){ vec2 c = vUv - .5; float r2 = dot(c, c);
      vec2 o = c * r2 * ca * 8.0; vec3 col = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      float L = dot(col, vec3(.2126, .7152, .0722));
      col = mix(vec3(L), col, sat);
      col = (col - .5) * contrast + .5; col = max(col, 0.);
      float sh = 1. - smoothstep(.0, .5, L), hi = smoothstep(.45, 1., L); col *= mix(vec3(1.), cool, sh * .6) * mix(vec3(1.), warm, hi * .8);
      col *= 1. - vig * smoothstep(.12, .62, r2) ; col += (h(vUv * 1000.) - .5) * grain;
      gl_FragColor = vec4(col, 1.); }`,
};
export function makeGradePass() { const p = new ShaderPass(GradeShader); return p; }
/* ajuste por hora del dia: noche = menos contraste y viraje frio; atardecer = luces mas calidas */
export function tuneGrade(p, key) {
  const u = p.uniforms, k = key === 'night' ? 0 : 1, sunset = key === 'sunset';
  u.contrast.value = k ? 1.1 : 1.05; u.sat.value = k ? 1.1 : .95; u.vig.value = k ? .3 : .38;
  u.warm.value.set(sunset ? 1.07 : 1.03, 1.0, sunset ? .9 : .95); u.cool.value.set(.97, 1.0, k ? 1.04 : 1.08);
}
