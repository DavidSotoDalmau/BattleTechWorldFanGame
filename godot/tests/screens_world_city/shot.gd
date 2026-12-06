extends Node
## Capturas: SHOT_SCREEN = city|scene|sheet|jobs|foot|solaris|creator|contracts|brief|politics|league|planetary|lances|chronicle  SHOT_OUT, SHOT_LANG
func _ready() -> void:
	var scr := OS.get_environment("SHOT_SCREEN"); var out := OS.get_environment("SHOT_OUT")
	if OS.get_environment("SHOT_LANG") != "": I18n.set_lang(OS.get_environment("SHOT_LANG"))
	CityScreens.install(); WorldScreens.install()
	var shell: AppShell = load("res://scenes/menu.tscn").instantiate()
	shell.set_meta("no_autostart", true); shell.set_meta("keep_lang", true); add_child(shell)
	await get_tree().process_frame
	Rng.seed_with(21); CityDeps.wire_default()
	var ccp := Fichas.cc_new("bal", "Los Reales", null, "3050", false); Fichas.cc_roll(ccp); Fichas.cc_go(ccp); GameMigrate.migrate()
	GameState.s["news"] = []
	DiceView.fast = true; CityMapView.fast = true
	var tab := "company"
	match scr:
		"contracts", "brief": tab = "contracts"
		"politics", "league", "chronicle": tab = scr
		"lances": tab = "unit"
	if scr in ["city", "scene"]:
		if scr == "scene": GameState.s["loc"] = "newavalon"
		CityLogic.cw = null; CityScreen.enter(); await get_tree().process_frame; await get_tree().process_frame
		if scr == "scene":
			(shell.current as CityScreen).visit_poi("cafe"); await get_tree().process_frame
	elif scr == "creator": shell.show_hub("company"); await get_tree().process_frame; CharCreator.open("bal", "x", null, "3025", false)
	else:
		shell.show_hub(tab); await get_tree().process_frame
		match scr:
			"sheet": SheetDialog.open(Fichas.pc_w())
			"jobs": JobsScreen.open()
			"foot": LocalJobs.fc_mig(); var j := LocalJobs.jobs_ensure(); JobsScreen.start(j[0], [Fichas.pc_w()["id"], GameState.s["warriors"][1]["id"]])
			"solaris": GameState.s["loc"] = "solaris"; SolarisScreen.open()
			"brief": ContractScreens.brief(GameState.s["contracts"][0], shell.current)
			"planetary":
				Planetary.lc_add(); var l := Planetary.lc_get(); Planetary.lc_assign(GameState.s["mechs"][2]["id"], l[1]["id"]); Planetary.lc_assign(GameState.s["mechs"][3]["id"], l[1]["id"])
				var ct := {"id": Universe.nid(), "sys": GameState.s["loc"], "emp": "Casa Davion", "df": 1, "types": ["pl"], "done": 0, "salv": 40, "foe": "is", "cl": null, "ef": "DC", "ctx": "", "trans": 0, "tcost": 0, "est": 0, "due": 500, "pl": 1, "tv2": 1, "fx": 1}
				GameState.s["contracts"].append(ct); GameState.s["active"] = ct["id"]; Planetary.deploy(ct); PlanetaryScreen.open()
	await get_tree().create_timer(1.3).timeout
	get_viewport().get_texture().get_image().save_png(out if out != "" else "/tmp/swc.png")
	get_tree().quit()
