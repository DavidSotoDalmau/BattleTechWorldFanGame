class_name Career
extends RefCounted
## Modo carrera: de recién graduado a mercenario independiente (rangos, sueldo, ofertas, mech de reserva, fundar compañía).
## Traducción de 40-carrera.js. Estado: S.career = {emp,k,sal,share,pts,wins,indep,start,spare}.
## Los ganchos que en la web eran envolturas de funciones (genContracts, repairPlan, startBattle, careerPay mensual, careerAfter)
## son funciones estáticas que el módulo dueño de cada cosa debe llamar (ver docs/needs-city.md).

static func D() -> Dictionary: return CityDeps.jload("career")
static func st() -> Dictionary: return GameState.s
static func CRANK() -> Array: return D()["CRANK"]

static func cr() -> Variant:
	## cr(): la carrera activa (null si no hay o ya te independizaste)
	var c: Variant = st().get("career")
	if c is Dictionary and not CityDeps.truthy(c.get("indep")): return c
	return null

static func cr_rank(c: Dictionary) -> int:
	var r := 0
	var rk: Array = CRANK()
	for i in rk.size():
		if int(c["pts"]) >= int(rk[i][1]): r = i
	return r

static func rank_name(c: Dictionary) -> String:
	return str(CRANK()[cr_rank(c)][0])

static func career_sal(c: Dictionary) -> int:
	return CityDeps.jround(float(c["sal"]) * (1.0 + 0.2 * cr_rank(c)) / 100.0) * 100

static func career_pay() -> int:
	## pago mensual del empleador (lo llama el tick mensual de addDays si hay carrera)
	var c: Variant = cr()
	if c == null: return 0
	var s := career_sal(c)
	st()["cb"] = st()["cb"] + s
	GameState.jlog("Sueldo de %s: +%s C." % [c["emp"], U.fmt(s)])
	return s

static func career_price() -> int:
	var c: Variant = cr()
	var m: Variant = Fichas.pc_mech()
	if c == null or m == null: return 0
	var mc: float = float(CityDeps.mechs_data()[m["key"]]["c"])
	return CityDeps.jround(mc * (0.45 - 0.03 * cr_rank(c)) / 1000.0) * 1000

static func career_need() -> int:
	return career_price() + 400000

static func kind_text(k: String) -> String:
	return str(D()["CKIND"][k])

static func offers() -> Array:
	var H := ["Casa Davion", "Casa Steiner", "Casa Kurita", "Casa Liao", "Casa Marik"]
	var MN := ["Los Cuervos de Hierro", "Escuadrón Cobalto", "Los Perros de Rhodes", "Lanceros del Alba", "Compañía Halcón Gris"]
	var pl: Array = []
	for k in CityDeps.sysk():
		if CityDeps.inhab(k) and CityDeps.pop(k) >= 1e6: pl.append(k)
	var merc_emp: String = Rng.pick(MN)
	var merc_mechs: Array = Rng.pick([["PXH1", "WSP1A"], ["SHD2H", "STG3R"], ["WVR6R", "LCT1V"]])
	var house_emp: String = "Regimiento de " + str(Rng.pick(H))
	var mil_emp: String = "Milicia de " + (CityDeps.sys_name(Rng.pick(pl)) if not pl.is_empty() else "Galatea")
	var mil_mech: String = Rng.pick(["HBK4G", "LCT1V", "STG3R"])
	return [
		{"k": "merc", "emp": merc_emp, "mechs": merc_mechs, "sal": 5000, "share": 0.35},
		{"k": "house", "emp": house_emp, "mechs": ["SHD2H", "WVR6R", "PXH1", "WSP1A"], "sal": 7500, "share": 0.22},
		{"k": "mil", "emp": mil_emp, "mechs": [mil_mech], "sal": 3000, "share": 0.4}]

static func start_career(offer: Dictionary, ch: Dictionary, era: String) -> Dictionary:
	## startCareer: firma con una unidad. Necesita start_campaign / mk_mech / gen_contracts (economy). Devuelve {ok, emp, name}.
	var o := offer
	if not CityDeps.start_campaign(null, o["emp"], {"mechs": o["mechs"], "cb": 60000}, era, ch): return {"ok": false}
	var S := st()
	S["career"] = {"emp": o["emp"], "k": o["k"], "sal": o["sal"], "share": o["share"], "pts": 0, "wins": 0, "indep": false, "start": S["day"]}
	for m in S["mechs"]: m["loan"] = true
	for w in S["warriors"]:
		if not CityDeps.truthy(w.get("pc")): w["loan"] = 1
	if o["k"] == "mil":
		var u := CityDeps.mk_mech(o["mechs"][0], true)
		S["mechs"][0]["st"] = u["st"]
	S["rep"] = 45 if o["k"] == "house" else 40
	S["mrb"] = {"rel": S["rep"], "exp": CityDeps.exp_level(), "rev": 0, "ok": 0, "bad": 0}
	CityDeps.gen_contracts()
	GameState.jlog("Te incorporas a %s como cadete." % o["emp"])
	var pc: Variant = Fichas.pc_w()
	return {"ok": true, "emp": o["emp"], "name": pc["name"] if pc != null else ""}

static func career_after(res: String, ct: Dictionary, lines: Array, ps: Array) -> void:
	## careerAfter: puntos, descuentos por mechs prestados perdidos, mech de reserva y ascensos tras una misión.
	## `ps` = unidades del jugador de la batalla (con .dead, .kind, .mech, .key). `lines` recibe los mensajes.
	var k: Variant = cr()
	if k == null: return
	var S := st()
	var r0 := cr_rank(k)
	if res == "win":
		k["pts"] = int(k["pts"]) + 1
		k["wins"] = int(k.get("wins", 0)) + 1
		var in_list := false
		for c in S["contracts"]:
			if ct.has("id") and c["id"] == ct["id"]: in_list = true
		if not in_list: k["pts"] = int(k["pts"]) + 2
	else:
		k["pts"] = maxi(0, int(k["pts"]) - 2)
	for u in ps:
		if CityDeps.truthy(u.get("dead")) and not CityDeps.truthy(u.get("kind")) and u.get("mech") != null and CityDeps.truthy(u["mech"].get("loan")):
			var f := CityDeps.jround(float(CityDeps.mechs_data()[u["key"]]["c"]) * 0.03 / 1000.0) * 1000
			S["cb"] = S["cb"] - f
			k["pts"] = maxi(0, int(k["pts"]) - 3)
			S["rep"] = maxi(0, int(S["rep"]) - 4)
			lines.append("Mech de la unidad perdido: %s. %s te descuenta %s C y anota el incidente." % [CityDeps.mechs_data()[u["key"]]["n"], k["emp"], U.fmt(f)])
	if Fichas.pc_mech() == null and S.get("pcId") != null:
		k["spare"] = 1
		lines.append("%s te deja elegir un mech de reserva según tu rango (hasta %d t). Lo eliges al volver a la base." % [k["emp"], spare_cap(k)])
	var r1 := cr_rank(k)
	if r1 > r0:
		S["rep"] = mini(100, int(S["rep"]) + 3)
		lines.append("Ascenso. Ahora eres %s. Tu sueldo sube." % CRANK()[r1][0])

# ---------- ganchos de otras partes ----------
static func after_gen_contracts() -> void:
	## llamar tras genContracts: en servicio, los contratos son órdenes del empleador (envoltura de genContracts)
	var k: Variant = cr()
	if k == null: return
	for c in st()["contracts"]:
		if CityDeps.truthy(c.get("special")) or CityDeps.truthy(c.get("story")): continue
		c["emp"] = k["emp"]; c["noreq"] = 1; c["trans"] = 100
		c["est"] = CityDeps.jround(float(c["est"]) * float(k["share"]) / 1000.0) * 1000

static func repair_plan_adjust(m: Dictionary, q: Dictionary) -> Dictionary:
	## llamar sobre el resultado de repairPlan: la unidad paga las reparaciones de su material
	if CityDeps.truthy(m.get("loan")) and cr() != null: q["cost"] = 0
	return q

static func can_sell(m: Dictionary) -> bool:
	return not (CityDeps.truthy(m.get("loan")) and cr() != null)

static func lance_plan(ids: Array, contract: Variant) -> Dictionary:
	## Envoltura de startBattle: en servicio, la lanza de la unidad te acompaña. Cadete (rango 0): solo mandas tu mech y la IA lleva
	## al resto; con el primer ascenso mandas toda la lanza. Devuelve {} si no aplica o {list, ai, tmp, rank}: `list` son los ids de
	## mech a desplegar, `ai` los controlados por IA y `tmp` los mechs temporales añadidos a S.mechs (quitar con lance_cleanup()).
	var S := st()
	var k: Variant = cr()
	var pm: Variant = Fichas.pc_mech()
	if k == null or contract == null or CityDeps.truthy(contract.get("arena")) or pm == null: return {}
	var rk := cr_rank(k)
	var sel: Array = []
	for m in S["mechs"]:
		if ids.has(m["id"]): sel.append(m)
	var list: Array = [pm["id"]]
	var ai: Array = []
	if rk == 0:
		var n := 0
		for m in S["mechs"]:
			if m["id"] != pm["id"] and CityDeps.truthy(m.get("loan")) and m.get("pilot") != null and m.get("sys") == S["loc"] and m.get("st") != null and int(m["st"]["ar"].get("CT", 0)) > 0 and n < 3:
				list.append(m["id"]); ai.append(m["id"]); n += 1
	else:
		list = []
		for m in sel: list.append(m["id"])
		if not list.has(pm["id"]): list.push_front(pm["id"])
	var total := 3 if (rk == 0 or rk == 1) else 4
	var tmp: Array = []
	var pool: Array = []
	for x in D()["CRTMP"]:
		if CityDeps.mechs_data().has(x): pool.append(x)
	pool = Rng.shuffle(pool)
	while list.size() < total and not pool.is_empty():
		var key: String = pool.pop_back()
		var m := CityDeps.mk_mech(key, false)
		m["id"] = "tmp%d" % (tmp.size() + 1)
		m["tmp"] = 1; m["sys"] = S["loc"]; m["loan"] = true
		S["mechs"].append(m)
		tmp.append(m)
		list.append(m["id"])
		if rk == 0: ai.append(m["id"])
	return {"list": list, "ai": ai, "tmp": tmp, "rank": rk}

static func lance_cleanup() -> void:
	var keep: Array = []
	for m in st()["mechs"]:
		if not CityDeps.truthy(m.get("tmp")): keep.append(m)
	st()["mechs"] = keep

static func lance_apply_to_battle(units: Array, plan: Dictionary) -> String:
	## Tras montar la batalla: los compañeros temporales llevan pilotos genéricos y la IA controla a los de `plan.ai`. Devuelve la línea de registro.
	var rk: int = plan["rank"]
	var names: Array = Rng.shuffle(D()["CRNM"])
	for u in units:
		if u.get("side") == "p" and u.get("mech") != null and CityDeps.truthy(u["mech"].get("tmp")):
			u["mech"] = null
			u["tmp"] = 1
			u["pilot"] = {"name": names.pop_back() if not names.is_empty() else "Piloto", "g": 4, "p": 5, "w": 0, "m": 0, "xp": 0, "sk": {}, "id": -1}
	var al: Array = []
	for u in units:
		if u.get("side") == "p" and not CityDeps.truthy(u.get("kind")) and ((u.get("mech") != null and (plan["ai"] as Array).has(u["mech"]["id"])) or (CityDeps.truthy(u.get("tmp")) and rk == 0)):
			u["ai"] = true
	for u in units:
		if CityDeps.truthy(u.get("ai")): al.append(str(u.get("name", u.get("n", "?"))))
	if not al.is_empty():
		return I18n.tx("Tu lanza: como cadete solo mandas tu mech; la IA lleva a %s." % ", ".join(al), "Your lance: as a cadet you command only your own mech; the AI flies %s." % ", ".join(al), "Deine Lanze: Als Kadett befehligst du nur deinen eigenen Mech; die KI steuert %s." % ", ".join(al))
	if not (plan["tmp"] as Array).is_empty():
		return I18n.tx("Tu lanza: la unidad te asigna compañeros de lanza; ahora los mandas tú.", "Your lance: the unit assigns you lance-mates; you command them now.", "Deine Lanze: Die Einheit teilt dir Lanzenkameraden zu; du befehligst sie jetzt.")
	return ""

# ---------- mech de reserva ----------
static func spare_cap(k: Dictionary) -> int:
	var cap: Array = D()["SPARECAP"]
	return int(cap[mini(4, cr_rank(k))])

static func spare_list(k: Dictionary) -> Array:
	var cap := spare_cap(k)
	var M: Dictionary = CityDeps.mechs_data()
	var L: Array = []
	for key in M:
		var d: Dictionary = M[key]
		if not CityDeps.truthy(d.get("clan")) and not CityDeps.truthy(d.get("custom")) and int(d["t"]) >= 20 and int(d["t"]) <= cap: L.append(key)
	L.sort_custom(func(a, b):
		var da: Dictionary = M[a]; var db: Dictionary = M[b]
		if int(da["t"]) != int(db["t"]): return int(da["t"]) > int(db["t"])
		return str(da["n"]).nocasecmp_to(str(db["n"])) < 0)
	return L

static func spare_pick(key: String) -> bool:
	## ACT.sparepick
	var k: Variant = cr()
	var M: Dictionary = CityDeps.mechs_data()
	if k == null or not CityDeps.truthy(k.get("spare")) or Fichas.pc_mech() != null or not M.has(key) or int(M[key]["t"]) > spare_cap(k): return false
	var S := st()
	var m := CityDeps.mk_mech(key, true)
	m["loan"] = true; m["pilot"] = S["pcId"]; m["sys"] = S["loc"]
	S["mechs"].append(m)
	k["spare"] = 0
	GameState.jlog("%s te asigna un mech de reserva: %s." % [k["emp"], M[key]["n"]])
	return true

static func needs_spare() -> bool:
	var k: Variant = cr()
	return k != null and CityDeps.truthy(k.get("spare")) and Fichas.pc_mech() == null and st().get("pcId") != null

# ---------- independizarse ----------
static func found_info() -> Dictionary:
	var m: Variant = Fichas.pc_mech()
	var pr := career_price()
	if m == null: return {}
	return {"emp": st()["career"]["emp"], "mech": CityDeps.mechs_data()[m["key"]]["n"], "price": pr, "left": st()["cb"] - pr, "can": float(st()["cb"]) >= pr}

static func found(name: String) -> Dictionary:
	## ACT.carfound2: dejas el servicio, compras tu mech y fundas tu propia compañía
	var c: Variant = cr()
	var m: Variant = Fichas.pc_mech()
	if c == null or m == null: return {"ok": false}
	var pr := career_price()
	var S := st()
	if float(S["cb"]) < pr: return {"ok": false}
	var nm := name.strip_edges()
	if nm == "": nm = "Los Lobos Grises"
	S["cb"] = S["cb"] - pr
	m["loan"] = false
	var ms: Array = []
	for x in S["mechs"]:
		if not CityDeps.truthy(x.get("loan")): ms.append(x)
	S["mechs"] = ms
	var ws: Array = []
	for w in S["warriors"]:
		if not CityDeps.truthy(w.get("loan")): ws.append(w)
	S["warriors"] = ws
	for x in S["mechs"]:
		var has_p := false
		for w in S["warriors"]:
			if w["id"] == x.get("pilot"): has_p = true
		if not has_p: x["pilot"] = null
	if S.get("active") != null:
		var a: Variant = null
		for x in S["contracts"]:
			if x["id"] == S["active"]: a = x
		if a != null and not CityDeps.truthy(a.get("story")):
			S["contracts"].erase(a)
			S["active"] = null
	S["career"]["indep"] = true
	S["name"] = nm
	S["mrb"] = {"rel": S["rep"], "exp": CityDeps.exp_level(), "rev": 0, "ok": 0, "bad": 0}
	CityDeps.gen_contracts()
	CityDeps.gen_market()
	GameState.jlog("Dejas %s y fundas %s." % [c["emp"], nm])
	return {"ok": true, "name": nm}

static func card() -> Dictionary:
	## datos de la tarjeta «Carrera» de la sala de control
	var k: Variant = cr()
	if k == null: return {}
	var r := cr_rank(k)
	var rk: Array = CRANK()
	var nx: Variant = rk[r + 1] if r + 1 < rk.size() else null
	var need := career_need()
	var pc := mini(100, CityDeps.jround(float(st()["cb"]) / maxf(1.0, float(need)) * 100.0))
	return {"rank": r, "rank_name": rk[r][0], "emp": k["emp"], "command": "Mando: solo tu mech. El resto de la lanza lo lleva la IA hasta tu primer ascenso." if r == 0 else "Mando: toda la lanza bajo tus órdenes.",
		"sal": career_sal(k), "share": CityDeps.jround(float(k["share"]) * 100.0), "next": nx[0] if nx != null else "", "next_pts": nx[1] if nx != null else 0, "pts": k["pts"],
		"rank_progress": mini(100, CityDeps.jround(float(int(k["pts"]) - int(rk[r][1])) / float(int(nx[1]) - int(rk[r][1])) * 100.0)) if nx != null else 100,
		"savings": st()["cb"], "need": need, "savings_pct": pc, "can_found": float(st()["cb"]) >= need, "spare": needs_spare()}
