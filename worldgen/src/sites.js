/* Pulido 74: EMPLAZAMIENTOS para el juego antiguo (modulo PURO, sin three ni DOM; no consume RNG del mundo ni lo modifica).
   El juego pide marcas (lugares de interes `poi`/`lm`, trabajos locales `job`, encargos de habilidad `enc` y su lugar `esite`)
   y esta capa las asigna de forma determinista (hash del id + semilla) a edificios con puerta real, locales de ocio y parques del mundo.
   Cada emplazamiento devuelve: { kind, id, buildingId, enter, x, y, z (punto de la marca, en la acera frente a la puerta), door:{x,z,nx,nz,side} }.
   `enter` = el edificio se puede recorrer por dentro (motor de interiores, Pulido 64). */
import { isEnterable } from './interior/archetypes.js';
import { doorOf } from './interior/plan.js';
import { shopUnits } from './interior/units.js';

/* ---------- tablas de preferencia (arquetipos de edificio, tipos de local, tipos de distrito) ---------- */
const TOWER = ['corp_tower', 'glass_tower', 'corp_complex', 'cn_tower_block', 'cn_admin_mega', 'fut_apartment', 'jp_ministry', 'baroque_block'];
const CIVIC = ['neoclassical', 'euro_historic', 'baroque_block', 'imperial_hall', 'jp_ministry', 'renaissance', 'domed_hall', 'cn_courtyard', 'gothic', 'euro_block', 'parliament_hall'];
const INDUS = ['factory', 'warehouse', 'smokestack', 'rail_siding', 'hangar'];
const MIL = ['bunker', 'mountain_fortress', 'military_hq', 'military_barracks', 'hangar'];
const PORT = ['terminal', 'hangar', 'landing_pad', 'warehouse'];
const SHOP = ['shop_row', 'arcade_row', 'euro_historic', 'terrace_house'];
const MEDIC = ['modern_residential', 'fut_apartment', 'euro_block', 'neoclassical', 'cn_courtyard'];
/* poi: tipos de local (world.venues) | arquetipos | distritos preferidos. `park` usa world.parks. */
export const POI_RULES = {
  cafe: { venues: ['cafe', 'teahouse', 'arcade_cafe', 'restaurant'], arch: SHOP },
  mercado: { arch: ['civic_plaza', 'ceremonial_square', ...SHOP], dist: ['commercial'] },
  chatar: { arch: ['neoclassical', 'euro_historic', 'warehouse', ...SHOP] },
  armeria: { arch: [...SHOP, 'bunker'], dist: ['commercial', 'military'] },
  clinica: { arch: MEDIC, dist: ['residential', 'government'] },
  taberna: { venues: ['tavern', 'pub', 'izakaya', 'biergarten'], arch: SHOP },
  bar: { venues: ['pub', 'izakaya', 'tavern'], arch: SHOP },
  disco: { venues: ['club'], arch: [...SHOP, 'warehouse'] },
  casino: { venues: ['hotel', 'cinema', 'club'], arch: ['neoclassical', 'baroque_block', 'cn_courtyard', 'fut_apartment'] },
  callejon: { arch: ['warehouse', 'factory', 'euro_historic', 'jp_house'], dist: ['industrial'], back: true },
  hpg: { arch: [...TOWER, 'terminal'] },
  puerto: { arch: PORT, dist: ['spaceport'] },
  gym: { arch: [...MIL, 'hangar'], dist: ['military'] },
  parque: { park: true },
  arena: { arch: ['imperial_hall', 'civic_plaza', 'ceremonial_square', 'hangar'] },
};
/* hitos de capital (lm): cualquier edificio de hito de la facción; se escoge por id para que cada uno tenga el suyo */
const LM_ARCH = ['castle', 'cathedral', 'gothic', 'imperial_palace', 'jp_palace_compound', 'jp_castle', 'baroque_palace', 'parliament_hall', 'domed_hall', 'imperial_hall', 'temple', 'pagoda', 'cn_gate'];
/* encargos de habilidad: arquetipos donde se desarrolla (esite) */
export const ENC_RULES = {
  hack: { arch: TOWER }, subasta: { arch: ['neoclassical', 'euro_historic', 'baroque_block', 'imperial_hall', 'cn_courtyard', ...SHOP] }, sabot: { arch: INDUS },
  contra: { arch: PORT }, minas: { arch: ['factory', 'warehouse', 'smokestack', 'bunker'], farm: true }, desertor: { arch: MIL }, escolta: { arch: CIVIC },
  persec: { arch: SHOP, street: true }, rescate: { arch: ['mountain_fortress', 'bunker', 'hangar'] }, milicia: { arch: MIL }, torre: { arch: [...TOWER, 'terminal'] },
  orbita: { arch: PORT, dist: ['spaceport'] }, bestia: { arch: ['warehouse', 'bunker'], farm: true },
};
/* trabajos locales con lugar propio (los demas solo llevan cliente en la calle) */
export const JOB_RULES = { inf: { arch: TOWER }, sab: { arch: INDUS }, def: { arch: [...MIL, 'terminal'] }, crg: { arch: PORT }, hos: { arch: [...MIL, ...INDUS] } };

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const toWorld = (b, lx, lz) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation); return [b.position.x + lx * c + lz * s, b.position.z - lx * s + lz * c]; };

/* puerta principal en coordenadas de mundo + punto 2,4 m hacia fuera (la acera donde se coloca la marca) */
export function doorWorld(world, b) {
  const { side } = doorOf(world, b), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2, sg = side === 1 ? 1 : -1;
  const lx = side ? sg * hw : 0, lz = side ? 0 : hd, nx = side ? sg : 0, nz = side ? 0 : 1, out = 2.4;
  const [dx, dz] = toWorld(b, lx, lz), [ox, oz] = toWorld(b, lx + nx * out, lz + nz * out), c = Math.cos(b.rotation), s = Math.sin(b.rotation);
  return { side, x: dx, z: dz, ox, oz, nx: nx * c + nz * s, nz: -nx * s + nz * c };
}
export const insideBuilding = (b, x, z, m = 0) => { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), dx = x - b.position.x, dz = z - b.position.z; return Math.abs(dx * c - dz * s) <= b.dimensions.width / 2 + m && Math.abs(dx * s + dz * c) <= b.dimensions.depth / 2 + m; };

/* Asigna emplazamientos. req = { poi:[{id}], lm:[{id}], jobs:[{id,k}], encs:[{id,op}], esites:[{id,op}] } -> { sites, stats } */
export function planSites(world, req = {}, opt = {}) {
  const T = world.terrain, units = shopUnits(world), uById = new Map(units.map((u) => [u.id, u])), B = world.buildings.filter((b) => !b.farm && b.dimensions.height >= 3 && b.position && b.archetype !== 'shop_row' && isEnterable(b.archetype)).concat(units.filter((u) => u.archetype === 'shop_unit')), spawn = world.spawns.player;
  const archOf = (b) => (b.archetype === 'shop_unit' ? 'shop_row' : b.archetype);
  const dType = (b) => { const d = b.district; if (typeof d === 'number') return world.districts[d] && world.districts[d].type; const q = world.districts.find((e) => e.id === d); return q ? q.type : null; };
  const used = new Set(), marks = [], keep = (opt.keep || []).filter((m) => m && Number.isFinite(m.x)), MIN = opt.minGap || 7, seed = String(world.seed) + ':' + world.faction;
  const free = (x, z) => marks.every((m) => Math.hypot(m.x - x, m.z - z) >= MIN) && !world.buildings.some((q) => !q.farm && Math.abs(q.position.x - x) < 120 && Math.abs(q.position.z - z) < 120 && insideBuilding(q, x, z, .4));
  /* el centro de la fachada de un local cae sobre el muro: se busca a 2,6 m el punto libre de edificios (el mas alejado del edificio vecino) */
  const outsidePt = (x, z) => { const near = world.buildings.filter((q) => !q.farm && Math.abs(q.position.x - x) < 80 && Math.abs(q.position.z - z) < 80); let bp = null, bs = -1;
    for (let k = 0; k < 8; k++) { const ang = k * Math.PI / 4, px = x + Math.cos(ang) * 2.6, pz = z + Math.sin(ang) * 2.6; if (near.some((q) => insideBuilding(q, px, pz, .4))) continue; const sc = near.reduce((m, q) => Math.min(m, Math.hypot(q.position.x - px, q.position.z - pz) - Math.hypot(q.dimensions.width, q.dimensions.depth) / 2), 1e9); if (sc > bs) { bs = sc; bp = [px, pz]; } } return bp; };
  const inside = (x, z) => Math.abs(x) <= T.size / 2 - 4 && Math.abs(z) <= T.size / 2 - 4;
  const place = (kind, id, b, rule, extra = {}) => { /* escoge sitio y devuelve la marca */
    const dw = doorWorld(world, b); let x = dw.ox, z = dw.oz; if (rule && rule.back) { const bx = dw.ox - dw.nx * (b.dimensions.depth / 2 + 6), bz = dw.oz - dw.nz * (b.dimensions.depth / 2 + 6); if (inside(bx, bz) && free(bx, bz)) { x = bx; z = bz; } }
    if (!inside(x, z) || !free(x, z)) return null; used.add(b.id);
    const m = Object.assign({ kind, id, buildingId: b.id, enterId: b.id, archetype: archOf(b), enter: isEnterable(b.archetype), x, y: T.heightAt(x, z), z, door: { x: dw.x, z: dw.z, nx: dw.nx, nz: dw.nz, side: dw.side } }, extra); marks.push(m); return m; };
  const rank = (b, rule, key) => { const i = (rule.arch || []).indexOf(archOf(b)), dt = rule.dist ? (rule.dist.includes(dType(b)) ? 0 : 1) : 0, lm = b.landmark ? 0 : 1;
    return (i < 0 ? 100 : i * 2) + dt * 6 + lm * 0 + hash(seed + key + b.id) * 4 + Math.hypot(b.position.x - spawn.x, b.position.z - spawn.z) * .004; };
  const best = (rule, key, filt) => { const L = B.filter((b) => !used.has(b.id) && (!filt || filt(b))); const pref = L.filter((b) => (rule.arch || []).includes(archOf(b))); const pool = pref.length ? pref : L;
    return pool.map((b) => [rank(b, rule, key), b]).sort((a, c) => a[0] - c[0]).map((q) => q[1]); };
  const placeBest = (kind, id, rule, key, extra) => { for (const b of best(rule, key)) { const m = place(kind, id, b, rule, extra); if (m) return m; } return null; };
  /* sitios ya colocados en una llamada anterior: se conservan tal cual (las marcas nuevas se reparten alrededor) */
  for (const m of keep) { marks.push(m); if (m.buildingId) used.add(m.buildingId); if (m.enterId) used.add(m.enterId); if (m.venueId) used.add(m.venueId); if (m.parkId != null) used.add('park' + m.parkId); }
  const fresh0 = marks.length, missing = [];

  const has = (kind, id) => keep.some((m) => m.kind === kind && m.id === id);
  req = { poi: (req.poi || []).filter((q) => !has('poi', q.id)), lm: (req.lm || []).filter((q) => !has('lm', q.id)), esites: (req.esites || []).filter((q) => !has('esite', q.id)),
    jobs: req.jobs || [], encs: (req.encs || []).filter((q) => !has('enc', q.id)) };
  const jobsNew = req.jobs.filter((q) => !has('job', q.id)), jobSitesNew = req.jobs.filter((q) => !has('jobsite', q.id)); req.jobs = jobsNew; req.jobSites = jobSitesNew;
  /* 1) lugares de interes: primero un local de ocio del tipo pedido, si no un edificio de la tabla, si no un parque */
  for (const p of req.poi || []) {
    const rule = POI_RULES[p.id] || { arch: SHOP }; let m = null;
    if (rule.park && (world.parks || []).length) { const ps = world.parks.filter((q) => !used.has('park' + q.id)), q = ps.sort((a, c) => hash(seed + p.id + a.id) - hash(seed + p.id + c.id))[0]; if (q) { const x = q.x ?? q.cx, z = q.z ?? q.cz; if (Number.isFinite(x) && inside(x, z) && free(x, z)) { used.add('park' + q.id); m = { kind: 'poi', id: p.id, buildingId: null, enterId: null, archetype: 'park', enter: false, x, y: T.heightAt(x, z), z, door: null, parkId: q.id }; marks.push(m); } } }
    if (!m && rule.venues) { const vs = (world.venues || []).filter((v) => rule.venues.includes(v.type) && v.kind !== 'stall' && !used.has(v.id)).sort((a, c) => hash(seed + p.id + a.id) - hash(seed + p.id + c.id));
      for (const v of vs) { const vp = outsidePt(v.x, v.z); if (!vp || !inside(vp[0], vp[1]) || !free(vp[0], vp[1])) continue; const eid = v.kind === 'unit' && v.slot ? v.building + '#' + v.slot.side + '.' + v.slot.idx : v.building, hb = uById.get(eid) || world.buildings.find((q) => q.id === v.building); used.add(v.id); m = { kind: 'poi', id: p.id, buildingId: eid, enterId: eid, archetype: hb ? hb.archetype : 'venue', enter: !!hb && isEnterable(hb.archetype), x: vp[0], y: T.heightAt(vp[0], vp[1]), z: vp[1], door: hb ? (({ x, z, nx, nz, side }) => ({ x, z, nx, nz, side }))(doorWorld(world, hb)) : null, venueId: v.id, venueName: v.name }; marks.push(m); break; } }
    if (!m) m = placeBest('poi', p.id, rule, 'poi:' + p.id); if (!m) missing.push(p.id);
  }
  /* 2) hitos de capital: edificios de hito de la facción, uno por id */
  for (const l of req.lm || []) { const rule = { arch: LM_ARCH }; let m = null; for (const b of best(rule, 'lm:' + l.id, (q) => q.landmark || LM_ARCH.includes(q.archetype))) { m = place('lm', l.id, b, rule); if (m) break; } if (!m) m = placeBest('lm', l.id, rule, 'lm:' + l.id); if (!m) missing.push(l.id); }
  /* 3) lugares de encargo y de trabajos con lugar propio (esite / site) */
  for (const e of req.esites || []) { const m = placeBest('esite', e.id, ENC_RULES[e.op] || { arch: INDUS }, 'es:' + e.id, { op: e.op }); if (!m) missing.push(e.id); }
  for (const j of req.jobSites || []) { const r = JOB_RULES[j.k]; if (r) { const m = placeBest('jobsite', j.id, r, 'js:' + j.id, { k: j.k }); if (!m) missing.push('site:' + j.id); } }
  /* 4) clientes (trabajos y encargos): de pie en una acera distinta, repartidos por la ciudad (no pegados al inicio) */
  const clients = (list, kind, extra) => { for (const q of list || []) { let m = null; const ord = B.filter((b) => !used.has(b.id) && Math.hypot(b.position.x - spawn.x, b.position.z - spawn.z) < (opt.clientR || 320))
      .map((b) => [hash(seed + kind + q.id + b.id), b]).sort((a, c) => a[0] - c[0]).map((z) => z[1]);
      for (const b of ord) { m = place(kind, q.id, b, null, extra(q)); if (m) { used.delete(b.id); m.door = null; m.buildingId = null; m.enterId = null; m.archetype = null; m.enter = false; break; } } if (!m) missing.push(kind + ':' + q.id); } };
  clients(req.jobs, 'job', (q) => ({ k: q.k })); clients(req.encs, 'enc', (q) => ({ op: q.op }));
  return { sites: marks.slice(fresh0), all: marks, stats: { n: marks.length - fresh0, missing } };
}
