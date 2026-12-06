class_name RulesData
extends RefCounted
## Tablas y funciones de datos de reglas: 02-reglas-datos.js, 03-estructura.js y la parte de datos de 05/05b/13/14.
## Los diccionarios grandes (MECHS, WPN, VEHS, INFS, BIOMES, BLD) se leen de godot/data/*.json (export-data.js) y se NORMALIZAN
## (JSON.parse devuelve floats: aquí los enteros vuelven a ser int y las claves numéricas "2" pasan a int).
## Tablas de campaña usadas por el montaje de batalla (MTYPES, DIFF, CLANPREF, CLANCODES, CRITC) vienen de data/rules_tables.json (export-rules.js).

const LOCS := ["H", "CT", "LT", "RT", "LA", "RA", "LL", "RL"]
const LOCN := {"H": "Cabeza", "CT": "Torso central", "LT": "Torso izq.", "RT": "Torso der.", "LA": "Brazo izq.", "RA": "Brazo der.", "LL": "Pierna izq.", "RL": "Pierna der."}
const XFER := {"LA": "LT", "RA": "RT", "LL": "LT", "RL": "RT", "LT": "CT", "RT": "CT"}
const IS_TAB := {20: [6, 5, 3, 4], 25: [8, 6, 4, 6], 30: [10, 7, 5, 7], 35: [11, 8, 6, 8], 40: [12, 10, 6, 10], 45: [14, 11, 7, 11], 50: [16, 12, 8, 12], 55: [18, 13, 9, 13], 60: [20, 14, 10, 14], 65: [21, 15, 10, 15], 70: [22, 15, 11, 15], 75: [23, 16, 12, 16], 80: [25, 17, 13, 17], 85: [27, 18, 14, 18], 90: [29, 19, 15, 19], 95: [30, 20, 16, 20], 100: [31, 21, 17, 21]}
const LT_F := {2: "CT", 3: "RA", 4: "RA", 5: "RL", 6: "RT", 7: "CT", 8: "LT", 9: "LL", 10: "LA", 11: "LA", 12: "H"}
const LT_L := {2: "LT", 3: "LL", 4: "LL", 5: "LA", 6: "LA", 7: "LT", 8: "CT", 9: "RT", 10: "RA", 11: "RL", 12: "H"}
const LT_R := {2: "RT", 3: "RL", 4: "RL", 5: "RA", 6: "RA", 7: "RT", 8: "CT", 9: "LT", 10: "LA", 11: "LL", 12: "H"}
const PUNCH := {1: "LA", 2: "LT", 3: "CT", 4: "RT", 5: "RA", 6: "H"}
const CL := {2: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2], 4: [1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4], 5: [1, 2, 2, 3, 3, 3, 3, 4, 4, 5, 5], 6: [2, 2, 3, 3, 4, 4, 4, 5, 5, 6, 6], 10: [3, 3, 4, 6, 6, 6, 6, 8, 8, 10, 10], 15: [5, 5, 6, 9, 9, 9, 9, 12, 12, 15, 15], 20: [6, 6, 9, 12, 12, 12, 12, 16, 16, 20, 20]}
const COST := {"hl": 2, "mt": 3, "la": 3, "ic": 1, "sw": 2, "dp": 1, "c": 1, "lw": 2, "hw": 3, "ro": 2, "wa": 2, "rd": 1, "ru": 2, "bl": 2, "bm": 2, "bh": 3, "bx": 4}
const LV := {"hl": 1, "mt": 2}
const LOCV := {"F": "Frontal", "L": "Costado izq.", "R": "Costado der.", "B": "Trasero", "T": "Torreta"}
const VT := {
	"front": {2: "F*", 3: "R", 4: "F", 5: "F", 6: "F", 7: "F", 8: "F", 9: "F", 10: "L", 11: "T", 12: "T"},
	"left": {2: "L*", 3: "F", 4: "L", 5: "L", 6: "L", 7: "L", 8: "L", 9: "L", 10: "B", 11: "T", 12: "T"},
	"right": {2: "R*", 3: "F", 4: "R", 5: "R", 6: "R", 7: "R", 8: "R", 9: "R", 10: "B", 11: "T", 12: "T"},
	"rear": {2: "B*", 3: "L", 4: "B", 5: "B", 6: "B", 7: "B", 8: "B", 9: "B", 10: "R", 11: "T", 12: "T"}}
const FORM := {"CS": {"n": "Nivel II", "size": 6}, "WOB": {"n": "Nivel II", "size": 6}, "PIR": {"n": "Banda", "size": 4}, "_clan": {"n": "Estrella", "size": 5}, "_def": {"n": "Lanza", "size": 4}}
const BIOFIX := {"tharkad": "arc", "northwind": "alt", "hesperusii": "des", "helm": "des", "luthien": "tem", "galatea": "tem", "outreach": "tem", "solaris": "tem", "terra": "tem", "coventry": "tem", "newavalon": "tem", "sian": "tem", "tikonov": "tem", "wolcott": "alt", "tukayyid": "tem"}
const BIOFORCE := {"des": {"mech": 0.6, "inf": 0.25, "mv": ["hv", "hv", "hv", "tr"]}, "pan": {"mech": 0.65, "inf": 0.4, "mv": ["hv"]}, "arc": {"mech": 0.6, "inf": 0.35, "mv": ["tr"]}, "alt": {"mech": 0.55, "inf": 0.7, "mv": ["tr"]}}

static var _loaded := false
static var mechs: Dictionary = {}   ## MECHS (se pueden añadir diseños propios en tiempo de ejecución: custom=true)
static var wpn: Dictionary = {}     ## WPN
static var vehs: Dictionary = {}    ## VEHS
static var infs: Dictionary = {}    ## INFS
static var biomes: Dictionary = {}  ## BIOMES
static var bld: Dictionary = {}     ## BLD
static var mtypes: Array = []       ## MTYPES
static var diff: Array = []         ## DIFF
static var clanpref: Dictionary = {}
static var clancodes: Array = []
static var critc: Dictionary = {}
static var _lc: Dictionary = {}     ## caché de layout()

static func norm(v: Variant) -> Variant:
	## JSON -> GDScript: floats enteros a int, claves "12" a 12
	if v is Dictionary:
		var o := {}
		for k in v:
			var kk: Variant = k
			if k is String and (k as String).is_valid_int(): kk = int(k)
			o[kk] = norm(v[k])
		return o
	if v is Array:
		var a := []
		for x in v: a.append(norm(x))
		return a
	if v is float and v == floorf(v) and absf(v) < 1e15: return int(v)
	return v

static func _read(n: String) -> Variant:
	var f := FileAccess.open("res://data/%s.json" % n, FileAccess.READ)
	if f == null:
		push_error("RulesData: falta data/%s.json" % n)
		return {}
	return norm(JSON.parse_string(f.get_as_text()))

static func ensure() -> void:
	if _loaded: return
	_loaded = true
	mechs = _read("mechs"); wpn = _read("weapons"); vehs = _read("vehicles"); infs = _read("infantry")
	biomes = _read("biomes"); bld = _read("buildings")
	var t: Dictionary = _read("rules_tables")
	mtypes = t.get("MTYPES", []); diff = t.get("DIFF", []); clanpref = t.get("CLANPREF", {}); clancodes = t.get("CLANCODES", []); critc = t.get("CRITC", {})

static func reset() -> void:
	_loaded = false; _lc = {}
	ensure()

static func is_clan(c) -> bool:
	ensure()
	return c in clancodes

## ================= estructura / armadura / ranuras (03-estructura.js) =================
static func is_of(t: int) -> Dictionary:
	var a: Array = IS_TAB[t]
	return {"H": 3, "CT": a[0], "LT": a[1], "RT": a[1], "LA": a[2], "RA": a[2], "LL": a[3], "RL": a[3]}

static func armor_of(t: int, af: int) -> Dictionary:
	var is_ := is_of(t)
	var mx := {"H": 9}
	for l in LOCS:
		if l != "H": mx[l] = is_[l] * 2
	var tot := 0
	for l in LOCS: tot += mx[l]
	var f := minf(1.0, float(af) / tot)
	var a := {}
	for l in LOCS:
		var v := maxi(1, HexRules.jround(mx[l] * f))
		if l == "CT" or l == "LT" or l == "RT":
			var rr := maxi(1, HexRules.jround(v * 0.25))
			a[l] = maxi(1, v - rr); a[l + "r"] = rr
		else:
			a[l] = mini(v, 9 if l == "H" else v)
	return a

static func fresh_state(key: String) -> Dictionary:
	ensure()
	var d: Dictionary = mechs[key]
	var ammo := []
	for a in d.am: ammo.append(a[2] * wpn[a[0]].am)
	return {"ar": (d.ar.duplicate() if d.has("ar") else armor_of(d.t, d.af)), "is": is_of(d.t), "gone": {}, "crit": {}, "ammo": ammo}

static func layout(key: String) -> Dictionary:
	ensure()
	if _lc.has(key): return _lc[key]
	var d: Dictionary = mechs[key]
	var arm := func() -> Array:
		var a := [{"t": "act", "k": "shoulder"}, {"t": "act", "k": "upper"}, {"t": "act", "k": "lower"}, {"t": "act", "k": "hand"}]
		for i in 8: a.append({"t": "e"})
		return a
	var leg := func() -> Array:
		var a := [{"t": "act", "k": "hip"}, {"t": "act", "k": "upper"}, {"t": "act", "k": "lower"}, {"t": "act", "k": "foot"}]
		for i in 2: a.append({"t": "e"})
		return a
	var N := func(n: int) -> Array:
		var a := []
		for i in n: a.append({"t": "e"})
		return a
	var L := {
		"H": [{"t": "life"}, {"t": "sens"}, {"t": "cock"}, {"t": "e"}, {"t": "sens"}, {"t": "life"}],
		"CT": [{"t": "eng"}, {"t": "eng"}, {"t": "eng"}, {"t": "gyro"}, {"t": "gyro"}, {"t": "gyro"}, {"t": "gyro"}, {"t": "eng"}, {"t": "eng"}, {"t": "eng"}, {"t": "e"}, {"t": "e"}],
		"LT": N.call(12), "RT": N.call(12), "LA": arm.call(), "RA": arm.call(), "LL": leg.call(), "RL": leg.call()}
	var place := func(loc: String, item: Dictionary, n: int) -> void:
		var c := 0
		var s := 0
		while s < L[loc].size() and c < n:
			if L[loc][s].t == "e":
				L[loc][s] = item.duplicate(); c += 1
			s += 1
	for i in d.wp.size():
		place.call(d.wp[i][1], {"t": "w", "i": i}, wpn[d.wp[i][0]].sl)
	for i in d.am.size():
		place.call(d.am[i][1], {"t": "a", "i": i}, d.am[i][2])
	_lc[key] = L
	return L

static func rating(key: String) -> int:
	ensure()
	var d: Dictionary = mechs[key]
	var f := 0.0
	for p in d.wp:
		var W: Dictionary = wpn[p[0]]
		var base: float = (W.cl * W.dmg * 0.6) if W.get("cl", 0) else float(W.dmg)
		f += base * (1.15 if W.r[1] >= 10 else 1.0) * (1.6 if W.get("ultra", 0) else 1.0)
	return HexRules.jround(d.t * 1.5 + f * 5 + d.af / 10.0 + d.w * 5)

static func k_rating(d: Dictionary, kind: String) -> int:
	if kind == "inf":
		return HexRules.jround(d.n0 * (d.pd * 5 + 0.8) * (2 if d.get("hard", 0) else 1))
	var f := 0.0
	for p in d.wp:
		var W: Dictionary = wpn[p[0]]
		var base: float = (W.cl * W.dmg * 0.6) if W.get("cl", 0) else float(W.dmg)
		f += base * (1.15 if W.r[1] >= 10 else 1.0)
	var ars := 0
	for k in d.ar: ars += d.ar[k]
	return HexRules.jround(d.t * 1.2 + f * 5 + ars / 10.0 + d.w * 4)

## rating de una unidad de combate (uRating)
static func u_rating(u: Dictionary) -> int:
	return k_rating(u.d, u.kind) if u.get("kind", "") != "" else rating(u.key)

## daño esperado de un arma con probabilidad p (expDmg)
static func exp_dmg(k: String, p: float, u = null) -> float:
	ensure()
	var w: Dictionary = wpn[k]
	if w.get("inf", 0) and u != null: return p * maxi(1, ceili(u.n * u.d.pd))
	if w.get("cl", 0):
		var e: float
		if w.get("st", 0): e = float(w.cl)
		else:
			var s := 0.0
			var wts := [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]
			var arr: Array = CL[w.cl]
			for i in 11: s += arr[i] * wts[i]
			e = s / 36.0
		return p * e * w.dmg
	return p * w.dmg * (1.8 if w.get("ultra", 0) else 1.0)

static func tmm(h: int) -> int:
	return 0 if h <= 2 else 1 if h <= 4 else 2 if h <= 6 else 3 if h <= 9 else 4 if h <= 17 else 5 if h <= 24 else 6

static func heat_mod(h: int) -> int:
	return 4 if h >= 24 else 3 if h >= 17 else 2 if h >= 13 else 1 if h >= 8 else 0

static func shut_need(h: int) -> int:
	return 99 if h >= 30 else 10 if h >= 26 else 8 if h >= 22 else 6 if h >= 18 else 4

static func ammo_need(h: int) -> int:
	return 8 if h >= 28 else 6 if h >= 23 else 4

static func p2(n: int) -> float:
	return U.p2(n)

static func hash_s(s: String) -> int:
	## hashS de 05b-biomas.js (FNV-1a de 32 bits)
	return U.hash_str(s)
