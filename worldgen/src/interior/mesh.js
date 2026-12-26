/* Malla del interior (Pulido 64). THREE. Una planta = 3 mallas fusionadas (plain, metal, emis) con color por vértice y rangos por estancia
   (para apagar/encender luces recoloreando), más puertas instanciadas. Las mallas se construyen por planta bajo demanda y se liberan con dispose(). */
import * as THREE from 'three';
import { CAT } from './catalog.js';
import { roleColor } from './style.js';
import { floorOf } from './program.js';
import { hashStr } from './geom.js';

const col = new THREE.Color();
const hex = (h, sh = 1) => { col.set(h); return [col.r * sh, col.g * sh, col.b * sh]; };
const METAL = new Set(['metal', 'gold']);

class Batch {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.ranges = new Map(); this.cur = null; this.curStart = 0; }
  begin(room) { this.cur = room; this.curStart = this.pos.length / 3; }
  end() { if (this.cur === null) return; const n = this.pos.length / 3 - this.curStart; if (n > 0) { (this.ranges.get(this.cur) || this.ranges.set(this.cur, []).get(this.cur)).push([this.curStart, n]); } this.cur = null; }
  tri(a, b, c, n, rgb) { for (const v of [a, b, c]) { this.pos.push(v[0], v[1], v[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(rgb[0], rgb[1], rgb[2]); } }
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
  cyl(cx, y0, cz, d, h, rgb, seg = 8) { const r = d / 2; for (let i = 0; i < seg; i++) { const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, p0 = [cx + Math.cos(a0) * r, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, cz + Math.sin(a1) * r], nm = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
      this.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]], nm, rgb); this.tri([cx, y0 + h, cz], [p0[0], y0 + h, p0[1]], [p1[0], y0 + h, p1[1]], [0, 1, 0], rgb); } }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3)); const cs = new Float32Array(this.col); g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); g.userData.base = cs.slice(); return g; }
}

export function makeMaterials(opt = {}) {
  const S = opt.mobile ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, extra = opt.mobile ? {} : { roughness: .85 };
  return { plain: new S({ vertexColors: true, ...extra }), metal: new S({ vertexColors: true, ...(opt.mobile ? {} : { roughness: .4, metalness: .6 }) }), emis: new THREE.MeshBasicMaterial({ vertexColors: true }) };
}

/* ---- suelos por tipo de material ---- */
function floorQuads(B, r, y, style, kindFloor, rng01) {
  const q = r.rect, W = q.x1 - q.x0, D = q.z1 - q.z0, big = Math.max(1, Math.sqrt(W * D / 300)), base = floorOf(r.kind), fm = base || kindFloor;
  const palette = { wood: [roleColor(style, 'floor'), roleColor(style, 'floor', .88)], plank: [roleColor(style, 'floor', 1.05), roleColor(style, 'floor', .85)], tile: ['#bdbab0', '#a9a69c'], carpet: [roleColor(style, 'fabric2', .55), roleColor(style, 'fabric2', .5)], tatami: [roleColor(style, 'floor'), roleColor(style, 'floor', .9)], stone: [roleColor(style, 'floor2'), roleColor(style, 'floor2', .88)], concrete: ['#8d8a82', '#827f78'], gravel: ['#9a9486', '#8a8478'], dirt: ['#6a5a42', '#5e4f3a'], dark: ['#1d1b24', '#26222e'], metal: ['#6f757a', '#656b70'] }[fm] || ['#999', '#888'];
  const A = hex(palette[0]), Bc = hex(palette[1]), cell = fm === 'tatami' ? .9 : Math.min(4, (fm === 'concrete' || fm === 'stone' || fm === 'metal' ? 2 : 1) * big);
  const nx = Math.max(1, Math.round(W / (fm === 'tatami' ? 1.8 : cell))), nz = Math.max(1, Math.round(D / cell));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = q.x0 + W * i / nx, x1 = q.x0 + W * (i + 1) / nx, z0 = q.z0 + D * j / nz, z1 = q.z0 + D * (j + 1) / nz, v = fm === 'tatami' ? ((i + j) % 2 ? .92 : 1) * (1) : 1, c = ((i + j) & 1 ? A : Bc).map((k) => k * v);
    B.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], c); }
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
    /* rodapié */ { const tc = rgbRole('trim', .9); for (const sgn of [-1, 1]) { let b0 = w.a0; for (const o of ops.filter((q) => q.type !== 'window')) { sk(P, w, b0, o.a0, sgn, h, y0, tc); b0 = o.a1; } sk(P, w, b0, w.a1, sgn, h, y0, tc); } }
    P.end();
    /* marcos de ventana y puertas */
    if (!lite) for (const o of ops) { P.begin(r ? r.id : null); const tc = rgbRole('trim'); if (o.type === 'window') { const mid = (o.a0 + o.a1) / 2, ym = y0 + (o.y0 + o.y1) / 2, ww = o.a1 - o.a0;
        const win = f.windows.find((q) => q.id === o.ref), kind = win ? win.kind : 'plain';
        if (w.ax === 'x') { P.box(w.c - h - .02, y0 + o.y0 - .05, o.a0 - .03, w.c + h + .02, y0 + o.y0 + .02, o.a1 + .03, tc); P.box(w.c - .02, ym - .02, o.a0, w.c + .02, ym + .02, o.a1, tc); if (kind !== 'arch') P.box(w.c - .02, y0 + o.y0, mid - .02, w.c + .02, y0 + o.y1, mid + .02, tc); if (kind === 'lattice' || kind === 'shoji') for (let i = 1; i < 4; i++) P.box(w.c - .015, y0 + o.y0, o.a0 + ww * i / 4 - .01, w.c + .015, y0 + o.y1, o.a0 + ww * i / 4 + .01, tc); }
        else { P.box(o.a0 - .03, y0 + o.y0 - .05, w.c - h - .02, o.a1 + .03, y0 + o.y0 + .02, w.c + h + .02, tc); P.box(o.a0, ym - .02, w.c - .02, o.a1, ym + .02, w.c + .02, tc); if (kind !== 'arch') P.box(mid - .02, y0 + o.y0, w.c - .02, mid + .02, y0 + o.y1, w.c + .02, tc); if (kind === 'lattice' || kind === 'shoji') for (let i = 1; i < 4; i++) P.box(o.a0 + ww * i / 4 - .01, y0 + o.y0, w.c - .015, o.a0 + ww * i / 4 + .01, y0 + o.y1, w.c + .015, tc); } }
      else { /* jambas de puerta/arco */ const j = .07; if (w.ax === 'x') { P.box(w.c - h - .02, y0, o.a0 - j, w.c + h + .02, y0 + o.y1, o.a0, tc); P.box(w.c - h - .02, y0, o.a1, w.c + h + .02, y0 + o.y1, o.a1 + j, tc); P.box(w.c - h - .02, y0 + o.y1, o.a0 - j, w.c + h + .02, y0 + o.y1 + .08, o.a1 + j, tc); } else { P.box(o.a0 - j, y0, w.c - h - .02, o.a0, y0 + o.y1, w.c + h + .02, tc); P.box(o.a1, y0, w.c - h - .02, o.a1 + j, y0 + o.y1, w.c + h + .02, tc); P.box(o.a0 - j, y0 + o.y1, w.c - h - .02, o.a1 + j, y0 + o.y1 + .08, w.c + h + .02, tc); } }
      P.end(); }
  }
  /* escaleras */
  for (const s of f.stairs) if (!top) stairMesh(P, M, s, y0, fh, rgbRole('stone', .95), rgbRole('metal'));
  else if (s.rail) { M.begin(s.cr.room); const q = s.rail, c = rgbRole('metal'); M.box(q.x0, y0, q.z0, q.x1, y0 + 1.0, q.z1, c); M.end(); }
  /* mobiliario */
  for (const it of f.furniture) {
    const o = CAT[it.type](st), bt = it.wall ? y0 + (it.wallH || 1.2) : it.ceil ? y0 + fh : it.flat ? y0 + .01 : y0; P.begin(it.room); M.begin(it.room); E.begin(it.room);
    const cs = Math.cos(it.yaw), sn = Math.sin(it.yaw);
    for (const [t, x, y, z, sx, sy, sz, role, kk] of o.P) { const wx = it.x + x * cs + z * sn, wz = it.z - x * sn + z * cs, tgt = t === 'e' ? E : METAL.has(role) ? M : P, rgb = hex(roleColor(st, role), kk || 1);
      if (t === 'c') tgt.cyl(wx, bt + y, wz, sx, sy, rgb, lite ? 6 : 8); else tgt.boxR(wx, bt + y, wz, sx, sy, sz, it.yaw, rgb); }
    P.end(); M.end(); E.end(); }
  /* luces de techo */
  for (const l of f.lights) { E.begin(l.room); const lc = hex(roleColor(st, 'lamp')); E.box(l.x - .25, l.y - .04, l.z - .25, l.x + .25, l.y + .04, l.z + .25, lc); E.end(); }
  /* objetos recogibles (llaves en el suelo) */
  for (const it of f.items) { if (it.taken) continue; M.begin(it.room); M.box(it.x - .08, it.y + .02, it.z - .04, it.x + .08, it.y + .06, it.z + .04, hex('#d9b24a')); M.end(); }
  const grp = new THREE.Group(); grp.name = 'storey' + k; const parts = {};
  for (const [name, B] of Object.entries(batches)) { if (!B.pos.length) continue; const g = B.geometry(), m = new THREE.Mesh(g, mats[name]); m.frustumCulled = false; m.userData.ranges = B.ranges; m.userData.name = name; m.castShadow = false; m.receiveShadow = false; grp.add(m); parts[name] = m; }
  let tris = 0; for (const m of grp.children) tris += m.geometry.attributes.position.count / 3;
  return { k, group: grp, parts, tris, draws: grp.children.length, dispose() { for (const m of grp.children) m.geometry.dispose(); } };
}
function sk(P, w, a0, a1, sgn, h, y0, c) { if (a1 - a0 < .05) return; const o = h + .02 * sgn, t = .02; if (w.ax === 'x') P.box(sgn > 0 ? w.c + h : w.c - h - t, y0, a0, sgn > 0 ? w.c + h + t : w.c - h, y0 + .1, a1, c); else P.box(a0, y0, sgn > 0 ? w.c + h : w.c - h - t, a1, y0 + .1, sgn > 0 ? w.c + h + t : w.c - h, c); void o; }

function stairMesh(P, M, s, y0, fh, stone, metal) {
  const { cr, d, a, O, P: Pt, vA, fw, cd } = s, n = cd.n, tr = cd.tread, ri = fh / 2 / n; P.begin(cr.room);
  const vx = (u, v) => Pt(u, v);
  const step = (u0, u1, v0, v1, yTop, yBase) => { const p = vx(u0, v0), q = vx(u1, v1); P.box(Math.min(p[0], q[0]), yBase, Math.min(p[1], q[1]), Math.max(p[0], q[0]), yTop, Math.max(p[1], q[1]), stone); };
  for (let i = 0; i < n; i++) { step(s.uA[0], s.uA[1], i * tr, (i + 1) * tr, y0 + ri * (i + 1), y0 + ri * i); step(s.uB[0], s.uB[1], i * tr, (i + 1) * tr, y0 + fh - ri * i, y0 + fh - ri * (i + 1)); }
  /* descansillo (losa) y pasamanos entre tramos */
  step(s.uA[0] - .07, s.uB[1] + .07, s.landV[0], s.landV[1], y0 + fh / 2, y0 + fh / 2 - .2); P.end();
  M.begin(cr.room); const u0 = s.uA[1] + .01, u1 = s.uB[0] - .01, p = vx(u0, 0), q = vx(u1, vA); M.box(Math.min(p[0], q[0]), y0 + .9, Math.min(p[1], q[1]), Math.max(p[0], q[0]), y0 + .96, Math.max(p[1], q[1]), metal); M.end();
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

/* ===================================================================== ocupantes instanciados */
export class OccMesh {
  constructor(max = 40) { this.max = max; const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); this.parts = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'].map((n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), max); m.count = 0; m.frustumCulled = false; m.name = n; return m; }); this.geo = g; this.group = new THREE.Group(); for (const p of this.parts) this.group.add(p); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); }
  update(list, t, baseY = 0) {
    const m4 = this._m, q = this._q, e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(); let n = 0;
    const part = (i, name, x, y, z, sx, sy, sz, rx, o, color) => { const mm = this.parts[i]; e.set(rx, 0, 0); const ql = new THREE.Quaternion().setFromEuler(e); const root = new THREE.Matrix4().compose(v.set(o.x, o.y + baseY, o.z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw), sc.set(o.def.scale, o.def.scale, o.def.scale)); const loc = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), ql, new THREE.Vector3(sx, sy, sz)); m4.multiplyMatrices(root, loc); mm.setMatrixAt(n, m4); mm.setColorAt(n, c.set(color)); void name; };
    for (const o of list) { if (!o.active || n >= this.max) continue; const P = o.pose, w = P === 'walk' ? Math.sin(t * 6 + n) * .6 : 0, d = o.def; let ry = 0;
      if (P === 'sleep') { /* tumbado: se gira todo el cuerpo */ const tilt = new THREE.Matrix4().makeRotationX(-Math.PI / 2); void tilt; }
      const sit = P === 'sit' || P === 'work', kneel = P === 'pray', ly = sit ? .45 : kneel ? .25 : 0, legH = sit ? .45 : kneel ? .3 : .85;
      const oo = P === 'sleep' ? { ...o, yaw: o.yaw } : o;
      if (P === 'sleep') { /* representación simplificada: cuerpo horizontal */ const L = (i, x, y, z, sx, sy, sz, color) => part(i, '', x, y, z, sx, sy, sz, 0, oo, color); L(0, 0, .0, -.78, .2, .22, .2, d.skin); L(1, 0, 0, -.2, .46, .24, .6, d.shirt); L(2, -.3, 0, -.15, .12, .14, .55, d.shirt); L(3, .3, 0, -.15, .12, .14, .55, d.shirt); L(4, -.1, 0, .55, .15, .18, .7, d.pants); L(5, .1, 0, .55, .15, .18, .7, d.pants); }
      else { part(0, 'h', 0, ly + legH + .62 + (kneel ? 0 : 0), 0, .2, .24, .2, 0, o, d.skin); part(1, 't', 0, ly + legH, 0, .46, .62, .26, 0, o, d.shirt);
        part(2, 'al', -.3, ly + legH + .1, 0, .12, .56, .14, sit ? -1.1 : w, o, d.shirt); part(3, 'ar', .3, ly + legH + .1, 0, .12, .56, .14, sit ? -1.1 : -w, o, d.shirt);
        if (sit) { part(4, 'll', -.1, ly, .02, .15, .14, .42, 0, o, d.pants); part(5, 'lr', .1, ly, .02, .15, .14, .42, 0, o, d.pants); } else { part(4, 'll', -.1, ly, 0, .15, legH, .2, w * .8, o, d.pants); part(5, 'lr', .1, ly, 0, .15, legH, .2, -w * .8, o, d.pants); } }
      n++; void ry; }
    for (const p of this.parts) { p.count = n; p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; } return n; }
  dispose() { for (const p of this.parts) { p.material.dispose(); p.dispose?.(); } this.geo.dispose(); }
}
