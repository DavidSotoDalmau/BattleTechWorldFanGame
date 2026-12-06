class_name Fichas
extends RefCounted
## Fichas de MechWarrior: atributos, habilidades, tiradas, rasgos, caminos de vida, entrenamiento, negociación, contratación y
## creación del comandante. Traducción de src/js/ui/29-mw-fichas.js (+ las funciones rpg* de core/14 que necesita).
## Lógica sin UI. Los textos que devuelve (lines/msg) van en español salvo los trilingües, como en la web.

const ROLES := [["cmd", "Comandante", "ldr"], ["neg", "Negociador", "neg"], ["med", "Médico", "med"], ["nav", "Navegante", "spc"], ["tec", "Jefe técnico", "tec"]]
const STAGES_ORDER := ["aff", "ec", "lc", "he", "rl"]

static func D() -> Dictionary: return CityDeps.jload("fichas")
static func SKL() -> Dictionary: return D()["SKL"]
static func TRAITS() -> Dictionary: return D()["TRAITS"]
static func ATTR() -> Array: return D()["ATTR"]
static func skeys() -> Array:
	var o: Array = []
	for k in SKL().keys():
		if k != "gun" and k != "pil": o.append(k)
	return o

static func st() -> Dictionary: return GameState.s

# ---------- atributos y tiradas ----------
static func attr_cost(v: int, a: String) -> int:
	return CityDeps.jround(15.0 * (v - 3) * (1.5 if a == "EDG" else 1.0))

static func edge_max(w: Dictionary) -> int:
	return int(ceilf(float(w["at"]["EDG"]) / 3.0))

static func skill_level(w: Dictionary, k: String) -> int:
	if k == "gun": return clampi(7 - int(w["g"]), 0, 7)
	if k == "pil": return clampi(8 - int(w["p"]), 0, 7)
	var sk: Variant = w.get("sk")
	return int(sk.get(k, 0)) if sk is Dictionary else 0

static func attr_bonus(w: Dictionary, a: String) -> int:
	var at: Variant = w.get("at")
	var v: float = 5.0
	if at is Dictionary and CityDeps.truthy(at.get(a)): v = float(at[a])
	return int(floorf((v - 5.0) / 2.0))

static func trait_mod(w: Dictionary, k: String) -> int:
	var t := 0
	var T := TRAITS()
	for id in w.get("tr", []):
		if T.has(id): t += int(T[id]["mod"].get(k, 0))
	return t

static func rpg_check(w: Dictionary, sk: String, diff: int = 0) -> Dictionary:
	var a: String = SKL()[sk][1]
	var L := skill_level(w, sk)
	var ab := attr_bonus(w, a)
	var tm := trait_mod(w, sk)
	var m := L + ab + tm
	var tn := 8 + diff
	var need := clampi(tn - m, 2, 13)
	var parts := "nivel %d" % L
	if ab != 0: parts += ", %s%d %s" % ["+" if ab > 0 else "", ab, a]
	if tm != 0: parts += ", rasgos %s%d" % ["+" if tm > 0 else "", tm]
	return {"sk": sk, "tn": tn, "mod": m, "need": need, "p": U.p2(need), "parts": parts}

static func rpg_roll(w: Dictionary, c: Dictionary) -> Dictionary:
	var roll := Rng.r2()
	var dice: Array = Rng.last_dice.duplicate()
	return {"k": "rpg", "n": w["name"], "skill": SKL()[c["sk"]][0], "tn": c["tn"], "mod": c["mod"], "need": c["need"], "dice": dice, "roll": roll, "ok": roll >= int(c["need"])}

# ---------- caminos de vida ----------
static func rpg_blank() -> Dictionary:
	return {"at": {"BOD": 5, "DEX": 5, "RFL": 5, "INT": 5, "WIL": 5, "CHA": 5, "EDG": 6}, "sk": {}, "tr": [], "life": []}

static func rpg_path(c: Dictionary, path: Dictionary, label: String) -> void:
	for k in path.get("at", {}): c["at"][k] = clampi(int(c["at"][k]) + int(path["at"][k]), 2, 10)
	for k in path.get("sk", {}): c["sk"][k] = int(c["sk"].get(k, 0)) + int(path["sk"][k])
	if path.has("tr") and not (c["tr"] as Array).has(path["tr"]): c["tr"].append(path["tr"])
	c["life"].append(label + ": " + str(path["n"]))

static func rpg_event(c: Dictionary, roll: int, sk_key: String) -> void:
	var e: Dictionary = D()["EVT"][str(roll)]
	for k in e.get("at", {}): c["at"][k] = clampi(int(c["at"][k]) + int(e["at"][k]), 2, 10)
	if e.has("tr") and not (c["tr"] as Array).has(e["tr"]): c["tr"].append(e["tr"])
	if e.has("sk"): c["sk"][sk_key] = int(c["sk"].get(sk_key, 0)) + 1
	c["life"].append("Suceso (%d): %s%s" % [roll, e["t"], (" (+1 %s)" % SKL()[sk_key][0]) if e.has("sk") else ""])

static func rpg_derive(c: Dictionary, npc: bool) -> Dictionary:
	var gl := mini(5, int(c["sk"].get("gun", 0)))
	var pl := mini(5, int(c["sk"].get("pil", 0)))
	c["sk"].erase("gun"); c["sk"].erase("pil")
	c["g"] = clampi(7 - gl, 3 if npc else 2, 6)
	c["p"] = clampi(8 - pl, 4 if npc else 3, 6)
	c["xp"] = 0; c["w"] = 0; c["k"] = 0; c["m"] = 0
	c["edge"] = edge_max(c)
	return c

static func rpg_gen(npc: bool = true) -> Dictionary:
	var c := rpg_blank()
	var stages: Array = D()["STAGES"]
	for stg in stages:
		var key: String = stg[0]
		var path: Dictionary = Rng.pick(D()["PATHS"][key])
		rpg_path(c, path, stg[1])
		var roll := Rng.r2()
		rpg_event(c, roll, Rng.pick(skeys()))
	c["name"] = str(Rng.pick(D()["FIRST"])) + " " + str(Rng.pick(D()["LAST"]))
	c["id"] = CityDeps.new_id()
	return rpg_derive(c, npc)

static func mk_warrior() -> Dictionary:
	return rpg_gen(true)

static func recruit_cost(w: Dictionary) -> int:
	var sum := 0
	for k in w.get("sk", {}): sum += int(w["sk"][k])
	return CityDeps.jround((8000.0 * (12 - int(w["g"]) - int(w["p"])) + 10000.0 + 1500.0 * sum) * (0.6 if CityDeps.truthy(w.get("disc")) else 1.0))

# ---------- compañía: protagonista y funciones ----------
static func pc_w() -> Variant:
	for w in st().get("warriors", []):
		if CityDeps.truthy(w.get("pc")): return w
	return null

static func pc_mech() -> Variant:
	var w: Variant = pc_w()
	if w == null: return null
	for m in st().get("mechs", []):
		if m.get("pilot") == w["id"]: return m
	return null

static func role_w(r: String) -> Variant:
	var roles: Dictionary = st().get("roles", {})
	for w in st().get("warriors", []):
		if roles.get(r) != null and w["id"] == roles[r]: return w
	return null

static func warrior_by_id(id: Variant) -> Variant:
	for w in st().get("warriors", []):
		if w["id"] == id: return w
	return null

static func auto_roles(force: bool, cmd_id: Variant = null) -> void:
	if CityDeps.has_impl("auto_roles"):
		CityDeps.impl["auto_roles"].call(force, cmd_id)
		return
	var S := st()
	if not S.has("roles"): S["roles"] = {}
	for r in ROLES:
		var cur: Variant = warrior_by_id(S["roles"].get(r[0]))
		if cur != null and not force: continue
		if r[0] == "cmd" and (S.get("pcId") != null or cmd_id != null):
			S["roles"][r[0]] = S["pcId"] if S.get("pcId") != null else cmd_id
			continue
		var best: Variant = null; var bl := -99
		for w in S["warriors"]:
			var l := skill_level(w, r[2]) + attr_bonus(w, SKL()[r[2]][1])
			if best == null or l > bl: best = w; bl = l
		S["roles"][r[0]] = best["id"] if best != null else null

# ---------- ficha: datos para la UI ----------
static func skill_cost(w: Dictionary, k: String) -> int:
	var xpc: Dictionary = D()["XPC"]
	if k == "gun": return int(xpc[str(int(w["g"]) - 1)]) if int(w["g"]) > 0 else 0
	if k == "pil": return int(xpc[str(int(w["p"]) - 1)]) if int(w["p"]) > 0 else 0
	var l := skill_level(w, k)
	return 10 * (l + 1) if l < 7 else 0

static func sheet_data(w: Dictionary, recruit: bool = false) -> Dictionary:
	var xp := int(w.get("xp", 0))
	var attrs: Array = []
	for pair in ATTR():
		var a: String = pair[0]
		var v := int(w["at"][a])
		var c := attr_cost(v, a)
		attrs.append({"a": a, "name": pair[1], "v": v, "cost": c, "max": v >= 9, "can": (not recruit) and v < 9 and xp >= c})
	var skills: Array = []
	for k in SKL():
		var l := skill_level(w, k)
		var c := skill_cost(w, k)
		skills.append({"k": k, "name": SKL()[k][0], "attr": SKL()[k][1], "level": l, "cost": c, "max": c == 0, "can": (not recruit) and c > 0 and xp >= c})
	var traits: Array = []
	for t in w.get("tr", []): traits.append({"id": t, "n": TRAITS()[t]["n"], "d": TRAITS()[t]["d"]})
	var edge: int = edge_max(w) if w.get("edge") == null else int(w["edge"])
	return {"attrs": attrs, "skills": skills, "traits": traits, "life": w.get("life", []), "edge": edge, "edge_max": edge_max(w), "pc": CityDeps.truthy(w.get("pc")), "g": w["g"], "p": w["p"], "w": w.get("w", 0), "xp": xp, "name": w["name"], "call": w.get("call", "")}

static func train_skill(w: Dictionary, k: String) -> bool:
	if k == "gun":
		if int(w["g"]) <= 0: return false
		var c := skill_cost(w, "gun")
		if int(w["xp"]) < c: return false
		w["xp"] = int(w["xp"]) - c; w["g"] = int(w["g"]) - 1
		return true
	if k == "pil":
		if int(w["p"]) <= 0: return false
		var c := skill_cost(w, "pil")
		if int(w["xp"]) < c: return false
		w["xp"] = int(w["xp"]) - c; w["p"] = int(w["p"]) - 1
		return true
	var l := skill_level(w, k)
	var c := 10 * (l + 1)
	if l >= 7 or int(w["xp"]) < c: return false
	w["xp"] = int(w["xp"]) - c
	if not w.has("sk") or w["sk"] == null: w["sk"] = {}
	w["sk"][k] = l + 1
	return true

static func train_attr(w: Dictionary, a: String) -> bool:
	var v := int(w["at"][a])
	var c := attr_cost(v, a)
	if v >= 9 or int(w["xp"]) < c: return false
	w["xp"] = int(w["xp"]) - c
	w["at"][a] = v + 1
	return true

static func set_role(r: String, id: Variant) -> Dictionary:
	if r == "cmd": return {"ok": false, "msg": "El comandante eres tú: el protagonista no se puede relevar."}
	var S := st()
	if not S.has("roles"): S["roles"] = {}
	S["roles"][r] = id
	return {"ok": true}

static func hire(id: Variant) -> Dictionary:
	var S := st()
	var w: Variant = null
	for x in S.get("recruits", []):
		if x["id"] == id: w = x
	if w == null: return {"ok": false, "msg": ""}
	var c := recruit_cost(w)
	if c > float(S["cb"]): return {"ok": false, "msg": "Fondos insuficientes."}
	S["cb"] = S["cb"] - c
	w.erase("disc")
	S["warriors"].append(w)
	S["recruits"].erase(w)
	auto_roles(false)
	GameState.jlog("Contratas a %s." % w["name"])
	return {"ok": true, "msg": "", "cost": c}

# ---------- negociación de contratos ----------
static func negotiate(c: Dictionary) -> Dictionary:
	var a: Variant = role_w("neg")
	if a == null:
		var ws: Array = st().get("warriors", [])
		if ws.is_empty(): return {}
		a = ws[0]
	var ck := rpg_check(a, "neg", int(c.get("df", 0)))
	var ev := rpg_roll(a, ck)
	c["neg"] = true
	var tx := ""
	if ev["ok"]:
		var k := Rng.rnd(3)
		if k == 0:
			c["est"] = CityDeps.jround(float(c["est"]) * 1.1 / 1000.0) * 1000
			tx = "Consigues un 10 %% más de pago (%s C por misión)." % U.fmt(c["est"])
		elif k == 1:
			c["salv"] = mini(90, int(c["salv"]) + 15)
			tx = "Consigues más derechos de salvamento (%d %%)." % int(c["salv"])
		else:
			c["trans"] = mini(100, int(c["trans"]) + 50)
			tx = "El empleador paga más transporte (%d %%)." % int(c["trans"])
	else:
		c["est"] = CityDeps.jround(float(c["est"]) * 0.95 / 1000.0) * 1000
		tx = "El empleador se ofende y recorta el pago un 5 %% (%s C por misión)." % U.fmt(c["est"])
	return {"ev": ev, "tx": tx, "actor": a}

# ---------- creación del comandante (caminos de vida) ----------
static func cc_new(pk: Variant = null, name: String = "", custom: Variant = null, era: String = "3025", career: bool = false) -> Dictionary:
	return {"pk": pk, "name": name, "custom": custom, "era": era, "nm": "Cadete" if career else "Comandante", "call": "",
		"paths": {"aff": 0, "ec": 0, "lc": 0, "he": 0, "rl": 0}, "ev": {},
		"add": {"BOD": 0, "DEX": 0, "RFL": 0, "INT": 0, "WIL": 0, "CHA": 0, "EDG": 0}, "career": 1 if career else 0}

static func cc_char(ccp: Dictionary) -> Dictionary:
	var c := rpg_blank()
	for stg in D()["STAGES"]:
		var key: String = stg[0]
		rpg_path(c, D()["PATHS"][key][int(ccp["paths"][key])], stg[1])
		var e: Variant = ccp["ev"].get(key)
		if e != null: rpg_event(c, int(e["roll"]), e["sk"])
	for a in ccp["add"]: c["at"][a] = clampi(int(c["at"][a]) + int(ccp["add"][a]), 2, 10)
	c["name"] = ccp["nm"]
	c["call"] = str(ccp.get("call", "")).strip_edges()
	return rpg_derive(c, false)

static func cc_set_path(ccp: Dictionary, stage: String, i: int) -> void:
	ccp["paths"][stage] = i
	ccp["ev"][stage] = null

static func cc_roll(ccp: Dictionary) -> void:
	for stg in D()["STAGES"]:
		var roll := Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		ccp["ev"][stg[0]] = {"roll": roll, "dice": dice, "sk": Rng.pick(skeys())}

static func cc_points_left(ccp: Dictionary) -> int:
	var used := 0
	for a in ccp["add"]: used += int(ccp["add"][a])
	return 6 - used

static func cc_add_attr(ccp: Dictionary, a: String, d: int) -> bool:
	if d > 0 and cc_points_left(ccp) <= 0: return false
	if d < 0 and int(ccp["add"][a]) <= 0: return false
	ccp["add"][a] = int(ccp["add"][a]) + d
	return true

static func cc_go(ccp: Dictionary) -> Dictionary:
	## Equivale a ACT.ccgo: en modo carrera devuelve las ofertas (Career.offers); si no, arranca la campaña (economy).
	var c := cc_char(ccp)
	if CityDeps.truthy(ccp.get("career")): return {"career": true, "ch": c, "offers": Career.offers()}
	var ok := CityDeps.start_campaign(ccp["pk"], ccp["name"], ccp["custom"], ccp["era"], c)
	return {"career": false, "ch": c, "started": ok}
