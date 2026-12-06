class_name PartsMarket
extends RefCounted
## Almacén: venta selectiva con cantidad y precio, y mercado de repuestos por sistema renovado cada mes.
## Traducción de ui/55-mercado-partes.js. Un id de pieza es 'arm' | 'isp' | 'loc' | 'ieq' | 'wep:CLAVE' | 'cmp:CLAVE'.
const PMBASE_FIX := {"arm": 120, "isp": 500, "loc": 50000, "ieq": 3000}
const PMSELL := 40
static var _clan_w = null

static func wpn(k: String) -> Dictionary: return GameData.weapons[k]

static func split_id(id: String) -> Array:
	var p := id.split(":")
	return [p[0], p[1] if p.size() > 1 else ""]

static func base(id: String) -> float:
	var tk := split_id(id)
	var t: String = tk[0]; var k: String = tk[1]
	if PMBASE_FIX.has(t): return float(PMBASE_FIX[t])
	if t == "wep": return float(wpn(k).c) / float(wpn(k).sl)
	if t == "cmp": return float(EcoData.tab("CRITC").get(k, 0))
	return 0.0

static func pm_name(id: String) -> String:
	var tk := split_id(id)
	var t: String = tk[0]; var k: String = tk[1]
	match t:
		"arm": return I18n.tx("Blindaje (pts)", "Armor (pts)", "Panzerung (Pkt.)")
		"isp": return I18n.tx("Estructura interna (pts)", "Internal structure (pts)", "Interne Struktur (Pkt.)")
		"loc": return I18n.tx("Sección de chasis", "Chassis section", "Chassis-Sektion")
		"ieq": return I18n.tx("Equipo de infantería", "Infantry gear", "Infanterieausrüstung")
		"wep": return wpn(k).n
	return EcoData.tab("CMPN")[k]

static func have(id: String) -> int:
	var w := Warehouse.wh()
	var tk := split_id(id)
	var t: String = tk[0]; var k: String = tk[1]
	if t == "wep": return int(w.wep.get(k, 0))
	if t == "cmp": return int(w.cmp.get(k, 0))
	return int(w.get(t, 0))

static func set_n(id: String, n: float) -> void:
	var w := Warehouse.wh()
	var tk := split_id(id)
	var t: String = tk[0]; var k: String = tk[1]
	var q: int = maxi(0, Eco.jround(n))
	if t == "wep":
		if q != 0: w.wep[k] = q
		else: w.wep.erase(k)
	elif t == "cmp":
		if q != 0: w.cmp[k] = q
		else: w.cmp.erase(k)
	else:
		w[t] = q

static func list() -> Array:
	var w := Warehouse.wh()
	var o := []
	for t in ["arm", "isp", "loc", "ieq"]:
		if Eco.b(w.get(t)): o.append(t)
	for k in w.wep:
		if Eco.b(w.wep[k]): o.append("wep:" + k)
	for k in w.cmp:
		if Eco.b(w.cmp[k]): o.append("cmp:" + k)
	return o

static func accept_frac(p: float) -> float:
	return 1.0 if p <= PMSELL else Eco.cl(1.0 - (p - PMSELL) / 50.0, 0.0, 1.0)

## venta: hasta el 40 % del valor se vende todo; más caro, solo una parte y un intento por día y pieza
static func sell(id: String, q, p) -> Dictionary:
	var S := GameState.s
	var hv := have(id)
	var qq: int = int(Eco.cl(floor(float(q) if q != null else 0.0), 0, hv))
	var pp: int = int(Eco.cl(Eco.jround(float(p) if p != null else 0.0), 20, 150))
	if qq == 0: return Eco.toast(I18n.tx("Indica una cantidad.", "Enter a quantity.", "Menge angeben."))
	if not S.has("pmlock") or S.pmlock == null: S["pmlock"] = {}
	if pp > PMSELL and S.pmlock.get(id) == S.day:
		return Eco.toast(I18n.tx("Los compradores de esta pieza ya pasaron hoy. Vuelve mañana o baja el precio.", "Buyers for this item already came by today. Come back tomorrow or lower the price.", "Die Käufer für dieses Teil waren heute schon da. Komm morgen wieder oder senke den Preis."))
	var exp_: float = qq * accept_frac(pp)
	var n: int = int(floor(exp_))
	if Eco.rf() < exp_ - n: n += 1
	if pp > PMSELL: S.pmlock[id] = S.day
	if n == 0: return Eco.toast(I18n.tx("Nadie paga ese precio hoy.", "Nobody pays that price today.", "Zu diesem Preis kauft heute niemand."))
	var unit: int = Eco.jround(base(id) * pp / 100.0)
	var tot: int = n * unit
	set_n(id, hv - n)
	S.cb += tot
	Company.jlog(I18n.tx("Vendes %d × %s a %s C (%d %% del valor): %s C." % [n, pm_name(id), U.fmt(unit), pp, U.fmt(tot)],
		"You sell %d × %s at %s C (%d %% of value): %s C." % [n, pm_name(id), U.fmt(unit), pp, U.fmt(tot)],
		"Du verkaufst %d × %s für %s C (%d %% des Werts): %s C." % [n, pm_name(id), U.fmt(unit), pp, U.fmt(tot)]))
	Eco.save()
	return Eco.ok({"n": n, "unit": unit, "tot": tot})

## armas que solo existen en mechs Clan
static func clan_w() -> Array:
	if _clan_w != null: return _clan_w
	var cl := []; var is_ := []
	for key in GameData.mechs:
		var m: Dictionary = GameData.mechs[key]
		for w in m.wp:
			var tgt: Array = cl if Eco.b(m.get("clan")) else is_
			if not tgt.has(w[0]): tgt.append(w[0])
	_clan_w = []
	for k in cl:
		if not is_.has(k): _clan_w.append(k)
	return _clan_w

static func gen(ym: int) -> Dictionary:
	var it := []
	var add := func(id: String, n: int, lo: float, hi: float, mul: float = 1.0) -> void:
		if n > 0:
			var p: int = Eco.jround(base(id) * (lo + Eco.rf() * (hi - lo)) * mul / 10.0) * 10
			it.append({"id": id, "n": n, "p": p if p != 0 else 1})
	add.call("arm", 120 + Rng.rnd(300), 1.15, 1.4)
	add.call("isp", 40 + Rng.rnd(120), 1.15, 1.4)
	add.call("loc", Rng.rnd(3), 1.3, 1.6)
	if Eco.rf() < 0.5: add.call("ieq", 10 + Rng.rnd(30), 1.15, 1.4)
	var cw := clan_w()
	var cand := []
	for k in GameData.weapons:
		var W: Dictionary = GameData.weapons[k]
		if float(W.c) > 0 and Eco.b(W.get("sl")) and not cw.has(k) and W.get("dmg") != null: cand.append(k)
	var pool: Array = Eco.shuffled(cand).slice(0, 7)
	for k in pool:
		add.call("wep:" + k, (1 + Rng.rnd(2)) if int(wpn(k).sl) >= 4 else (1 + Rng.rnd(4)), 1.2, 1.5)
	if ym >= 305101:
		var cc := []
		for k in cw:
			if float(wpn(k).c) > 0 and Eco.b(wpn(k).get("sl")): cc.append(k)
		for k in Eco.shuffled(cc).slice(0, 2):
			if Eco.rf() < 0.35: add.call("wep:" + k, 1, 1.2, 1.5, 2.5)
	for k in Eco.shuffled(EcoData.tab("CMPN").keys()).slice(0, 2):
		add.call("cmp:" + k, 1, 1.3, 1.6)
	return {"ym": ym, "items": it}

static func stock() -> Dictionary:
	var S := GameState.s
	var ym: int = GameState.dkey()
	if not S.has("pmk") or S.pmk == null: S["pmk"] = {}
	if not S.pmk.has(S.loc) or int(S.pmk[S.loc].ym) != ym: S.pmk[S.loc] = gen(ym)
	return S.pmk[S.loc]

static func buy(i: int, q = 1) -> Dictionary:
	var S := GameState.s
	var st := stock()
	if i < 0 or i >= st.items.size(): return {"ok": false, "msg": ""}
	var e: Dictionary = st.items[i]
	var qq: int = int(Eco.cl(floor(float(q) if q != null else 1.0), 1, int(e.n)))
	if float(e.p) * qq > float(S.cb):
		qq = int(floor(float(S.cb) / float(e.p)))
		if qq < 1: return Eco.toast(I18n.tx("Fondos insuficientes.", "Insufficient funds.", "Nicht genug Geld."))
	var hv := have(e.id)
	var n := qq
	while n > 0:
		set_n(e.id, hv + n)
		if Warehouse.wh_used() <= Warehouse.wh_cap() + 1e-9: break
		n -= 1
	if n <= 0:
		set_n(e.id, hv)
		return Eco.toast(I18n.tx("No cabe en el almacén. Vende piezas o amplía con más naves de descenso.", "It does not fit in the warehouse. Sell parts or add more DropShips.", "Passt nicht ins Lager. Verkaufe Teile oder hole mehr Landungsschiffe."))
	var cost: int = n * int(e.p)
	S.cb -= cost
	e.n -= n
	if e.n <= 0: st.items.remove_at(i)
	var extra := ""
	if n < qq: extra = I18n.tx(" (solo cabían %d)" % n, " (only %d fit)" % n, " (nur %d passten)" % n)
	Company.jlog(I18n.tx("Compras %d × %s por %s C." % [n, pm_name(e.id), U.fmt(cost)], "You buy %d × %s for %s C." % [n, pm_name(e.id), U.fmt(cost)], "Du kaufst %d × %s für %s C." % [n, pm_name(e.id), U.fmt(cost)]) + extra)
	Eco.save()
	return Eco.ok({"n": n, "cost": cost})
