extends Node
## Capturas de pantalla de la UI. Variables de entorno: SHOT_SCREEN (menu|company|map|contracts|people|unit|market|more|diary|chronicle|mrb|mech|travel|saves|lance),
## SHOT_LANG (es|en|de), SHOT_OUT (ruta PNG), SHOT_WAIT (segundos).
func _ready() -> void:
	var scr := OS.get_environment("SHOT_SCREEN"); if scr == "": scr = "company"
	var lang := OS.get_environment("SHOT_LANG"); if lang != "": I18n.set_lang(lang)
	var out := OS.get_environment("SHOT_OUT"); if out == "": out = "/tmp/ui_shot.png"
	var wait := float(OS.get_environment("SHOT_WAIT")) if OS.get_environment("SHOT_WAIT") != "" else 1.2
	var shell: AppShell = load("res://scenes/menu.tscn").instantiate()
	shell.set_meta("no_autostart", true); shell.set_meta("keep_lang", true)
	add_child(shell)
	await get_tree().process_frame
	if scr == "menu":
		SampleData.make_state(); SaveManager.save("auto"); shell.show_menu()
	else:
		SampleData.make_state(); GameState.s["news"] = []
		var tab := scr
		if scr in ["mech", "travel", "saves", "lance"]: tab = "unit"
		shell.show_hub(tab)
		await get_tree().process_frame
		if scr == "mech": MechDetail.open(GameState.s["mechs"][0])
		if scr == "saves": SaveDialog.open(shell.current)
		if scr == "lance": LanceBuilder.open("x", "3025", func(_c): pass)
		if scr == "travel": TravelDialog.open(shell.current, "tharkad")
	await get_tree().create_timer(wait).timeout
	get_viewport().get_texture().get_image().save_png(out)
	print("guardado ", out)
	get_tree().quit()
