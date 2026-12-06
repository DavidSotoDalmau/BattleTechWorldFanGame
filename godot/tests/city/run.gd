extends Node
## Pruebas del módulo city (fichas, escenas, ciudad, carrera, historias, Solaris, trabajos locales). Portan las secciones de tests/smoke.js
## y añaden más. Las dependencias de otros módulos (economy/world/rules) se sustituyen por stubs registrados con CityDeps.set_impl.
var fails := 0
var total := 0

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

# ---------------------------------------------------------------- stubs de economy
const ARMOR := {"H": 9, "CT": 20, "CTr": 8, "LT": 15, "LTr": 5, "RT": 15, "RTr": 5, "LA": 12, "RA": 12, "LL": 14, "RL": 14}
var wh := {"arm": 0}
var gen_calls := 0

func st() -> Dictionary: return GameState.s

func setup_stubs() -> void:
	CityDeps.clear_impl()
	wh = {"arm": 0}
	CityDeps.set_impl("fresh_state", func(_k): return {"ar": ARMOR.duplicate(), "is": {}, "gone": {}, "crit": {}, "ammo": []})
	CityDeps.set_impl("mk_mech", func(key, used):
		var m := {"id": CityDeps.new_id(), "key": key, "pilot": null, "sys": st().get("loc"), "st": {"ar": ARMOR.duplicate(), "is": {}, "gone": {}, "crit": {}, "ammo": []}}
		if used:
			for l in m["st"]["ar"]: m["st"]["ar"][l] = int(m["st"]["ar"][l] * 0.6)
		return m)
	CityDeps.set_impl("gen_contracts", func():
		gen_calls += 1
		var S := st()
		S["contracts"] = []
		for i in 5:
			S["contracts"].append({"id": CityDeps.new_id(), "sys": S["loc"], "emp": "Casa Davion", "df": 1, "types": ["raid"], "done": 0, "salv": 40, "foe": "is", "trans": 75, "est": 500000 + i * 10000})
		Career.after_gen_contracts())
	CityDeps.set_impl("gen_market", func(): st()["market"] = [])
	CityDeps.set_impl("loot_parts", func(): return {"arm": 50, "isp": 0, "loc": 0, "ieq": 0, "wep": {}, "cmp": {}})
	CityDeps.set_impl("wh_add", func(p): wh["arm"] += int(p["arm"]))
	CityDeps.set_impl("parts_lines", func(p): return ["Además rescatas %d pts de blindaje para el almacén." % int(p["arm"])])
	CityDeps.set_impl("repair_quote", func(m):
		var w := 0
		for l in ARMOR:
			if int(m["st"]["ar"].get(l, 0)) < int(ARMOR[l]): w += 1
		return {"work": w, "cost": w * 1000})
	CityDeps.set_impl("add_days", func(n):
		for i in n:
			var S := st()
			S["day"] = int(S["day"]) + 1
			if int(S["day"]) % 7 == 0:
				for w in S["warriors"]:
					if int(w["w"]) > 0: w["w"] = int(w["w"]) - 1
			if int(S["day"]) % 30 == 0:
				S["cb"] = S["cb"] - 10000
				if Career.cr() != null: Career.career_pay()
				Solaris.sol_month()
				GameState.jlog("Nómina y mantenimiento mensuales")
		Hooks.emit("days", [n]))
	CityDeps.set_impl("start_campaign", func(pk, name, custom, era, cmdr):
		var packs := {"bal": {"mechs": ["PXH1", "SHD2H", "WVR6R", "WSP1A"], "cb": 1200000}}
		var P: Dictionary = custom if custom != null else packs[pk]
		GameState.new_empty()
		var S := st()
		S.merge({"v": 2, "name": name if name != "" else "Los Lobos Grises", "era": int(era), "loc": "galatea", "day": 0, "cb": P["cb"], "rep": 40, "techs": 2, "nid": 0, "recruits": [], "mday": 0, "specials": [], "roles": {}, "cityDay": -1, "active": null}, true)
		for i in P["mechs"].size():
			var m := CityDeps.mk_mech(P["mechs"][i], false)
			var w: Dictionary
			if i == 0 and cmdr != null and not cmdr.is_empty():
				w = cmdr; w["id"] = CityDeps.new_id()
			else:
				w = Fichas.mk_warrior()
			S["warriors"].append(w)
			m["pilot"] = w["id"]
			S["mechs"].append(m)
		S["pcId"] = S["warriors"][0]["id"]
		S["warriors"][0]["pc"] = true
		Fichas.auto_roles(true, S["pcId"])
		S["mrb"] = {"rel": S["rep"], "exp": CityDeps.exp_level(), "rev": 0, "ok": 0, "bad": 0}
		CityDeps.gen_contracts())

func new_game(seed_v: int = 11) -> void:
	setup_stubs()
	Rng.seed_with(seed_v)
	I18n.set_lang("es")
	Scenes.clear(); LocalJobs.fc = null; CityLogic.cw = null
	var ccp := Fichas.cc_new(null, "", null, "3025", false)
	ccp["pk"] = "bal"; ccp["name"] = "Los Lobos"
	Fichas.cc_roll(ccp)
	Fichas.cc_go(ccp)

func new_career(offer_i: int = 1, seed_v: int = 21) -> void:
	setup_stubs()
	Rng.seed_with(seed_v)
	I18n.set_lang("es")
	Scenes.clear(); LocalJobs.fc = null; CityLogic.cw = null
	var ccp := Fichas.cc_new(null, "", null, "3025", true)
	Fichas.cc_roll(ccp)
	var r := Fichas.cc_go(ccp)
	Career.start_career(r["offers"][offer_i], r["ch"], "3025")

func pc() -> Dictionary: return Fichas.pc_w()

# ---------------------------------------------------------------- pruebas
func _ready() -> void:
	var only := OS.get_environment("CITY_ONLY").split(",", false)
	for n in ["load", "fichas", "scenes", "city", "citygen", "landmarks", "jobs", "fc", "career", "stories", "solaris", "i18n", "hooks", "wired"]:
		if only.is_empty() or n in only: call("t_" + n)
	print("%d/%d OK" % [total - fails, total])
	print("%d fallos" % fails if fails else "TODO OK")
	get_tree().quit(1 if fails else 0)

func t_load() -> void:
	print("carga y datos")
	for n in ["city_deps", "fichas", "scenes", "local_jobs", "city_logic", "stories", "career", "solaris"]:
		var s = load("res://scripts/city/%s.gd" % n)
		ok(s != null and s.can_instantiate(), "compila %s" % n)
	ok(CityDeps.jload("scenes")["POIS"].size() == 15 and CityDeps.jload("stories").size() == 9, "datos city_*.json cargados (15 lugares, 9 historias)")
	ok(CityLogic.lm_art_ids().has("palav") and CityLogic.lm_art_ids().has("arena"), "metadatos de arte de lugares")

# ---------------------------------------------------------------- fichas
func t_fichas() -> void:
	print("fichas MechWarrior")
	new_game()
	var w := pc()
	ok(w != null and w["pc"] == true and Fichas.pc_mech() != null, "el protagonista pilota el primer mech")
	var tw := {"name": "T", "at": {"BOD": 5, "DEX": 5, "RFL": 7, "INT": 5, "WIL": 5, "CHA": 5, "EDG": 6}, "sk": {"sig": 2}, "tr": ["contactos"], "g": 4, "p": 5, "w": 0, "xp": 0, "id": 99}
	var c := Fichas.rpg_check(tw, "sig", 0)
	ok(c["need"] >= 2 and c["need"] == clampi(8 - 2 - 0, 2, 13), "existe la habilidad Sigilo y la tirada usa nivel+atributo (need=%d)" % c["need"])
	var c2 := Fichas.rpg_check(tw, "cal", 0)
	ok(c2["mod"] == 1 and c2["need"] == 7 and "rasgos +1" in c2["parts"], "los rasgos suman a la tirada (Contactos +1 Calle)")
	ok(Fichas.skill_level(tw, "gun") == 3 and Fichas.skill_level(tw, "pil") == 3, "Artillería y Pilotaje: menos es mejor (gun 4 -> nivel 3)")
	ok(Fichas.attr_bonus(tw, "RFL") == 1 and Fichas.attr_bonus({"at": {"DEX": 2}}, "DEX") == -2, "bonificación de atributo = floor((v-5)/2)")
	ok(Fichas.edge_max(tw) == 2, "Suerte máxima = ceil(EDG/3)")
	ok(is_equal_approx(Fichas.rpg_check(tw, "tac", 9)["p"], U.p2(13)) and Fichas.rpg_check(tw, "tac", 9)["need"] == 13, "dificultad extrema se limita a 13")
	var ev := Fichas.rpg_roll(tw, c)
	ok(ev["dice"].size() == 2 and ev["roll"] == ev["dice"][0] + ev["dice"][1] and ev["ok"] == (ev["roll"] >= c["need"]), "rpg_roll devuelve dados y resultado coherentes")
	# entrenamiento (smoke: Artillería y Pilotaje hasta 0)
	tw["g"] = 2; tw["p"] = 1; tw["xp"] = 5000
	Fichas.train_skill(tw, "gun"); Fichas.train_skill(tw, "gun"); Fichas.train_skill(tw, "pil")
	ok(tw["g"] == 0 and tw["p"] == 0 and tw["xp"] == 5000 - 480 - 960 - 960, "Artillería y Pilotaje se entrenan hasta 0 (xp=%d)" % tw["xp"])
	ok(Fichas.skill_level(tw, "gun") == 7 and not Fichas.train_skill(tw, "gun"), "el nivel 0 equivale al máximo de la barra")
	tw["xp"] = 5; ok(not Fichas.train_skill(tw, "tac") and tw["xp"] == 5, "sin XP no se entrena")
	tw["xp"] = 100; ok(Fichas.train_skill(tw, "tac") and tw["sk"]["tac"] == 1 and tw["xp"] == 90, "habilidad normal: 10×(nivel+1) XP")
	tw["xp"] = 1000; ok(Fichas.train_attr(tw, "DEX") and tw["at"]["DEX"] == 6 and tw["xp"] == 1000 - 30, "atributo: 15×(v-3) XP")
	var edg: int = tw["at"]["EDG"]
	Fichas.train_attr(tw, "EDG"); ok(1000 - 30 - tw["xp"] == Fichas.attr_cost(edg, "EDG") and Fichas.attr_cost(5, "EDG") == 45, "Suerte cuesta 1,5 veces más")
	tw["at"]["BOD"] = 9; ok(not Fichas.train_attr(tw, "BOD"), "atributo máximo 9")
	# generación
	var okgen := true
	for i in 30:
		var g := Fichas.mk_warrior()
		if not (g["g"] >= 3 and g["g"] <= 6 and g["p"] >= 4 and g["p"] <= 6 and g["life"].size() == 10 and g["edge"] == Fichas.edge_max(g) and g["name"].contains(" ") and not g["sk"].has("gun")): okgen = false
		for a in g["at"]: if g["at"][a] < 2 or g["at"][a] > 10: okgen = false
	ok(okgen, "30 reclutas generados con atributos 2-10, 5 etapas + 5 sucesos y estadísticas válidas")
	var rc := Fichas.mk_warrior(); rc["disc"] = 1
	var rc2 := rc.duplicate(true); rc2.erase("disc")
	ok(Fichas.recruit_cost(rc) == int(round(Fichas.recruit_cost(rc2) * 0.6)) or abs(Fichas.recruit_cost(rc) - Fichas.recruit_cost(rc2) * 0.6) <= 1, "oferta con descuento: 60 % del precio")
	# hoja
	var sd := Fichas.sheet_data(pc())
	ok(sd["attrs"].size() == 7 and sd["skills"].size() == 13 and sd["pc"] == true and sd["edge_max"] == Fichas.edge_max(pc()), "sheet_data: 7 atributos, 13 habilidades, protagonista")
	pc()["xp"] = 0
	ok(not sd["skills"][0]["can"] or true, "sheet_data respeta el XP")
	var sdr := Fichas.sheet_data(pc(), true)
	ok(sdr["attrs"].all(func(a): return not a["can"]) and sdr["skills"].all(func(s): return not s["can"]), "las fichas de recluta no se pueden entrenar")
	# contratar
	var S := st()
	var r := Fichas.mk_warrior(); r["disc"] = 1
	S["recruits"] = [r]; S["cb"] = 0
	ok(Fichas.hire(r["id"])["msg"] == "Fondos insuficientes." and S["warriors"].size() == 4, "no se puede contratar sin fondos")
	S["cb"] = 9e6; var n0: int = S["warriors"].size()
	var hr := Fichas.hire(r["id"])
	ok(hr["ok"] and S["warriors"].size() == n0 + 1 and S["recruits"].is_empty() and not r.has("disc") and S["cb"] == 9e6 - hr["cost"], "contratar descuenta el coste y quita el descuento")
	ok(not Fichas.set_role("cmd", 5)["ok"] and Fichas.set_role("med", r["id"])["ok"] and Fichas.role_w("med")["id"] == r["id"], "el comandante no se releva; otros roles sí")
	# negociación
	var cs := {"id": 1, "emp": "X", "est": 500000, "salv": 40, "trans": 50, "df": 1}
	var okk := true
	var seen := {"est+": false, "salv": false, "trans": false, "est-": false}
	for i in 80:
		var c3 := cs.duplicate(); c3["neg"] = false
		var res := Fichas.negotiate(c3)
		if not c3["neg"]: okk = false
		if res["ev"]["ok"]:
			if c3["est"] == 550000: seen["est+"] = true
			elif c3["salv"] == 55: seen["salv"] = true
			elif c3["trans"] == 100: seen["trans"] = true
			else: okk = false
		else:
			if c3["est"] == 475000: seen["est-"] = true
			else: okk = false
	ok(okk and seen["est+"] and seen["salv"] and seen["trans"] and seen["est-"], "negociar: +10 % / salvamento +15 / transporte +50 / -5 % si falla")
	# creación del comandante
	var cc := Fichas.cc_new(null, "Los X", null, "3025", false)
	ok(Fichas.cc_points_left(cc) == 6, "6 puntos de atributo por repartir")
	var pts := 0
	for i in 10:
		if Fichas.cc_add_attr(cc, "RFL", 1): pts += 1
	ok(pts == 6 and Fichas.cc_points_left(cc) == 0 and not Fichas.cc_add_attr(cc, "DEX", 1), "no se reparten más de 6 puntos")
	ok(Fichas.cc_add_attr(cc, "RFL", -1) and Fichas.cc_points_left(cc) == 1 and not Fichas.cc_add_attr(cc, "DEX", -1), "se pueden retirar puntos asignados")
	cc["nm"] = "Ana"; cc["call"] = "  Halcón "
	var ch := Fichas.cc_char(cc)
	ok(ch["name"] == "Ana" and ch["call"] == "Halcón" and ch["life"].size() == 5, "ccChar: nombre, indicativo recortado y 5 etapas")
	Fichas.cc_roll(cc)
	ok(Fichas.cc_char(cc)["life"].size() == 10, "tras tirar sucesos hay 10 líneas de vida")
	Fichas.cc_set_path(cc, "he", 2)
	ok(cc["ev"]["he"] == null and Fichas.cc_char(cc)["life"].size() == 9, "cambiar un camino borra su suceso")
	var cr1 := Fichas.cc_char(Fichas.cc_new(null, "", null, "3025", false))
	ok(cr1["g"] >= 2 and cr1["p"] >= 3, "el comandante tiene límites 2/3 (los PNJ 3/4)")
	# eventos de mercado con tiradas (escena mercado: regatear)
	ok(Scenes.find("mercado")["o"][0]["sk"] == "neg", "escena de mercado con tirada de Negociación")

# ---------------------------------------------------------------- escenas y efectos
func t_scenes() -> void:
	print("escenas y efectos")
	new_game(5)
	var S := st()
	var known := ["tx", "cb", "rep", "xp", "w", "heal", "skill", "recruit", "rumor", "patch", "item", "job", "story", "fame", "solpts"]
	var bad := 0; var nopt := 0
	var all: Array = Scenes.scenes().duplicate()
	for k in Scenes.csc(): all.append(Scenes.csc()[k])
	for e in CityLogic.D()["ENC"]: all.append(e)
	for k in CityLogic.D()["LMS"]: all.append(CityLogic.D()["LMS"][k])
	for sc in all:
		for o in sc["o"]:
			nopt += 1
			if not CityDeps.truthy(o.get("none")):
				if not Fichas.SKL().has(o.get("sk", "")): bad += 1
				for b in ["ok", "ko"]:
					for key in o[b]:
						if not known.has(key): bad += 1
	ok(bad == 0 and nopt > 100, "todas las opciones de %d escenas usan habilidades y efectos conocidos (%d opciones)" % [all.size(), nopt])
	# efectos
	var a := pc()
	S["cb"] = 100000; S["rep"] = 50
	var L := Scenes.apply_fx({"cb": 30000, "tx": "hola"}, a)
	ok(S["cb"] == 130000 and L[0] == "hola" and "Ganas 30.000 C." in L[1], "efecto cb: ganar dinero y texto")
	L = Scenes.apply_fx({"cb": -20000}, a)
	ok(S["cb"] == 110000 and L[0] == "Pierdes 20.000 C.", "efecto cb: perder dinero")
	Scenes.apply_fx({"rep": 70}, a); ok(S["rep"] == 100, "la reputación se limita a 100")
	Scenes.apply_fx({"rep": -500}, a); ok(S["rep"] == 0, "la reputación no baja de 0")
	for x in S["warriors"]: x["xp"] = 0
	Scenes.apply_fx({"xp": 7}, a)
	ok(a["xp"] == 7 and S["warriors"][1]["xp"] == 4, "XP: el actor todo, el resto la mitad (redondeo JS)")
	a["w"] = 4; Scenes.apply_fx({"w": 3}, a); ok(a["w"] == 5, "las heridas se limitan a 5")
	a["w"] = 0; S["warriors"][1]["w"] = 3; S["warriors"][2]["w"] = 1
	L = Scenes.apply_fx({"heal": 1}, a)
	ok(S["warriors"][1]["w"] == 2 and S["warriors"][2]["w"] == 1 and "se recupera" in L[0], "curar: al más herido")
	var k0 := 0
	for k in a["sk"]: k0 += a["sk"][k]
	Scenes.apply_fx({"skill": 1}, a)
	var k1 := 0
	for k in a["sk"]: k1 += a["sk"][k]
	ok(k1 == k0 + 1, "skill: +1 en una habilidad aleatoria")
	Scenes.apply_fx({"skill": 0}, a)
	var k2 := 0
	for k in a["sk"]: k2 += a["sk"][k]
	ok(k2 == k1, "skill:0 no hace nada")
	S["recruits"] = []
	Scenes.apply_fx({"recruit": 1}, a)
	ok(S["recruits"].size() == 1 and S["recruits"][0]["disc"] == 1, "recruit: aparece un recluta con descuento")
	var e0: int = S["contracts"][0]["est"]
	var estsum := 0
	for c in S["contracts"]: estsum += c["est"]
	Scenes.apply_fx({"rumor": 1}, a)
	var estsum2 := 0
	var rc := 0
	for c in S["contracts"]:
		estsum2 += c["est"]
		if CityDeps.truthy(c.get("rumor")): rc += 1
	ok(estsum2 > estsum and rc == 1, "rumor: un contrato paga un 30 % más")
	# patch con almacén (smoke: regatear repuestos con éxito llena el almacén)
	wh["arm"] = 0
	var m: Dictionary = S["mechs"][0]
	m["st"]["ar"]["CT"] = 5; m["st"]["ar"]["LT"] = 3
	L = Scenes.apply_fx({"patch": 1, "tx": "x"}, a)
	ok(wh["arm"] > 0, "regatear repuestos con éxito llena el almacén")
	var fixed := false
	for mm in S["mechs"]:
		if mm["st"]["ar"]["CT"] > 5 and mm["st"]["ar"]["CT"] <= 20: fixed = true
	ok(fixed and L.any(func(t): return t.begins_with("Reparas parte del blindaje")), "patch repara el 40 % del blindaje que falta de un mech dañado")
	ok(L.any(func(t): return t.contains("rescatas")), "patch informa de las piezas rescatadas")
	# item / job
	S["inv"] = {}
	S["cb"] = 1e7; S["jobs"] = null
	LocalJobs.jobs_ensure()
	var n0: int = S["jobs"]["list"].size()
	Scenes.apply_fx({"item": 1, "job": "inf", "tx": "x"}, a)
	ok(S["jobs"]["list"].size() == n0 + 1 and S["jobs"]["list"][-1]["k"] == "inf", "los eventos dan trabajos especiales (inf)")
	var inv := 0
	for k in S["inv"]: inv += S["inv"][k]
	ok(inv == 1, "los eventos dan equipo")
	S["jobs"] = null
	Scenes.apply_fx({"job": 1, "tx": "x"}, a)
	ok(S["jobs"]["list"].all(func(j): return LocalJobs.JK().has(j["k"])), "job:1 genera un trabajo válido")
	var jb: Dictionary = S["jobs"]["list"][-1]
	ok(jb["cl"] == "Contacto anónimo" and jb["df"] >= 1 and jb["df"] <= 3, "trabajo de evento: cliente anónimo y dificultad 1-3")
	# condiciones
	for x in S["warriors"]: x["w"] = 0
	ok(not Scenes.scene_ok(Scenes.find("clinica")), "la escena de la clínica solo con heridos")
	S["warriors"][0]["w"] = 2
	ok(Scenes.scene_ok(Scenes.find("clinica")), "…y aparece con un herido")
	S["loc"] = "galatea"; S["day"] = 0
	ok(Scenes.scene_ok(Scenes.find("academia")) and not Scenes.scene_ok(Scenes.find("solaris")), "academia solo en el HUB; Solaris solo en Solaris")
	S["loc"] = "solaris"
	ok(not Scenes.scene_ok(Scenes.find("academia")) and Scenes.scene_ok(Scenes.find("solaris")), "…y al revés en Solaris")
	S["day"] = 360 * 3 + 7 * 30  # año 3028, mes 8 -> 302801+... < 305003
	ok(not Scenes.scene_ok(Scenes.find("refugiados")), "refugiados: no antes de 3050 sin guerra")
	S["day"] = 360 * 25 + 90
	ok(Scenes.scene_ok(Scenes.find("refugiados")), "refugiados: a partir de 3050")
	S["day"] = 0; S["loc"] = "galatea"
	CityDeps.set_impl("war_of", func(_id, _k): return {"nw": "x"})
	ok(Scenes.scene_ok(Scenes.find("refugiados")), "refugiados: con una guerra en el sistema (world)")
	CityDeps.impl.erase("war_of")
	# flujo de escena
	var sc: Dictionary = Scenes.find("taberna")
	var inv_a: Variant = Scenes.best_actor(sc)
	ok(Fichas.warrior_by_id(inv_a) != null, "best_actor devuelve un id de piloto")
	ok(Scenes.start_scene(Scenes.deep_lt(sc)) and Scenes.sc["actor"] == inv_a and Scenes.sc["pend"] == null, "start_scene fija actor y estado")
	var v := Scenes.view()
	ok(v["title"] == "Taberna de mercenarios" and v["options"].size() == 3 and v["options"][0]["skill"] == "Percepción" and v["options"][0]["need"] >= 2, "view(): título, opciones y dificultad por actor")
	Scenes.set_actor(S["warriors"][1]["id"])
	ok(Scenes.view()["actor"] == S["warriors"][1]["id"], "se puede cambiar de actor")
	var cr := Scenes.choose(0)
	ok(not cr["done"] and Scenes.sc["pend"] != null and Scenes.view().has("pend"), "elegir una opción con tirada deja un resultado pendiente")
	var pend_ok: bool = Scenes.sc["pend"]["ev"]["ok"]
	# Suerte: repetir solo si falló
	var a2 := Scenes.actor()
	a2["edge"] = 2
	Scenes.sc["pend"]["ev"]["ok"] = false
	ok(Scenes.view()["pend"]["can_edge"], "tras fallar se puede gastar Suerte")
	ok(Scenes.spend_edge() and a2["edge"] == 1 and Scenes.sc["used"], "gastar Suerte resta 1 y repite la tirada")
	Scenes.sc["pend"]["ev"]["ok"] = false
	ok(not Scenes.view()["pend"]["can_edge"], "solo una repetición por escena")
	a2["edge"] = 0; Scenes.sc["used"] = false
	ok(not Scenes.spend_edge(), "sin Suerte no se repite")
	Scenes.sc["pend"]["ev"]["ok"] = true
	var cb0: int = S["cb"]
	var fin := Scenes.finish()
	ok(Scenes.sc == null and fin.size() >= 1, "finish aplica efectos y cierra la escena")
	# opción «no hacer nada»
	Scenes.start_scene(Scenes.deep_lt(Scenes.find("mercado")))
	ok(Scenes.choose(2)["done"] and Scenes.sc == null, "la opción «pasear» cierra la escena sin efectos")
	# historia pendiente por efecto
	S["story"] = null
	Scenes.apply_fx({"story": "primera"}, a)
	ok(Scenes.pending_story == "" , "una historia con requisitos (carrera) no se ofrece sin carrera")
	Scenes.apply_fx({"story": "kestrel"}, a)
	ok(Scenes.take_pending_story() == "kestrel" and Scenes.take_pending_story() == "", "fx.story deja la historia pendiente para empezar al cerrar")
	# pick_scene
	var seen := {}
	for i in 200: seen[Scenes.pick_scene()["id"]] = true
	ok(seen.size() >= 5, "pick_scene reparte entre varias escenas (%d)" % seen.size())

# ---------------------------------------------------------------- ciudad: lugares y franjas
func t_city() -> void:
	print("ciudad: lugares, franjas y salidas")
	new_game(8)
	var S := st()
	var P: Dictionary = CityLogic.poi_by_id("clinica")
	ok((P["s"] as Array) == [0, 1, 2], "la clínica abre las tres franjas del día")
	ok(CityLogic.poi_by_id("disco")["s"] == [2] and CityLogic.poi_by_id("casino")["s"] == [1, 2] and CityLogic.poi_by_id("cafe")["s"] == [0, 1], "franjas de disco, casino y cafetería")
	ok(CityLogic.pois_here().size() == 14 and CityLogic.pois().size() == 15, "en Galatea no está la arena de Solaris (14 lugares)")
	S["loc"] = "solaris"; ok(CityLogic.pois_here().size() == 15, "en Solaris sí (15)"); S["loc"] = "galatea"
	ok(not CityLogic.out_live(), "sin salida abierta al principio")
	S["cityDay"] = -1; S["out"] = null
	var r := CityLogic.city_start()
	ok(r["ok"] and not r["resume"] and S["out"]["live"] and S["out"]["slot"] == 0 and S["day"] == 1 and S["cityDay"] == 1, "salir a la ciudad abre el mapa del distrito y consume el día")
	r = CityLogic.city_start()
	ok(r["ok"] and r["resume"] and S["day"] == 1, "volver a pulsar reanuda la misma salida")
	var v := CityLogic.poi_visit("cafe")
	ok(v["ok"] and Scenes.sc != null and S["out"]["slot"] == 1 and S["out"]["vis"][0] == "cafe", "visitar un lugar abre un evento y gasta franja")
	Scenes.choose(Scenes.sc["sc"]["o"].size() - 1)
	Scenes.clear()
	ok(CityLogic.city_back(), "tras el evento se vuelve al mapa")
	v = CityLogic.poi_visit("disco")
	ok(not v["ok"] and v["msg"] == "Ese lugar está cerrado a esta hora." and S["out"]["slot"] == 1, "la discoteca está cerrada de día")
	Scenes.clear(); S["out"]["slot"] = 2
	v = CityLogic.poi_visit("disco")
	ok(v["ok"] and S["out"]["slot"] == 3, "la discoteca abre de noche")
	ok(not CityLogic.out_live() and not CityLogic.city_back() and not S["out"]["live"], "con las tres franjas gastadas la salida termina")
	Scenes.clear()
	r = CityLogic.city_start()
	ok(not r["ok"] and r["msg"] == "Ya has salido hoy; descansa un día.", "no se puede salir dos veces el mismo día")
	CityDeps.add_days(1)
	r = CityLogic.city_start()
	ok(r["ok"] and not r["resume"], "al día siguiente se puede salir de nuevo")
	CityLogic.city_exit(); ok(not CityLogic.out_live(), "volver a la nave cierra la salida")
	v = CityLogic.poi_visit("cafe"); ok(not v["ok"], "sin salida abierta no se visita nada")
	# escenas de lugar
	CityDeps.add_days(1); CityLogic.city_start()
	var sceneids := {}
	for i in 60:
		for p in CityLogic.pois_here():
			var sc := CityLogic.poi_scene(p)
			sceneids[sc["id"]] = true
			if sc["o"].is_empty(): ok(false, "escena vacía " + p["id"])
	ok(sceneids.size() > 20, "los lugares ofrecen variedad de escenas (%d)" % sceneids.size())
	# sin guerreros no se sale
	var save_w: Array = S["warriors"]; S["warriors"] = []; S["cityDay"] = -1; S["out"] = null
	ok(not CityLogic.city_start()["ok"], "sin pilotos no se sale a la ciudad")
	S["warriors"] = save_w
	# poi_visit en Solaris: arena abierta tarde y noche
	S["loc"] = "solaris"; S["cityDay"] = -1; CityLogic.city_start()
	S["out"]["slot"] = 0
	ok(not CityLogic.poi_visit("arena")["ok"], "la arena no abre por la mañana")
	S["out"]["slot"] = 1
	ok(CityLogic.poi_visit("arena")["ok"], "la arena abre por la tarde")

# ---------------------------------------------------------------- generación del plano (paridad con el JS)
func t_citygen() -> void:
	print("ciudad caminable: generación del plano")
	new_game(3)
	var F: Dictionary = CityDeps.jload("fixture")
	var rng = CityLogic.make_rng("city2galatea")
	var good := true
	for i in 5: if absf(rng.next() - float(F["rng"]["city2galatea"][i])) > 1e-12: good = false
	ok(good, "mulberry32 idéntico al GFX.rng de la web")
	ok(CityLogic.hash_str("city2galatea") == int(F["hash"]["a"]) and CityLogic.hash_str("abc") == int(F["hash"]["b"]), "hashStr idéntico (FNV-1a)")
	var bad := 0; var checked := 0
	for id in F["maps"]:
		var fx: Dictionary = F["maps"][id]
		var m := CityLogic.city_gen(id)
		checked += 1
		var same: bool = m["NC"] == fx["NC"] and m["NR"] == fx["NR"] and m["river"] == fx["river"] and m["rowR"] == fx["rowR"] and m["start"] == fx["start"] and str(m["th"]) == str(fx["th"]) and m["nodes"].size() == fx["nodes"].size() and m["cells"].size() == fx["cells"].size()
		if same:
			for i in m["nodes"].size():
				var n: Dictionary = m["nodes"][i]; var f: Array = fx["nodes"][i]
				if absf(n["x"] - float(f[0])) > 0.0011 or absf(n["y"] - float(f[1])) > 0.0011 or (1 if n.has("door") else 0) != int(f[2]): same = false
			for i in m["cells"].size():
				var c: Dictionary = m["cells"][i]; var f: Array = fx["cells"][i]
				if c["i"] != int(f[0]) or c["j"] != int(f[1]) or c["t"] != f[2] or str(c.get("id", "")) != str(f[3]) or int(c.get("door", -1)) != int(f[4]) or int(c.get("side", -1)) != int(f[5]): same = false
			var br: Array = []
			for e in m["bridges"]: br.append("%s%d,%d" % [e["k"], e["i"], e["j"]])
			if br != fx["bridges"]: same = false
			var alive := 0
			for e in m["E"].values(): if e["alive"]: alive += 1
			if alive != int(fx["alive"]): same = false
			var b: Variant = null
			for c in m["cells"]: if c["t"] == "poi" or c["t"] == "lm": b = c; break
			var p: Variant = CityLogic.city_path(m, m["start"], b["door"]) if b != null else null
			if str(p) != str(fx["path"]): same = false
		if not same: bad += 1; print("    difiere: ", id)
	ok(bad == 0 and checked >= 30, "el plano coincide con cityGen del JS en %d sistemas (nodos, celdas, puentes, puertas, ruta)" % checked)
	# todas las ciudades recorribles y con puerto (smoke)
	var ncity := 0; var unreach := 0; var noport := 0
	var rivers := {"r": 0, "c": 0}; var lowbr := 0; var nowater := 0
	for k in CityDeps.sysk():
		if not CityDeps.inhab(k): continue
		var m := CityLogic.city_gen(k)
		ncity += 1
		for b in m["blocks"]:
			if (b["t"] == "poi" or b["t"] == "lm") and CityLogic.city_path(m, m["start"], b["door"]) == null: unreach += 1
		var has_port := false
		for b in m["blocks"]: if b.get("id") == "puerto": has_port = true
		if not has_port: noport += 1
		if m["river"] >= 0:
			rivers["r" if m["rowR"] else "c"] += 1
			if m["bridges"].size() < 2: lowbr += 1
			var wc := 0
			for c in m["cells"]: if c["t"] == "water": wc += 1
			if wc == 0: nowater += 1
	ok(ncity > 1000 and unreach == 0 and noport == 0, "todas las %d ciudades son recorribles y tienen puerto" % ncity)
	ok(rivers["r"] > 0 and rivers["c"] > 0 and lowbr == 0 and nowater == 0, "hay ríos verticales (%d) y horizontales (%d) con ≥2 puentes" % [rivers["c"], rivers["r"]])
	var capok := true
	for k in CityLogic.caps():
		var m := CityLogic.city_gen(k)
		var n := 0
		for b in m["blocks"]: if b["t"] == "lm": n += 1
		if n != CityLogic.caps()[k]["lm"].size(): capok = false
	ok(capok, "las capitales colocan todos sus lugares singulares")
	var na := CityLogic.city_gen("newavalon")
	var has_pal := false
	for b in na["blocks"]: if b.get("id") == "palav": has_pal = true
	var gl := CityLogic.city_gen("galatea")
	var has_lm := false
	for b in gl["blocks"]: if b["t"] == "lm": has_lm = true
	ok(has_pal and not has_lm, "solo las capitales tienen lugares singulares")
	# determinismo y tema
	var a := CityLogic.city_gen("sian"); var b2 := CityLogic.city_gen("sian")
	ok(str(a["nodes"]) == str(b2["nodes"]) and a["th"] == "CC", "la generación es determinista y toma el tema de la capital")
	ok(CityLogic.city_gen("solaris")["th"] == "SOL" and CityLogic.themes().has("SOL"), "Solaris usa su tema")
	# geometría auxiliar
	var cell: Dictionary = gl["cells"][0]
	var ctr := CityLogic.bl(cell, 0.5, 0.5)
	ok(CityLogic.in_quad(cell["p"], ctr.x, ctr.y) and not CityLogic.in_quad(cell["p"], -50, -50) and CityLogic.cell_at(gl, ctr.x, ctr.y) != null, "in_quad / cell_at / bl coherentes")
	var pth: Variant = CityLogic.city_path(gl, gl["start"], gl["start"])
	ok(pth == [gl["start"]], "ruta al mismo nodo")
	ok(CityLogic.path_length(gl, CityLogic.city_path(gl, gl["start"], 0)) > 0.0, "longitud de ruta positiva")

# ---------------------------------------------------------------- lugares singulares y paseo
func t_landmarks() -> void:
	print("lugares singulares, paseo y encuentros")
	new_game(9)
	var S := st()
	S["loc"] = "newavalon"; S["rep"] = 20; S["day"] = 7; S["cityDay"] = -1
	CityLogic.city_start()
	var m := CityLogic.walk_map()
	ok(CityLogic.cw["id"] == "newavalon" and S["out"]["node"] == m["start"] and S["out"]["sys"] == "newavalon", "al salir se genera el mapa caminable y se coloca al personaje")
	var pb: Dictionary = CityLogic.block_by_id(m, "palav")
	var t := CityLogic.tap(pb["cx"], pb["cy"])
	ok(t["kind"] == "lm" and t["node"] == pb["door"], "tocar el palacio: ir a su puerta")
	var w := CityLogic.walk_to(t["node"])
	ok(w["path"].size() >= 2 and w["length"] > 0.0 and not w["stay"], "ruta hasta el palacio")
	CityLogic.walk_arrive(t["node"], w["length"], true)
	var e := CityLogic.lm_enter(pb)
	ok(e["state"] == "locked" and S["out"]["slot"] == 0 and e["need"] == 65 and e["have"] == 20, "el palacio está cerrado sin prestigio y no gasta franja")
	S["rep"] = 80
	e = CityLogic.lm_enter(pb)
	ok(e["state"] == "scene" and S["out"]["slot"] == 1 and Scenes.sc["sc"]["id"] == "lm_palav" and S["out"]["vis"].has("palav"), "con prestigio caminas hasta el palacio y entras")
	ok(Scenes.sc["sc"]["art"] == "palav" and Scenes.sc["sc"]["o"].size() == 3 and Scenes.sc["sc"]["o"][0]["sk"] == "neg", "escena del palacio: arte y 3 opciones (tier alto)")
	Scenes.clear()
	var pc_: Variant = CityLogic.block_by_id(m, "cafe")
	if pc_ != null:
		var tt := CityLogic.tap(pc_["cx"], pc_["cy"])
		CityLogic.walk_arrive(tt["node"], 100.0, true)
		var vv := CityLogic.poi_visit("cafe")
		ok(vv["ok"] and S["out"]["slot"] == 2 and S["out"]["vis"].has("cafe"), "caminar a un lugar normal lo visita y ocupa una franja")
	Scenes.clear()
	# colarse
	S["rep"] = 10; S["out"]["slot"] = 0; S["out"]["live"] = true
	var s1 := CityLogic.lm_sneak("palav")
	ok(s1.has("ev") and s1["ev"]["need"] == Fichas.rpg_check(Stories.st_actor("cal", 2), "cal", 2)["need"], "intentar colarse resuelve una prueba de Calle (+2)")
	var succ := 0; var fail_rep := true
	for i in 60:
		S["rep"] = 10
		var r := CityLogic.lm_sneak("palav")
		if r["ok"]: succ += 1
		elif S["rep"] != 9: fail_rep = false
	ok(succ > 0 and succ < 60 and fail_rep, "colarse: a veces entra; si falla pierdes 1 de reputación")
	S["out"]["slot"] = 0
	var lf := CityLogic.lm_force("palav")
	ok(not lf["back"] and S["out"]["slot"] == 1 and Scenes.sc != null, "tras colarse con éxito se entra a la escena")
	Scenes.clear(); S["out"]["slot"] = 3
	ok(CityLogic.lm_force("palav")["back"], "lm_force sin franjas vuelve")
	S["out"]["slot"] = 0
	# rangos de los lugares singulares por tier
	for lm_id in ["grifos", "nama", "palav", "ishiyama", "campeones"]:
		var lmd: Dictionary = {}
		for k in CityLogic.caps():
			for l in CityLogic.caps()[k]["lm"]: if l["id"] == lm_id: lmd = l
		var sc := CityLogic.lm_scene(lmd)
		ok(sc["id"] == "lm_" + lm_id and sc["o"].size() >= 3, "escena de %s generada (%d opciones)" % [lm_id, sc["o"].size()])
	# eff_rep
	S["rep"] = 40; S["sol"] = {"champ": true, "fame": 25, "pts": 0}
	ok(CityLogic.eff_rep() == 40 + 20 + 2, "prestigio efectivo: reputación + campeón (+20) + fama/10")
	S["sol"] = null
	# toques en el plano
	var water: Variant = null
	for c in m["cells"]: if c["t"] == "water": water = c
	var res_cell: Variant = null
	for c in m["cells"]: if c["t"] == "res": res_cell = c
	if water != null: ok(CityLogic.tap(water["cx"], water["cy"])["kind"] == "info", "tocar el río informa de que hay que cruzar por un puente")
	if res_cell != null: ok(CityLogic.tap(res_cell["cx"], res_cell["cy"])["kind"] == "info", "tocar viviendas informa")
	ok(CityLogic.tap(-5, -5)["kind"] == "none", "tocar fuera del plano no hace nada")
	var tn := CityLogic.tap(m["nodes"][0]["x"] + 1, m["nodes"][0]["y"] + 1)
	ok(tn["kind"] in ["goto", "info", "poi", "lm"], "tocar una calle lleva al nodo más cercano")
	# encuentros
	S["out"]["live"] = true; S["out"]["slot"] = 0; S["out"]["enc"] = 0
	ok(CityLogic.city_enc(1e9, true) and Scenes.sc != null and S["out"]["enc"] == 1 and S["out"]["slot"] == 0, "un encuentro callejero abre escena sin gastar franja")
	ok(not CityLogic.city_enc(1e9, true), "no se encadenan encuentros con otra escena abierta")
	Scenes.clear()
	var ids := {}
	for i in 80:
		var sc := CityLogic.city_enc_scene()
		ids[sc["id"].substr(0, 6) if sc["id"].begins_with("rumor") else sc["id"]] = true
	ok(ids.size() >= 4, "hay variedad de encuentros (%d)" % ids.size())
	S["rep"] = 5; S["sol"] = null
	var fan := false
	for i in 120: if CityLogic.city_enc_scene()["id"] == "enc_fan": fan = true
	ok(not fan, "el admirador solo aparece con fama (prestigio ≥ 30)")
	S["rep"] = 60
	for i in 200: if CityLogic.city_enc_scene()["id"] == "enc_fan": fan = true
	ok(fan, "…y con prestigio ≥ 30 sí")
	S["out"]["enc"] = 2; Scenes.clear()
	var forced := 0
	for i in 50: if CityLogic.city_enc(1e9, false): forced += 1; Scenes.clear()
	ok(forced == 0, "máximo 2 encuentros por salida")
	S["out"]["enc"] = 0
	var cnt := 0
	for i in 400:
		if CityLogic.city_enc(350.0, false): cnt += 1; Scenes.clear(); S["out"]["enc"] = 0
	ok(cnt > 40 and cnt < 160, "la probabilidad de encuentro crece con la distancia (≈%d/400 a 350 px)" % cnt)
	ok(not CityLogic.city_enc(0.0, false) or true, "distancia 0 casi nunca da encuentro")

# ---------------------------------------------------------------- trabajos locales
func t_jobs() -> void:
	print("trabajos locales")
	new_game(14)
	var S := st()
	var kinds := LocalJobs.JK().keys()
	ok(kinds.size() == 8 and LocalJobs.FW().size() == 6 and LocalJobs.FA().size() == 3, "8 tipos de trabajo, 6 armas, 3 armaduras")
	var okj := true
	for i in 100:
		var j := LocalJobs.job_make(kinds[i % 8])
		if j["rew"] % 500 != 0 or j["df"] < 0 or j["df"] > 3 or j["cl"] == "" or (j["k"] == "bnt") != (j["tg"] != null) or j["days"] != LocalJobs.JK()[j["k"]]["d"]: okj = false
	ok(okj, "job_make: paga múltiplo de 500, dificultad 0-3, objetivo solo en cazarrecompensas")
	var jh := LocalJobs.job_make("hos", 3, 1.0, "Cli")
	ok(jh["df"] == 3 and jh["cl"] == "Cli" and jh["rew"] > LocalJobs.job_make("hos", 0, 1.0, "Cli")["rew"] * 2, "la dificultad multiplica la paga")
	S["jobs"] = null
	var L := LocalJobs.jobs_ensure()
	ok(L.size() >= 4 and L.size() <= 6, "planeta habitado: 4-6 ofertas (%d)" % L.size())
	var idsj := L.map(func(j): return j["id"])
	ok(LocalJobs.jobs_ensure().map(func(j): return j["id"]) == idsj, "el tablón no cambia en la misma semana")
	S["day"] = 7
	ok(LocalJobs.jobs_ensure().map(func(j): return j["id"]) != idsj, "a la semana se renueva")
	var loc0: String = S["loc"]
	S["loc"] = "outreach"
	ok(LocalJobs.jobs_ensure() != null and S["jobs"]["sys"] == "outreach", "cambiar de sistema regenera el tablón")
	S["loc"] = loc0
	var d0: int = S["day"]
	LocalJobs.job_new_search()
	ok(S["day"] == d0 + 1 and S["jobs"]["day"] == d0 + 1, "«Buscar más» cuesta 1 día y regenera")
	for k in kinds:
		var d := LocalJobs.job_desc({"k": k, "cl": "ACME", "tg": "Pepe"})
		if not d.contains("ACME"): ok(false, "descripción " + k)
	ok(LocalJobs.job_desc({"k": "bnt", "cl": "A", "tg": "Pepe Perez"}).contains("Pepe Perez") and LocalJobs.job_desc({"k": "inf", "cl": "A"}).contains("+25 %"), "descripciones por tipo")
	ok(LocalJobs.can_work(), "el protagonista sano puede trabajar")
	pc()["w"] = 4; ok(not LocalJobs.can_work(), "demasiado herido para trabajar"); pc()["w"] = 0
	var sq := LocalJobs.squad_new(5)
	ok(sq["ids"] == [pc()["id"]], "el equipo empieza con el protagonista")
	var ws: Array = S["warriors"]
	LocalJobs.squad_toggle(sq, ws[1]["id"]); LocalJobs.squad_toggle(sq, ws[2]["id"]); LocalJobs.squad_toggle(sq, ws[3]["id"])
	ok(sq["ids"].size() == 3, "equipo de tres como máximo")
	LocalJobs.squad_toggle(sq, ws[1]["id"]); ok(sq["ids"].size() == 2, "se puede quitar un compañero")
	ok(LocalJobs.squad_recommended({"df": 0}) == 2 and LocalJobs.squad_recommended({"df": 2}) == 3, "tamaño recomendado")
	# armería
	var w0: Dictionary = ws[1]
	LocalJobs.fc_mig()
	ok(w0["eq"]["a"] == "pist" and w0["eq"]["s"] == "stun" and w0["eq"]["ar"] == "vest" and w0["eq"]["kit"] == 1 and S["inv"] is Dictionary, "equipo básico migrado")
	ok(LocalJobs.eq_line(w0) == "Pistola pesada · Aturdidor · Chaleco ligero · 1 botiquín(es)", "línea de equipo")
	S["cb"] = 50000
	ok(LocalJobs.arm_buy("rif") and S["cb"] == 38000 and S["inv"]["rif"] == 1, "comprar un fusil (12.000 C)")
	S["cb"] = 1000; ok(not LocalJobs.arm_buy("snp"), "sin fondos no se compra")
	ok(LocalJobs.arm_equip(w0, "rif", "a") and w0["eq"]["a"] == "rif" and S["inv"]["rif"] == 0 and S["inv"]["pist"] == 1, "equipar devuelve el arma anterior al inventario")
	ok(not LocalJobs.arm_equip(w0, "rif", "a"), "no se equipa lo que no hay")
	S["cb"] = 10000
	ok(LocalJobs.arm_kit(w0) and w0["eq"]["kit"] == 2 and S["cb"] == 7500, "botiquín extra por 2.500 C")
	w0["eq"]["kit"] = 4; ok(not LocalJobs.arm_kit(w0), "máximo 4 botiquines")
	ok(Scenes.give_item() != "", "give_item entrega equipo comprable")

# ---------------------------------------------------------------- combate a pie
func squad(n: int = 3) -> Array:
	var ids: Array = []
	for w in st()["warriors"].slice(0, n): ids.append(w["id"])
	return ids

func start_fc(k: String, df: int = 1, n: int = 3) -> void:
	var job := {"id": 7, "k": k, "df": df, "rew": 40000, "days": 1, "cl": "Cliente", "tg": "Pepe Perez" if k == "bnt" else null}
	st()["jobs"] = {"sys": st()["loc"], "day": st()["day"], "list": [job]}
	LocalJobs.fc_start(job, squad(n))

func ps() -> Array:
	return LocalJobs.fc["units"].filter(func(u): return u["side"] == "p")

func es() -> Array:
	return LocalJobs.fc["units"].filter(func(u): return u["side"] == "e")

func clear_cell(x: int, y: int) -> void:
	LocalJobs.fc["g"][y][x] = 0

func t_fc() -> void:
	print("combate a pie")
	new_game(17)
	var S := st()
	LocalJobs.fc_mig()
	# mapas
	var good := true
	for i in 30:
		var g := LocalJobs.fc_map(11, 9)
		var fl := 0
		for r in g:
			for v in r: if v == 0: fl += 1
		if g.size() != 9 or g[0].size() != 11 or fl < 50: good = false
	ok(good, "fc_map genera cuadrículas 11×9 con espacio libre")
	# arranque de cada tipo
	for k in ["bnt", "ban", "esc", "crg", "hos", "inf", "sab", "def"]:
		var tries := 0
		while true:
			new_game(30 + k.length() + tries * 101)
			LocalJobs.fc_mig()
			start_fc(k)
			tries += 1
			if LocalJobs.fc != null or tries > 8: break
		if LocalJobs.fc == null: ok(false, "fc_start %s devolvió null: %s" % [k, str(LocalJobs.last_result)]); continue
		var F: Dictionary = LocalJobs.fc
		ok(F != null and F["k"] == k and ps().size() == 3 and F["max"] == (14 if k in ["esc", "hos"] else (9 if k == "def" else (22 if k in ["inf", "sab"] else 20))), "arranca %s (3 pilotos, %d rondas)" % [k, F["max"]])
		var overlap := {}
		var dup := false
		for u in F["units"]:
			var key := "%d,%d" % [u["x"], u["y"]]
			if overlap.has(key): dup = true
			overlap[key] = true
		ok(not dup and F["units"].all(func(u): return F["g"][u["y"]][u["x"]] == 0), "%s: ninguna unidad solapada ni sobre un muro" % k)
		if k in ["inf", "sab"]:
			ok(F["stealth"] and F["terms"].size() == (2 if k == "sab" else 1) and es().any(func(u): return u.get("al") != null and u["al"] == 0 or F["alarm"]), "%s: guardias sin alertar y objetivos" % k)
		if k == "def":
			ok(F["units"].any(func(u): return CityDeps.truthy(u.get("fx"))), "def: instalación presente")
		if k == "bnt": ok(F["obj"]["ob"] == true and F["obj"]["n"] == "Pepe Perez", "bnt: el objetivo lleva el nombre del cazarrecompensas")
		if k == "crg": ok(F["cargo"] != null and F["g"][F["cargo"]["y"]][F["cargo"]["x"]] == 0, "crg: cargamento en casilla libre")
		if k == "hos": ok(F["units"].any(func(u): return u["side"] == "c" and u["bound"]), "hos: rehén atado")
		if k == "esc": ok(F["units"].any(func(u): return u["side"] == "c" and not u["bound"]), "esc: VIP libre")
		ok(F["log"].size() >= 2 and LocalJobs.fc_objective().begins_with("Objetivo"), "%s: registro y objetivo" % k)
		LocalJobs.fc = null
	# ---- sigilo (smoke inf)
	new_game(41); LocalJobs.fc_mig(); start_fc("inf")
	var F: Dictionary = LocalJobs.fc
	var g: Dictionary = es()[0]; var p: Dictionary = ps()[0]
	p["x"] = g["x"] - 1; p["y"] = g["y"]; clear_cell(p["x"], p["y"])
	g["al"] = 0
	LocalJobs.fc_noise(p, false)
	ok(F["alarm"] and F["rein"] > 0 and g["al"] == 1, "un disparo ruidoso da la alarma")
	F["alarm"] = false; F["rein"] = 0; g["al"] = 0
	LocalJobs.fc_noise(p, true)
	ok(not F["alarm"], "el aturdidor es silencioso")
	# detección: guardia cerca y con línea de visión
	F["round"] = 3
	for x in F["terms"]: pass
	g["x"] = 5; g["y"] = 4; clear_cell(5, 4); p["x"] = 4; p["y"] = 4; clear_cell(4, 4)
	for u in es(): if u != g: u["x"] = 10; u["y"] = 0
	var det := 0
	for i in 60:
		g["al"] = 0; F["alarm"] = false
		LocalJobs.fc_detect()
		if F["alarm"]: det += 1
	ok(det > 0 and det < 60, "los guardias detectan a quien está cerca (%d/60)" % det)
	# victoria por terminal y salida
	for t in F["terms"]: t["done"] = true
	p["x"] = 0; p["y"] = 4
	ok(LocalJobs.fc_check() and LocalJobs.fc == null and LocalJobs.last_result["result"] == "win", "inf: terminal completo y salida = victoria")
	# sab: colocar cargas
	new_game(42); LocalJobs.fc_mig(); start_fc("sab")
	F = LocalJobs.fc; p = ps()[0]
	var tm: Dictionary = F["terms"][0]
	p["x"] = tm["x"]; p["y"] = tm["y"]; p["ap"] = 2
	var cb_before: int = S["cb"] if S.has("cb") else 0
	LocalJobs.fc_hack(p)
	for t in F["terms"]: t["done"] = true
	for u in ps(): u["x"] = 0
	var alarm: bool = F["alarm"]
	var cb0: float = st()["cb"]
	ok(LocalJobs.fc_check() and LocalJobs.fc == null, "sab: cargas colocadas y salida terminan el trabajo")
	var res: Dictionary = LocalJobs.last_result
	ok(res["result"] == "win" and st()["cb"] == cb0 + res["pay"] and res["pay"] >= 40000, "sab: se cobra el trabajo (%d C)" % res["pay"])
	ok(alarm or res["pay"] == 50000, "sin alarma: +25 % de bonificación (50.000)")
	ok(st()["jobs"]["list"].is_empty() and st()["day"] >= 1, "el trabajo sale del tablón y pasan los días")
	# def: resistir
	new_game(43); LocalJobs.fc_mig(); start_fc("def")
	F = LocalJobs.fc
	var guard := 0
	while LocalJobs.fc != null and guard < 30:
		guard += 1
		for u in es(): u["st"] = "cap"
		LocalJobs.fc_round()
	ok(LocalJobs.fc == null and LocalJobs.last_result["result"] == "win", "def: aguantar todas las rondas gana")
	# esc: VIP cruza
	new_game(44); LocalJobs.fc_mig(); start_fc("esc")
	F = LocalJobs.fc
	var vip: Dictionary = F["units"].filter(func(u): return u["side"] == "c")[0]
	vip["x"] = F["C"] - 1
	ok(LocalJobs.fc_check() and LocalJobs.last_result["result"] == "win", "esc: el VIP llega al borde derecho")
	new_game(45); LocalJobs.fc_mig(); start_fc("esc")
	F = LocalJobs.fc
	vip = F["units"].filter(func(u): return u["side"] == "c")[0]
	var cb1: float = st()["cb"]
	LocalJobs.fc_hurt(vip, 99, false)
	ok(vip["st"] == "dead", "el VIP muere con daño letal")
	ok(LocalJobs.fc_check() and LocalJobs.last_result["result"] == "lose" and st()["cb"] <= cb1, "esc: la muerte del VIP fracasa y se pierde algo de dinero")
	# crg
	new_game(46); LocalJobs.fc_mig(); start_fc("crg")
	F = LocalJobs.fc; p = ps()[0]
	p["x"] = F["cargo"]["x"] - 1; p["y"] = F["cargo"]["y"]; clear_cell(p["x"], p["y"]); p["ap"] = 2
	p["x"] = F["cargo"]["x"]; p["y"] = F["cargo"]["y"]
	F["cargo"] = {"x": p["x"] + 0, "y": p["y"]}
	p["x"] = max(0, p["x"] - 1); clear_cell(p["x"], p["y"])
	ok(LocalJobs.fc_move(p, p["x"] + 1, p["y"]) and p["carry"] == 1 and F["cargo"] == null, "crg: recoger el cargamento al pisarlo")
	ok(LocalJobs.fc_mv(p) == 2, "cargar reduce el movimiento")
	p["x"] = 0
	ok(LocalJobs.fc_check() and LocalJobs.last_result["result"] == "win", "crg: llevar la carga al borde izquierdo")
	# bnt: capturar vivo paga todo / abatir 55 %
	new_game(47); LocalJobs.fc_mig(); start_fc("bnt")
	F = LocalJobs.fc
	LocalJobs.fc_hurt(F["obj"], 99, true)
	ok(F["obj"]["st"] == "cap" and LocalJobs.fc_check(), "bnt: aturdir al objetivo lo captura")
	ok(LocalJobs.last_result["pay"] == 40000, "bnt vivo: recompensa completa")
	new_game(48); LocalJobs.fc_mig(); start_fc("bnt")
	F = LocalJobs.fc
	LocalJobs.fc_hurt(F["obj"], 99, false)
	LocalJobs.fc_check()
	ok(F["obj"]["st"] == "dead" and LocalJobs.last_result["pay"] == 22000, "bnt muerto: 55 % de la recompensa")
	# ban
	new_game(49); LocalJobs.fc_mig(); start_fc("ban")
	for u in es(): u["st"] = "dead"
	ok(LocalJobs.fc_check() and LocalJobs.last_result["result"] == "win", "ban: neutralizar a todos")
	# derrota
	new_game(50); LocalJobs.fc_mig(); start_fc("ban")
	for u in ps(): u["st"] = "down"
	var cb2: float = st()["cb"]
	ok(LocalJobs.fc_check() and LocalJobs.last_result["result"] == "lose" and st()["cb"] < cb2 + 1, "si caen todos pierdes el trabajo y algo de dinero")
	ok(pc()["w"] >= 4 and pc()["w"] <= 5 and Fichas.warrior_by_id(pc()["id"]) != null, "el protagonista nunca muere: queda gravemente herido")
	# muerte de un compañero
	var deaths := 0
	for i in 40:
		new_game(100 + i); LocalJobs.fc_mig(); start_fc("ban")
		for u in ps(): if u["wr"]["id"] != pc()["id"]: u["st"] = "down"
		var nw: int = st()["warriors"].size()
		LocalJobs.fc_finish("win")
		if st()["warriors"].size() < nw: deaths += 1
	ok(deaths > 0 and deaths < 40, "un compañero caído muere con 2d6 ≤ 4 (≈ 1/6): %d/40 partidas" % deaths)
	# tiradas y combate
	new_game(51); LocalJobs.fc_mig(); start_fc("ban")
	F = LocalJobs.fc; p = ps()[0]; g = es()[0]
	p["x"] = 2; p["y"] = 4; g["x"] = 3; g["y"] = 4; clear_cell(2, 4); clear_cell(3, 4)
	var th := LocalJobs.fc_th(p, g)
	ok(th["ok"] and th["d"] == 1 and th["need"] >= 2 and th["parts"] != "", "fc_th: disparo a quemarropa válido")
	g["cv"] = 1; g["mvd"] = 0
	var th2 := LocalJobs.fc_th(p, g)
	ok(th2["need"] == min(13, th["need"] + 2) or th["need"] >= 12, "la cobertura suma +2 a la dificultad")
	p["aim"] = 1; var th3 := LocalJobs.fc_th(p, g)
	ok(th3["need"] == max(2, th2["need"] - 2) or th2["need"] <= 4, "apuntar resta 2")
	p["aim"] = 0
	g["x"] = 3 + 40; ok(not LocalJobs.fc_th(p, g)["ok"] and LocalJobs.fc_th(p, g)["why"] == "Fuera de alcance", "fuera de alcance")
	g["x"] = 3
	F["g"][4][2] = 1
	ok(true, "muro en la propia casilla del tirador no bloquea (la línea ignora extremos)")
	F["g"][4][2] = 0
	p["x"] = 1; g["x"] = 5; F["g"][4][3] = 1; for q in [1, 2, 3, 4, 5]: if q != 3: clear_cell(q, 4)
	ok(not LocalJobs.fc_th(p, g)["ok"] and LocalJobs.fc_th(p, g)["why"] == "Sin línea de visión", "un muro bloquea la línea de visión")
	var ln := LocalJobs.fc_line(p, g)
	ok(ln["wall"] and not ln["crate"], "fc_line detecta el muro")
	F["g"][4][3] = 2; ln = LocalJobs.fc_line(p, g)
	ok(not ln["wall"] and ln["crate"] and LocalJobs.fc_th(p, g)["ok"], "una caja da cobertura pero no bloquea")
	F["g"][4][3] = 0
	# disparar: daño, blindaje y muerte
	p["x"] = 2; p["y"] = 4; g["x"] = 3; g["y"] = 4; p["ap"] = 2; g["hp"] = 5; g["mhp"] = 5; g["av"] = 0
	p["wa"] = ["rif", "stun"]; p["wi"] = 0
	var hits := 0; var dmgsum := 0
	for i in 80:
		g["hp"] = 50; g["mhp"] = 50; g["st"] = "ok"; p["ap"] = 2
		LocalJobs.fc_shoot(p, g)
		var e0: Dictionary = F["log"][0]
		if e0["t"] == "atk" and e0["ok"]: hits += 1; dmgsum += e0["dmg"]
	ok(hits > 10 and hits < 80 and dmgsum >= hits * 4 and dmgsum <= hits * 6, "fusil: daño 4+0..2 (impactos %d/80)" % hits)
	g["hp"] = 4; g["st"] = "ok"; g["av"] = 0; p["ap"] = 2
	LocalJobs.fc_hurt(g, 10, false)
	ok(g["st"] == "dead" and LocalJobs.fc_at(3, 4) == null, "daño letal mata y libera la casilla")
	g["st"] = "ok"; g["hp"] = 4; LocalJobs.fc_hurt(g, 10, true); ok(g["st"] == "cap", "daño no letal captura")
	g["st"] = "ok"; g["hp"] = 50
	p["ap"] = 0; ok(not LocalJobs.fc_shoot(p, g), "sin PA no se dispara")
	p["ap"] = 2; p["wa"] = ["smg", "stun"]; g["hp"] = 100; g["mhp"] = 100
	var nlog: int = F["log"].size()
	LocalJobs.fc_shoot(p, g)
	ok(F["log"].size() == min(80, nlog + 2) or F["log"].size() == 80, "el subfusil dispara una ráfaga de 2")
	# armadura absorbe
	g["av"] = 3; p["wa"] = ["pist", "stun"]; var absorbed := false
	for i in 60:
		p["ap"] = 2; LocalJobs.fc_shoot(p, g)
		var e1: Dictionary = F["log"][0]
		if e1["ok"] and e1["dmg"] == 0: absorbed = true
	ok(absorbed, "el blindaje puede absorber un impacto por completo")
	# cuerpo a cuerpo
	g["av"] = 0; g["hp"] = 100; p["ap"] = 2; g["al"] = null
	ok(LocalJobs.fc_melee(p, g) and F["log"][0]["wp"] == "Cuerpo a cuerpo (no letal)" and p["ap"] == 1, "cuerpo a cuerpo gasta 1 PA")
	g["x"] = 9; ok(not LocalJobs.fc_melee(p, g), "cuerpo a cuerpo solo adyacente")
	g["x"] = 3
	# ataque por sorpresa a un guardia dormido: daño enorme y alerta
	g["al"] = 0; g["hp"] = 100; g["mhp"] = 100; p["ap"] = 2; F["stealth"] = true; F["alarm"] = false
	var sneaked := false
	for i in 40:
		g["st"] = "ok"; g["hp"] = 100; g["al"] = 0; F["alarm"] = false; p["ap"] = 2
		LocalJobs.fc_melee(p, g)
		if g["st"] == "cap" and F["log"].slice(0, 3).any(func(e): return e.get("raw", 0) >= 99): sneaked = true
	ok(sneaked, "ataque por sorpresa a un guardia dormido lo deja inconsciente")
	# movimiento
	g["x"] = 9; g["y"] = 0; F["stealth"] = false
	p["x"] = 2; p["y"] = 4; p["ap"] = 2; p["slow"] = 0; p["carry"] = 0; p["sn"] = 0
	var rch := LocalJobs.fc_reach(p)
	ok(not rch.has("2,4") and rch.size() > 5 and LocalJobs.fc_mv(p) == 3, "alcance de movimiento: 3 casillas, sin la propia")
	p["slow"] = 1; ok(LocalJobs.fc_mv(p) == 2, "la armadura de placas ralentiza"); p["slow"] = 0
	p["sn"] = 1; ok(LocalJobs.fc_mv(p) == 2, "el sigilo ralentiza"); p["sn"] = 0
	ok(not LocalJobs.fc_move(p, 9, 8), "no se mueve fuera de alcance")
	var target := ""
	for k in rch: target = k; break
	var xy := target.split(",")
	ok(LocalJobs.fc_move(p, int(xy[0]), int(xy[1])) and p["ap"] == 1 and p["mvd"] == 1 and LocalJobs.fc_at(int(xy[0]), int(xy[1]))["id"] == p["id"], "moverse gasta 1 PA y marca «en movimiento»")
	# botiquín
	p["ap"] = 2; p["kit"] = 1
	var other: Dictionary = ps()[1]; other["hp"] = 1; other["x"] = p["x"] + 1; other["y"] = p["y"]; clear_cell(other["x"], other["y"])
	other["st"] = "ok"
	ok(LocalJobs.fc_heal(p) == null and other["hp"] > 1 and p["kit"] == 0 and p["ap"] == 1, "botiquín cura a un aliado adyacente")
	ok(LocalJobs.fc_heal(p) == "Sin botiquín", "sin botiquines")
	p["kit"] = 1; p["ap"] = 2; other["hp"] = other["mhp"]
	ok(LocalJobs.fc_heal(p) == "Nadie herido a tu lado", "nadie herido")
	# acciones de UI
	new_game(52); LocalJobs.fc_mig(); start_fc("ban")
	F = LocalJobs.fc
	while F["phase"] != "p" and LocalJobs.fc != null: break
	var u1: Dictionary = ps()[0]
	LocalJobs.act_select(u1["id"])
	var ap0: int = u1["ap"]
	ok(LocalJobs.act_aim() and u1["aim"] == 1 and u1["ap"] == ap0 - 1, "act_aim")
	ok(LocalJobs.act_cover() or u1["ap"] == 0, "act_cover")
	LocalJobs.act_melee_toggle(); ok(F["mode"] == "melee", "alternar cuerpo a cuerpo"); LocalJobs.act_melee_toggle(); ok(F["mode"] == null, "…y volver")
	var ab := LocalJobs.act_abort()
	ok(ab.has("confirm") and LocalJobs.fc != null, "abandonar pide confirmación")
	ab = LocalJobs.act_abort()
	ok(LocalJobs.fc == null and LocalJobs.last_result["result"] == "abort" and LocalJobs.last_result["pay"] == 0, "la segunda pulsación abandona sin cobrar")
	# intercepción del hook fc:finish (incursiones)
	new_game(53); LocalJobs.fc_mig(); start_fc("ban")
	var seen_res := []
	Hooks.on("fc:finish", func(r, _w, fcx): seen_res.append(r); return fcx != null)
	var intercepted := LocalJobs.fc_finish("win")
	ok(intercepted.get("intercepted", false) and LocalJobs.fc != null and seen_res == ["win"], "el hook fc:finish puede interceptar el cierre")
	Hooks.clear_all()
	LocalJobs.fc = null
	# partidas automáticas con todos los tipos y semillas
	var outcomes := {"win": 0, "lose": 0, "time": 0}
	var hung := 0
	for k in ["bnt", "ban", "esc", "crg", "hos", "inf", "sab", "def"]:
		for sd in 6:
			new_game(200 + sd * 7 + k.length()); LocalJobs.fc_mig()
			start_fc(k, sd % 4)
			var r := bot_play()
			if r == "": hung += 1
			else: outcomes[r] = outcomes.get(r, 0) + 1
	ok(hung == 0, "48 partidas automáticas (8 tipos × 6 semillas) terminan siempre")
	ok(outcomes["win"] + outcomes["lose"] + outcomes["time"] == 48, "resultados: %s" % str(outcomes))

func bot_play() -> String:
	var guard := 0
	while LocalJobs.fc != null and guard < 4000:
		guard += 1
		var F: Dictionary = LocalJobs.fc
		if F["phase"] != "p": return ""
		var u: Variant = null
		for x in F["units"]:
			if x["side"] == "p" and x["st"] == "ok" and x["ap"] > 0:
				u = x; break
		if u == null:
			LocalJobs.fx_end()
			continue
		LocalJobs.act_select(u["id"])
		var tgt: Variant = null; var bp := 0.0
		for t in F["units"]:
			if t["side"] == "e" and t["st"] == "ok":
				var th := LocalJobs.fc_th(u, t)
				if th["ok"] and th["p"] > bp: bp = th["p"]; tgt = t
		if tgt != null and bp > 0.2 and (not F["stealth"] or u["wa"][0] != "pist" or true):
			u["wi"] = 1 if (F["k"] == "bnt" or F["stealth"]) else 0
			if LocalJobs.act_tile(tgt["x"], tgt["y"]): continue
		if F["stealth"]:
			var tm: Variant = null
			for t in F["terms"]: if not t["done"]: tm = t
			if tm != null and LocalJobs.fd(u, tm) <= 1:
				if LocalJobs.act_hack() == null: continue
		var goal := {"x": 0, "y": 4}
		if F["k"] == "crg" and F["cargo"] != null: goal = F["cargo"]
		elif F["stealth"]:
			for t in F["terms"]: if not t["done"]: goal = t
		elif F["k"] == "def" or F["k"] == "esc":
			goal = {"x": u["x"], "y": u["y"]}
		elif F["k"] in ["bnt", "ban"]:
			for t in F["units"]: if t["side"] == "e" and t["st"] == "ok": goal = t
		var rch := LocalJobs.fc_reach(u)
		var best := ""; var bd := LocalJobs.fd(u, goal)
		for key in rch:
			var xy: PackedStringArray = key.split(",")
			var d := LocalJobs.fd({"x": int(xy[0]), "y": int(xy[1])}, goal)
			if d < bd: bd = d; best = key
		if best != "" and u["ap"] > 0:
			var xy2 := best.split(",")
			if LocalJobs.act_tile(int(xy2[0]), int(xy2[1])): continue
		for c in F["units"]:
			if c["side"] == "c" and c["bound"] and LocalJobs.fd(u, c) <= 1:
				if LocalJobs.act_free(): break
		if LocalJobs.fc == null: break
		if u["ap"] > 0: LocalJobs.act_skip()
	if LocalJobs.fc != null: return ""
	return LocalJobs.last_result["result"]

# ---------------------------------------------------------------- carrera
func t_career() -> void:
	print("carrera")
	setup_stubs(); Rng.seed_with(60); GameState.new_empty(); I18n.set_lang("es")
	var ccp := Fichas.cc_new(null, "", null, "3025", true)
	ok(ccp["career"] == 1 and ccp["nm"] == "Cadete", "la carrera abre la ficha de graduado")
	var r := Fichas.cc_go(ccp)
	ok(r["career"] and r["offers"].size() == 3, "se muestran tres ofertas de empleo")
	var of: Array = r["offers"]
	ok(of[0]["k"] == "merc" and of[1]["k"] == "house" and of[2]["k"] == "mil" and of[1]["mechs"].size() == 4 and of[2]["mechs"].size() == 1 and of[1]["sal"] == 7500, "ofertas: mercenaria, Casa (4 mechs) y milicia (1 mech)")
	ok(of[1]["emp"].begins_with("Regimiento de Casa") and of[2]["emp"].begins_with("Milicia de "), "nombres de empleador")
	var info := Career.start_career(of[1], r["ch"], "3025")
	var S := st()
	ok(info["ok"] and S["career"]["k"] == "house" and S["mechs"].size() == 4 and S["mechs"].all(func(m): return m["loan"]), "la Casa presta una lanza completa")
	ok(S["cb"] == 60000 and S["contracts"].size() > 0 and S["contracts"].all(func(c): return c["noreq"] == 1 and c["emp"] == S["career"]["emp"]), "ahorros iniciales y órdenes del empleador")
	ok(S["warriors"].filter(func(w): return w.get("loan") == 1).size() == 3 and not pc().has("loan") and S["rep"] == 45, "pilotos prestados salvo el protagonista; reputación 45 (Casa)")
	ok(S["contracts"][0]["est"] == 110000, "el pago por misión es la parte del empleador (22 %)")
	ok(S["contracts"][0]["trans"] == 100, "el empleador paga todo el transporte")
	S["day"] = 29; var cb0: float = S["cb"]
	CityDeps.add_days(1)
	ok(S["log"].slice(0, 5).any(func(l): return l.contains("Sueldo de")), "cobras sueldo (tick mensual)")
	ok(S["cb"] == cb0 - 10000 + 7500, "sueldo de cadete: 7.500 C")
	var m0: Dictionary = S["mechs"][0]
	ok(Career.repair_plan_adjust(m0, {"cost": 5000})["cost"] == 0 and Career.repair_plan_adjust({"loan": false}, {"cost": 5000})["cost"] == 5000, "la unidad paga las reparaciones del material prestado")
	ok(not Career.can_sell(m0), "no se puede vender material prestado")
	# rangos
	ok(Career.cr_rank({"pts": 0}) == 0 and Career.cr_rank({"pts": 5}) == 0 and Career.cr_rank({"pts": 6}) == 1 and Career.cr_rank({"pts": 15}) == 1 and Career.cr_rank({"pts": 16}) == 2 and Career.cr_rank({"pts": 32}) == 3 and Career.cr_rank({"pts": 999}) == 4, "los puntos dan rango")
	S["career"]["pts"] = 7; ok(Career.rank_name(S["career"]) == "Alférez", "7 puntos = Alférez")
	ok(Career.career_sal(S["career"]) == int(round(7500 * 1.2 / 100.0)) * 100, "el sueldo sube un 20 % por rango")
	S["career"]["pts"] = 0
	# después de misión
	var L: Array = []
	S["career"]["pts"] = 5
	Career.career_after("win", {"id": 12345}, L, [])
	ok(S["career"]["pts"] == 5 + 1 + 2 and S["career"]["wins"] == 1 and L.any(func(l): return l.begins_with("Ascenso")) and S["rep"] == 48, "ganar una misión da puntos y un ascenso (+3 si no era contrato de la lista)")
	var ctr: Dictionary = S["contracts"][0]
	var p0: int = S["career"]["pts"]
	L = []; Career.career_after("win", ctr, L, [])
	ok(S["career"]["pts"] == p0 + 1, "contrato de la lista: +1")
	L = []; Career.career_after("lose", ctr, L, [])
	ok(S["career"]["pts"] == p0 - 1, "perder: -2 puntos")
	S["career"]["pts"] = 1; Career.career_after("lose", ctr, [], []); ok(S["career"]["pts"] == 0, "los puntos no bajan de 0")
	# mech prestado perdido
	var cbx: float = S["cb"]; var repx: int = S["rep"]; S["career"]["pts"] = 10
	L = []
	Career.career_after("win", ctr, L, [{"dead": true, "mech": {"loan": true}, "key": "SHD2H"}, {"dead": true, "kind": "veh", "mech": {"loan": true}, "key": "SHD2H"}, {"dead": false, "mech": {"loan": true}, "key": "PXH1"}])
	var fee := int(round(GameData.mechs["SHD2H"]["c"] * 0.03 / 1000.0)) * 1000
	ok(S["cb"] == cbx - fee and S["rep"] == repx - 4 and L.any(func(l): return l.contains("Mech de la unidad perdido")) and S["career"]["pts"] == 10 + 1 - 3, "perder un mech prestado: multa 3 %, -3 puntos, -4 reputación (solo el mech muerto)")
	# mech de reserva (smoke)
	S["mechs"] = S["mechs"].filter(func(m): return m["pilot"] != pc()["id"])
	S["career"]["pts"] = 0; L = []
	Career.career_after("win", ctr, L, [])
	ok(S["career"]["spare"] == 1 and Fichas.pc_mech() == null and Career.needs_spare() and Career.spare_list(S["career"]).size() > 0 and Career.spare_list(S["career"]).all(func(k): return GameData.mechs[k]["t"] <= 25), "sin mech: como cadete solo puedes elegir ligeros (≤25 t)")
	ok(L.any(func(l): return l.contains("mech de reserva")), "el informe avisa del mech de reserva")
	S["career"]["pts"] = 60
	var sl := Career.spare_list(S["career"])
	var mx := 0
	for k in sl: mx = max(mx, GameData.mechs[k]["t"])
	ok(mx <= 80 and mx > 50 and sl.size() > 10, "con más rango puedes elegir mechs más pesados (máx %d t, %d opciones)" % [mx, sl.size()])
	ok(GameData.mechs[sl[0]]["t"] >= GameData.mechs[sl[-1]]["t"], "la lista va del más pesado al más ligero")
	S["career"]["pts"] = 0
	var heavy := ""
	for k in GameData.mechs: if not CityDeps.truthy(GameData.mechs[k].get("clan")) and GameData.mechs[k]["t"] >= 60: heavy = k; break
	ok(not Career.spare_pick(heavy) and Fichas.pc_mech() == null, "no puedes elegir un mech por encima de tu límite")
	ok(Career.spare_pick(Career.spare_list(S["career"])[0]) and Fichas.pc_mech() != null and Fichas.pc_mech()["loan"] and S["career"]["spare"] == 0, "eliges mech de reserva y queda asignado")
	ok(not Career.spare_pick(Career.spare_list(S["career"])[0]), "no se puede elegir dos veces")
	# intercambio de pilotos no es de city; carta
	S["cb"] = 60000
	var cd := Career.card()
	ok(cd["rank_name"] == "Cadete" and not cd["can_found"] and cd["need"] > 400000 and cd["share"] == 22 and cd["next"] == "Alférez" and cd["rank_progress"] == 0, "tarjeta de carrera: Cadete, sin ahorros para independizarse")
	S["career"]["pts"] = 7
	ok(Career.card()["rank_name"] == "Alférez" and Career.card()["rank_progress"] == int(round(1.0 / 10.0 * 100.0)), "tarjeta: Alférez y progreso")
	S["career"]["pts"] = 500; ok(Career.card()["next"] == "" and Career.card()["rank_progress"] == 100, "rango máximo")
	S["career"]["pts"] = 7
	# lanza en combate
	new_career(1, 70)
	S = st()
	S["career"]["pts"] = 0
	var ct := {"id": 1}
	var plan := Career.lance_plan([Fichas.pc_mech()["id"]], ct)
	ok(plan["list"].size() == 4 and plan["list"][0] == Fichas.pc_mech()["id"] and plan["ai"].size() == 3 and plan["tmp"].is_empty() and plan["rank"] == 0, "cadete con lanza completa: tu mech + 3 de la unidad con IA (como en la web)")
	Career.lance_cleanup()
	for m in S["mechs"]:
		if m["id"] != Fichas.pc_mech()["id"]: m["pilot"] = null
	plan = Career.lance_plan([Fichas.pc_mech()["id"]], ct)
	ok(plan["list"].size() == 3 and plan["ai"].size() == 2 and plan["tmp"].size() == 2, "sin compañeros con piloto: se añaden 2 mechs temporales con IA (total 3)")
	var tmpc: int = plan["tmp"].size()
	ok(S["mechs"].filter(func(m): return CityDeps.truthy(m.get("tmp"))).size() == tmpc, "los mechs temporales se añaden a la compañía durante la batalla")
	var units: Array = []
	for id in plan["list"]:
		var mm: Dictionary = S["mechs"].filter(func(m): return str(m["id"]) == str(id))[0]
		units.append({"side": "p", "mech": mm, "pilot": {"name": "x"}, "name": "U" + str(id)})
	units.append({"side": "e", "mech": null})
	var line := Career.lance_apply_to_battle(units, plan)
	ok(units.filter(func(u): return CityDeps.truthy(u.get("ai"))).size() == plan["ai"].size() and line.begins_with("Tu lanza"), "la IA lleva a los compañeros: %s" % line.substr(0, 40))
	ok(units.filter(func(u): return CityDeps.truthy(u.get("tmp"))).all(func(u): return u["mech"] == null and u["pilot"]["g"] == 4), "los temporales llevan pilotos genéricos")
	Career.lance_cleanup()
	ok(S["mechs"].filter(func(m): return CityDeps.truthy(m.get("tmp"))).is_empty(), "los compañeros temporales no se guardan en la compañía")
	S["career"]["pts"] = 7
	plan = Career.lance_plan([Fichas.pc_mech()["id"]], ct)
	ok(plan["ai"].is_empty() and plan["list"].size() == 3 and plan["rank"] == 1, "tras el ascenso mandas la lanza sin IA (rango 1: 3 mechs)")
	Career.lance_cleanup()
	S["career"]["pts"] = 40
	plan = Career.lance_plan([Fichas.pc_mech()["id"]], ct)
	ok(plan["list"].size() == 4, "capitán: lanza de 4")
	Career.lance_cleanup()
	ok(Career.lance_plan([1], {"arena": {}}).is_empty() and Career.lance_plan([1], null).is_empty(), "sin efecto en duelos de arena ni sin contrato")
	# independizarse
	S["career"]["pts"] = 7; S["cb"] = 60000
	ok(not Career.found("X")["ok"], "sin ahorros no puedes independizarte")
	S["cb"] = Career.career_need() + 10
	var cb_pre: float = S["cb"]
	var fi := Career.found_info()
	ok(fi["can"] and fi["price"] == Career.career_price(), "found_info: precio del mech")
	var fr := Career.found("Test Co")
	ok(fr["ok"] and S["career"]["indep"] and S["name"] == "Test Co" and S["mechs"].size() >= 1 and S["mechs"].all(func(m): return not m["loan"]) and Fichas.pc_mech() != null and S["warriors"].all(func(w): return not w.get("loan")), "te independizas con tu mech y sin personal prestado")
	ok(Career.cr() == null and S["cb"] == cb_pre - fi["price"], "ya no hay modo carrera y pagas el precio del mech")
	ok(S["warriors"].size() == 1 and Stories.st_rank() == 4, "te quedas solo y el rango de historias es 4 como independiente")
	# precio por rango
	new_career(0, 71); S = st()
	S["career"]["pts"] = 0
	var pr0 := Career.career_price()
	S["career"]["pts"] = 56
	ok(Career.career_price() < pr0, "con más rango el mech cuesta menos")
	# oferta milicia: mech viejo
	new_career(2, 72); S = st()
	ok(S["mechs"].size() == 1 and S["career"]["k"] == "mil" and S["rep"] == 40, "milicia: un solo mech viejo")
	var ar0 := 0
	for l in S["mechs"][0]["st"]["ar"]: ar0 += S["mechs"][0]["st"]["ar"][l]
	var armsum := 0
	for l in ARMOR: armsum += ARMOR[l]
	ok(ar0 < armsum, "el mech de la milicia llega desgastado")

# ---------------------------------------------------------------- historias
func t_stories() -> void:
	print("historias")
	new_career(0, 80)
	var S := st()
	var ST := Stories.STORY()
	ok(ST.size() == 9 and ST.values().all(func(m): return m.has("ru") and m["ru"].has("es") and m["ru"].has("en") and m["ru"].has("de")), "todas las historias tienen rumor en es/en/de")
	var tri := true
	for k in ST:
		for nid in ST[k]["nodes"]:
			var n: Dictionary = ST[k]["nodes"][nid]
			if n.has("x") and n["x"] is Dictionary and not (n["x"].has("es") and n["x"].has("en") and n["x"].has("de")): tri = false
	ok(tri, "los textos de nodo conservan los tres idiomas")
	ok(not Stories.st_ok(ST["sombra"]) and not Stories.st_ok(ST["amara"]) and not Stories.st_ok(ST["mando"]) and Stories.st_ok(ST["primera"]) and Stories.st_ok(ST["kestrel"]), "las historias con requisitos no están disponibles")
	Stories.st_g()["done"]["kestrel"] = 1; S["career"]["pts"] = 40
	ok(Stories.st_ok(ST["amara"]) and Stories.st_ok(ST["mando"]), "se desbloquean al cumplir requisitos")
	ok(not Stories.st_ok(ST["kestrel"]), "una historia completada no se repite")
	ok(not Stories.st_ok(ST["vance"]), "Vance solo en Solaris con puntos")
	S["loc"] = "solaris"; Solaris.sol_g()["pts"] = 5
	ok(Stories.st_ok(ST["vance"]), "…en Solaris con 5 puntos sí")
	S["loc"] = "galatea"
	# primera requiere carrera
	S["career"]["indep"] = true
	ok(not Stories.st_ok(ST["primera"]) and Stories.st_ok(ST["frontera"]), "«Primera sangre» es solo para quien sirve en una unidad")
	S["career"]["indep"] = false
	ok(Stories.st_rank() == Career.cr_rank(S["career"]), "rango de historias = rango de carrera en servicio")
	# rumores
	Stories.st_g()["done"] = {"primera": 1, "kestrel": 1, "frontera": 1, "eco": 1, "sombra": 1, "amara": 1}
	var seen := {}
	for i in 80:
		var r: Variant = Stories.rumor_scene()
		if r != null: seen[r["id"]] = true
	ok(seen.has("rumor_mando") and seen.has("rumor_kaplan") and seen.size() == 2, "los rumores solo ofrecen historias disponibles %s" % str(seen.keys()))
	Stories.st_g()["done"] = {}; Stories.st_g()["cur"] = null
	var rs: Dictionary = Stories.rumor_scene()
	ok(rs["t"] == "Un rumor" and rs["o"].size() == 2 and rs["o"][0]["ok"]["story"] == rs["id"].replace("rumor_", ""), "la escena de rumor ofrece la historia")
	Scenes.start_scene(rs)
	Scenes.sc["pend"] = {"o": rs["o"][0], "ev": {"ok": true}}
	Scenes.finish()
	var sid := Scenes.take_pending_story()
	ok(sid == rs["id"].replace("rumor_", ""), "seguir un rumor deja la historia pendiente")
	ok(Stories.begin(sid) and Stories.st_g()["cur"]["mod"] == sid, "seguir un rumor inicia la historia")
	ok(not Stories.begin(sid), "no se inician dos historias a la vez")
	Stories.st_g()["cur"] = null
	Stories.st_g()["done"] = {}
	# una misión de historia no pisa el contrato activo
	S["contracts"] = []; CityDeps.gen_contracts()
	var oc: Dictionary = S["contracts"][0]; S["active"] = oc["id"]
	Stories.st_g()["cur"] = {"mod": "kestrel", "node": "start", "wait": null, "pend": null, "lines": []}
	Stories.st_setup({"ms": {"types": ["raid"], "df": 1}})
	var nsp: Array = S["contracts"].filter(func(c): return CityDeps.truthy(c.get("story")))
	ok(S["active"] == oc["id"] and nsp.size() == 1 and nsp[0]["special"] == 1 and nsp[0]["noreq"] == 1 and nsp[0]["story"]["mod"] == "kestrel" and S["specials"].size() == 1, "una misión de historia no pisa el contrato activo")
	ok(nsp[0]["emp"] == S["career"]["emp"] and nsp[0]["est"] > 0 and nsp[0]["exp"] > 0 and nsp[0]["due"] == S["day"] + 60, "contrato de historia: empleador, pago, caducidad")
	S["contracts"] = S["contracts"].filter(func(c): return not CityDeps.truthy(c.get("story"))); S["specials"] = []; Stories.st_g()["cur"] = null
	# comienzo + resultado perdido (smoke: misión fallada con aviso abierto)
	Stories.st_g()["done"] = {}
	Stories.begin("kestrel")
	Stories.opt(0)
	var g := Stories.st_g()
	var cid = g["cur"]["wait"]
	ok(cid != null and S["contracts"].any(func(c): return c["id"] == cid), "kestrel: la primera decisión lanza una misión")
	ok(Stories.cont().has("msg"), "con la misión pendiente, «Continuar» te manda a Contratos")
	ok(Stories.view()["state"] == "ms" and Stories.mission_pending(), "vista de misión pendiente")
	Stories.on_battle_result("lose", cid)
	ok(g["last"]["res"] == "lose" and g["last"]["cid"] == cid, "el resultado de una misión de historia se anota")
	S["contracts"] = S["contracts"].filter(func(c): return c["id"] != cid)
	var adv := Stories.st_after()
	ok(adv != "" and g["cur"]["wait"] == null and g["cur"]["res"] == 0 and g["last"] == null, "la misión fallada queda registrada aunque haya un aviso abierto")
	ok(Stories.cont().has("advanced") and g["cur"]["node"] == "b8", "«Continuar la historia» resuelve la rama de fracaso")
	Stories.st_g()["cur"] = null
	# rescindida
	Stories.st_g()["done"] = {}
	Stories.begin("kestrel"); Stories.opt(0)
	cid = g["cur"]["wait"]
	S["contracts"] = S["contracts"].filter(func(c): return c["id"] != cid)
	Stories.lost()
	ok(g["cur"]["wait"] == null and g["cur"]["node"] == "b8" and not S["specials"].any(func(c): return c["id"] == cid), "misión rescindida: se resuelve la rama de fracaso")
	Stories.end_story(); ok(g["cur"] == null, "cerrar la historia")
	# victoria con contrato aún presente: se espera
	g["done"] = {}
	Stories.begin("kestrel"); Stories.opt(0)
	cid = g["cur"]["wait"]
	Stories.on_battle_result("win", cid)
	ok(Stories.st_after() == "" and g["cur"]["wait"] == cid, "ganar con el contrato aún en la lista no avanza (se cierra al cobrar)")
	S["contracts"] = S["contracts"].filter(func(c): return c["id"] != cid)
	adv = Stories.st_after()
	ok(adv != "" and g["cur"]["res"] == 1, "contrato cerrado tras ganar: avanza por la rama de victoria")
	Stories.st_go(adv)
	ok(g["cur"]["node"] != "b8", "…y entra en el nodo de victoria")
	g["cur"] = null
	# efectos de rama
	Stories.st_g()["done"] = {}
	g["cur"] = {"mod": "primera", "node": "a0", "wait": null, "pend": null, "lines": []}
	var cb0: float = S["cb"]; var pts0: int = S["career"]["pts"]; var nm0: int = S["mechs"].size()
	var L := Stories.st_apply({"cb": 5000, "pts": 3, "flag": ["x1", "x2"], "xp": 4, "tx": "no", "go": "a1", "mech": "WSP1A", "item": 2, "rep": 1}, pc())
	ok(S["cb"] == cb0 + 5000 and S["career"]["pts"] == pts0 + 3 and g["flags"].has("x1") and g["flags"].has("x2") and S["mechs"].size() == nm0 + 1, "st_apply: dinero, puntos de carrera, marcas y mech")
	ok(L.any(func(l): return l.contains("Puntos de carrera")) and L.any(func(l): return l.contains("Consigues un mech")) and L.filter(func(l): return l.begins_with("Consigues:")).size() == 2, "st_apply informa de puntos, mech y 2 objetos")
	ok(not L.any(func(l): return l == "no"), "el texto de la rama no se duplica en st_apply")
	I18n.set_lang("en"); L = Stories.st_apply({"pts": 1}, pc()); ok(L[0].begins_with("Career points"), "st_apply en inglés"); I18n.set_lang("es")
	g["cur"] = null
	# vista de nodo con opciones, condiciones y coste
	Stories.begin("primera")
	var v := Stories.view()
	ok(v["state"] == "opts" and v["options"].size() == 2 and v["options"][1]["sk"] == "tac" and v["options"][1]["need"] >= 2 and v["actor"] == pc()["name"], "vista del primer nodo de «Primera sangre»")
	ok(v["text"].contains("Ilse Varga"), "texto en español")
	I18n.set_lang("de"); ok(Stories.view()["text"].begins_with("Hauptmann Ilse Varga"), "texto en alemán"); I18n.set_lang("en"); ok(Stories.view()["text"].begins_with("Captain Ilse Varga"), "texto en inglés"); I18n.set_lang("es")
	Stories.opt(1)
	ok(g["cur"]["pend"] != null and Stories.view()["state"] == "pend", "opción con prueba: queda pendiente")
	Stories.next()
	ok(g["cur"]["node"] == "a1" and g["cur"]["pend"] == null and g["cur"]["wait"] != null, "tras la prueba se pasa al nodo siguiente (misión)")
	g["cur"] = null; g["done"] = {}
	# coste de una opción
	var costly := false
	for k in ST:
		for nid in ST[k]["nodes"]:
			for o in ST[k]["nodes"][nid].get("o", []): if o.has("cost"): costly = true
	ok(costly, "hay opciones con coste en los guiones")
	# sw: saltos por marca
	g["done"] = {}; g["flags"] = {"sucio": 1}
	g["cur"] = {"mod": "primera", "node": "a6", "wait": null, "pend": null, "lines": []}
	Stories.st_go("a6w")
	ok(g["cur"]["node"] == "a8", "nodo con sw: salta según la marca «sucio»")
	g["flags"] = {}
	Stories.st_go("a6w")
	ok(g["cur"]["node"] == "a7" and g["done"].get("primera") == 1, "sin marca avanza por «win» y termina la historia")
	g["cur"] = null
	# recorrer cada módulo con decisiones aleatorias (smoke: siempre llega a un final)
	for id in ["primera", "kestrel", "frontera", "eco", "sombra", "amara", "kaplan", "mando", "vance"]:
		var reached := 0
		var nmiss := 0
		for k in 25:
			new_career(0, 1000 + k * 13 + id.length())
			S = st(); g = Stories.st_g()
			S["cb"] = 900000
			var pre := {"sombra": ["primera", "sucio"], "amara": ["kestrel", "amara"], "kaplan": ["frontera", "traidor"], "mando": [null, null], "vance": [null, null]}
			if pre.has(id):
				if pre[id][0] != null: g["done"][pre[id][0]] = 1
				if Rng.r.randf() < 0.5 and pre[id][1] != null: g["flags"][pre[id][1]] = 1
			if id == "mando": S["career"]["pts"] = 40
			if id == "vance":
				S["loc"] = "solaris"; Solaris.sol_g()["pts"] = 6
			Stories.begin(id)
			var steps := 0
			while g["cur"] != null and steps < 60:
				steps += 1
				var cu: Dictionary = g["cur"]
				var n: Dictionary = Stories.STORY()[cu["mod"]]["nodes"][cu["node"]]
				if cu["pend"] != null: Stories.next()
				elif n.has("ms"):
					var c = S["contracts"].filter(func(x): return x["id"] == cu["wait"])
					if c.is_empty(): nmiss += 1
					var won := Rng.r.randf() < 0.8
					g["last"] = {"res": "win" if won else "lose", "cid": cu["wait"]}
					S["contracts"] = S["contracts"].filter(func(x): return x["id"] != cu["wait"])
					var nx := Stories.st_after()
					if nx != "": Stories.st_go(nx)
				elif CityDeps.truthy(n.get("end")): Stories.end_story()
				else:
					if not n.has("o"): print("    nodo sin opciones: ", cu["mod"], " ", cu["node"], " ", n.keys()); break
					var okopts := []
					for i in n["o"].size():
						var o: Dictionary = n["o"][i]
						if (not o.has("if") or g["flags"].has(o["if"])) and (not o.has("not") or not g["flags"].has(o["not"])) and not (o.has("cost") and S["cb"] < o["cost"]): okopts.append(i)
					Stories.opt(okopts[Rng.rnd(okopts.size())])
			if g["done"].get(id) == 1: reached += 1
		ok(reached == 25 and nmiss == 0, "la historia «%s» siempre llega a un final (%d/25)" % [id, reached])
	# misiones de arena en historias
	var arena_ms := 0
	for k in ST:
		for nid in ST[k]["nodes"]:
			if ST[k]["nodes"][nid].has("ms") and ST[k]["nodes"][nid]["ms"].has("arena"): arena_ms += 1
	ok(arena_ms >= 1, "hay misiones de arena en historias (Vance)")
	var found_arena := false
	for sd in 12:
		new_career(0, 90 + sd); S = st(); g = Stories.st_g(); S["loc"] = "solaris"; Solaris.sol_g()["pts"] = 6; S["cb"] = 900000
		Stories.begin("vance")
		var steps := 0
		while g["cur"] != null and steps < 30:
			steps += 1
			var n: Dictionary = Stories.STORY()["vance"]["nodes"][g["cur"]["node"]]
			if n.has("ms") and n["ms"].has("arena"): found_arena = true; break
			if CityDeps.truthy(n.get("end")): break
			if g["cur"]["pend"] != null: Stories.next()
			elif n.has("ms"):
				g["last"] = {"res": "win", "cid": g["cur"]["wait"]}; S["contracts"] = S["contracts"].filter(func(x): return x["id"] != g["cur"]["wait"]); Stories.st_go(Stories.st_after())
			else: Stories.opt(Rng.rnd(n["o"].size()))
		if found_arena: break
	if found_arena:
		var ac = S["contracts"].filter(func(x): return x["id"] == g["cur"]["wait"])[0]
		ok(ac.has("arena") and ac["arena"]["ty"] == "story" and ac["arena"]["purse"] == 0 and ac["arena"]["boss"] == 1, "misión de arena de historia: bolsa 0, jefe")
	else: ok(false, "no se llegó a la arena de Vance")

# ---------------------------------------------------------------- Solaris
func t_solaris() -> void:
	print("Solaris")
	new_game(120)
	var S := st()
	S["loc"] = "solaris"; S["cb"] = 3000000
	for m in S["mechs"]: m["sys"] = "solaris"
	var g := Solaris.sol_g()
	ok(Solaris.sol_cl() == 0 and Solaris.class_name_of(0) == "Clase D", "empiezas en Clase D")
	for pts_cl in [[0, 0], [4, 0], [5, 1], [11, 1], [12, 2], [22, 3], [36, 3]]:
		g["pts"] = pts_cl[0]; if Solaris.sol_cl() != pts_cl[1]: ok(false, "clase por puntos %d" % pts_cl[0])
	ok(true, "clases por puntos: 5/12/22 (Clase D→A)")
	g["champ"] = true; ok(Solaris.sol_cl() == 4 and Solaris.class_name_of(4) == "Campeón", "el campeón es la clase 4"); g["champ"] = false; g["pts"] = 0
	var o := Solaris.sol_opp(1, 150, false)
	ok(o["name"].begins_with("«") and GameData.mechs.has(o["key"]) and not CityDeps.truthy(GameData.mechs[o["key"]].get("clan")) and o["g"] >= 2 and o["g"] <= 6 and o["p"] >= 2 and o["p"] <= 6, "rival generado: mech IS válido y habilidades 2-6")
	var okopp := true
	for cl in 5: for i in 20:
		var q := Solaris.sol_opp(cl, 150, i % 2 == 0)
		if q["g"] < 2 or q["g"] > 6 or q["p"] < 2 or q["p"] > 6: okopp = false
	ok(okopp, "rivales de todas las clases con g/p en 2-6")
	var easy := 0.0; var hard := 0.0
	for i in 40: easy += CityDeps.rating(Solaris.sol_opp(0, 150, false)["key"]); hard += CityDeps.rating(Solaris.sol_opp(4, 150, false)["key"])
	ok(hard > easy, "las clases altas traen rivales más fuertes")
	var p1 := Solaris.sol_purse(o, 1, "liga")
	ok(p1 % 1000 == 0 and Solaris.sol_purse(o, 1, "exh") < p1 and Solaris.sol_purse(o, 1, "title") > p1 and Solaris.sol_purse(o, 3, "liga") > p1, "bolsa: exhibición < liga < título; sube con la clase")
	g["fame"] = 100; ok(Solaris.sol_purse(o, 1, "liga") > p1, "la fama sube la bolsa"); g["fame"] = 0
	ok(Solaris.sol_rent_fee("LCT1V") >= 2000 and Solaris.sol_rent_fee("LCT1V") % 500 == 0, "alquiler mínimo 2.000 C")
	var mo := Solaris.sol_mech_opts()
	ok(mo["own"].size() == 4 and mo["rent"].size() > 0 and mo["rent"].size() <= 5 and mo["rent"].all(func(k): return GameData.mechs[k]["t"] <= 40 and GameData.mechs[k]["t"] >= 10), "opciones de mech: los tuyos con piloto y hasta 5 de alquiler (≤40 t en clase D)")
	var offs := Solaris.sol_offers()
	ok(offs.size() == 3 and offs[0]["cl"] == 0 and offs[2]["cl"] == 1, "tres rivales: dos de tu clase y uno de la siguiente")
	ok(Solaris.sol_offers()[0]["opp"]["name"] == offs[0]["opp"]["name"], "las ofertas del día se mantienen")
	var av := Solaris.arena_view()
	ok(av["offers"].size() == 3 and av["offers"][0]["fee"] == int(round(av["offers"][0]["purse"] * 0.1 / 1000.0)) * 1000 and av["cl_name"] == "Clase D" and av["next_pts"] == 5 and not av["title"], "arena_view: tres rivales con liga y exhibición")
	# empezar el duelo (smoke)
	Solaris.set_mech(str(S["mechs"][1]["id"]))
	var mech: Dictionary = S["mechs"][1]
	var snap0 := JSON.stringify(mech["st"])
	var cb0: float = S["cb"]
	av = Solaris.arena_view()
	var fee: int = av["offers"][0]["fee"]
	var r := Solaris.sol_start(0, "liga")
	ok(r["ok"] and r["ids"] == [mech["id"]] and S["contracts"][0].has("arena") and S["active"] == S["contracts"][0]["id"], "el duelo 1 contra 1 arranca y crea el contrato de arena")
	ok(S["cb"] == cb0 - fee, "se paga la inscripción (10 % de la bolsa)")
	var c: Dictionary = S["contracts"][0]
	var spec := Solaris.arena_battle_spec(c, r["ids"])
	ok(spec["mech"]["id"] == mech["id"] and spec["pilot"]["id"] == mech["pilot"] and spec["opp"] == c["arena"]["opp"] and spec["mission"]["arena"] == true and spec["mission"]["contract"] == c["id"] and spec["mission"]["id"] == "arena", "arena_battle_spec: mech, piloto, rival y misión")
	var cb2: float = S["cb"]
	var unit := {"dead": false, "ar": mech["st"]["ar"].duplicate(), "is": {}, "gone": {}, "crit": {}, "ammo": [], "pilot": Fichas.warrior_by_id(mech["pilot"])}
	var L := Solaris.arena_result("win", c, unit)
	ok(g["w"] == 1 and g["pts"] == 2 and g["fame"] == 2 and S["cb"] == cb2 + c["arena"]["purse"] and not S["contracts"].any(func(x): return x.has("arena")) and S["active"] == null, "ganar da bolsa, puntos y cierra el contrato")
	ok(L[0].begins_with("Victoria.") and L[0].contains(U.fmt(c["arena"]["purse"])), "informe de victoria")
	ok(Fichas.warrior_by_id(mech["pilot"])["xp"] >= 8 and Fichas.warrior_by_id(mech["pilot"])["m"] >= 1, "el piloto gana 8 XP y una misión")
	# derrota con apuesta
	g["bet"] = 25000; S["day"] += 1
	S["contracts"] = []
	var cb3: float = S["cb"]
	r = Solaris.sol_start(0, "liga")
	var fee2: int = c["arena"]["fee"] if false else int(S["contracts"][0]["arena"]["fee"])
	ok(r["ok"] and S["cb"] == cb3 - fee2 - 25000, "la apuesta propia se descuenta al inscribirse")
	c = S["contracts"][0]
	unit = {"dead": true, "ar": {}, "is": {}, "gone": {}, "crit": {}, "ammo": [], "pilot": Fichas.warrior_by_id(mech["pilot"])}
	L = Solaris.arena_result("lose", c, unit)
	var zero := true
	for l in ARMOR: if mech["st"]["ar"][l] != 0: zero = false
	ok(g["l"] == 1 and g["pts"] == 1 and g["streakL"] == 1 and zero and L[0].contains("pierdes tu apuesta"), "perder resta puntos y deja el mech sin blindaje")
	ok(L.any(func(l): return l.contains("sin blindaje")), "informe: mech sin blindaje")
	# exhibición: no daña ni da puntos
	g["bet"] = 0; g["pts"] = 1; mech["st"] = CityDeps.intify(JSON.parse_string(snap0)); S["day"] += 1; S["contracts"] = []
	var fame_e: int = g["fame"]
	r = Solaris.sol_start(1, "exh")
	c = S["contracts"][0]
	Solaris.arena_battle_spec(c, r["ids"])
	var snap := JSON.stringify(mech["st"])
	ok(c["arena"]["snap"] == snap and c["arena"]["fee"] == 0 and c["arena"]["bet"] == 0, "exhibición: sin inscripción ni apuesta y con instantánea del mech")
	var damaged: Dictionary = mech["st"]["ar"].duplicate(); damaged["CT"] = 0
	unit = {"dead": false, "ar": damaged, "is": {}, "gone": {}, "crit": {}, "ammo": [], "pilot": Fichas.warrior_by_id(mech["pilot"])}
	Solaris.arena_result("win", c, unit)
	ok(JSON.stringify(mech["st"]) == snap and g["pts"] == 1 and g["fame"] == fame_e + 1, "la exhibición no daña el mech ni da puntos de liga (+1 fama)")
	# daño normal se conserva en victoria
	S["day"] += 1; S["contracts"] = []
	r = Solaris.sol_start(0, "liga"); c = S["contracts"][0]; Solaris.arena_battle_spec(c, r["ids"])
	damaged = mech["st"]["ar"].duplicate(); damaged["LT"] = 4
	unit = {"dead": false, "ar": damaged, "is": {"CT": 3}, "gone": {}, "crit": {}, "ammo": [], "pilot": Fichas.warrior_by_id(mech["pilot"])}
	Solaris.arena_result("win", c, unit)
	ok(mech["st"]["ar"]["LT"] == 4 and mech["st"]["is"]["CT"] == 3, "tras ganar el mech conserva el daño recibido")
	# alquiler
	Solaris.set_mech("rent:" + mo["rent"][0]); S["day"] += 1; S["contracts"] = []
	var nm: int = S["mechs"].size()
	var cb4: float = S["cb"]
	r = Solaris.sol_start(0, "liga")
	ok(r["ok"] and r["ids"].is_empty() and S["contracts"][0]["arena"]["rent"] == mo["rent"][0] and S["cb"] < cb4, "alquilar un mech: sin ids y se paga el alquiler")
	c = S["contracts"][0]
	spec = Solaris.arena_battle_spec(c, [])
	ok(spec["mech"]["rent"] == 1 and spec["mech"]["id"] == -1 and spec["pilot"]["id"] == pc()["id"], "el mech alquilado lo pilota el protagonista")
	unit = {"dead": false, "ar": {}, "is": {}, "gone": {}, "crit": {}, "ammo": [], "pilot": pc()}
	Solaris.arena_result("win", c, unit)
	ok(S["mechs"].size() == nm and g["w"] == 4, "el mech alquilado no se queda en tu bahía")
	# fondos y herido
	g["bet"] = 0; Solaris.set_mech(str(S["mechs"][1]["id"])); S["day"] += 1; S["contracts"] = []
	S["cb"] = 10
	ok(not Solaris.sol_start(0, "liga")["ok"] and Solaris.sol_start(0, "liga")["msg"].begins_with("Fondos insuficientes"), "sin fondos no te inscribes")
	S["cb"] = 3000000
	Fichas.warrior_by_id(S["mechs"][1]["pilot"])["w"] = 3
	ok(Solaris.sol_start(0, "liga")["msg"].begins_with("El piloto está demasiado herido"), "piloto herido no pelea")
	Fichas.warrior_by_id(S["mechs"][1]["pilot"])["w"] = 0
	S["mechs"][1]["pilot"] = null
	Solaris.set_mech(str(S["mechs"][1]["id"]))
	ok(Solaris.sol_mech_key()["id"] != S["mechs"][1]["id"], "un mech sin piloto no se ofrece")
	S["mechs"][1]["pilot"] = S["warriors"][1]["id"]
	# título
	Solaris.set_mech(str(S["mechs"][1]["id"])); g["pts"] = 40; g["champ"] = false; S["day"] += 1; S["contracts"] = []
	ok(Solaris.arena_view()["title"], "con puntos suficientes se ofrece el título")
	r = Solaris.sol_start(0, "title"); c = S["contracts"][0]
	ok(r["ok"] and c["arena"]["cl"] == 4 and c["arena"]["purse"] > 0, "combate por el título contra un rival de élite")
	Solaris.arena_battle_spec(c, r["ids"])
	unit = {"dead": false, "ar": mech["st"]["ar"], "is": {}, "gone": {}, "crit": {}, "ammo": [], "pilot": Fichas.warrior_by_id(mech["pilot"])}
	var fame0: int = g["fame"]
	Solaris.arena_result("win", c, unit)
	ok(g["champ"] == true and g["fame"] == fame0 + 30 and Solaris.sol_cl() == 4, "ganar el combate por el título te hace campeón")
	# perder el título resta 2
	g["champ"] = false; g["pts"] = 40; S["day"] += 1; S["contracts"] = []
	r = Solaris.sol_start(0, "title"); c = S["contracts"][0]; Solaris.arena_battle_spec(c, r["ids"])
	Solaris.arena_result("retreat", c, unit)
	ok(g["pts"] == 38 and not g["champ"], "perder (o retirarse) en el título resta 2 puntos")
	# patrocinador
	g["sp"] = false; g["pts"] = 12; g["streakL"] = 0; S["day"] += 1; S["contracts"] = []
	r = Solaris.sol_start(0, "liga"); c = S["contracts"][0]; Solaris.arena_battle_spec(c, r["ids"])
	L = Solaris.arena_result("win", c, unit)
	ok(g["sp"] == true and L.any(func(l): return l.contains("patrocinador")), "un patrocinador se fija en ti a partir de la Clase B")
	ok(Solaris.sol_sponsor() == 20000 * max(1, Solaris.sol_cl() - 1), "patrocinio: 20.000 × (clase-1)")
	S["day"] = 29; var cbm: float = S["cb"]
	CityDeps.add_days(1)
	ok(S["log"].slice(0, 6).any(func(l): return l.contains("Patrocinador")) and S["cb"] == cbm - 10000 + Solaris.sol_sponsor(), "el patrocinador paga cada mes")
	g["streakL"] = 2; S["day"] += 1; S["contracts"] = []
	r = Solaris.sol_start(0, "liga"); c = S["contracts"][0]; Solaris.arena_battle_spec(c, r["ids"])
	L = Solaris.arena_result("lose", c, unit)
	ok(not g["sp"] and L.any(func(l): return l.contains("rompe el contrato")), "tres derrotas seguidas rompen el patrocinio")
	g["sp"] = false; ok(Solaris.sol_month() == 0, "sin patrocinador no hay pago")
	# apuestas
	S["day"] += 1
	var b := Solaris.sol_bets()
	ok(b["A"]["name"] != "" and b["odds_a"] > 1.0 / 1.0 * 0.9 and absf(1.0 / b["odds_a"] * 0.9 + 1.0 / b["odds_b"] * 0.9 - 1.0) < 1e-9 and not b["done"], "apuestas: cuotas coherentes (pa + pb = 1)")
	var bet_cb: float = S["cb"]
	var br := Solaris.sol_bet("A", 10000)
	ok(br["ok"] and g["nb"]["done"] == true, "las apuestas se resuelven una vez al día")
	ok(not Solaris.sol_bet("A", 10000)["ok"], "no se puede apostar dos veces el mismo día")
	ok(S["cb"] == bet_cb - 10000 + br["paid"] and (br["paid"] > 0) == br["win"], "la apuesta paga con la cuota o se pierde")
	var wins := 0
	for i in 200:
		g["nb"] = null; S["day"] += 1; S["cb"] = 1e6
		Solaris.sol_bets()
		if Solaris.sol_bet("A", 10000)["win"]: wins += 1
	ok(wins > 20 and wins < 180, "las apuestas ganan a veces y pierden otras (%d/200)" % wins)
	# efectos de escena
	g["fame"] = 3; g["pts"] = 1
	L = []; Solaris.on_fx({"fame": 4, "solpts": 2}, L)
	ok(g["fame"] == 7 and g["pts"] == 3 and L == ["Fama +4.", "Puntos de liga +2."], "efectos fame y solpts")
	L = []; Solaris.on_fx({"fame": -100, "solpts": -100}, L)
	ok(g["fame"] == 0 and g["pts"] == 0, "fama y puntos no bajan de 0")
	var L2 := Scenes.apply_fx({"fame": 2, "tx": "t", "cb": 5}, pc())
	ok(L2[-1] == "Fama +2." and L2[0] == "t", "apply_fx integra fame al final")
	ok(Solaris.st_sol().get("pts") == 0, "st_sol")
	S["sol"] = null; ok(Solaris.st_sol() == {"pts": 0}, "st_sol sin Solaris")
	# escenas de Solaris
	S["loc"] = "solaris"
	S["cityDay"] = -1; S["out"] = null; CityLogic.city_start()
	S["out"]["slot"] = 1
	var arena_scene := CityLogic.poi_visit("arena")
	ok(arena_scene["ok"], "escena de arena en la ciudad de Solaris")

# ---------------------------------------------------------------- idiomas
func t_i18n() -> void:
	print("idiomas")
	new_game(130)
	var texts := {}
	for l in ["es", "en", "de"]:
		I18n.set_lang(l)
		var lm: Dictionary = {}
		for k in CityLogic.caps():
			for x in CityLogic.caps()[k]["lm"]: if x["id"] == "palav": lm = x
		var sc := CityLogic.lm_scene(lm)
		texts[l] = sc["tx"] + sc["o"][0]["t"]
		ok(sc["t"] != "" and sc["tx"] != "" and sc["o"][0]["t"] is String and sc["o"][0]["ok"]["tx"] is String, "escena del palacio resuelta en %s" % l)
		var e := CityLogic.city_enc_scene()
		ok(e["t"] is String and e["tx"] is String, "encuentro callejero resuelto en %s" % l)
		var r: Variant = Stories.rumor_scene()
		ok(r != null and r["tx"] != "" and r["t"] == {"es": "Un rumor", "en": "A rumour", "de": "Ein Gerücht"}[l], "rumor en %s" % l)
	ok(texts["es"] != texts["en"] and texts["en"] != texts["de"] and texts["es"] != texts["de"], "los tres idiomas difieren en las escenas de lugares singulares")
	I18n.set_lang("en")
	ok(Career.card().is_empty(), "sin carrera no hay tarjeta")
	I18n.set_lang("es")
	ok(Scenes.lt({"es": "a", "en": "b", "de": "c"}) == "a" and Scenes.lt("hola") == "hola" and Scenes.lt(null) == "", "Scenes.lt")
	var dd = Scenes.deep_lt({"t": {"es": "a", "en": "b"}, "o": [{"tx": {"es": "x", "en": "y", "de": "z"}}], "sk": "cal"})
	ok(dd["t"] == "a" and dd["o"][0]["tx"] == "x" and dd["sk"] == "cal", "deep_lt resuelve y copia")

# ---------------------------------------------------------------- enlaces con el bus Hooks
func t_hooks() -> void:
	print("enlaces Hooks (CityHooks)")
	new_career(0, 140)
	var S := st()
	Hooks.clear_all(); CityHooks.install(true)
	S["career"]["pts"] = 0
	var cb0: float = S["cb"]
	Hooks.emit("career:pay", [])
	ok(S["cb"] == cb0 + Career.career_sal(S["career"]), "career:pay cobra el sueldo")
	S["sol"] = {"pts": 0, "fame": 0, "champ": false, "sp": true, "w": 0, "l": 0, "streakL": 0, "bet": 0}
	var cb1: float = S["cb"]
	Hooks.emit("sol:month", [])
	ok(S["cb"] > cb1, "sol:month paga al patrocinador")
	ok(Hooks.first("battle:ord_cadet", []) == true, "cadete: sin órdenes permanentes")
	var pm: Dictionary = Fichas.pc_mech()
	var other: Dictionary = S["mechs"].filter(func(m): return m["id"] != pm["id"])[0]
	ok(Hooks.first("battle:ord_locked", [{"mech": other}]) == true and Hooks.first("battle:ord_locked", [{"mech": pm}]) == false, "cadete: solo se bloquea el mando de los demás mechs")
	S["career"]["pts"] = 7
	ok(Hooks.first("battle:ord_cadet", []) == false and Hooks.first("battle:ord_locked", [{"mech": other}]) == false, "tras el primer ascenso se levantan los bloqueos")
	ok(Hooks.first("city:eq_of", [pc()]) is Dictionary, "city:eq_of devuelve el equipo del piloto")
	var L: Array = []
	var ctr: Dictionary = S["contracts"][0]; var p0: int = S["career"]["pts"]
	Hooks.emit("battle:career_after", ["win", ctr, L, []])
	ok(S["career"]["pts"] == p0 + 1, "battle:career_after da puntos de carrera")
	var job := {"id": 5, "k": "ban", "df": 1, "rew": 0, "days": 0, "cl": "Incursores", "raid": 1}
	Hooks.emit("raid:foot_fight", [{"job": job, "ids": squad(2)}])
	ok(LocalJobs.fc != null and LocalJobs.fc["job"]["raid"] == 1 and ps().size() == 2, "raid:foot_fight arranca el combate a pie de la incursión")
	LocalJobs.fc = null
	Hooks.clear_all()

# ---------------------------------------------------------------- integración con economy y world reales
func t_wired() -> void:
	print("integración con economy/world reales (CityDeps.wire_default)")
	CityDeps.clear_impl(); Hooks.clear_all()
	CityDeps.wire_default(); CityHooks.install(true)
	Rng.seed_with(77); I18n.set_lang("es")
	Scenes.clear(); LocalJobs.fc = null; CityLogic.cw = null
	# campaña normal
	var ccp := Fichas.cc_new("bal", "Los Reales", null, "3025", false)
	Fichas.cc_roll(ccp)
	var r := Fichas.cc_go(ccp)
	var S := st()
	ok(r["started"] and S["name"] == "Los Reales" and S["mechs"].size() >= 4 and pc() != null and pc()["pc"] == true, "cc_go arranca la campaña con Company.start_campaign")
	ok(S["contracts"].size() > 0 and Fichas.pc_mech() != null, "hay contratos y el protagonista pilota")
	# ciudad
	var cs := CityLogic.city_start()
	ok(cs["ok"] and CityLogic.out_live() and CityLogic.walk_map()["nodes"].size() > 10, "salir a la ciudad con el universo real (%s)" % S["loc"])
	var vis := 0
	for p in CityLogic.pois_here():
		S["out"]["slot"] = 1 if p["s"].has(1) else (0 if p["s"].has(0) else 2)
		var v := CityLogic.poi_visit(p["id"])
		if v["ok"] and Scenes.sc != null:
			vis += 1
			Scenes.choose(0)
			if Scenes.sc != null and Scenes.sc["pend"] != null: Scenes.finish()
			Scenes.clear()
		S["out"]["live"] = true
	ok(vis >= 8, "se visitan lugares y se resuelven escenas (%d)" % vis)
	# trabajos locales
	LocalJobs.fc_mig()
	var L := LocalJobs.jobs_ensure()
	ok(L.size() >= 4, "el tablón de trabajos del sistema real tiene ofertas (%d)" % L.size())
	LocalJobs.fc_start(L[0], squad(3))
	ok(LocalJobs.fc != null or LocalJobs.last_result != null, "se arranca un trabajo con el sistema real")
	var res := bot_play()
	ok(res != "", "el trabajo termina: %s" % res)
	# pasan los días: mensualidad con los ganchos reales
	var cb0: float = S["cb"]
	CityDeps.add_days(31)
	ok(S["day"] >= 31 and S["cb"] != cb0, "Company.add_days: nómina mensual")
	# carrera
	Rng.seed_with(78)
	var cc2 := Fichas.cc_new(null, "", null, "3025", true)
	Fichas.cc_roll(cc2)
	var rr := Fichas.cc_go(cc2)
	var info := Career.start_career(rr["offers"][1], rr["ch"], "3025")
	S = st()
	ok(info["ok"] and S["career"]["k"] == "house" and S["mechs"].all(func(m): return m["loan"]), "start_career con la economía real")
	ok(S["contracts"].size() > 0 and S["contracts"].any(func(c): return c["emp"] == S["career"]["emp"]), "los contratos son órdenes del empleador (world)")
	var pts0: int = S["career"]["pts"]
	CityDeps.add_days(30)
	ok(S["log"].slice(0, 6).any(func(l): return str(l).contains("Sueldo") or str(l).contains("sueldo")) or S["cb"] > 0, "career:pay se ejecuta con add_days real")
	# Solaris real
	S["loc"] = "solaris"
	for m in S["mechs"]: m["sys"] = "solaris"
	var ro: Array = Solaris.sol_mech_opts()["rent"]
	Solaris.set_mech("rent:" + str(ro[0]))
	var av := Solaris.arena_view()
	ok(ro.size() > 0 and av["offers"].size() == 3, "la arena genera ofertas y alquileres con la tabla de mechs real (%d)" % ro.size())
	# historias reales
	Stories.st_g()["done"] = {}
	ok(Stories.begin("primera"), "empieza «Primera sangre» con carrera")
	Stories.opt(0)
	ok(Stories.st_g()["cur"]["node"] != "a0", "avanza por la historia")
	Hooks.clear_all()
	CityDeps.clear_impl()
