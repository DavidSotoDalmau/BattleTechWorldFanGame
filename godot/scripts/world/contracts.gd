class_name Contracts
extends RefCounted
## Generación del tablón de contratos: genContracts de core/14 + todas las capas que la web le añade por encima, en el mismo orden de carga:
##   1) base (por mundo y guerra)  2) carrera (ui/40: paga y transporte de la unidad)  3) órdenes en servicio (ui/46)
##   4) campaña planetaria (ui/48)  5) política y reputación (ui/49)  6) mandato de la Liga Estelar (ui/50)  7) contraofensivas (ui/54)

const NEUTRAL_FLAGS := ["special", "story", "order", "pl", "conq"]

static func _t(c: Dictionary, k: String) -> bool:
	return Universe.truthy(c.get(k))

static func plain(c: Dictionary) -> bool:
	## contrato "normal": sin marcas de especial/historia/orden/planetario/conquista
	for k in NEUTRAL_FLAGS:
		if _t(c, k): return false
	return true

static func mtypes() -> Array:
	WorldData.ensure()
	return WorldData.C["MTYPES"]

static func diff() -> Array:
	WorldData.ensure()
	return WorldData.C["DIFF"]

## Tipos de misión elegibles (urbano o no) respetando la condición req de cada uno.
static func mtype_pool(urb: bool) -> Array:
	var out: Array = []
	for t in mtypes():
		if Universe.truthy(t.get("urban")) != urb: continue
		var rq = t.get("req")
		if rq != null:
			if rq == "never": continue
			if rq == "heavyLance" and not Bases.heavy_lance(): continue
		out.append(t)
	return out

static func mtype(id: String) -> Variant:
	WorldData.ensure()
	return WorldData.MTYPE_BY_ID.get(id)

static func cr() -> Variant:
	## cr(): carrera en servicio (ui/40); null si no hay o es independiente
	var s := GameState.s
	var k = s.get("career")
	if k is Dictionary and not Universe.truthy(k.get("indep")): return k
	return null

static func gen_contracts() -> void:
	_base()
	_career()
	_orders()
	_planetary()
	_politics()
	_league()
	Balance.counter()

# ---------------------------------------------------------------- 1) base
static func _base() -> void:
	var s := GameState.s
	var K := Universe.dkey()
	var km := Universe.month_idx(K)
	s["contracts"] = []
	var contracts: Array = s["contracts"]
	var ref := Universe.comp_rating()
	var empn := Universe.empn()
	var pool: Array = []
	for k in Universe.sysk():
		if Universe.inhab(k) and empn.has(Universe.own(k)) and Universe.pop(k) >= 2e6: pool.append(k)
	var used := {}
	var wars: Array = []
	for id in Universe.sysk():
		var w = Universe.war_of(id, K)
		if w != null and Universe.pop(id) > 0: wars.append({"id": id, "w": w})
	var n_war := mini(wars.size(), 3 if Rng.r.randf() < .7 else 2)
	var D := diff()
	var choose := func(list: Array) -> String:
		for t in 90:
			var k: String = Rng.pick(list)
			if used.has(k): continue
			if Rng.r.randf() < exp(-Universe.hyp(s["loc"], k) / 220.0) or t > 80:
				used[k] = true
				return k
		return Rng.pick(list)
	var mk := func(sys: String, w: Variant) -> Dictionary:
		var di := mini(3, Rng.rnd(4))
		var df: Dictionary = D[di]
		var n := 1 + Rng.rnd(3)
		var urb := Rng.r.randf() < Universe.urb_p(sys)
		var tp := mtype_pool(urb)
		var types: Array = []
		for i in n: types.append(Rng.pick(tp)["id"])
		var own_ := Universe.own(sys)
		var foe := "is"; var cl: Variant = null; var ctx := ""; var emp := ""; var ef := "PIR"
		if w != null:
			var K_war := Universe.war_name(K)
			if w["clan"] != null:
				foe = "clan"; cl = w["clan"]; ef = w["clan"]
				var is_: String = w["nw"] if Universe.is_clan(w["prev"]) else w["prev"]
				emp = Universe.emp_of(is_)
				ctx = (K_war if K_war != "" else "Guerra Clan") + ((": liberación frente al " if Universe.is_clan(w["prev"]) else ": defensa frente al ") + Universe.fac_name(cl))
			else:
				var att: String = w["nw"]; var def: String = w["prev"]
				var side := def if Rng.r.randf() < .5 else att
				emp = Universe.emp_of(side)
				ef = def if side == att else att
				ctx = (K_war if K_war != "" else "Conflicto") + ": " + Universe.fac_name(def) + " y " + Universe.fac_name(att) + " se disputan el sistema"
		else:
			emp = Universe.emp_of(own_)
		var id := Universe.nid()
		var salv: int = Rng.pick([20, 30, 40, 50, 60])
		var trans: int = Rng.pick([100, 100, 100, 100, 75, 75, 50])
		var est := Universe.jround(ref * float(df["f"]) * 1200.0 * float(df["p"]) * Universe.rep_mul() * (1.25 if foe == "clan" else 1.0) / 1000.0) * 1000
		return {"id": id, "sys": sys, "emp": emp, "df": di, "types": types, "done": 0, "salv": salv, "foe": foe, "cl": cl, "ef": ef, "ctx": ctx, "trans": trans, "tv2": 1, "est": est}
	var picks := Rng.shuffle(wars)
	for x in picks:
		if contracts.size() >= n_war: break
		if used.has(x["id"]): continue
		used[x["id"]] = true
		contracts.append(mk.call(x["id"], x["w"]))
	while contracts.size() < 5:
		var sy: String = choose.call(pool)
		contracts.append(mk.call(sy, null))
	s["specials"] = (s.get("specials", []) as Array).filter(func(sp): return km <= int(sp["exp"]))
	for sp in s["specials"]:
		var present := false
		for x in contracts:
			if x["id"] == sp["id"]: present = true
		if not present and not Universe.truthy(sp.get("gone")): contracts.push_front(sp)

# ---------------------------------------------------------------- 2) carrera (ui/40)
static func _career() -> void:
	var k = cr()
	if k == null: return
	for c in GameState.s["contracts"]:
		if _t(c, "special") or _t(c, "story"): continue
		c["emp"] = k["emp"]; c["noreq"] = 1; c["trans"] = 100
		c["est"] = Universe.jround(float(c["est"]) * float(k["share"]) / 1000.0) * 1000

# ---------------------------------------------------------------- 3) órdenes en servicio (ui/46)
static func _orders() -> void:
	var k = cr()
	if k == null: return
	var s := GameState.s
	var sp: Array = []
	var o: Variant = null
	for c in s["contracts"]:
		if _t(c, "special") or _t(c, "story"): sp.append(c)
		elif o == null: o = c
	if o == null: return
	if o["foe"] == "clan":
		o["est"] = Universe.jround(float(o["est"]) / 1.25 / 1000.0) * 1000
		o["foe"] = "is"; o["cl"] = null; o["ef"] = "PIR"
	o["sys"] = s["loc"]; o["ctx"] = ""; o["order"] = 1
	var urb := Rng.r.randf() < Universe.urb_p(s["loc"])
	var pool := mtype_pool(urb)
	var gp := pool.filter(func(t): return Universe.truthy(t.get("gar")))
	var pp := pool.filter(func(t): return Universe.truthy(t.get("pat")))
	var cp := pool.filter(func(t): return not Universe.truthy(t.get("gar")) and not Universe.truthy(t.get("pat")))
	var types: Array = []
	for i in 1 + Rng.rnd(2):
		var r := Rng.r.randf()
		types.append((Rng.pick(gp) if r < .35 else (Rng.pick(pp) if r < .65 else Rng.pick(cp)))["id"])
	o["types"] = types
	s["contracts"] = sp + [o]

# ---------------------------------------------------------------- 4) campaña planetaria (ui/48)
static func _planetary() -> void:
	var s := GameState.s
	var car = s.get("career")
	if car is Dictionary and not Universe.truthy(car.get("indep")): return
	if not Planetary.lc_ready(): return
	for x in s["contracts"]:
		if _t(x, "pl"): return
	var base: Variant = null
	for x in s["contracts"]:
		if Universe.id_eq(x["id"], s.get("active")) or _t(x, "special") or _t(x, "story") or _t(x, "order"): continue
		var mt = mtype(str(x["types"][0]))
		if mt != null and not Universe.truthy(mt.get("urban")):
			base = x; break
	if base == null or Rng.r.randf() > .7: return
	var c: Dictionary = (base as Dictionary).duplicate(true)
	c["id"] = Universe.nid(); c["types"] = ["pl"]; c["done"] = 0; c["pl"] = 1
	c["est"] = Universe.jround(float(base["est"]) * 3.2 / 1000.0) * 1000
	c["ctx"] = (str(c["ctx"]) + " · " if c.get("ctx", "") != "" else "") + Universe.tx("Campaña planetaria: exige dos o más lanzas.", "Planetary campaign: requires two or more lances.", "Planetenkampagne: erfordert zwei oder mehr Lanzen.")
	s["contracts"].append(c)

# ---------------------------------------------------------------- 5) política (ui/49)
static func _politics() -> void:
	var s := GameState.s
	var repf: Array = WorldData.C["REPF"]
	s["contracts"] = (s["contracts"] as Array).filter(func(c):
		if _t(c, "fx") or Universe.id_eq(c["id"], s.get("active")) or not plain(c): return true
		var code := Politics.code_of(c)
		return not (code in repf and Politics.val(code) <= -30))
	for c in s["contracts"]:
		if _t(c, "fx") or not plain(c): continue
		c["fx"] = 1
		var code := Politics.code_of(c)
		c["fc"] = code
		var v := Politics.val(code)
		if v > 0: c["est"] = Universe.jround(float(c["est"]) * (1.0 + v / 250.0) / 1000.0) * 1000
		if v >= 30: c["trans"] = 100
		if v >= 50 and Rng.r.randf() < .3:
			c["elite"] = 1
			c["est"] = Universe.jround(float(c["est"]) * 1.35 / 1000.0) * 1000
			c["salv"] = mini(90, int(c.get("salv", 30)) + 20)
			c["trans"] = 100
			c["ctx"] = (str(c["ctx"]) + " · " if c.get("ctx", "") != "" else "") + Universe.tx("Contrato de confianza de " + Politics.pol_name(code), "Trusted contract from " + Politics.pol_name(code), "Vertrauensvertrag von " + Politics.pol_name(code))

# ---------------------------------------------------------------- 6) mandato de la Liga (ui/50)
static func _league() -> void:
	var s := GameState.s
	var p = s.get("pol")
	if not (p is Dictionary) or not Universe.truthy(p.get("sl")): return
	for c in s["contracts"]:
		if _t(c, "slx") or not plain(c): continue
		c["slx"] = 1
		c["est"] = Universe.jround(float(c["est"]) * 1.25 / 1000.0) * 1000
		c["ctx"] = (str(c["ctx"]) + " · " if c.get("ctx", "") != "" else "") + Universe.tx("Mandato de la Liga Estelar", "Star League mandate", "Mandat der Sternenliga")
