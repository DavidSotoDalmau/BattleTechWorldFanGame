class_name EcoWorld
extends RefCounted
## Adaptador mínimo del universo que economy necesita (propietarios, población, guerras, hiperdistancia, nivel de experiencia),
## traducido de core/13-universo.js. El módulo world es el dueño de esta lógica; esto solo evita bloquear las pruebas de economy.
static var SYS: Dictionary = {}
static var SYSK: Array = []
static var FCODE: Array = []
static var FCNAME: Dictionary = {}
static var _loaded := false
## integration: con true (GameBoot) los propietarios/población/centro salen del módulo world (incluye equilibrio y conquistas de S.bal / S.conq)
static var use_universe := false

static func _ensure() -> void:
	if _loaded: return
	_loaded = true
	var f := FileAccess.open("res://data/sysdata.json", FileAccess.READ)
	if f == null: return
	var d: Dictionary = JSON.parse_string(f.get_as_text())
	FCODE = d.f
	for c in d.fc: FCNAME[c] = d.fc[c][0]
	for r in d.s:
		var a0: int = int(r[5])
		SYS[r[0]] = {"k": r[0], "n": r[1], "x": r[2], "y": r[3], "sp": r[4], "a0": (null if a0 < 0 else FCODE[a0]), "pop": [r[6], r[7]], "st": int(r[8]), "ev": r[9], "i": SYSK.size()}
		SYSK.append(r[0])

static func sysk() -> Array:
	_ensure(); return SYSK

static func sys(id: String) -> Dictionary:
	_ensure(); return SYS[id]

static func sys_name(id) -> String:
	_ensure()
	return SYS[id].n if SYS.has(id) else "?"

static func month_idx(ym: int) -> int:
	return (ym / 100) * 12 + (ym % 100)

static func ei() -> int:
	return 1 if GameState.dkey() >= 304000 else 0

static func owner_at(id: String, key: int):
	var q: Dictionary = sys(id)
	var o = q.a0
	var ev: Array = q.ev
	var i := 0
	while i < ev.size():
		if int(ev[i]) > key: break
		var f: int = int(ev[i + 1])
		o = null if f < 0 else FCODE[f]
		i += 2
	return o

static func own(id: String):
	if use_universe:
		var o: String = Universe.own(id)
		return null if o == "" else o
	return owner_at(id, GameState.dkey())

static func pop(id: String) -> float:
	if use_universe: return Universe.pop(id)
	return float(sys(id).pop[ei()])

static func inhab(id: String) -> bool:
	if use_universe: return Universe.inhab(id)
	var o = own(id)
	return pop(id) > 0 and o != null and o != "ABN" and o != "UND"

static func hub() -> String:
	if use_universe: return Universe.hub()
	return "outreach" if GameState.dkey() >= 303203 else "galatea"

static func hyp(a: String, b: String) -> float:
	var A := sys(a); var B := sys(b)
	return sqrt(pow(A.x - B.x, 2) + pow(A.y - B.y, 2))

static func emp_of(f) -> String:
	var e: Dictionary = EcoData.tab("EMPN")
	return e[f] if (f != null and e.has(f)) else "Cliente independiente"

static func is_clan(c) -> bool:
	return c != null and EcoData.tab("CLANCODES").has(c)

static func fac_name(c) -> String:
	_ensure()
	var fn: Dictionary = EcoData.tab("FNAME")
	if c == null: return "null"
	if fn.has(c): return fn[c]
	if FCNAME.has(c): return FCNAME[c]
	return str(c)

static func war_of(id: String, K: int):
	var q := sys(id)
	var ev: Array = q.ev
	if ev.is_empty(): return null
	var km := month_idx(K)
	var prev = q.a0
	var nat: Dictionary = EcoData.tab("NATION")
	var i := 0
	while i < ev.size():
		var ym: int = int(ev[i])
		var nw = null if int(ev[i + 1]) < 0 else FCODE[int(ev[i + 1])]
		var dm: int = month_idx(ym) - km
		if dm >= -5 and dm <= 3 and prev != null and nw != null and prev != nw:
			var pc := is_clan(prev); var nc := is_clan(nw)
			var np = nat.get(prev); var nn = nat.get(nw)
			if pc or nc or (np != null and nn != null and np != nn):
				return {"prev": prev, "nw": nw, "ym": ym, "dm": dm, "clan": (prev if pc else (nw if nc else null))}
		prev = nw
		i += 2
	return null

static func war_name(K: int) -> String:
	if K >= 302808 and K < 303001: return "Cuarta Guerra de Sucesión"
	if K >= 303900 and K < 304002: return "Guerra de 3039"
	if K >= 304908 and K < 305905: return "Invasión Clan"
	if K >= 305905 and K < 306101: return "Operación Bulldog"
	return ""

static func urb_p(sys_id: String) -> float:
	var p := pop(sys_id)
	return 0.55 if p >= 5e8 else (0.4 if p >= 1e8 else (0.25 if p >= 2e7 else 0.1))

static func exp_level() -> int:
	var w: Array = GameState.s.get("warriors", [])
	if w.is_empty(): return 0
	var t := 0.0
	for x in w: t += (float(x.g) + float(x.p)) / 2.0
	var m := t / w.size()
	return 0 if m >= 5.5 else (1 if m >= 4.5 else (2 if m >= 3.5 else 3))

static func rep_mul() -> float:
	return 0.85 + float(GameState.s.get("rep", 40)) / 250.0
