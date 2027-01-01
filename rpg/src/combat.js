/* RPG · escalado de combate (modulo PURO). Cuanto mas nivel tiene un enemigo, mas cuesta matarlo Y mas pega; la diferencia de nivel con el jugador
   pesa tanto en la vida como en el dano y en la punteria. Tabla de "tiempo para matar" en `ttk()`. */
export const ENEMY_BASE = { thug: 55, gunner: 70, trooper: 110 };
/* vida = base * (1 + .35 (L-1)) ; armadura = 2,5 % por nivel hasta 60 % ; dano que hace = base * (1 + .10 (L-1)) */
export const enemyHp = (base, L) => Math.round(base * (1 + .35 * (L - 1)));
export const enemyArmor = (L) => Math.min(.6, .025 * (L - 1) + (L > 10 ? .05 : 0));
export const enemyDamage = (base, L) => base * (1 + .10 * (L - 1));
export const enemyHit = (base, L, pl) => Math.max(.1, Math.min(.95, base + .03 * (L - pl)));
export const enemyStats = (kind, L, base = ENEMY_BASE) => ({ level: L, maxHp: enemyHp(base[kind], L), armor: enemyArmor(L) });
/* dano del jugador a un enemigo: arma x habilidad (+6 %/rango) x (1 - armadura) ; los golpes a un enemigo mucho mas fuerte pierden hasta un 25 % extra (no se mata a un jefe con un tirachinas) */
export function playerDamage(raw, { rank = 0, plLevel = 1, enLevel = 1, armor = enemyArmor(enLevel), crit = false, head = false } = {}) {
  const gap = Math.max(0, enLevel - plLevel), pen = 1 - Math.min(.25, gap * .03);
  return raw * (1 + .06 * rank) * (1 - armor) * pen * (head ? 2 : 1) * (crit ? 1.5 : 1);
}
/* dano que recibe el jugador de un enemigo; el chaleco (`vest` 0-.5) y la constitucion lo reducen */
export const damageToPlayer = (base, enLevel, { vest = 0, con = 4 } = {}) => enemyDamage(base, enLevel) * (1 - Math.min(.5, vest)) * (1 - Math.min(.3, (con - 4) * .03));
/* tiros hasta matar con un arma de `raw` de dano sin habilidad */
export const ttk = (kind, L, raw, opts = {}) => Math.ceil(enemyHp(ENEMY_BASE[kind], L) / playerDamage(raw, { enLevel: L, ...opts }));
/* XP por muerte: crece con el nivel del enemigo y baja si es mucho mas debil que tu (no se farmea basura) */
export function xpReward(kind, enLevel, plLevel) {
  const base = { thug: 20, gunner: 28, trooper: 45 }[kind] || 20, diff = enLevel - plLevel;
  return Math.max(1, Math.round(base * (1 + .25 * enLevel) * (diff >= 0 ? 1 + Math.min(1, diff * .1) : Math.max(.1, 1 + diff * .2))));
}
/* etiqueta de amenaza para el HUD: color segun la diferencia de nivel */
export function threat(enLevel, plLevel) { const d = enLevel - plLevel; return d <= -4 ? { t: 'trivial', color: '#7fd17f' } : d <= -1 ? { t: 'fácil', color: '#b6e36b' } : d <= 1 ? { t: 'igual', color: '#ffd36a' } : d <= 4 ? { t: 'peligroso', color: '#ff9147' } : { t: 'mortal', color: '#ff4d4d' }; }
/* nivel de un enemigo segun la zona: distancia al centro/nucleo y ruido determinista, en torno al nivel "de la zona" */
export const zoneLevel = (zone, rnd) => Math.max(1, Math.round(zone + (rnd() - .5) * 3));
