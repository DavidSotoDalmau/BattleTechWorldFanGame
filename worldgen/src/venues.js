/* Locales de ocio y restauracion (Pulido 54): modulo PURO (sin three, sin DOM).
   Decide, con RNG propio `S('venues')`, que locales hay en la ciudad y los deja en `world.venues`:
   - 'unit'  : sustituye una tienda de una hilera `shop_row` (la geometria de la tienda se omite: `b.venueSlots[side] = [indices]`).
   - 'corner': edificio propio (archetype 'venue') en un solar libre junto a un cruce; se anade a `world.buildings`.
   - 'stall' : kiosco / food truck en una plaza (o en un solar pequeno libre).
   Cada local lleva su marco local (origen en el centro de la fachada, x a lo largo del muro, +z hacia la calle), mobiliario de terraza en
   coordenadas de mundo ya filtrado contra calzada, edificios, props, cruces y pasos de peatones, rotulos con nombre inventado, clientes y cola.
   `config.venues=false` no llama a este modulo: la ciudad es exactamente la de antes. */
import { parkObb } from './parks.js';
import { roadSdf } from './roadSdf.js';
import { shopSidesOf } from './frontSides.js';
import { shopRowLayout } from './mallGeo.js';
import { inEsplanade } from './castleRing.js';

/* ---------- tipos ---------- */
export const VENUE_TYPES = {
  cafe: { icon: 'cup', name: 'Cafeteria', kinds: ['unit', 'corner'], terr: { depth: 2.2, pitch: 1.7, set: 'round', chairs: 2, parasol: .8 }, bg: ['#3b2a20', '#1f4d4a', '#5a2d3a'], fg: '#f6e7c8' },
  restaurant: { icon: 'cutlery', name: 'Restaurante', kinds: ['unit', 'corner'], terr: { depth: 2.4, pitch: 2.0, set: 'square', chairs: 4, parasol: .6 }, bg: ['#6b1d1d', '#1d3b2a', '#2b2b45'], fg: '#ffe9b8' },
  pub: { icon: 'cocktail', name: 'Bar de copas', kinds: ['unit', 'corner'], terr: { depth: 1.2, pitch: 1.5, set: 'barrel', chairs: 2, parasol: 0 }, bg: ['#14121c', '#1c1116', '#10181f'], fg: '#ff9ad5' },
  club: { icon: 'note', name: 'Discoteca', kinds: ['unit', 'corner'], terr: null, bg: ['#0b0612', '#06101c', '#12060c'], fg: '#7df9ff' },
  izakaya: { icon: 'lantern', name: 'Izakaya', kinds: ['unit', 'corner'], terr: { depth: 1.5, pitch: 1.6, set: 'low', chairs: 2, parasol: 0 }, bg: ['#2a1a14', '#1a1f2e', '#33201a'], fg: '#ffd9a0' },
  teahouse: { icon: 'teapot', name: 'Teteria', kinds: ['unit', 'corner'], terr: { depth: 2.0, pitch: 1.7, set: 'round', chairs: 3, parasol: 0 }, bg: ['#7a1414', '#4a1010', '#5c1a12'], fg: '#ffd35a' },
  tavern: { icon: 'mug', name: 'Taberna', kinds: ['unit', 'corner'], terr: { depth: 1.5, pitch: 1.7, set: 'barrel', chairs: 2, parasol: 0, bench: true }, bg: ['#2b1b10', '#33241a', '#1f1812'], fg: '#f1c97a' },
  biergarten: { icon: 'mug', name: 'Cerveceria', kinds: ['unit', 'corner'], terr: { depth: 2.3, pitch: 2.1, set: 'long', chairs: 2, parasol: 0 }, bg: ['#1f3a28', '#2a3b1f', '#3a2a14'], fg: '#fff1c4' },
  arcade_cafe: { icon: 'cup', name: 'Cafe-teatro', kinds: ['unit', 'corner'], terr: { depth: 2.0, pitch: 1.8, set: 'round', chairs: 2, parasol: 0 }, bg: ['#5b2a14', '#3b2417', '#4a1d2a'], fg: '#ffe0a8' },
  kiosk: { icon: 'truck', name: 'Puesto de comida', kinds: ['stall'], terr: { depth: 2.6, pitch: 1.6, set: 'round', chairs: 2, parasol: 1 }, bg: ['#c0392b', '#2a9d8f', '#e9a23b'], fg: '#ffffff' },
  cinema: { icon: 'film', name: 'Cine-teatro', kinds: ['corner'], terr: null, bg: ['#120d1c', '#1c0d0d'], fg: '#ffd35a' },
  hotel: { icon: 'bed', name: 'Hotel', kinds: ['corner'], terr: null, bg: ['#1b2a3d', '#2d2a22'], fg: '#f2e6c8' },
};
/* tipos genericos (comparten todas las facciones) + seleccion con peso por identidad */
export const FACTION_MIX = {
  kurita: { izakaya: 6, cafe: 3, restaurant: 3, pub: 2, club: 2, cinema: 1, hotel: 1, kiosk: 3 },
  liao: { teahouse: 6, restaurant: 4, cafe: 2, pub: 1, club: 2, cinema: 1, hotel: 1, kiosk: 3 },
  davion: { tavern: 6, pub: 3, restaurant: 3, cafe: 2, club: 1, hotel: 1, cinema: .5, kiosk: 2 },
  steiner: { biergarten: 6, restaurant: 3, pub: 3, cafe: 3, club: 2, hotel: 1, cinema: 1, kiosk: 2 },
  marik: { arcade_cafe: 6, cafe: 3, restaurant: 3, pub: 2, club: 2, cinema: 2, hotel: 1, kiosk: 3 },
};
/* fraccion de tiendas de hilera sustituidas (unit) y probabilidad de aceptar un solar libre de esquina (corner) por tipo de distrito; 0 en industrial/militar/agricola/parque/espaciopuerto */
export const UNIT_P = { commercial: .2 };
export const CORNER_P = { commercial: .5, historical: .1, cultural: .1, residential_high: .1, residential_low: .08, government: 0 };
/* presupuesto de triangulos por local (fachada + terraza); los mide tests/venues.test.js */
export const FURN_TRIS = { table: 24, chair: 24, parasol: 30, barrel: 32, stool: 16, longtable: 24, bench: 24, low: 24, post: 12 };
export const BUDGET = { facade: 600, terrace: 400 };

/* ---------- nombres inventados ---------- */
const NAMES = {
  cafe: { all: ['Cafe Aurora', 'La Esquina', 'Taza Azul', 'Grano Dorado', 'Cafe Sol', 'Moka & Luna', 'El Rincon', 'Barista Norte', 'Cafe Brisa', 'La Cafetera', 'Aroma', 'Cafe Plaza', 'Tostado', 'Dulce Alba'],
    kurita: ['Kissaten Hoshi', 'Cafe Sakura', 'Hikari Coffee', 'Tsuki no Cha', 'Kohi-ya Ume'], liao: ['Cafe Loto', 'Yue Coffee', 'Cafe Jade', 'Bambu Cafe'], davion: ['The Gilded Cup', 'Cafe Lyonesse', 'The Rose Bean', 'Cafe Avalon'], steiner: ['Kaffeehaus Alster', 'Cafe Edelweiss', 'Konditorei Linde', 'Cafe Rhein'], marik: ['Cafe Soleado', 'Cafe del Sultan', 'Cafe Oasis', 'Cafe Mirador'] },
  restaurant: { all: ['Restaurante Meridiano', 'La Mesa Larga', 'El Granero', 'Casa Fortuna', 'Trattoria Nova', 'La Brasa', 'Restaurante Faro', 'El Pozo', 'La Cocina', 'Bistro Central', 'Mesa 12', 'Sabores'],
    kurita: ['Sushi Kaze', 'Ryotei Matsu', 'Ramen Tora', 'Tempura Fuji'], liao: ['Jade Dragon', 'Fenix Dorado', 'Cocina del Loto', 'Hotpot Dragon'], davion: ['The Golden Stag', 'Chez Lion', 'The Royal Table', 'Le Chateau'], steiner: ['Zum Goldenen Adler', 'Gasthaus Linde', 'Ratskeller', 'Restaurant Bernstein'], marik: ['Casa del Sol', 'Sultan Grill', 'La Hacienda', 'El Palmeral'] },
  pub: { all: ['The Red Lantern', 'Bar Cobalto', 'Copa Negra', 'Blue Hour', 'La Ultima', 'Bar Neon', 'Ginebra 21', 'The Velvet', 'Whisky Row', 'Bar Eclipse', 'Cocktails & Co', 'Amber Bar'],
    kurita: ['Bar Yoru', 'Neon Kitsune'], liao: ['Bar Luna Roja', 'Whisky Panda'], davion: ['The Crown & Lion', 'The Black Swan'], steiner: ['Bierstube Nord', 'Der Schwarze Bar'], marik: ['Bar Escorpion', 'Copa del Desierto'] },
  club: { all: ['Club Pulse', 'Disco Orbita', 'Club Vertigo', 'Neon Dome', 'Club Aurora', 'Club Strobe', 'Sala Fusion', 'Club Eclipse', 'Club Halo', 'Club Nova'],
    kurita: ['Club Oni', 'Club Hanabi'], liao: ['Club Fenix', 'Club Dragon'], davion: ['Club Excalibur', 'Club Camelot'], steiner: ['Club Eiswerk', 'Club Blitz'], marik: ['Club Escorpio', 'Club Sirocco'] },
  izakaya: { all: ['Izakaya Tsubaki', 'Izakaya Kaede', 'Chaya Murasaki', 'Izakaya Akari', 'Izakaya Tanuki', 'Chaya Sumire', 'Izakaya Hyotan', 'Izakaya Take'], kurita: [], liao: [], davion: [], steiner: [], marik: [] },
  teahouse: { all: ['Casa de Te Loto', 'Teteria Jazmin', 'Jiaozi Dorado', 'Te del Dragon', 'Casa de Te Bambu', 'Jiaozi Fortuna', 'Teteria Luna', 'Casa de Te Pivonia', 'Jiaozi Nube', 'Te Crisantemo'], kurita: [], liao: [], davion: [], steiner: [], marik: [] },
  tavern: { all: ['The Prancing Stag', 'The Iron Flagon', 'The Gilded Boar', 'The Rusty Anvil', 'The Green Man', 'The Mailed Fist', 'The Thistle Inn', 'The Hound & Hart', 'The Silver Chalice', 'The Old Drawbridge'], kurita: [], liao: [], davion: [], steiner: [], marik: [] },
  biergarten: { all: ['Biergarten Linde', 'Brauhaus Kastanie', 'Zum Hopfen', 'Bierhalle Nord', 'Brauhaus Adler', 'Gartenwirtschaft Eiche', 'Zur Braustube', 'Biergarten Alpen', 'Hofbrau Rhein', 'Zum Gambrinus'], kurita: [], liao: [], davion: [], steiner: [], marik: [] },
  arcade_cafe: { all: ['Cafe Teatro Soportal', 'Cafe del Arco', 'Cafe Cervantes', 'Cafe de las Musas', 'Cafe Teatro Alba', 'Cafe Portico', 'Cafe Gran Via', 'Cafe de la Lonja', 'Cafe Telon', 'Cafe Paseo'], kurita: [], liao: [], davion: [], steiner: [], marik: [] },
  kiosk: { all: ['Tacos Sol', 'Hot Dog Express', 'Fideos Rapidos', 'Crepes Nube', 'Churros Dulce', 'Kebab Rey', 'Burger Truck', 'Empanadas Ana', 'Brochetas', 'Helados Polo'], kurita: ['Takoyaki Taro', 'Yakitori Ken'], liao: ['Baozi Calientes', 'Fideos Dragon'], davion: ['Pies & Mash', 'Fish & Chips'], steiner: ['Bratwurst Hans', 'Pretzel Haus'], marik: ['Shawarma Oasis', 'Falafel Sol'] },
  cinema: { all: ['Cine Capitol', 'Teatro Odeon', 'Cine Lux', 'Teatro Apolo', 'Cine Regio', 'Teatro Metropol', 'Cine Palacio', 'Teatro Fenix'], kurita: [], liao: [], davion: [], steiner: [], marik: [] },
  hotel: { all: ['Hotel Mirador', 'Hotel Central', 'Gran Hotel Plaza', 'Hotel Aurora', 'Hotel Imperial', 'Hotel Nordeste', 'Hostal Paseo', 'Hotel Orion'], kurita: [], liao: [], davion: [], steiner: [], marik: [] },
};
const SUB = { izakaya: ['居酒屋', '茶屋'], teahouse: ['茶館', '餃子'], tavern: ['INN', 'ALEHOUSE'], biergarten: ['BIERGARTEN', 'BRAUEREI'], restaurant: ['RESTAURANTE', 'COCINA'], cafe: ['CAFE', 'COFFEE'], pub: ['BAR', 'COCKTAILS'], club: ['CLUB', 'DISCO'], arcade_cafe: ['CAFE-TEATRO'], kiosk: ['STREET FOOD'], cinema: ['CINE'], hotel: ['HOTEL'] };
export function venueName(type, faction, rng, used) {
  const N = NAMES[type], pool = [...N.all, ...(N[faction] || []), ...(N[faction] || [])], base = pool[Math.floor(rng.next() * pool.length)];
  let nm = base, k = 2; while (used.has(nm) && k < 6) { nm = rng.pick(pool); if (used.has(nm)) { nm = base + ' ' + ['II', 'III', 'IV', 'V'][k - 2]; k++; } }
  used.add(nm); return nm;
}

/* ---------- utilidades geometricas ---------- */
const rot2 = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; }; /* convencion de mundo: x*cos + z*sin, -x*sin + z*cos */
function sat(a, b) { const ax = [[a.tx, a.tz], [-a.tz, a.tx]], bx = [[b.tx, b.tz], [-b.tz, b.tx]], dx = b.x - a.x, dz = b.z - a.z;
  for (const q of ax.concat(bx)) { const ra = a.hw * Math.abs(q[0] * a.tx + q[1] * a.tz) + a.hd * Math.abs(q[0] * -a.tz + q[1] * a.tx), rb = b.hw * Math.abs(q[0] * b.tx + q[1] * b.tz) + b.hd * Math.abs(q[0] * -b.tz + q[1] * b.tx); if (Math.abs(dx * q[0] + dz * q[1]) > ra + rb) return false; } return true; }
const rectOf = (x, z, rot, w, d, g = 0) => ({ x, z, tx: Math.cos(rot), tz: -Math.sin(rot), hw: w / 2 + g, hd: d / 2 + g });

export function planVenues(world, rng, P = null, sc = null) { /* Pulido 57: sc = { max, rate } segun el tamano de ciudad */
  const F = world.faction, T = world.terrain, G = world.roads, hT = T.heightAt, mix = FACTION_MIX[F], opt = P || {}, mobile = !!P;
  const sdf = G._sdf || (G._sdf = roadSdf(G, T.size, 1.5)), used = new Set(), venues = [], stats = { unit: 0, corner: 0, stall: 0, byType: {}, furn: 0, people: 0 };
  const dType = (x, z) => { const d = world.districtAt(x, z); return d >= 0 ? world.districts[d].type : null; };
  /* nudos: cruces (grado >= 3) con su semiancho; los pasos de peatones estan a mw/2+3.5 del nudo */
  const deg = new Map(), mw = new Map(); for (const e of G.edges) for (const n of [e.a, e.b]) { deg.set(n, (deg.get(n) || 0) + 1); mw.set(n, Math.max(mw.get(n) || 0, e.width)); }
  const NK = 40, ngrid = new Map(); G.nodes.forEach((n, i) => { if ((deg.get(i) || 0) < 3 && !n.rb) return; const R = (mw.get(i) || 8) / 2 + 8.2, q = { x: n.x, z: n.z, R }; const k = Math.floor(n.x / NK) + ',' + Math.floor(n.z / NK); (ngrid.get(k) || ngrid.set(k, []).get(k)).push(q); });
  const nearNode = (x, z) => { for (let i = Math.floor((x - 30) / NK); i <= Math.floor((x + 30) / NK); i++) for (let j = Math.floor((z - 30) / NK); j <= Math.floor((z + 30) / NK); j++) for (const q of ngrid.get(i + ',' + j) || []) if (Math.hypot(q.x - x, q.z - z) < q.R) return true; return false; };
  /* props que bloquean (arboles, farolas, semaforos, coches aparcados...) */
  const PK = 16, pgrid = new Map(), PR = { tree: 1.0, lamp: .8, signal: .9, car: 2.6, garage: 3 };
  for (const p of world.props) { const r = PR[p.type]; if (!r) continue; const k = Math.floor(p.x / PK) + ',' + Math.floor(p.z / PK); (pgrid.get(k) || pgrid.set(k, []).get(k)).push([p.x, p.z, r]); }
  const propHit = (x, z, m) => { for (let i = Math.floor((x - 4) / PK); i <= Math.floor((x + 4) / PK); i++) for (let j = Math.floor((z - 4) / PK); j <= Math.floor((z + 4) / PK); j++) for (const q of pgrid.get(i + ',' + j) || []) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + m) return true; return false; };
  /* edificios */
  const BK = 48, bgrid = new Map(), put = (r) => { for (let i = Math.floor((r.x - 60) / BK); i <= Math.floor((r.x + 60) / BK); i++) for (let j = Math.floor((r.z - 60) / BK); j <= Math.floor((r.z + 60) / BK); j++) { const k = i + ',' + j; (bgrid.get(k) || bgrid.set(k, []).get(k)).push(r); } };
  const bhit = (r, skip) => { for (let i = Math.floor((r.x - 60) / BK); i <= Math.floor((r.x + 60) / BK); i++) for (let j = Math.floor((r.z - 60) / BK); j <= Math.floor((r.z + 60) / BK); j++) for (const q of bgrid.get(i + ',' + j) || []) if (q.id !== skip && sat(r, q)) return true; return false; };
  for (const b of world.buildings) { const r = rectOf(b.position.x, b.position.z, b.rotation, b.dimensions.width, b.dimensions.depth); r.id = b.id; put(r); }
  for (const p of world.parks || []) { const r = parkObb(p, 1.5); r.id = p.id; put(r); } /* Pulido 52+54: los parques son solares ocupados */
  const pointInB = (x, z, m) => { const l = bgrid.get(Math.floor(x / BK) + ',' + Math.floor(z / BK)); if (l) for (const q of l) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.tx + dz * q.tz) < q.hw + m && Math.abs(-dx * q.tz + dz * q.tx) < q.hd + m) return true; } return false; };
  const CS = world.castle, zones = world.zones || [];
  const freeSpot = (x, z) => hT(x, z) > 1.3 && sdf.at(x, z) >= 1.7 && !(CS && inEsplanade(CS, x, z, -1)) && !zones.some((q) => q.hard && Math.hypot(q.x - x, q.z - z) < q.r + 2);

  /* ---- mobiliario de terraza en el marco del local ---- */
  const fpts = []; /* mobiliario ya colocado: los solares nuevos no lo pisan */
  const furnHit = (r, m) => { for (const q of fpts) { const dx = q[0] - r.x, dz = q[1] - r.z; if (Math.abs(dx * r.tx + dz * r.tz) < r.hw + m && Math.abs(-dx * r.tz + dz * r.tx) < r.hd + m) return true; } return false; };
  const COL = ['#c9553d', '#3a6ea5', '#e9a23b', '#2a9d8f', '#7b4b94', '#e6e1d6', '#b8323b', '#4f7a3c'];
  const frameXform = (v) => { const a = v.rot, c = Math.cos(a), s = Math.sin(a); return (lx, lz) => [v.x + lx * c + lz * s, v.z - lx * s + lz * c]; };
  function furnish(v) {
    const T0 = VENUE_TYPES[v.type].terr; v.furn = []; v.people = []; v.queue = []; if (!T0 && v.type !== 'club') return;
    const W = frameXform(v), ok = (lx, lz, r = .45) => { const [x, z] = W(lx, lz); return freeSpot(x, z) && !propHit(x, z, r) && !pointInB(x, z, .25) && !nearNode(x, z); };
    let tris = 0; const add = (k, lx, lz, yaw, c) => { if (k !== 'post' && tris + FURN_TRIS[k] > BUDGET.terrace) return; tris += FURN_TRIS[k]; const [x, z] = W(lx, lz); v.furn.push({ k, x: +x.toFixed(2), z: +z.toFixed(2), y: +(hT(x, z) + .08).toFixed(2), yaw: +(yaw + v.rot).toFixed(3), c, l: [+lx.toFixed(2), +lz.toFixed(2)] }); };
    if (T0) {
      const half = (v.tw || v.w) / 2 - .45, n = Math.max(1, Math.floor((half * 2) / T0.pitch)), z0 = Math.min(T0.depth - .75, T0.set === 'long' ? .9 + 0 : T0.depth - .75), ccol = rng.pick(COL);
      for (let i = 0; i < n; i++) { const lx = (i - (n - 1) / 2) * T0.pitch; if (Math.abs(lx - v.door) < 1.15 && !v.noDoorGap) continue; const zt = T0.set === 'long' ? 1.15 : Math.max(1.05, z0);
        if (T0.set === 'long') { if (!ok(lx, zt + .2, .8) || !ok(lx, zt + 1.1, .5)) continue; add('longtable', lx, zt, 0, '#9a6a3a'); add('bench', lx - .55, zt, Math.PI / 2, '#7a5230'); add('bench', lx + .55, zt, -Math.PI / 2, '#7a5230'); if (rng.chance(.5)) add('parasol', lx, zt, 0, rng.pick(COL)); continue; }
        if (!ok(lx, zt, .85)) continue;
        const tk = T0.set === 'barrel' ? 'barrel' : T0.set === 'low' ? 'low' : 'table', tc = T0.set === 'barrel' ? '#6b4528' : T0.set === 'low' ? '#5a3a22' : '#e8e2d4';
        add(tk, lx, zt, 0, tc); const ck = T0.set === 'barrel' ? 'stool' : 'chair', nch = T0.chairs, offs = nch >= 4 ? [[-.62, 0], [.62, 0], [0, .62], [0, -.62]] : nch === 3 ? [[-.62, 0], [.62, 0], [0, .62]] : [[-.62, 0], [.62, 0]];
        if (T0.bench && rng.chance(.6)) { add('bench', lx, zt - .62, 0, '#7a5230'); add('stool', lx + .62, zt, 0, '#5a3a22'); } else for (const [dx, dz] of offs) { if (!ok(lx + dx, zt + dz, .3)) continue; add(ck, lx + dx, zt + dz, Math.atan2(-dx, -dz), ccol); }
        if (rng.chance(T0.parasol)) add('parasol', lx, zt, 0, rng.pick(COL)); }
    }
    if (v.type === 'club') { /* cola junto al muro, a un lado de la puerta */
      const dir = rng.chance(.5) ? 1 : -1, q0 = v.door + dir * 1.5; for (let i = 0; i < 8; i++) { const lx = q0 + dir * i * .8, lz = 1.15; if (Math.abs(lx) > (v.w / 2 + 5) || !ok(lx, lz, .3)) continue; const [x, z] = W(lx, lz); v.queue.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +(hT(x, z) + .08).toFixed(2), yaw: +(Math.atan2(v.door - lx, -lz) + v.rot).toFixed(3), s: i }); } }
  }
  /* los furn candidatos de sentarse: las sillas de las mesas */
  const finish = (v, name) => {
    v.name = name; v.sub = rng.pick(SUB[v.type]); v.bg = rng.pick(VENUE_TYPES[v.type].bg); v.fg = VENUE_TYPES[v.type].fg; v.icon = VENUE_TYPES[v.type].icon;
    v.signs = []; const W = frameXform(v), fh = v.fh, sw = Math.min(v.w - .8, v.type === 'kiosk' ? 3 : 9), sy = v.type === 'kiosk' ? 2.35 : v.signY ?? (fh - .8), sz = v.signZ ?? .44;
    { const [x, z] = W(v.signX || 0, sz); v.signs.push({ x: +x.toFixed(2), y: +(v.y + sy).toFixed(2), z: +z.toFixed(2), w: +sw.toFixed(2), h: v.type === 'kiosk' ? .7 : .85, yaw: +v.rot.toFixed(3) }); }
    if (['tavern', 'izakaya', 'pub', 'teahouse'].includes(v.type) && v.kind !== 'stall') { const lx = (v.w / 2 - .3) * (v.door > 0 ? -1 : 1), [x, z] = W(lx, 1.0); v.signs.push({ x: +x.toFixed(2), y: +(v.y + fh - 1.7).toFixed(2), z: +z.toFixed(2), w: .9, h: .9, yaw: +(v.rot + Math.PI / 2).toFixed(3) }); }
    furnish(v); for (const q of [...v.furn, ...v.queue]) fpts.push([q.x, q.z]); stats.furn += v.furn.length; venues.push(v); stats[v.kind]++; stats.byType[v.type] = (stats.byType[v.type] || 0) + 1; };
  const pickType = (kind, dtype) => { const lst = Object.entries(mix).filter(([t]) => VENUE_TYPES[t].kinds.includes(kind) && !(kind === 'unit' && t === 'club' && rng.chance(.75)) && !(dtype !== 'commercial' && (t === 'club' || t === 'cinema') && rng.chance(.7)));
    return rng.weighted(lst.map(([t, w]) => [t, w])); };
  let vid = 0; const nid = () => 'venue_' + String(++vid).padStart(4, '0');
  const cap = opt.max ?? (sc && sc.max) ?? 1e9, rate = (sc && sc.rate) || 1;

  /* ---- 1) sustitucion de tiendas de hilera ---- */
  for (const b of world.buildings) { if (venues.length >= cap) break; if (b.archetype !== 'shop_row') continue; const pu = UNIT_P[b.district] || 0; if (!pu) continue;
    let nb = 0, prev = ''; for (const side of shopSidesOf(b)) { const L = shopRowLayout(b, side); const th = side * Math.PI / 2;
      L.shops.forEach((s, idx) => { if (venues.length >= cap || nb >= 2 || !rng.chance(pu * rate)) return; let t = pickType('unit', b.district); if (t === prev) t = pickType('unit', b.district); prev = t;
        const a = b.rotation + th, [ox, oz] = rot2(s.cx, L.d / 2, a), v = { id: nid(), type: t, kind: 'unit', faction: F, building: b.id, slot: { side, idx }, x: b.position.x + ox, y: b.position.y, z: b.position.z + oz, rot: a, w: +s.w.toFixed(2), door: +s.door.toFixed(2), fh: L.fh, hgt: b.dimensions.height, seed: Math.floor(rng.next() * 1e9) };
        (b.venueSlots || (b.venueSlots = {}))[side] = [...(b.venueSlots[side] || []), idx]; nb++; finish(v, venueName(t, F, rng, used)); }); } }

  /* ---- 2) edificios propios en solares libres de esquina ---- */
  const DIM = { cafe: [8, 10, 8, 10, 1], restaurant: [10, 13, 10, 12, 1], pub: [9, 11, 9, 11, 2], club: [12, 16, 13, 16, 0], izakaya: [8, 10, 9, 11, 1], teahouse: [9, 11, 10, 12, 2], tavern: [10, 12, 10, 12, 2], biergarten: [12, 15, 11, 14, 1], arcade_cafe: [12, 15, 9, 11, 2], cinema: [14, 18, 15, 19, 0], hotel: [12, 16, 12, 15, 0] };
  const FH = 4.4, edges = G.edges.filter((e) => !e.bridge && e.width >= 6 && e.length > 34 && e.type !== 'pedestrian' && e.type !== 'military' && !G.nodes[e.a].rb && !G.nodes[e.b].rb).slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  const farM = mobile && opt.cx !== undefined ? (x, z) => Math.hypot(x - opt.cx, z - opt.cz) > opt.maxD : null;
  const lotStall = []; let nCorner = 0; const cornerCap = mobile ? (opt.corner ?? 4) : 1e9;
  for (const e of edges) { if (venues.length >= cap) break; const A = G.nodes[e.a], B = G.nodes[e.b], len = e.length, ux = (B.x - A.x) / len, uz = (B.z - A.z) / len;
    for (const end of [0, 1]) { const n = end ? e.b : e.a; if ((deg.get(n) || 0) < 3) continue;
      for (const side of [1, -1]) { if (venues.length >= cap || nCorner >= cornerCap) break; const nx = -uz * side, nz = ux * side, zdv = (mw.get(n) || e.width) / 2 + 3.5 + 3.6, px = end ? B.x - ux * zdv : A.x + ux * zdv, pz = end ? B.z - uz * zdv : A.z + uz * zdv, dt = dType(px + nx * 16, pz + nz * 16);
        const pc = CORNER_P[dt]; if (!pc || farM && farM(px, pz) || !rng.chance(pc)) continue; if (zdv > len / 2 - 3) continue;
        let t = pickType('corner', dt), dm = DIM[t], placed = false;
        for (const sc of [1, .85]) { if (placed) break; const w = (dm[0] + (dm[1] - dm[0]) * rng.next()) * sc, d = (dm[2] + (dm[3] - dm[2]) * rng.next()) * sc, off = e.width / 2 + 3 + 1.8 + d / 2, sc0 = end ? len - zdv - w / 2 : zdv + w / 2;
          const cx = A.x + ux * sc0 + nx * off, cz = A.z + uz * sc0 + nz * off, rot = Math.atan2(-nx, -nz), r = rectOf(cx, cz, rot, w, d); if (dType(cx, cz) !== dt) continue;
          let good = true; const nxs = Math.max(1, Math.ceil(w / 3)), nzs = Math.max(1, Math.ceil(d / 3)); let hmin = 1e9, hmax = -1e9;
          for (let i = 0; i <= nxs && good; i++) for (let j = 0; j <= nzs; j++) { const a = (i / nxs * 2 - 1) * w / 2, c = (j / nzs * 2 - 1) * d / 2, x = cx + r.tx * a - r.tz * c, z = cz + r.tz * a + r.tx * c, h = hT(x, z); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
            if (h < 1.3 || sdf.at(x, z) < 4.3 || (CS && inEsplanade(CS, x, z, -1)) || zones.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 2) || propHit(x, z, .6) || dType(x, z) === 'agricultural') { good = false; break; } }
          if (!good || hmax - hmin > 1.4 || bhit(rectOf(cx, cz, rot, w, d, .6)) || furnHit(rectOf(cx, cz, rot, w, d), .5)) continue;
          const [fx, fz] = [cx - nx * -d / 2 * -1, cz]; /* (no usado) */ void fx; void fz;
          const level = hT(cx - nx * (d / 2 + 1.2) * 0 + (-nx) * (d / 2 + 1.0), cz + (-nz) * (d / 2 + 1.0)) + .1, floors = t === 'club' ? rng.int(1, 3) : t === 'cinema' ? 2 : t === 'hotel' ? rng.int(3, 4) : dm[4] === 2 ? 2 : rng.int(1, 2), hgt = t === 'club' ? 4.8 * floors : t === 'cinema' ? rng.range(10, 13) : t === 'hotel' ? 3.6 * floors + 1.2 : FH + (floors - 1) * 3.4 + .4;
          const depth = Math.max(0, level - hmin), id = 'building_v' + String(vid + 1).padStart(3, '0'), vv = { id: nid(), type: t, kind: 'corner', faction: F, building: id, slot: null, x: 0, y: level, z: 0, rot, w: +w.toFixed(1), door: 0, fh: FH, floors, seed: Math.floor(rng.next() * 1e9) };
          const [fx2, fz2] = rot2(0, d / 2, rot); vv.x = cx + fx2; vv.z = cz + fz2;
          const bld = { id, faction: F, district: dt, districtId: world.districtAt(cx, cz), archetype: 'venue', venue: vv.id, venueType: t, position: { x: cx, y: level, z: cz }, rotation: rot, dimensions: { width: +w.toFixed(1), height: +hgt.toFixed(1), depth: +d.toFixed(1) },
            structure: { material: t === 'tavern' || t === 'izakaya' || t === 'teahouse' ? 'wood' : 'stucco', integrity: Math.round(w * d * hgt * .9), maxIntegrity: Math.round(w * d * hgt * .9), armor: 60 }, tactical: { blocksLineOfSight: true, coverValue: .8, traversable: false },
            destructionState: 'intact', foundation: { level: +level.toFixed(2), depth: +depth.toFixed(2) }, frontEdge: e.id, frontSides: [0], seed: Math.floor(rng.next() * 1e9) };
          world.buildings.push(bld); const rr = rectOf(cx, cz, rot, w, d); rr.id = id; put(rr); vv.hgt = hgt; nCorner++; placed = true; finish(vv, venueName(t, F, rng, used)); }
        if (!placed && lotStall.length < 40 && sdf.at(px + nx * 7, pz + nz * 7) > 3.4) lotStall.push({ e, A, ux, uz, nx, nz, end, len, zdv, dt }); } } }

  /* ---- 3) kioscos / food trucks: plazas primero, despues pequenos solares ---- */
  const nStall = cap - venues.length > 0 ? Math.min(mobile ? 2 : 10, cap - venues.length) : 0; let made = 0;
  const mkStall = (x, z, rot, plaza) => { if (made >= nStall) return false; const w = 3.6, d = 2.2, r = rectOf(x, z, rot, w + 3, d + 3);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const [ax, az] = rot2(i * (w + 2) / 2, j * (d + 2) / 2, rot); if (!freeSpot(x + ax, z + az) && !plaza) return false; if (propHit(x + ax, z + az, .5)) return false; }
    if (bhit(rectOf(x, z, rot, w, d, .5), plaza) || furnHit(rectOf(x, z, rot, w, d), .5)) return false; const [fx, fz] = rot2(0, d / 2, rot), v = { id: nid(), type: 'kiosk', kind: 'stall', faction: F, building: null, slot: null, x: x + fx, y: hT(x, z) + .08, z: z + fz, rot, w, tw: w + 3.2, door: 0, fh: 3.2, signY: 2.5, signZ: .1, seed: Math.floor(rng.next() * 1e9) }; void r;
    const vr = rectOf(x, z, rot, w, d); vr.id = v.id; put(vr); finish(v, venueName('kiosk', F, rng, used)); made++; return true; };
  for (const L of world.landmarks) { if (!['jp_plaza', 'civic_plaza', 'ceremonial_square'].includes(L.archetype) || (farM && farM(L.x, L.z))) continue; const pl = world.buildings.find((b) => b.landmark && b.key === L.key), pid = pl && pl.id;
    const hw = (L.w || (L.radius || 30) * 1.2) / 2 - 3.2, hd = (L.d || (L.radius || 30) * 1.0) / 2 - 3.2, rr = L.rot !== undefined ? L.rot : 0;
    for (const [lx, lz, fa] of [[-hw, -hd, 0], [hw, hd, Math.PI], [hw, -hd, 0], [-hw, hd, Math.PI]]) { const [ox, oz] = rot2(lx, lz, rr); if (made >= Math.min(nStall, mobile ? 2 : 6)) break; mkStall(L.x + ox, L.z + oz, rr + fa, pid); } }
  for (const s of lotStall) { if (made >= nStall) break; const t = s.end ? s.len - s.zdv - 2 : s.zdv + 2, off = s.e.width / 2 + 3 + 1.8 + 1.2; mkStall(s.A.x + s.ux * t + s.nx * off, s.A.z + s.uz * t + s.nz * off, Math.atan2(-s.nx, -s.nz), null); }

  /* ---- 4) clientes sentados (solo PC; <= 40 por ciudad) y cola de las discotecas ---- */
  const MAXSIT = mobile ? 0 : 40, sitters = [];
  if (MAXSIT) { const ch = []; venues.forEach((v) => { if (v.type === 'club') return; v.furn.forEach((f, i) => { if (f.k === 'chair' || f.k === 'stool' || f.k === 'bench') ch.push([v, i]); }); });
    for (let i = ch.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [ch[i], ch[j]] = [ch[j], ch[i]]; } /* mezcla determinista: reparte los clientes entre locales */
    const per = new Map(); for (const [v, i] of ch) { if (sitters.length >= MAXSIT) break; if ((per.get(v) || 0) >= 4 || !rng.chance(.5)) continue; per.set(v, (per.get(v) || 0) + 1); const f = v.furn[i]; sitters.push({ v: v.id, x: f.x, y: f.y, z: f.z, yaw: f.yaw, shirt: Math.floor(rng.next() * 12), skin: Math.floor(rng.next() * 6), hair: Math.floor(rng.next() * 8), pants: Math.floor(rng.next() * 6) }); } }
  for (const v of venues) { v.sitters = sitters.filter((s) => s.v === v.id).length; if (mobile) v.queue = []; }
  stats.people = sitters.length; stats.queue = venues.reduce((a, v) => a + v.queue.length, 0);
  /* mobiliario reducido en movil (sin mobiliario pesado: solo una fraccion) */
  if (mobile && opt.furnK !== undefined) for (const v of venues) { const keep = Math.ceil(v.furn.length * opt.furnK); stats.furn -= v.furn.length - keep; v.furn = v.furn.filter((f) => f.k === 'table' || f.k === 'barrel' || f.k === 'low' || f.k === 'longtable').slice(0, keep); }
  return { venues, stats, sitters };
}
