/* RPG · personaje (modulo PURO). Atributos 1-10, habilidades con rango 0-10, nivel por XP, vida propia.
   Una tirada es d20 + atributo + rango (+ bonos) contra una dificultad: el atributo da la base y el rango lo que has aprendido. */
export const ATTRS = {
  fue: { name: 'Fuerza', desc: 'Cuerpo a cuerpo, carga, forzar puertas' },
  des: { name: 'Destreza', desc: 'Puntería, sigilo, cerraduras' },
  con: { name: 'Constitución', desc: 'Vida y aguante' },
  int: { name: 'Intelecto', desc: 'Informática, mecánica, medicina' },
  per: { name: 'Percepción', desc: 'Detectar trampas, guardias y terminales ocultos' },
  car: { name: 'Carisma', desc: 'Persuasión, intimidación, precios' },
};
/* cada habilidad depende de un atributo y SIRVE para interactuar con algo concreto del mundo (campo `uso`) */
export const SKILLS = {
  informatica: { name: 'Informática', attr: 'int', uso: 'Terminales: abrir puertas, leer correos, apagar torretas y cámaras, vaciar cuentas' },
  sigilo: { name: 'Sigilo', attr: 'des', uso: 'Pasar sin ser visto junto a guardias; ataque por la espalda' },
  cerrajeria: { name: 'Cerrajería', attr: 'des', uso: 'Puertas y cajas cerradas con llave' },
  pistoleo: { name: 'Armas de fuego', attr: 'des', uso: 'Daño y dispersión con pistolas, fusiles y escopetas' },
  cuerpo: { name: 'Cuerpo a cuerpo', attr: 'fue', uso: 'Daño en melé; derribar puertas débiles' },
  persuasion: { name: 'Persuasión', attr: 'car', uso: 'Diálogos: evitar peleas, rebajar precios, sacar información' },
  mecanica: { name: 'Mecánica', attr: 'int', uso: 'Arrancar coches sin llave y reparar vehículos' },
  medicina: { name: 'Medicina', attr: 'int', uso: 'Botiquines más eficaces y curar a aliados' },
};
import { ITEMS } from './items.js';
export const MAX_LEVEL = 30, MAX_RANK = 10, MAX_ATTR = 10;
export const xpForLevel = (L) => Math.round(100 * Math.pow(L, 1.6)); /* XP total para ALCANZAR el nivel L+1 desde el L: 100, 303, 580... */
export const xpTotalFor = (L) => { let s = 0; for (let i = 1; i < L; i++) s += xpForLevel(i); return s; };
export const levelFromXp = (xp) => { let L = 1; while (L < MAX_LEVEL && xp >= xpTotalFor(L + 1)) L++; return L; };

export class Character {
  constructor({ name = 'Mercenario', attrs = {}, ranks = {} } = {}) {
    this.name = name; this.xp = 0; this.level = 1; this.points = { attr: 0, skill: 0 };
    this.attrs = { fue: 4, des: 4, con: 4, int: 4, per: 4, car: 4, ...attrs };
    this.ranks = Object.fromEntries(Object.keys(SKILLS).map((k) => [k, ranks[k] || 0]));
    this.hp = this.maxHp; this.cb = 0; this.flags = new Set(); this.inv = { botiquin: 1 }; this.equip = { armor: null, tool: null, suit: null, tool2: null };
  }
  get maxHp() { return 40 + this.attrs.con * 6 + (this.level - 1) * 8; }
  /* bonus de las piezas de equipo puestas (deck, traje, ganzuas) */
  gearBonus(id) { let b = 0; for (const it of Object.values(this.equip)) if (it && ITEMS[it].bonus) b += ITEMS[it].bonus[id] || 0; return b; }
  /* reduccion de dano del chaleco puesto (0-.45) */
  get vest() { const a = this.equip.armor; return a ? ITEMS[a].armor : 0; }
  skill(id) { const s = SKILLS[id]; if (!s) return this.attrs[id] || 0; /* una tirada de atributo puro (p.ej. 'per') */ return this.attrs[s.attr] + this.ranks[id] + this.gearBonus(id); }
  /* tirada: d20 + habilidad + bono contra dificultad. rnd() en [0,1). 1 natural = fallo critico, 20 = exito critico */
  check(id, dc, rnd = Math.random, bonus = 0) {
    const d = 1 + Math.floor(rnd() * 20), total = d + this.skill(id) + bonus, crit = d === 20, fumble = d === 1;
    const ok = crit || (!fumble && total >= dc);
    return { ok, roll: d, total, dc, margin: total - dc, crit, fumble };
  }
  /* probabilidad exacta de exito (para mostrar en pantalla): cuentan 20 auto-exito y 1 auto-fallo */
  chance(id, dc, bonus = 0) { const need = dc - this.skill(id) - bonus; let wins = 0; for (let d = 1; d <= 20; d++) if (d === 20 || (d !== 1 && d >= need)) wins++; return wins / 20; }
  addXp(n) {
    this.xp += Math.max(0, Math.round(n)); const ups = []; const L = levelFromXp(this.xp);
    while (this.level < L) { this.level++; this.points.skill += 2; if (this.level % 2 === 0) this.points.attr += 1; this.hp = this.maxHp; ups.push(this.level); }
    return ups;
  }
  spend(kind, id) {
    if (kind === 'attr') { if (!this.points.attr || !(id in this.attrs) || this.attrs[id] >= MAX_ATTR) return false; this.attrs[id]++; this.points.attr--; if (id === 'con') this.hp += 6; return true; }
    if (!this.points.skill || !(id in this.ranks) || this.ranks[id] >= MAX_RANK) return false; this.ranks[id]++; this.points.skill--; return true;
  }
  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }
  /* el jugador recibe el dano tras su armadura (chaleco): reduccion plana en % */
  damage(n) { this.hp = Math.max(0, this.hp - n); return this.hp <= 0; }
  get dead() { return this.hp <= 0; }
  toJSON() { return { name: this.name, xp: this.xp, level: this.level, points: this.points, attrs: this.attrs, ranks: this.ranks, hp: this.hp, cb: this.cb, flags: [...this.flags], inv: this.inv, equip: this.equip }; }
  static from(o) { const c = new Character({ name: o.name, attrs: o.attrs, ranks: o.ranks }); Object.assign(c, { xp: o.xp, level: o.level, points: o.points, hp: o.hp, cb: o.cb }); c.flags = new Set(o.flags || []); if (o.inv) c.inv = o.inv; if (o.equip) c.equip = o.equip; return c; }
}
/* arquetipos de inicio: reparten 6 puntos de atributo y 6 de habilidad */
export const BUILDS = {
  hacker: { attrs: { int: 7, des: 5, per: 5 }, ranks: { informatica: 4, sigilo: 1, mecanica: 1 }, label: 'Hacker' },
  infiltrado: { attrs: { des: 7, per: 6 }, ranks: { sigilo: 4, cerrajeria: 2 }, label: 'Infiltrado' },
  soldado: { attrs: { fue: 6, con: 6, des: 5 }, ranks: { pistoleo: 3, cuerpo: 2, medicina: 1 }, label: 'Soldado' },
  negociador: { attrs: { car: 7, per: 5, int: 5 }, ranks: { persuasion: 4, medicina: 1, informatica: 1 }, label: 'Negociador' },
};
export const fromBuild = (id, name) => { const b = BUILDS[id]; return new Character({ name, attrs: b.attrs, ranks: b.ranks }); };
