/* Colocación de mobiliario por reglas (Pulido 64). PURO.
   Reglas por tipo de estancia: pegado a pared, esquina, hileras, rejilla, centro, sillas alrededor de mesas, adornos de pared, luces de techo.
   Nunca bloquea puertas ni pasillos: zonas libres delante de cada puerta y comprobación de conectividad con holgura de 0,4 m (>= 0,8 m de paso). */
import { CAT } from './catalog.js';
import { rw, rd, sn, EPS } from './geom.js';
import { isHub } from './program.js';
import { WALL_INT, WALL_EXT } from './plan.js';

const NIN = { x0: [1, 0], x1: [-1, 0], z0: [0, 1], z1: [0, -1] }; /* normal hacia dentro de cada lado de la estancia */
const ARRAY = (v, rng) => (Array.isArray(v) ? rng.int(v[0], v[1]) : v);
const rotDims = (o, yaw) => (Math.abs(Math.sin(yaw)) > .5 ? [o.d, o.w] : [o.w, o.d]);

/* Reglas: [tipo, cantidad (n | [a,b] | {per: m², min, max}), modo, opciones] */
const A8 = (per, min = 1, max = 99) => ({ per, min, max });
export const RULES = {
  ward: [['hosp_bed', A8(9, 2, 6), 'wallhead'], ['nightstand', 2, 'bedside'], ['cabinet', 1, 'wall'], ['chair', 2, 'around'], ['plant', 1, 'corner', { opt: true }]],
  operating: [['hosp_bed', 1, 'center'], ['console', 2, 'wall'], ['cabinet', 2, 'wall'], ['table', 1, 'wall']],
  interrogation: [['table', 1, 'center'], ['chair', 2, 'around']], evidence: [['rack_ind', 1, 'wall', { small: true }], ['crate', 2, 'corner']],
  living: [['sofa', 1, 'wall'], ['armchair', [1, 2], 'corner'], ['table_low', 1, 'center'], ['tv', 1, 'wall'], ['bookshelf', [1, 2], 'wall'], ['plant', 1, 'corner'], ['rug', 1, 'center', { flat: true }], ['painting', [1, 2], 'deco'], ['lamp_floor', 1, 'corner']],
  tatami_living: [['table_low', 1, 'center'], ['cushion', 4, 'around'], ['tv', 1, 'wall'], ['tokonoma', 1, 'wall', { small: true }], ['scroll', 1, 'deco'], ['ikebana', 1, 'corner']],
  tatami: [['kotatsu', 1, 'center'], ['cushion', 3, 'around'], ['wardrobe', 1, 'wall'], ['scroll', 1, 'deco']],
  dining: [['table', 1, 'center'], ['chair', 4, 'around'], ['cabinet', 1, 'wall'], ['painting', 1, 'deco']],
  kitchen: [['kitchen', 1, 'wall'], ['fridge', 1, 'corner'], ['table_round', 1, 'center', { opt: true }], ['chair', 2, 'around'], ['cabinet', 1, 'wall', { opt: true }]],
  bedroom: [['bed', 1, 'wallhead'], ['nightstand', 2, 'bedside'], ['wardrobe', 1, 'wall'], ['dresser', 1, 'wall', { opt: true }], ['rug', 1, 'center', { flat: true, opt: true }], ['painting', 1, 'deco'], ['plant', 1, 'corner', { opt: true }]],
  hotel_room: [['bed', 1, 'wallhead'], ['nightstand', 2, 'bedside'], ['desk', 1, 'wall'], ['chair', 1, 'around'], ['tv', 1, 'wall'], ['wardrobe', 1, 'wall', { opt: true }]],
  flat: [['sofa', 1, 'wall'], ['table_low', 1, 'center']],
  suite: [['bed', 1, 'wallhead'], ['nightstand', 2, 'bedside']],
  study: [['desk_pc', 1, 'wall'], ['officechair', 1, 'around'], ['bookshelf', [1, 2], 'wall'], ['cabinet', 1, 'wall', { opt: true }]],
  bath: [['toilet', 1, 'wall', { small: true }], ['basin', 1, 'wall', { small: true }], ['bathtub', 1, 'corner', { opt: true }], ['shower', 1, 'corner', { opt: true }]],
  wc: [['toilet', 1, 'wall', { small: true }], ['basin', 1, 'wall', { small: true }]],
  closet: [['rack', 1, 'wall', { small: true }]],
  storage: [['rack_ind', A8(30, 1, 3), 'wall', { small: true }], ['crate', A8(8, 1, 6), 'corner'], ['barrel', 1, 'corner', { opt: true }]],
  backroom: [['crate_stack', A8(10, 1, 5), 'wall'], ['pallet', A8(18, 1, 4), 'corner'], ['rack_ind', 1, 'wall', { opt: true }]],
  utility: [['crate', 1, 'corner'], ['cabinet', 1, 'wall']],
  service: [['cabinet', 1, 'wall'], ['crate', 1, 'corner']],
  corridor: [['painting', A8(14, 0, 4), 'deco'], ['plant', 1, 'corner', { opt: true, minW: 2.2 }]],
  hall: [['bench', 1, 'wall', { minW: 2.4 }], ['plant', 1, 'corner', { minW: 2.4 }], ['painting', [1, 3], 'deco'], ['cabinet', 1, 'wall', { opt: true, minW: 2.4 }]],
  entry: [['bench', 1, 'wall']], genkan: [['cabinet', 1, 'wall', { small: true }]], engawa: [['lantern_hang', 2, 'ceil'], ['plant', 1, 'corner', { opt: true }]],
  lobby: [['reception', 1, 'wall'], ['sofa', [1, 2], 'wall'], ['plant', 2, 'corner'], ['directory', 1, 'wall'], ['painting', [1, 3], 'deco'], ['table_low', 1, 'center', { opt: true }], ['banner', 1, 'deco']],
  vestibule: [['plant', 2, 'corner'], ['directory', 1, 'wall'], ['bench', 1, 'wall']],
  reception: [['reception', 1, 'wall'], ['officechair', 1, 'around'], ['sofa', 1, 'wall'], ['plant', 1, 'corner']],
  office: [['desk_pc', [1, 3], 'wall'], ['officechair', 1, 'around'], ['filing', 1, 'wall'], ['plant', 1, 'corner', { opt: true }]],
  open_office: [['desk_pc', A8(8, 3, 36), 'grid', { dx: 2.2, dz: 2.4 }], ['officechair', 1, 'around'], ['filing', 2, 'wall'], ['plant', 2, 'corner']],
  meeting: [['meeting_table', 1, 'center'], ['officechair', 6, 'around'], ['board', 1, 'wall']],
  director: [['desk_pc', 1, 'center', { far: true }], ['officechair', 1, 'around'], ['sofa', 1, 'wall'], ['bookshelf', 2, 'wall'], ['banner', 1, 'deco'], ['plant', 1, 'corner']],
  hq_office: [['desk_pc', 2, 'wall'], ['officechair', 1, 'around'], ['filing', 2, 'wall'], ['map', 1, 'deco']],
  server: [['server', A8(6, 2, 10), 'grid', { dx: 1.3, dz: 2.6 }]],
  archive: [['bookshelf', A8(6, 2, 12), 'grid', { dx: 1.6, dz: 3.0 }], ['filing', 2, 'wall']],
  breakroom: [['table_round', 1, 'center'], ['stool', 4, 'around'], ['vending', 1, 'wall'], ['fridge', 1, 'corner'], ['plant', 1, 'corner']],
  library: [['bookshelf', A8(5, 3, 14), 'grid', { dx: 1.5, dz: 2.8 }], ['table', 1, 'center', { opt: true }], ['chair', 4, 'around']],
  classroom: [['desk', A8(5, 4, 24), 'grid', { dx: 1.9, dz: 1.7 }], ['chair', 1, 'around'], ['board', 1, 'wall'], ['desk_pc', 1, 'wall']],
  lab: [['workbench', A8(10, 2, 10), 'grid', { dx: 2.6, dz: 2.6 }], ['server', 1, 'wall'], ['cabinet', 1, 'wall'], ['board', 1, 'wall', { opt: true }]],
  command: [['map_table', 1, 'center'], ['console', A8(14, 2, 8), 'wall'], ['officechair', 2, 'around'], ['board', 1, 'wall'], ['banner', 1, 'deco']],
  armory: [['weapon_rack', A8(8, 2, 8), 'wall'], ['crate', 2, 'corner'], ['workbench', 1, 'wall', { opt: true }]],
  barracks: [['bunk', A8(7, 2, 24), 'run'], ['locker', A8(14, 2, 12), 'run'], ['table', 1, 'center', { opt: true }], ['bench', 1, 'wall']],
  mess: [['table_long', A8(18, 1, 8), 'grid', { dx: 3.6, dz: 1.9 }], ['bench', 2, 'around'], ['counter', 1, 'wall'], ['kitchen', 1, 'wall']],
  cell: [['bunk', 1, 'wall'], ['toilet', 1, 'corner']],
  infirmary: [['hosp_bed', A8(10, 2, 8), 'run'], ['cabinet', 1, 'wall'], ['desk', 1, 'wall']],
  guard: [['desk', 1, 'wall'], ['officechair', 1, 'around'], ['weapon_rack', 1, 'wall'], ['console', 1, 'wall', { opt: true }]],
  gate: [['banner', 2, 'deco'], ['weapon_rack', 1, 'wall']],
  sales: [['shelf_shop', A8(14, 2, 24), 'grid', { dx: 2.2, dz: 3.2 }], ['counter', 1, 'wall'], ['display', [1, 2], 'wall'], ['rack', 1, 'wall', { opt: true }]],
  shop: [['shelf_shop', A8(14, 2, 12), 'grid', { dx: 2.2, dz: 3.2 }], ['counter', 1, 'wall'], ['display', 1, 'wall'], ['rack', [1, 2], 'wall']],
  kiosk: [['counter', 1, 'wall'], ['stool', 2, 'around']],
  restaurant: [['table_round', A8(8, 2, 20), 'grid', { dx: 2.6, dz: 2.6 }], ['chair', 3, 'around'], ['counter', 1, 'wall'], ['plant', 2, 'corner']],
  bar: [['barcounter', 1, 'wall'], ['stool', 5, 'bar'], ['table_round', A8(9, 1, 10), 'grid', { dx: 2.4, dz: 2.4 }], ['chair', 3, 'around'], ['jukebox', 1, 'wall'], ['plant', 1, 'corner', { opt: true }]],
  clubfloor: [['barcounter', 1, 'wall'], ['dj_booth', 1, 'wall'], ['dancefloor', 1, 'center'], ['speaker', 4, 'corner'], ['discoball', 1, 'ceil'], ['table_round', 3, 'wall', { opt: true }]],
  venue_kitchen: [['kitchen', 1, 'wall'], ['fridge', 1, 'corner'], ['workbench', 1, 'wall'], ['crate', 1, 'corner']],
  cafe: [['counter', 1, 'wall'], ['display', 1, 'wall'], ['table_round', A8(7, 2, 10), 'grid', { dx: 2.3, dz: 2.3 }], ['chair', 3, 'around'], ['plant', 2, 'corner'], ['painting', [1, 2], 'deco']],
  shop_grocery: [['counter', 1, 'wall'], ['fruit_stand', [1, 2], 'wall'], ['shelf_shop', A8(14, 2, 16), 'grid', { dx: 2.2, dz: 3.2 }], ['fridge', 1, 'wall'], ['crate', 2, 'corner']],
  shop_clothes: [['counter', 1, 'wall'], ['rack', A8(10, 2, 8), 'grid', { dx: 2.0, dz: 2.8 }], ['mannequin', 2, 'corner'], ['mirror', 2, 'deco'], ['display', [1, 2], 'wall']],
  shop_tech: [['counter', 1, 'wall'], ['tech_table', A8(12, 2, 6), 'grid', { dx: 2.4, dz: 2.4 }], ['shelf_shop', 2, 'wall'], ['tv', 1, 'wall'], ['plant', 1, 'corner']],
  shop_pharmacy: [['counter', 1, 'wall'], ['shelf_shop', A8(12, 3, 14), 'grid', { dx: 2.2, dz: 3.0 }], ['display', [1, 2], 'wall'], ['plant', 1, 'corner']],
  shop_bakery: [['counter', 1, 'wall'], ['bakery_case', 1, 'wall'], ['shelf_shop', 2, 'wall'], ['table_round', [1, 2], 'center'], ['chair', 2, 'around']],
  shop_flower: [['counter', 1, 'wall'], ['flower_stand', A8(10, 2, 6), 'grid', { dx: 2.0, dz: 2.2 }], ['plant', 3, 'corner']],
  shop_books: [['counter', 1, 'wall'], ['bookshelf', A8(10, 3, 14), 'grid', { dx: 2.2, dz: 3.2 }], ['armchair', 1, 'corner'], ['lamp_floor', 1, 'corner']],
  shop_hardware: [['counter', 1, 'wall'], ['shelf_shop', A8(14, 3, 18), 'grid', { dx: 2.2, dz: 3.2 }], ['workbench', 1, 'wall'], ['crate_stack', 2, 'corner']],
  cinema_hall: [['seat_row', A8(8, 4, 30), 'grid', { dx: 3.4, dz: 1.1 }], ['screen_big', 1, 'wall']],
  teahouse: [['table_low', A8(9, 2, 10), 'grid', { dx: 2.4, dz: 2.2 }], ['cushion', 3, 'around'], ['lantern_hang', 2, 'ceil']],
  annex_office: [['desk_pc', [1, 3], 'wall'], ['officechair', 1, 'around'], ['filing', 1, 'wall'], ['plant', 1, 'corner', { opt: true }]],
  locker: [['locker', A8(2.2, 2, 12), 'run'], ['bench', 1, 'center', { opt: true }]],
  canteen: [['table_long', A8(14, 1, 4), 'grid', { dx: 3.6, dz: 1.9 }], ['bench', 2, 'around'], ['vending', 1, 'wall']],
  factory_floor: [['press', A8(70, 2, 10), 'grid', { dx: 4.4, dz: 5.0, aisle: 3.2 }], ['lathe', A8(110, 1, 8), 'grid', { dx: 4.6, dz: 4.0 }], ['conveyor', 2, 'wall'], ['workbench', 2, 'wall'], ['crate_stack', 4, 'corner'], ['barrel', 3, 'corner']],
  mainhall: [['rack_ind', A8(24, 4, 60), 'grid', { dx: 3.6, dz: 5.2, aisle: 3.4 }], ['pallet', A8(60, 3, 24), 'corner'], ['crate_stack', 4, 'wall']],
  hangar_floor: [['vtol_model', 1, 'center', { aisle: 3 }], ['workbench', 3, 'wall'], ['crate_stack', 3, 'corner'], ['barrel', 4, 'corner'], ['rack_ind', 2, 'wall']],
  mechbay: [['mech', 1, 'center', { aisle: 4 }], ['gantry', 1, 'center', { opt: true, far: true }], ['workbench', 3, 'wall'], ['crate_stack', 4, 'corner'], ['rack_ind', 2, 'wall'], ['console', 1, 'wall']],
  workshop: [['workbench', 2, 'wall']],
  stall_row: [['hay', A8(30, 2, 8), 'corner'], ['stall', A8(22, 1, 6), 'wall'], ['crate', 2, 'corner', { opt: true }]],
  grain: [['grain', 1, 'center']], pen: [['hay', 1, 'corner']], mill_room: [['millstone', 1, 'center'], ['crate', 2, 'corner']],
  altar: [['altar', 1, 'wallhead'], ['candelabra', 2, 'wall'], ['statue', 1, 'wall', { opt: true }], ['cushion', 4, 'around'], ['lantern_stone', 2, 'wall']],
  chancel: [['altar', 1, 'wallhead'], ['candelabra', 2, 'wall'], ['statue', 2, 'corner'], ['banner', 2, 'deco']],
  throne: [['throne', 1, 'wallhead'], ['banner', 4, 'deco'], ['column', 4, 'corner'], ['candelabra', 2, 'wall'], ['lantern_hang', 2, 'ceil']],
  shrine: [['altar', 1, 'wallhead'], ['lantern_stone', 2, 'wall'], ['cushion', 3, 'around'], ['scroll', 2, 'deco']],
  prayer: [['altar', 1, 'wallhead', { small: true }], ['cushion', 4, 'around'], ['lantern_stone', 1, 'corner'], ['scroll', 1, 'deco']],
  priest_room: [['bed_single', 1, 'wall'], ['desk', 1, 'wall'], ['chair', 1, 'around'], ['bookshelf', 1, 'wall']],
  nave: [['pew', A8(12, 4, 40), 'grid', { dx: 2.9, dz: 1.5, aisle: 2.4 }], ['pulpit', 1, 'wall', { far: true }], ['candelabra', 2, 'wall']],
  ceremony: [['column', A8(30, 2, 12), 'grid', { dx: 7, dz: 6 }], ['banner', 4, 'deco'], ['lantern_hang', 4, 'ceil'], ['candelabra', 2, 'wall']],
  chamber: [['bench', A8(6, 6, 40), 'grid', { dx: 2.2, dz: 2.4 }], ['pulpit', 1, 'wall'], ['banner', 2, 'deco']],
  aisle: [['column', A8(16, 1, 10), 'run', { gap: 4 }], ['candelabra', 1, 'wall', { opt: true }], ['painting', 1, 'deco']],
  narthex: [['bench', 2, 'wall'], ['candelabra', 1, 'wall'], ['plant', 1, 'corner', { opt: true }]],
  gate_hall: [['lantern_stone', 2, 'wall'], ['banner', 2, 'deco'], ['statue', 1, 'wall', { opt: true }]],
  patio: [['tree', A8(120, 1, 4), 'center'], ['fountain', 1, 'center', { far: true, opt: true }], ['rock', A8(60, 1, 5), 'corner'], ['bench', A8(60, 1, 4), 'wall'], ['lantern_stone', 2, 'corner']],
  cloister: [['column', 4, 'corner']],
  guest: [['bed', 1, 'wallhead'], ['nightstand', 2, 'bedside'], ['table_low', 1, 'center', { opt: true }], ['wardrobe', 1, 'wall'], ['tapestry', 1, 'deco']],
  ceremony_wing: [['table_long', 1, 'center'], ['chair', 6, 'around'], ['banner', 2, 'deco'], ['statue', 1, 'corner']],
  feast: [['table_long', A8(16, 1, 4), 'grid', { dx: 4, dz: 2.2 }], ['bench', 2, 'around'], ['fireplace', 1, 'wall'], ['banner', 3, 'deco']],
  treasury: [['crate', 3, 'corner'], ['display', 2, 'wall'], ['cabinet', 1, 'wall']],
  kitchen_big: [['kitchen', 2, 'wall'], ['fridge', 1, 'corner'], ['table_long', 1, 'center'], ['barrel', 2, 'corner']],
  checkin: [['checkin', A8(30, 2, 6), 'grid', { dx: 4.2, dz: 4 }], ['directory', 2, 'wall'], ['plant', 2, 'corner'], ['luggage', 3, 'corner']],
  waiting: [['seat_row', A8(10, 2, 24), 'grid', { dx: 3.6, dz: 1.8 }], ['vending', 1, 'wall'], ['screen_big', 1, 'wall'], ['plant', 2, 'corner']],
  concourse: [['bench', A8(20, 2, 14), 'run', { gap: 5 }], ['plant', A8(24, 2, 8), 'corner'], ['directory', 1, 'wall']],
  control: [['console', A8(5, 2, 10), 'wall'], ['officechair', 2, 'around'], ['radar', 1, 'center'], ['map', 1, 'deco']],
  radar: [['radar', 1, 'center'], ['server', 1, 'wall']],
};
RULES.fill = []; RULES.stair = [];

/* ====================================================================== colocador por estancia */
const NOLIFT = /pagoda|castle|temple|cathedral|gothic|shrine|fortress|palace|church|mosque|keep|hall|house|chalet|cabin|farm|barn/i;
export function furnishRoom(plan, f, room, rng, ctx) {
  let rules = RULES[room.kind]; const style = plan.style, out = [];
  const t = WALL_INT / 2 + .02, inner = { x0: room.rect.x0 + t, z0: room.rect.z0 + t, x1: room.rect.x1 - t, z1: room.rect.z1 - t };
  /* grosor distinto en muros exteriores */
  if (Math.abs(room.rect.x0 + plan.fx) < EPS) inner.x0 = room.rect.x0 + WALL_EXT / 2 + .02; if (Math.abs(room.rect.x1 - plan.fx) < EPS) inner.x1 = room.rect.x1 - WALL_EXT / 2 - .02;
  if (Math.abs(room.rect.z0 + plan.fz) < EPS) inner.z0 = room.rect.z0 + WALL_EXT / 2 + .02; if (Math.abs(room.rect.z1 - plan.fz) < EPS) inner.z1 = room.rect.z1 - WALL_EXT / 2 - .02;
  room.inner = inner;
  const W = inner.x1 - inner.x0, D = inner.z1 - inner.z0, areaM = W * D, doors = f.doors.filter((d) => d.a === room.id || d.b === room.id), cp = f.cores.find((c) => c.room === room.id);
  const occ = []; /* AABB ocupados {x0,z0,x1,z1,solid} */
  /* zonas libres delante de puertas y arcos */
  for (const d of doors) { const inw = d.a === room.id ? (d.ax === 'x' ? (d.nx > 0 ? -1 : 1) : (d.nz > 0 ? -1 : 1)) : (d.ax === 'x' ? (d.nx > 0 ? 1 : -1) : (d.nz > 0 ? 1 : -1)), ww = d.w / 2 + .35, dep = Math.min(1.4, Math.max(.9, d.w * .7));
    const z = d.ax === 'x' ? { x0: d.x + (inw > 0 ? -.2 : -dep), x1: d.x + (inw > 0 ? dep : .2), z0: d.z - ww, z1: d.z + ww } : { x0: d.x - ww, x1: d.x + ww, z0: d.z + (inw > 0 ? -.2 : -dep), z1: d.z + (inw > 0 ? dep : .2) }; occ.push({ ...z, zone: true }); }
  if (room.openTo || room.core !== undefined) { /* borde abierto del núcleo / eje: nada delante */ }
  for (const e of f.openEdges) if (e.room === room.id || e.other === room.id) { const g = .9, z = e.ax === 'x' ? { x0: e.c - g, x1: e.c + g, z0: e.a0, z1: e.a1 } : { x0: e.a0, x1: e.a1, z0: e.c - g, z1: e.c + g }; occ.push({ ...z, zone: true }); }
  for (const w of f.windows) if (w.room === room.id) w._room = true;
  const hit = (a, m = .0) => occ.some((o) => a.x0 < o.x1 + m && a.x1 > o.x0 - m && a.z0 < o.z1 + m && a.z1 > o.z0 - m);
  const inside = (a) => a.x0 >= inner.x0 - EPS && a.x1 <= inner.x1 + EPS && a.z0 >= inner.z0 - EPS && a.z1 <= inner.z1 + EPS;
  const winBlock = (a, h) => h > .85 && f.windows.some((w) => w.room === room.id && w.y0 < h && (w.ax === 'x' ? (a.z0 < w.a + w.w / 2 + .1 && a.z1 > w.a - w.w / 2 - .1 && Math.abs((w.side === 'x1' ? inner.x1 : inner.x0) - (w.side === 'x1' ? a.x1 : a.x0)) < .6) : (a.x0 < w.a + w.w / 2 + .1 && a.x1 > w.a - w.w / 2 - .1 && Math.abs((w.side === 'z1' ? inner.z1 : inner.z0) - (w.side === 'z1' ? a.z1 : a.z0)) < .6)));
  const add = (type, x, z, yaw, extra = {}) => { const o = CAT[type](style), [w, d] = rotDims(o, yaw), box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
    const it = { id: 'f' + f.k + '_' + (f.furniture.length + out.length), type, x, z, y: f.y, yaw, w, d, h: o.h, room: room.id, box, solid: !o.flat && !o.wall && !o.ceil, flat: !!o.flat, wall: !!o.wall, ceil: !!o.ceil, tags: tagsOf(o), o: undefined, ...extra };
    out.push(it); if (!o.wall && !o.ceil && !o.flat) occ.push({ ...box, solid: true, id: it.id }); return it; };
  const sidesOf = () => ['x0', 'x1', 'z0', 'z1'].filter((s) => !(room.openSide === s)).filter((s) => !f.openEdges.some((e) => (e.room === room.id && e.side === s) || (e.other === room.id && OPPSIDE[e.side] === s))); /* paredes utilizables (Pulido 82: tambien por el lado de la sala 'madre' de un borde abierto) */
  const wallLen = (s) => (s[0] === 'x' ? D : W);
  const yawIn = (s) => { const n = NIN[s]; return Math.atan2(n[0], n[1]); };
  const wallPos = (s, o, along) => { /* centro de la pieza pegada a la pared s, a lo largo `along` (coordenada absoluta) */
    const [w, d] = rotDims(o, yawIn(s)), inset = (s[0] === 'x' ? w : d) / 2; /* eje de profundidad respecto a la pared */
    const dep = (s === 'x0' ? 0 : s === 'x1' ? 0 : 0); void dep;
    if (s === 'x0') return [inner.x0 + inset, along]; if (s === 'x1') return [inner.x1 - inset, along]; if (s === 'z0') return [along, inner.z0 + inset]; return [along, inner.z1 - inset]; };
  const alongRange = (s, o) => { const [w, d] = rotDims(o, yawIn(s)), half = (s[0] === 'x' ? d : w) / 2; return s[0] === 'x' ? [inner.z0 + half, inner.z1 - half] : [inner.x0 + half, inner.x1 - half]; };
  const tryWall = (type, opts = {}, tries = 28) => { const o = CAT[type](style); const ss = sidesOf(); if (!ss.length) return null;
    for (let i = 0; i < tries; i++) { let s = ss[rng.int(0, ss.length - 1)]; if (opts.far) { const dd = ss.map((q) => [q, distToDoors(q)]).sort((a, b) => b[1] - a[1]); s = dd[Math.min(dd.length - 1, rng.int(0, 1))][0]; }
      const [lo, hi] = alongRange(s, o); if (hi < lo) continue; const a = lo + (hi - lo) * rng.next(), [x, z] = wallPos(s, o, a), yaw = yawIn(s), [w, d] = rotDims(o, yaw), box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
      if (!inside(box) || hit(box, .04) || winBlock(box, o.h)) continue; return add(type, x, z, yaw, { side: s }); } return null; };
  const distToDoors = (s) => { const mid = s === 'x0' ? [inner.x0, (inner.z0 + inner.z1) / 2] : s === 'x1' ? [inner.x1, (inner.z0 + inner.z1) / 2] : s === 'z0' ? [(inner.x0 + inner.x1) / 2, inner.z0] : [(inner.x0 + inner.x1) / 2, inner.z1]; return doors.length ? Math.min(...doors.map((d) => Math.hypot(d.x - mid[0], d.z - mid[1]))) : 0; };
  const tryCorner = (type) => { const o = CAT[type](style), cs = []; for (const sx of ['x0', 'x1']) for (const sz of ['z0', 'z1']) cs.push([sx, sz]); for (let i = cs.length - 1; i > 0; i--) { const j = rng.int(0, i); [cs[i], cs[j]] = [cs[j], cs[i]]; }
    for (const [sx, sz] of cs) { for (const yaw of [yawIn(sx), yawIn(sz)]) { const [w, d] = rotDims(o, yaw), x = sx === 'x0' ? inner.x0 + w / 2 : inner.x1 - w / 2, z = sz === 'z0' ? inner.z0 + d / 2 : inner.z1 - d / 2, box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
        if (!inside(box) || hit(box, .04) || winBlock(box, o.h)) continue; return add(type, x, z, yaw, { corner: true }); } } return null; };
  const tryCenter = (type, opts = {}) => { const o = CAT[type](style); const m = opts.aisle || 1.0; let best = null;
    for (let i = 0; i < 30; i++) { const yaw = (W >= D ? (rng.chance(.7) ? Math.PI / 2 : 0) : (rng.chance(.7) ? 0 : Math.PI / 2)) + (opts.far ? 0 : 0), yy = Math.round(yaw / (Math.PI / 2)) * Math.PI / 2, [w, d] = rotDims(o, yy); const rx0 = inner.x0 + w / 2 + m, rx1 = inner.x1 - w / 2 - m, rz0 = inner.z0 + d / 2 + m, rz1 = inner.z1 - d / 2 - m; if (rx1 < rx0 || rz1 < rz0) continue;
      let x = rx0 + (rx1 - rx0) * (i === 0 ? .5 : rng.next()), z = rz0 + (rz1 - rz0) * (i === 0 ? .5 : rng.next()); if (opts.far && doors.length) { const dd = doors[0]; if (Math.abs(x - dd.x) + Math.abs(z - dd.z) < 3 && i < 20) continue; }
      const box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; if (!inside(box) || hit(box, .1)) continue; best = { x, z, yaw: yy }; break; }
    if (!best) return null; return add(type, best.x, best.z, best.yaw); };
  const tryGrid = (type, n, opts = {}) => { const o = CAT[type](style), dx = opts.dx || o.w + 1, dz = opts.dz || o.d + 1.2, m = (opts.aisle || .9), yaw = opts.yaw ?? Math.round(Math.atan2(-plan.main.nx, -plan.main.nz) / (Math.PI / 2)) * Math.PI / 2; /* de cara al fondo del edificio (opuesto a la entrada) */
    const [w, d] = rotDims(o, yaw), cols = Math.max(1, Math.floor((W - 2 * m - w) / dx) + 1), rows = Math.max(1, Math.floor((D - 2 * m - d) / dz) + 1), ox = inner.x0 + (W - ((cols - 1) * dx + w)) / 2 + w / 2, oz = inner.z0 + (D - ((rows - 1) * dz + d)) / 2 + d / 2, res = [];
    const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]); /* pasillo central: se omite una columna si hay muchas */
    for (const [c, r] of cells) { if (res.length >= n) break; const x = ox + c * dx, z = oz + r * dz, box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; if (!inside(box) || hit(box, .05)) continue; res.push(add(type, x, z, yaw)); } return res; };
  const tryRun = (type, n, opts = {}) => { const o = CAT[type](style), ss = sidesOf().filter((s) => wallLen(s) >= 2); let placed = 0; /* hilera pegada a una pared larga, de un extremo al otro */
    ss.sort((a, b) => wallLen(b) - wallLen(a)); const gap = opts.gap || 0;
    for (const s of ss) { if (placed >= n) break; const [lo, hi] = alongRange(s, o), step = (s[0] === 'x' ? o.d : o.w) + gap + .02; let a = lo + .2; const start = a;
      for (; a <= hi - .1 && placed < n; a += step) { const [x, z] = wallPos(s, o, a), yaw = yawIn(s), [w, d] = rotDims(o, yaw), box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; if (!inside(box) || hit(box, .03) || winBlock(box, o.h)) continue; add(type, x, z, yaw, { run: true }); placed++; } void start; } return placed; };
  const tryDeco = (type) => { const o = CAT[type](style), ss = sidesOf(); for (let i = 0; i < 24; i++) { const s = ss[rng.int(0, ss.length - 1)], [lo, hi] = alongRange(s, { w: o.w, d: .1, h: o.h }); if (hi <= lo) continue; const a = lo + (hi - lo) * rng.next(), yaw = yawIn(s);
      let x, z; if (s === 'x0') { x = inner.x0 + .03; z = a; } else if (s === 'x1') { x = inner.x1 - .03; z = a; } else if (s === 'z0') { x = a; z = inner.z0 + .03; } else { x = a; z = inner.z1 - .03; }
      const along = (s[0] === 'x') ? { z0: z - o.w / 2, z1: z + o.w / 2 } : { x0: x - o.w / 2, x1: x + o.w / 2 };
      const bad = doors.some((d) => d.ax === s[0] && Math.abs(d.c - (s[0] === 'x' ? x : z)) < .5 && (s[0] === 'x' ? (along.z0 < d.a1 + .2 && along.z1 > d.a0 - .2) : (along.x0 < d.a1 + .2 && along.x1 > d.a0 - .2))) || f.windows.some((w) => w.room === room.id && w.side === s && Math.abs(w.a - a) < (w.w + o.w) / 2 + .2) || out.some((q) => q.wall && q.side === s && Math.abs((s[0] === 'x' ? q.z : q.x) - a) < (q.w + o.w) / 2 + .3);
      if (bad) continue; return add(type, x, z, yaw, { side: s, wallH: o.wallH }); } return null; };
  const around = (base, type, n) => { if (!base) return; const o = CAT[type](style), b = base.box, bw = b.x1 - b.x0, bd = b.z1 - b.z0, cand = [];
    const gap = o.w / 2 + .12, along = (axis) => { const L = axis === 'x' ? bw : bd, k = Math.max(1, Math.round(L / (o.w + .25))); return Array.from({ length: k }, (_, i) => (i + .5) / k * L - L / 2); };
    for (const px of along('x')) { cand.push([base.x + px, b.z0 - o.d / 2 - .06, 0]); cand.push([base.x + px, b.z1 + o.d / 2 + .06, Math.PI]); } for (const pz of along('z')) { cand.push([b.x0 - o.d / 2 - .06, base.z + pz, Math.PI / 2]); cand.push([b.x1 + o.d / 2 + .06, base.z + pz, -Math.PI / 2]); } void gap;
    let k = 0; for (const [x, z, yaw] of cand) { if (k >= n) break; const [w, d] = rotDims(o, yaw), box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; if (!inside(box) || occ.some((q) => q.id !== base.id && q.x0 < box.x1 && q.x1 > box.x0 && q.z0 < box.z1 && q.z1 > box.z0)) continue; add(type, x, z, yaw, { seatOf: base.id }); k++; } };
  const lightsFor = () => { if (isOpenSky(room.kind)) return; const sp = room.kind === 'corridor' || room.kind === 'hall' ? 4.2 : f.fh > 5 ? 7 : 4.2, nx = Math.max(1, Math.round(W / sp)), nz = Math.max(1, Math.round(D / sp)); let n = 0;
    for (let i = 0; i < nx && n < 40; i++) for (let j = 0; j < nz && n < 40; j++) { f.lights.push({ room: room.id, x: inner.x0 + W * (i + .5) / nx, z: inner.z0 + D * (j + .5) / nz, y: f.y + Math.min(f.fh, 12) - .12, k: room.kind, big: f.fh > 5 }); n++; } };
  const isOpenSky = (k) => k === 'patio';
  const shopLayout = (rls) => {
    const ed = doors.find((d) => d.main) || doors.find((d) => !d.b || !f.byId.get(d.a === room.id ? d.b : d.a)) || doors[0]; if (!ed) return null;
    const inw = ed.a === room.id ? (ed.ax === 'x' ? (ed.nx > 0 ? -1 : 1) : (ed.nz > 0 ? -1 : 1)) : (ed.ax === 'x' ? (ed.nx > 0 ? 1 : -1) : (ed.nz > 0 ? 1 : -1)), axis = ed.ax === 'x' ? 'x' : 'z';
    const L = axis === 'z' ? D : W, Wd = axis === 'z' ? W : D, c0 = axis === 'z' ? inner.x0 : inner.z0, c1 = axis === 'z' ? inner.x1 : inner.z1, dc = axis === 'z' ? ed.x : ed.z;
    const xz = (u, c) => (axis === 'z' ? [c, inw > 0 ? inner.z0 + u : inner.z1 - u] : [inw > 0 ? inner.x0 + u : inner.x1 - u, c]);
    const sideLo = axis === 'z' ? 'x0' : 'z0', sideHi = axis === 'z' ? 'x1' : 'z1', back = axis === 'z' ? (inw > 0 ? 'z1' : 'z0') : (inw > 0 ? 'x1' : 'x0');
    const co = CAT.counter(style), GAP = 1.3, svc = GAP + co.d / 2; /* hueco de servicio detras del mostrador */
    /* pasillo de entrada libre */
    { const [ex0, ez0] = xz(0, dc - 1.0), [ex1, ez1] = xz(2.3, dc + 1.0); occ.push({ x0: Math.min(ex0, ex1), x1: Math.max(ex0, ex1), z0: Math.min(ez0, ez1), z1: Math.max(ez0, ez1), zone: true }); }
    const put = (s, uAlong) => { /* mostrador pegado (con hueco de servicio) a la pared s, centrado a `uAlong` de la entrada */
      const yaw = yawIn(s), [w, d] = rotDims(co, yaw), nrm = NIN[s]; let x, z; const [ax, az] = xz(uAlong, (c0 + c1) / 2);
      if (s[0] === 'x') { x = s === 'x0' ? inner.x0 + svc : inner.x1 - svc; z = axis === 'x' ? ax * 0 + xz(uAlong, 0)[1] * 0 + az : az; if (axis === 'x') z = (inner.z0 + inner.z1) / 2; else z = xz(uAlong, 0)[1]; }
      else { z = s === 'z0' ? inner.z0 + svc : inner.z1 - svc; if (axis === 'z') x = (inner.x0 + inner.x1) / 2; else x = xz(uAlong, 0)[0]; }
      void nrm; const box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; return { x, z, yaw, box, s }; };
    const clear = (c, h) => inside(c.box) && !hit(c.box, .3) && !winBlock(c.box, h);
    let cnt = null; const tries = [], mid = (c0 + c1) / 2, bk = (cc) => { const t = put(back, 0), [x, z] = xz(L - svc, cc); t.x = x; t.z = z; t.yaw = yawIn(back); const [w, d] = rotDims(co, t.yaw); t.box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; return t; };
    if (Wd >= 3.4) { const far = Math.abs(dc - c0) > Math.abs(c1 - dc) ? sideLo : sideHi, near = far === sideLo ? sideHi : sideLo; for (const sd of [far, near]) for (let u = 2.1 + co.w / 2; u <= L - 1.2 - co.w / 2; u += .3) tries.push(put(sd, u)); }
    for (let k = 0; k <= Math.ceil(Wd / .3); k++) for (const sg of k ? [-1, 1] : [1]) { const cc = mid + sg * k * .3; if (cc > c0 + co.w / 2 + .2 && cc < c1 - co.w / 2 - .2) tries.push(bk(cc)); }
    for (const t of tries) if (clear(t, co.h)) { cnt = t; break; }
    if (!cnt && L >= 5) { /* mostrador exento en el tercio del fondo, de cara a la entrada, con el dependiente detras */
      const yawI = Math.atan2(-(axis === 'x' ? inw : 0), -(axis === 'z' ? inw : 0)), [w, d] = rotDims(co, yawI);
      for (let u = L - svc - .4; u >= Math.max(3.2, L * .45) && !cnt; u -= .35) for (let k = 0; k <= Math.ceil(Wd / .4) && !cnt; k++) for (const sg of k ? [-1, 1] : [1]) { const [x, z] = xz(u, mid + sg * k * .4), t = { x, z, yaw: yawI, s: back, box: { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 } }; const bx = axis === 'x' ? inw : 0, bz = axis === 'z' ? inw : 0, ex = 1.2, bb = { x0: Math.min(t.box.x0, t.box.x0 + bx * ex), x1: Math.max(t.box.x1, t.box.x1 + bx * ex), z0: Math.min(t.box.z0, t.box.z0 + bz * ex), z1: Math.max(t.box.z1, t.box.z1 + bz * ex) }; if (clear(t, co.h) && inside(bb) && !hit(bb, .1)) { cnt = t; break; } } }
    if (!cnt) return null;
    const it = add('counter', cnt.x, cnt.z, cnt.yaw, { side: cnt.s, shopCounter: true }), fx = Math.sin(cnt.yaw), fz = Math.cos(cnt.yaw), lx = Math.cos(cnt.yaw), lz = -Math.sin(cnt.yaw);
    /* caja registradora: el elemento oscuro de la encimera (+.5 en x local del mostrador) */
    const till = { x: it.x + lx * .5, z: it.z + lz * .5, y: f.y + 1.05 }, clerk = { x: it.x - fx * (co.d / 2 + .5), z: it.z - fz * (co.d / 2 + .5), yaw: cnt.yaw }, front = { x: it.x + fx * (co.d / 2 + .8), z: it.z + fz * (co.d / 2 + .8) };
    (f.shops || (f.shops = [])).push({ room: room.id, kind: room.kind, counter: it.id, till, clerk, front, entrance: { x: ed.x, z: ed.z } });
    /* mobiliario de pared por detras del dependiente (estanteria de mercancia) */
    { const so = CAT.shelf_shop(style); const yw = yawIn(cnt.s), [w, d] = rotDims(so, yw); const wall = cnt.s; const along = wall[0] === 'x' ? it.z : it.x; const [wx, wz] = wallPos(wall, so, along), box = { x0: wx - w / 2, x1: wx + w / 2, z0: wz - d / 2, z1: wz + d / 2 }; if (inside(box) && !hit(box, .02) && !winBlock(box, so.h)) add('shelf_shop', wx, wz, yw, { side: wall, behindClerk: true }); }
    /* hileras de estanterias del frente al fondo */
    const rule = rls.find((r) => r[2] === 'grid'); let gridType = null;
    if (rule) { gridType = rule[0]; const o = CAT[gridType](style), N = ARRAY(rule[1], rng), cnt0 = typeof rule[1] === 'object' && !Array.isArray(rule[1]) ? Math.max(rule[1].min, Math.min(rule[1].max, Math.round(areaM / rule[1].per))) : N;
      const rowYaw = axis === 'z' ? Math.PI / 2 : 0, [rw, rd] = rotDims(o, rowYaw), pitch = rd + 1.25, along = rw + .06; /* la pieza se gira para que su lado largo vaya del frente al fondo */
      const rows = []; for (let c = c0 + .6 + rd / 2 + .55; c <= c1 - .6 - rd / 2 - .55 + 1e-6; c += pitch) rows.push(c);
      const order = rows.map((c, i) => [Math.abs(c - (c0 + c1) / 2), c]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); let placed = 0;
      for (const c of order) { for (let u = 2.7 + rw / 2; u <= L - 1.5 - rw / 2 && placed < cnt0; u += along) { const [x, z] = xz(u, c), yw = rowYaw + (rows.indexOf(c) % 2 ? Math.PI : 0), box = { x0: x - rw / 2, x1: x + rw / 2, z0: z - rd / 2, z1: z + rd / 2 };
          if (!inside(box) || hit(box, .5) || winBlock(box, o.h)) continue; add(gridType, x, z, yw, { shopRow: true }); placed++; } }
      if (placed === 0) for (let i = 0; i < Math.min(3, cnt0); i++) tryWall(gridType); }
    return { gridType };
  };
  /* Pulido 66: ascensor = cabina empotrada de suelo a techo, pegada a la pared mas larga del vestibulo, en el mismo sitio en cada planta (geometria determinista) */
  const isHub = f.hub && f.hub.id === room.id, liftRoom = isHub || (f._hubDone && !f._lift && ['lobby', 'corridor', 'hall', 'landing', 'foyer'].includes(room.kind));
  if (plan.nFloors >= 4 && liftRoom && room.kind !== 'stair' && !f._lift && !NOLIFT.test((plan.b && plan.b.archetype) || plan.archetype || '')) {
    const o = CAT.lift(style), ss = sidesOf().map((q) => [q, wallLen(q)]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); let done = false;
    for (const [s] of ss) { if (done) break; const [lo, hi] = alongRange(s, o); if (hi < lo) continue;
      for (const fr of [.5, .22, .78, .36, .64, .1, .9, .05, .95, .3, .7, .43, .57, .15, .85]) { const a = lo + (hi - lo) * fr, [x, z] = wallPos(s, o, a), yaw = yawIn(s), [w, d] = rotDims(o, yaw), box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
        if (!inside(box) || hit(box, .35) || winBlock(box, o.h)) continue; add('lift', x, z, yaw, { side: s }); done = true; f._lift = true; break; } } }
  if (isHub) f._hubDone = true;
  if (!rules && !['fill', 'stair'].includes(room.kind)) { lightsFor(); f.furniture.push(...out); return; }
  let base = null, baseTable = null;
  /* Pulido 93: ordenacion de las tiendas. Entrada libre (pasillo de 2 m), mostrador con caja en una pared lateral junto a la entrada (o al fondo si la tienda es estrecha)
     con un hueco de servicio detras para el dependiente, estanterias en hileras que van de la entrada al fondo con pasillos de 1,2 m y mobiliario de pared por detras. */
  const shop = SHOP_KINDS.has(room.kind) && rules ? shopLayout(rules) : null;
  for (const [type, cnt, mode, op = {}] of rules || []) {
    if (shop && (type === 'counter' || type === shop.gridType)) continue;
    if (op.minW && Math.min(W, D) < op.minW) continue; if (op.opt && rng.next() < .35) continue;
    if (op.small === undefined && isSmallRoom(room, areaM) && ['sofa', 'tv', 'bookshelf', 'armchair'].includes(type) && areaM < 11) continue;
    let n = typeof cnt === 'object' && !Array.isArray(cnt) ? Math.max(cnt.min, Math.min(cnt.max, Math.round(areaM / cnt.per))) : ARRAY(cnt, rng);
    if (n <= 0) continue;
    if (mode === 'wall') { for (let i = 0; i < n; i++) { const it = tryWall(type, op); if (it && (type === 'table' || type === 'meeting_table')) baseTable = it; } }
    else if (mode === 'wallhead') { for (let i = 0; i < n; i++) { const it = tryWall(type, { far: true }); if (it) base = it; } }
    else if (mode === 'bedside') { if (base && base.type.startsWith('bed')) { const ob = CAT[base.type](style), o = CAT[type](style), fx = Math.sin(base.yaw), fz = Math.cos(base.yaw), lx = Math.round(Math.cos(base.yaw)), lz = -Math.round(Math.sin(base.yaw));
      for (const sgn of [-1, 1].slice(0, n)) { const off = ob.w / 2 + o.w / 2 + .05, back = ob.d / 2 - o.d / 2, x = base.x + lx * sgn * off - Math.round(fx) * back, z = base.z + lz * sgn * off - Math.round(fz) * back, [w, d] = rotDims(o, base.yaw), box = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; if (!inside(box) || hit(box, .02)) continue; add(type, x, z, base.yaw); } } }
    else if (mode === 'corner') { for (let i = 0; i < n; i++) tryCorner(type); }
    else if (mode === 'center') { for (let i = 0; i < n; i++) { const it = tryCenter(type, op); if (it) { if (!CAT[type](style).flat) baseTable = it; } } }
    else if (mode === 'grid') { const r = tryGrid(type, n, op); if (r.length) baseTable = r[Math.floor(r.length / 2)]; if (type === 'desk_pc' || type === 'desk' || type === 'table_round' || type === 'table_long') for (const q of r) q._grid = true; }
    else if (mode === 'run') { tryRun(type, n, op); }
    else if (mode === 'deco') { for (let i = 0; i < n; i++) tryDeco(type); }
    else if (mode === 'around') { const tgt = type === 'cushion' || type === 'chair' || type === 'stool' || type === 'bench' || type === 'officechair' ? (baseTable || base) : base; const tbs = out.filter((q) => ['table', 'table_round', 'table_long', 'meeting_table', 'table_low', 'kotatsu', 'desk_pc', 'desk', 'counter', 'reception', 'barcounter'].includes(q.type)); if (tgt && !tbs.length) around(tgt, type, n); else if (tbs.length) { const per = type === 'chair' || type === 'officechair' ? Math.max(1, Math.round(n / Math.max(1, Math.min(tbs.length, 4)))) : n; let left = n * (['desk_pc', 'desk'].includes(tbs[0].type) ? Math.min(tbs.length, 6) : 1); for (const tb of tbs) { if (left <= 0) break; if (['barcounter', 'reception', 'counter'].includes(tb.type)) continue; const m0 = out.length; around(tb, type, ['desk_pc', 'desk'].includes(tb.type) ? 1 : per); left -= out.length - m0 || 1; } } }
    else if (mode === 'bar') { const bc = out.find((q) => q.type === 'barcounter'); if (bc) { const ob = CAT.barcounter(style), fx = Math.round(Math.sin(bc.yaw)), fz = Math.round(Math.cos(bc.yaw)), lx = Math.round(Math.cos(bc.yaw)), lz = -Math.round(Math.sin(bc.yaw));
      for (let i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * (ob.w - .8), x = bc.x + lx * t + fx * (ob.d / 2 + .4), z = bc.z + lz * t + fz * (ob.d / 2 + .4), box = { x0: x - .2, x1: x + .2, z0: z - .2, z1: z + .2 }; if (!inside(box) || occ.some((q) => q.x0 < box.x1 && q.x1 > box.x0 && q.z0 < box.z1 && q.z1 > box.z0)) continue; add('stool', x, z, 0); } } }
    else if (mode === 'ceil') { for (let i = 0; i < n; i++) { const x = inner.x0 + W * (i + 1) / (n + 1), z = inner.z0 + D / 2; add(type, x, z, 0, { ceilY: f.y + f.fh }); } }
  }
  lightsFor();
  f.furniture.push(...out);
}
const isSmallRoom = (room, a) => a < 14;
const SHOP_KINDS = new Set(['shop', 'sales', 'shop_grocery', 'shop_clothes', 'shop_tech', 'shop_pharmacy', 'shop_bakery', 'shop_flower', 'shop_books', 'shop_hardware']);
const OPPSIDE = { x0: 'x1', x1: 'x0', z0: 'z1', z1: 'z0' };
const tagsOf = (o) => { const t = []; for (const k of ['drawer', 'computer', 'tv', 'radio', 'lore', 'book', 'doc', 'food', 'kitchen', 'bar', 'machine', 'altar', 'register', 'goods', 'loot', 'tool', 'map', 'desk', 'column', 'decor']) if (o[k]) t.push(k); if (o.sit) t.push('seat'); if (o.sleep) t.push('bed'); return t; };

/* ====================================================================== conectividad (rejilla 0,25 m con obstáculos inflados 0,4 m) */
export function roomGridCheck(f, room, items, extra = []) {
  const q = room.inner || room.rect, cell = Math.max(.25, Math.min(.5, Math.sqrt((q.x1 - q.x0) * (q.z1 - q.z0)) / 70)), nx = Math.max(2, Math.ceil((q.x1 - q.x0) / cell)), nz = Math.max(2, Math.ceil((q.z1 - q.z0) / cell)), g = new Uint8Array(nx * nz), infl = .4;
  const mark = (b) => { const i0 = Math.max(0, Math.floor((b.x0 - infl - q.x0) / cell)), i1 = Math.min(nx - 1, Math.floor((b.x1 + infl - q.x0) / cell)), j0 = Math.max(0, Math.floor((b.z0 - infl - q.z0) / cell)), j1 = Math.min(nz - 1, Math.floor((b.z1 + infl - q.z0) / cell)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * nx + i] = 1; };
  for (const it of items) if (it.solid) mark(it.box); for (const b of extra) mark(b);
  const pts = []; for (const d of f.doors) if (d.a === room.id || d.b === room.id) { const inw = d.a === room.id ? 1 : -1; pts.push([d.x + (d.ax === 'x' ? -(d.nx || 0) * inw * .7 : 0), d.z + (d.ax === 'z' ? -(d.nz || 0) * inw * .7 : 0)]); }
  for (const e of f.openEdges) if (e.room === room.id || e.other === room.id) pts.push(e.ax === 'x' ? [e.c + (room.rect.x0 < e.c ? -.7 : .7), (e.a0 + e.a1) / 2] : [(e.a0 + e.a1) / 2, e.c + (room.rect.z0 < e.c ? -.7 : .7)]);
  if (pts.length < 2) return true; const idx = (p) => { const i = Math.max(0, Math.min(nx - 1, Math.floor((p[0] - q.x0) / cell))), j = Math.max(0, Math.min(nz - 1, Math.floor((p[1] - q.z0) / cell))); return j * nx + i; };
  const seen = new Uint8Array(nx * nz), st = [idx(pts[0])]; g[st[0]] = 0; seen[st[0]] = 1; while (st.length) { const c = st.pop(), ci = c % nx, cj = (c - ci) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const k = j * nx + i; if (seen[k] || g[k]) continue; seen[k] = 1; st.push(k); } }
  return pts.every((p) => { const k = idx(p); return seen[k] || g[k]; }); /* si el punto cae sobre una zona inflada junto a la pared se tolera: las zonas de puerta están reservadas */
}
