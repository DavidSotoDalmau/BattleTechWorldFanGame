import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* Modelos procedurales de coche (sin DOM: se pueden construir en Node).
   Convenciones: frente = +z, eje largo centrado en z=0, ancho en x, suelo en y=0 (las ruedas bajan 4 cm bajo el suelo
   porque carBasis sube el coche 5 cm sobre el terreno). Carrocería blanca (se tiñe con el color de instancia),
   cristales/gomas/cromados con color propio en vertex colors. Cada modelo declara `lights` (faros delanteros y pilotos)
   para que los focos nocturnos instanciados aparte queden en el frontal/trasero de cada carrocería. */

const GR = -.04; /* y mínima de los neumáticos */
const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const t = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < a.length; k += 3) { a[k] = t.r; a[k + 1] = t.g; a[k + 2] = t.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(n)) g.deleteAttribute(n); return g; };

/* pequeño kit de piezas que acumula en `parts` */
const kit = () => {
  const parts = [];
  const bx = (x, y, z, W, H, D, c) => { const g = new THREE.BoxGeometry(W, H, D); g.translate(x, y, z); parts.push(col(g, c)); };
  /* perfil lateral [z,y] extruido a lo ancho (con bisel). Perfil en z, y; resultado centrado en x */
  const ex = (pts, wd, c, bev = .08) => { const sh = new THREE.Shape(); pts.forEach(([z, y], k) => k ? sh.lineTo(z, y) : sh.moveTo(z, y)); const g = new THREE.ExtrudeGeometry(sh, { depth: wd - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -(wd - bev * 2) / 2); g.rotateY(-Math.PI / 2); parts.push(col(g, c)); };
  const cy = (x, y, z, r, wd, c, seg = 14) => { const g = new THREE.CylinderGeometry(r, r, wd, seg); g.rotateZ(Math.PI / 2); g.translate(x, y, z); parts.push(col(g, c)); };
  /* rueda completa: neumático, llanta, tapacubos; `big` = llanta grande de aleación (deportivo) */
  const wheel = (x, z, r, ww, big) => { const s = Math.sign(x), yc = r + GR; cy(x, yc, z, r, ww, '#050506', 16); cy(x + s * .03, yc, z, r * (big ? .74 : .77), ww - .04, '#101012', 16); cy(x + s * (ww / 2 - .03), yc, z, r * (big ? .66 : .5), .04, big ? '#d0d4da' : '#c0c4ca', big ? 18 : 12); cy(x + s * (ww / 2 - .04), yc, z, r * .16, .03, '#3a3d42', 8); if (big) for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; bx(x + s * (ww / 2 - .04), yc + Math.sin(a) * r * .4, z + Math.cos(a) * r * .4, .03, r * .09, r * .09, '#5a5e66'); } };
  return { parts, bx, ex, cy, wheel };
};

/* piezas comunes: parachoques, parrilla, matrículas, faros/pilotos, retrovisores, puertas y ruedas */
const common = (k, s) => {
  const { bx, wheel } = k, { L, W, wh } = s, hl = L / 2, hw = W / 2, b = s.bump || {};
  bx(0, b.y ?? .5, hl - .02, W * .95, b.h ?? .22, .12, '#26282c'); bx(0, b.y ?? .5, -hl + .02, W * .95, b.h ?? .22, .12, '#26282c');
  bx(0, s.grY ?? .72, hl - .04, s.grW ?? W * .5, s.grH ?? .16, .08, '#0a0a0c');
  bx(0, (b.y ?? .5) + .06, -hl - .03, .42, .12, .03, '#e8e8e2'); bx(0, (b.y ?? .5) + .06, hl + .03, .42, .12, .03, '#e8e8e2');
  const lg = s.lights;
  for (const sx of [-1, 1]) { bx(sx * lg.hx, lg.hy, hl - .03, .3, .12, .06, '#dfe6ee'); bx(sx * lg.tx, lg.ty, -hl + .02, .34, .12, .06, '#a01812'); }
  const mz = s.mirZ, my = s.mirY;
  for (const sx of [-1, 1]) { bx(sx * (hw + .0), my, mz, .12, .1, .2, '#ffffff'); for (const z of s.doorZ) bx(sx * (hw + .0), s.doorY ?? .66, z, .02, s.doorH ?? .34, .02, '#141618'); bx(sx * (hw + .0), my - .28, mz - .45, .04, .04, .14, '#9aa0a6'); }
  for (const z of [wh.zf, wh.zr]) for (const sx of [-1, 1]) wheel(sx * wh.track / 2, z, wh.r, wh.w, !!wh.big);
};

/* cabina: carrocería + cristales derivados del trapecio rb(trasero base), rt(trasero techo), ft(frontal techo), fb(frontal base) */
const cabin = (k, c, lowerW) => { const { ex } = k; const w = c.w ?? lowerW * .84;
  ex([[c.rb, c.yb], [c.rt, c.yt], [c.ft, c.yt], [c.fb, c.yb]], w, '#ffffff', .05);
  const i = .07; ex([[c.rb + .04 + (c.rt - c.rb) * .12, c.yb + .02], [c.rt + i * .5, c.yt - i], [c.ft - i * .5, c.yt - i], [c.fb - .04 - (c.fb - c.ft) * .1, c.yb + .02]], w + .06, '#18212a', .02); };

/* ---------- definiciones ---------- */
const MODELS = [];
const def = (o) => { MODELS.push(o); };
const lights = (L, hx, hy, tx, ty) => ({ hx, hy, hz: L / 2 + .06, tx, ty, tz: -L / 2 - .06 });

/* 0 turismo sedán (el modelo original) */
def({ id: 'sedan', name: 'Turismo', L: 4.28, W: 1.78, H: 1.48, wb: { zf: 1.32, zr: -1.32, r: .4, w: .28, track: 1.68 }, lights: lights(4.28, .62, .68, .65, .75),
  build(k) { const s = this; const { ex, bx } = k;
    ex([[-2.1, .36], [-2.14, .62], [-2.05, .92], [-1.4, .98], [1.0, .98], [1.75, .9], [2.1, .76], [2.14, .5], [2.1, .36]], 1.78, '#ffffff', .1);
    cabin(k, { rb: -1.5, rt: -.95, ft: .45, fb: 1.08, yb: .98, yt: 1.46, w: 1.5 }, 1.78);
    bx(0, 1.485, -.2, 1.42, .05, 1.35, '#ffffff');
    common(k, { ...s, wh: s.wb, mirZ: .95, mirY: 1.06, doorZ: [-.35, .65] }); } });

/* 1 hatchback compacto */
def({ id: 'hatch', name: 'Hatchback', L: 3.85, W: 1.72, H: 1.5, wb: { zf: 1.18, zr: -1.15, r: .36, w: .24, track: 1.62 }, lights: lights(3.85, .56, .7, .6, .86),
  build(k) { const s = this; const { ex, bx } = k;
    ex([[-1.92, .34], [-1.95, .7], [-1.88, .94], [-1.2, .98], [.9, .98], [1.55, .9], [1.9, .76], [1.94, .5], [1.9, .34]], 1.72, '#ffffff', .1);
    cabin(k, { rb: -1.9, rt: -1.62, ft: .35, fb: 1.0, yb: .98, yt: 1.5, w: 1.46 }, 1.72);
    bx(0, 1.14, -1.93, 1.2, .04, .1, '#ffffff'); /* alerón mínimo en la luneta */
    common(k, { ...s, wh: s.wb, mirZ: .8, mirY: 1.08, doorZ: [-.2, .6], bump: { y: .46, h: .2 } }); } });

/* 2 SUV alto con barras de techo */
def({ id: 'suv', name: 'SUV', L: 4.75, W: 1.92, H: 1.78, wb: { zf: 1.5, zr: -1.45, r: .47, w: .3, track: 1.82 }, lights: lights(4.75, .68, .98, .7, 1.05),
  build(k) { const s = this; const { ex, bx } = k;
    ex([[-2.37, .52], [-2.4, .9], [-2.3, 1.22], [-1.6, 1.26], [1.2, 1.26], [2.0, 1.16], [2.32, 1.02], [2.37, .74], [2.34, .52]], 1.92, '#ffffff', .1);
    cabin(k, { rb: -2.22, rt: -2.1, ft: .7, fb: 1.36, yb: 1.26, yt: 1.74, w: 1.7 }, 1.92);
    for (const sx of [-1, 1]) bx(sx * .74, 1.78, -.7, .05, .05, 2.2, '#16181b'); bx(0, 1.77, -.2, 1.5, .04, .05, '#16181b'); bx(0, 1.77, -1.4, 1.5, .04, .05, '#16181b');
    bx(0, .46, 2.36, 1.5, .1, .14, '#7a7e86'); bx(0, .46, -2.36, 1.5, .1, .14, '#7a7e86'); /* protectores */
    for (const sx of [-1, 1]) for (const z of [1.5, -1.45]) bx(sx * .96, .66, z, .05, .08, 1.0, '#1c1e21'); /* pasarruedas de plástico */
    bx(0, 1.2, -2.42, .16, .5, .06, '#16181b'); /* rueda de recambio trasera */
    common(k, { ...s, wh: s.wb, mirZ: 1.05, mirY: 1.34, doorZ: [-.5, .6], doorY: .85, doorH: .5, bump: { y: .66, h: .26 }, grY: .98, grH: .26 }); } });

/* 3 pickup con caja de carga abierta */
def({ id: 'pickup', name: 'Pickup', L: 4.9, W: 1.95, H: 1.85, wb: { zf: 1.6, zr: -1.35, r: .45, w: .3, track: 1.84 }, lights: lights(5.0, .7, .95, .72, 1.1),
  build(k) { const s = this; const { ex, bx } = k;
    /* parte delantera + cabina */
    ex([[-.2, .45], [-.2, 1.2], [1.3, 1.2], [2.0, 1.12], [2.46, 1.0], [2.5, .7], [2.46, .45]], 1.95, '#ffffff', .1);
    cabin(k, { rb: -.2, rt: -.1, ft: .85, fb: 1.45, yb: 1.2, yt: 1.82, w: 1.72 }, 1.95);
    /* caja de carga: chasis, suelo, paredes, portón, pasos de rueda, barras */
    bx(0, .52, -1.3, 1.3, .16, 2.2, '#1c1e21');
    bx(0, .96, -1.3, 1.8, .1, 2.2, '#ffffff'); bx(0, 1.02, -1.3, 1.62, .04, 2.0, '#17191c');
    for (const sx of [-1, 1]) { bx(sx * .93, 1.2, -1.3, .1, .46, 2.2, '#ffffff'); bx(sx * .93, 1.45, -1.3, .14, .05, 2.22, '#2a2d31'); bx(sx * .72, 1.18, -1.25, .26, .24, .8, '#ffffff'); }
    bx(0, 1.22, -.3, 1.76, .5, .1, '#ffffff'); bx(0, 1.18, -2.36, 1.8, .46, .08, '#ffffff'); bx(0, 1.43, -2.36, 1.82, .05, .1, '#2a2d31');
    for (const z of [-.7, -1.3, -1.9]) bx(0, 1.05, z, 1.62, .03, .05, '#2d3034'); /* nervios del suelo */
    bx(0, .5, -2.38, .1, .1, .12, '#7a7e86'); /* enganche */
    bx(0, 1.5, -.36, 1.5, .05, .06, '#16181b'); /* barra tras la cabina */
    common(k, { ...s, wh: s.wb, mirZ: .9, mirY: 1.36, doorZ: [.1, .8], doorY: .9, doorH: .5, bump: { y: .62, h: .26 }, grY: .98, grH: .26, grW: 1.1 }); } });

/* 4 deportivo bajo (coupé) con alerón */
def({ id: 'coupe', name: 'Deportivo', L: 4.35, W: 1.9, H: 1.2, wb: { zf: 1.32, zr: -1.3, r: .37, w: .32, track: 1.8, big: true }, lights: lights(4.35, .64, .56, .66, .68),
  build(k) { const s = this; const { ex, bx } = k;
    ex([[-2.15, .3], [-2.18, .56], [-2.1, .74], [-1.2, .8], [.9, .78], [1.7, .64], [2.1, .56], [2.18, .42], [2.14, .3]], 1.9, '#ffffff', .1);
    cabin(k, { rb: -1.25, rt: -.55, ft: .2, fb: 1.0, yb: .78, yt: 1.18, w: 1.5 }, 1.9);
    /* alerón elevado */
    for (const sx of [-1, 1]) bx(sx * .6, .94, -1.92, .06, .24, .1, '#16181b'); bx(0, 1.06, -1.98, 1.7, .05, .34, '#ffffff'); for (const sx of [-1, 1]) bx(sx * .86, 1.08, -1.98, .04, .14, .38, '#ffffff');
    bx(0, .34, 2.16, 1.7, .08, .22, '#16181b'); bx(0, .32, -2.16, 1.5, .12, .16, '#16181b'); /* splitter y difusor */
    bx(0, .94, .75, .5, .03, .8, '#16181b'); /* toma de aire en el capó */
    for (const sx of [-1, 1]) bx(sx * .5, .38, -2.2, .12, .08, .08, '#8a8e96'); /* escapes */
    common(k, { ...s, wh: s.wb, mirZ: .78, mirY: .9, doorZ: [-.1, .5], doorY: .52, doorH: .26, bump: { y: .36, h: .16 }, grY: .5, grH: .12 }); } });

/* 5 furgoneta / monovolumen */
def({ id: 'van', name: 'Monovolumen', L: 4.7, W: 1.85, H: 1.78, wb: { zf: 1.45, zr: -1.42, r: .4, w: .27, track: 1.74 }, lights: lights(4.7, .62, .78, .66, 1.08),
  build(k) { const s = this; const { ex, bx } = k;
    ex([[-2.35, .38], [-2.38, .7], [-2.34, 1.12], [-1.6, 1.14], [1.3, 1.1], [2.0, .96], [2.3, .76], [2.35, .5], [2.32, .38]], 1.85, '#ffffff', .1);
    cabin(k, { rb: -2.3, rt: -2.2, ft: .9, fb: 1.7, yb: 1.12, yt: 1.76, w: 1.65 }, 1.85);
    for (const sx of [-1, 1]) { bx(sx * (.925), .9, -.65, .03, .8, .05, '#1a1c1f'); bx(sx * .93, 1.38, -1.0, .03, .5, 1.5, '#0e1318'); } /* puerta corredera/ventanas traseras */
    bx(0, 1.77, -.8, 1.5, .03, .05, '#16181b');
    common(k, { ...s, wh: s.wb, mirZ: 1.2, mirY: 1.2, doorZ: [.2, 1.0], doorY: .82, doorH: .5, bump: { y: .52, h: .24 } }); } });

/* 6 furgón de reparto */
def({ id: 'delivery', name: 'Furgon de reparto', L: 4.95, W: 2.0, H: 2.55, wb: { zf: 1.55, zr: -1.4, r: .4, w: .28, track: 1.86 }, lights: lights(5.0, .72, .8, .78, 1.0),
  build(k) { const s = this; const { ex, bx } = k;
    /* cabina con capó corto */
    ex([[.2, .46], [.2, 2.2], [1.05, 2.2], [1.7, 1.36], [2.42, 1.16], [2.5, .86], [2.46, .46]], 2.0, '#ffffff', .08);
    ex([[.55, 1.32], [.55, 2.0], [1.0, 2.04], [1.55, 1.36]], 2.04, '#18212a', .02);
    /* caja */
    bx(0, 1.48, -1.12, 2.0, 1.9, 2.66, '#ffffff'); bx(0, .52, -.6, 1.4, .2, 3.7, '#1c1e21');
    for (const sx of [-1, 1]) { bx(sx * 1.01, 1.5, -1.1, .02, 1.5, .03, '#b8bcc2'); bx(sx * 1.0, 1.0, -1.1, .02, .04, 2.6, '#9aa0a6'); }
    bx(0, 1.3, -2.46, 1.8, 1.7, .03, '#b8bcc2'); bx(0, 1.3, -2.47, .02, 1.7, .02, '#2a2d31'); /* puertas traseras */
    bx(0, 2.44, -1.12, 1.8, .06, 2.5, '#e6e8ea'); /* techo con relieve */
    common(k, { ...s, wh: s.wb, mirZ: 1.15, mirY: 1.5, doorZ: [.8], doorY: 1.0, doorH: .8, bump: { y: .52, h: .24 }, grY: .9, grH: .24 }); } });

/* 7 camión ligero con caja */
def({ id: 'truck', name: 'Camion ligero', L: 4.95, W: 2.0, H: 2.75, wb: { zf: 1.7, zr: -1.35, r: .42, w: .3, track: 1.9 }, lights: lights(5.0, .72, .75, .78, .95),
  build(k) { const s = this; const { ex, bx } = k;
    ex([[.9, .52], [.9, 2.0], [1.5, 2.0], [2.0, 1.4], [2.44, 1.2], [2.5, .86], [2.46, .52]], 2.0, '#ffffff', .08);
    ex([[1.0, 1.35], [1.0, 1.84], [1.45, 1.86], [1.9, 1.4]], 2.04, '#18212a', .02);
    bx(0, .6, -.1, 1.2, .24, 4.6, '#1c1e21'); /* largueros */
    bx(0, .86, -.85, 2.0, .1, 3.2, '#33363b'); /* plataforma */
    bx(0, 1.84, -.85, 2.0, 1.75, 3.1, '#e7e9ec'); bx(0, 2.7, -.85, 2.04, .06, 3.2, '#c8ccd2');
    for (let z = -2.2; z <= .5; z += .55) for (const sx of [-1, 1]) bx(sx * 1.02, 1.84, z, .03, 1.7, .05, '#9aa0a6'); /* nervios de la caja */
    bx(0, 1.8, -2.41, 1.9, 1.6, .03, '#aeb2b8');
    for (const sx of [-1, 1]) cyDual(k, sx * (s.wb.track / 2 - .0), s.wb.zr - .62, s.wb);
    common(k, { ...s, wh: { ...s.wb }, mirZ: 1.6, mirY: 1.5, doorZ: [1.4], doorY: 1.0, doorH: .7, bump: { y: .6, h: .26 }, grY: .92, grH: .24 }); } });
const cyDual = (k, x, z, w) => k.wheel(x, z, w.r, w.w, false); /* eje trasero gemelo */

/* ---------- construcción ---------- */
for (const d of MODELS) d.wb.track = +(d.W - d.wb.w - .04).toFixed(3);
const cache = [];
export const buildCarModel = (i) => { if (cache[i]) return cache[i]; const d = MODELS[i], k = kit(); d.build.call(d, k);
  const geo = mergeGeometries(k.parts, false); geo.computeBoundingBox(); geo.computeBoundingSphere();
  /* ruedas realmente construidas (para tests): ejes y radios */
  const ax = d.id === 'truck' ? [d.wb.zf, d.wb.zr, d.wb.zr - .62] : [d.wb.zf, d.wb.zr];
  cache[i] = { geo, id: d.id, name: d.name, L: d.L, W: d.W, H: d.H, lights: d.lights, wheel: { ...d.wb, axles: ax } }; return cache[i]; };
export const CAR_MODEL_COUNT = MODELS.length;
export const CAR_MODEL_IDS = MODELS.map((m) => m.id);
export const CAR_SPECS = MODELS.map((m) => ({ id: m.id, L: m.L, W: m.W, H: m.H, lights: m.lights }));

/* ---------- reparto determinista ---------- */
/* pesos (%) por modelo, en el orden de MODELS */
export const CAR_WEIGHTS = [38, 14, 19, 9, 7, 7, 3.5, 2.5];
export const hash32 = (a, b = 0, c = 0) => { let h = Math.imul((a | 0) + 1, 374761393) ^ Math.imul((b | 0) + 7, 668265263) ^ Math.imul((c | 0) + 13, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; };
/* modelo para un hash 32 bit (reparto por pesos acumulados) */
export const pickCarModel = (h) => { const u = (h >>> 0) / 4294967296 * 100; let a = 0; for (let i = 0; i < CAR_WEIGHTS.length; i++) { a += CAR_WEIGHTS[i]; if (u < a) return i; } return 0; };

/* paleta ampliada (14): 8 colores base + metalizados y flota/taxi */
export const CAR_PALETTE = ['#c9ccd2', '#1b1d22', '#8a1c1c', '#27406b', '#e6e6e2', '#3d3f44', '#2d5a3d', '#b78a2a',
  '#9ea6b2', '#a8541c', '#d9b21c', '#c8c13a', '#6a2a6e', '#1f7a8c'];
export const FLEET_COLORS = [4, 0, 10, 4, 3, 11]; /* blanco, plata, taxi amarillo, ... para furgones y camiones */
/* color determinista: c = color base de la simulación (0-7), h = hash del coche */
export const pickCarColor = (modelIdx, c, h) => { const id = MODELS[modelIdx].id; if (id === 'delivery' || id === 'truck') return FLEET_COLORS[(h >>> 7) % FLEET_COLORS.length]; if (((h >>> 3) & 3) === 0) return 8 + ((h >>> 9) % 6); return c % 8; };
