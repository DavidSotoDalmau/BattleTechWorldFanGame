class_name EcoRules
extends RefCounted
## Adaptador mínimo de las reglas de estructura que economy necesita (estado de un mech, ranuras, valoración), traducido de
## core/02-reglas-datos.js, 03-estructura.js, 05-citytech-datos.js (kRating, mkVeh, mkInf) y 07-unidades.js (stHp, uname).
## Cuando el módulo rules publique su propia versión, puede sustituirse; la interfaz es la misma que en la web.
const LOCS := ["H", "CT", "LT", "RT", "LA", "RA", "LL", "RL"]
const LS := {"H": "CAB", "CT": "TC", "LT": "TI", "RT": "TD", "LA": "BI", "RA": "BD", "LL": "PI", "RL": "PD"}
const LOCN := {"H": "Cabeza", "CT": "Torso central", "LT": "Torso izq.", "RT": "Torso der.", "LA": "Brazo izq.", "RA": "Brazo der.", "LL": "Pierna izq.", "RL": "Pierna der."}
static var _lc: Dictionary = {}

static func is_of(t) -> Dictionary:
	var a: Array = EcoData.tab("IS_TAB")[str(int(t))]
	return {"H": 3, "CT": a[0], "LT": a[1], "RT": a[1], "LA": a[2], "RA": a[2], "LL": a[3], "RL": a[3]}

static func armor_of(t, af) -> Dictionary:
	var iso := is_of(t)
	var mx := {"H": 9}
	for l in LOCS:
		if l != "H": mx[l] = iso[l] * 2
	var tot := 0.0
	for l in LOCS: tot += float(mx[l])
	var f: float = minf(1.0, float(af) / tot)
	var a := {}
	for l in LOCS:
		var v: int = maxi(1, Eco.jround(float(mx[l]) * f))
		if l == "CT" or l == "LT" or l == "RT":
			var rr: int = maxi(1, Eco.jround(v * 0.25))
			a[l] = maxi(1, v - rr)
			a[l + "r"] = rr
		else:
			a[l] = mini(v, 9) if l == "H" else v
	return a

static func fresh_state(key: String) -> Dictionary:
	var d: Dictionary = GameData.mechs[key]
	var ammo := []
	for a in d.get("am", []):
		ammo.append(int(a[2]) * int(GameData.weapons[a[0]].get("am", 0)))
	return {"ar": d["ar"].duplicate(true) if d.has("ar") else armor_of(d.t, d.af), "is": is_of(d.t), "gone": {}, "crit": {}, "ammo": ammo}

static func clear_layout(key: String) -> void:
	_lc.erase(key)

static func layout(key: String) -> Dictionary:
	if _lc.has(key): return _lc[key]
	var d: Dictionary = GameData.mechs[key]
	var E := func(): return {"t": "e"}
	var N := func(n: int) -> Array:
		var r := []
		for i in n: r.append({"t": "e"})
		return r
	var arm := func() -> Array:
		var r := [{"t": "act", "k": "shoulder"}, {"t": "act", "k": "upper"}, {"t": "act", "k": "lower"}, {"t": "act", "k": "hand"}]
		r.append_array(N.call(8)); return r
	var leg := func() -> Array:
		var r := [{"t": "act", "k": "hip"}, {"t": "act", "k": "upper"}, {"t": "act", "k": "lower"}, {"t": "act", "k": "foot"}]
		r.append_array(N.call(2)); return r
	var L := {"H": [{"t": "life"}, {"t": "sens"}, {"t": "cock"}, E.call(), {"t": "sens"}, {"t": "life"}],
		"CT": [{"t": "eng"}, {"t": "eng"}, {"t": "eng"}, {"t": "gyro"}, {"t": "gyro"}, {"t": "gyro"}, {"t": "gyro"}, {"t": "eng"}, {"t": "eng"}, {"t": "eng"}, E.call(), E.call()],
		"LT": N.call(12), "RT": N.call(12), "LA": arm.call(), "RA": arm.call(), "LL": leg.call(), "RL": leg.call()}
	var place := func(loc: String, item: Dictionary, n: int) -> void:
		var c := 0
		var s := 0
		while s < L[loc].size() and c < n:
			if L[loc][s].t == "e":
				L[loc][s] = item.duplicate(); c += 1
			s += 1
	var i := 0
	for w in d.wp:
		place.call(w[1], {"t": "w", "i": i}, int(GameData.weapons[w[0]].sl)); i += 1
	i = 0
	for a in d.am:
		place.call(a[1], {"t": "a", "i": i}, int(a[2])); i += 1
	_lc[key] = L
	return L

static func st_hp(st: Dictionary, key: String) -> float:
	var c := 0.0; var m := 0.0
	var f := fresh_state(key)
	for l in LOCS:
		c += float(st.ar[l]) + float(st.ar.get(l + "r", 0)) + float(st["is"][l])
		m += float(f.ar[l]) + float(f.ar.get(l + "r", 0)) + float(f["is"][l])
	return c / m

static func rating(k: String) -> int:
	var d: Dictionary = GameData.mechs[k]
	var f := 0.0
	for w in d.wp:
		var W: Dictionary = GameData.weapons[w[0]]
		var base: float = float(W.cl) * float(W.dmg) * 0.6 if Eco.b(W.get("cl")) else float(W.dmg)
		f += base * (1.15 if float(W.r[1]) >= 10 else 1.0) * (1.6 if Eco.b(W.get("ultra")) else 1.0)
	return Eco.jround(float(d.t) * 1.5 + f * 5 + float(d.af) / 10 + float(d.w) * 5)

static func k_rating(d: Dictionary, kind: String) -> int:
	if kind == "inf":
		return Eco.jround(float(d.n0) * (float(d.pd) * 5 + 0.8) * (2 if Eco.b(d.get("hard")) else 1))
	var f := 0.0
	for w in d.wp:
		var W: Dictionary = GameData.weapons[w[0]]
		var base: float = float(W.cl) * float(W.dmg) * 0.6 if Eco.b(W.get("cl")) else float(W.dmg)
		f += base * (1.15 if float(W.r[1]) >= 10 else 1.0)
	return Eco.jround(float(d.t) * 1.2 + f * 5 + Eco.sum_vals(d.ar) / 10 + float(d.w) * 4)

static func sup_def(s: Dictionary) -> Dictionary:
	return GameData.infantry[s.key] if s.get("kind") == "inf" else GameData.vehicles[s.key]

static func uname(u: Dictionary) -> String:
	var d: Dictionary = u.d if u.has("d") else GameData.mechs[u.key]
	return "%s %s" % [d.n, d.v]

static func mech_name(m: Dictionary) -> String:
	var d: Dictionary = GameData.mechs[m.key]
	return "%s %s" % [d.n, d.v]

## mkVeh / mkInf (core/05-citytech-datos.js). Si rules publica un constructor propio, se usa por Hooks "rules:mk_veh"/"rules:mk_inf".
static func mk_veh(id, side: String, key: String, crew: Dictionary) -> Dictionary:
	var h: Variant = Hooks.first("rules:mk_veh", [id, side, key, crew])
	if h is Dictionary: return h
	var d: Dictionary = GameData.vehicles[key]
	var ammo := []
	for a in d.am: ammo.append(int(a[2]) * int(GameData.weapons[a[0]].am))
	return {"id": id, "side": side, "kind": "veh", "key": key, "d": d, "mech": null, "pilot": crew, "ar": d.ar.duplicate(), "is": d["is"].duplicate(), "gone": {}, "crit": {}, "ammo": ammo,
		"fresh": {"ar": d.ar.duplicate(), "is": d["is"].duplicate()}, "heat": 0, "turnHeat": 0, "q": 0, "r": 0, "f": 0, "tw": 0, "moved": "stand", "hexes": 0, "mpLeft": 0, "prone": false, "shut": false, "unc": false,
		"dead": false, "retired": false, "done": false, "dmgPhase": 0, "k": 0, "mot": 0, "wout": [], "sens": 0}

static func mk_inf(id, side: String, key: String, crew: Dictionary) -> Dictionary:
	var h: Variant = Hooks.first("rules:mk_inf", [id, side, key, crew])
	if h is Dictionary: return h
	var d: Dictionary = GameData.infantry[key]
	return {"id": id, "side": side, "kind": "inf", "key": key, "d": d, "mech": null, "pilot": crew, "n": d.n0, "ar": {}, "is": {}, "gone": {}, "crit": {}, "ammo": [], "fresh": {"ar": {}, "is": {}},
		"heat": 0, "turnHeat": 0, "q": 0, "r": 0, "f": 0, "tw": 0, "moved": "stand", "hexes": 0, "mpLeft": 0, "prone": false, "shut": false, "unc": false, "dead": false, "retired": false, "done": false,
		"dmgPhase": 0, "k": 0, "mot": 0, "wout": [], "sens": 0}
