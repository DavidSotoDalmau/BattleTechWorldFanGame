/* Decorador de plantas: mobiliario, luces, interactivos, objetos y ocupantes (Pulido 64). PURO.
   Se registra en plan.js (setDecorator) al importar este módulo; la API pública está en index.js. */
import { setDecorator, planInterior as basePlan } from './plan.js';
import { furnishRoom, roomGridCheck } from './furniture.js';
import { buildInteractives, scatterItems, planLocks, planOccupants } from './actors.js';
import { stream } from '../rng.js';
import { sn, EPS } from './geom.js';

const FIXED = ['bed', 'bed_single', 'kitchen', 'toilet', 'basin', 'altar', 'throne', 'reception', 'barcounter', 'counter', 'lift', 'column', 'checkin'];
function decorate(plan, f, rng, world) {
  for (const r of f.rooms) furnishRoom(plan, f, r, rng, {});
  /* conectividad: si una estancia queda con pasos < 0,8 m, se retiran piezas (las últimas colocadas y no esenciales) hasta que se pueda cruzar */
  for (const r of f.rooms) {
    const items = () => f.furniture.filter((it) => it.room === r.id && it.solid);
    let guard = 0; while (!roomGridCheck(f, r, items()) && guard++ < 14) { const list = items(), rem = [...list].reverse().find((it) => !FIXED.includes(it.type)) || list[list.length - 1]; if (!rem) break; f.furniture.splice(f.furniture.indexOf(rem), 1); }
    if (!roomGridCheck(f, r, items())) f.failures.push('conectividad: ' + r.id + ' ' + r.kind);
  }
  buildInteractives(plan, f, rng); scatterItems(plan, f, rng); planOccupants(plan, f, rng);
  /* colisiones de mobiliario (AABB en ejes del edificio) */
  for (const it of f.furniture) if (it.solid) f.colliders.push({ x0: it.box.x0, x1: it.box.x1, z0: it.box.z0, z1: it.box.z1, y0: f.y, y1: f.y + Math.max(.4, it.h), kind: 'furn', id: it.id });
}
setDecorator(decorate);

/* planInterior con decoración: añade los candados y las llaves (planificación global de todas las plantas bajas) */
export function planInterior(world, b, opt = {}) {
  const plan = basePlan(world, b, opt); if (!plan.enterable) return plan;
  const rngL = stream(world.seed >>> 0, 'interior:' + b.id + ':locks'); planLocks(plan, rngL);
  /* los candados ya fijados deben quedar reflejados en las puertas (misma referencia) */
  return plan;
}
