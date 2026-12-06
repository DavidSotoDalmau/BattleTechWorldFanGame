class_name Solaris
extends RefCounted
## Solaris VII: arenas, clases, fama, patrocinador, apuestas y combate por el título. Traducción de 43-solaris.js sin interfaz.
## Estado: S.sol = {pts,fame,w,l,streakL,champ,sp,betDay,mech,bet,offers,nb}.
## El montaje del duelo (startArena: mapa 13x13, unidades) es del módulo battle: arena_battle_spec() entrega los datos.

static func D() -> Dictionary: return CityDeps.jload("solaris")
static func st() -> Dictionary: return GameState.s
static func SOLP() -> Array: return D()["SOLP"]

static func lt(v: Variant) -> String: return Scenes.lt(v)
static func T3(es: String, en: String, de: String) -> String: return I18n.tx(es, en, de)

static func sol_g() -> Dictionary:
	var S := st()
	if not S.has("sol") or S["sol"] == null:
		S["sol"] = {"pts": 0, "fame": 0, "w": 0, "l": 0, "streakL": 0, "champ": false, "sp": false, "betDay": -1, "mech": null, "bet": 0, "offers": null}
	return S["sol"]

static func st_sol() -> Dictionary:
	var s: Variant = st().get("sol")
	return s if s is Dictionary else {"pts": 0}

static func class_name_of(cl: int) -> String:
	return lt(D()["SOLC"][cl])

static func sol_cl() -> int:
	var p := int(sol_g()["pts"])
	var c := 0
	var sp := SOLP()
	for i in sp.size():
		if p >= int(sp[i]): c = i
	return 4 if CityDeps.truthy(st()["sol"]["champ"]) else mini(c, 3)

static func mech_keys() -> Array:
	var L: Array = []
	var M := CityDeps.mechs_data()
	for k in M:
		if not CityDeps.truthy(M[k].get("clan")) and not CityDeps.truthy(M[k].get("custom")): L.append(k)
	return L

static func sol_opp(cl: int, tgt: int, boss: bool) -> Dictionary:
	var keys := mech_keys()
	var fs := [0.8, 0.95, 1.1, 1.25, 1.4]
	var f: float = float(fs[cl]) * (1.12 if boss else 1.0) * (0.9 + Rng.r.randf() * 0.2)
	var want: float = maxf(60.0, tgt) * f
	var arr: Array = []
	for i in keys.size(): arr.append([absf(CityDeps.rating(keys[i]) - want), i, keys[i]])
	arr.sort_custom(func(a, b): return a[0] < b[0] or (a[0] == b[0] and a[1] < b[1]))
	var best: Array = []
	for i in mini(4, arr.size()): best.append(arr[i][2])
	var key: String = Rng.pick(best)
	var gb := [5, 4, 4, 3, 2]
	var pb := [6, 5, 4, 4, 3]
	var g := clampi(int(gb[cl]) + (-1 if boss else 0) + Rng.rnd(2) - (1 if Rng.r.randf() < 0.3 else 0), 2, 6)
	var p := clampi(int(pb[cl]) + (-1 if boss else 0) + Rng.rnd(2) - (1 if Rng.r.randf() < 0.3 else 0), 2, 6)
	var nm := "«" + str(Rng.pick(D()["SOLN"])) + "» " + str(Rng.pick(D()["SOLF"])) + " " + str(Rng.pick(Fichas.D()["LAST"]))
	return {"name": nm, "key": key, "g": g, "p": p}

static func sol_purse(opp: Dictionary, cl: int, ty: String) -> int:
	var g := sol_g()
	var base: float = float(CityDeps.rating(opp["key"])) * (500 + cl * 250) * (1.0 + float(g["fame"]) / 200.0) * (1.6 if CityDeps.truthy(g["champ"]) else 1.0)
	var mul := 0.4 if ty == "exh" else (2.2 if ty == "title" else 1.0)
	return CityDeps.jround(base * mul / 1000.0) * 1000

static func sol_mech_opts() -> Dictionary:
	var S := st()
	var own: Array = []
	for m in S.get("mechs", []):
		if m.get("sys") == S.get("loc") and m.get("pilot") != null and not CityDeps.truthy(m.get("loan")): own.append(m)
	var cl := sol_cl()
	var band: int = [40, 55, 70, 85, 100][cl]
	var M := CityDeps.mechs_data()
	var cand: Array = []
	for k in mech_keys():
		if int(M[k]["t"]) <= band and int(M[k]["t"]) >= band - 30: cand.append(k)
	var idx: Array = []
	for i in cand.size(): idx.append([float(M[cand[i]]["c"]), i, cand[i]])
	idx.sort_custom(func(a, b): return a[0] < b[0] or (a[0] == b[0] and a[1] < b[1]))
	var step := maxi(1, int(floorf(idx.size() / 5.0)))
	var rent: Array = []
	for i in idx.size():
		if i % step == 0 and rent.size() < 5: rent.append(idx[i][2])
	return {"own": own, "rent": rent}

static func sol_rent_fee(k: String) -> int:
	return maxi(2000, CityDeps.jround(float(CityDeps.mechs_data()[k]["c"]) * 0.008 / 500.0) * 500)

static func sol_mech_key() -> Variant:
	var g := sol_g()
	var o := sol_mech_opts()
	var sel: Variant = g.get("mech")
	if sel != null and str(sel).begins_with("rent:"):
		var k := str(sel).substr(5)
		if CityDeps.mechs_data().has(k): return {"key": k, "rent": 1}
	var m: Variant = null
	for x in o["own"]:
		if sel != null and str(x["id"]) == str(sel):
			m = x; break
	if m == null and not (o["own"] as Array).is_empty(): m = o["own"][0]
	return {"key": m["key"], "id": m["id"]} if m != null else null

static func sol_offers() -> Array:
	var g := sol_g()
	var mk: Variant = sol_mech_key()
	if mk == null:
		g["offers"] = null
		return []
	var sig := "%s|%s|%d|%s" % [mk["key"], st()["day"], sol_cl(), str(g["champ"])]
	if g.get("offers") != null and g["offers"]["sig"] == sig: return g["offers"]["list"]
	var cl := sol_cl()
	var tgt := CityDeps.rating(mk["key"])
	var L: Array = []
	for i in 3:
		var c2 := (cl + 1) if (i == 2 and cl < 3) else cl
		var o := sol_opp(mini(4, c2), tgt, false)
		L.append({"opp": o, "cl": mini(4, c2)})
	g["offers"] = {"sig": sig, "list": L}
	return L

static func sol_sponsor() -> int:
	return 20000 * maxi(1, sol_cl() - 1)

static func arena_view() -> Dictionary:
	## datos de la ventana de las arenas
	var g := sol_g()
	var cl := sol_cl()
	var mk: Variant = sol_mech_key()
	var o := sol_mech_opts()
	var offers := sol_offers()
	var sp := SOLP()
	var nx: Variant = sp[cl + 1] if cl + 1 < sp.size() else null
	var pr: int = mini(100, CityDeps.jround(float(int(g["pts"]) - int(sp[cl])) / float(int(nx) - int(sp[cl])) * 100.0)) if nx != null else 100
	var offs: Array = []
	for f in offers:
		var p := sol_purse(f["opp"], f["cl"], "liga")
		offs.append({"opp": f["opp"], "cl": f["cl"], "cl_name": class_name_of(f["cl"]), "purse": p, "fee": CityDeps.jround(p * 0.1 / 1000.0) * 1000, "exh_purse": sol_purse(f["opp"], f["cl"], "exh")})
	return {"cl": cl, "cl_name": class_name_of(cl), "champ": g["champ"], "fame": g["fame"], "w": g["w"], "l": g["l"], "pts": g["pts"], "next_pts": nx, "progress": pr,
		"sponsor": g["sp"], "sponsor_pay": sol_sponsor(), "mech": mk, "own": o["own"], "rent": o["rent"], "bet": g["bet"], "offers": offs,
		"title": int(g["pts"]) >= int(sp[4]) and not CityDeps.truthy(g["champ"]) and mk != null}

static func set_mech(v: Variant) -> void:
	sol_g()["mech"] = v

static func set_bet(v: int) -> void:
	sol_g()["bet"] = v

static func sol_start(i: int, ty: String) -> Dictionary:
	## solStart: inscribe el duelo y crea el contrato de arena. Devuelve {ok,msg,ids} (ids = mechs a desplegar: pásalos a start_battle).
	var S := st()
	var g := sol_g()
	var mk: Variant = sol_mech_key()
	if mk == null: return {"ok": false, "msg": ""}
	var f: Variant = null
	if ty == "title": f = {"opp": sol_opp(4, CityDeps.rating(mk["key"]), true), "cl": 4}
	else:
		var of := sol_offers()
		f = of[i] if i < of.size() else null
	if f == null: return {"ok": false, "msg": ""}
	var pil: Variant = null
	if mk.has("rent"): pil = Fichas.pc_w()
	else:
		var mm: Variant = null
		for m in S["mechs"]:
			if m["id"] == mk["id"]: mm = m
		pil = Fichas.warrior_by_id(mm["pilot"]) if mm != null else null
	if pil == null: return {"ok": false, "msg": T3("Ese mech no tiene piloto.", "That mech has no pilot.", "Dieser Mech hat keinen Piloten.")}
	if int(pil["w"]) >= 3: return {"ok": false, "msg": T3("El piloto está demasiado herido para subir a la arena.", "The pilot is too wounded to enter the arena.", "Der Pilot ist zu verletzt für die Arena.")}
	var purse := sol_purse(f["opp"], f["cl"], ty)
	var fee := 0 if ty == "exh" else CityDeps.jround(purse * 0.1 / 1000.0) * 1000
	var rent := sol_rent_fee(mk["key"]) if mk.has("rent") else 0
	var bet := 0 if ty == "exh" else int(g.get("bet", 0))
	var tot := fee + rent + bet
	if tot > float(S["cb"]): return {"ok": false, "msg": T3("Fondos insuficientes para la inscripción, el alquiler y la apuesta.", "Not enough funds for the entry fee, rental and bet.", "Nicht genug Geld für Startgebühr, Miete und Wette.")}
	S["cb"] = S["cb"] - tot
	var c := {"id": CityDeps.new_id(), "sys": S["loc"], "emp": T3("Arenas de Solaris", "Solaris Arenas", "Solaris-Arenen"), "df": 1, "types": ["raid"], "done": 0, "salv": 0, "foe": "is", "cl": null, "ef": "PIR", "ctx": "", "trans": 0, "tv2": 1, "est": 0, "special": 1, "noreq": 1, "due": int(S["day"]) + 5,
		"arena": {"ty": ty, "cl": f["cl"], "opp": f["opp"], "purse": purse, "fee": fee, "bet": bet, "rent": mk["key"] if mk.has("rent") else null, "mechId": mk.get("id"), "snap": null}}
	S["contracts"].push_front(c)
	S["active"] = c["id"]
	return {"ok": true, "msg": "", "contract": c, "ids": [mk["id"]] if mk.has("id") else []}

static func arena_battle_spec(c: Dictionary, ids: Array) -> Dictionary:
	## startArena, parte lógica: elige mech y piloto, fija el rival y guarda la instantánea de la exhibición.
	## El módulo battle monta el duelo: mapa 13x13 'tem' con las casillas de salida 'c', jugador en (6,H-1) mirando 0 y rival en (6,0) mirando 3,
	## misión {id:'arena',n:'Duelo de arena',obj:'destroy',contract:c.id,arena:true}, sin clanes/zellbrigen.
	var S := st()
	var a: Dictionary = c["arena"]
	var mech: Dictionary
	if a.get("rent") != null:
		mech = {"id": -1, "key": a["rent"], "pilot": S.get("pcId"), "st": CityDeps.fresh_state(a["rent"]), "rent": 1}
	else:
		var pm: Variant = Fichas.pc_mech()
		var found: Variant = null
		for m in S["mechs"]:
			if m["id"] == a.get("mechId"): found = m
		if found == null and pm != null and ids.has(pm["id"]): found = pm
		if found == null:
			for m in S["mechs"]:
				if ids.has(m["id"]):
					found = m; break
		if found == null: found = pm
		mech = found
		a["mechId"] = mech["id"]
	var pil: Variant = Fichas.warrior_by_id(mech.get("pilot"))
	if pil == null: pil = Fichas.pc_w()
	if a.get("opp") == null: a["opp"] = sol_opp(int(a.get("cl", 1)) if CityDeps.truthy(a.get("cl")) else 1, CityDeps.rating(mech["key"]), a["ty"] == "story" and CityDeps.truthy(a.get("boss")))
	if a["ty"] == "exh": a["snap"] = JSON.stringify(mech["st"])
	return {"mech": mech, "pilot": pil, "opp": a["opp"], "mission": (D()["ARENA_MT"] as Dictionary).merged({"contract": c["id"], "arena": true})}

static func arena_result(res: String, c: Dictionary, u: Dictionary) -> Array:
	## arenaResult: `u` = unidad del jugador al terminar (dead, ar, is, gone, crit, ammo, pilot). Devuelve las líneas del informe.
	var S := st()
	var a: Dictionary = c["arena"]
	var g := sol_g()
	var L: Array = []
	var win := res == "win"
	var exh: bool = a["ty"] == "exh"
	var mech: Variant = null
	if a.get("rent") == null:
		for m in S["mechs"]:
			if m["id"] == a.get("mechId"): mech = m
	var pil: Dictionary = u["pilot"]
	if mech != null:
		if exh and a.get("snap") != null: mech["st"] = CityDeps.intify(JSON.parse_string(a["snap"]))
		elif CityDeps.truthy(u.get("dead")):
			var fs := CityDeps.fresh_state(mech["key"])
			for l in Scenes.LOCS:
				fs["ar"][l] = 0
				if fs["ar"].has(l + "r"): fs["ar"][l + "r"] = 0
			mech["st"] = fs
			L.append(T3("Tu mech cae. Los equipos de la arena recuperan los restos: queda sin blindaje.", "Your mech goes down. Arena crews recover the wreck: it has no armour left.", "Dein Mech geht zu Boden. Die Arena-Teams bergen das Wrack: Es hat keine Panzerung mehr."))
		else:
			mech["st"] = {"ar": u["ar"], "is": u["is"], "gone": u["gone"], "crit": u["crit"], "ammo": u["ammo"]}
	if int(pil.get("w", 0)) >= 6:
		pil["w"] = 5
		L.append(T3("Los médicos de la arena te sacan con vida del mech.", "Arena medics pull you out of the mech alive.", "Die Arena-Mediziner ziehen dich lebend aus dem Mech."))
	pil["m"] = int(pil.get("m", 0)) + 1
	var sp := SOLP()
	if win:
		var bonus: int = 0 if a["ty"] == "story" else int(a["purse"])
		var pay: int = bonus + (int(a["bet"]) * 2 if CityDeps.truthy(a.get("bet")) else 0)
		S["cb"] = S["cb"] + pay
		pil["xp"] = int(pil.get("xp", 0)) + (4 if exh else 8)
		L.push_front("%s %s %s C%s." % [T3("Victoria.", "Victory.", "Sieg."), T3("Cobras", "You collect", "Du erhältst"), U.fmt(pay), (" (" + T3("incluye tu apuesta", "includes your bet", "inkl. deiner Wette") + ")") if CityDeps.truthy(a.get("bet")) else ""])
		if a["ty"] == "title":
			g["champ"] = true
			g["fame"] = int(g["fame"]) + 30
			g["pts"] = maxi(int(g["pts"]), int(sp[4]))
			L.append(T3("¡Eres el campeón de Solaris!", "You are the champion of Solaris!", "Du bist der Champion von Solaris!"))
		elif not exh:
			g["pts"] = int(g["pts"]) + 2
			g["fame"] = int(g["fame"]) + 2
		else:
			g["fame"] = int(g["fame"]) + 1
		g["w"] = int(g["w"]) + 1
		g["streakL"] = 0
	else:
		L.push_front("%s %s%s." % [T3("Te retiras.", "You withdraw.", "Du ziehst dich zurück.") if res == "retreat" else T3("Derrota.", "Defeat.", "Niederlage."), T3("La bolsa es para tu rival", "The purse goes to your rival", "Die Börse geht an deinen Gegner"), (", " + T3("y pierdes tu apuesta", "and you lose your bet", "und du verlierst deine Wette")) if CityDeps.truthy(a.get("bet")) else ""])
		if not exh:
			g["pts"] = maxi(0, int(g["pts"]) - (2 if a["ty"] == "title" else 1))
			g["fame"] = maxi(0, int(g["fame"]) - 1)
		g["l"] = int(g["l"]) + 1
		g["streakL"] = int(g["streakL"]) + 1
	if not CityDeps.truthy(g["sp"]) and sol_cl() >= 2:
		g["sp"] = true
		var sv := U.fmt(sol_sponsor())
		L.append(T3("Un patrocinador se fija en ti: te ofrece %s C al mes mientras sigas ganando." % sv, "A sponsor notices you: it offers %s C per month while you keep winning." % sv, "Ein Sponsor wird auf dich aufmerksam: Er bietet %s C pro Monat, solange du gewinnst." % sv))
	if CityDeps.truthy(g["sp"]) and int(g["streakL"]) >= 3:
		g["sp"] = false
		L.append(T3("Tu patrocinador rompe el contrato tras tres derrotas seguidas.", "Your sponsor drops you after three losses in a row.", "Dein Sponsor kündigt nach drei Niederlagen in Folge."))
	var keep: Array = []
	for x in S["contracts"]:
		if x["id"] != c["id"]: keep.append(x)
	S["contracts"] = keep
	S["active"] = null
	GameState.jlog("%s %s %s %s." % [T3("Arena de Solaris:", "Solaris arena:", "Solaris-Arena:"), T3("victoria", "win", "Sieg") if win else T3("derrota", "loss", "Niederlage"), T3("contra", "vs", "gegen"), a["opp"]["name"]])
	CityDeps.add_days(1)
	return L

static func sol_month() -> int:
	## tick mensual: paga el patrocinador
	var S := st()
	if S.get("sol") is Dictionary and CityDeps.truthy(S["sol"].get("sp")):
		var s := sol_sponsor()
		S["cb"] = S["cb"] + s
		GameState.jlog("%s: +%s C." % [T3("Patrocinador de Solaris", "Solaris sponsor", "Solaris-Sponsor"), U.fmt(s)])
		return s
	return 0

static func sol_bets() -> Dictionary:
	## solBets: apuestas del día (genera el cartel y las cuotas)
	var S := st()
	var g := sol_g()
	var cl := sol_cl()
	var mk: Variant = sol_mech_key()
	var tgt := CityDeps.rating(mk["key"]) if mk != null else 150
	if g.get("nb") == null or int(g["nb"]["day"]) != int(S["day"]):
		var A := sol_opp(mini(3, cl), tgt, false)
		var B2 := sol_opp(mini(3, cl), tgt, false)
		g["nb"] = {"day": S["day"], "A": A, "B": B2, "done": false}
	var A2: Dictionary = g["nb"]["A"]
	var B3: Dictionary = g["nb"]["B"]
	var ra := float(CityDeps.rating(A2["key"])) * (7 - int(A2["g"])) * (7 - int(A2["p"]))
	var rb := float(CityDeps.rating(B3["key"])) * (7 - int(B3["g"])) * (7 - int(B3["p"]))
	var pa := ra * ra / (ra * ra + rb * rb)
	g["nb"]["pa"] = pa
	return {"A": A2, "B": B3, "pa": pa, "odds_a": 0.9 / pa, "odds_b": 0.9 / (1.0 - pa), "done": g["nb"]["done"]}

static func sol_bet(side: String, v: int) -> Dictionary:
	## ACT.solbet
	var S := st()
	var g := sol_g()
	if g.get("nb") == null or CityDeps.truthy(g["nb"]["done"]) or float(S["cb"]) < v: return {"ok": false}
	S["cb"] = S["cb"] - v
	g["nb"]["done"] = true
	var win_a := Rng.r.randf() < float(g["nb"]["pa"])
	var win := (side == "A") == win_a
	var W: Dictionary = g["nb"]["A"] if win_a else g["nb"]["B"]
	var odds := 0.9 / (float(g["nb"]["pa"]) if side == "A" else 1.0 - float(g["nb"]["pa"]))
	var t := "%s %s. " % [T3("Gana", "Winner:", "Sieger:"), W["name"]]
	var paid := 0
	if win:
		paid = CityDeps.jround(v * odds)
		S["cb"] = S["cb"] + paid
		t += T3("Cobras ", "You collect ", "Du erhältst ") + U.fmt(paid) + " C."
	else:
		t += T3("Pierdes tu apuesta.", "You lose your bet.", "Du verlierst deine Wette.")
	return {"ok": true, "win": win, "paid": paid, "text": t}

static func on_fx(fx: Dictionary, L: Array) -> void:
	## extensión de applyFx: efectos fame y solpts de las escenas de Solaris
	if not (CityDeps.truthy(fx.get("fame")) or CityDeps.truthy(fx.get("solpts"))): return
	var g := sol_g()
	if CityDeps.truthy(fx.get("fame")):
		g["fame"] = maxi(0, int(g["fame"]) + int(fx["fame"]))
		L.append("%s %s%d." % [T3("Fama", "Fame", "Ruhm"), "+" if fx["fame"] > 0 else "", int(fx["fame"])])
	if CityDeps.truthy(fx.get("solpts")):
		g["pts"] = maxi(0, int(g["pts"]) + int(fx["solpts"]))
		L.append("%s %s%d." % [T3("Puntos de liga", "League points", "Ligapunkte"), "+" if fx["solpts"] > 0 else "", int(fx["solpts"])])
