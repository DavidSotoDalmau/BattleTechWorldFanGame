/* Programas de estancias por plantilla (Pulido 64). PURO.
   KINDS: tipo de estancia -> [suelo, banderas]  (s = pequeña/armario/baño (puede ser < 6 m²), b = prefiere sitio grande, h = nodo de circulación, o = sin techo (patio), n = sin ventanas exteriores)
   PROGS: por plantilla y tipo de planta (ground | typical | top), con pesos por estancia, necesarias (need) y subdivisión de unidades (flat/suite). */
export const KINDS = {
  hall: ['wood', 'h'], corridor: ['carpet', 'h'], lobby: ['stone', 'hb'], vestibule: ['stone', 'h'], entry: ['tile', 'h'], genkan: ['tile', 'hs'], engawa: ['plank', 'h'], gate_hall: ['stone', 'hb'], patio: ['gravel', 'ho'],
  stair: ['concrete', 'n'], aisle: ['stone', 'h'], nave: ['stone', 'hb'], narthex: ['stone', 'h'], concourse: ['tile', 'hb'], sales: ['tile', 'hb'], mainhall: ['concrete', 'hb'], workshop: ['concrete', 'hb'],
  living: ['wood', 'b'], tatami_living: ['tatami', 'b'], tatami: ['tatami', ''], kitchen: ['tile', ''], dining: ['wood', ''], bedroom: ['wood', ''], study: ['wood', ''], bath: ['tile', 's'], wc: ['tile', 's'], closet: ['wood', 'sn'], utility: ['tile', 's'],
  storage: ['concrete', 's'], backroom: ['concrete', ''], shop: ['tile', ''], kiosk: ['tile', 's'], office: ['carpet', ''], open_office: ['carpet', 'b'], meeting: ['carpet', ''], server: ['tile', 's'], archive: ['wood', ''], reception: ['carpet', ''], breakroom: ['tile', ''],
  director: ['carpet', ''], lab: ['tile', ''], classroom: ['wood', ''], library: ['wood', 'b'], flat: ['wood', ''], suite: ['wood', ''], service: ['tile', 's'],
  cafe: ['wood', 'b'], shop_grocery: ['tile', 'hb'], shop_clothes: ['wood', 'hb'], shop_tech: ['tile', 'hb'], shop_pharmacy: ['tile', 'hb'], shop_bakery: ['tile', 'hb'], shop_flower: ['stone', 'hb'], shop_books: ['wood', 'hb'], shop_hardware: ['concrete', 'hb'],
  bar: ['wood', 'b'], clubfloor: ['dark', 'b'], restaurant: ['wood', 'b'], venue_kitchen: ['tile', ''], cinema_hall: ['carpet', 'b'], teahouse: ['tatami', 'b'], hotel_room: ['carpet', ''],
  annex_office: ['carpet', ''], locker: ['tile', 's'], canteen: ['tile', ''], factory_floor: ['concrete', 'hb'], hangar_floor: ['concrete', 'hb'], stall_row: ['dirt', 'hb'], mechbay: ['metal', 'hb'], loading: ['concrete', ''],
  altar: ['stone', 'b'], chancel: ['stone', 'b'], throne: ['stone', 'b'], ceremony: ['stone', 'b'], shrine: ['wood', 'b'], cloister: ['stone', 'h'], treasury: ['stone', ''], priest_room: ['wood', ''], bell: ['wood', 's'], prayer: ['tatami', 'b'], chamber: ['carpet', 'b'],
  barracks: ['concrete', ''], armory: ['concrete', ''], command: ['concrete', ''], mess: ['tile', ''], cell: ['concrete', 's'], infirmary: ['tile', ''], guard: ['concrete', 's'], hq_office: ['carpet', ''],
  checkin: ['tile', 'hb'], ward: ['tile', 'b'], operating: ['tile', ''], pharmacy_back: ['tile', 's'], interrogation: ['concrete', 's'], evidence: ['concrete', 's'], waiting: ['carpet', 'b'], control: ['carpet', 'b'], radar: ['carpet', ''], gate: ['stone', ''],
  ceremony_wing: ['stone', ''], court_room: ['wood', ''], feast: ['stone', 'b'], guest: ['wood', ''], kitchen_big: ['tile', ''], stable_pen: ['dirt', ''], pen: ['dirt', ''], grain: ['dirt', 'b'], mill_room: ['wood', 'b'],
};
export const kf = (k) => (KINDS[k] || ['wood', ''])[1];
export const isSmall = (k) => kf(k).includes('s');
export const isHub = (k) => kf(k).includes('h');
export const isOpenSky = (k) => kf(k).includes('o');
export const noWindows = (k) => kf(k).includes('n');
export const floorOf = (k) => (KINDS[k] || ['wood'])[0];

/* Área mínima por estancia (m²) para la partición de unidades y la regla "nada < 6 m² salvo armarios/baños" */
export const MIN_AREA = { living: 12, tatami_living: 12, bedroom: 8, kitchen: 6, dining: 8, bath: 2.6, wc: 1.6, study: 6, closet: 1.2, hotel_room: 12, suite: 14, utility: 2.5, storage: 3, service: 2.6, locker: 3, kiosk: 3, cell: 3, guard: 4, bell: 2, server: 3 };

/* Programas. Cada programa: { ground, typical, top? } -> { M: tipo del eje (pasillo/vestíbulo), cells: [[tipo, peso]], need: [tipos obligatorios], cellW: [min,max], unit: {kinds(area, rng)} , fill: tipo de relleno junto al núcleo, lobby: tipo del vestíbulo de planta baja } */
const FLAT_UNIT = (area, rng) => { const L = ['living', 'bedroom', 'kitchen', 'bath']; if (area >= 52) L.push('bedroom'); if (area >= 70) L.push('study'); return L; };
const SUITE_UNIT = () => ['hotel_room', 'bath'];
const OFFICE_CELLS = [['office', 5], ['meeting', 1.4], ['open_office', 2], ['breakroom', .6], ['archive', .5], ['server', .3], ['director', .5]];
const P = {
  flats: { ground: { M: 'corridor', lobby: 'lobby', cells: [['flat', 6], ['storage', .4], ['utility', .3]], need: [], cellW: [6.5, 9], unit: FLAT_UNIT, fill: 'service' }, typical: { M: 'corridor', cells: [['flat', 1]], cellW: [6.5, 9], unit: FLAT_UNIT, fill: 'service' } },
  flats_shops: { ground: { M: 'corridor', lobby: 'lobby', cells: [['shop', 5], ['storage', .5]], need: ['shop'], cellW: [5.5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['flat', 1]], cellW: [6.5, 9], unit: FLAT_UNIT, fill: 'service' } },
  office: { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['office', 2], ['meeting', 1], ['service', .7]], need: ['reception'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: OFFICE_CELLS, need: ['meeting', 'open_office', 'breakroom'], cellW: [4.2, 7.5], fill: 'service' }, top: { M: 'corridor', cells: [['director', 2], ['meeting', 2], ['office', 2], ['open_office', 1]], need: ['director', 'meeting'], cellW: [5, 9], fill: 'service' } },
  ministry: { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['office', 2], ['archive', 1], ['guard', .6]], need: ['reception', 'guard'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['office', 5], ['open_office', 2], ['archive', 1], ['meeting', 1.2], ['director', .6]], need: ['meeting', 'archive', 'director'], cellW: [4.5, 8], fill: 'service' } },
  civic: { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['office', 2], ['meeting', 1], ['archive', 1]], need: ['reception'], cellW: [5.5, 9], fill: 'service' }, typical: { M: 'corridor', cells: [['office', 4], ['meeting', 1.2], ['archive', 1], ['director', .7], ['library', .5]], need: ['meeting'], cellW: [5, 9], fill: 'service' } },
  exchange: { ground: { M: 'corridor', lobby: 'lobby', cells: [['office', 2], ['reception', 1], ['meeting', 1]], need: ['reception'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['office', 4], ['open_office', 2], ['meeting', 1]], need: ['meeting'], cellW: [5, 8], fill: 'service' } },
  university: { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['classroom', 3], ['library', 1], ['office', 1]], need: ['reception', 'library'], cellW: [6, 10], fill: 'service' }, typical: { M: 'corridor', cells: [['classroom', 4], ['lab', 1], ['office', 2], ['library', .6]], need: ['classroom', 'office'], cellW: [6, 10], fill: 'service' } },
  lab: { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['lab', 3], ['office', 1], ['server', .5]], need: ['reception', 'lab'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['lab', 4], ['office', 1.5], ['server', .7], ['storage', .5]], need: ['lab', 'server'], cellW: [5, 8], fill: 'service' } },
  palace: { ground: { M: 'corridor', lobby: 'lobby', cells: [['ceremony', 1.5], ['dining', 1], ['library', 1], ['reception', 1]], need: ['ceremony', 'library'], cellW: [7, 12], fill: 'service' }, typical: { M: 'corridor', cells: [['guest', 3], ['study', 1], ['library', 1], ['treasury', .5], ['chamber', 1]], need: ['chamber', 'treasury'], cellW: [6, 10], fill: 'service' } },
  bunker: { ground: { M: 'corridor', lobby: 'guard', cells: [['barracks', 2], ['armory', 1], ['command', 1], ['mess', 1], ['storage', 1]], need: ['armory', 'command', 'barracks'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['barracks', 3], ['storage', 1], ['cell', 1], ['infirmary', 1]], need: ['barracks'], cellW: [5, 8], fill: 'service' } },
  barracks: { ground: { M: 'corridor', lobby: 'lobby', cells: [['barracks', 2], ['mess', 1], ['classroom', 1.5], ['armory', 1], ['office', 1]], need: ['armory', 'mess'], cellW: [6, 9], fill: 'service' }, typical: { M: 'corridor', cells: [['barracks', 4], ['office', 1], ['infirmary', .6], ['classroom', 1]], need: ['barracks'], cellW: [6, 9], fill: 'service' } },
  hq: { ground: { M: 'corridor', lobby: 'lobby', cells: [['command', 2], ['hq_office', 2], ['armory', .8], ['guard', .8], ['server', .6]], need: ['command', 'guard'], cellW: [6, 9], fill: 'service' }, typical: { M: 'corridor', cells: [['hq_office', 3], ['command', 1.5], ['meeting', 1], ['server', .6], ['cell', .5]], need: ['command', 'meeting'], cellW: [6, 9], fill: 'service' } },
};
/* casas (franjas laterales a un pasillo-vestíbulo) */
P.house = { ground: { M: 'hall', cells: [['living', 2], ['dining', 1], ['study', .6], ['storage', .3]], need: ['living', 'kitchen', 'bath'], cellW: [3.4, 5.5], fill: 'closet' }, typical: { M: 'hall', cells: [['bedroom', 4], ['study', .8], ['storage', .3]], need: ['bedroom', 'bath', 'bedroom'], cellW: [3.2, 5.2], fill: 'closet' } };
P.townhouse = { ground: { M: 'hall', cells: [['living', 2], ['dining', 1.2], ['study', 1], ['storage', .3]], need: ['living', 'kitchen', 'dining', 'bath'], cellW: [3.6, 6], fill: 'closet' }, typical: { M: 'hall', cells: [['bedroom', 4], ['study', 1], ['library', .5]], need: ['bedroom', 'bath', 'bedroom'], cellW: [3.4, 5.6], fill: 'closet' } };
P.farmhouse = { ground: { M: 'hall', cells: [['living', 2], ['dining', 1], ['bedroom', 2], ['storage', .6]], need: ['living', 'kitchen', 'bath', 'bedroom'], cellW: [3.4, 5.5], fill: 'closet' }, typical: P.house.typical };
P.shop_flats = { ground: { M: 'sales', cells: [['backroom', 2], ['office', 1], ['wc', .7], ['storage', 1]], need: ['wc', 'backroom'], cellW: [3, 6], fill: 'storage' }, typical: { M: 'corridor', cells: [['flat', 1]], cellW: [6, 9], unit: FLAT_UNIT, fill: 'service' } };
P.venue = { ground: { M: 'bar', cells: [['venue_kitchen', 2], ['wc', 1.2], ['storage', 1], ['office', .5]], need: ['venue_kitchen', 'wc', 'wc'], cellW: [3, 5], fill: 'storage' }, typical: { M: 'corridor', cells: [['hotel_room', 1]], cellW: [4.6, 6.5], unit: SUITE_UNIT, fill: 'service' } };
P.shop_unit = { ground: { M: 'sales', cells: [['backroom', 2], ['wc', .6], ['storage', .8]], need: ['backroom'], cellW: [2.2, 4], fill: 'storage' } };
P.venue_unit = { ground: { M: 'bar', cells: [['venue_kitchen', 2], ['wc', 1], ['storage', .6]], need: ['wc'], cellW: [2.2, 4], fill: 'storage' } };
/* Pulido 68: tipo de estancia principal segun el local (tienda de hilera o venue) */
export const VENUE_M = { cafe: 'cafe', arcade_cafe: 'cafe', kiosk: 'cafe', restaurant: 'restaurant', pub: 'bar', tavern: 'bar', biergarten: 'bar', izakaya: 'teahouse', teahouse: 'teahouse', club: 'clubfloor', cinema: 'cinema_hall', hotel: 'lobby' };
export const SHOP_TYPES = ['grocery', 'clothes', 'tech', 'pharmacy', 'bakery', 'flower', 'books', 'hardware'];
export const mainKindFor = (b) => (b && b.unit && b.unit.M) || (b && b.archetype === 'venue' && b.venueType && VENUE_M[b.venueType]) || null;
P.mall = { ground: { M: 'concourse', lobby: 'vestibule', cells: [['shop', 6], ['kiosk', 1]], need: ['shop'], cellW: [8, 13], fill: 'kiosk' }, typical: { M: 'concourse', cells: [['shop', 6], ['restaurant', 1.2]], need: ['restaurant'], cellW: [8, 13], fill: 'kiosk' } };
P.terminal = { ground: { M: 'checkin', lobby: 'vestibule', cells: [['shop', 2], ['office', 1.5], ['service', 1], ['waiting', 1.5]], need: ['office'], cellW: [8, 14], fill: 'service' }, typical: { M: 'waiting', cells: [['shop', 2], ['restaurant', 1], ['office', 1.5], ['waiting', 1]], need: ['restaurant'], cellW: [8, 14], fill: 'service' } };
/* naves diáfanas: eje = nave grande + anexo de servicio al fondo */
P.factory = { ground: { M: 'factory_floor', cells: [['annex_office', 2], ['locker', 1], ['canteen', 1], ['wc', 1], ['storage', 1]], need: ['annex_office', 'wc', 'canteen'], cellW: [4, 7], fill: 'storage' } };
P.warehouse = { ground: { M: 'mainhall', cells: [['annex_office', 1.5], ['wc', 1], ['locker', .8], ['storage', 1]], need: ['annex_office', 'wc'], cellW: [4, 7], fill: 'storage' } };
P.hangar = { ground: { M: 'hangar_floor', cells: [['annex_office', 2], ['locker', 1], ['storage', 1.4], ['wc', .8]], need: ['annex_office', 'locker', 'wc'], cellW: [4, 7], fill: 'storage' } };
P.mechbay = { ground: { M: 'mechbay', cells: [['annex_office', 2], ['locker', 1.4], ['storage', 1.4], ['wc', .8], ['canteen', .6]], need: ['annex_office', 'locker', 'wc'], cellW: [5, 8], fill: 'storage' } };
P.barn = { ground: { M: 'stall_row', cells: [['storage', 2], ['grain', 1]], need: ['storage'], cellW: [4, 7], fill: 'storage' } };
P.stable = { ground: { M: 'stall_row', cells: [['storage', 1]], need: [], cellW: [4, 7], fill: 'storage' } };
/* religiosos y de ceremonia: eje = nave + naves laterales + cabecera */
P.temple = { ground: { M: 'nave', aisle: 'engawa', front: 'genkan', head: 'altar', cells: [], need: [], cellW: [4, 7] } };
P.church = { ground: { M: 'nave', aisle: 'aisle', front: 'narthex', head: 'chancel', cells: [], need: [], cellW: [4, 7] } };
P.cathedral = { ground: { M: 'nave', aisle: 'aisle', front: 'narthex', head: 'chancel', cells: [], need: [], cellW: [4, 7] } };
P.imperial_hall = { ground: { M: 'ceremony', aisle: 'aisle', front: 'gate_hall', head: 'throne', cells: [], need: [], cellW: [4, 7] } };
P.domed_hall = { ground: { M: 'ceremony', aisle: 'aisle', front: 'narthex', head: 'chancel', cells: [], need: [], cellW: [4, 7] } };
P.parliament = { ground: { M: 'chamber', aisle: 'corridor', front: 'lobby', head: 'throne', cells: [], need: [], cellW: [4, 7] } };
/* patios (siheyuan, palacios, castillos, santuarios): bloques alrededor de un patio */
P.siheyuan = { court: { front: [['guest', 2], ['storage', 1]], side: [['bedroom', 3], ['study', 1]], rear: [['living', 3]], rearWings: [['bedroom', 1], ['kitchen', 1]], gate: 'gate_hall', patio: 'patio' } };
P.shrine = { court: { front: [['storage', 1], ['priest_room', 1]], side: [['priest_room', 2], ['storage', 1]], rear: [['shrine', 1]], rearWings: [['prayer', 1], ['storage', 1]], gate: 'gate_hall', patio: 'patio' } };
P.imperial_palace = { court: { front: [['guard', 1], ['reception', 1.4], ['archive', 1]], side: [['ceremony_wing', 2], ['library', 1], ['guest', 2], ['treasury', .6]], rear: [['throne', 1]], rearWings: [['feast', 1.6], ['chamber', 1.4]], gate: 'gate_hall', patio: 'patio' } };
P.jp_palace = { court: { front: [['guard', 1], ['reception', 1]], side: [['tatami_living', 2], ['prayer', 1], ['guest', 1]], rear: [['throne', 1]], rearWings: [['tatami_living', 1], ['kitchen_big', 1]], gate: 'gate_hall', patio: 'patio' } };
P.castle = { court: { front: [['guard', 2], ['cell', 1], ['storage', 1]], side: [['barracks', 3], ['kitchen_big', 1], ['armory', 1.2], ['storage', 1]], rear: [['feast', 1]], rearWings: [['chamber', 1.4], ['library', 1]], gate: 'gate_hall', patio: 'patio' } };
P.fortress = { court: { front: [['guard', 2], ['cell', 1]], side: [['barracks', 3], ['armory', 1.4], ['storage', 1], ['mess', 1]], rear: [['command', 1]], rearWings: [['barracks', 1], ['infirmary', 1]], gate: 'gate_hall', patio: 'patio' } };
/* torres: una sala por planta con el núcleo al fondo */
P.pagoda = { ground: { M: 'prayer', cells: [], fill: 'storage' }, typical: { M: 'prayer', cells: [], fill: 'storage' } };
P.jp_keep = { ground: { M: 'guard', cells: [], fill: 'storage' }, typical: { M: 'tatami_living', cells: [], fill: 'storage' }, top: { M: 'throne', cells: [], fill: 'storage' } };
P.gatehouse = { ground: { M: 'gate', cells: [], fill: 'guard' }, typical: { M: 'guard', cells: [], fill: 'storage' } };
P.control_tower = { ground: { M: 'lobby', cells: [], fill: 'service' }, typical: { M: 'office', cells: [], fill: 'service' }, top: { M: 'control', cells: [], fill: 'radar' } };
P.shed = { ground: { M: 'storage' } }; P.coop = { ground: { M: 'pen' } }; P.silo = { ground: { M: 'grain' } }; P.mill = { ground: { M: 'mill_room' } };
P.jp_house = { ground: { M: 'engawa', front: 'genkan', cells: [['tatami_living', 2], ['tatami', 2], ['kitchen', 1], ['bath', .8], ['wc', .6]], need: ['tatami_living', 'tatami', 'kitchen', 'bath'], cellW: [3.4, 5], fill: 'closet' } };
/* Pulido 76: hospital y comisaria (plano 'rows'; los elige plan.js cuando world.services marca el edificio) */
P.hospital = { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['waiting', 1.4], ['ward', 2.6], ['lab', 1], ['infirmary', 1], ['office', .8]], need: ['reception', 'waiting', 'ward', 'lab'], cellW: [5.5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['ward', 5], ['operating', 1.3], ['lab', .8], ['office', .8], ['infirmary', 1]], need: ['ward', 'operating'], cellW: [5.5, 8], fill: 'service' } };
P.police = { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['hq_office', 2], ['cell', 2.2], ['guard', .8], ['armory', .7], ['interrogation', .8]], need: ['reception', 'cell', 'armory', 'hq_office'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['hq_office', 3], ['meeting', 1.2], ['archive', 1], ['evidence', .7], ['cell', 1.2]], need: ['meeting', 'hq_office', 'cell'], cellW: [5, 8], fill: 'service' } };
/* Pulido 81: hotel, pension y cuartel (los elige plan.js cuando world.services marca el edificio) */
P.hotel = { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['restaurant', 2], ['bar', 1.2], ['office', .6], ['storage', .6]], need: ['reception', 'restaurant', 'bar'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['hotel_room', 1]], cellW: [4.6, 6.5], unit: SUITE_UNIT, fill: 'service' } };
P.inn = { ground: { M: 'corridor', lobby: 'lobby', cells: [['reception', 1], ['dining', 1.6], ['kitchen', 1], ['storage', .5]], need: ['reception', 'dining', 'kitchen'], cellW: [4.5, 7], fill: 'service' }, typical: { M: 'corridor', cells: [['hotel_room', 1]], cellW: [4, 5.6], unit: SUITE_UNIT, fill: 'service' } };
P.garrison = { ground: { M: 'corridor', lobby: 'guard', cells: [['command', 1], ['armory', 1], ['mess', 1.3], ['barracks', 2.4], ['infirmary', .6]], need: ['armory', 'mess', 'barracks', 'command'], cellW: [5, 8], fill: 'service' }, typical: { M: 'corridor', cells: [['barracks', 4], ['office', .8], ['storage', .7], ['infirmary', .6]], need: ['barracks'], cellW: [5, 8], fill: 'service' } };
export const PROGS = P;
export const progOf = (prog) => P[prog] || P.civic;
export const specOf = (prog, floor, nFloors) => { const p = progOf(prog), top = floor === nFloors - 1; return (floor === 0 && p.ground) || (top && p.top) || p.typical || p.ground; };
