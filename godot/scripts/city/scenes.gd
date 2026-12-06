class_name Scenes
extends RefCounted
## Escenas de rol (mercado, taberna, clínica...), intérprete de efectos y tiradas. Las escenas son DATOS (data/city_scenes.json):
## {id,t,tx,o:[{t,sk,d,none,ok:{tx,cb,rep,xp,w,heal,skill,recruit,rumor,patch,item,job,story,fame,solpts},ko:{...}}]}.
## Traducción de 29-mw-fichas.js (SCENES, bestActor, startScene, applyFx, sceneRoll, flujo de scopt/scedge/sccont).
## Estado de la escena en curso: `Scenes.sc` (equivale a SC): {sc, actor (id), pend:{o,ev}|null, used}.

static var sc: Variant = null
static var pending_story: String = ""   ## id de historia que arrancará al cerrar la escena (window.__stGo)

const LOCS := ["H", "CT", "LT", "RT", "LA", "RA", "LL", "RL"]

static func D() -> Dictionary: return CityDeps.jload("scenes")
static func st() -> Dictionary: return GameState.s

# ---------- textos ----------
static func lt(v: Variant) -> String:
	## LT(): cadena o {es,en,de} según el idioma activo (las cadenas planas se traducen por tabla española)
	if v is Dictionary:
		var d: Dictionary = v
		return str(d.get(I18n.lang, d.get("es", "")))
	if v == null: return ""
	return I18n.tr_es(str(v))

static func deep_lt(v: Variant, key: String = "") -> Variant:
	## copia profunda resolviendo los {es,en,de} al idioma actual y traduciendo los textos planos de t/tx
	if v is Dictionary:
		var d: Dictionary = v
		if d.has("es") and d.has("en"): return lt(d)
		var o := {}
		for k in d: o[k] = deep_lt(d[k], k)
		return o
	if v is Array:
		var a := []
		for x in v: a.append(deep_lt(x, key))
		return a
	if v is String and (key == "t" or key == "tx"): return I18n.tr_es(v)
	return v

# ---------- escenas ----------
static func scenes() -> Array: return D()["SCENES"]
static func csc() -> Dictionary: return D()["CSC"]

static func find(id: String) -> Variant:
	for x in scenes():
		if x["id"] == id: return x
	return null

static func scene_ok(s: Dictionary) -> bool:
	var S := st()
	match str(s.get("cond", "")):
		"": return true
		"wounded":
			for w in S.get("warriors", []):
				if int(w.get("w", 0)) > 0: return true
			return false
		"hub": return S.get("loc") == CityDeps.hub()
		"solaris": return S.get("loc") == "solaris"
		"refugees":
			var k := CityDeps.dkey()
			return k >= 305003 or (CityDeps.sysk().size() > 0 and CityDeps.truthy(CityDeps.war_of(str(S.get("loc")), k)))
	return true

static func pick_scene() -> Variant:
	var L: Array = []
	for x in scenes():
		if scene_ok(x): L.append(x)
	var r: Variant = Rng.pick(L)
	return deep_lt(r) if r != null else null

static func best_actor(s: Dictionary) -> Variant:
	var best: Variant = null
	var bp := -1.0
	for w in st().get("warriors", []):
		var o := 0.0
		for x in s["o"]:
			if CityDeps.truthy(x.get("none")): continue
			o = maxf(o, float(Fichas.rpg_check(w, x["sk"], int(x.get("d", 0)))["p"]))
		if best == null or o > bp:
			best = w; bp = o
	return best["id"] if best != null else null

static func start_scene(s: Variant) -> bool:
	if s == null or st().get("warriors", []).is_empty(): return false
	sc = {"sc": s, "actor": best_actor(s), "pend": null, "used": false}
	return true

static func clear() -> void:
	sc = null

static func actor() -> Dictionary:
	var a: Variant = Fichas.warrior_by_id(sc["actor"]) if sc != null else null
	if a == null: a = st()["warriors"][0]
	if sc != null: sc["actor"] = a["id"]
	return a

static func set_actor(id: Variant) -> void:
	if sc != null: sc["actor"] = id

static func option_info(o: Dictionary) -> Dictionary:
	## Datos de una opción para el actor actual: {t, none, skill, need, p, parts}
	if CityDeps.truthy(o.get("none")): return {"t": o["t"], "none": true}
	var a := actor()
	var c := Fichas.rpg_check(a, o["sk"], int(o.get("d", 0)))
	return {"t": o["t"], "none": false, "sk": o["sk"], "skill": Fichas.SKL()[o["sk"]][0], "need": c["need"], "p": c["p"], "parts": c["parts"]}

static func view() -> Dictionary:
	## Estado de la escena para la UI (equivale a sceneModal)
	if sc == null: return {}
	var s: Dictionary = sc["sc"]
	var a := actor()
	var v := {"title": s["t"], "text": s.get("tx", ""), "art": s.get("art", ""), "actor": a["id"], "actor_name": a["name"], "loc": CityDeps.sys_name(str(st().get("loc"))), "id": s.get("id", "")}
	if sc["pend"] != null:
		var pd: Dictionary = sc["pend"]
		var ev: Dictionary = pd["ev"]
		var edge: int = Fichas.edge_max(a) if a.get("edge") == null else int(a["edge"])
		v["pend"] = {"ev": ev, "text": ("" if CityDeps.truthy(pd["o"].get("none")) else str((pd["o"]["ok"] if ev["ok"] else pd["o"]["ko"]).get("tx", ""))),
			"can_edge": (not ev["ok"]) and (not sc["used"]) and edge > 0, "edge": edge}
	else:
		var opts: Array = []
		for i in (s["o"] as Array).size():
			var info := option_info(s["o"][i])
			info["i"] = i
			opts.append(info)
		v["options"] = opts
	return v

static func roll_option(o: Dictionary) -> void:
	var a := actor()
	var c := Fichas.rpg_check(a, o["sk"], int(o.get("d", 0)))
	sc["pend"] = {"o": o, "ev": Fichas.rpg_roll(a, c)}

static func choose(i: int) -> Dictionary:
	## ACT.scopt. Devuelve {done:true} si la opción es «no hacer nada» (la escena termina sin efectos; la UI vuelve a la ciudad
	## con CityLogic.city_back()), o {done:false} tras tirar los dados (leer `view()["pend"]`).
	if sc == null: return {"done": true}
	var o: Dictionary = sc["sc"]["o"][i]
	if CityDeps.truthy(o.get("none")):
		sc = null
		return {"done": true}
	roll_option(o)
	return {"done": false}

static func spend_edge() -> bool:
	## ACT.scedge: gasta un punto de Suerte y repite la tirada
	if sc == null or sc["pend"] == null: return false
	var a := actor()
	if a.get("edge") == null: a["edge"] = Fichas.edge_max(a)
	if int(a["edge"]) <= 0: return false
	a["edge"] = int(a["edge"]) - 1
	sc["used"] = true
	roll_option(sc["pend"]["o"])
	return true

static func finish() -> Array:
	## ACT.sccont: aplica los efectos del resultado y cierra la escena. Devuelve las líneas del informe.
	if sc == null or sc["pend"] == null: return []
	var a := actor()
	var pd: Dictionary = sc["pend"]
	var fx: Dictionary = pd["o"]["ok"] if pd["ev"]["ok"] else pd["o"]["ko"]
	var L := apply_fx(fx, a)
	sc = null
	return L

static func take_pending_story() -> String:
	var id := pending_story
	pending_story = ""
	return id

# ---------- intérprete de efectos ----------
static func _nz(fx: Dictionary, k: String) -> bool:
	return CityDeps.truthy(fx.get(k))

static func apply_fx(fx: Variant, a: Dictionary) -> Array:
	var L: Array = []
	if fx == null or not (fx is Dictionary): return L
	var S := st()
	var f: Dictionary = fx
	if _nz(f, "tx"): L.append(lt(f["tx"]))
	if _nz(f, "cb"):
		S["cb"] = S["cb"] + f["cb"]
		L.append("%s %s C." % ["Ganas" if f["cb"] > 0 else "Pierdes", U.fmt(absf(float(f["cb"])))])
	if _nz(f, "rep"):
		S["rep"] = clampi(int(S["rep"]) + int(f["rep"]), 0, 100)
		L.append("Reputación %s%d." % ["+" if f["rep"] > 0 else "", int(f["rep"])])
	if _nz(f, "xp"):
		for w in S["warriors"]: w["xp"] = int(w.get("xp", 0)) + CityDeps.jround(float(f["xp"]) / (1.0 if w["id"] == a["id"] else 2.0))
		L.append("%s gana %d XP (el resto, la mitad)." % [a["name"], int(f["xp"])])
	if _nz(f, "w"):
		a["w"] = mini(5, int(a["w"]) + int(f["w"]))
		L.append("%s sufre %d herida(s)." % [a["name"], int(f["w"])])
	if _nz(f, "heal"):
		var t: Variant = null
		for w in S["warriors"]:
			if int(w["w"]) > 0 and (t == null or int(w["w"]) > int(t["w"])): t = w
		if t != null:
			t["w"] = int(t["w"]) - 1
			L.append("%s se recupera de una herida." % t["name"])
	if _nz(f, "skill"):
		var k: String = Rng.pick(Fichas.skeys())
		if not a.has("sk") or a["sk"] == null: a["sk"] = {}
		a["sk"][k] = mini(7, int(a["sk"].get(k, 0)) + 1)
		L.append("%s mejora: %s." % [a["name"], Fichas.SKL()[k][0]])
	if _nz(f, "recruit"):
		var r := Fichas.mk_warrior()
		r["disc"] = 1
		if not S.has("recruits"): S["recruits"] = []
		S["recruits"].append(r)
		L.append("%s se ofrece a unirse (oferta en Personal)." % r["name"])
	if _nz(f, "rumor") and not (S.get("contracts", []) as Array).is_empty():
		var c: Dictionary = Rng.pick(S["contracts"])
		c["est"] = CityDeps.jround(float(c["est"]) * 1.3 / 1000.0) * 1000
		c["rumor"] = 1
		L.append("La oferta de %s en %s paga ahora un 30 %% más." % [c["emp"], CityDeps.sys_name(str(c["sys"]))])
	if _nz(f, "patch"):
		var lp := CityDeps.loot_parts()
		CityDeps.wh_add(lp)
		for t in CityDeps.parts_lines(lp): L.append(t)
		var ms: Array = []
		for m in S.get("mechs", []):
			if m.get("sys") == S.get("loc") and int(CityDeps.repair_quote(m).get("work", 0)) > 0: ms.append(m)
		if not ms.is_empty():
			var m: Dictionary = Rng.pick(ms)
			var fr := CityDeps.fresh_state(m["key"])
			var mst: Dictionary = m["st"]
			for l in LOCS:
				var mx: int = int(fr["ar"].get(l, 0))
				var cur: int = int(mst["ar"].get(l, 0))
				var gone: bool = CityDeps.truthy(mst.get("gone", {}).get(l))
				if not gone: mst["ar"][l] = cur + int(ceilf((mx - cur) * 0.4))
				if fr["ar"].has(l + "r"):
					var mr: int = int(fr["ar"][l + "r"])
					if not gone: mst["ar"][l + "r"] = int(mst["ar"].get(l + "r", 0)) + int(ceilf((mr - int(mst["ar"].get(l + "r", 0))) * 0.4))
			L.append("Reparas parte del blindaje de %s." % CityDeps.mech_name(m))
	if _nz(f, "item"):
		var line := give_item()
		if line != "": L.append(line)
	if _nz(f, "job"):
		var ks: Array = ["inf", "sab", "def", "bnt", "crg", "hos"] if not (f["job"] is String) else [f["job"]]
		var jb := LocalJobs.job_make(Rng.pick(ks), mini(3, 1 + Rng.rnd(3)), 1.2, "Contacto anónimo")
		LocalJobs.jobs_ensure()
		S["jobs"]["list"].append(jb)
		L.append("Te ofrecen un trabajo: %s (míralo en Trabajos locales)." % LocalJobs.JK()[jb["k"]]["n"])
	CityDeps.mrb_sync()
	# extensiones de otros ficheros web (41-historias, 43-solaris): se aplican tras el efecto base, en este orden
	if _nz(f, "story"):
		var sid := str(f["story"])
		if Stories.st_ok_id(sid) and Stories.st_g()["cur"] == null:
			pending_story = sid
			L.append(I18n.tx("Sigues la pista…", "You follow the lead…", "Du folgst der Spur…"))
	Solaris.on_fx(f, L)
	return L

static func give_item() -> String:
	var pool: Array = []
	var FW: Dictionary = LocalJobs.FW(); var FA: Dictionary = LocalJobs.FA()
	for x in FW:
		if int(FW[x].get("c", 0)) > 0: pool.append(["w", x])
	for x in FA:
		if int(FA[x].get("c", 0)) > 0: pool.append(["a", x])
	var p: Array = Rng.pick(pool)
	var S := st()
	if not S.has("inv") or S["inv"] == null: S["inv"] = {}
	S["inv"][p[1]] = int(S["inv"].get(p[1], 0)) + 1
	return "Consigues: %s (a la Armería)." % (FW if p[0] == "w" else FA)[p[1]]["n"]
