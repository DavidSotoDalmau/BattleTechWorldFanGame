/* Perfil movil de WorldGen (funciones puras, sin DOM ni three).
   El perfil de escritorio NO usa nada de este archivo: todo recorte cuelga de profile.mobile === true (por defecto false).
   Objetivo: Xiaomi Redmi 13 (Helio G91-Ultra, Mali-G52 MC2): <=500k triangulos visibles, <=100 draw calls, 30 fps, sin sombras ni postproceso. */
export const MOBILE_PROFILE = Object.freeze({
  mobile: true, name: 'movil', quality: 'low',
  radius: 330,            /* radio (m) alrededor del nucleo urbano que se genera y dibuja */
  maxBuildings: 330,
  maxCars: 24, maxPeds: 24, maxShoppers: 14, carModels: 3,
  maxTrees: 260, maxLamps: 110, maxParked: 36, maxFences: 120, maxSignals: 24, maxGarages: 20,
  dprMax: 1, resMin: .55, fpsCap: 30,
  terrainStride: 3, terrainBias: .08, chunk: 300, lodDist: 150, fogNear: 120, fogFar: 760,
  winCell: 64, aerial: [230, 300, 330],
  kindMap: { wood: 'plain', metal: 'plain', floor: 'plain', plank: 'plain' },
  budget: { tris: 500000, draws: 100, geoMB: 60, texMB: 40 },
});
export const DESKTOP_PROFILE = Object.freeze({ mobile: false, name: 'escritorio' });

/* Deteccion pura. env = { search, userAgent, maxTouchPoints, width, height, coarse, file }.
   force: '?movil=1' (o indexphone.html) activa; '?movil=0' desactiva. La heuristica NO activa nada por si sola (suggest) en index.html. */
export function parseMovilParam(search = '') { const m = /[?&]movil=([^&#]*)/.exec(search || ''); return m ? (m[1] === '1' || m[1] === 'true' || m[1] === 'si' ? 1 : 0) : null; }
export function looksLikePhone(env = {}) {
  const ua = env.userAgent || '', touch = (env.maxTouchPoints || 0) > 0 || !!env.coarse, narrow = Math.min(env.width || 9999, env.height || 9999) <= 520;
  return touch && narrow && /Android.*Mobile|iPhone|iPod|Mobile Safari|Redmi|Pixel/i.test(ua);
}
/* devuelve { mobile, suggest }: mobile solo por forzado explicito o por ser el archivo indexphone.html; suggest = mostrar aviso opcional */
export function detectMobile(env = {}) {
  const p = parseMovilParam(env.search);
  if (p === 0) return { mobile: false, suggest: false };
  if (p === 1 || env.file === 'phone') return { mobile: true, suggest: false };
  return { mobile: false, suggest: looksLikePhone(env) };
}

/* Ajusta el perfil segun las capacidades del GPU (renderer.capabilities) y el nivel de reintento (0..3). Devuelve un perfil nuevo. */
export function adaptProfile(base = MOBILE_PROFILE, caps = {}, level = 0) {
  const p = { ...base, kindMap: { ...base.kindMap }, budget: { ...base.budget } }, mt = caps.maxTextureSize || 4096;
  if (mt < 4096) { p.winCell = 48; }
  if ((caps.maxVertexUniforms || 256) < 128) { p.maxCars = Math.min(p.maxCars, 20); p.maxPeds = Math.min(p.maxPeds, 14); }
  if (caps.uint32 === false) p.terrainStride = Math.max(p.terrainStride, 4); /* sin OES_element_index_uint: indices de 16 bit */
  const k = [1, .8, .62, .5][Math.min(3, Math.max(0, level | 0))];
  if (k < 1) { p.radius = Math.round(base.radius * k); p.maxBuildings = Math.round(base.maxBuildings * k * k); for (const f of ['maxCars', 'maxPeds', 'maxShoppers', 'maxTrees', 'maxLamps', 'maxParked', 'maxFences', 'maxSignals', 'maxGarages']) p[f] = Math.max(4, Math.round(base[f] * k * k)); p.terrainStride = Math.max(p.terrainStride, level >= 2 ? 4 : 3); p.fogFar = Math.round(base.fogFar * k + 120); }
  p.level = level | 0; return p;
}

/* Escalado dinamico de resolucion (objetivo 30 fps): fps medido en la ultima ventana de ~1 s; devuelve { scale, holdUntil }.
   Baja un 10 % si va por debajo de ~92 % del tope; prueba subir un 5 % cada 8 s sin caidas recientes. */
export function nextResScale(state, fps, now, opt = {}) {
  const cap = opt.cap || 30, lo = opt.min ?? .55, hi = opt.max ?? 1; let { scale = hi, holdUntil = 0 } = state;
  if (fps < cap * .92 && scale > lo) { scale = Math.max(lo, +(scale - .1).toFixed(3)); holdUntil = now + 8000; }
  else if (fps >= cap * .97 && scale < hi && now >= holdUntil) { scale = Math.min(hi, +(scale + .05).toFixed(3)); holdUntil = now + 8000; }
  return { scale, holdUntil };
}

/* Presupuesto de generacion movil: comprueba un mundo ya recortado contra los maximos del perfil. */
export function worldBudget(world, P = MOBILE_PROFILE) {
  const c = (t) => world.props.filter((p) => p.type === t).length;
  const got = { buildings: world.buildings.length, cars: c('car'), trees: c('tree'), lamps: c('lamp'), fences: c('fence'), signals: c('signal'), garages: c('garage'), farms: world.farmland.farms.length };
  const max = { buildings: P.maxBuildings, cars: P.maxParked, trees: P.maxTrees, lamps: P.maxLamps, fences: P.maxFences, signals: P.maxSignals, garages: P.maxGarages, farms: 0 };
  return { got, max, ok: Object.keys(max).every((k) => got[k] <= max[k]) };
}
/* recorte determinista de props: los mas cercanos al nucleo, por tipo */
export function trimProps(props, c, P) {
  const caps = { tree: P.maxTrees, lamp: P.maxLamps, car: P.maxParked, fence: P.maxFences, signal: P.maxSignals, garage: P.maxGarages }, R2 = (P.radius + 30) ** 2, by = {};
  props.forEach((p, i) => { const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d > R2) return; (by[p.type] || (by[p.type] = [])).push([d, i]); });
  const keep = new Set(); for (const [t, l] of Object.entries(by)) { l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const n = caps[t] ?? l.length; for (const [, i] of l.slice(0, n)) keep.add(i); }
  return props.filter((_, i) => keep.has(i));
}
