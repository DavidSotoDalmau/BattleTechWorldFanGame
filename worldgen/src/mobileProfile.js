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
/* Nivel 0 = "alto movil" (Pulido 48): ~x2 de presupuesto sobre el nivel 1 (que es MOBILE_PROFILE, congelado y bit a bit el de antes).
   Todo lo nuevo cuelga de banderas que MOBILE_PROFILE no tiene (undefined = apagado): terrainCrop, sidewalks, curbs, blob, commercial, antialias, resStart... */
export const MOBILE_HIGH = Object.freeze({
  ...MOBILE_PROFILE, name: 'movil-alto', tier: 0,
  radius: 480, maxBuildings: 700, interior: true, /* Pulido 64: interiores (solo nivel 0) */
  maxCars: 40, maxPeds: 45, maxShoppers: 28, carModels: 5,
  maxTrees: 450, maxLamps: 200, maxCommLamps: 90, maxParked: 70, maxFences: 200, maxSignals: 40, maxGarages: 30,
  dprMax: 1.5, resMin: .5, resStart: .84, fpsCap: 60, antialias: false,
  terrainStride: 2, sidewalks: true, sideChunk: 150, sideDist: 230, curbs: false, blob: true, leafK: .6,
  chunk: 300, lodDist: 140, fogNear: 160, fogFar: 980, aerial: [330, 420, 470],
  parks: Object.freeze({ max: 6, tris: 800 }), /* Pulido 52: parques de bolsillo (solo nivel 0; MOBILE_PROFILE no los tiene) */
  commercial: Object.freeze({ maxHalos: 400, maxPools: 260, chunk: 150, maxShops: 36, near: 300 }),
  venues: Object.freeze({ max: 10, corner: 3, furnK: .25, near: 150, cell: 128 }), /* Pulido 54: locales de ocio (<= 25 % de PC, sin clientes ni rayos) */
  budget: Object.freeze({ tris: 700000, draws: 140, geoMB: 160, texMB: 40, totalMB: 400 }),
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

/* Niveles de calidad movil (Pulido 48): 0 = alto (nuevo, por defecto), 1 = seguro (el perfil de Pulido 47, SIN cambios), 2 = ligero, 3 = emergencia (solo tras fallos).
   El nivel 1 es exactamente adaptProfile(MOBILE_PROFILE, caps, 0): mismo mundo, mismas metricas que antes. */
export const LEVELS = Object.freeze([{ id: 0, name: 'Alta', base: 'high', k: 0 }, { id: 1, name: 'Normal (segura)', base: 'safe', k: 0 }, { id: 2, name: 'Ligera', base: 'safe', k: 2 }, { id: 3, name: 'Mínima', base: 'safe', k: 3 }]);
export const MAX_UI_LEVEL = 2;
export function clampLevel(l, max = 3) { l = Number.isFinite(+l) ? Math.floor(+l) : 0; return Math.max(0, Math.min(max, l)); }
export function levelProfile(level = 0, caps = {}) {
  const n = clampLevel(level), L = LEVELS[n], p = adaptProfile(L.base === 'high' ? MOBILE_HIGH : MOBILE_PROFILE, caps, L.k);
  p.level = n; p.levelName = L.name; return p;
}
/* Nivel siguiente tras un fallo o un rendimiento pobre sostenido (null si ya es el mas bajo permitido) */
export function nextLevel(level, max = 3) { const n = clampLevel(level, max); return n >= max ? null : n + 1; }

/* Escalado dinamico v2 (Pulido 48): ventana de ~1 s; baja si fps<26 y sube si fps>32 (o ~97 % del tope si el tope es <45) con histeresis:
   tras una subida que provoca caida el tiempo de espera se duplica (hasta x8). Devuelve { scale, holdUntil, backoff, lastUp }.
   state.low6: segundos consecutivos <20 fps estando ya en la resolucion minima (lo lleva lowFpsTracker). */
export function resThresholds(cap = 30) { return { lo: 26, hi: cap >= 45 ? 32 : cap * .97 }; }
export function nextResScale2(state = {}, fps, now, opt = {}) {
  const lo0 = opt.min ?? .55, hi0 = opt.max ?? 1, th = resThresholds(opt.cap || 30); let { scale = hi0, holdUntil = 0, backoff = 1, lastUp = -1e9 } = state;
  if (fps < th.lo && scale > lo0 + 1e-6) { const step = fps < 20 ? .15 : .08; if (now - lastUp < 12000) backoff = Math.min(8, backoff * 2); scale = Math.max(lo0, +(scale - step).toFixed(3)); holdUntil = now + 6000 * backoff; }
  else if (fps > th.hi && scale < hi0 - 1e-6 && now >= holdUntil) { scale = Math.min(hi0, +(scale + .05).toFixed(3)); holdUntil = now + 5000; lastUp = now; }
  else if (fps >= th.lo && now - lastUp > 60000 && backoff > 1) backoff = 1;
  return { scale, holdUntil, backoff, lastUp };
}
/* Seguimiento de fps bajos sostenidos: cuenta ventanas de ~1 s con fps<20 en la resolucion minima; a los 6 s pide bajar de nivel. */
export function lowFpsTracker(state = {}, fps, scale, min, now, opt = {}) {
  let { secs = 0 } = state; const need = opt.secs ?? 6, bad = opt.bad ?? 20;
  if (fps < bad && scale <= min + 1e-6) secs++; else secs = 0;
  return { secs, drop: secs >= need };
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
  const cl = P.maxCommLamps | 0, caps = { tree: P.maxTrees, lamp: cl ? P.maxLamps - cl : P.maxLamps, lampC: cl, car: P.maxParked, fence: P.maxFences, signal: P.maxSignals, garage: P.maxGarages }, R2 = (P.radius + 30) ** 2, by = {};
  props.forEach((p, i) => { const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d > R2) return; const t = cl && p.type === 'lamp' && p.commercial ? 'lampC' : p.type; (by[t] || (by[t] = [])).push([d, i]); }); /* nivel 0: las farolas comerciales tienen cupo propio */
  const keep = new Set(); for (const [t, l] of Object.entries(by)) { l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const n = caps[t] ?? l.length; for (const [, i] of l.slice(0, n)) keep.add(i); }
  return props.filter((_, i) => keep.has(i));
}
