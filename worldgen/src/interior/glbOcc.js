/* Pulido 87: ocupantes de interior con los modelos GLB riggeados de la multitud (VAT) en vez de la figura procedural.
   Mismo contrato que OccMesh: update(list, t, baseY) con {x,y,z,yaw,pose,def}. Un grupo de N "casillas" (items de buildCrowd) que se reparten por id de ocupante;
   el modelo de cada casilla es fijo (hash), asi que una persona conserva el suyo mientras la casilla no se recicle. Poses horneadas: sit, work, pray, sleep (poseBake.CLIPS_INT);
   de pie = fotograma 0 del ciclo de andar, andando = ciclo. Si no hay GLB (movil, builds sin __CROWD__) se queda la figura procedural. */
import * as THREE from 'three';
import { buildCrowd } from '../crowd.js';
import { CROWD_ASSETS } from '../crowdAssets.js';

/* Pulido 88: modelo preferido por oficio (el item de cada casilla ya tiene su modelo fijo: se elige la casilla libre cuyo modelo encaja) */
const PREF = { guardia: ['female-soldier', 'female-pilot'], soldado: ['female-soldier'], oficial: ['female-soldier', 'female-pilot'], armero: ['female-soldier', 'mechanic'], agente: ['female-soldier', 'business-woman'],
  obrero: ['mechanic', 'female-mechanic'], capataz: ['mechanic'], 'técnico': ['mechanic', 'female-mechanic'], oficinista: ['business-woman', 'man-base-character'], recepcionista: ['business-woman'], empleado: ['business-woman', 'man-base-character'],
  controlador: ['man-base-character', 'business-woman'], profesor: ['man-base-character', 'business-woman'], archivero: ['man-base-character'], camarero: ['man-in-t-shirt', 'woman-base-character'], dependiente: ['man-in-t-shirt', 'woman-base-character'],
  estudiante: ['teen-girl', 'man-in-t-shirt'], pasajero: ['hiker', 'jungle-explorer', 'guitarist'], visitante: ['hiker', 'guitarist', 'woman-base-character'], enfermero: ['woman-base-character', 'man-base-character'], cirujano: ['man-base-character'], 'huésped': ['hiker', 'woman-base-character', 'man-base-character'] };
const CLIP = { sit: 'sit', work: 'work', pray: 'pray', sleep: 'sleep' };
export const hasGlbPeople = () => Object.keys(CROWD_ASSETS).length > 0;
export class GlbOcc {
  constructor(max = 48) { this.max = max; this.group = new THREE.Group(); this.group.name = 'ocupantes-glb'; this.items = []; this.slot = new Map(); this.crowd = null; this.ready = false; this.dead = false; }
  /* faction: pesos de modelos; devuelve this (ready=true) o null si no hay modelos */
  async build(faction, assets = CROWD_ASSETS) {
    for (let i = 0; i < this.max; i++) this.items.push({ x: 0, z: 0, hd: 0, yo: 0, dy: 0, mode: 'wait', sp: 1.3, hide: true, hsc: 1 });
    const V = { world: { terrain: { heightAt: () => 0 } } }; /* la cota ya es local al interior: y = yo */
    this.crowd = await buildCrowd(V, this.items, this.group, assets, faction, { interior: true, alive: () => !this.dead });
    this.ready = !!this.crowd && !this.dead; return this.ready ? this : null;
  }
  update(list, t, baseY = 0, dt = 1 / 60) {
    if (!this.ready) return 0; const live = new Set(); let n = 0;
    for (const o of list) { if (!o.active) continue; const id = o.def.id; let s = this.slot.get(id);
      if (s === undefined) { const used = new Set(this.slot.values()), pf = PREF[o.def.role]; if (pf) for (let i = 0; i < this.max; i++) if (!used.has(i) && pf.includes(this.items[i].gm)) { s = i; break; } if (s === undefined) for (let i = 0; i < this.max; i++) if (!used.has(i)) { s = i; break; } if (s === undefined) continue; this.slot.set(id, s); }
      live.add(id); const it = this.items[s], P = o.pose, cl = CLIP[P]; it.hide = false; it.x = o.x; it.z = o.z; it.hd = o.yaw; it.hsc = o.def.scale || 1; it.dy = 0;
      it.yo = o.y + baseY - (P === 'sleep' ? .06 : 0); it.clip = cl || null; it.ct = 0; it.mode = P === 'walk' ? 'walk' : 'wait'; it.sp = 1.3; n++; }
    for (const [id, s] of this.slot) if (!live.has(id)) { this.items[s].hide = true; this.slot.delete(id); }
    this.crowd.update(dt); return n; }
  dispose() { this.dead = true; if (this.crowd) for (const k in this.crowd.ims) { const m = this.crowd.ims[k].im; m.material.dispose(); m.customDepthMaterial?.dispose(); m.dispose?.(); } this.group.removeFromParent(); }
}
