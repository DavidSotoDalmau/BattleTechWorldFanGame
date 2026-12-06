extends Node
## Capturas: SHOT_SCREEN = unit|market|workshop|editor|shipyard|warehouse|aero|space|raid|contracts ; SHOT_LANG ; SHOT_OUT
func _ready() -> void:
	var scr := OS.get_environment("SHOT_SCREEN"); if scr == "": scr = "unit"
	var lang := OS.get_environment("SHOT_LANG"); if lang != "": I18n.set_lang(lang)
	var out := OS.get_environment("SHOT_OUT"); if out == "": out = "/tmp/eco_shot.png"
	Hooks.clear_all(); Eco.init_reset(); Rng.seed_with(11)
	Company.start_campaign("bal", "Los Lobos Grises", null, "3050")
	UIBoot.reset_for_tests(); EcoScreens.install()
	var S := GameState.s
	S.cb = 900000000; S.ds = "UNI"
	S.aero = [{"id": 910, "key": Aero.AFT().keys()[0], "pil": Aero.pilot_new(), "st": null, "m": 0}]
	S.sup = [{"id": 900, "kind": "veh", "key": GameData.vehicles.keys()[0], "sys": S.loc, "st": null, "m": 0}]
	S.mechs[1]["st"]["ar"]["CT"] = 3; S.mechs[1]["st"]["is"]["LA"] = 2
	var w := Warehouse.wh(); w["arm"] = 120; w["wep"] = {"ML": 4, "PPC": 2}
	w["hulks"].append({"id": 5001, "key": S.mechs[0]["key"], "st": EcoRules.fresh_state(S.mechs[0]["key"])})
	var shell: AppShell = load("res://scenes/menu.tscn").instantiate()
	shell.set_meta("no_autostart", true); shell.set_meta("keep_lang", true)
	add_child(shell)
	await get_tree().process_frame
	match scr:
		"unit", "market", "workshop", "shipyard", "contracts": shell.show_hub(scr)
		"editor":
			shell.show_hub("workshop"); await get_tree().process_frame
			EWorkshop.new_design(); Workshop.add_weapon(EWorkshop.des, "ML", "RA"); shell.show_hub("workshop")
		"warehouse": shell.show_hub("company"); await get_tree().process_frame; EWarehouse.open()
		"aero":
			shell.show_hub("contracts"); await get_tree().process_frame
			EAero.jobs_modal(); await get_tree().process_frame; AppShell.close_modals()
			var jid = S["ajobs"]["list"][0]["id"]; EAero.accept(jid); await get_tree().process_frame; EAero.launch()
		"space":
			shell.show_hub("contracts"); await get_tree().process_frame
			Warships.buy("FOX"); Warships.jobs_ensure(); SpaceScreens.accept(S["wjobs"]["list"][0]["id"])
		"raid":
			S["raid"] = {"id": 1, "kind": "pir", "foe": null, "df": 0, "sys": S.loc, "day": S.day, "exp": S.day + 3, "seen": true}
			shell.show_hub("company"); await get_tree().process_frame; ERaids.go_out()
	await get_tree().create_timer(1.2).timeout
	get_viewport().get_texture().get_image().save_png(out)
	print("guardado ", out)
	get_tree().quit()
