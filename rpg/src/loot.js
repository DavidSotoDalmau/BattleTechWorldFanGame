/* RPG · botin de cadaveres (modulo PURO). Se tira al aparecer el enemigo (determinista con su rnd) y se reparte al registrarlo. */
import { ITEMS, give } from './items.js';
const CB = { thug: .8, gunner: 1, trooper: 1.6 };
export function rollLoot(kind, L, rnd) {
  const items = {}; const add = (id, n = 1) => (items[id] = (items[id] || 0) + n);
  const cb = Math.round((8 + 5 * L) * (CB[kind] || 1) * (.5 + rnd()));
  if (rnd() < .3) add('botiquin'); if (rnd() < .4) add('municion');
  if (kind !== 'thug' && rnd() < .08 + .01 * L) add('chaleco1'); if (L >= 4 && rnd() < .06) add('chaleco2'); if (L >= 9 && rnd() < .05) add('chaleco3');
  if (kind !== 'thug' && rnd() < .1) add('shotgun'); if (kind === 'trooper' && rnd() < .15) add('rifle');
  if (rnd() < .03 + .005 * L) add('deck1'); if (L >= 6 && rnd() < .04) add('deck2'); if (rnd() < .03) add('traje1'); if (L >= 9 && rnd() < .03) add('traje2'); if (rnd() < .05) add('ganzuas');
  return { cb, items, taken: false, searched: false };
}
/* registrar a fondo (Percepcion): CD 9 + 0,6 L ; exito = +50 % de C-bills y una segunda tirada de objetos */
export function search(ch, loot, L, rnd) {
  if (loot.searched) return { ok: false, extra: null }; loot.searched = true; const r = ch.check('per', 9 + .6 * L, rnd);
  if (!r.ok) return { ok: false, extra: null }; const extra = rollLoot('gunner', L, rnd); extra.cb = Math.round(loot.cb * .5); return { ok: true, extra };
}
/* reparte el botin al personaje. Devuelve texto para el jugador. fx = mismo que items.give */
export function take(ch, loot, fx = {}, extra = null) {
  const all = { cb: loot.cb + (extra ? extra.cb : 0), items: { ...loot.items } }; if (extra) for (const [k, n] of Object.entries(extra.items)) all.items[k] = (all.items[k] || 0) + n;
  ch.cb += all.cb; loot.taken = true; const names = []; for (const [id, n] of Object.entries(all.items)) { if (ITEMS[id].kind === 'weapon' && ch.flags.has('w:' + ITEMS[id].weapon)) { ch.cb += Math.floor(ITEMS[id].price * .4); continue; } give(ch, id, n, fx); names.push(n > 1 ? `${ITEMS[id].name} ×${n}` : ITEMS[id].name); }
  return `+${all.cb} C-bills` + (names.length ? ' · ' + names.join(', ') : '');
}
