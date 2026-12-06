class_name Warehouse
extends RefCounted
## Almacén de la nave: piezas y chasis recuperados, salvamento, reparaciones con piezas, restauración/fusión de chasis,
## plan de fabricación del taller y reposición de apoyo. Traducción de core/14c-almacen.js y ui/35-almacen.js (acciones).

static func tab(n: String): return EcoData.tab(n)
static func wpn(k: String) -> Dictionary: return GameData.weapons[k]
static func mech_label(k: String) -> String:
	var d: Dictionary = GameData.mechs[k]
	return "%s %s" % [d.n, d.v]

static func mk_wh() -> Dictionary:
	return {"arm": 0, "isp": 0, "loc": 0, "ieq": 0, "wep": {}, "cmp": {}, "hulks": []}

static func wh() -> Dictionary:
	var S := GameState.s
	if not S.has("wh") or S.wh == null: S["wh"] = mk_wh()
	return S.wh

static func wh_stock() -> Dictionary:
	var w := wh()
	return {"arm": w.arm, "isp": w.isp, "loc": w.loc, "ieq": w.get("ieq", 0), "wep": w.wep.duplicate(), "cmp": w.cmp.duplicate()}

static func st_sum(o) -> float:
	return Eco.sum_vals(o)

static func st_cond(st: Dictionary, key: String) -> float:
	var f := EcoRules.fresh_state(key)
	var a := 0.0; var b := 0.0
	for l in EcoRules.LOCS:
		a += maxf(0, float(st["is"].get(l, 0)))
		b += float(f["is"][l])
	return a / b if b != 0 else 0.0

static func wh_used() -> float:
	var w := wh()
	var t: float = ceil(float(w.get("ieq", 0)) / 20.0) + ceil(float(w.arm) / 150.0) + ceil(float(w.isp) / 80.0) + float(w.loc) + st_sum(w.wep) / 2.0 + st_sum(w.cmp)
	for h in w.hulks: t += ceil(float(GameData.mechs[h.key].t) / 25.0)
	return t

static func wh_cap() -> int:
	return 10 + 3 * Fleet.bays()

static func wh_used_n() -> int:
	return int(ceil(wh_used()))

static func part_val(w: Dictionary) -> float:
	var t: float = float(w.get("ieq", 0)) * 3000 + float(w.arm) * 120 + float(w.isp) * 500 + float(w.loc) * 50000
	var CR: Dictionary = tab("CRITC")
	for k in w.wep: t += float(w.wep[k]) * float(wpn(k).c) / float(wpn(k).sl)
	for k in w.cmp: t += float(w.cmp[k]) * float(CR.get(k, 0))
	return t

## piezas aprovechables de un chasis dañado; pct = calidad de la recuperación (0-100)
static func salvage_parts(st: Dictionary, key: String, pct: float) -> Dictionary:
	var f: float = Eco.cl(pct / 100.0, 0.2, 1.0)
	var d: Dictionary = GameData.mechs[key]
	var out := {"arm": 0, "isp": 0, "loc": 0, "ieq": 0, "wep": {}, "cmp": {}}
	out.arm = int(floor(st_sum(st.ar) * f * 0.7))
	out.isp = int(floor(st_sum(st["is"]) * f * 0.4))
	for l in EcoRules.LOCS:
		if l == "CT" or l == "H" or Eco.b(st.gone.get(l)) or float(st["is"].get(l, 0)) <= 0: continue
		if Eco.rf() < 0.3 * f + 0.1: out.loc += 1
	var lay := EcoRules.layout(key)
	var seen := []; var bad := []
	for l in EcoRules.LOCS:
		var arr: Array = lay.get(l, [])
		for sl in arr.size():
			var it = arr[sl]
			if it != null and it.t == "w":
				if Eco.b(st.gone.get(l)) or st.crit.get(l, []).has(sl): bad.append(it.i)
				elif not seen.has(it.i): seen.append(it.i)
	for i in seen:
		if not bad.has(i) and Eco.rf() < f * 0.8:
			var k: String = d.wp[i][0]
			out.wep[k] = out.wep.get(k, 0) + 1
	if not Eco.b(st.gone.get("CT")):
		for kp in [["eng", 0.35], ["gyro", 0.3], ["sens", 0.3], ["cock", 0.25], ["life", 0.25]]:
			if Eco.rf() < kp[1] * f: out.cmp[kp[0]] = out.cmp.get(kp[0], 0) + 1
	return out

static func parts_text(p: Dictionary) -> String:
	var t := []
	var CM: Dictionary = tab("CMPN")
	if Eco.b(p.get("ieq")): t.append("%d juegos de equipo de infantería" % p.ieq)
	if Eco.b(p.get("arm")): t.append("%d pts de blindaje" % p.arm)
	if Eco.b(p.get("isp")): t.append("%d de estructura" % p.isp)
	if Eco.b(p.get("loc")): t.append("%d sección(es) de chasis" % p.loc)
	for k in p.wep: t.append("%d × %s" % [p.wep[k], wpn(k).n])
	for k in p.cmp: t.append("%d × %s" % [p.cmp[k], CM[k]])
	return ", ".join(t)

## añade piezas al almacén; lo que no cabe se vende al 40 % (devuelve lo ingresado)
static func wh_add(p: Dictionary) -> int:
	var w := wh()
	w.arm += p.arm; w.isp += p.isp; w.loc += p.loc
	w.ieq = int(w.get("ieq", 0)) + int(p.get("ieq", 0))
	for k in p.wep: w.wep[k] = w.wep.get(k, 0) + p.wep[k]
	for k in p.cmp: w.cmp[k] = w.cmp.get(k, 0) + p.cmp[k]
	return wh_trim()

static func wh_trim() -> int:
	var w := wh()
	var sold := 0.0
	var g := 0
	var CR: Dictionary = tab("CRITC")
	while wh_used() > wh_cap() and g < 400:
		g += 1
		if int(w.get("ieq", 0)) > 0:
			var q: int = mini(int(w.ieq), maxi(10, int(ceil(wh_used() - wh_cap())) * 20))
			w.ieq -= q; sold += q * 3000 * 0.4
		elif w.arm > 0:
			var q2: int = mini(int(w.arm), maxi(60, int(ceil(wh_used() - wh_cap())) * 150))
			w.arm -= q2; sold += q2 * 120 * 0.4
		elif w.isp > 0:
			var q3: int = mini(int(w.isp), maxi(30, int(ceil(wh_used() - wh_cap())) * 80))
			w.isp -= q3; sold += q3 * 500 * 0.4
		else:
			var wk = null
			for k in w.wep:
				if w.wep[k] > 0: wk = k; break
			if wk != null:
				w.wep[wk] -= 1; sold += float(wpn(wk).c) / float(wpn(wk).sl) * 0.4
				continue
			var ck = null
			for k in w.cmp:
				if w.cmp[k] > 0: ck = k; break
			if ck != null:
				w.cmp[ck] -= 1; sold += float(CR.get(ck, 0)) * 0.4
				continue
			if w.loc > 0:
				w.loc -= 1; sold += 50000 * 0.4
				continue
			break
	var r := Eco.jround(sold)
	if r != 0: GameState.s.cb += r
	return r

## reparación: usa primero lo que haya en el almacén
static func repair_plan(m: Dictionary, stk: Dictionary) -> Dictionary:
	var d: Dictionary = GameData.mechs[m.key]
	var f := EcoRules.fresh_state(m.key)
	var st: Dictionary = m.st
	var use := {"arm": 0, "isp": 0, "loc": 0, "wep": {}, "cmp": {}}
	var ar := 0.0; var is_ := 0.0; var crits := 0; var gone := 0; var cost := 0.0; var saved := 0.0
	var CR: Dictionary = tab("CRITC")
	for l in EcoRules.LOCS:
		ar += float(f.ar[l]) - float(st.ar[l]) + (float(f.ar.get(l + "r", 0)) - float(st.ar.get(l + "r", 0)))
		is_ += float(f["is"][l]) - float(st["is"][l])
		if Eco.b(st.gone.get(l)): gone += 1
		var L: Array = EcoRules.layout(m.key)[l]
		for s in st.crit.get(l, []):
			crits += 1
			var it: Dictionary = L[int(s)]
			if it.t == "w":
				var wk: String = d.wp[it.i][0]
				var c: float = float(wpn(wk).c) / float(wpn(wk).sl)
				if stk.wep.get(wk, 0) > 0:
					stk.wep[wk] -= 1; use.wep[wk] = use.wep.get(wk, 0) + 1; saved += c
				else: cost += c
			elif it.t == "a":
				pass
			else:
				var c2: float = float(CR.get(it.t, 0))
				if stk.cmp.get(it.t, 0) > 0:
					stk.cmp[it.t] -= 1; use.cmp[it.t] = use.cmp.get(it.t, 0) + 1; saved += c2
				else: cost += c2
	var miss_any := false
	var i := 0
	for a in d.am:
		var W: Dictionary = wpn(a[0])
		var miss: float = float(a[2]) * float(W.am) - float(st.ammo[i])
		cost += maxf(0, miss) * float(W["at"]) / float(W.am)
		if float(st.ammo[i]) < float(a[2]) * float(W.am): miss_any = true
		i += 1
	var ua: int = int(minf(ar, stk.arm)); var ui: int = int(minf(is_, stk.isp)); var ul: int = int(minf(gone, stk.loc))
	stk.arm -= ua; stk.isp -= ui; stk.loc -= ul
	use.arm = ua; use.isp = ui; use.loc = ul
	cost += (ar - ua) * 120 + (is_ - ui) * 500 + (gone - ul) * 50000
	saved += ua * 120 + ui * 500 + ul * 50000
	var work: float = ar + 3 * is_ + 15 * crits + 60 * gone
	var disc := Company.tech_disc()
	var techs: int = maxi(1, int(GameState.s.get("techs", 0)))
	var days := 0
	if work != 0 or miss_any: days = maxi(1, int(ceil((work + 5) / (techs * 80.0))))
	return {"cost": Eco.jround(cost * disc), "saved": Eco.jround(saved * disc), "use": use, "work": work + (5 if miss_any else 0), "days": days}

static func repair_quote(m: Dictionary) -> Dictionary:
	return repair_plan(m, wh_stock())

static func do_repair(ids: Array) -> Dictionary:
	var S := GameState.s
	var ms := []
	for m in S.mechs:
		if Eco.has_id(ids, m.id): ms.append(m)
	var stk := wh_stock()
	var cost := 0; var work := 0.0; var saved := 0
	for m in ms:
		var q := repair_plan(m, stk)
		cost += q.cost; work += q.work; saved += q.saved
	if not Eco.b(S.get("techs")): return Eco.toast("Necesitas al menos un técnico.")
	if cost > S.cb: return Eco.toast("Fondos insuficientes.")
	if work == 0: return {"ok": false, "msg": ""}
	var w := wh()
	w.arm = stk.arm; w.isp = stk.isp; w.loc = stk.loc; w.wep = stk.wep; w.cmp = stk.cmp
	S.cb -= cost
	for m in ms: m.st = EcoRules.fresh_state(m.key)
	var days: int = maxi(1, int(ceil(work / (int(S.techs) * 80.0))))
	Company.add_days(days)
	Company.jlog("Reparaciones: %d mech(s), %s C y %d día(s)%s." % [ms.size(), U.fmt(cost), days, (" (el almacén aporta %s C en piezas)" % U.fmt(saved)) if saved != 0 else ""])
	Eco.save()
	return Eco.ok({"cost": cost, "days": days, "saved": saved})

# ---------------------------------------------------------------- chasis (hulks)
static func hulk_quote(h: Dictionary) -> Dictionary:
	var d: Dictionary = GameData.mechs[h.key]
	return {"cost": Eco.jround(float(d.c) * 0.05), "days": maxi(2, int(ceil(float(d.t) / 15.0)))}

static func _hulk(id):
	for h in wh().hulks:
		if h.id == id: return h
	return null

static func hulk_restore(id) -> Dictionary:
	var S := GameState.s
	var w := wh()
	var h = _hulk(id)
	if h == null: return {"ok": false, "msg": ""}
	var q := hulk_quote(h)
	if not Eco.b(S.get("techs")): return Eco.toast("Necesitas al menos un técnico.")
	if q.cost > S.cb: return Eco.toast("Fondos insuficientes.")
	S.cb -= q.cost
	w.hulks.erase(h)
	S.mechs.append({"id": Eco.new_id(), "key": h.key, "pilot": null, "sys": S.loc, "st": h.st})
	Company.add_days(q.days)
	Company.jlog("Restauras el chasis de un %s (%s C, %d días)." % [mech_label(h.key), U.fmt(q.cost), q.days])
	Eco.save()
	return Eco.ok(q)

static func hulk_scrap(id) -> Dictionary:
	var w := wh()
	var h = _hulk(id)
	if h == null: return {"ok": false, "msg": ""}
	w.hulks.erase(h)
	var p := salvage_parts(h.st, h.key, 85)
	var sold := wh_add(p)
	var pt := parts_text(p)
	Company.jlog("Desguazas un %s: %s." % [mech_label(h.key), pt if pt != "" else "sin piezas útiles"])
	Eco.save()
	return Eco.ok({"parts": p, "sold": sold})

static func hulk_merge(a, b) -> Dictionary:
	var w := wh()
	var A = _hulk(a); var B2 = _hulk(b)
	if A == null or B2 == null or A == B2 or A.key != B2.key: return {"ok": false, "msg": ""}
	var ammo := []
	for i in A.st.ammo.size(): ammo.append(maxi(int(A.st.ammo[i]), int(B2.st.ammo[i]) if i < B2.st.ammo.size() else 0))
	var st := {"ar": {}, "is": {}, "gone": {}, "crit": {}, "ammo": ammo}
	for k in A.st.ar: st.ar[k] = maxi(int(A.st.ar[k]), int(B2.st.ar.get(k, 0)))
	for l in EcoRules.LOCS:
		var sa: Dictionary = A.st; var sb: Dictionary = B2.st
		var src: Dictionary
		if Eco.b(sa.gone.get(l)) != Eco.b(sb.gone.get(l)):
			src = sb if Eco.b(sa.gone.get(l)) else sa
		else:
			src = sa if (float(sa["is"].get(l, 0)) + float(sa.ar.get(l, 0))) >= (float(sb["is"].get(l, 0)) + float(sb.ar.get(l, 0))) else sb
		st["is"][l] = src["is"][l]
		if Eco.b(src.gone.get(l)): st.gone[l] = true
		if src.crit.has(l): st.crit[l] = src.crit[l].duplicate()
	A.st = st
	w.hulks.erase(B2)
	Company.jlog("Fusionas dos chasis de %s: queda al %d %% de estructura." % [mech_label(A.key), Eco.jround(st_cond(st, A.key) * 100)])
	Eco.save()
	return Eco.ok()

static func wh_sell_parts() -> Dictionary:
	var w := wh()
	var v := Eco.jround(part_val(w) * 0.4)
	if v == 0: return {"ok": false, "msg": ""}
	GameState.s.cb += v
	w.arm = 0; w.isp = 0; w.loc = 0; w.ieq = 0; w.wep = {}; w.cmp = {}
	Company.jlog("Vendes las piezas del almacén por %s C." % U.fmt(v))
	Eco.save()
	return Eco.ok({"v": v})

# ---------------------------------------------------------------- captura de enemigos destruidos
## chasis entero, chasis en mal estado o solo piezas. u = unidad de combate (key, ar, is, gone, crit, ammo). Devuelve null o las piezas.
static func salvage_enemy(u: Dictionary, pct: float, lines: Array):
	var S := GameState.s
	var st := {"ar": u.ar, "is": u["is"], "gone": u.gone, "crit": u.crit, "ammo": u.ammo}
	var intact: bool = not Eco.b(u.gone.get("CT")) and not Eco.b(u.gone.get("H"))
	var cond := st_cond(st, u.key)
	var nm := EcoRules.uname(u)
	if intact and Eco.rf() * 100 < pct + 20:
		if cond >= 0.6:
			S.mechs.append({"id": Eco.new_id(), "key": u.key, "pilot": null, "sys": S.loc, "st": st})
			lines.append("Recuperado: %s (dañado)." % nm)
			return null
		wh().hulks.append({"id": Eco.new_id(), "key": u.key, "st": st})
		lines.append("Chasis recuperado: %s al %d %% de estructura. Va al almacén." % [nm, Eco.jround(cond * 100)])
		return null
	return salvage_parts(st, u.key, pct)

static func veh_cond(u: Dictionary) -> float:
	var d: Dictionary = u.d
	var c := 0.0; var m := 0.0
	for k in d.ar:
		c += maxf(0, float(u.ar.get(k, 0))); m += float(d.ar[k])
	for k in d["is"]:
		c += maxf(0, float(u["is"].get(k, 0))) * 2; m += float(d["is"][k]) * 2
	return Eco.cl(c / m, 0.0, 1.0) if m != 0 else 0.0

static func salvage_veh(u: Dictionary, pct: float, lines: Array):
	var S := GameState.s
	var d: Dictionary = u.d
	var f: float = Eco.cl(pct / 100.0, 0.2, 1.0)
	var cond := veh_cond(u)
	var nm := EcoRules.uname(u)
	if not S.has("sup"): S["sup"] = []
	if cond >= 0.5 and S.sup.size() < Support.cap() and Eco.rf() * 100 < pct:
		S.sup.append({"id": Eco.new_id(), "key": u.key, "kind": "veh", "sys": S.loc, "st": {"ar": u.ar, "is": u["is"], "gone": u.gone, "crit": u.crit, "ammo": u.ammo}, "m": 0})
		lines.append("Vehículo capturado: %s." % nm)
		return null
	var out := {"arm": int(floor(st_sum(u.ar) * f * 0.5)), "isp": int(floor(st_sum(u["is"]) * f * 0.3)), "loc": 0, "ieq": 0, "wep": {}, "cmp": {}}
	var i := 0
	for w in d.wp:
		if not u.get("wout", []).has(i) and Eco.rf() < f * 0.5:
			out.wep[w[0]] = out.wep.get(w[0], 0) + 1
		i += 1
	return out

static func salvage_inf(u: Dictionary, pct: float) -> Dictionary:
	return {"arm": 0, "isp": 0, "loc": 0, "ieq": int(floor(float(u.d.n0) * Eco.cl(pct / 100.0, 0.2, 1.0) * 0.5)), "wep": {}, "cmp": {}}

# ---------------------------------------------------------------- taller y apoyo con piezas del almacén
static func build_plan(key: String, stk: Dictionary) -> Dictionary:
	var m: Dictionary = GameData.mechs[key]
	var use := {"arm": 0, "isp": 0, "loc": 0, "wep": {}, "cmp": {}}
	var saved := 0.0
	var mul: float = 1.0 + float(m.t) / 100.0
	for w in m.wp:
		var k: String = w[0]
		if stk.wep.get(k, 0) > 0:
			stk.wep[k] -= 1; use.wep[k] = use.wep.get(k, 0) + 1; saved += float(wpn(k).c) * mul
	var CV := {"eng": 400000, "gyro": 100000, "sens": 30000, "cock": 100000, "life": 20000}
	for k in CV:
		if stk.cmp.get(k, 0) > 0:
			stk.cmp[k] -= 1; use.cmp[k] = 1; saved += CV[k] * mul
	var f := EcoRules.fresh_state(key)
	var ar := st_sum(f.ar); var is_ := st_sum(f["is"])
	var ua: int = int(minf(ar, stk.arm)); var ui: int = int(minf(is_, stk.isp))
	stk.arm -= ua; stk.isp -= ui
	use.arm = ua; use.isp = ui
	saved += (ua * 300 + ui * 1000) * mul
	var ul: int = mini(2, int(stk.loc))
	stk.loc -= ul; use.loc = ul; saved += ul * 50000
	saved = Eco.jround(saved)
	var cost: int = maxi(Eco.jround(float(m.c) * 0.35 / 1000.0) * 1000, int(m.c) - int(saved))
	return {"cost": cost, "saved": int(m.c) - cost, "use": use}

static func build_quote(key: String) -> Dictionary:
	return build_plan(key, wh_stock())

static func sup_plan(s: Dictionary, stk: Dictionary) -> Dictionary:
	var d := EcoRules.sup_def(s)
	if s.kind == "inf":
		var cur: float = float(s.st.n) if (s.get("st") != null and s.st.get("n") != null) else float(d.n0)
		var miss: float = float(d.n0) - cur
		var per: float = float(d.c) * 0.8 / float(d.n0)
		var u: float = minf(miss, float(stk.get("ieq", 0)))
		stk.ieq = int(stk.get("ieq", 0)) - int(u)
		return {"cost": Eco.jround(maxf(0, miss * per - u * per) / 1000.0) * 1000, "saved": Eco.jround(u * per)}
	var ma := 0.0; var mi := 0.0
	if s.get("st") != null:
		for k in d.ar: ma += maxf(0, float(d.ar[k]) - float(s.st.ar.get(k, 0)))
		for k in d["is"]: mi += maxf(0, float(d["is"][k]) - float(s.st["is"].get(k, 0)))
	var base: float = float(d.c) * (1 - Support.cond(s)) * 0.4
	var tot: float = ma + 2 * mi
	if tot == 0: tot = 1
	var ua: int = int(minf(ma, stk.arm)); var ui: int = int(minf(mi, stk.isp))
	stk.arm -= ua; stk.isp -= ui
	var frac: float = minf(1.0, (ua + 2.0 * ui) / tot)
	return {"cost": Eco.jround(base * (1 - frac) / 1000.0) * 1000, "saved": Eco.jround(base * frac)}

## piezas sueltas de un trato (p. ej. regatear repuestos)
static func loot_parts() -> Dictionary:
	var pool := []
	for k in ["ML", "SL", "MG", "AC5", "LRM10", "SRM4", "SRM2", "LRM5"]:
		if GameData.weapons.has(k): pool.append(k)
	var out := {"arm": 40 + Rng.rnd(80), "isp": (15 + Rng.rnd(26)) if Eco.rf() < 0.5 else 0, "loc": 1 if Eco.rf() < 0.15 else 0, "ieq": 0, "wep": {}, "cmp": {}}
	if Eco.rf() < 0.4:
		out.wep[Rng.pick(pool)] = 1
	if Eco.rf() < 0.3:
		out.cmp[Rng.pick(tab("CMPN").keys())] = 1
	return out

static func parts_lines(p: Dictionary) -> Array:
	var L := []
	var CM: Dictionary = tab("CMPN")
	if Eco.b(p.get("arm")): L.append("Además rescatas %d pts de blindaje para el almacén." % p.arm)
	if Eco.b(p.get("isp")): L.append("Además rescatas %d de estructura para el almacén." % p.isp)
	if Eco.b(p.get("loc")): L.append("Además rescatas %d sección de chasis para el almacén." % p.loc)
	for k in p.wep: L.append("Además rescatas %s para el almacén." % wpn(k).n)
	for k in p.cmp: L.append("Además rescatas %s para el almacén." % CM[k])
	return L
