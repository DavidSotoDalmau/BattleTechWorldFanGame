class_name CityDeps
extends RefCounted
## Dependencias del módulo city con otros módulos (rules, world, economy) y acceso a los datos city_*.json.
## Todo lo que pertenece a otro módulo se resuelve con `set_impl(nombre, callable)`; si no hay implementación se usa un
## valor por defecto mínimo (documentado en godot/docs/needs-city.md). Así city es probable sin esperar al resto.

static var impl: Dictionary = {}
static var _cache: Dictionary = {}
static var _sys: Dictionary = {}
static var _sysk: Array = []
static var _fcode: Array = []

static func set_impl(n: String, f: Callable) -> void:
	impl[n] = f

static func clear_impl() -> void:
	impl.clear()

static func has_impl(n: String) -> bool:
	return impl.has(n)

static func call_impl(n: String, args: Array = [], dflt: Variant = null) -> Variant:
	if impl.has(n): return (impl[n] as Callable).callv(args)
	return dflt

# ---------- datos ----------
static func intify(v: Variant) -> Variant:
	match typeof(v):
		TYPE_FLOAT:
			if v == floorf(v) and absf(v) < 1e15: return int(v)
			return v
		TYPE_ARRAY:
			for i in v.size(): v[i] = intify(v[i])
			return v
		TYPE_DICTIONARY:
			for k in v.keys(): v[k] = intify(v[k])
			return v
	return v

static func jload(name: String) -> Variant:
	if _cache.has(name): return _cache[name]
	var f := FileAccess.open("res://data/city_%s.json" % name, FileAccess.READ)
	if f == null:
		push_error("No se encuentra data/city_%s.json" % name)
		return {}
	var v: Variant = intify(JSON.parse_string(f.get_as_text()))
	_cache[name] = v
	return v

static func jround(x: float) -> int:
	## Math.round de JS (la mitad hacia +infinito)
	return int(floorf(x + 0.5))

static func s() -> Dictionary:
	return GameState.s

static func mechs_data() -> Dictionary:
	return GameData.mechs

static func truthy(v: Variant) -> bool:
	if v == null: return false
	match typeof(v):
		TYPE_BOOL: return v
		TYPE_INT: return v != 0
		TYPE_FLOAT: return v != 0.0
		TYPE_STRING: return v != ""
	return true

# ---------- sistemas estelares (data/sysdata.json); world puede sustituirlos con set_impl ----------
static func _load_sys() -> void:
	if not _sys.is_empty(): return
	var f := FileAccess.open("res://data/sysdata.json", FileAccess.READ)
	if f == null: return
	var d: Dictionary = JSON.parse_string(f.get_as_text())
	_fcode = d["f"]
	for r in d["s"]:
		var a0i := int(r[5])
		_sys[r[0]] = {"k": r[0], "n": r[1], "x": r[2], "y": r[3], "sp": r[4], "a0": (null if a0i < 0 else _fcode[a0i]), "pop": [r[6], r[7]], "st": int(r[8]), "ev": r[9], "i": _sysk.size()}
		_sysk.append(r[0])

static func sysk() -> Array:
	if impl.has("sysk"): return impl["sysk"].call()
	_load_sys()
	return _sysk

static func dkey() -> int:
	return GameState.dkey()

static func month_idx(ym: int) -> int:
	if impl.has("month_idx"): return impl["month_idx"].call(ym)
	return (ym / 100) * 12 + (ym % 100)

static func ei() -> int:
	return 1 if dkey() >= 304000 else 0

static func sys_name(id: String) -> String:
	if impl.has("sys_name"): return impl["sys_name"].call(id)
	_load_sys()
	return _sys[id]["n"] if _sys.has(id) else id

static func owner_at(id: String, key: int) -> Variant:
	_load_sys()
	if not _sys.has(id): return null
	var q: Dictionary = _sys[id]
	var o: Variant = q["a0"]
	var ev: Array = q["ev"]
	var i := 0
	while i < ev.size():
		if int(ev[i]) > key: break
		var f := int(ev[i + 1])
		o = null if f < 0 else _fcode[f]
		i += 2
	return o

static func own(id: String) -> Variant:
	if impl.has("own"): return impl["own"].call(id)
	return owner_at(id, dkey())

static func pop(id: String) -> float:
	if impl.has("pop"): return float(impl["pop"].call(id))
	_load_sys()
	if not _sys.has(id): return 0.0
	return float(_sys[id]["pop"][ei()])

static func inhab(id: String) -> bool:
	if impl.has("inhab"): return impl["inhab"].call(id)
	var o: Variant = own(id)
	return pop(id) > 0.0 and o != null and o != "ABN" and o != "UND"

static func hub() -> String:
	if impl.has("hub"): return impl["hub"].call()
	return "outreach" if dkey() >= 303203 else "galatea"

static func war_of(id: String, k: int) -> Variant:
	## world: guerra activa en el sistema (Dictionary) o null
	return call_impl("war_of", [id, k], null)

# ---------- economía / reglas (con valores por defecto mínimos) ----------
static func new_id() -> int:
	var st := s()
	st["nid"] = int(st.get("nid", 0)) + 1
	return st["nid"]

static func rating(key: String) -> int:
	if impl.has("rating"): return impl["rating"].call(key)
	var d: Dictionary = GameData.mechs[key]
	var f := 0.0
	for wp in d["wp"]:
		var W: Dictionary = GameData.weapons[wp[0]]
		var dm: float = (float(W["cl"]) * float(W["dmg"]) * 0.6) if CityDeps.truthy(W.get("cl")) else float(W["dmg"])
		f += dm * (1.15 if float(W["r"][1]) >= 10.0 else 1.0) * (1.6 if CityDeps.truthy(W.get("ultra")) else 1.0)
	return jround(float(d["t"]) * 1.5 + f * 5.0 + float(d["af"]) / 10.0 + float(d["w"]) * 5.0)

static func comp_rating() -> int:
	if impl.has("comp_rating"): return impl["comp_rating"].call()
	var r: Array = []
	for m in s().get("mechs", []): r.append(rating(m["key"]))
	r.sort(); r.reverse()
	var t := 0
	for i in mini(4, r.size()): t += int(r[i])
	return t if t > 0 else 200

static func exp_level() -> int:
	if impl.has("exp_level"): return impl["exp_level"].call()
	var w: Array = s().get("warriors", [])
	if w.is_empty(): return 0
	var sum := 0.0
	for x in w: sum += (float(x["g"]) + float(x["p"])) / 2.0
	var m := sum / w.size()
	return 0 if m >= 5.5 else (1 if m >= 4.5 else (2 if m >= 3.5 else 3))

static func add_days(n: int) -> void:
	## economy: avanza el calendario (nómina, curación semanal, mercado...). Por defecto solo cuenta días y emite el hook `days`.
	if impl.has("add_days"):
		impl["add_days"].call(n)
		return
	var st := s()
	st["day"] = int(st.get("day", 0)) + n
	Hooks.emit("days", [n])

static func mk_mech(key: String, used: bool = false) -> Dictionary:
	if impl.has("mk_mech"): return impl["mk_mech"].call(key, used)
	return {"id": new_id(), "key": key, "pilot": null, "sys": s().get("loc"), "st": fresh_state(key)}

static func fresh_state(key: String) -> Dictionary:
	if impl.has("fresh_state"): return impl["fresh_state"].call(key)
	var d: Dictionary = GameData.mechs[key]
	var ar: Dictionary = {}
	if d.has("ar"): ar = (d["ar"] as Dictionary).duplicate()
	return {"ar": ar, "is": {}, "gone": {}, "crit": {}, "ammo": []}

static func mech_name(m: Dictionary) -> String:
	if impl.has("mech_name"): return impl["mech_name"].call(m)
	var d: Dictionary = GameData.mechs[m["key"]]
	return "%s %s" % [d["n"], d["v"]]

static func loot_parts() -> Dictionary:
	if impl.has("loot_parts"): return impl["loot_parts"].call()
	return {"arm": 40 + Rng.rnd(80), "isp": 0, "loc": 0, "ieq": 0, "wep": {}, "cmp": {}}

static func wh_add(p: Dictionary) -> void:
	call_impl("wh_add", [p])

static func parts_lines(p: Dictionary) -> Array:
	if impl.has("parts_lines"): return impl["parts_lines"].call(p)
	var L: Array = []
	if int(p.get("arm", 0)) > 0: L.append("Además rescatas %d pts de blindaje para el almacén." % int(p["arm"]))
	return L

static func repair_quote(m: Dictionary) -> Dictionary:
	if impl.has("repair_quote"): return impl["repair_quote"].call(m)
	return {"work": 0, "cost": 0}

static func mrb_sync() -> void:
	call_impl("mrb_sync")

static func gen_contracts() -> void:
	call_impl("gen_contracts")

static func gen_market() -> void:
	call_impl("gen_market")

static func start_campaign(pk: Variant, name: String, custom: Variant, era: String, cmdr: Dictionary) -> bool:
	if not impl.has("start_campaign"):
		push_warning("CityDeps: falta la implementación de start_campaign (economy)")
		return false
	var r: Variant = impl["start_campaign"].call(pk, name, custom, era, cmdr)
	return r == null or (r is bool and r) or r is Dictionary

static func battle_active() -> bool:
	return GameState.battle != null

## Enlaza city con las implementaciones reales de economy y world (si existen en el proyecto). Llamar una vez al arrancar, después de
## CityHooks.install(). Sin esto, city usa sus mínimos por defecto y los stubs de las pruebas. NOTA: Contracts.gen_contracts (world) ya aplica
## el reparto del empleador en servicio (su paso _career equivale a Career.after_gen_contracts), por eso NO se vuelve a llamar aquí.
static func wire_default() -> void:
	set_impl("start_campaign", func(pk, name, custom, era, cmdr): return Company.start_campaign(pk, name, custom, era, cmdr))
	set_impl("mk_mech", func(key, used): return Company.mk_mech(key, used))
	set_impl("fresh_state", func(key): return EcoRules.fresh_state(key))
	set_impl("gen_contracts", func(): Contracts.gen_contracts())
	set_impl("gen_market", func(): Company.gen_market())
	set_impl("add_days", func(n): Company.add_days(n))
	set_impl("mech_name", func(m): return Company.mech_name(m))
	set_impl("comp_rating", func(): return Company.comp_rating())
	set_impl("rating", func(key): return EcoRules.rating(key))
	set_impl("repair_quote", func(m): return Warehouse.repair_quote(m))
	set_impl("loot_parts", func(): return Warehouse.loot_parts())
	set_impl("wh_add", func(p): Warehouse.wh_add(p))
	set_impl("parts_lines", func(p): return Warehouse.parts_lines(p))
	set_impl("mrb_sync", func(): Universe.mrb_sync())
	set_impl("exp_level", func(): return Universe.exp_level())
	set_impl("sys_name", func(id): return Universe.sys_name(id))
	set_impl("own", func(id): return Universe.own(id))
	set_impl("pop", func(id): return Universe.pop(id))
	set_impl("inhab", func(id): return Universe.inhab(id))
	set_impl("hub", func(): return Universe.hub())
	set_impl("war_of", func(id, k): return Universe.war_of(id, k))
