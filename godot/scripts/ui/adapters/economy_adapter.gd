class_name EconomyAdapter
extends RefCounted
## ADAPTADOR del módulo `economy` (mechwarriors/RPG, almacén, taller, apoyo, aerotech, contratos y mercado). STUB con fórmulas de
## src/js/core/14-mechwarrior-rpg.js; a enlazar con scripts/economy/ (docs/economy-api.md). Cada función devuelve {"ok": bool, "msg": String}
## cuando es una acción, para que la UI muestre un toast.

const XPC := {5: 30, 4: 60, 3: 120, 2: 240, 1: 480, 0: 960}
const REQ := [{"exp": 0, "rel": 0}, {"exp": 0, "rel": 30}, {"exp": 1, "rel": 50}, {"exp": 2, "rel": 70}]
const BONDP := {"A": 5, "B": 8, "C": 12, "D": 16, "F": 25}
const PACKS := {
	"bal": {"n": ["Lanza equilibrada", "Balanced lance", "Ausgewogene Lanze"], "d": ["Phoenix Hawk, Shadow Hawk, Wolverine y Wasp. 1.200.000 C.", "Phoenix Hawk, Shadow Hawk, Wolverine and Wasp. 1,200,000 C.", "Phoenix Hawk, Shadow Hawk, Wolverine und Wasp. 1.200.000 C."], "mechs": ["PXH1", "SHD2H", "WVR6R", "WSP1A"], "cb": 1200000},
	"lig": {"n": ["Lanza ligera y rápida", "Light and fast lance", "Leichte, schnelle Lanze"], "d": ["Jenner, Wasp, Stinger y Commando. 2.200.000 C.", "Jenner, Wasp, Stinger and Commando. 2,200,000 C.", "Jenner, Wasp, Stinger und Commando. 2.200.000 C."], "mechs": ["JR7D", "WSP1A", "STG3R", "COM2D"], "cb": 2200000},
	"pes": {"n": ["Lanza lenta y pesada", "Slow and heavy lance", "Langsame, schwere Lanze"], "d": ["Warhammer, Centurion, Hunchback y Locust. 600.000 C.", "Warhammer, Centurion, Hunchback and Locust. 600,000 C.", "Warhammer, Centurion, Hunchback und Locust. 600.000 C."], "mechs": ["WHM6R", "CN9A", "HBK4G", "LCT1V"], "cb": 600000},
}
const DIFF := [{"n": ["Fácil", "Easy", "Leicht"], "f": 0.7, "p": 0.8}, {"n": ["Normal", "Normal", "Normal"], "f": 0.95, "p": 1.0}, {"n": ["Difícil", "Hard", "Schwer"], "f": 1.2, "p": 1.35}, {"n": ["Brutal", "Brutal", "Brutal"], "f": 1.5, "p": 1.8}]
const MTYPES := [
	{"id": "raid", "n": ["Incursión", "Raid", "Überfall"], "d": ["Destruye o expulsa a todas las fuerzas enemigas.", "Destroy or drive off all enemy forces.", "Zerstöre oder vertreibe alle feindlichen Kräfte."]},
	{"id": "amb", "n": ["Emboscada", "Ambush", "Hinterhalt"], "d": ["El enemigo despliega cerca. Destruye o expulsa a todos.", "The enemy deploys close by. Destroy or drive them all off.", "Der Feind setzt in der Nähe ab. Vernichte oder vertreibe alle."]},
	{"id": "def", "n": ["Defensa de posición", "Hold the line", "Stellung halten"], "d": ["Resiste 8 turnos o elimina al enemigo.", "Survive 8 turns or eliminate the enemy.", "Halte 8 Runden durch oder vernichte den Feind."]},
]
const CALLSIGNS := ["Halcón", "Cuervo", "Zorro", "Lince", "Roca", "Viento", "Sombra", "Brasa", "Escarcha", "Tormenta", "Trueno", "Alba", "Pólvora", "Ceniza", "Cobre", "Nieve"]
const SURNAMES := ["Ortega", "Kell", "Brandt", "Okafor", "Nakamura", "Ferreira", "Volkov", "Mbeki", "Dalton", "Reyes", "Hartmann", "Singh", "Lindqvist", "Moreau"]

static func tn(a: Array) -> String:
	return I18n.tx(a[0], a[1], a[2])

static func ok(msg := "") -> Dictionary:
	return {"ok": true, "msg": msg}

static func fail(msg: String) -> Dictionary:
	return {"ok": false, "msg": msg}

static func new_id(s: Dictionary) -> int:
	s["nid"] = int(s.get("nid", 100)) + 1
	return int(s["nid"])

# ---------- mechs ----------
static func mk_mech(key: String, used := false, s: Dictionary = {}) -> Dictionary:
	if s.is_empty(): s = GameState.s
	var cmp: Variant = UILink.company()
	if cmp != null and s == GameState.s: return cmp.mk_mech(key, used)
	var st := RulesAdapter.fresh_state(key)
	if used:
		for l in RulesAdapter.LOCS:
			var f := 0.5 + Rng.r.randf() * 0.4
			st["ar"][l] = int(round(st["ar"][l] * f))
			if st["ar"].has(l + "r"): st["ar"][l + "r"] = int(round(st["ar"][l + "r"] * f))
	return {"id": new_id(s), "key": key, "st": st, "pilot": null, "sys": s.get("loc", "outreach")}

static func repair_quote(m: Dictionary) -> Dictionary:
	var wh: Variant = UILink.warehouse()
	if wh != null:
		var q: Variant = wh.repair_quote(m)
		if q is Dictionary: return q
	var d := RulesAdapter.mech_data(m["key"]); var fresh := RulesAdapter.fresh_state(m["key"])
	var lost := RulesAdapter.total_pips(fresh) - RulesAdapter.total_pips(m["st"])
	var cost := int(lost * float(d.get("c", 1000000)) / 3000.0)
	var days := int(ceil(lost / 40.0)) if lost > 0 else 0
	return {"work": lost, "cost": cost, "days": days, "saved": 0}

static func repair(ids: Array) -> Dictionary:
	var wh: Variant = UILink.warehouse()
	if wh != null: return wh.do_repair(ids)
	var s := GameState.s; var total := 0; var n := 0
	for m in s["mechs"]:
		if m["id"] in ids:
			var q := repair_quote(m)
			if q["work"] > 0: total += q["cost"]; n += 1
	if total > int(s["cb"]): return fail(UIK.T("Fondos insuficientes.", "Insufficient funds.", "Nicht genug Geld."))
	for m in s["mechs"]:
		if m["id"] in ids: m["st"] = RulesAdapter.fresh_state(m["key"])
	s["cb"] = int(s["cb"]) - total
	if n > 0: GameState.jlog("%s · %s" % [WorldAdapter.date_str(s), UIK.T("Reparas %d mech(s) por %s C." % [n, U.fmt(total)], "You repair %d mech(s) for %s C." % [n, U.fmt(total)], "Du reparierst %d Mech(s) für %s C." % [n, U.fmt(total)])])
	return ok(UIK.T("Reparación completada.", "Repairs done.", "Reparatur abgeschlossen."))

static func sell_value(m: Dictionary) -> int:
	var d := RulesAdapter.mech_data(m["key"])
	return int(float(d.get("c", 1000000)) * 0.5 * maxf(0.4, RulesAdapter.st_hp(m["st"], m["key"])))

static func sell_mech(id: int) -> Dictionary:
	var s := GameState.s
	for m in s["mechs"]:
		if m["id"] == id:
			if int(s.get("pcmech", -1)) == id: return fail(UIK.T("No puedes vender el mech de tu comandante.", "You can't sell your commander's mech.", "Du kannst den Mech deines Kommandanten nicht verkaufen."))
			var p := sell_value(m); s["cb"] = int(s["cb"]) + p; s["mechs"].erase(m)
			GameState.jlog("%s · %s" % [WorldAdapter.date_str(s), UIK.T("Vendes %s por %s C." % [RulesAdapter.mech_name(m), U.fmt(p)], "You sell %s for %s C." % [RulesAdapter.mech_name(m), U.fmt(p)], "Du verkaufst %s für %s C." % [RulesAdapter.mech_name(m), U.fmt(p)])])
			return ok()
	return fail("?")

static func buy_mech(index: int) -> Dictionary:
	var s := GameState.s; var mk: Array = s.get("market", [])
	if index < 0 or index >= mk.size(): return fail("?")
	var e: Dictionary = mk[index]
	if int(e["price"]) > int(s["cb"]): return fail(UIK.T("Fondos insuficientes.", "Insufficient funds.", "Nicht genug Geld."))
	e["m"]["sys"] = s["loc"]; s["cb"] = int(s["cb"]) - int(e["price"]); s["mechs"].append(e["m"]); mk.remove_at(index)
	GameState.jlog("%s · %s" % [WorldAdapter.date_str(s), UIK.T("Compras %s por %s C en %s." % [RulesAdapter.mech_name(e["m"]), U.fmt(e["price"]), WorldAdapter.sys_name(s["loc"])], "You buy %s for %s C at %s." % [RulesAdapter.mech_name(e["m"]), U.fmt(e["price"]), WorldAdapter.sys_name(s["loc"])], "Du kaufst %s für %s C auf %s." % [RulesAdapter.mech_name(e["m"]), U.fmt(e["price"]), WorldAdapter.sys_name(s["loc"])])])
	return ok()

static func gen_market(s: Dictionary = {}) -> Array:
	if s.is_empty(): s = GameState.s
	var cmp: Variant = UILink.company()
	if cmp != null and s == GameState.s:
		cmp.gen_market()          # rellena s.market y s.recruits
		return s.get("market", [])
	var keys: Array = GameData.mechs.keys(); var out: Array = []
	for i in 6:
		var k: String = Rng.pick(keys); var used := Rng.chance(0.6)
		var m := mk_mech(k, used, s); var d := RulesAdapter.mech_data(k)
		var price := int(float(d.get("c", 1000000)) * (0.55 + Rng.r.randf() * 0.3 if used else 1.0 + Rng.r.randf() * 0.2))
		out.append({"m": m, "price": price - price % 1000})
	return out

static func assign_pilot(mech_id: int, pilot_id: Variant) -> void:
	var s := GameState.s
	var m: Dictionary = {}; var other: Dictionary = {}
	for x in s["mechs"]:
		if x["id"] == mech_id: m = x
	if m.is_empty(): return
	var old: Variant = m.get("pilot")
	if pilot_id != null:
		for x in s["mechs"]:
			if x != m and x.get("pilot") == pilot_id: other = x
	if not other.is_empty(): other["pilot"] = old
	m["pilot"] = pilot_id

# ---------- personal ----------
static func gen_warrior(s: Dictionary = {}, pc := false) -> Dictionary:
	if s.is_empty(): s = GameState.s
	var cmp: Variant = UILink.company()
	if cmp != null and s == GameState.s:
		var w: Dictionary = cmp.mk_warrior()
		w["id"] = new_id(s)
		if pc: w["pc"] = true
		return w
	var g := 2 + Rng.rnd(4); var p := 3 + Rng.rnd(4)
	var sk := {}
	for k in ["Pilotaje", "Puntería", "Táctica", "Mecánica", "Medicina", "Liderazgo"]:
		if Rng.chance(0.5): sk[k] = 1 + Rng.rnd(4)
	return {"id": new_id(s), "name": "%s \"%s\" %s" % [Rng.pick(["Ana", "Marcus", "Ilse", "Tomás", "Yuki", "Dmitri", "Aisha", "Lars", "Carla", "Ravi"]), Rng.pick(CALLSIGNS), Rng.pick(SURNAMES)], "g": g, "p": p, "xp": Rng.rnd(120), "w": 0, "pc": pc, "sk": sk}

static func hire_cost(w: Dictionary) -> int:
	var cmp: Variant = UILink.company()
	if cmp != null: return int(cmp.recruit_cost(w))
	return 8000 * (12 - int(w["g"]) - int(w["p"])) + 10000

static func hire(id: int) -> Dictionary:
	var s := GameState.s
	for w in s.get("recruits", []):
		if w["id"] == id:
			var c := hire_cost(w)
			if c > int(s["cb"]): return fail(UIK.T("Fondos insuficientes.", "Insufficient funds.", "Nicht genug Geld."))
			s["cb"] = int(s["cb"]) - c; s["warriors"].append(w); s["recruits"].erase(w)
			GameState.jlog("%s · %s" % [WorldAdapter.date_str(s), UIK.T("Contratas a %s." % w["name"], "You hire %s." % w["name"], "Du stellst %s ein." % w["name"])])
			return ok()
	return fail("?")

static func hire_tech() -> Dictionary:
	var s := GameState.s
	if int(s["cb"]) < 30000: return fail(UIK.T("Fondos insuficientes.", "Insufficient funds.", "Nicht genug Geld."))
	s["cb"] = int(s["cb"]) - 30000; s["techs"] = int(s.get("techs", 0)) + 1
	return ok()

static func train(id: int, skill: String) -> Dictionary:
	for w in GameState.s["warriors"]:
		if w["id"] == id:
			var lv := int(w[skill]) - 1; if lv < 0: return fail("max")
			var c: int = XPC[lv]
			if int(w["xp"]) < c: return fail(UIK.T("Experiencia insuficiente.", "Not enough experience.", "Nicht genug Erfahrung."))
			w["xp"] = int(w["xp"]) - c; w[skill] = lv
			return ok()
	return fail("?")

# ---------- contratos y Junta ----------
static func rel_letter(r: float) -> String:
	return WorldAdapter.rel_letter(r)

static func req_of(df: int) -> Dictionary:
	return REQ[clampi(df, 0, 3)]

static func req_ok(c: Dictionary, s: Dictionary = {}) -> String:
	if s.is_empty(): s = GameState.s
	var u: Variant = UILink.world()
	if u != null and s == GameState.s: return str(u.req_ok(c))
	if c.get("noreq", false): return ""
	var r := req_of(int(c["df"])); var m: Dictionary = s["mrb"]; var en := WorldAdapter.exp_names()
	if int(m["exp"]) < int(r["exp"]): return UIK.T("La Junta exige experiencia %s o superior" % en[r["exp"]], "The Board demands %s experience or better" % en[r["exp"]], "Das Gremium verlangt Erfahrung %s oder besser" % en[r["exp"]])
	if int(m["rel"]) < int(r["rel"]): return UIK.T("La Junta exige fiabilidad %s o mejor" % rel_letter(r["rel"]), "The Board demands reliability %s or better" % rel_letter(r["rel"]), "Das Gremium verlangt Zuverlässigkeit %s oder besser" % rel_letter(r["rel"]))
	return ""

static func bond_for(c: Dictionary, s: Dictionary = {}) -> int:
	if s.is_empty(): s = GameState.s
	var u: Variant = UILink.world()
	if u != null and s == GameState.s: return int(u.bond_for(c))
	if c.get("noreq", false): return 0
	return int(roundf(float(c["est"]) * c["types"].size() * BONDP[rel_letter(s["mrb"]["rel"])] / 100.0 / 1000.0)) * 1000

static func due_days(c: Dictionary, s: Dictionary = {}) -> int:
	if s.is_empty(): s = GameState.s
	var u: Variant = UILink.world()
	if u != null and s == GameState.s: return int(u.due_days(c))
	if c["sys"] == s["loc"]: return 30
	var P := WorldAdapter.plan_trip(s["loc"], c["sys"], [], s)
	return int(ceil(P["days"] * 2.0)) + 21 if not P.is_empty() else 90

static func gen_contracts(s: Dictionary = {}) -> Array:
	if s.is_empty(): s = GameState.s
	var ct: Variant = UILink.contracts()
	if ct != null and s == GameState.s:
		ct.gen_contracts()        # rellena s.contracts
		return s.get("contracts", [])
	WorldAdapter.load_data()
	var pool: Array = []
	for k in WorldAdapter.SYSK:
		if WorldAdapter.inhab(k, s) and WorldAdapter.EMPN.has(WorldAdapter.own(k, s)) and WorldAdapter.pop(k, s) >= 2e6: pool.append(k)
	var out: Array = []
	for i in 5:
		var sy: String = Rng.pick(pool); var df := Rng.rnd(4); var n := 1 + Rng.rnd(3); var types: Array = []
		for j in n: types.append(Rng.pick(MTYPES)["id"])
		out.append({"id": new_id(s), "emp": WorldAdapter.emp_of(WorldAdapter.own(sy, s)), "sys": sy, "df": df, "types": types, "est": (80 + Rng.rnd(220)) * 1000 * (1 + df), "salv": 30 + Rng.rnd(4) * 10, "trans": 50 + Rng.rnd(3) * 25, "done": 0, "due": int(s["day"]) + 60, "foe": "clan" if Rng.chance(0.08) and WorldAdapter.ei(s) == 1 else "", "neg": false})
	return out

static func new_offers() -> Dictionary:
	var u: Variant = UILink.world()
	if u != null: u.new_offers(); return ok(UIK.T("Nuevas ofertas disponibles.", "New offers available.", "Neue Angebote verfügbar."))
	var s := GameState.s
	s["contracts"] = gen_contracts(s)
	if s["loc"] != WorldAdapter.hub(s): s["day"] = int(s["day"]) + 3
	return ok(UIK.T("Nuevas ofertas disponibles.", "New offers available.", "Neue Angebote verfügbar."))

static func accept_contract(id: int) -> Dictionary:
	var uw: Variant = UILink.world()
	if uw != null: return uw.accept_contract(id)
	var s := GameState.s
	for c in s["contracts"]:
		if c["id"] == id:
			var why := req_ok(c)
			if why != "": return fail(why + ".")
			var bond := bond_for(c)
			if bond > int(s["cb"]): return fail(UIK.T("La Junta exige una fianza de %s C y no tienes fondos suficientes." % U.fmt(bond), "The Board requires a bond of %s C and you lack the funds." % U.fmt(bond), "Das Gremium verlangt eine Kaution von %s C und du hast nicht genug Geld." % U.fmt(bond)))
			if c["sys"] != s["loc"] and WorldAdapter.plan_trip(s["loc"], c["sys"], [], s).is_empty(): return fail(UIK.T("No hay ruta de salto hasta ese sistema.", "There is no jump route to that system.", "Keine Sprungroute zu diesem System."))
			s["cb"] = int(s["cb"]) - bond; c["bond"] = bond; s["active"] = c["id"]; c["due"] = int(s["day"]) + due_days(c)
			GameState.jlog("%s · %s" % [WorldAdapter.date_str(s), UIK.T("Aceptas un contrato de %s en %s." % [c["emp"], WorldAdapter.sys_name(c["sys"])], "You accept a contract from %s at %s." % [c["emp"], WorldAdapter.sys_name(c["sys"])], "Du nimmst einen Vertrag von %s auf %s an." % [c["emp"], WorldAdapter.sys_name(c["sys"])])])
			return ok()
	return fail("?")

static func cancel_contract() -> Dictionary:
	var uw: Variant = UILink.world()
	if uw != null: return uw.cancel_contract()
	var s := GameState.s
	for c in s["contracts"]:
		if c["id"] == s.get("active"):
			var back := int(int(c.get("bond", 0)) * 0.5) if int(c.get("done", 0)) == 0 else 0
			s["cb"] = int(s["cb"]) + back; s["contracts"].erase(c); s["active"] = null; s["rep"] = maxi(0, int(s["rep"]) - 5)
			s["mrb"]["bad"] = int(s["mrb"]["bad"]) + 1
			return ok(UIK.T("Contrato rescindido.", "Contract terminated.", "Vertrag aufgelöst."))
	return fail("?")

static func negotiate(id: int) -> Dictionary:
	for c in GameState.s["contracts"]:
		if c["id"] == id:
			if c.get("neg", false): return fail("?")
			c["neg"] = true
			if Rng.chance(0.55): c["est"] = int(c["est"] * 1.1); return ok(UIK.T("El cliente acepta mejorar el pago un 10 %.", "The client agrees to raise the pay by 10%.", "Der Auftraggeber erhöht die Bezahlung um 10 %."))
			return ok(UIK.T("El cliente no cede.", "The client won't budge.", "Der Auftraggeber bleibt hart."))
	return fail("?")

static func mrb_review() -> Dictionary:
	var uw: Variant = UILink.world()
	if uw != null: return uw.mrb_review()
	var s := GameState.s
	if s["loc"] != WorldAdapter.hub(s): return fail("?")
	if int(s["cb"]) < 20000: return fail(UIK.T("Fondos insuficientes.", "Insufficient funds.", "Nicht genug Geld."))
	s["cb"] = int(s["cb"]) - 20000
	var m: Dictionary = s["mrb"]; m["rel"] = s["rep"]; m["exp"] = WorldAdapter.exp_level(s); m["rev"] = s["day"]
	return ok(UIK.T("La Junta actualiza tu calificación.", "The Board updates your rating.", "Das Gremium aktualisiert deine Bewertung."))

# ---------- almacén y flota ----------
static func new_warehouse() -> Dictionary:
	return {"arm": 0, "isp": 0, "loc": 0, "ieq": 0, "wep": {}, "cmp": {}, "hulks": []}

## Resumen del almacén: {hulks, parts (tipos de piezas), value, used, cap}
static func warehouse(s: Dictionary = {}) -> Dictionary:
	if s.is_empty(): s = GameState.s
	var wh: Dictionary = s.get("wh", {})
	var parts := (1 if int(wh.get("arm", 0)) > 0 else 0) + (1 if int(wh.get("isp", 0)) > 0 else 0) + (1 if int(wh.get("loc", 0)) > 0 else 0) + (wh.get("wep", {}) as Dictionary).size() + (wh.get("cmp", {}) as Dictionary).size()
	var value := 0
	var w: Variant = UILink.warehouse()
	if w != null and s == GameState.s and wh.has("arm"): value = int(w.part_val(wh))
	return {"hulks": (wh.get("hulks", []) as Array).size(), "parts": parts, "value": value}

static func unit_counts(s: Dictionary = {}) -> Dictionary:
	if s.is_empty(): s = GameState.s
	var here := 0
	for m in s["mechs"]: if m.get("sys") == s["loc"]: here += 1
	var veh := 0; var inf := 0
	for x in s.get("sup", []):
		if x.get("kind") == "inf": inf += 1
		else: veh += 1
	return {"mechs": s["mechs"].size(), "here": here, "veh": veh, "inf": inf, "aero": s.get("aero", []).size(), "ships": 1 + s.get("fleet", []).size() + (1 if s.get("js") else 0), "hulks": warehouse(s)["hulks"]}

# ---------- nueva campaña ----------
static func start_campaign(pack: String, cname: String, custom: Dictionary = {}, era := "3025") -> void:
	var cmp: Variant = UILink.company()
	if cmp != null and pack != "career":
		var P: Variant = custom if not custom.is_empty() else null
		GameFlow.new_campaign(pack, cname, P, era)   # integración: start_campaign + migración + contratos completos
		return
	var s: Dictionary = SampleData.new_campaign(pack, cname, custom, era)
	GameState.s = s; GameState.battle = null
