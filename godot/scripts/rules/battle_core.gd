class_name BattleCore
extends RefCounted
## Estado de un combate (equivale al objeto B de la web) y funciones de unidad de 07-unidades.js.
## La pila de clases del combate es: BattleCore -> BattleDamage -> BattleVis -> BattleMove -> BattleAI -> BattleRes -> Battle.
## Unidades de combate: Dictionary con los MISMOS campos que en JS (id, side 'p'|'e'|'n', kind ''|'veh'|'inf'|'bld', key, d, mech, pilot, ar, is, gone,
## crit, ammo, fresh, heat, turnHeat, q, r, f, tw, moved, hexes, mpLeft, prone, shut, unc, dead, retired, done, dmgPhase, k ...).
## Diferencias de representación: los mechs llevan kind = "" (en JS undefined); el campo `is` se lee con u["is"] (palabra reservada).
## El registro (log) y los textos de eventos usan BBCode ([b], [i], [color]) en vez de HTML.

const COL_P := "#5d9be0"
const COL_E := "#e0675c"

var map: Dictionary = {}
var units: Array = []
var turn := 0
var phase := "move"          ## move | fire | phys | over
var first := "p"
var init: Dictionary = {"p": 0, "e": 0}
var decl: Array = []         ## [{a, t, ws}] declaraciones de fuego
var pdecl: Array = []        ## [{a, t, type}] declaraciones físicas
var log: Array = []
var ev: Array = []           ## eventos para la UI (dados, impactos...): mismos {k:...} que la web
var quick := false
var pending_ai := false
var mission: Dictionary = {}
var ui: Dictionary = {"sel": null, "reach": null, "mode": null, "tgt": null, "ws": [], "info": null, "pt": "kick"}
var uid := 0
var over := ""               ## "" mientras dure; 'win'|'lose'|'retreat'|'timeout'
var reported := false
var prep: Array = []
var prep_init := 0
var clan_foe := false
var zell := false
var dezgra := false
var clan_code := ""
var auto_note := false
var bpx: Dictionary = {}     ## proxies de edificios ('b:q,r')
var air: Array = []          ## apoyo aéreo (módulo battle/economy)
var extra: Dictionary = {}   ## campos libres de otros módulos (equivalen a B.xxx sueltos)

## ================= registro =================
static func b_bad(s: String) -> String: return "[color=#ff6b5b][b]%s[/b][/color]" % s
static func b_warn(s: String) -> String: return "[color=#ffc857][b]%s[/b][/color]" % s
static func b_ok(s: String) -> String: return "[color=#7bd88f]%s[/color]" % s

static func ln(u: Dictionary) -> String:
	return "[color=%s][b]%s[/b][/color]" % [COL_P if u.side == "p" else COL_E, u.d.n]

func blogl(m: String) -> void:
	log.push_front(m)
	if log.size() > 80: log.pop_back()

func blog(m: String) -> void:
	blogl(m)
	if ev != null: ev.append({"k": "txt", "t": m})

func evt(o: Dictionary) -> void:
	if ev != null: ev.append(o)

func chk(u: Dictionary, title: String, need: int, dice: Array, roll: int, ok_t: String, fail_t: String) -> void:
	evt({"k": "chk", "side": u.side, "n": u.d.n, "title": title, "need": need, "dice": dice, "roll": roll, "ok": roll >= need, "okT": ok_t, "failT": fail_t})

static func last_dice() -> Array:
	return Rng.last_dice.duplicate()

## ================= estado de la unidad =================
static func kind_of(u) -> String:
	return u.get("kind", "")

static func is_alive(u: Dictionary) -> bool:
	return not u.dead and u.pilot.w < 6 and not u.retired

static func can_act(u: Dictionary) -> bool:
	return is_alive(u) and not u.unc and not u.shut and not u.get("off", false)

static func legs_gone(u: Dictionary) -> int:
	return (1 if u.gone.get("LL", false) else 0) + (1 if u.gone.get("RL", false) else 0)

static func crit_items(u: Dictionary, loc: String, type: String) -> Array:
	var L: Array = RulesData.layout(u.key)[loc]
	var out: Array = []
	for i in u.crit.get(loc, []):
		var x: Dictionary = L[i]
		if x.t == type: out.append(x)
	return out

static func crit_any(u: Dictionary, type: String) -> int:
	if kind_of(u) != "": return 0
	var n := 0
	for l in RulesData.LOCS: n += crit_items(u, l, type).size()
	return n

static func weapon_ok(u: Dictionary, i: int) -> bool:
	var k := kind_of(u)
	if k != "":
		return not (u.get("wout", []).has(i)) and (k != "inf" or u.n > 0)
	var loc: String = u.d.wp[i][1]
	if u.gone.get(loc, false): return false
	for x in crit_items(u, loc, "w"):
		if x.i == i: return false
	return true

static func ammo_idx(u: Dictionary, k: String) -> int:
	var d: Dictionary = u.d
	for i in d.am.size():
		if d.am[i][0] == k and u.ammo[i] > 0 and not u.gone.get(d.am[i][1], false): return i
	return -1

static func gyro_dead(u: Dictionary) -> bool:
	return crit_any(u, "gyro") >= 2

static func walk_mp(u: Dictionary) -> int:
	var kd := kind_of(u)
	if kd != "":
		if not can_act(u): return 0
		var w: int = u.d.w
		if kd == "veh":
			w = 0 if u.mot >= 3 else (ceili(w / 2.0) if u.mot == 2 else (w - 1 if u.mot == 1 else w))
		return maxi(0, w)
	if not can_act(u) or gyro_dead(u): return 0
	var lg := legs_gone(u)
	if lg == 2: return 0
	var w2: int = u.d.w
	if lg == 1: w2 = 1
	else: w2 = maxi(1, w2 - crit_items(u, "LL", "act").size() - crit_items(u, "RL", "act").size())
	return maxi(0, w2 - floori(u.heat / 5.0))

static func run_mp(u: Dictionary) -> int:
	return walk_mp(u) if kind_of(u) == "inf" else ceili(walk_mp(u) * 1.5)

static func jump_mp(u: Dictionary) -> int:
	return 0 if (not can_act(u) or legs_gone(u) > 0 or u.prone) else int(u.d.get("j", 0))

static func psr_mod(u: Dictionary) -> int:
	return crit_any(u, "gyro") * 3 + legs_gone(u) * 5 + crit_items(u, "LL", "act").size() + crit_items(u, "RL", "act").size()

static func uname(u: Dictionary) -> String:
	return "%s %s" % [u.d.n, u.d.v]

static func immobile(u: Dictionary) -> bool:
	return u.shut or u.unc or legs_gone(u) == 2 or gyro_dead(u) or (kind_of(u) == "veh" and u.mot >= 3)

static func st_hp(st: Dictionary, key: String) -> float:
	var c := 0; var m := 0
	var f := RulesData.fresh_state(key)
	for l in RulesData.LOCS:
		c += st.ar[l] + st.ar.get(l + "r", 0) + st["is"][l]
		m += f.ar[l] + f.ar.get(l + "r", 0) + f["is"][l]
	return float(c) / m

func bio_heat() -> int:
	if map.is_empty(): return 0
	var b = map.get("biome", "")
	return RulesData.biomes[b].heat if RulesData.biomes.has(b) else 0

func dissip(u: Dictionary) -> int:
	return maxi(0, u.d.hs * (2 if u.d.get("dh", 0) else 1) + bio_heat())

func unit_at(q: int, r: int) -> Variant:
	for u in units:
		if is_alive(u) and u.q == q and u.r == r: return u
	return null

func unit_by_id(id: Variant) -> Variant:
	if id is String: return bproxy(id)
	for u in units:
		if u.id == id: return u
	return null

func bproxy(_id: String) -> Dictionary:
	return {}  ## lo implementa BattleDamage

## ================= fábricas de unidades =================
static func _unit_base(id: int, side: String, key: String, d: Dictionary, pilot: Dictionary) -> Dictionary:
	return {"id": id, "side": side, "key": key, "d": d, "pilot": pilot, "mech": null, "heat": 0, "turnHeat": 0, "q": 0, "r": 0, "f": 0, "tw": 0,
		"moved": "stand", "hexes": 0, "mpLeft": 0, "prone": false, "shut": false, "unc": false, "dead": false, "retired": false, "done": false,
		"dmgPhase": 0, "k": 0, "ai": false, "ord": "", "duel": null, "sens": 0}

static func mk_unit(id: int, side: String, mech: Variant, pilot: Dictionary, key: String, st: Dictionary) -> Dictionary:
	RulesData.ensure()
	var d: Dictionary = RulesData.mechs[key]
	var s: Dictionary = RulesData.norm(st.duplicate(true))
	var u := _unit_base(id, side, key, d, pilot)
	u.merge({"kind": "", "mech": mech, "ar": s.ar, "is": s["is"], "gone": s.get("gone", {}), "crit": s.get("crit", {}), "ammo": s.ammo, "fresh": RulesData.fresh_state(key)}, true)
	return u

static func mk_veh(id: int, side: String, key: String, crew: Dictionary) -> Dictionary:
	RulesData.ensure()
	var d: Dictionary = RulesData.vehs[key]
	var ammo := []
	for a in d.am: ammo.append(a[2] * RulesData.wpn[a[0]].am)
	var u := _unit_base(id, side, key, d, crew)
	u.merge({"kind": "veh", "ar": d.ar.duplicate(), "is": d["is"].duplicate(), "gone": {}, "crit": {}, "ammo": ammo,
		"fresh": {"ar": d.ar.duplicate(), "is": d["is"].duplicate()}, "mot": 0, "wout": []}, true)
	return u

static func mk_inf(id: int, side: String, key: String, crew: Dictionary) -> Dictionary:
	RulesData.ensure()
	var d: Dictionary = RulesData.infs[key]
	var u := _unit_base(id, side, key, d, crew)
	u.merge({"kind": "inf", "n": d.n0, "ar": {}, "is": {}, "gone": {}, "crit": {}, "ammo": [], "fresh": {"ar": {}, "is": {}}, "mot": 0, "wout": []}, true)
	return u
