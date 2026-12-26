/* Pulido 73: edificios destruibles dentro del trozo jugable.
   La malla de la ciudad esta fundida por chunks; cada vertice de edificio lleva el atributo 'bid' (hash del indice del edificio, PC). Al caer la vida de un edificio se localizan sus vertices
   (bid + dentro de su huella) y se animan en CPU: las plantas altas se aplastan contra la base, con ladeo y sacudida, y queda una losa de escombros. Sin cambiar la ciudad antes de tocarla. */
import * as THREE from 'three';
import { rayObb, insideObb, buildingHp, blastDamage, rayTerrain, collapseLevel, smooth } from './combat.js';

export const bidOf = (index) => (Math.imul(index + 1, 2654435761) >>> 8) % 9973; /* igual que viewer.js (tagB) */
const hash = (i) => { let h = Math.imul(i + 1, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export class Destruct {
  constructor(viewer, fx, { cx, cz, half }) {
    this.v = viewer; this.fx = fx; this.cx = cx; this.cz = cz; this.half = half; this.entries = []; this.falling = []; this.destroyed = 0; this.rubble = new THREE.Group(); viewer.scene.add(this.rubble);
    const w = viewer.world; w.buildings.forEach((b, i) => { if (Math.abs(b.position.x - cx) > half + 10 || Math.abs(b.position.z - cz) > half + 10) return; if (b.tactical && b.tactical.traversable) return; if (b.dimensions.height < 4) return; if (b.landmark && b.archetype === 'imperial_palace') return;
      const hp = buildingHp(b); this.entries.push({ b, i, bid: bidOf(i), hp, max: hp, state: 'ok', smokeT: Math.random() }); });
    this.total = this.entries.length;
  }
  /* mas cercano en un rayo (edificios + terreno). Devuelve {t, entry|null, point} o null */
  raycast(o, d, maxT = 700) {
    let bt = maxT, be = null; for (const e of this.entries) { if (e.state !== 'ok') continue; const b = e.b, dx = b.position.x - o.x, dz = b.position.z - o.z, R = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + 2; /* descarte rapido: distancia del centro al rayo (horizontal) */
      const along = dx * d.x + dz * d.z, perp = Math.abs(dx * d.z - dz * d.x) / (Math.hypot(d.x, d.z) || 1); if (Math.hypot(d.x, d.z) > 1e-3 && (perp > R + 1 || along < -R)) continue;
      const t = rayObb(o, d, b, bt); if (t !== null && t < bt) { bt = t; be = e; } }
    const g = this.v.world.terrain.heightAt, tt = rayTerrain(g, o, d, bt); if (tt !== null && tt < bt) { bt = tt; be = null; } else if (!be && tt === null && bt >= maxT) return null;
    return { t: bt, entry: be, point: { x: o.x + d.x * bt, y: o.y + d.y * bt, z: o.z + d.z * bt } };
  }
  /* edificio que contiene el punto (para los misiles) */
  at(p) { const g = this.v.grid; for (const e of this.entries) { if (e.state !== 'ok') continue; if (Math.abs(p.x - e.b.position.x) > 90) continue; if (insideObb(p, e.b, .3)) return e; } return null; }
  damage(e, amount, point) {
    if (!e || e.state !== 'ok') return; e.hp -= amount; if (point && amount > 8 && Math.random() < .5) this.fx.spark(point.x, point.y, point.z, 2);
    if (e.hp <= 0) this.collapse(e);
  }
  splash(x, y, z, R, dmg) { const p = { x, y, z }; for (const e of this.entries) { if (e.state !== 'ok') continue; const d = blastDamage(p, e.b, R, dmg); if (d > 1) this.damage(e, d, null); } }
  ratio(e) { return Math.max(0, e.hp / e.max); }
  /* localiza los vertices del edificio en todas las mallas de la escena */
  gather(e) {
    const b = e.b, out = [], c = Math.cos(b.rotation), s = Math.sin(b.rotation), W = b.dimensions.width / 2 + 1.6, D = b.dimensions.depth / 2 + 1.6, tmp = new THREE.Vector3(); let minY = 1e9;
    this.v.scene.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; const g = m.geometry, bid = g && g.attributes && g.attributes.bid, pos = g && g.attributes.position; if (!bid || !pos) return; const idx = [], bi = bid.array, pa = pos.array; m.updateMatrixWorld();
      const ident = m.matrixWorld.elements[12] === 0 && m.matrixWorld.elements[13] === 0 && m.matrixWorld.elements[14] === 0 && m.matrixWorld.elements[0] === 1 && m.matrixWorld.elements[5] === 1;
      for (let k = 0; k < bi.length; k++) { if (bi[k] !== e.bid) continue; tmp.set(pa[k * 3], pa[k * 3 + 1], pa[k * 3 + 2]); if (!ident) tmp.applyMatrix4(m.matrixWorld); const dx = tmp.x - b.position.x, dz = tmp.z - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) <= W && Math.abs(lz) <= D) { idx.push(k); if (tmp.y < minY) minY = tmp.y; } }
      if (idx.length) { const I = Int32Array.from(idx), orig = new Float32Array(I.length * 3); for (let q = 0; q < I.length; q++) { orig[q * 3] = pa[I[q] * 3]; orig[q * 3 + 1] = pa[I[q] * 3 + 1]; orig[q * 3 + 2] = pa[I[q] * 3 + 2]; } out.push({ geo: g, pos, I, orig, mesh: m }); } });
    e.parts = out; e.base = Number.isFinite(minY) && Math.abs(minY - b.position.y) < 3 ? b.position.y : (Number.isFinite(minY) ? minY : b.position.y);
  }
  collapse(e) {
    if (e.state !== 'ok') return; e.state = 'falling'; e.t = 0; e.hp = 0; this.destroyed++; this.gather(e); const b = e.b, H = b.dimensions.height; e.dur = 2.4 + Math.min(3, H * .045); e.lean = [(Math.random() - .5) * .5, (Math.random() - .5) * .5]; e.seed = e.i * 31 + 7;
    this.removeCollider(b); this.falling.push(e); const y0 = e.base; this.fx.dust(b.position.x, y0, b.position.z, b.dimensions.width, b.dimensions.depth, H); this.fx.explode(b.position.x, y0 + H * .5, b.position.z, Math.min(3, .8 + H / 40));
  }
  removeCollider(b) { const g = this.v.grid; if (!g) return; for (const [k, l] of g) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } }
  /* aplica el estado de colapso t (0..1) a los vertices del edificio */
  apply(e, t) {
    const b = e.b, H = b.dimensions.height, L = collapseLevel(H, t), ease = smooth(t), base = e.base, sh = Math.sin(t * 38) * (1 - t) * Math.min(1, t * 6) * .45;
    for (const p of e.parts) { const a = p.pos.array, I = p.I, o = p.orig; let lo = 1e9, hi = -1;
      for (let q = 0; q < I.length; q++) { const k = I[q], x = o[q * 3], y = o[q * 3 + 1], z = o[q * 3 + 2], rel = Math.max(0, y - base), over = rel > L ? (rel - L) * .05 : 0, ny = rel > L ? L + over : rel, hv = Math.min(1, rel / H), r1 = hash(k * 3 + e.seed) - .5, r2 = hash(k * 5 + e.seed) - .5;
        a[k * 3] = x + e.lean[0] * rel * ease * .5 + r1 * 4 * ease * hv + sh * (1 + r2); a[k * 3 + 1] = base + ny + (y < base ? y - base : 0); a[k * 3 + 2] = z + e.lean[1] * rel * ease * .5 + r2 * 4 * ease * hv - sh * (1 + r1); if (k < lo) lo = k; if (k > hi) hi = k; }
      if (p.pos.clearUpdateRanges && p.pos.addUpdateRange) { p.pos.clearUpdateRanges(); p.pos.addUpdateRange(lo * 3, (hi - lo + 1) * 3); } p.pos.needsUpdate = true; }
  }
  finish(e) {
    e.state = 'rubble'; const b = e.b, y0 = e.base, c = Math.cos(b.rotation), s = Math.sin(b.rotation), n = Math.min(60, Math.round(b.dimensions.width * b.dimensions.depth / 14) + 12);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#8a8378', roughness: 1 }), n), o = new THREE.Object3D(), col = new THREE.Color(); im.castShadow = true; im.receiveShadow = true;
    for (let i = 0; i < n; i++) { const lx = (Math.random() - .5) * (b.dimensions.width + 2), lz = (Math.random() - .5) * (b.dimensions.depth + 2), sz = .7 + Math.random() * 2.6; o.position.set(b.position.x + lx * c + lz * s, y0 + sz * .3 + Math.random() * 1.2, b.position.z - lx * s + lz * c); o.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); o.scale.set(sz * (.7 + Math.random()), sz * (.5 + Math.random() * .6), sz * (.7 + Math.random())); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const g = .32 + Math.random() * .25; col.setRGB(g, g * .96, g * .9); im.setColorAt(i, col); }
    this.rubble.add(im); e.smoke = 14 + Math.random() * 8; e.rb = im;
  }
  update(dt) {
    for (let i = this.falling.length - 1; i >= 0; i--) { const e = this.falling[i]; e.t += dt / e.dur; if (e.t >= 1) { this.apply(e, 1); this.finish(e); this.falling.splice(i, 1); this.smolder = (this.smolder || []).concat(e); continue; } this.apply(e, e.t);
      if (Math.random() < dt * 14) { const b = e.b, ang = Math.random() * 6.28; this.fx.debris(b.position.x + Math.cos(ang) * b.dimensions.width * .5, e.base + collapseLevel(b.dimensions.height, e.t), b.position.z + Math.sin(ang) * b.dimensions.depth * .5, 2, 10, 4, 1.1); } }
    /* humo de los edificios dañados y de las ruinas */
    for (const e of this.entries) { if (e.state === 'ok' && e.hp < e.max * .7) { e.smokeT -= dt * (e.hp < e.max * .35 ? 5 : 2); if (e.smokeT <= 0) { e.smokeT = 1; const b = e.b; this.fx.smokeAt(b.position.x + (Math.random() - .5) * b.dimensions.width * .6, b.position.y + b.dimensions.height + .5, b.position.z + (Math.random() - .5) * b.dimensions.depth * .6, 1.3, 6); if (e.hp < e.max * .35) this.fx.spark(b.position.x, b.position.y + b.dimensions.height, b.position.z, 1, 2); } }
      else if (e.state === 'rubble' && e.smoke > 0) { e.smoke -= dt; e.smokeT -= dt * 2; if (e.smokeT <= 0) { e.smokeT = 1; this.fx.smokeAt(e.b.position.x + (Math.random() - .5) * e.b.dimensions.width * .6, e.base + 2, e.b.position.z + (Math.random() - .5) * e.b.dimensions.depth * .6, 1.6, 8); } } }
  }
}
