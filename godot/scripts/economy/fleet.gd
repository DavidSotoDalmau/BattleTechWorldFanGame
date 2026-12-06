class_name Fleet
extends RefCounted
## Flota de DropShips y JumpShip propios: bahías, cazas, mantenimiento y compraventa en el astillero.
## Traducción de core/13-universo.js (fleetKeys, fleetBays, fleetFtr, fleetT, fleetG, fleetCap, shipMonthly) y de las acciones
## buyxds / sellxds / buyds / buyjs de ui/26-mapa-estelar.js. (world es dueño del viaje; esta parte es solo compra/venta y capacidad.)
const FLEETMAX := 4

static func keys() -> Array:
	var s := GameState.s
	var r := [s.get("ds", "LEO") if s.get("ds") != null else "LEO"]
	r.append_array(s.get("fleet", []))
	return r

static func bays() -> int:
	var t := 0
	for k in keys(): t += int(GameData.dropships[k].bays)
	return t

static func ftr() -> int:
	var t := 0
	for k in keys(): t += int(GameData.dropships[k].get("ftr", 0))
	return t

static func tons() -> float:
	var t := 0.0
	for k in keys(): t += float(GameData.dropships[k].t)
	return t

static func g() -> float:
	var m := 1e9
	for k in keys(): m = minf(m, float(GameData.dropships[k].g))
	return m

static func cap() -> int:
	var s := GameState.s
	if Eco.b(s.get("js")): return int(EcoData.tab("JUMPS")[s.js].col)
	return FLEETMAX

static func ship_monthly() -> int:
	var c := 0.0
	for k in keys():
		var d: Dictionary = GameData.dropships[k]
		c += float(d.crew) * 1000 + float(d.c) * 0.0003
	var s := GameState.s
	if Eco.b(s.get("js")): c += float(EcoData.tab("JUMPS")[s.js].c) * 0.0002
	return Eco.jround(c)

static func buy_xds(k: String) -> Dictionary:
	var s := GameState.s
	if not GameData.dropships.has(k): return {"ok": false, "msg": ""}
	var n: Dictionary = GameData.dropships[k]
	if keys().size() >= cap(): return Eco.toast("No hay collar ni hueco para otro DropShip.")
	if float(n.c) > float(s.cb): return Eco.toast("Fondos insuficientes.")
	s.cb -= int(n.c)
	if not s.has("fleet"): s["fleet"] = []
	s.fleet.append(k)
	Company.jlog("Compras un DropShip %s auxiliar por %s C. Capacidad de la flota: %d mechs." % [n.n, U.fmt(n.c), bays()])
	Eco.save()
	return Eco.ok()

static func sell_xds(i: int) -> Dictionary:
	var s := GameState.s
	var fl: Array = s.get("fleet", [])
	if i < 0 or i >= fl.size(): return {"ok": false, "msg": ""}
	var k: String = fl[i]
	var v := Eco.jround(float(GameData.dropships[k].c) * 0.5)
	fl.remove_at(i)
	s.cb += v
	Company.jlog("Vendes un DropShip %s auxiliar por %s C." % [GameData.dropships[k].n, U.fmt(v)])
	Eco.save()
	return Eco.ok({"v": v})

static func buy_ds(k: String) -> Dictionary:
	var s := GameState.s
	var cur: Dictionary = GameData.dropships[s.ds]; var n: Dictionary = GameData.dropships[k]
	var net: int = int(n.c) - Eco.jround(float(cur.c) * 0.5)
	if net > s.cb: return Eco.toast("Fondos insuficientes.")
	s.cb -= net
	s.ds = k
	Company.jlog("Cambias tu DropShip por una %s." % n.n)
	Eco.save()
	return Eco.ok()

static func buy_js(k: String) -> Dictionary:
	var s := GameState.s
	var J: Dictionary = EcoData.tab("JUMPS")
	var n: Dictionary = J[k]
	if keys().size() > int(n.col):
		return Eco.toast("Ese JumpShip solo tiene %d collar%s y tu flota tiene %d DropShips. Vende alguna nave auxiliar." % [int(n.col), "es" if int(n.col) > 1 else "", keys().size()])
	var net: int = int(n.c) - (Eco.jround(float(J[s.js].c) * 0.5) if Eco.b(s.get("js")) else 0)
	if net > s.cb: return Eco.toast("Fondos insuficientes.")
	s.cb -= net
	s.js = k
	Company.jlog("Adquieres un JumpShip %s." % n.n)
	Eco.save()
	return Eco.ok()
