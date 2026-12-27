/* Malla del interior (Pulido 64). THREE. Una planta = 3 mallas fusionadas (plain, metal, emis) con color por vértice y rangos por estancia
   (para apagar/encender luces recoloreando), más puertas instanciadas. Las mallas se construyen por planta bajo demanda y se liberan con dispose(). */
import * as THREE from 'three';
import { CAT } from './catalog.js';
import { roleColor } from './style.js';
import { floorOf } from './program.js';
import { hashStr } from './geom.js';

const col = new THREE.Color();
const hex = (h, sh = 1) => { col.set(h); return [col.r * sh, col.g * sh, col.b * sh]; };
const METAL = new Set(['metal', 'gold']), SOFT = new Set(['fabric', 'fabric2', 'white', 'accent']);

export class Batch {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.kd = []; this.kind = 0; this.ranges = new Map(); this.cur = null; this.curStart = 0; }
  begin(room) { this.cur = room; this.curStart = this.pos.length / 3; }
  end() { if (this.cur === null) return; const n = this.pos.length / 3 - this.curStart; if (n > 0) { (this.ranges.get(this.cur) || this.ranges.set(this.cur, []).get(this.cur)).push([this.curStart, n]); } this.cur = null; }
  tri(a, b, c, n, rgb) { for (const v of [a, b, c]) { this.pos.push(v[0], v[1], v[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(rgb[0], rgb[1], rgb[2]); this.kd.push(this.kind); } }
  quad(a, b, c, d, n, rgb) { this.tri(a, b, c, n, rgb); this.tri(a, c, d, n, rgb); }
  /* caja alineada a ejes; mask: caras a omitir (bit: 1 +x, 2 -x, 4 +y, 8 -y, 16 +z, 32 -z) */
  box(x0, y0, z0, x1, y1, z1, rgb, mask = 0) {
    if (!(mask & 1)) this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], rgb);
    if (!(mask & 2)) this.quad([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0], rgb);
    if (!(mask & 4)) this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], rgb);
    if (!(mask & 8)) this.quad([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0], rgb);
    if (!(mask & 16)) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], rgb);
    if (!(mask & 32)) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], rgb);
  }
  /* caja girada yaw alrededor de Y, centrada en (cx, cz) con base y0 */
  boxR(cx, y0, cz, sx, sy, sz, yaw, rgb) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hx = sx / 2, hz = sz / 2, y1 = y0 + sy, P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    const A = P(-hx, -hz), B = P(hx, -hz), C = P(hx, hz), D = P(-hx, hz), v = (p, y) => [p[0], y, p[1]];
    this.quad(v(D, y0), v(C, y0), v(C, y1), v(D, y1), [s, 0, c], rgb); this.quad(v(B, y0), v(A, y0), v(A, y1), v(B, y1), [-s, 0, -c], rgb);
    this.quad(v(C, y0), v(B, y0), v(B, y1), v(C, y1), [c, 0, -s], rgb); this.quad(v(A, y0), v(D, y0), v(D, y1), v(A, y1), [-c, 0, s], rgb);
    this.quad(v(A, y1), v(D, y1), v(C, y1), v(B, y1), [0, 1, 0], rgb); this.quad(v(A, y0), v(B, y0), v(C, y0), v(D, y0), [0, -1, 0], rgb);
  }
  /* caja blanda con aristas redondeadas (cojines, colchones, sofas): paredes verticales con esquinas de radio r y bisel superior */
  pillow(cx, y0, cz, sx, sy, sz, yaw, rgb, r = .04) {
    r = Math.min(r, sx * .45, sz * .45, sy * .45); const c = Math.cos(yaw), s = Math.sin(yaw), hx = sx / 2, hz = sz / 2, N = 2, pts = [];
    for (let q = 0; q < 4; q++) { const ox = q === 0 || q === 3 ? hx - r : -(hx - r), oz = q < 2 ? hz - r : -(hz - r); for (let i = 0; i <= N; i++) { const a = (q * 90 + i * 90 / N) * Math.PI / 180; pts.push([ox + Math.cos(a) * r, oz + Math.sin(a) * r]); } }
    const W = (x, z) => [cx + x * c + z * s, cz - x * s + z * c], n = pts.length, yb = y0 + sy - r;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], A = W(a[0], a[1]), B = W(b[0], b[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = Math.hypot(mx, mz) || 1; const nm = [(mx * c + mz * s) / l, 0, (-mx * s + mz * c) / l];
      this.quad([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], yb, A[1]], [B[0], yb, B[1]], nm, rgb);
      const sh = (p) => [p[0] * (1 - r * .9 / Math.max(hx, .01)), p[1] * (1 - r * .9 / Math.max(hz, .01))], a2 = sh(a), b2 = sh(b), A2 = W(a2[0], a2[1]), B2 = W(b2[0], b2[1]);
      this.quad([B[0], yb, B[1]], [A[0], yb, A[1]], [A2[0], y0 + sy, A2[1]], [B2[0], y0 + sy, B2[1]], [nm[0] * .6, .8, nm[2] * .6], rgb.map((k) => k * 1.04));
      const o = W(0, 0); this.tri([o[0], y0 + sy, o[1]], [B2[0], y0 + sy, B2[1]], [A2[0], y0 + sy, A2[1]], [0, 1, 0], rgb.map((k) => k * 1.04)); }
  }
  cyl(cx, y0, cz, d, h, rgb, seg = 8, bottom = false) { const r = d / 2; for (let i = 0; i < seg; i++) { const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, p0 = [cx + Math.cos(a0) * r, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, cz + Math.sin(a1) * r], nm = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
      /* Pulido 87: sentido de las caras corregido (estaban invertidas: el cilindro se veia por dentro y la tapa miraba abajo) */
      this.quad([p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y0 + h, p0[1]], [p1[0], y0 + h, p1[1]], nm, rgb); this.tri([cx, y0 + h, cz], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]], [0, 1, 0], rgb); if (bottom) this.tri([cx, y0, cz], [p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [0, -1, 0], rgb); } }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3)); const cs = new Float32Array(this.col); g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(this.kd), 1)); g.userData.base = cs.slice(); return g; }
}


/* Pulido 66: detalle procedural en el material `plain` (PC): suelos (tarima, baldosa, moqueta, piedra, tatami) y enlucido de muros/techos.
   Sin UV: se evalua en el espacio del edificio (posicion de vertice). aKind: 0 enlucido, 1 tarima, 2 baldosa, 3 moqueta, 4 piedra/hormigon, 5 tatami. */
const DETAIL_GLSL = `
varying vec3 vOP; varying vec3 vON; varying float vKind;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm2(vec2 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.1)*.125+vn(p*8.3)*.0625;}
float gH=0.;
float interiorDetail(out float rough){
  rough=1.; float up=vON.y, g=1.; gH=0.;
  if(up>.8 && vKind>.5 && vKind<5.5){ vec2 q=vOP.xz;
    if(vKind<1.5){ float pw=.15; float row=floor(q.y/pw); float L=1.5+h21(vec2(row,7.))*1.3; float off=h21(vec2(row,3.))*L; float seg=floor((q.x+off)/L); float id=h21(vec2(row,seg));
      float fy=fract(q.y/pw), fx=fract((q.x+off)/L); float seam=smoothstep(0.,.06,fy)*smoothstep(0.,.06,1.-fy)*smoothstep(0.,.012,fx)*smoothstep(0.,.012,1.-fx);
      float grain=fbm2(vec2((q.x+off)*3.,q.y*46.+id*19.)); g=(.8+.26*id)*(.82+.3*grain)*mix(.5,1.,seam); rough=.42+.25*grain; gH=-.0035*(1.-seam)+.0010*grain+.0006*id; }
    else if(vKind<2.5){ float s=.45; vec2 c=q/s, f=fract(c), id=floor(c); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float gr=smoothstep(.0,.03,e);
      g=mix(.42,1.,gr)*(.93+.1*h21(id))*(.96+.06*fbm2(q*5.)); rough=mix(.9,.22,gr); gH=-.003*(1.-gr)+.0004*h21(id); }
    else if(vKind<3.5){ float n1=vn(q*85.); g=.88+.16*n1+.1*fbm2(q*2.3); rough=1.; gH=.0035*n1+.0015*vn(q*210.); }
    else if(vKind<4.5){ float s=.9; vec2 c=q/s, f=fract(c), id=floor(c); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float jn=smoothstep(0.,.018,e); g=mix(.55,1.,jn)*(.86+.2*h21(id))*(.8+.35*fbm2(q*3.)); rough=.7; gH=-.004*(1.-jn)+.003*fbm2(q*9.); }
    else { vec2 c=vec2(q.x/1.8,q.y/.9); vec2 f=fract(c), id=floor(c); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float ed=smoothstep(0.,.03,e); float wv=sin(q.x*140.+id.y*3.); g=mix(.55,1.,ed)*(.94+.07*wv)*(.94+.06*h21(id)); rough=1.; gH=-.003*(1.-ed)+.0012*wv; } }
  else if(vKind>5.5 && abs(up)<.5){ vec2 q=vec2(vOP.x+vOP.z,vOP.y);
    if(vKind<6.5){ vec2 c=vec2(q.x/.30,q.y/.20), f=fract(c), id=floor(c); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float gr=smoothstep(.0,.022,e); float sh=smoothstep(.0,.2,min(f.x,f.y))*.06;
      g=mix(.62,1.,gr)*(.95+.07*h21(id))+sh*gr; rough=mix(.9,.14,gr); gH=-.003*(1.-gr); }
    else if(vKind<7.5){ /* papel pintado: rayas verticales con un motivo de rombos */
      float sw=.14, fx=fract(q.x/sw); float stripe=smoothstep(.40,.46,fx)-smoothstep(.90,.96,fx); vec2 mc=vec2(q.x/sw,q.y/.17), mf=fract(mc)-.5; float dia=1.-smoothstep(.14,.2,abs(mf.x)+abs(mf.y)); dia*=step(.5,fx)*.0+1.;
      g=(1.-.11*stripe)*(1.-.08*dia*stripe)*(.97+.05*fbm2(q*30.)); rough=.88; gH=.0006*stripe+.0005*dia+.0004*fbm2(q*60.); }
    else { /* zocalo de madera panelado: marcos con tablero resaltado y veta vertical */
      vec2 c=vec2(q.x/.62,(q.y-.1)/.9), f=fract(c), id=floor(c); float m=.085; vec2 in2=smoothstep(vec2(m),vec2(m+.03),f)*smoothstep(vec2(m),vec2(m+.03),1.-f); float pan=in2.x*in2.y*step(0.,q.y-.1)*step(q.y,1.07);
      float grain=fbm2(vec2(q.x*38.+id.x*7.,q.y*2.4)); g=mix(.8,1.,pan)*(.86+.24*grain)*(.95+.06*h21(id)); rough=mix(.62,.5,pan); gH=.0055*pan+.0012*grain; } }
  else { vec2 q=abs(up)>.8 ? vOP.xz : vec2(vOP.x+vOP.z,vOP.y); float n2=fbm2(q*4.); g=.95+.1*n2+.03*(h21(floor(q*260.))-.5); rough=.95; gH=.0012*fbm2(q*28.)+.0006*h21(floor(q*300.)); }
  return g; }
`;
function detailShader(m) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aKind; varying vec3 vOP; varying vec3 vON; varying float vKind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal; vKind = aKind;');
    sh.fragmentShader = DETAIL_GLSL + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat kRough; diffuseColor.rgb *= interiorDetail(kRough);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * kRough, .08, 1.);')
      /* Pulido 88: relieve (bump) a partir de la altura procedural gH (metros) con derivadas de pantalla; se apaga con la distancia */
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float bk = 1.0 * (1. - smoothstep(5., 14., length(vViewPosition))); if (bk > .01) { vec2 dh = vec2(dFdx(gH), dFdy(gH)); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 R1 = cross(sy, normal), R2 = cross(normal, sx); float det = dot(sx, R1); normal = normalize(abs(det) * normal - sign(det) * (dh.x * R1 + dh.y * R2) * bk); } }');
  };
  m.customProgramCacheKey = () => 'interior-detail-3';
}
export function makeMaterials(opt = {}) {
  const S = opt.mobile ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, extra = opt.mobile ? {} : { roughness: .85 };
  const plain = new S({ vertexColors: true, ...extra }); if (!opt.mobile) detailShader(plain);
  return { plain, metal: new S({ vertexColors: true, ...(opt.mobile ? {} : { roughness: .4, metalness: .6 }) }), emis: new THREE.MeshBasicMaterial({ vertexColors: true }) };
}

/* ---- suelos por tipo de material ---- */
function floorQuads(B, r, y, style, kindFloor, rng01) {
  const q = r.rect, W = q.x1 - q.x0, D = q.z1 - q.z0, big = Math.max(1, Math.sqrt(W * D / 300)), base = floorOf(r.kind), fm = base || kindFloor;
  const palette = { wood: [roleColor(style, 'floor'), roleColor(style, 'floor', .88)], plank: [roleColor(style, 'floor', 1.05), roleColor(style, 'floor', .85)], tile: ['#bdbab0', '#a9a69c'], carpet: [roleColor(style, 'fabric2', .55), roleColor(style, 'fabric2', .5)], tatami: [roleColor(style, 'floor'), roleColor(style, 'floor', .9)], stone: [roleColor(style, 'floor2'), roleColor(style, 'floor2', .88)], concrete: ['#8d8a82', '#827f78'], gravel: ['#9a9486', '#8a8478'], dirt: ['#6a5a42', '#5e4f3a'], dark: ['#1d1b24', '#26222e'], metal: ['#6f757a', '#656b70'] }[fm === 'parquet' ? 'wood' : fm] || ['#999', '#888'];
  const A = hex(palette[0]), Bc = hex(palette[1]), cell = fm === 'tatami' ? .9 : Math.min(4, (fm === 'concrete' || fm === 'stone' || fm === 'metal' ? 2 : 1) * big);
  const nx = Math.max(1, Math.round(W / (fm === 'tatami' ? 1.8 : cell))), nz = Math.max(1, Math.round(D / cell));
  const KIND = { wood: 1, plank: 1, parquet: 1, tile: 2, carpet: 3, concrete: 4, stone: 4, gravel: 4, metal: 4, tatami: 5 }; B.kind = KIND[fm] || 0; const mixc = B.kind ? .25 : 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = q.x0 + W * i / nx, x1 = q.x0 + W * (i + 1) / nx, z0 = q.z0 + D * j / nz, z1 = q.z0 + D * (j + 1) / nz, v = fm === 'tatami' ? ((i + j) % 2 ? .92 : 1) * (1) : 1, c = ((i + j) & 1 ? A : A.map((a, q3) => a + (Bc[q3] - a) * mixc)).map((k) => k * v);
    B.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], c); }
  B.kind = 0;
}

/* ===================================================================== planta */
export function buildStorey(plan, k, mats, opt = {}) {
  const f = plan.floor(k), st = plan.style, y0 = f.y, fh = f.fh, top = f.top, lite = !!opt.lite;
  const P = new Batch(), M = new Batch(), E = new Batch(); const batches = { plain: P, metal: M, emis: E };
  const rgbRole = (role, sh = 1) => hex(roleColor(st, role), sh);
  const rooms = f.rooms, roomOfWall = (w) => f.rooms.find((r) => r.rect && (w.ax === 'x' ? (Math.abs(r.rect.x0 - w.c) < .02 || Math.abs(r.rect.x1 - w.c) < .02) && r.rect.z0 < w.a1 && r.rect.z1 > w.a0 : (Math.abs(r.rect.z0 - w.c) < .02 || Math.abs(r.rect.z1 - w.c) < .02) && r.rect.x0 < w.a1 && r.rect.x1 > w.a0));
  /* suelos y techos */
  for (const r of rooms) {
    P.begin(r.id); const isCore = r.core !== undefined;
    if (!isCore || k === 0) floorQuads(P, r, y0 + (k === 0 ? .04 : .001), st, st.floorKind);
    if (r.kind !== 'patio' && (!isCore || top)) { const q = r.rect, c = rgbRole('ceil'), yc = y0 + fh; P.quad([q.x0, yc, q.z0], [q.x1, yc, q.z0], [q.x1, yc, q.z1], [q.x0, yc, q.z1], [0, -1, 0], c); }
    P.end();
  }
  /* techo alto: vigas */
  if (fh > 5) for (const r of rooms) { if (r.kind === 'patio' || r.core !== undefined) continue; const q = r.rect, W = q.x1 - q.x0, D = q.z1 - q.z0; if (W * D < 60) continue; M.begin(r.id); const n = Math.max(2, Math.round((W > D ? W : D) / 6)), c = rgbRole('trim', .8); for (let i = 0; i < n; i++) { const t = (i + .5) / n; if (W > D) M.box(q.x0 + W * t - .15, y0 + fh - .6, q.z0, q.x0 + W * t + .15, y0 + fh, q.z1, c); else M.box(q.x0, y0 + fh - .6, q.z0 + D * t - .15, q.x1, y0 + fh, q.z0 + D * t + .15, c); } M.end(); }
  /* muros */
  for (const w of f.walls) {
    const r = roomOfWall(w), wc = rgbRole(w.ext ? 'wall' : 'wall', r ? .9 + (hashStr(r.id + plan.id) % 10) / 70 : 1), h = w.t / 2; P.begin(r ? r.id : null);
    const seg = (a0, a1, ya, yb) => { if (a1 - a0 < .02 || yb - ya < .02) return; if (w.ax === 'x') P.box(w.c - h, ya, a0, w.c + h, yb, a1, wc); else P.box(a0, ya, w.c - h, a1, yb, w.c + h, wc); };
    const ops = w.openings; let a = w.a0;
    for (const o of ops) { seg(a, o.a0, y0, y0 + fh); seg(o.a0, o.a1, y0, y0 + o.y0); seg(o.a0, o.a1, y0 + o.y1, y0 + fh); a = Math.max(a, o.a1); }
    seg(a, w.a1, y0, y0 + fh);
    /* moldura de techo */ if (!lite) { const cc = rgbRole('trim', 1.05); for (const sgn of [-1, 1]) skp(P, w, w.a0, w.a1, sgn, h, y0 + fh - .13, y0 + fh, .05, cc); for (const sgn of [-1, 1]) skp(P, w, w.a0, w.a1, sgn, h, y0 + fh - .17, y0 + fh - .13, .025, cc); }
    /* rodapié */ { const tc = rgbRole('trim', .9); for (const sgn of [-1, 1]) { let b0 = w.a0; for (const o of ops.filter((q) => q.type !== 'window')) { sk(P, w, b0, o.a0, sgn, h, y0, tc); if (!lite) skp(P, w, b0, o.a0, sgn, h, y0 + .1, y0 + .125, .032, tc); b0 = o.a1; } sk(P, w, b0, w.a1, sgn, h, y0, tc); if (!lite) skp(P, w, b0, w.a1, sgn, h, y0 + .1, y0 + .125, .032, tc); } }
    /* Pulido 66: cocinas y banos con paredes de azulejo (bano casi hasta el techo, cocina hasta el frente de encimera) */
    if (!lite) { P.end(); const TILEC = { bath: ['#cfe4e8', '#dfe9e4', '#e8dcc8'], wc: ['#cfe4e8', '#dfe9e4'], kitchen: ['#eae6da', '#d9e6ea'], kitchen_big: ['#eae6da', '#d9e6ea'] }, hOf = { bath: 2.1, wc: 1.5, kitchen: 1.4, kitchen_big: 1.4 };
      const roomAt = (a, sgn) => { const px = w.ax === 'x' ? w.c + sgn * (h + .3) : a, pz = w.ax === 'x' ? a : w.c + sgn * (h + .3); return f.rooms.find((q) => q.rect && px > q.rect.x0 && px < q.rect.x1 && pz > q.rect.z0 && pz < q.rect.z1); };
      const spans = []; let b1 = w.a0; for (const o of ops) { if (o.a0 > b1) spans.push([b1, o.a0, 99]); if (o.type === 'window' && o.y0 > .3) spans.push([o.a0, o.a1, o.y0]); b1 = Math.max(b1, o.a1); } if (w.a1 > b1) spans.push([b1, w.a1, 99]);
      for (const sgn of [-1, 1]) for (const [s0, s1, lim] of spans) { const rm = roomAt((s0 + s1) / 2, sgn); if (!rm || !TILEC[rm.kind]) continue; const th = Math.min(hOf[rm.kind], fh - .4, lim), cols = TILEC[rm.kind], col = hex(cols[hashStr(rm.id + plan.id) % cols.length], 1); if (th < .3) continue;
        P.kind = 6; P.begin(rm.id); const t = .014, base = y0 + .1; if (w.ax === 'x') P.box(sgn > 0 ? w.c + h : w.c - h - t, base, s0, sgn > 0 ? w.c + h + t : w.c - h, y0 + th, s1, col); else P.box(s0, base, sgn > 0 ? w.c + h : w.c - h - t, s1, y0 + th, sgn > 0 ? w.c + h + t : w.c - h, col); P.end(); P.kind = 0; } P.begin(r ? r.id : null); }
    /* Pulido 88: revestimientos de pared por estancia: papel pintado (kind 7) y zocalo de madera panelado con moldura (kind 8) */
    if (!lite && st.floorKind !== 'tatami') { P.end(); const PAPER = new Set(['living', 'bedroom', 'hotel_room', 'guest', 'study', 'flat', 'dining', 'flats']), WAIN = new Set(['dining', 'lobby', 'hall', 'study', 'living', 'director']);
      const roomAt2 = (a, sgn) => { const px = w.ax === 'x' ? w.c + sgn * (h + .3) : a, pz = w.ax === 'x' ? a : w.c + sgn * (h + .3); return f.rooms.find((q) => q.rect && px > q.rect.x0 && px < q.rect.x1 && pz > q.rect.z0 && pz < q.rect.z1); };
      const spans2 = []; let b2 = w.a0; for (const o of ops) { if (o.a0 > b2) spans2.push([b2, o.a0, 99]); if (o.type === 'window' && o.y0 > .3) spans2.push([o.a0, o.a1, o.y0]); b2 = Math.max(b2, o.a1); } if (w.a1 > b2) spans2.push([b2, w.a1, 99]);
      for (const sgn of [-1, 1]) for (const [s0, s1, lim] of spans2) { const rm = roomAt2((s0 + s1) / 2, sgn); if (!rm || s1 - s0 < .5) continue; const wain = WAIN.has(rm.kind) && fh >= 2.6 && (hashStr(rm.id + plan.id) % 3 !== 0), paper = PAPER.has(rm.kind) && !(wain && rm.kind === 'study');
        if (!wain && !paper) continue; const t = .012, dado = wain ? 1.07 : 0, top = Math.min(fh - .18, 99), box = (ya, yb, col) => { if (yb - ya < .05) return; if (w.ax === 'x') P.box(sgn > 0 ? w.c + h : w.c - h - t, ya, s0, sgn > 0 ? w.c + h + t : w.c - h, yb, s1, col); else P.box(s0, ya, sgn > 0 ? w.c + h : w.c - h - t, s1, yb, sgn > 0 ? w.c + h + t : w.c - h, col); };
        P.begin(rm.id);
        if (wain) { P.kind = 8; box(y0 + .12, y0 + Math.min(dado, lim), hex(roleColor(st, 'wood'), 1)); P.kind = 0; if (lim > dado) skp(P, w, s0, s1, sgn, h, y0 + dado, y0 + dado + .045, .035, hex(roleColor(st, 'wood2'), 1)); }
        if (paper) { const pc = hex(roleColor(st, 'wall'), .9 + (hashStr(rm.id + 'p') % 8) / 80).map((k, q3) => k * .78 + hex(roleColor(st, 'accent'), 1)[q3] * .16 + hex(roleColor(st, 'fabric2'), 1)[q3] * .06); P.kind = 7; box(y0 + (wain ? dado + .05 : .12), y0 + Math.min(top, lim), pc); P.kind = 0; }
        P.end(); }
      P.begin(r ? r.id : null); }
    P.end();
    /* Pulido 88: cortinas (dos paneles recogidos + barra) en las ventanas de estancias de vivienda y estar; en el lado donde hay estancia */
    if (!lite && st.floorKind !== 'tatami') { const CURT = new Set(['living', 'bedroom', 'hotel_room', 'guest', 'dining', 'study', 'flat', 'lobby']); const fab = hex(roleColor(st, 'fabric'), .8);
      for (const o of ops) { if (o.type !== 'window' || o.a1 - o.a0 < .7) continue; const mid = (o.a0 + o.a1) / 2;
        for (const sgn of [-1, 1]) { const px = w.ax === 'x' ? w.c + sgn * (h + .35) : mid, pz = w.ax === 'x' ? mid : w.c + sgn * (h + .35), rm = f.rooms.find((q) => q.rect && px > q.rect.x0 && px < q.rect.x1 && pz > q.rect.z0 && pz < q.rect.z1); if (!rm || !CURT.has(rm.kind)) continue;
          const ya = y0 + o.y0 - .12, yb = Math.min(y0 + fh - .2, y0 + o.y1 + .22), pw = Math.min(.55, (o.a1 - o.a0) * .26), tk = .05, hh = hashStr(rm.id + 'c') % 3; const col = fab.map((k, q3) => k * (.85 + hh * .08) + (q3 === hh ? .04 : 0));
          const put = (a0, a1, y1, y2, c, th, off) => { if (w.ax === 'x') P.box(sgn > 0 ? w.c + h + off : w.c - h - off - th, y1, a0, sgn > 0 ? w.c + h + off + th : w.c - h - off, y2, a1, c); else P.box(a0, y1, sgn > 0 ? w.c + h + off : w.c - h - off - th, a1, y2, sgn > 0 ? w.c + h + off + th : w.c - h - off, c); };
          P.begin(rm.id); P.kind = 0;
          for (let k = 0; k < 4; k++) { const fo = k % 2 ? .022 : 0; put(o.a0 - .16 + k * pw / 4, o.a0 - .16 + (k + 1) * pw / 4 - .01, ya, yb, col.map((c3) => c3 * (k % 2 ? .88 : 1)), tk, .03 + fo); put(o.a1 + .16 - (k + 1) * pw / 4 + .01, o.a1 + .16 - k * pw / 4, ya, yb, col.map((c3) => c3 * (k % 2 ? .88 : 1)), tk, .03 + fo); }
          P.end(); M.begin(rm.id); put(o.a0 - .24, o.a1 + .24, yb + .03, yb + .06, hex(roleColor(st, 'gold'), .8), .035, .05); for (const e of [o.a0 - .24, o.a1 + .24 - .05]) put(e, e + .05, yb + .02, yb + .07, hex(roleColor(st, 'gold'), 1), .06, .045); M.end(); } } P.begin(r ? r.id : null); P.end(); }
    /* marcos de ventana y puertas */
    if (!lite) for (const o of ops) { P.begin(r ? r.id : null); const tc = rgbRole('trim'); if (o.type === 'window') { const mid = (o.a0 + o.a1) / 2, ym = y0 + (o.y0 + o.y1) / 2, ww = o.a1 - o.a0;
        const win = f.windows.find((q) => q.id === o.ref), kind = win ? win.kind : 'plain';
        if (w.ax === 'x') { P.box(w.c - h - .02, y0 + o.y0 - .05, o.a0 - .03, w.c + h + .02, y0 + o.y0 + .02, o.a1 + .03, tc); P.box(w.c - .02, ym - .02, o.a0, w.c + .02, ym + .02, o.a1, tc); if (kind !== 'arch') P.box(w.c - .02, y0 + o.y0, mid - .02, w.c + .02, y0 + o.y1, mid + .02, tc); if (kind === 'lattice' || kind === 'shoji') for (let i = 1; i < 4; i++) P.box(w.c - .015, y0 + o.y0, o.a0 + ww * i / 4 - .01, w.c + .015, y0 + o.y1, o.a0 + ww * i / 4 + .01, tc); }
        else { P.box(o.a0 - .03, y0 + o.y0 - .05, w.c - h - .02, o.a1 + .03, y0 + o.y0 + .02, w.c + h + .02, tc); P.box(o.a0, ym - .02, w.c - .02, o.a1, ym + .02, w.c + .02, tc); if (kind !== 'arch') P.box(mid - .02, y0 + o.y0, w.c - .02, mid + .02, y0 + o.y1, w.c + .02, tc); if (kind === 'lattice' || kind === 'shoji') for (let i = 1; i < 4; i++) P.box(o.a0 + ww * i / 4 - .01, y0 + o.y0, w.c - .015, o.a0 + ww * i / 4 + .01, y0 + o.y1, w.c + .015, tc); } }
      else { /* jambas de puerta/arco */ const j = .07; if (w.ax === 'x') { P.box(w.c - h - .02, y0, o.a0 - j, w.c + h + .02, y0 + o.y1, o.a0 + .008, tc); P.box(w.c - h - .02, y0, o.a1 - .008, w.c + h + .02, y0 + o.y1, o.a1 + j, tc); P.box(w.c - h - .02, y0 + o.y1 - .008, o.a0 - j, w.c + h + .02, y0 + o.y1 + .08, o.a1 + j, tc); } else { P.box(o.a0 - j, y0, w.c - h - .02, o.a0 + .008, y0 + o.y1, w.c + h + .02, tc); P.box(o.a1 - .008, y0, w.c - h - .02, o.a1 + j, y0 + o.y1, w.c + h + .02, tc); P.box(o.a0 - j, y0 + o.y1 - .008, w.c - h - .02, o.a1 + j, y0 + o.y1 + .08, w.c + h + .02, tc); } }
      P.end(); }
  }
  /* escaleras */
  for (const s of f.stairs) if (!top) stairMesh(P, M, s, y0, fh, rgbRole('trim', .95), rgbRole('metal'), rgbRole('floor', 1.0), lite);
  else if (s.rail) { M.begin(s.cr.room); const q = s.rail, c = rgbRole('metal'); M.box(q.x0, y0, q.z0, q.x1, y0 + 1.0, q.z1, c); M.end(); }
  /* mobiliario */
  for (const it of f.furniture) {
    const o = CAT[it.type](st), bt = it.wall ? y0 + (it.wallH || 1.2) : it.ceil ? y0 + fh : it.flat ? y0 + .01 : y0; P.begin(it.room); M.begin(it.room); E.begin(it.room);
    const cs = Math.cos(it.yaw), sn = Math.sin(it.yaw);
    for (const [t, x, y, z, sx, sy, sz, role, kk] of o.P) { const wx = it.x + x * cs + z * sn, wz = it.z - x * sn + z * cs, tgt = t === 'e' && role !== 'glass' ? E : t === 'e' || METAL.has(role) ? M : P, /* Pulido 82: pantallas/monitores ('e' con rol glass) van con el mueble, no en el lote emisivo: en una sala a oscuras se veia el cristal brillando y el mueble negro (television flotando) */ rgb = hex(roleColor(st, role), kk || 1);
      if (t === 'c') tgt.cyl(wx, bt + y, wz, sx, sy, rgb, lite ? 6 : 8); else if (!lite && !it.flat && t === 'b' && SOFT.has(role) && sy > .1 && sx * sz > .2) tgt.pillow(wx, bt + y, wz, sx, sy, sz, it.yaw, rgb, Math.min(.05, sy * .35)); else tgt.boxR(wx, bt + y, wz, sx, sy, sz, it.yaw, rgb); }
    P.end(); M.end(); E.end(); }
  /* luces de techo */
  for (const l of f.lights) { E.begin(l.room); const lc = hex(roleColor(st, 'lamp')); if (lite) E.box(l.x - .25, l.y - .04, l.z - .25, l.x + .25, l.y + .04, l.z + .25, lc); else { E.cyl(l.x, l.y - .075, l.z, .42, .05, lc, 14, true); M.begin(l.room); M.cyl(l.x, l.y - .045, l.z, .55, .045, rgbRole('ceil', .78), 14, true); M.end(); } E.end(); }
  /* objetos recogibles (llaves en el suelo) */
  for (const it of f.items) { if (it.taken) continue; M.begin(it.room); if (it.type === 'mission') M.box(it.x - .18, it.y + .02, it.z - .12, it.x + .18, it.y + .32, it.z + .12, hex('#ffd36a')); else M.box(it.x - .08, it.y + .02, it.z - .04, it.x + .08, it.y + .06, it.z + .04, hex('#d9b24a')); M.end(); }
  const grp = new THREE.Group(); grp.name = 'storey' + k; const parts = {};
  for (const [name, B] of Object.entries(batches)) { if (!B.pos.length) continue; const g = B.geometry(), m = new THREE.Mesh(g, mats[name]); m.frustumCulled = false; m.userData.ranges = B.ranges; m.userData.name = name; m.castShadow = false; m.receiveShadow = false; grp.add(m); parts[name] = m; }
  let tris = 0; for (const m of grp.children) tris += m.geometry.attributes.position.count / 3;
  return { k, group: grp, parts, tris, draws: grp.children.length, dispose() { for (const m of grp.children) m.geometry.dispose(); } };
}
function skp(P, w, a0, a1, sgn, h, yb, yt, t, c) { if (a1 - a0 < .05) return; if (w.ax === 'x') P.box(sgn > 0 ? w.c + h : w.c - h - t, yb, a0, sgn > 0 ? w.c + h + t : w.c - h, yt, a1, c); else P.box(a0, yb, sgn > 0 ? w.c + h : w.c - h - t, a1, yt, sgn > 0 ? w.c + h + t : w.c - h, c); }
function sk(P, w, a0, a1, sgn, h, y0, c) { if (a1 - a0 < .05) return; const o = h + .02 * sgn, t = .02; if (w.ax === 'x') P.box(sgn > 0 ? w.c + h : w.c - h - t, y0, a0, sgn > 0 ? w.c + h + t : w.c - h, y0 + .1, a1, c); else P.box(a0, y0, sgn > 0 ? w.c + h : w.c - h - t, a1, y0 + .1, sgn > 0 ? w.c + h + t : w.c - h, c); void o; }

function stairMesh(P, M, s, y0, fh, stone, metal, tread, lite) {
  const { cr, d, a, O, P: Pt, vA, fw, cd } = s, n = cd.n, tr = cd.tread, ri = fh / 2 / n; P.begin(cr.room);
  const vx = (u, v) => Pt(u, v);
  const step = (u0, u1, v0, v1, yTop, yBase) => { const p = vx(u0, v0), q = vx(u1, v1), x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]), z0 = Math.min(p[1], q[1]), z1 = Math.max(p[1], q[1]); if (lite) { P.box(x0, yBase, z0, x1, yTop, z1, stone); return; } P.box(x0, yBase, z0, x1, yTop - .04, z1, stone); P.kind = 1; P.box(x0 - .012, yTop - .04, z0 - .012, x1 + .012, yTop, z1 + .012, tread); P.kind = 0; };
  for (let i = 0; i < n; i++) { step(s.uA[0], s.uA[1], i * tr, (i + 1) * tr, y0 + ri * (i + 1), y0 + ri * i); step(s.uB[0], s.uB[1], i * tr, (i + 1) * tr, y0 + fh - ri * i, y0 + fh - ri * (i + 1)); }
  /* descansillo (losa) y pasamanos entre tramos */
  step(s.uA[0] - .07, s.uB[1] + .07, s.landV[0], s.landV[1], y0 + fh / 2, y0 + fh / 2 - .2); P.end();
  M.begin(cr.room);
  if (lite) { const u0 = s.uA[1] + .01, u1 = s.uB[0] - .01, p = vx(u0, 0), q = vx(u1, vA); M.box(Math.min(p[0], q[0]), y0 + .9, Math.min(p[1], q[1]), Math.max(p[0], q[0]), y0 + .96, Math.max(p[1], q[1]), metal); }
  else { /* Pulido 66: pasamanos inclinado a cada lado del hueco + balaustres */
    const run = n * tr, rail = (u, yAt) => { const p0 = vx(u, 0), p1 = vx(u, run), a = yAt(0) + .9, b = yAt(run) + .9, dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * .024, nz = dx / L * .024, t = .02;
      const V = (pt, y, sg, dy) => [pt[0] + nx * sg, y + dy, pt[1] + nz * sg];
      for (const [sg, dy] of [[1, t], [-1, t], [1, -t], [-1, -t]]) void sg, void dy;
      const c0 = V(p0, a, 1, t), c1 = V(p0, a, -1, t), c2 = V(p1, b, -1, t), c3 = V(p1, b, 1, t), d0 = V(p0, a, 1, -t), d1 = V(p0, a, -1, -t), d2 = V(p1, b, -1, -t), d3 = V(p1, b, 1, -t);
      M.quad(c0, c1, c2, c3, [0, 1, 0], metal); M.quad(d3, d2, d1, d0, [0, -1, 0], metal); M.quad(c3, c2, d2, d3, [nx, 0, nz], metal); M.quad(c1, c0, d0, d1, [-nx, 0, -nz], metal);
      const k = Math.max(2, Math.round(L / .38)); for (let i = 0; i <= k; i++) { const tt = i / k, x = p0[0] + dx * tt, z = p0[1] + dz * tt, yb = yAt(run * tt) + .03; M.box(x - .014, yb, z - .014, x + .014, yAt(run * tt) + .9 - .02, z + .014, metal); } };
    rail(s.uA[1] + .02, (v) => y0 + ri * (v / tr)); rail(s.uB[0] - .02, (v) => y0 + fh - ri * (v / tr)); }
  M.end();
}

/* recolorea los vértices de una estancia: level 0..1.3 para plain/metal; emis (lámparas) = on ? 1 : .2 */
export function setRoomLight(storey, roomId, level, lampOn) {
  for (const [name, m] of Object.entries(storey.parts)) { const rs = m.userData.ranges.get(roomId); if (!rs) continue; const ca = m.geometry.attributes.color, base = m.geometry.userData.base, L = name === 'emis' ? (lampOn ? 1 : .18) : level;
    for (const [s0, n] of rs) for (let i = s0 * 3; i < (s0 + n) * 3; i++) ca.array[i] = base[i] * L; ca.needsUpdate = true; }
}

/* ===================================================================== puertas instanciadas */
export class DoorSet {
  constructor(plan, mats, style) { this.plan = plan; this.items = new Map(); this.style = style; this.geo = new THREE.BoxGeometry(1, 1, 1); this.geo.translate(.5, .5, 0); this.mesh = null; this.mats = mats; this.dirty = true; this.max = 0; this.list = []; }
  build(floors) {
    this.list = []; for (const f of floors) for (const d of f.doors) { if (d.kind === 'arch') continue; this.list.push({ d, f, a: d.open ? 1 : 0, ta: d.open ? 1 : 0 }); }
    if (this.mesh) { this.mesh.dispose?.(); }
    this.mesh = new THREE.InstancedMesh(this.geo, new THREE.MeshStandardMaterial({ roughness: .7 }), Math.max(1, this.list.length)); this.mesh.frustumCulled = false; this.mesh.count = this.list.length; this.update(0, true); return this.mesh; }
  set(doorId, open) { const it = this.list.find((q) => q.d.id === doorId); if (it) it.ta = open ? 1 : 0; }
  update(dt, force = false) { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), c = new THREE.Color(); let ch = force;
    this.list.forEach((it, i) => { if (it.a !== it.ta || force) { it.a += Math.sign(it.ta - it.a) * Math.min(Math.abs(it.ta - it.a), dt * 2.2); ch = true; }
      const d = it.d, f = it.f, ex = d.exterior, kind = d.kind, h = d.h - .04, w = d.w - .02, ang = it.a, st = this.style;
      const along = d.ax === 'x' ? [0, 1] : [1, 0], nrm = d.ax === 'x' ? [1, 0] : [0, 1], yawBase = d.ax === 'x' ? Math.PI / 2 : 0; let px, pz, pw = w, py = f.y, yaw = yawBase, ph = h;
      if (kind === 'slide' || kind === 'roller' || kind === 'moon') { if (kind === 'roller') { ph = h * (1 - ang * .98); } else { pw = w / 2; const off = (ang) * w / 2; px = d.x - along[0] * w / 2 + along[0] * off; pz = d.z - along[1] * w / 2 + along[1] * off; } if (kind === 'roller') { px = d.x - along[0] * w / 2; pz = d.z - along[1] * w / 2; py = f.y + ang * h * .98; } }
      else { px = d.x - along[0] * w / 2; pz = d.z - along[1] * w / 2; yaw = yawBase - ang * 1.45; }
      /* la hoja gira en torno a la bisagra (extremo a0); se orienta con su eje x local a lo largo de la pared */
      const th = kind === 'roller' ? .08 : .05; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.ax === 'x' ? -Math.PI / 2 - (kind === 'door' || kind === 'main' || kind === 'exit' ? ang * 1.45 : 0) : 0 - (kind === 'door' || kind === 'main' || kind === 'exit' ? ang * 1.45 : 0));
      if (kind === 'slide' || kind === 'moon') q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.ax === 'x' ? -Math.PI / 2 : 0);
      pos.set(px, py, pz); sc.set(pw, ph, th); m4.compose(pos, q, sc); this.mesh.setMatrixAt(i, m4);
      const base = kind === 'roller' ? '#7a7f84' : kind === 'exit' ? '#2f7d4a' : d.locked && !it.unlocked ? '#6a2f26' : kind === 'slide' ? '#e8dcc0' : kind === 'moon' ? '#a3261f' : '#8a5a34'; c.set(base); this.mesh.setColorAt(i, c); void nrm; void ex; void st; });
    if (ch) { this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; } }
  dispose() { if (this.mesh) { this.mesh.material.dispose(); this.mesh.dispose?.(); } this.geo.dispose(); }
}

/* ===================================================================== ocupantes instanciados
   Pulido 66: figura articulada (cabeza con pelo y ojos, cuello, torso, pelvis, brazos y piernas de dos segmentos, manos y zapatos).
   Las piezas simetricas comparten InstancedMesh (2 instancias por persona). Eje de bisagra X; la persona mira a +z local. */
const HAIR = ['#2a1d14', '#4a3222', '#14100d', '#8a6a3c', '#b9b3a8', '#6b2f1f'], SHOE = ['#1d1b1a', '#3a2a20', '#2c2f38'];
export class OccMesh {
  constructor(max = 40) {
    this.max = max; const T = (g, y) => g.translate(0, y, 0), geos = [];
    const sph = (rx, ry, rz) => { const g = new THREE.SphereGeometry(1, 12, 9); g.scale(rx, ry, rz); geos.push(g); return g; };
    const cyl = (rt, rb, h, seg = 9) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); T(g, -h / 2); geos.push(g); return g; };
    const hair = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * .62); hair.scale(.102, .128, .113); hair.translate(0, .012, -.012); geos.push(hair);
    const torso = new THREE.CylinderGeometry(1, .78, 1, 12); torso.scale(.205, .54, .12); torso.translate(0, .27, 0); geos.push(torso);
    const shoe = new THREE.BoxGeometry(.1, .07, .27); shoe.translate(0, -.035, .07); geos.push(shoe);
    const defs = [['head', sph(.095, .12, .105), 1], ['hair', hair, 1], ['neck', cyl(.045, .05, .08, 8), 1], ['torso', torso, 1], ['pelvis', sph(.17, .1, .115), 1],
      ['eye', sph(.014, .014, .01), 2], ['uarm', cyl(.052, .042, 1, 8), 2], ['farm', cyl(.042, .034, 1, 8), 2], ['hand', sph(.036, .045, .03), 2], ['thigh', cyl(.085, .062, 1, 9), 2], ['shin', cyl(.06, .045, 1, 9), 2], ['shoe', shoe, 2]];
    this.geos = geos; this.parts = {}; this.group = new THREE.Group();
    for (const [n, g, k] of defs) { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), max * k); m.count = 0; m.frustumCulled = false; m.name = n; this.parts[n] = m; this.group.add(m); }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._c = new THREE.Color(); this.cnt = {};
  }
  update(list, t, baseY = 0) {
    const root = new THREE.Matrix4(), loc = new THREE.Matrix4(), out = new THREE.Matrix4(), qa = new THREE.Quaternion(), qy = new THREE.Quaternion(), qx = new THREE.Quaternion(), qs = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
    for (const k in this.parts) this.cnt[k] = 0; let n = 0;
    const put = (name, x, y, z, rx, sx, sy, sz, color, ry = 0) => { const m = this.parts[name], i = this.cnt[name]++; qx.setFromAxisAngle(X, rx); qa.copy(qx); if (ry) { qs.setFromAxisAngle(Y, ry); qa.premultiply(qs); } loc.compose(ps.set(x, y, z), qa, sc.set(sx, sy, sz)); out.multiplyMatrices(root, loc); m.setMatrixAt(i, out); m.setColorAt(i, this._c.set(color)); };
    for (const o of list) { if (!o.active || n >= this.max) continue; const d = o.def, P = o.pose, S = d.scale || 1, ph = t * 5.2 + n * 1.7, wk = P === 'walk' ? Math.sin(ph) : 0, sw = wk * .62, h = (d.hash != null ? d.hash : (hashStr(d.id || String(n)) >>> 0)), hair = HAIR[h % HAIR.length], shoe = SHOE[(h >> 3) % SHOE.length];
      const sit = P === 'sit' || P === 'work', pray = P === 'pray', sleep = P === 'sleep';
      qy.setFromAxisAngle(Y, o.yaw); if (sleep) { qx.setFromAxisAngle(X, -Math.PI / 2); qy.multiply(qx); }
      root.compose(ps.set(o.x, o.y + baseY + (sleep ? .16 : 0), o.z), qy, sc.set(S, S, S));
      const hipY = sit ? .46 : pray ? .13 : .93 + Math.abs(wk) * -.012, lean = pray ? .5 : 0, zH = sit ? -.02 : 0;
      /* torso, cuello, cabeza (pivotan en la cadera/torso) */
      const tz = pray ? -.05 : 0; put('pelvis', 0, hipY, tz + zH, 0, 1, 1, 1, d.pants); put('torso', 0, hipY + .03, tz + zH, lean, 1, 1, 1, d.shirt);
      const hy = hipY + .03 + Math.cos(lean) * .54, hz = tz + zH - Math.sin(lean) * .54; put('neck', 0, hy + .06, hz, 0, 1, 1, 1, d.skin); put('head', 0, hy + .17, hz, 0, 1, 1, 1, d.skin); put('hair', 0, hy + .18, hz, 0, 1, 1, 1, hair);
      put('eye', -.036, hy + .185, hz + .09, 0, 1, 1, 1, '#1a1512'); put('eye', .036, hy + .185, hz + .09, 0, 1, 1, 1, '#1a1512');
      /* piernas: muslo + espinilla; ry de signo opuesto en cada lado */
      for (const sd of [-1, 1]) {
        const swing = sit ? 0 : pray ? 0 : (sd < 0 ? sw : -sw), th = sit ? -1.5 : pray ? .0 : -swing, knee = sit ? 1.5 : pray ? 1.55 : Math.max(0, sd < 0 ? -wk : wk) * .9, hx = sd * .09, L1 = .44, L2 = .43;
        put('thigh', hx, hipY, tz + zH, th, 1, L1, 1, d.pants); const ky = hipY - L1 * Math.cos(th), kz = tz + zH - L1 * Math.sin(th), sa = th + knee;
        put('shin', hx, ky, kz, sa, 1, L2, 1, d.pants); const ay = ky - L2 * Math.cos(sa), az = kz - L2 * Math.sin(sa); put('shoe', hx, ay, az, sa * .0, 1, 1, 1, shoe);
        /* brazos */
        const asw = sit || pray ? 0 : (sd < 0 ? -sw : sw) * .9, ua = P === 'work' ? -.95 : sit ? -.5 : pray ? -.9 : -asw * .8, fa = P === 'work' ? -.75 : sit ? -.5 : pray ? -1.3 : -.22 - Math.max(0, asw) * .5, sx = sd * .225, sy = hipY + .03 + Math.cos(lean) * .49, szz = tz + zH - Math.sin(lean) * .49, U = .3, F = .27;
        put('uarm', sx, sy, szz, ua, 1, U, 1, d.shirt); const ey = sy - U * Math.cos(ua), ez = szz - U * Math.sin(ua), fo = ua + fa; put('farm', sx, ey, ez, fo, 1, F, 1, d.shirt); put('hand', sx, ey - F * Math.cos(fo) - .03, ez - F * Math.sin(fo), 0, 1, 1, 1, d.skin);
      }
      n++; }
    for (const k in this.parts) { const p = this.parts[k]; p.count = this.cnt[k]; p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; } return n; }
  dispose() { for (const k in this.parts) { const p = this.parts[k]; p.material.dispose(); p.dispose?.(); } for (const g of this.geos) g.dispose(); }
}
