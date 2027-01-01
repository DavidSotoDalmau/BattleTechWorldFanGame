/* RPG · objetos, equipo y tienda (modulo PURO). Tipos: weapon (se desbloquea en el motor FPS), ammo, consumable, armor (reduce dano), tool y suit (bonus a habilidades). */
export const ITEMS = {
  rifle: { kind: 'weapon', weapon: 'rifle', name: 'Fusil de asalto', price: 900, lvl: 3 },
  shotgun: { kind: 'weapon', weapon: 'shotgun', name: 'Escopeta de combate', price: 700, lvl: 2 },
  sword: { kind: 'weapon', weapon: 'sword', name: 'Katana vibratoria', price: 1200, lvl: 4 },
  municion: { kind: 'ammo', name: 'Paquete de munición', price: 60, lvl: 1 },
  botiquin: { kind: 'consumable', name: 'Botiquín', price: 80, lvl: 1, heal: 40 },
  chaleco1: { kind: 'armor', name: 'Chaleco ligero', price: 400, lvl: 1, armor: .15 },
  chaleco2: { kind: 'armor', name: 'Chaleco balístico', price: 1100, lvl: 5, armor: .3 },
  chaleco3: { kind: 'armor', name: 'Blindaje pesado', price: 2800, lvl: 10, armor: .45 },
  deck1: { kind: 'tool', name: 'Deck de intrusión Mk1', price: 600, lvl: 2, bonus: { informatica: 2 } },
  deck2: { kind: 'tool', name: 'Deck de intrusión Mk2', price: 2000, lvl: 6, bonus: { informatica: 4 } },
  traje1: { kind: 'suit', name: 'Traje sigiloso', price: 900, lvl: 3, bonus: { sigilo: 2 } },
  traje2: { kind: 'suit', name: 'Traje de camuflaje óptico', price: 3200, lvl: 9, bonus: { sigilo: 4 } },
  ganzuas: { kind: 'tool2', name: 'Juego de ganzúas', price: 300, lvl: 1, bonus: { cerrajeria: 2 } },
};
export const SLOT = { armor: 'armor', tool: 'tool', suit: 'suit', tool2: 'tool2' };
export const SHOP_STOCK = ['botiquin', 'municion', 'chaleco1', 'shotgun', 'deck1', 'ganzuas', 'traje1', 'rifle', 'sword', 'chaleco2', 'deck2', 'traje2', 'chaleco3'];
/* precio con descuento de Persuasion: 2 % por punto de habilidad sobre 4, hasta -30 % */
export const discount = (ch) => Math.max(0, Math.min(.3, .02 * (ch.skill('persuasion') - 4)));
export const price = (id, ch) => Math.max(1, Math.round(ITEMS[id].price * (1 - discount(ch))));
export const sellPrice = (id) => Math.floor(ITEMS[id].price * .4);
const isGear = (it) => !!SLOT[it.kind];
export function canBuy(ch, id) {
  const it = ITEMS[id]; if (!it) return { ok: false, why: 'No existe' };
  if (ch.level < it.lvl) return { ok: false, why: `Nivel ${it.lvl}` };
  if (it.kind === 'weapon' && ch.flags.has('w:' + it.weapon)) return { ok: false, why: 'Ya la tienes' };
  if (isGear(it) && (ch.inv[id] || 0) > 0) return { ok: false, why: 'Ya lo tienes' };
  if (ch.cb < price(id, ch)) return { ok: false, why: 'Faltan C-bills' };
  return { ok: true };
}
/* da el objeto (sin pagar): armas/municion via `fx` del juego; el equipo se guarda y se equipa si el hueco esta libre o es mejor */
export function give(ch, id, n = 1, fx = {}) {
  const it = ITEMS[id]; if (!it) return false;
  if (it.kind === 'weapon') { ch.flags.add('w:' + it.weapon); fx.unlockWeapon && fx.unlockWeapon(it.weapon); return true; }
  if (it.kind === 'ammo') { fx.ammo && fx.ammo(n); return true; }
  ch.inv[id] = (ch.inv[id] || 0) + n; if (isGear(it)) { const cur = ch.equip[SLOT[it.kind]]; if (!cur || power(id) > power(cur)) ch.equip[SLOT[it.kind]] = id; } return true;
}
const power = (id) => { const it = ITEMS[id]; return it.armor || Object.values(it.bonus || {}).reduce((a, b) => a + b, 0) || 0; };
export function buy(ch, id, fx = {}) { const c = canBuy(ch, id); if (!c.ok) return c; ch.cb -= price(id, ch); give(ch, id, 1, fx); return { ok: true, paid: price(id, ch) }; }
export function sell(ch, id) {
  const it = ITEMS[id]; if (!it || !(ch.inv[id] > 0) || it.kind === 'weapon') return { ok: false, why: 'No se puede vender' };
  if (isGear(it) && ch.equip[SLOT[it.kind]] === id) ch.equip[SLOT[it.kind]] = null;
  ch.inv[id]--; if (!ch.inv[id]) delete ch.inv[id]; const v = sellPrice(id); ch.cb += v; return { ok: true, got: v };
}
export function equip(ch, id) { const it = ITEMS[id]; if (!it || !isGear(it) || !(ch.inv[id] > 0)) return false; ch.equip[SLOT[it.kind]] = id; return true; }
/* botiquin: cura 40 (+8 % por rango de Medicina). Devuelve lo curado o 0 */
export function useMedkit(ch) { if (!(ch.inv.botiquin > 0) || ch.hp >= ch.maxHp) return 0; ch.inv.botiquin--; if (!ch.inv.botiquin) delete ch.inv.botiquin; const n = Math.round(ITEMS.botiquin.heal * (1 + .08 * ch.ranks.medicina)), before = ch.hp; ch.heal(n); return Math.round(ch.hp - before); }
