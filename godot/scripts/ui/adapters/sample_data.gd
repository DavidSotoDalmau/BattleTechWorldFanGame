class_name SampleData
extends RefCounted
## Datos de ejemplo con los MISMOS campos que el S web, para ver y probar todas las pantallas sin los módulos de lógica.
## También sirve de generador de campaña del stub de EconomyAdapter.start_campaign.

static func new_campaign(pack: String, cname: String, custom: Dictionary = {}, era := "3025") -> Dictionary:
	WorldAdapter.load_data()
	var s := {"name": cname if cname != "" else "Los Lobos Grises", "era": int(era), "day": 0, "cb": 0, "rep": 40, "nid": 100, "techs": 2, "mechs": [], "warriors": [], "recruits": [], "contracts": [], "market": [], "active": null,
		"news": [], "log": [], "ds": "LEO", "js": null, "fleet": [], "sup": [], "aero": [], "wh": EconomyAdapter.new_warehouse(), "cityDay": -1, "roles": {}, "specials": []}
	s["loc"] = WorldAdapter.hub(s); s["sel"] = s["loc"]
	var keys: Array = []
	if custom.has("mechs"): keys = custom["mechs"]; s["cb"] = int(custom.get("cb", 0))
	elif pack == "career": s["cb"] = 120000
	else:
		var p: Dictionary = EconomyAdapter.PACKS.get(pack, EconomyAdapter.PACKS["bal"]); keys = p["mechs"]; s["cb"] = int(p["cb"])
	GameState.s = s
	for k in keys: s["mechs"].append(EconomyAdapter.mk_mech(k, false, s))
	var pc := EconomyAdapter.gen_warrior(s, true); pc["name"] = "Comandante Vega"; pc["g"] = 3; pc["p"] = 4; s["warriors"].append(pc)
	for i in maxi(0, keys.size() - 1): s["warriors"].append(EconomyAdapter.gen_warrior(s))
	var i := 0
	for m in s["mechs"]:
		if i < s["warriors"].size(): m["pilot"] = s["warriors"][i]["id"]
		i += 1
	if not s["mechs"].is_empty(): s["pcmech"] = s["mechs"][0]["id"]
	for j in 4: s["recruits"].append(EconomyAdapter.gen_warrior(s))
	s["mrb"] = {"rel": 40, "exp": WorldAdapter.exp_level(s), "rev": 0, "ok": 0, "bad": 0}
	s["contracts"] = EconomyAdapter.gen_contracts(s)
	s["market"] = EconomyAdapter.gen_market(s)
	GameState.jlog("%s · %s" % [WorldAdapter.date_str(s), UIK.T("Fundas la compañía «%s» en %s." % [s["name"], WorldAdapter.sys_name(s["loc"])], "You found the company \"%s\" on %s." % [s["name"], WorldAdapter.sys_name(s["loc"])], "Du gründest die Kompanie „%s“ auf %s." % [s["name"], WorldAdapter.sys_name(s["loc"])])])
	return s

## Estado rico para pruebas y capturas: partida avanzada con daños, contrato activo, noticias, flota, etc.
static func make_state(seed_v := 11, era := "3050") -> Dictionary:
	Rng.seed_with(seed_v)
	var s := new_campaign("bal", "Los Lobos Grises", {}, era)
	s["day"] = 395; s["cb"] = 4820000; s["rep"] = 63; s["techs"] = 3
	s["mrb"] = {"rel": 55, "exp": 1, "rev": 300, "ok": 6, "bad": 1}
	for k in ["ZEU6S", "AWS8Q", "GRF1N"]:
		if GameData.mechs.has(k): s["mechs"].append(EconomyAdapter.mk_mech(k, true, s))
	for j in 3: s["warriors"].append(EconomyAdapter.gen_warrior(s))
	for m in s["mechs"]:
		if m.get("pilot") == null and not s["warriors"].is_empty():
			var used: Array = s["mechs"].map(func(x): return x.get("pilot"))
			for w in s["warriors"]:
				if not (w["id"] in used): m["pilot"] = w["id"]; break
	for m in s["mechs"].slice(0, 2):
		m["st"]["ar"]["CT"] = int(m["st"]["ar"]["CT"] * 0.4); m["st"]["ar"]["LA"] = 0; m["st"]["is"]["LA"] = maxi(1, int(m["st"]["is"]["LA"]) - 3)
	s["mechs"][2]["st"]["gone"]["RA"] = true
	s["ds"] = "UNI"; s["fleet"] = ["LEO"]
	s["sup"] = [{"id": 900, "kind": "veh", "key": "Manticore", "name": "Manticore"}, {"id": 901, "kind": "inf", "key": "Foot", "name": "Infantería de asalto"}]
	s["aero"] = [{"id": 910, "key": "SL-17", "name": "Shilone SL-17"}]
	s["wh"] = EconomyAdapter.new_warehouse()
	s["wh"]["hulks"].append({"id": 950, "key": "WSP1A", "st": RulesAdapter.fresh_state("WSP1A")}); s["wh"]["arm"] = 240; s["wh"]["isp"] = 40; s["wh"]["wep"] = {"ML": 3}
	s["contracts"] = EconomyAdapter.gen_contracts(s)
	s["active"] = s["contracts"][0]["id"]; s["contracts"][0]["bond"] = 120000; s["contracts"][0]["due"] = int(s["day"]) + 60
	s["news"] = [{"t": "Escalada en el frente", "b": "Se informa de combates en varios sistemas de la frontera."}]
	s["log"] = []
	for i in 12: GameState.s = s; GameState.jlog("%d/%d/3051 · %s" % [1 + i, 1 + i % 3, ["Reparas un mech.", "Contratas a un técnico.", "Llegas a Outreach.", "Aceptas un contrato.", "Misión completada: +320.000 C."][i % 5]])
	GameState.s = s
	return s
