class_name Politics
extends RefCounted
## Política: reputación por facción, medallas, títulos, feudos y conquista de mundos (reino propio). Traducción de ui/49-politica.js.
## Estado en S.pol = {fr:{código:-100..100}, n:{código:victorias}, medals:[{f,t,day}], titles:{código:índice}, fiefs:[{sys,f,day}], log:[], m:mes, realm:null|{n,planets,founded,cap}, don?, sl?, cd?, slm?}
## y S.conq = {sistema:1}. Los textos de líneas de informe usan BBCode.

static func C() -> Dictionary:
	WorldData.ensure()
	return WorldData.C

static func repf() -> Array:
	return C()["REPF"]

static func pol() -> Dictionary:
	var s := GameState.s
	if not (s.get("pol") is Dictionary):
		s["pol"] = {"fr": {"IND": 10}, "n": {}, "medals": [], "titles": {}, "fiefs": [], "log": [], "m": int(s.get("day", 0)) / 30, "realm": null}
	return s["pol"]

static func val(c: String) -> float:
	return float(pol()["fr"].get(c, 0))

static func code_of(c: Dictionary) -> String:
	if Universe.truthy(c.get("fc")): return c["fc"]
	var E := Universe.empn()
	for k in E:
		if E[k] == c.get("emp"): return k
	return "IND"

static func pol_name(c: String) -> String:
	if c == "IND": return Universe.tx("Clientes independientes", "Independent clients", "Unabhängige Kunden")
	if c == "REALM": return Universe._realm_name()
	var E := Universe.empn()
	if E.has(c): return E[c]
	return Universe.fac_name(c)

static func tier(v: float) -> String:
	for t in C()["POLTIER"]:
		if v < float(t[0]): return Universe.lt(t[1])
	return Universe.lt(C()["POLTIER"][-1][1])

static func plog(m: String) -> void:
	var P := pol()
	(P["log"] as Array).push_front(m)
	if P["log"].size() > 14: P["log"].resize(14)
	Universe.jlog(m)

static func set_rep(c: String, x: float) -> void:
	var P := pol()
	P["fr"][c] = clampf(float(P["fr"].get(c, 0)) + x, -100.0, 100.0)

static func _sg(d: int) -> String:
	return ("+" if d > 0 else "") + str(d)

## polRep: aplica un cambio de reputación con aliados y rivales; devuelve líneas.
static func rep(code: String, d: int, ef: Variant = null) -> Array:
	if not (code in repf()): return []
	var lines: Array = []
	set_rep(code, d)
	var nm := pol_name(code)
	lines.append(Universe.tx("Reputación con %s: %s (%s)." % [nm, _sg(d), tier(val(code))], "Reputation with %s: %s (%s)." % [nm, _sg(d), tier(val(code))], "Ansehen bei %s: %s (%s)." % [nm, _sg(d), tier(val(code))]))
	if d > 0:
		for a in C()["POLALLY"].get(code, []): set_rep(a, Universe.jround(d / 3.0))
		for r in C()["POLRIV"].get(code, []): set_rep(r, -Universe.jround(d / 2.0))
		if ef != null and ef is String and ef in repf() and ef != code:
			set_rep(ef, -Universe.jround(d / 2.0))
			var en := pol_name(ef)
			lines.append(Universe.tx("Sus enemigos de %s te miran peor." % en, "Their enemies at %s think less of you." % en, "Ihre Feinde bei %s schätzen dich weniger." % en))
	return lines

static func fief_inc(k: String) -> int:
	return Universe.jround(pow(maxf(1.0, Universe.pop(k)), .3) * 150.0 / 100.0) * 100

static func tax_inc(k: String) -> int:
	return Universe.jround(pow(maxf(1.0, Universe.pop(k)), .32) * 180.0 / 100.0) * 100

## polGrant: condecoraciones, títulos y feudos según la reputación.
static func grant(code: String) -> Array:
	var s := GameState.s
	var P := pol()
	var v := val(code)
	var lines: Array = []
	var nm := pol_name(code)
	var MEDT: Array = C()["MEDT"]
	for i in MEDT.size():
		var thr: float = MEDT[i][0]
		var name := Universe.lt(MEDT[i][1])
		if v >= thr:
			var has := false
			for m in P["medals"]:
				if m["f"] == code and int(m["t"]) == i: has = true
			if not has:
				P["medals"].append({"f": code, "t": i, "day": s["day"]})
				lines.append(Universe.ok_(Universe.tx("Condecoración: %s de %s." % [name, nm], "Decoration: %s of %s." % [name, nm], "Auszeichnung: %s von %s." % [name, nm])))
				plog("Condecoración: %s (%s)." % [name, nm])
	var n := int(P["n"].get(code, 0))
	var cur = P["titles"].get(code)
	var best := -1
	var TITT: Array = C()["TITT"]
	for i in TITT.size():
		if v >= float(TITT[i][0]) and n >= int(TITT[i][1]): best = i
	if best > (-1 if cur == null else int(cur)):
		P["titles"][code] = best
		var tn := Universe.lt(TITT[best][3])
		lines.append(Universe.ok_(Universe.tx("%s te concede el título de %s (estipendio %s C al mes)." % [nm, tn, Universe.fmt(TITT[best][2])], "%s grants you the title of %s (stipend %s C a month)." % [nm, tn, Universe.fmt(TITT[best][2])], "%s verleiht dir den Titel %s (Stipendium %s C im Monat)." % [nm, tn, Universe.fmt(TITT[best][2])])))
		plog("Título: %s de %s." % [tn, nm])
	var tcur = P["titles"].get(code)
	var has_fief := false
	for f in P["fiefs"]:
		if f["f"] == code: has_fief = true
	if (-1 if tcur == null else int(tcur)) >= 1 and v >= 80 and not has_fief:
		var conq: Dictionary = s.get("conq") if s.get("conq") is Dictionary else {}
		var cand: Array = []
		for k in Universe.sysk():
			if Universe.own(k) == code and Universe.pop(k) > 0 and Universe.pop(k) < 3e6 and not Universe.truthy(conq.get(k)):
				var taken := false
				for f in P["fiefs"]:
					if f["sys"] == k: taken = true
				if not taken: cand.append(k)
		cand.sort_custom(func(a, b): return Universe.hyp(s["loc"], a) < Universe.hyp(s["loc"], b))
		if not cand.is_empty():
			var c: String = cand[0]
			P["fiefs"].append({"sys": c, "f": code, "day": s["day"]})
			var sn := Universe.sys_name(c)
			lines.append(Universe.ok_(Universe.tx("%s te concede el feudo de %s (ingresos %s C al mes)." % [nm, sn, Universe.fmt(fief_inc(c))], "%s grants you the fief of %s (income %s C a month)." % [nm, sn, Universe.fmt(fief_inc(c))], "%s belehnt dich mit %s (Einkommen %s C im Monat)." % [nm, sn, Universe.fmt(fief_inc(c))])))
			plog("Feudo: %s (%s)." % [sn, nm])
	return lines

## polFinish: reputación al terminar una misión de una facción. c = {df,types,ef,pl}
static func finish(code: String, res: String, c: Dictionary) -> Array:
	if code == "" or not (code in repf()): return []
	var P := pol()
	if res == "win":
		var gain := 3 + 2 * int(c.get("df", 0)) + ((c["types"] as Array).size() if c.has("types") and c["types"] != null else 1) + (8 if Universe.truthy(c.get("pl")) else 0)
		P["n"][code] = int(P["n"].get(code, 0)) + 1
		return rep(code, gain, c.get("ef")) + grant(code)
	return rep(code, -(4 + int(c.get("df", 0))))

## Paga mensual: estipendios, feudos e impuestos del reino; retira títulos y feudos si la facción te da la espalda.
static func tick() -> void:
	var s := GameState.s
	if s.is_empty(): return
	var P := pol()
	var m: int = int(s["day"]) / 30
	while int(P["m"]) < m:
		P["m"] = int(P["m"]) + 1
		var inc := 0
		var TITT: Array = C()["TITT"]
		for code in P["titles"].keys():
			if val(code) < 30:
				plog("Pierdes el título de %s de %s." % [Universe.lt(TITT[int(P["titles"][code])][3]), pol_name(code)])
				P["titles"].erase(code)
				continue
			inc += int(TITT[int(P["titles"][code])][2])
		P["fiefs"] = (P["fiefs"] as Array).filter(func(f):
			if val(f["f"]) < 40:
				plog("Pierdes el feudo de %s." % Universe.sys_name(f["sys"]))
				return false
			inc += fief_inc(f["sys"])
			return true)
		if P["realm"] != null:
			for k in P["realm"]["planets"]: inc += tax_inc(k)
		if inc > 0:
			s["cb"] = int(s["cb"]) + inc
			plog("Ingresos políticos: %s C." % Universe.fmt(inc))
		for code in P["fr"].keys():
			if float(P["fr"][code]) > 0 and code != "IND" and Rng.r.randf() < .3: P["fr"][code] = float(P["fr"][code]) - 1

# ---------------------------------------------------------------- conquista
static func regm() -> int: return int(C()["REGM"])
static func regn() -> int: return int(C()["REGN"])

static func mechs_in_lances() -> int:
	var t := 0
	for l in Planetary.lc_get(): t += Planetary.lc_mechs(l).size()
	return t

static func regs() -> int:
	return mechs_in_lances() / regm()

static func conq_targets() -> Array:
	var s := GameState.s
	var cand: Array = []
	for k in Universe.sysk():
		if k != s["loc"] and Universe.inhab(k) and Universe.own(k) != "REALM" and WorldData.FAC.has(Universe.own(k)) and Universe.pop(k) >= 5e4 and Universe.pop(k) <= 8e6: cand.append(k)
	cand.sort_custom(func(a, b): return Universe.hyp(s["loc"], a) < Universe.hyp(s["loc"], b))
	var out: Array = []
	for k in cand.slice(0, 8):
		var p := Universe.pop(k)
		out.append({"k": k, "own": Universe.own(k), "pop": p, "df": 0 if p < 2e5 else (1 if p < 1e6 else (2 if p < 4e6 else 3))})
	return out

static func conq_cost(df: int) -> int:
	return 150000 * (1 + df)

## conqStart: gasta suministros, viaja con toda la compañía y abre la campaña planetaria. Devuelve {ok,msg}.
static func conq_start(id: String) -> Dictionary:
	var s := GameState.s
	var t: Variant = null
	for x in conq_targets():
		if x["k"] == id: t = x
	if t == null: return {"ok": false, "msg": ""}
	if regs() < regn():
		return {"ok": false, "msg": Universe.tx("Necesitas tres regimientos (%d mechs en lanzas)." % (regn() * regm()), "You need three regiments (%d mechs in lances)." % (regn() * regm()), "Du brauchst drei Regimenter (%d Mechs in Lanzen)." % (regn() * regm()))}
	var cost := conq_cost(t["df"])
	if int(s["cb"]) < cost:
		return {"ok": false, "msg": Universe.tx("Fondos insuficientes: la campaña cuesta %s C en suministros." % Universe.fmt(cost), "Not enough funds: the campaign costs %s C in supplies." % Universe.fmt(cost), "Nicht genug Geld: die Kampagne kostet %s C Nachschub." % Universe.fmt(cost))}
	s["cb"] = int(s["cb"]) - cost
	s["loc"] = id
	for m in s["mechs"]: m["sys"] = id
	Universe.add_days(8 + 2 * int(t["df"]))
	var own_: String = t["own"]
	var nm := Universe._realm_name()
	var sn := Universe.sys_name(id)
	var c := {"id": Universe.nid(), "sys": id, "emp": nm, "df": t["df"], "types": ["pl"], "done": 0, "salv": 40, "foe": "clan" if Universe.is_clan(own_) else "is", "cl": own_ if Universe.is_clan(own_) else null, "ef": own_,
		"ctx": Universe.tx("Conquista de " + sn, "Conquest of " + sn, "Eroberung von " + sn), "trans": 0, "tcost": 0, "est": 0, "due": int(s["day"]) + 400, "pl": 1, "conq": 1, "tv2": 1, "fx": 1}
	s["contracts"].append(c)
	s["active"] = c["id"]
	Universe.save()
	Planetary.deploy(c)
	return {"ok": true, "msg": ""}

## conqWin: el mundo pasa a tu reino. Devuelve {sys, first, lines, tax}.
static func conq_win(c: Dictionary) -> Dictionary:
	var s := GameState.s
	var P: Dictionary = s["plan"]
	var sys: String = c["sys"]
	var owner_: String = c["ef"]
	var first: bool = pol()["realm"] == null
	if not (s.get("conq") is Dictionary): s["conq"] = {}
	s["conq"][sys] = 1
	var R := pol()
	if first: R["realm"] = {"n": s["name"], "planets": [], "founded": s["day"], "cap": sys}
	R["realm"]["planets"].append(sys)
	var lines: Array = []
	if owner_ in repf():
		set_rep(owner_, -30)
		for a in C()["POLALLY"].get(owner_, []): set_rep(a, -10)
		for r in C()["POLRIV"].get(owner_, []): set_rep(r, 8)
		var on := pol_name(owner_)
		lines.append(Universe.tx("Tu ataque indigna a %s y a sus aliados; sus rivales lo celebran." % on, "Your attack enrages %s and its allies; its rivals cheer." % on, "Dein Angriff erzürnt %s und seine Verbündeten; die Rivalen jubeln." % on))
	s["rep"] = mini(100, int(s["rep"]) + 10)
	for w in s["warriors"]: w["xp"] = int(w.get("xp", 0)) + 15
	s["active"] = null
	s["contracts"] = (s["contracts"] as Array).filter(func(x): return x != c)
	var days := int(P["turn"])
	Planetary.close()
	Universe.add_days(days)
	plog("Conquistas %s." % Universe.sys_name(sys))
	Universe.save()
	var inc := 0
	for k in R["realm"]["planets"]: inc += tax_inc(k)
	lines.append(Universe.tx("Impuestos del reino: %s C al mes (%d mundo(s))." % [Universe.fmt(inc), R["realm"]["planets"].size()], "Realm taxes: %s C a month (%d world(s))." % [Universe.fmt(inc), R["realm"]["planets"].size()], "Steuern des Reichs: %s C im Monat (%d Welt(en))." % [Universe.fmt(inc), R["realm"]["planets"].size()]))
	return {"sys": sys, "first": first, "lines": lines, "tax": inc}

static func conq_fail(c: Dictionary, why: String) -> Dictionary:
	var s := GameState.s
	var P: Dictionary = s["plan"]
	s["active"] = null
	s["contracts"] = (s["contracts"] as Array).filter(func(x): return x != c)
	s["rep"] = maxi(0, int(s["rep"]) - 4)
	var days := int(P["turn"])
	Planetary.close()
	Universe.add_days(days)
	plog("Conquista fallida.")
	Universe.save()
	return {"why": why}

# ---------------------------------------------------------------- resultados de misiones (envoltorio de showResult de la web)
## Captura, ANTES de aplicar el resultado de una misión, lo necesario para política y equilibrio. Llamar con el contrato de la misión.
static func mission_snapshot(c0: Variant) -> Dictionary:
	if c0 == null: return {}
	var snap := {"c": c0}
	if not Universe.truthy(c0.get("plc")) and not Universe.truthy(c0.get("pl")) and not Universe.truthy(c0.get("conq")):
		snap["pol"] = {"code": code_of(c0), "c": {"df": c0.get("df", 0), "types": c0.get("types"), "ef": c0.get("ef")}}
	var tf := func(k): return Universe.truthy(c0.get(k))
	if not tf.call("plc") and not tf.call("pl") and not tf.call("conq") and not tf.call("order") and not tf.call("story"):
		snap["bal"] = Balance.info(c0)
	return snap

## Aplica política y equilibrio tras resolver una misión. Si el contrato ya no está en S.contracts (se completó) se aplican. Devuelve las líneas extra.
static func mission_finish(snap: Dictionary, res: String) -> Array:
	var out: Array = []
	if snap.is_empty(): return out
	var s := GameState.s
	var c0: Dictionary = snap["c"]
	var still := false
	for x in s["contracts"]:
		if x == c0: still = true
	if still: return out
	if snap.has("pol"): out.append_array(finish(snap["pol"]["code"], "win" if res == "win" else "fail", snap["pol"]["c"]))
	if snap.has("bal") and c0.get("sys") == snap["bal"]["sys"]: out.append_array(Balance.apply(snap["bal"], res == "win"))
	return out
