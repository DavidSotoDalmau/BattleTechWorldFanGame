class_name Support
extends RefCounted
## Apoyo CityTech propio: vehículos e infantería (S.sup). Traducción de ui/31-citytech-apoyo.js.
## La selección de desplegados (window.DEPS) es Support.deps.
static var deps: Array = []

static func def(s: Dictionary) -> Dictionary:
	return EcoRules.sup_def(s)

static func cap() -> int:
	return Fleet.bays() * 2

static func list() -> Array:
	var S := GameState.s
	if not S.has("sup") or S.sup == null: S["sup"] = []
	return S.sup

static func cond(s: Dictionary) -> float:
	var d := def(s)
	if s.kind == "inf":
		var n: float = float(s.st.n) if (s.get("st") != null and s.st.get("n") != null) else float(d.n0)
		return Eco.cl(n / float(d.n0), 0.0, 1.0)
	if s.get("st") == null: return 1.0
	var c := 0.0; var m := 0.0
	for k in d.ar:
		c += float(s.st.ar.get(k, 0)); m += float(d.ar[k])
	for k in d["is"]:
		c += float(s.st["is"].get(k, 0)) * 2; m += float(d["is"][k]) * 2
	return Eco.cl(c / m, 0.0, 1.0)

static func repair_cost(s: Dictionary) -> int:
	return Warehouse.sup_plan(s, Warehouse.wh_stock()).cost

static func needs(s: Dictionary) -> bool:
	return cond(s) < 1.0

static func monthly() -> int:
	var t := 0.0
	for s in GameState.s.get("sup", []):
		var d := def(s)
		t += float(d.n0) * 60 if s.kind == "inf" else float(d.t) * 80
	return int(t)

static func crew(s: Dictionary) -> Dictionary:
	var m: int = int(s.get("m", 0))
	return {"name": "Dotación de " + def(s).n, "g": 2 if m >= 8 else (3 if m >= 3 else 4), "p": 5, "w": 0, "xp": 0, "m": 0}

static func summary(d: Dictionary, kind: String) -> String:
	var ws := []
	for w in d.wp: ws.append(GameData.weapons[w[0]].n)
	if kind == "inf":
		return "%d soldados · mov %s%s · %s" % [int(d.n0), Eco.ns(d.w), ("/salto " + Eco.ns(d.j)) if Eco.b(d.get("j")) else "", ", ".join(ws)]
	return "%s t · mov %s (%s) · blindaje %d · %s" % [Eco.ns(d.t), Eco.ns(d.w), "aerodeslizador" if d.get("mv") == "hv" else "orugas", int(Eco.sum_vals(d.ar)), ", ".join(ws)]

static func buy(key: String, kind: String) -> Dictionary:
	var S := GameState.s
	var M: Dictionary = GameData.infantry if kind == "inf" else GameData.vehicles
	var m = M.get(key)
	list()
	if m == null or S.cb < m.c or S.sup.size() >= cap(): return Eco.toast("No puedes comprarlo: fondos o cabida insuficientes.")
	S.cb -= int(m.c)
	S.sup.append({"id": Eco.new_id(), "key": key, "kind": kind, "sys": S.loc, "st": null, "m": 0})
	Company.jlog("Compras %s por %s C." % [m.n, U.fmt(m.c)])
	Eco.save()
	return Eco.ok()

static func repair(id) -> Dictionary:
	var S := GameState.s
	var s = find(id)
	if s == null or not needs(s): return {"ok": false, "msg": ""}
	var stk := Warehouse.wh_stock()
	var p := Warehouse.sup_plan(s, stk)
	var c: int = p.cost
	if S.cb < c: return {"ok": false, "msg": ""}
	var w := Warehouse.wh()
	w.arm = stk.arm; w.isp = stk.isp; w.ieq = stk.ieq
	S.cb -= c
	s.st = null
	Company.jlog("%s %s (%s C)." % ["Repones bajas de" if s.kind == "inf" else "Reparas", def(s).n, U.fmt(c)])
	Eco.save()
	return Eco.ok({"cost": c})

static func sell_price(s: Dictionary) -> int:
	return Eco.jround(float(def(s).c) * 0.5 * maxf(0.4, cond(s)))

static func sell(id) -> Dictionary:
	var S := GameState.s
	var s = find(id)
	if s == null: return {"ok": false, "msg": ""}
	var v := sell_price(s)
	S.cb += v
	S.sup.erase(s)
	deps.erase(s.id)
	Eco.save()
	return Eco.ok({"v": v})

static func find(id):
	for s in list():
		if s.id == id: return s
	return null

static func toggle_deploy(id) -> void:
	if deps.has(id): deps.erase(id)
	elif deps.size() < 4: deps.append(id)

## supInit: despliega por defecto los 3 mejores con estado > 25 %
static func init_deploy() -> void:
	var l := list().duplicate()
	l.sort_custom(func(a, b):
		return cond(b) * EcoRules.k_rating(def(b), b.kind) < cond(a) * EcoRules.k_rating(def(a), a.kind))
	deps = []
	for s in l:
		if cond(s) > 0.25 and deps.size() < 3: deps.append(s.id)

## supUnits: unidades de combate de los desplegados (usa rules:mk_veh / rules:mk_inf si existen)
static func units(dep_ids = null) -> Array:
	var out := []
	var ids: Array = dep_ids if dep_ids != null else deps
	for id in ids:
		var s = find(id)
		if s == null: continue
		var u: Dictionary = EcoRules.mk_inf(0, "p", s.key, crew(s)) if s.kind == "inf" else EcoRules.mk_veh(0, "p", s.key, crew(s))
		u["sid"] = s.id
		if s.get("st") != null:
			if s.kind == "inf":
				if s.st.get("n") != null: u["n"] = s.st.n
			else:
				u["ar"] = s.st.ar.duplicate(); u["is"] = s.st["is"].duplicate(); u["gone"] = s.st.get("gone", {}).duplicate(); u["crit"] = s.st.get("crit", {}).duplicate(true)
				if s.st.has("ammo"): u["ammo"] = s.st.ammo.duplicate()
		out.append(u)
	return out

## supAfter: tras el combate, actualiza o pierde el apoyo
static func after(u: Dictionary, lines: Array) -> void:
	var S := GameState.s
	var s = find(u.get("sid"))
	if s == null: return
	if Eco.b(u.get("dead")) or (u.get("kind") == "inf" and u.n <= 0):
		S.sup.erase(s)
		lines.append("Perdido: %s." % EcoRules.uname(u))
		return
	s.st = {"n": u.n} if u.kind == "inf" else {"ar": u.ar, "is": u["is"], "gone": u.gone, "crit": u.crit, "ammo": u.ammo}
	s.m = int(s.get("m", 0)) + 1

## hub:before — el apoyo viaja con la compañía
static func follow_loc() -> void:
	var S := GameState.s
	for s in S.get("sup", []): s.sys = S.loc
