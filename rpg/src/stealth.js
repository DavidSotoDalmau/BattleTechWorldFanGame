/* RPG · sigilo y deteccion (modulo PURO). Cada guardia tiene un medidor 0-1: al llegar a 1 te ha visto (alerta).
   Velocidad de llenado = visibilidad del jugador x cono de vision x cercania. El sigilo del personaje, agacharse, la oscuridad y cubrirse la reducen. */
export const STATE = { UNAWARE: 'unaware', SUSPICIOUS: 'suspicious', ALERT: 'alert' };
/* visibilidad 0..1 del jugador. mov: 0 quieto, 1 andando, 2 corriendo */
export function visibility({ crouch = false, mov = 1, light = 1, cover = false, rank = 0, attr = 4 } = {}) {
  let v = mov === 0 ? .35 : mov === 1 ? .7 : 1.2; if (crouch) v *= .5; v *= .35 + .65 * Math.max(0, Math.min(1, light)); if (cover) v *= .4;
  return Math.max(.02, v * (1 - Math.min(.55, .05 * (attr + rank - 4))));
}
/* factor por el angulo respecto a donde mira el guardia: cono frontal completo, periferia reducida, espalda casi ciega */
export const coneFactor = (angle) => { const a = Math.abs(((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return a < .6 ? 1 : a < 1.6 ? .45 : a < 2.4 ? .12 : .03; };
export const newGuard = (o = {}) => ({ state: STATE.UNAWARE, meter: 0, sight: 28, cameraOff: false, ...o });
/* un paso: g = guardia {x,z,hd,...}, p = jugador {x,z}, vis = visibility(...), blocked = hay pared. Devuelve el estado nuevo */
export function detectStep(g, p, vis, dt, blocked = false) {
  if (g.state === STATE.ALERT) return g.state;
  const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz), sight = g.sight * (g.cameraOff ? .6 : 1);
  let rate = 0;
  if (!blocked && d < sight) { rate = vis * coneFactor(Math.atan2(dx, dz) - g.hd) * (1.6 * (1 - d / sight) + .15) * 1.4; if (d < 2.2) rate += 1.5; }
  g.meter = Math.max(0, Math.min(1, g.meter + (rate > .02 ? rate * dt : -.18 * dt)));
  g.state = g.meter >= 1 ? STATE.ALERT : g.meter > .3 ? STATE.SUSPICIOUS : STATE.UNAWARE; return g.state;
}
/* "te oyen": un disparo sin silenciador alerta a los guardias cercanos */
export function noise(guards, at, radius) { for (const g of guards) if (g.state !== STATE.ALERT && Math.hypot(g.x - at.x, g.z - at.z) < radius) { g.meter = Math.max(g.meter, .65); if (g.state === STATE.UNAWARE) g.state = STATE.SUSPICIOUS; } }
/* ataque por la espalda: dano x(3 + rango/2) si el guardia no esta en alerta y estas en su retaguardia; silencioso si es sigilo >= 4 */
export const backstabMult = (g, rank) => (g.state === STATE.ALERT ? 1 : 3 + rank / 2);
