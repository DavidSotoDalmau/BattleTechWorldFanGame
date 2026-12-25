/* Pulido 50 · aerodromos (pista de cazas junto al espaciopuerto + aeropuerto civil) en una PERIFERIA pegada al borde de la ciudad.
   Regla dura: la ciudad no cambia. Todo esto se ejecuta DESPUES de generar calles/edificios/props, con su propio flujo de RNG
   (`airfield`), y solo toca el terreno FUERA del cuadrado de la ciudad (terrain.extend / flattenRect). Sin THREE: modelo puro.
   Sistema local de cada aerodromo: a = a lo largo de la pista (eje t, paralelo al borde del mundo), v = distancia hacia fuera desde el borde (eje n).
   Rumbo (heading) = atan2(dx, dz) como en traffic.js; los numeros de pista usan rumbo de brujula con norte = -z y este = +x. */
let HALF = 900; /* Pulido 57: se fija al medio lado de la ciudad al entrar en planAirfields */
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const AIRFIELD_SPEC = {
  fighter: { len: [700, 800], width: [42, 48], taxi: 16, vRun: 250, vFence: 70, depth: 420, dev: 42 },
  civil: { len: [1000, 1300], width: 45, taxi: 18, vRun: 400, vFence: 205, depth: 550, dev: 36 },
};
/* marco local: W(a,v) -> [x,z] */
export function makeFrame(n, uc, H0 = HALF) { const t = [-n[1], n[0]]; return { n, t, uc, W: (a, v) => [n[0] * (H0 + v) + t[0] * (uc + a), n[1] * (H0 + v) + t[1] * (uc + a)], head: Math.atan2(t[0], t[1]), rotN: Math.atan2(n[0], n[1]) }; }
const bearingNum = (dx, dz) => { const b = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360; return String(Math.round(b / 10) || 36).padStart(2, '0'); };

/* evalua un emplazamiento: cota L (media del borde en la puerta), desviacion del borde bajo la huella y fraccion de agua */
function evalSite(T, n, uc, LF, ag) {
  const f = makeFrame(n, uc), hs = []; let water = 0;
  for (let a = -LF / 2 - 120; a <= LF / 2 + 120; a += 30) { const [x, z] = f.W(a, 0), h = T.baseHeight(x, z); hs.push(h); if (h < .5) water++; }
  let s = 0, k = 0; for (let a = ag - 45; a <= ag + 45; a += 15) { const [x, z] = f.W(a, 0); s += T.baseHeight(x, z); k++; }
  const L = Math.max(3.5, s / k), dev = Math.max(...hs.map((h) => Math.abs(h - L)).sort((p, q) => q - p).slice(2, 3)); /* tercera mayor: tolera dos picos aislados */
  return { L, dev, water: water / hs.length, ok: s / k >= 2.2 };
}

export function planAirfields(world, rng) {
  HALF = world.terrain.size / 2;
  const T = world.terrain, F = { id: world.faction }, core = world.core, out = [], pad = world.buildings.find((b) => b.archetype === 'landing_pad');
  const R = { lenF: rng.next(), wF: rng.next(), lenC: rng.next(), seedF: rng.next(), seedC: rng.next(), tower: rng.next(), nF: rng.next(), nC: rng.next(), wind: rng.next() }; /* se consumen siempre, exista o no el aerodromo */
  const want = world.config && world.config.airfield; /* false: sin aerodromos (ciudad sola); 'fighter' | 'civil': solo uno */
  const stats = { fighter: null, civil: null }; let usedSide = null;
  const mk = (kind) => {
    const S = AIRFIELD_SPEC[kind], LF = kind === 'fighter' ? Math.round((S.len[0] + (S.len[1] - S.len[0]) * R.lenF) / 10) * 10 : Math.round((S.len[0] + (S.len[1] - S.len[0]) * R.lenC) / 10) * 10, WR = kind === 'fighter' ? Math.round(S.width[0] + (S.width[1] - S.width[0]) * R.wF) : S.width;
    let best = null;
    for (const n of SIDES) { if (usedSide && usedSide[0] === n[0] && usedSide[1] === n[1]) continue; const t = [-n[1], n[0]], lim = HALF - LF / 2 - 105, pu = pad ? pad.position.x * t[0] + pad.position.z * t[1] : 0, cu = core.x * t[0] + core.z * t[1];
      for (let uc = -lim; uc <= lim + .1; uc += 30) { const target = kind === 'fighter' ? pu : cu, ag = clamp(target - uc, -120, 120), ev = evalSite(T, n, uc, LF, ag); if (!ev.ok || ev.water > .04 || ev.dev > S.dev) continue;
        const g = makeFrame(n, uc).W(ag, 70), ref = kind === 'fighter' && pad ? pad.position : core, d = Math.hypot(g[0] - ref.x, g[1] - ref.z), sc = d + ev.dev * 6 + ev.water * 4000; if (!best || sc < best.sc) best = { n, uc, ag, ev, sc, d }; } }
    if (!best) { stats[kind] = { present: false, reason: 'sin borde llano/seco (desnivel del borde > ' + S.dev + ' m o agua en la huella) en ningun lado libre' }; return null; }
    usedSide = best.n; return { kind, S, LF, WR, ...best };
  };
  const plans = []; if (want !== false && want !== 'civil') { const p = mk('fighter'); if (p) plans.push(p); } if (want !== false && want !== 'fighter') { const p = mk('civil'); if (p) plans.push(p); }
  for (const P of plans) { const af = P.kind === 'fighter' ? layoutFighter(world, P, R) : layoutCivil(world, P, R); out.push(af); stats[P.kind] = { present: true, side: P.n.join(','), runwayLength: P.LF, level: +P.ev.L.toFixed(2), dev: +P.ev.dev.toFixed(1), distToRef: Math.round(P.d) }; }
  for (const af of out) connect(world, af, pad);
  return { airfields: out, stats, spawns: runwaySpawns(world, out) };
}

/* ---------- utilidades de disposicion ---------- */
function newAf(world, P, id) { const T = world.terrain, S = P.S, f = makeFrame(P.n, P.uc), L = P.ev.L, depth = S.depth;
  const ext = T.extend(P.n[0], P.n[1], depth, L); const af = { id, kind: P.kind, side: { nx: P.n[0], nz: P.n[1] }, frame: { n: f.n, t: f.t, uc: P.uc }, level: L, patch: { x0: ext.x0, x1: ext.x1, z0: ext.z0, z1: ext.z1, depth: ext.depth },
    runways: [], taxiways: [], aprons: [], tower: null, hangars: [], gates: [], buildings: [], aircraft: [], windsocks: [], parking: null, terminal: null, fence: null, access: null, lights: {}, linkedToPad: false, padDistance: 0, stats: {} };
  Object.defineProperty(af, '_f', { value: f, enumerable: false }); return af; }
const rect2 = (f, a0, a1, v0, v1) => [f.W(a0, v0), f.W(a1, v0), f.W(a1, v1), f.W(a0, v1)];
function pushBuilding(af, f, arch, a, v, w, d, h, face, extra = {}) { /* edificio con cara +z mirando a +n (face=1) o -n (-1); width a lo largo de la pista */
  const [x, z] = f.W(a, v), rot = face > 0 ? f.rotN : f.rotN + Math.PI; const b = { id: af.id + '_' + arch + '_' + af.buildings.length, archetype: arch, airfield: af.id, position: { x, y: af.level, z }, rotation: rot, dimensions: { width: w, height: h, depth: d }, tactical: { blocksLineOfSight: true, coverValue: .8, traversable: false }, structure: { material: 'steel', integrity: w * d * h * .05, maxIntegrity: w * d * h * .05, armor: 60 }, destructionState: 'intact', seed: 1000 + af.buildings.length * 17, a, v, ...extra };
  af.buildings.push(b); return b; }
function runwayOf(f, af, id, LF, WR, v, level) { const [x, z] = f.W(0, v), h = f.head, ux = f.t[0], uz = f.t[1], th = [f.W(-LF / 2, v), f.W(LF / 2, v)];
  return { id, x, z, length: LF, width: WR, heading: h, elevation: level, a: 0, v, surface: 'asphalt', threshold: [{ x: th[0][0], z: th[0][1], heading: h, number: bearingNum(ux, uz), end: 'a-' }, { x: th[1][0], z: th[1][1], heading: h + Math.PI, number: bearingNum(-ux, -uz), end: 'a+' }], ux, uz, corners: rect2(f, -LF / 2, LF / 2, v - WR / 2, v + WR / 2) }; }
const taxi = (id, kind, width, pts) => ({ id, kind, width, pts });

function finishTerrain(world, af, P, a0, a1, v0, v1) { /* nivela la banda del aerodromo (solo periferia) */
  const f = af._f, T = world.terrain, [cx, cz] = f.W((a0 + a1) / 2, (v0 + v1) / 2); T.flattenRect(cx, cz, f.t[0], f.t[1], (a1 - a0) / 2, (v1 - v0) / 2, af.level, 55); af.band = { a0, a1, v0, v1 }; }

/* ---------- pista de cazas ---------- */
function layoutFighter(world, P, R) {
  const af = newAf(world, P, 'airfield_fighter'), f = af._f, S = P.S, LF = P.LF, WR = P.WR, vR = S.vRun, vT = 168, TW = S.taxi, ag = P.ag, A = LF / 2 + 90;
  af.runways.push(runwayOf(f, af, 'rwy_f1', LF, WR, vR, af.level));
  /* calles de rodaje: paralela + 3 conectores + pasillo de salida a la puerta */
  const tL = LF / 2 - 40; af.taxiways.push(taxi('twy_f_par', 'parallel', TW, [f.W(-tL, vT), f.W(tL, vT)]));
  for (const a of [-LF / 2 + 65, 0, LF / 2 - 65]) af.taxiways.push(taxi('twy_f_c' + a, 'connector', TW, [f.W(a, vT), f.W(a, vR - WR / 2 + .5)]));
  af.taxiways.push(taxi('twy_f_gate', 'lane', TW, [f.W(ag, 160), f.W(ag, 70)]));
  /* rampa y puestos */
  af.aprons.push({ id: 'apron_f', x: f.W(0, 134)[0], z: f.W(0, 134)[1], a0: -250, a1: 250, v0: 108, v1: 160, heading: f.head, corners: rect2(f, -250, 250, 108, 160), stands: [] });
  for (let k = -3; k <= 3; k++) { const [x, z] = f.W(k * 66, 130); af.aprons[0].stands.push({ x, z, a: k * 66, v: 130, heading: Math.atan2(-f.n[0], -f.n[1]), size: 'fighter' }); }
  /* cobertizos de cazas (huecos libres alrededor de la puerta de rodaje) y puerta de vehiculos en un hueco */
  const slots = []; for (let a = -210; a <= 210; a += 60) slots.push(a); const keep = slots.filter((a) => Math.abs(a - ag) > 40);
  for (const a of keep) pushBuilding(af, f, 'hangar', a, 94, 26, 24, 11, 1, { role: 'shelter' });
  const gaps = []; for (let a = -180; a <= 180; a += 60) if (Math.abs(a - ag) > 70) gaps.push(a); const av = gaps.sort((p, q) => Math.abs(p - (ag + 100)) - Math.abs(q - (ag + 100)))[0] ?? (ag > 0 ? ag - 100 : ag + 100);
  const tSide = R.tower < .5 ? -1 : 1, aT = tSide * 285; af.tower = { ...pushBuilding(af, f, 'tower', aT, 118, 9, 9, 26, 1, { role: 'tower' }), height: 26 };
  /* cazas aparcados en la rampa */
  af.aprons[0].stands.forEach((s, i) => { if (((i * 5 + Math.floor(R.seedF * 9)) % 7) % 3 !== 2) af.aircraft.push({ x: s.x, z: s.z, y: af.level, heading: s.heading, kind: 'fighter', stand: i }); });
  /* mangas de viento, valla y puertas */
  af.windsocks.push(...[[-LF / 2 + 110, vR - 48], [LF / 2 - 110, vR + 48]].map(([a, v]) => ({ x: f.W(a, v)[0], z: f.W(a, v)[1] })));
  const v1 = vR + WR / 2 + 65; af.fence = { poly: [f.W(-A, 70), f.W(A, 70), f.W(A, v1), f.W(-A, v1)], a0: -A, a1: A, v0: 70, v1 };
  af.gates.push({ id: 'gate_taxi', type: 'taxi', width: 24, x: f.W(ag, 70)[0], z: f.W(ag, 70)[1], a: ag, v: 70, heading: Math.atan2(-f.n[0], -f.n[1]) }, { id: 'gate_vehicle', type: 'vehicle', width: 10, x: f.W(av, 70)[0], z: f.W(av, 70)[1], a: av, v: 70, heading: Math.atan2(-f.n[0], -f.n[1]) });
  finishTerrain(world, af, P, -A - 20, A + 20, 70, v1 + 10);
  af.lights = { edge: 'white', center: 'white', threshold: 'green', end: 'red', taxi: 'blue' }; af.ag = ag; af.av = av; af.apronGate = { x: f.W(ag, 160)[0], z: f.W(ag, 160)[1] };
  return af;
}

/* ---------- aeropuerto civil ---------- */
function layoutCivil(world, P, R) {
  const af = newAf(world, P, 'airfield_civil'), f = af._f, S = P.S, LF = P.LF, WR = S.width, vR = S.vRun, vT = 305, TW = S.taxi, A = LF / 2 + 90, FX = world.faction;
  af.runways.push(runwayOf(f, af, 'rwy_c1', LF, WR, vR, af.level));
  const tL = LF / 2 - 40; af.taxiways.push(taxi('twy_c_par', 'parallel', TW, [f.W(-tL, vT), f.W(tL, vT)]));
  for (const a of [-LF / 2 + 80, -LF / 6, LF / 6 + 40, LF / 2 - 80]) af.taxiways.push(taxi('twy_c_c' + Math.round(a), 'connector', TW, [f.W(a, vT), f.W(a, vR - WR / 2 + .5)]));
  af.aprons.push({ id: 'apron_c', x: f.W(0, 250)[0], z: f.W(0, 250)[1], a0: -270, a1: 270, v0: 205, v1: 296, heading: f.head, corners: rect2(f, -270, 270, 205, 296), stands: [] });
  for (let k = -2; k <= 2; k++) { const [x, z] = f.W(k * 88, 262); af.aprons[0].stands.push({ x, z, a: k * 88, v: 262, heading: Math.atan2(-f.n[0], -f.n[1]), size: 'airliner' }); }
  af.aprons.push({ id: 'apron_h', x: f.W(360, 268)[0], z: f.W(360, 268)[1], a0: 288, a1: 436, v0: 245, v1: 300, heading: f.head, corners: rect2(f, 288, 436, 245, 300), stands: [] });
  /* terminal: sala principal (estilo por faccion), ala de embarque, pasarelas, torre, hangares y aparcamiento */
  const style = { kurita: 'curved_jp', liao: 'pavilion', davion: 'neoclassical', steiner: 'industrial', marik: 'modern' }[FX] || 'modern';
  af.terminal = { style, main: pushBuilding(af, f, 'terminal_main', 0, 159, 170, 46, 20, -1, { role: 'terminal', style }), concourse: pushBuilding(af, f, 'terminal_wing', 0, 195, 470, 20, 12, 1, { role: 'concourse', style }) };
  af.gates.length = 0; af.bridges = af.aprons[0].stands.map((s, i) => { const [x, z] = f.W(s.a, 206); return { x, z, a: s.a, v: 206, len: 30, heading: f.rotN, stand: i }; });
  af.tower = { ...pushBuilding(af, f, 'tower', -300, 228, 11, 11, 36, 1, { role: 'tower' }), height: 36 };
  pushBuilding(af, f, 'hangar', 330, 222, 56, 42, 18, 1, { role: 'hangar' }); pushBuilding(af, f, 'hangar', 400, 222, 56, 42, 18, 1, { role: 'hangar' });
  af.parking = { a0: -135, a1: 135, v0: 76, v1: 132, corners: rect2(f, -135, 135, 76, 132), cars: [] };
  const pr = (i) => { const x = Math.sin((i + 1) * 91.7 + R.seedC * 40) * 43758.5453; return x - Math.floor(x); }; let ci = 0;
  for (let row = 0; row < 4; row++) for (let a = -120; a <= 120; a += 6) { if (row === 0 && Math.abs(a) < 10) continue; if (pr(ci++) < .42) continue; const v = 84 + row * 13, [x, z] = f.W(a, v); af.parking.cars.push({ x, z, heading: f.rotN, color: Math.floor(pr(ci++) * 8) }); }
  af.aprons[0].stands.forEach((s, i) => { if (i !== 1 && i !== 3 || R.seedC > .5) af.aircraft.push({ x: s.x, z: s.z, y: af.level, heading: s.heading, kind: 'airliner', stand: i }); });
  af.windsocks.push(...[[-LF / 2 + 130, vR - 52], [LF / 2 - 130, vR + 52]].map(([a, v]) => ({ x: f.W(a, v)[0], z: f.W(a, v)[1] })));
  const v1 = vR + WR / 2 + 65; af.fence = { poly: [f.W(-A, 205), f.W(A, 205), f.W(A, v1), f.W(-A, v1)], a0: -A, a1: A, v0: 205, v1 };
  af.gates.push({ id: 'gate_vehicle', type: 'vehicle', width: 12, x: f.W(0, 70)[0], z: f.W(0, 70)[1], a: 0, v: 70, heading: Math.atan2(-f.n[0], -f.n[1]) }, { id: 'gate_service', type: 'service', width: 10, x: f.W(-440, 205)[0], z: f.W(-440, 205)[1], a: -440, v: 205, heading: Math.atan2(-f.n[0], -f.n[1]) });
  finishTerrain(world, af, P, -A - 20, A + 20, 70, v1 + 10);
  af.lights = { edge: 'white', center: 'white', threshold: 'green', end: 'red', taxi: 'blue' }; af.av = 0;
  return af;
}

/* ---------- conexion con la ciudad: carretera de acceso y calle de rodaje al espaciopuerto ---------- */
function connect(world, af, pad) {
  const T = world.terrain, f = af._f, G = world.roads, sdf = G._sdf;
  /* 1) carretera de acceso: de la puerta de vehiculos al nodo/calzada mas cercana */
  const gv = af.gates.find((g) => g.type === 'vehicle'), st = f.W(gv.a, gv.v - 8), r = route(world, af, { start: st, hw: 4.5, goal: (x, z) => sdf.at(x, z) < 1.5, cell: 4 });
  if (r) { let pts = [f.W(gv.a, gv.v + (af.kind === 'civil' ? 6 : 12)), f.W(gv.a, gv.v), ...r.pts]; pts = chaikin(pts, 1); const end = pts[pts.length - 1]; let nid = -1, bd = 1e18; G.nodes.forEach((nd, i) => { const d = Math.hypot(nd.x - end[0], nd.z - end[1]); if (d < bd) { bd = d; nid = i; } });
    af.access = { pts, width: 9, gate: gv.id, nodeId: nid, nodeDist: Math.round(bd), length: Math.round(polyLen(pts)), crossings: r.crossings }; }
  /* 2) calle de rodaje a la puerta del espaciopuerto (solo la base de cazas) */
  if (af.kind === 'fighter' && pad) {
    const w = pad.dimensions.width, d = pad.dimensions.depth, c = Math.cos(pad.rotation), s = Math.sin(pad.rotation), P = pad.position, toW = (lx, lz) => [P.x + c * lx + s * lz, P.z - s * lx + c * lz], fz = d / 2 + 2, g0 = toW(0, fz), s0 = toW(0, fz + 14), a = af.apronGate; const tg = af.gates.find((g) => g.type === 'taxi');
    let r2 = route(world, af, { start: f.W(tg.a, tg.v - 8), hw: 8, goal: (x, z) => Math.hypot(x - s0[0], z - s0[1]) < 7, cell: 4, pad });
    if (!r2) r2 = route(world, af, { start: f.W(tg.a, tg.v - 8), hw: 8, goal: (x, z) => Math.hypot(x - s0[0], z - s0[1]) < 7, cell: 4, pad, margin: 420 }); /* Pulido 51: reintento con caja de busqueda mas ancha (rodeo por otro lado de los edificios) */
    if (r2) { let pts = [f.W(tg.a, 160), f.W(tg.a, 70), ...r2.pts, s0, g0]; pts = chaikin(pts, 1); af.taxiways.push(taxi('twy_f_pad', 'link', 16, pts)); af.linkedToPad = true; af.padLink = { length: Math.round(polyLen(pts)), crossings: r2.crossings, minClear: r2.minClear, steep: r2.steep }; }
    else af.padLink = null;
    af.padDistance = Math.round(Math.hypot(af.runways[0].x - P.x, af.runways[0].z - P.z));
    /* hangares del anillo del espaciopuerto enlazados: puerta a menos de 55 m de la calle de rodaje */
    if (af.linkedToPad) { const lk = af.taxiways[af.taxiways.length - 1].pts; af.ringHangars = world.buildings.filter((b) => b.padRing && b.archetype === 'hangar').filter((b) => { const fx = b.position.x + Math.sin(b.rotation) * (b.dimensions.depth / 2 + 4), fz2 = b.position.z + Math.cos(b.rotation) * (b.dimensions.depth / 2 + 4); return lk.some((q) => Math.hypot(q[0] - fx, q[1] - fz2) < 55); }).map((b) => b.id); }
  }
  af.bounds = bounds(af);
}
const polyLen = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
function chaikin(pts, it) { for (let k = 0; k < it; k++) { const n = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; n.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } n.push(pts[pts.length - 1]); pts = n; } return pts; }
function bounds(af) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of af.fence.poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } return { x0, x1, z0, z1 }; }

/* Dijkstra en rejilla fina: evita edificios, props, hitos, agua, pendientes, campos y las estructuras del propio aerodromo; cruzar calzadas cuesta.
   Devuelve { pts, crossings, minClear } o null. Niveles de margen: 0 normal, 1 reducido, 2 minimo. */
function route(world, af, o) {
  const T = world.terrain, G = world.roads, sdf = G._sdf, f = af._f, CELL = o.cell, hw = o.hw, [sx, sz] = o.start;
  /* caja de busqueda: alrededor de la ciudad cercana, nunca fuera del mundo (ciudad + periferias) */
  const gx = o.pad ? o.pad.position.x : (G.nodes[0] ? sx : sx), gz = o.pad ? o.pad.position.z : sz; const near = G.nodes.filter((n) => Math.hypot(n.x - sx, n.z - sz) < 420); const cxs = o.pad ? [sx, gx] : near.map((n) => n.x).concat([sx]), czs = o.pad ? [sz, gz] : near.map((n) => n.z).concat([sz]);
  const M = o.margin || (o.pad ? 215 : 160), bx0 = Math.min(...cxs) - M, bx1 = Math.max(...cxs) + M, bz0 = Math.min(...czs) - M, bz1 = Math.max(...czs) + M, W = Math.ceil((bx1 - bx0) / CELL), H = Math.ceil((bz1 - bz0) / CELL), N = W * H;
  const cx = (i) => bx0 + (i + .5) * CELL, cz = (j) => bz0 + (j + .5) * CELL, ci = (x) => Math.floor((x - bx0) / CELL), cj = (z) => Math.floor((z - bz0) / CELL);
  const solid = new Uint8Array(N), propB = new Uint8Array(N), padZone = o.pad;
  const markCircle = (arr, x, z, r) => { for (let j = Math.max(0, cj(z - r)); j <= Math.min(H - 1, cj(z + r)); j++) for (let i = Math.max(0, ci(x - r)); i <= Math.min(W - 1, ci(x + r)); i++) { const dx = cx(i) - x, dz = cz(j) - z; if (dx * dx + dz * dz <= r * r) arr[j * W + i] = 1; } };
  const lvlArr = [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)]; /* bloqueo por nivel de margen */
  const MG = [hw + 3, hw + 1.2, hw + .2, hw + .2];
  for (const b of world.buildings) { if (b === padZone) continue; const R0 = Math.hypot(b.dimensions.width, b.dimensions.depth) / 2 + MG[0] + 2; if (b.position.x < bx0 - R0 || b.position.x > bx1 + R0 || b.position.z < bz0 - R0 || b.position.z > bz1 + R0) continue; const c = Math.cos(b.rotation), s = Math.sin(b.rotation);
    for (let j = Math.max(0, cj(b.position.z - R0)); j <= Math.min(H - 1, cj(b.position.z + R0)); j++) for (let i = Math.max(0, ci(b.position.x - R0)); i <= Math.min(W - 1, ci(b.position.x + R0)); i++) { const dx = cx(i) - b.position.x, dz = cz(j) - b.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; for (let L = 0; L < 4; L++) if (Math.abs(lx) < b.dimensions.width / 2 + MG[L] && Math.abs(lz) < b.dimensions.depth / 2 + MG[L]) lvlArr[L][j * W + i] = 1; } }
  const PR = [hw + 1.5, hw * .7, hw * .35, hw * .35];
  for (const p of world.props) { if (p.x < bx0 || p.x > bx1 || p.z < bz0 || p.z > bz1) continue; for (let L = 0; L < 4; L++) markCircle(lvlArr[L], p.x, p.z, p.type === 'lamp' || p.type === 'signal' ? PR[L] * .8 : PR[L]); }
  for (const q of world.zones) { if (padZone && Math.hypot(q.x - padZone.position.x, q.z - padZone.position.z) < 1) continue; for (let L = 0; L < 4; L++) markCircle(lvlArr[L], q.x, q.z, q.r + (L >= 2 ? 0 : hw * .5)); }
  for (const q of world.landmarks) if (!(padZone && Math.hypot(q.x - padZone.position.x, q.z - padZone.position.z) < 1) && false) markCircle(lvlArr[0], q.x, q.z, q.radius);
  /* estructuras de los aerodromos ya construidos (excepto el de esta ruta: se sortea por el pasillo, solo bloquea su rectangulo cerrado salvo las puertas) */
  const other = (world._afTmp || []); for (const a2 of other) if (a2 !== af) { const bb = a2.bounds || bounds(a2); for (let j = Math.max(0, cj(bb.z0 - 20)); j <= Math.min(H - 1, cj(bb.z1 + 20)); j++) for (let i = Math.max(0, ci(bb.x0 - 20)); i <= Math.min(W - 1, ci(bb.x1 + 20)); i++) for (let L = 0; L < 4; L++) lvlArr[L][j * W + i] = 1; }
  /* el propio recinto: bloquear el interior del rectangulo del aerodromo fuera del pasillo de la puerta */
  const farm = world.farmland && world.farmland.farms.length ? world.farmland : null;
  const roadC = new Uint8Array(N), okT = new Uint8Array(N * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = cx(i), z = cz(j), k = j * W + i; if (!T.inWorld(x, z)) { okT[k * 4] = okT[k * 4 + 1] = okT[k * 4 + 2] = okT[k * 4 + 3] = 2; continue; } const h = T.heightAt(x, z), sl = T.slopeAt(x, z); if (sdf.at(x, z) < 1.5 + hw * .0) roadC[k] = 1;
    const fm = farm && farm.occupied(x, z, 4) ? 1 : 0; for (let L = 0; L < 4; L++) okT[k * 4 + L] = h < 1.4 || sl > [.09, .13, .18, .28][L] || fm ? 2 : 0; }
  /* rectangulo vallado del aerodromo: transitable solo desde la puerta (por simplicidad, el rectangulo entero es zona 'dentro': se entra por el pasillo recto de salida) */
  const inFence = (x, z) => { const [a, v] = [(x - (f.n[0] * HALF + 0)) , 0]; const aa = (x * f.t[0] + z * f.t[1]) - f.uc, vv = (x * f.n[0] + z * f.n[1]) - HALF; return aa >= af.fence.a0 - 6 && aa <= af.fence.a1 + 6 && vv >= af.fence.v0 - 4 && vv <= af.fence.v1 + 6; };
  for (let lvl = 0; lvl < 4; lvl++) {
    const si = clampI(ci(sx), 0, W - 1) + clampI(cj(sz), 0, H - 1) * W, dist = new Float64Array(N).fill(1e18), prev = new Int32Array(N).fill(-1), heap = [[0, si]]; dist[si] = 0;
    const push = (e) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    /* Pulido 53: el rectangulo del espaciopuerto (valla + margen) es un obstaculo para la calle de rodaje: solo se entra por el corredor recto de la puerta (+z local) */
    const padBlk = o.pad ? (() => { const P = o.pad.position, c = Math.cos(o.pad.rotation), s = Math.sin(o.pad.rotation), fw = o.pad.dimensions.width / 2 + 2 + hw + 4, fd = o.pad.dimensions.depth / 2 + 2, fdm = fd + hw + 4; return (x, z) => { const dx = x - P.x, dz = z - P.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (!(Math.abs(lx) < fw && Math.abs(lz) < fdm)) return false; return !(lz >= fd - .5 && Math.abs(lx) <= 9); }; })() : null;
    const free = (k, x, z) => !(okT[k * 4 + lvl] || lvlArr[lvl][k]) && !inFence(x, z) && !(padBlk && padBlk(x, z)); let goal = -1;
    while (heap.length) { const [dd, u] = pop(); if (dd > dist[u]) continue; const i = u % W, j = (u / W) | 0, x = cx(i), z = cz(j); if (u !== si && o.goal(x, z)) { goal = u; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue; const v = ni + nj * W, nx = cx(ni), nz = cz(nj);
        const isGoal = o.goal(nx, nz); if (!isGoal && !free(v, nx, nz)) continue; if (isGoal && okT[v * 4 + lvl] === 2) continue;
        if (di && dj) { const a1 = (i + di) + j * W, a2 = i + (j + dj) * W; if (!free(a1, cx(i + di), cz(j)) || !free(a2, cx(i), cz(j + dj))) continue; }
        const step = Math.hypot(di, dj) * CELL * (1 + T.slopeAt(nx, nz) * 4) + (roadC[v] ? 14 : 0) + (di && dj ? .4 : 0), nd = dd + step; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } } }
    if (goal < 0) continue;
    const cells = []; for (let u = goal; u >= 0; u = prev[u]) cells.push([cx(u % W), cz((u / W) | 0)]); cells.reverse();
    /* simplifica puntos colineales (cada 3 celdas) conservando extremos */
    const pts = cells.filter((q, i) => i === 0 || i === cells.length - 1 || i % 3 === 0), crossings = cells.reduce((n, q, i) => n + (i && roadC[ci(q[0]) + cj(q[1]) * W] && !roadC[ci(cells[i - 1][0]) + cj(cells[i - 1][1]) * W] ? 1 : 0), 0);
    return { pts, crossings, minClear: +(Math.max(0, MG[lvl] - hw)).toFixed(1), level: lvl, steep: lvl === 3 };
  }
  return null;
}
const clampI = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- puntos de aparicion ---------- */
function runwaySpawns(world, afs) {
  const out = [];
  for (const af of afs) { const r = af.runways[0], f = af._f, th = r.threshold[0], fwd = [f.t[0], f.t[1]];
    out.push({ airfield: af.id, kind: 'player', where: 'runway', x: th.x + fwd[0] * 30 + f.n[0] * 6, y: af.level + 1, z: th.z + fwd[1] * 30 + f.n[1] * 6, heading: r.heading });
    out.push({ airfield: af.id, kind: 'fighter', where: 'threshold', x: th.x + fwd[0] * 60, y: af.level + .5, z: th.z + fwd[1] * 60, heading: r.heading, runway: r.id });
    const st = af.aprons[0].stands; const s0 = st[Math.floor(st.length / 2)];
    out.push({ airfield: af.id, kind: 'vtol', where: 'apron', x: s0.x, y: af.level + .6, z: s0.z, heading: s0.heading }); const s1 = st[0];
    out.push({ airfield: af.id, kind: 'mech', where: 'apron', x: s1.x, y: af.level + .1, z: s1.z, heading: s1.heading }); }
  return out;
}

/* ---------- consultas ---------- */
/* ¿(x,z) esta dentro de alguna pista (con margen m)? devuelve {airfield, runway} o null */
export function onRunway(world, x, z, m = 0) { for (const af of world.airfields || []) for (const r of af.runways) { const dx = x - r.x, dz = z - r.z, a = dx * r.ux + dz * r.uz, b = -dx * r.uz + dz * r.ux; if (Math.abs(a) <= r.length / 2 + m && Math.abs(b) <= r.width / 2 + m) return { airfield: af, runway: r }; } return null; }
export function airfieldAt(world, x, z, m = 0) { for (const af of world.airfields || []) { const b = af.bounds; if (b && x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m) return af; } return null; }
/* rectangulos (cajas orientadas) de todo lo construido de los aerodromos: pistas, rodajes, rampas, edificios, para pruebas de solape */
export function airfieldBoxes(af) { const out = []; for (const r of af.runways) out.push({ id: r.id, type: 'runway', pts: r.corners }); for (const b of af.buildings) { const c = Math.cos(b.rotation), s = Math.sin(b.rotation), hw = b.dimensions.width / 2, hd = b.dimensions.depth / 2; out.push({ id: b.id, type: 'building', pts: [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [b.position.x + lx * c + lz * s, b.position.z - lx * s + lz * c]) }); } return out; }

/* Tramos de valla (con huecos en las puertas): [{x,z,rot,len,x0,z0,x1,z1}] ; rot al estilo de los edificios (eje local x a lo largo del tramo) */
export function fencePieces(af) {
  const f = af._f, Fz = af.fence, out = [], sides = [{ p: (s) => f.W(Fz.a0 + s, Fz.v0), len: Fz.a1 - Fz.a0, key: (g) => (g.v === Fz.v0 ? g.a - Fz.a0 : null) }, { p: (s) => f.W(Fz.a1, Fz.v0 + s), len: Fz.v1 - Fz.v0, key: () => null }, { p: (s) => f.W(Fz.a1 - s, Fz.v1), len: Fz.a1 - Fz.a0, key: () => null }, { p: (s) => f.W(Fz.a0, Fz.v1 - s), len: Fz.v1 - Fz.v0, key: () => null }];
  for (const sd of sides) { const gaps = af.gates.map((g) => ({ c: sd.key(g), w: g.width })).filter((g) => g.c !== null).sort((p, q) => p.c - q.c); let s0 = 0; const cuts = [];
    for (const g of gaps) { cuts.push([s0, g.c - g.w / 2]); s0 = g.c + g.w / 2; } cuts.push([s0, sd.len]);
    for (const [a, b] of cuts) { if (b - a < 1) continue; const p0 = sd.p(a), p1 = sd.p(b), dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz); out.push({ x: (p0[0] + p1[0]) / 2, z: (p0[1] + p1[1]) / 2, rot: Math.atan2(-dz, dx), len, x0: p0[0], z0: p0[1], x1: p1[0], z1: p1[1] }); } }
  return out;
}
