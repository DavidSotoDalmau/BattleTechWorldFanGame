class_name Stories
extends RefCounted
## Historias: módulos de campaña con escenas, decisiones y misiones encadenadas. Traducción de 41-historias.js; los guiones
## (STORY, con textos es/en/de) están en data/city_stories.json (generado por tools/export-city.js). Los requisitos (`req`) son datos:
## {done:id} | {rank:n} | {loc:'solaris',solpts:n}. Estado: S.story = {done:{}, flags:{}, cur:{mod,node,wait,pend,lines,res}|null, last:{res,cid}|null}.

static func STORY() -> Dictionary: return CityDeps.jload("stories")
static func st() -> Dictionary: return GameState.s

static func lt(v: Variant) -> String:
	return Scenes.lt(v)

static func T3(es: String, en: String, de: String) -> String:
	return I18n.tx(es, en, de)

static func st_g() -> Dictionary:
	var S := st()
	if not S.has("story") or S["story"] == null:
		S["story"] = {"done": {}, "flags": {}, "cur": null, "last": null}
	return S["story"]

static func st_done(id: String) -> bool:
	return CityDeps.truthy(st_g()["done"].get(id))

static func st_flag(f: String) -> bool:
	return CityDeps.truthy(st_g()["flags"].get(f))

static func st_rank() -> int:
	var k: Variant = Career.cr()
	if k != null: return Career.cr_rank(k)
	var c: Variant = st().get("career")
	return 4 if (c is Dictionary and CityDeps.truthy(c.get("indep"))) else 0

static func req_ok(req: Variant) -> bool:
	if req == null: return true
	var r: Dictionary = req
	if r.has("done"): return st_done(r["done"])
	if r.has("rank"): return st_rank() >= int(r["rank"])
	if r.has("loc"): return st().get("loc") == r["loc"] and int(Solaris.st_sol().get("pts", 0)) >= int(r.get("solpts", 0))
	return true

static func st_ok(m: Dictionary) -> bool:
	var g := st_g()
	return not CityDeps.truthy(g["done"].get(m["id"])) and (not CityDeps.truthy(m.get("car")) or Career.cr() != null) and req_ok(m.get("req"))

static func st_ok_id(id: String) -> bool:
	var S: Dictionary = STORY()
	return S.has(id) and st_ok(S[id])

static func available() -> Array:
	var L: Array = []
	for k in STORY():
		if st_ok(STORY()[k]): L.append(STORY()[k])
	return L

static func st_actor(sk: String, d: int) -> Variant:
	var best: Variant = null
	var bp := -1.0
	for w in st().get("warriors", []):
		var p := float(Fichas.rpg_check(w, sk, d)["p"])
		if best == null or p > bp:
			best = w; bp = p
	return best

static func pc_or_first() -> Variant:
	var pc: Variant = Fichas.pc_w()
	if pc != null: return pc
	var ws: Array = st().get("warriors", [])
	return ws[0] if not ws.is_empty() else null

# ---------- aplicar ramas ----------
static func st_apply(br: Dictionary, a: Variant) -> Array:
	var g := st_g()
	var L: Array = []
	var fx := {}
	for k in br:
		if k != "tx" and k != "go" and k != "flag" and k != "pts" and k != "mech": fx[k] = br[k]
	if br.has("flag"):
		var fl: Variant = br["flag"]
		for f in (fl if fl is Array else [fl]): g["flags"][f] = 1
	var S := st()
	if CityDeps.truthy(br.get("pts")) and S.get("career") != null:
		S["career"]["pts"] = int(S["career"]["pts"]) + int(br["pts"])
		L.append("%s +%d." % [T3("Puntos de carrera", "Career points", "Karrierepunkte"), int(br["pts"])])
	var md: Dictionary = CityDeps.mechs_data()
	if br.has("mech") and md.has(br["mech"]):
		var m := CityDeps.mk_mech(br["mech"], true)
		m["sys"] = S["loc"]
		S["mechs"].append(m)
		L.append("%s %s %s." % [T3("Consigues un mech:", "You get a mech:", "Du erhältst einen Mech:"), md[br["mech"]]["n"], md[br["mech"]]["v"]])
	var n := int(fx.get("item", 0)) if CityDeps.truthy(fx.get("item")) else 0
	fx.erase("item")
	var who: Variant = a if a != null else S["warriors"][0]
	var base: Array = Scenes.apply_fx(fx, who) if not fx.is_empty() else []
	for i in n: base.append_array(Scenes.apply_fx({"item": 1}, who))
	L.append_array(base)
	return L

static func st_go(id: String, pre: Array = []) -> void:
	var g := st_g()
	var cu: Dictionary = g["cur"]
	var m: Dictionary = STORY()[cu["mod"]]
	var n: Variant = m["nodes"].get(id)
	if n == null: return
	if n.has("sw"):
		var s: Variant = null
		for x in n["sw"]:
			if CityDeps.truthy(g["flags"].get(x["if"])):
				s = x; break
		if s != null:
			id = s["go"]
			n = m["nodes"][id]
		elif n.has("win"):
			st_go(n["win"], pre)
			return
	cu["node"] = id
	cu["pend"] = null
	cu["lines"] = pre.duplicate()
	if n.has("fx"): cu["lines"].append_array(st_apply(n["fx"], pc_or_first()))
	if n.has("ms"): st_setup(n)
	if CityDeps.truthy(n.get("end")):
		g["done"][cu["mod"]] = 1
		GameState.jlog("%s %s." % [T3("Historia completada:", "Story completed:", "Geschichte abgeschlossen:"), lt(m["n"])])

static func st_setup(n: Dictionary) -> Dictionary:
	var S := st()
	var g := st_g()
	var cu: Dictionary = g["cur"]
	var m: Dictionary = STORY()[cu["mod"]]
	var ms: Dictionary = n["ms"]
	var df: int = int(ms["df"]) if ms.get("df") != null else 1
	var k: Variant = Career.cr()
	var DIFF: Array = Fichas.D()["DIFF"]
	var est := CityDeps.jround(float(CityDeps.comp_rating()) * float(DIFF[df]["f"]) * 1200.0 * float(DIFF[df]["p"]) / 1000.0) * 1000
	if k != null: est = CityDeps.jround(est * float(k["share"]) / 1000.0) * 1000
	var emp: String
	if ms.has("emp"): emp = lt(ms["emp"])
	elif k != null: emp = k["emp"]
	else: emp = T3("Contacto anónimo", "Anonymous contact", "Anonymer Kontakt")
	var foe: String = ms.get("foe", "is")
	var c := {"id": CityDeps.new_id(), "sys": S["loc"], "emp": emp, "df": df, "types": (ms["types"] as Array).duplicate(), "done": 0, "salv": ms.get("salv", 40) if CityDeps.truthy(ms.get("salv")) else 40,
		"foe": foe, "cl": (ms.get("cl", "CJF") if CityDeps.truthy(ms.get("cl")) else "CJF") if foe == "clan" else null,
		"ef": ms["ef"] if CityDeps.truthy(ms.get("ef")) else (((ms.get("cl", "CJF") if CityDeps.truthy(ms.get("cl")) else "CJF")) if foe == "clan" else "PIR"),
		"ctx": lt(m["n"]), "trans": 100, "tv2": 1, "est": est, "special": 1, "story": {"mod": cu["mod"], "node": cu["node"]}, "noreq": 1,
		"exp": CityDeps.month_idx(CityDeps.dkey()) + 24, "due": int(S["day"]) + 60}
	if ms.has("arena"):
		var ar: Dictionary = (ms["arena"] as Dictionary).duplicate()
		ar["ty"] = "story"; ar["purse"] = 0; ar["fee"] = 0; ar["bet"] = 0
		c["arena"] = ar
	if not S.has("specials") or S["specials"] == null: S["specials"] = []
	S["specials"].append(c)
	S["contracts"].push_front(c)
	var has_other := false
	for x in S["contracts"]:
		if x["id"] == S.get("active") and x["id"] != c["id"]: has_other = true
	if S.get("active") == null or not has_other: S["active"] = c["id"]
	cu["wait"] = c["id"]
	return c

# ---------- vista para la UI (stModal) ----------
static func view() -> Dictionary:
	var g := st_g()
	var cu: Variant = g["cur"]
	if cu == null: return {}
	var m: Dictionary = STORY()[cu["mod"]]
	var n: Dictionary = m["nodes"][cu["node"]]
	var pc: Variant = pc_or_first()
	var v := {"title": lt(m["n"]), "text": lt(n.get("x", "")), "lines": cu.get("lines", []), "actor": pc["name"] if pc != null else ""}
	if cu.get("pend") != null:
		var p: Dictionary = cu["pend"]
		var o: Dictionary = n["o"][int(p["i"])]
		var br: Dictionary = o["ok"] if p["ev"]["ok"] else o["ko"]
		v["state"] = "pend"
		v["pend"] = {"ev": p["ev"], "text": lt(br.get("tx", ""))}
	elif n.has("ms"):
		var ts: Array = []
		var mt: Array = Fichas.D()["MTYPES"]
		for t in n["ms"]["types"]:
			for x in mt:
				if x["id"] == t: ts.append(x["n"])
		var df: int = int(n["ms"]["df"]) if n["ms"].get("df") != null else 1
		v["state"] = "ms"
		v["mission"] = {"types": ", ".join(ts), "diff": Fichas.D()["DIFF"][df]["n"]}
	elif CityDeps.truthy(n.get("end")):
		v["state"] = "end"
	else:
		v["state"] = "opts"
		var opts: Array = []
		for i in (n["o"] as Array).size():
			var o: Dictionary = n["o"][i]
			if o.has("if") and not CityDeps.truthy(g["flags"].get(o["if"])): continue
			if o.has("not") and CityDeps.truthy(g["flags"].get(o["not"])): continue
			var e := {"i": i, "t": lt(o["t"]), "cost": int(o.get("cost", 0))}
			if o.has("sk"):
				var a: Variant = st_actor(o["sk"], int(o.get("d", 0)))
				var c := Fichas.rpg_check(a, o["sk"], int(o.get("d", 0)))
				e["sk"] = o["sk"]; e["skill"] = Fichas.SKL()[o["sk"]][0]; e["actor"] = a["name"]; e["need"] = c["need"]; e["p"] = c["p"]; e["disabled"] = false
			else:
				e["disabled"] = o.has("cost") and float(st()["cb"]) < float(o["cost"])
			opts.append(e)
		v["options"] = opts
	return v

# ---------- flujo ----------
static func begin(id: String) -> bool:
	## ACT.stbegin
	var S: Dictionary = STORY()
	if not S.has(id) or not st_ok(S[id]) or st_g()["cur"] != null: return false
	st_g()["cur"] = {"mod": id, "node": S[id]["start"], "wait": null, "pend": null, "lines": []}
	st_go(S[id]["start"])
	return true

static func cont() -> Dictionary:
	## ACT.stcont: {msg} si hay que esperar una misión; si no, avanza o devuelve la vista actual
	var cu: Variant = st_g()["cur"]
	if cu == null: return {}
	var n0: Dictionary = STORY()[cu["mod"]]["nodes"][cu["node"]]
	if n0.has("ms") and cu.get("wait") == null and cu.get("pend") == null:
		var r := int(cu["res"]) if cu.get("res") != null else 0
		cu["res"] = null
		st_go(n0["win"] if r != 0 else n0["lose"])
		return {"advanced": true}
	if cu.get("wait") != null:
		return {"msg": T3("Tienes una misión de esta historia en Contratos. Despliega para continuar.", "You have a mission of this story under Contracts. Deploy to continue.", "Eine Mission dieser Geschichte liegt unter Verträge. Starte den Einsatz.")}
	return {"view": true}

static func lost() -> void:
	## ACT.stlost: la misión se rescindió
	var g := st_g()
	var cu: Variant = g["cur"]
	if cu == null: return
	var n: Dictionary = STORY()[cu["mod"]]["nodes"][cu["node"]]
	var wid: Variant = cu["wait"]
	cu["wait"] = null; cu["res"] = null; g["last"] = null
	_drop_special(wid)
	st_go(n["lose"])

static func _drop_special(wid: Variant) -> void:
	var S := st()
	var keep: Array = []
	for x in S.get("specials", []):
		if x["id"] != wid: keep.append(x)
	S["specials"] = keep

static func opt(i: int) -> void:
	## ACT.stopt
	var g := st_g()
	var cu: Dictionary = g["cur"]
	var n: Dictionary = STORY()[cu["mod"]]["nodes"][cu["node"]]
	if not n.has("o") or i < 0 or i >= (n["o"] as Array).size():
		return
	var o: Dictionary = n["o"][i]
	if o.has("sk"):
		var a: Dictionary = st_actor(o["sk"], int(o.get("d", 0)))
		cu["pend"] = {"i": i, "ev": Fichas.rpg_roll(a, Fichas.rpg_check(a, o["sk"], int(o.get("d", 0)))), "a": a["id"]}
		return
	if CityDeps.truthy(o.get("cost")):
		if float(st()["cb"]) < float(o["cost"]): return
		st()["cb"] = st()["cb"] - o["cost"]
	var a2: Variant = pc_or_first()
	var L := st_apply(o, a2)
	var pre: Array = []
	if CityDeps.truthy(o.get("tx")): pre.append(lt(o["tx"]))
	pre.append_array(L)
	st_go(o["go"], pre)

static func next() -> void:
	## ACT.stnext
	var g := st_g()
	var cu: Dictionary = g["cur"]
	var n: Dictionary = STORY()[cu["mod"]]["nodes"][cu["node"]]
	var p: Dictionary = cu["pend"]
	var o: Dictionary = n["o"][int(p["i"])]
	var br: Dictionary = o["ok"] if p["ev"]["ok"] else o["ko"]
	var a: Variant = Fichas.warrior_by_id(p["a"])
	if a == null: a = st()["warriors"][0]
	st_go(br["go"], st_apply(br, a))

static func end_story() -> void:
	## ACT.stend
	st_g()["cur"] = null

static func on_battle_result(res: String, contract_id: Variant) -> void:
	## HOOK battle:result: anota el resultado de una misión de historia
	for c in st().get("contracts", []):
		if c["id"] == contract_id and CityDeps.truthy(c.get("story")):
			st_g()["last"] = {"res": res, "cid": c["id"]}

static func st_after() -> String:
	## stAfter: tras volver a la base, resuelve una misión de historia. Devuelve el id del nodo al que avanzar ("" si ninguno):
	## la UI llama a st_go(id) cuando no haya ventana abierta (en la web, a los 120 ms).
	var S := st()
	var g: Variant = S.get("story")
	if not (g is Dictionary) or g["cur"] == null or g["cur"].get("wait") == null or g["last"] == null or g["last"]["cid"] != g["cur"]["wait"]: return ""
	var c: Variant = null
	for x in S["contracts"]:
		if x["id"] == g["cur"]["wait"]: c = x
	var won: bool = g["last"]["res"] == "win"
	if won and c != null: return ""
	var m: Dictionary = STORY()[g["cur"]["mod"]]
	var n: Dictionary = m["nodes"][g["cur"]["node"]]
	var wid: Variant = g["cur"]["wait"]
	g["cur"]["wait"] = null
	g["cur"]["res"] = 1 if won else 0
	g["last"] = null
	_drop_special(wid)
	return n["win"] if won else n["lose"]

static func mission_pending() -> bool:
	var g := st_g()
	return g["cur"] != null and g["cur"].get("wait") != null

# ---------- rumores ----------
static func rumor_scene() -> Variant:
	var g := st_g()
	if g["cur"] != null: return null
	var av: Array = []
	for m in available():
		if m.has("ru"): av.append(m)
	if av.is_empty(): return null
	var m: Dictionary = Rng.pick(av)
	return {"id": "rumor_" + m["id"], "ok": true, "t": T3("Un rumor", "A rumour", "Ein Gerücht"), "tx": lt(m["ru"]), "o": [
		{"t": T3("Acercarte y preguntar", "Step closer and ask", "Näher kommen und nachfragen"), "sk": "cal", "d": 0,
			"ok": {"story": m["id"], "tx": T3("Te cuentan lo suficiente para empezar a tirar del hilo.", "They tell you enough to start pulling the thread.", "Man erzählt dir genug, um den Faden aufzunehmen.")},
			"ko": {"tx": T3("Nadie quiere hablar contigo. El rumor se enfría, pero seguirá circulando.", "Nobody wants to talk to you. The rumour cools, but it will keep circulating.", "Niemand will mit dir reden. Das Gerücht verebbt, kursiert aber weiter.")}},
		{"t": T3("Dejarlo correr", "Let it go", "Es auf sich beruhen lassen"), "none": 1}]}
