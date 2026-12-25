/* Dibujo de los locales de ocio (Pulido 54): lo que NO es fachada emisiva (esa la dibuja commercialLights.js con el resto de tiendas).
   - mobiliario de terraza fusionado por chunk (una malla por chunk de 150 m, oculta a mas de 260 m: el "LOD1" no lleva mobiliario),
   - rotulos con nombre (atlas de canvas: icono + nombre inventado), brillan con tod.win,
   - clientes sentados (<= 40) y cola de las discotecas (solo de noche),
   - rayos giratorios de las discotecas (solo de noche y solo PC).
   Movil: `opt` = { furnK, near, cell }: sin clientes ni rayos, rotulos en atlas pequeno. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SM } from './mat.js';
import { FURN } from './venueGeo.js';

const col = new THREE.Color();
function paintGeo(g, hex) { col.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }
/* geometria de una pieza de mobiliario ya girada y colocada */
function furnGeo(k, c, x, y, z, yaw) {
  const parts = FURN[k].map(([t, cx, cy, cz, sx, sy, sz, cc]) => { let g = t === 'b' ? new THREE.BoxGeometry(sx, sy, sz) : t === 'o' ? new THREE.ConeGeometry(sx / 2, sy, 8) : new THREE.CylinderGeometry(sx / 2, sx / 2, sy, 8); g = g.toNonIndexed(); g.translate(cx, cy, cz); return paintGeo(g, cc || c); });
  const g = mergeGeometries(parts, false); g.rotateY(yaw); g.translate(x, y, z); return g; }
const SHIRT = ['#c0392b', '#2f5a7a', '#3d6b4a', '#d9a441', '#6a3a6e', '#e6e1d6', '#33363c', '#e07a5f', '#3a86ff', '#ff006e', '#06d6a0', '#8d99ae'], PANTS = ['#2a2d33', '#3a4a6a', '#5a4a3a', '#6b6f75', '#1d2a44', '#222428'], SKIN = ['#f0c8a0', '#d8a47a', '#b07850', '#8a5a3a', '#5e3b26', '#f5d5b8'], HAIR = ['#1a1410', '#2b2118', '#5a3a1e', '#8a6a3a', '#c9a85a', '#8a8a8a', '#101010', '#7a2a1a'];
function bxg(x, y, z, w, h, d, hex) { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y + h / 2, z); return paintGeo(g, hex); }
function personGeo(sit, s, x, y, z, yaw) { const P = [], sh = SHIRT[s.shirt % 12], pa = PANTS[s.pants % 6], sk = SKIN[s.skin % 6], ha = HAIR[s.hair % 8];
  if (sit) { for (const sx of [-.1, .1]) { P.push(bxg(sx, .45, .02, .15, .14, .42, pa), bxg(sx, .02, .36, .14, .43, .14, pa)); } P.push(bxg(0, .5, -.02, .44, .6, .26, sh), bxg(0, 1.12, -.02, .2, .24, .2, sk), bxg(0, 1.34, -.02, .22, .08, .22, ha)); for (const sx of [-.3, .3]) P.push(bxg(sx, .72, .12, .1, .1, .34, sh)); }
  else { for (const sx of [-.1, .1]) P.push(bxg(sx, 0, 0, .15, .85, .2, pa)); P.push(bxg(0, .85, 0, .46, .62, .26, sh), bxg(0, 1.47, 0, .2, .24, .2, sk), bxg(0, 1.69, 0, .22, .08, .22, ha)); for (const sx of [-.3, .3]) P.push(bxg(sx, .98, 0, .12, .44, .16, sh)); }
  const g = mergeGeometries(P, false); g.rotateY(yaw); g.translate(x, y, z); return g; }

/* ---- iconos simples del cartel (px, centro cx,cy, tamano s) ---- */
function icon(g, k, cx, cy, s, c) { g.save(); g.translate(cx, cy); g.scale(s / 40, s / 40); g.strokeStyle = g.fillStyle = c; g.lineWidth = 3.2; g.lineCap = g.lineJoin = 'round';
  const P = (f) => { g.beginPath(); f(); }, st = () => g.stroke(), fl = () => g.fill();
  switch (k) {
    case 'cup': P(() => { g.moveTo(-13, -8); g.lineTo(-11, 12); g.lineTo(9, 12); g.lineTo(11, -8); g.closePath(); }); st(); P(() => { g.arc(13, 0, 6, -1.2, 1.4); }); st(); for (const x of [-6, 0, 6]) P(() => { g.moveTo(x, -12); g.quadraticCurveTo(x + 4, -17, x, -22); }), st(); break;
    case 'cutlery': P(() => { g.moveTo(-9, -18); g.lineTo(-9, 18); }); st(); for (const x of [-14, -9, -4]) P(() => { g.moveTo(x, -18); g.lineTo(x, -6); }), st(); P(() => { g.ellipse(9, -9, 5, 9, 0, 0, 6.3); }); fl(); P(() => { g.moveTo(9, 0); g.lineTo(9, 18); }); st(); break;
    case 'cocktail': P(() => { g.moveTo(-15, -16); g.lineTo(15, -16); g.lineTo(0, 2); g.closePath(); }); st(); P(() => { g.moveTo(0, 2); g.lineTo(0, 17); g.moveTo(-9, 17); g.lineTo(9, 17); }); st(); P(() => { g.arc(9, -17, 4, 0, 6.3); }); fl(); break;
    case 'note': P(() => { g.ellipse(-7, 12, 7, 5, -.4, 0, 6.3); }); fl(); P(() => { g.ellipse(11, 7, 7, 5, -.4, 0, 6.3); }); fl(); P(() => { g.moveTo(-1, 10); g.lineTo(-1, -16); g.lineTo(17, -20); g.lineTo(17, 5); }); st(); break;
    case 'lantern': P(() => { g.ellipse(0, 0, 11, 15, 0, 0, 6.3); }); fl(); P(() => { g.moveTo(-6, -17); g.lineTo(6, -17); g.moveTo(-6, 17); g.lineTo(6, 17); g.moveTo(0, -17); g.lineTo(0, -23); g.moveTo(0, 17); g.lineTo(0, 23); }); st(); break;
    case 'teapot': P(() => { g.ellipse(0, 3, 14, 11, 0, 0, 6.3); }); fl(); P(() => { g.moveTo(14, 0); g.quadraticCurveTo(24, -6, 16, -10); g.moveTo(-14, 0); g.lineTo(-22, -8); }); st(); P(() => { g.moveTo(-5, -9); g.lineTo(5, -9); }); st(); break;
    case 'mug': P(() => { g.rect(-12, -12, 20, 26); }); st(); P(() => { g.arc(10, 1, 8, -1.5, 1.5); }); st(); P(() => { g.moveTo(-12, -12); g.quadraticCurveTo(-4, -22, 8, -12); }); fl(); break;
    case 'truck': P(() => { g.rect(-18, -12, 26, 18); g.rect(8, -4, 12, 10); }); st(); for (const x of [-9, 12]) P(() => { g.arc(x, 10, 5, 0, 6.3); }), fl(); break;
    case 'film': P(() => { g.rect(-16, -12, 32, 24); }); st(); for (let i = -2; i <= 2; i++) P(() => { g.rect(i * 6 - 1.5, -9, 3, 4); g.rect(i * 6 - 1.5, 5, 3, 4); }), fl(); break;
    case 'bed': P(() => { g.moveTo(-18, 12); g.lineTo(-18, -8); g.moveTo(-18, 4); g.lineTo(18, 4); g.lineTo(18, 12); }); st(); P(() => { g.rect(-14, -4, 10, 6); }); fl(); break;
    default: P(() => { g.arc(0, 0, 12, 0, 6.3); }); st();
  }
  g.restore(); }
function fitText(g, txt, maxW, size, font) { let s = size; g.font = `bold ${s}px ${font}`; const mw = () => { const m = g.measureText(txt); return m ? m.width : 0; }; while (mw() > maxW && s > 7) { s -= 1; g.font = `bold ${s}px ${font}`; } return s; }
function drawSign(g, v, x, y, w, h) { g.fillStyle = v.bg; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + h * .55, w, h * .45);
  g.strokeStyle = v.fg; g.lineWidth = Math.max(1, h / 22); g.strokeRect(x + h / 16, y + h / 16, w - h / 8, h - h / 8); icon(g, v.icon, x + h * .5, y + h * .5, h * .62, v.fg);
  g.fillStyle = v.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const font = 'system-ui,"Noto Sans CJK JP","Noto Sans SC",sans-serif', tw = w - h * 1.15, s = fitText(g, v.name, tw, h * .42, font); g.fillText(v.name, x + h + tw / 2, y + h * .42); g.font = `${Math.max(6, h * .2)}px ${font}`; g.globalAlpha = .8; g.fillText(v.sub, x + h + tw / 2, y + h * .78); g.globalAlpha = 1; void s; }

export function createVenues(V, w, group, opt = null) {
  const venues = w.venues || []; if (!venues.length) return null;
  const mobile = !!opt, CH = 150, hT = w.terrain.heightAt, st = { furn: 0, tris: 0, signs: 0, sitters: 0, queue: 0, beams: 0, meshes: 0 }, meshes = [];
  /* mobiliario por chunk */
  const ch = new Map(); for (const v of venues) for (const f of v.furn) { const key = Math.floor(f.x / CH) + ',' + Math.floor(f.z / CH); (ch.get(key) || ch.set(key, []).get(key)).push(f); }
  const fm = SM({ vertexColors: true, roughness: .85 }); (V.extraMats || (V.extraMats = [])).push(fm);
  for (const [key, list] of ch) { const g = mergeGeometries(list.map((f) => furnGeo(f.k, f.c, f.x, f.y, f.z, f.yaw)), false), m = new THREE.Mesh(g, fm); m.castShadow = !mobile; m.receiveShadow = true; const [kx, kz] = key.split(',').map(Number); m.userData.c = [(kx + .5) * CH, (kz + .5) * CH]; group.add(m); meshes.push(m); st.furn += list.length; st.tris += g.attributes.position.count / 3; }
  /* rotulos */
  const cols = mobile ? 2 : 8, cw = mobile ? (opt.cell || 128) : 192, chh = cw / 4, rows = Math.ceil(venues.length / cols), H = Math.ceil(rows * chh); /* WebGL2: tamano no potencia de 2 */
  const cv = document.createElement('canvas'); cv.width = cols * cw; cv.height = H; const g2 = cv.getContext('2d'); g2.fillStyle = '#111'; g2.fillRect(0, 0, cv.width, cv.height);
  venues.forEach((v, i) => drawSign(g2, v, (i % cols) * cw, Math.floor(i / cols) * chh, cw, chh));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = mobile ? 1 : 4;
  const pos = [], uv = [], idx = [];
  venues.forEach((v, i) => v.signs.forEach((s, k) => { const u0 = (i % cols) * cw / cv.width, v1 = 1 - Math.floor(i / cols) * chh / H, v0 = 1 - (Math.floor(i / cols) + 1) * chh / H, u1 = u0 + (k ? chh / cv.width : cw / cv.width), c = Math.cos(s.yaw), sn = Math.sin(s.yaw), hw = s.w / 2, b0 = pos.length / 3;
    for (const [lx, ly, uu, vv] of [[-hw, -s.h / 2, u0, v0], [hw, -s.h / 2, u1, v0], [hw, s.h / 2, u1, v1], [-hw, s.h / 2, u0, v1]]) { pos.push(s.x + lx * c, s.y + ly, s.z - lx * sn); uv.push(uu, vv); } idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); st.signs++; }));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(idx); sg.computeVertexNormals();
  const sm = SM({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .1, roughness: .6, side: THREE.DoubleSide }); (V.extraMats).push(sm);
  const sMesh = new THREE.Mesh(sg, sm); sMesh.frustumCulled = false; group.add(sMesh); st.tris += idx.length / 3;
  /* clientes sentados y cola */
  let sit = null, que = null;
  if (!mobile) { const S = w.venueSitters || []; if (S.length) { sit = new THREE.Mesh(mergeGeometries(S.map((s) => personGeo(true, s, s.x, s.y, s.z, s.yaw)), false), SM({ vertexColors: true, roughness: .9 })); sit.castShadow = true; group.add(sit); st.sitters = S.length; st.tris += S.length * 72; (V.extraMats).push(sit.material); }
    const Q = []; venues.forEach((v) => v.queue.forEach((q) => Q.push({ q, shirt: (q.s * 5 + v.seed) % 12, pants: (q.s + v.seed) % 6, skin: (q.s * 3 + v.seed) % 6, hair: (q.s * 7 + v.seed) % 8 }))); const QM = Q.slice(0, 48);
    if (QM.length) { que = new THREE.Mesh(mergeGeometries(QM.map((o) => personGeo(false, o, o.q.x, o.q.y, o.q.z, o.q.yaw)), false), SM({ vertexColors: true, roughness: .9 })); que.visible = false; group.add(que); st.queue = QM.length; (V.extraMats).push(que.material); } }
  /* rayos de las discotecas (PC, solo de noche) */
  let beams = null; const clubs = venues.filter((v) => v.type === 'club');
  if (!mobile && clubs.length) { const bg = new THREE.ConeGeometry(1.1, 34, 10, 1, true); bg.translate(0, -17, 0); bg.rotateX(Math.PI); const bm = new THREE.MeshBasicMaterial({ transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    beams = new THREE.InstancedMesh(bg, bm, clubs.length * 3); beams.frustumCulled = false; beams.visible = false; beams.renderOrder = 8; clubs.forEach((v, i) => { for (let k = 0; k < 3; k++) beams.setColorAt(i * 3 + k, col.set((v.beamCol || ['#ff2fb3', '#2fd0ff'])[k % 2])); }); group.add(beams); st.beams = clubs.length * 3; }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Pp = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1); let T = 0, glow = -1;
  const api = { meshes, sMesh, sitters: sit, queue: que, beams, stats: st,
    update(dt) { T += dt; const t = V.tod, g = t ? Math.min(1, Math.max(0, t.win / .55)) : 0, cp = V.cam.position, far = (opt && opt.near ? opt.near : 260);
      for (const m of meshes) m.visible = Math.hypot(m.userData.c[0] - cp.x, m.userData.c[1] - cp.z) < far + CH * .7;
      if (g !== glow) { glow = g; sm.emissiveIntensity = .1 + g * 1.0; if (que) que.visible = g > .5; if (beams) beams.visible = g > .5; }
      if (beams && beams.visible) clubs.forEach((v, i) => { const [bx, bz] = [v.x + Math.sin(v.rot) * -2.2, v.z + Math.cos(v.rot) * -2.2]; for (let k = 0; k < 3; k++) { const a = T * (.7 + k * .23) + k * 2.1 + i; E.set(.45 * Math.sin(T * .9 + k * 2 + i), a, .35 * Math.cos(T * .6 + k), 'YXZ'); Q.setFromEuler(E); M.compose(Pp.set(bx, v.y + (v.hgt || 8) + .3, bz), Q, Sc); beams.setMatrixAt(i * 3 + k, M); } beams.instanceMatrix.needsUpdate = true; }); } };
  void hT; api.update(0); return api;
}
