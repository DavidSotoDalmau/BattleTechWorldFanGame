extends Node
## Capturas del combate. Variables: SHOT_STEP (init|move|reach|fire|air|report|result), SHOT_OUT, BT_SEED, BT_BIOME, BT_URBAN, SHOT_WAIT
func _wait_idle(scr: BattleScreen) -> void:
	var g := 0
	while scr.ctl.busy and g < 900:
		await get_tree().process_frame; g += 1
	await get_tree().process_frame

func _ready() -> void:
	RulesData.ensure(); BattleRegister.install()
	var step := OS.get_environment("SHOT_STEP"); if step == "": step = "move"
	var out := OS.get_environment("SHOT_OUT"); if out == "": out = "/tmp/battle_%s.png" % step
	var wait := float(OS.get_environment("SHOT_WAIT")) if OS.get_environment("SHOT_WAIT") != "" else 1.0
	Rng.seed_with(int(OS.get_environment("BT_SEED")) if OS.get_environment("BT_SEED") != "" else 11)
	GameState.new_empty()
	var biome := OS.get_environment("BT_BIOME") if OS.get_environment("BT_BIOME") != "" else "tem"
	var mission := "urb" if OS.get_environment("BT_URBAN") == "1" else "raid"
	var b := Battle.skirmish(["AS7D", "WHM6R", "HBK4G", "LCT1V"], ["TDR5S", "CPLTC1", {"k": "SCRP", "kind": "veh"}, "PNT9R", {"k": RulesData.infs.keys()[0], "kind": "inf"}], {"biome": biome, "mission": mission, "quick": false})
	b.first = "p"; b.pending_ai = false
	GameState.s["aero"] = [{"id": 1, "key": "CSR", "pil": {"name": "As Rivera", "g": 3, "p": 4, "w": 0, "k": 0, "m": 0}, "st": null, "m": 0}]
	AirSupport.setup(b, GameState.s.aero)
	var scr := BattleScreen.create(b, {"go_hub": false})
	add_child(scr)
	await get_tree().process_frame
	await get_tree().process_frame
	var ctl := scr.ctl
	if step != "init":
		ctl.continue_report()
		scr.hud.close_modals()
	await _wait_idle(scr)
	var me: Dictionary = b.units[0]
	var foes: Array = b.units.filter(func(x): return x.side == "e")
	if step in ["move", "reach", "fire", "air", "report", "result"]: ctl.pick(me.id)
	if step == "reach": ctl.set_mode("walk")
	if step in ["fire", "air", "report", "result"]:
		ctl.end_move(); await _wait_idle(scr)
		foes[0].q = me.q + 1; foes[0].r = me.r - 5
		foes[1].q = me.q - 2; foes[1].r = me.r - 6
		ctl.pick(me.id); ctl.set_target(foes[0].id)
	if step == "air":
		ctl.air_select(1); ctl.air_target({"q": foes[0].q, "r": foes[0].r}); ctl.air_set_dir(1)
	if step == "report":
		ctl.declare(); ctl.resolve_fire(); await _wait_idle(scr)
	if step == "result":
		for u in foes: u.dead = true; u.pilot.w = 6
		ctl.declare(); ctl.resolve_fire(); await _wait_idle(scr); ctl.continue_report(); await _wait_idle(scr)
	await get_tree().create_timer(wait).timeout
	get_viewport().get_texture().get_image().save_png(out)
	print("guardado ", out)
	get_tree().quit()
