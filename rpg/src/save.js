/* RPG · guardado (modulo PURO con almacenamiento inyectado: localStorage en el navegador). Guarda personaje, mundo (facción+semilla) y terminales abiertos. */
export const SAVE_KEY = 'bt_rpg_save_v1';
export function saveGame(storage, { ch, faction, seed, size = 'medium', terms = [] }) {
  try { storage.setItem(SAVE_KEY, JSON.stringify({ v: 1, t: Date.now(), faction, seed, size, ch: ch.toJSON(), open: terms.filter((t) => t.state === 'open').map((t) => t.id) })); return true; } catch (e) { return false; }
}
export function loadGame(storage) {
  try { const s = JSON.parse(storage.getItem(SAVE_KEY) || 'null'); if (!s || s.v !== 1 || !s.ch || !s.faction) return null; return s; } catch (e) { return null; }
}
export const clearGame = (storage) => { try { storage.removeItem(SAVE_KEY); } catch (e) { /* nada */ } };
export const describeSave = (s) => `${s.ch.name} · nivel ${s.ch.level} · ${s.faction} #${s.seed}`;
