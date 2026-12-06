extends Node
## Capturas del juego integrado (menú y hub con una campaña real). SHOT_SCREEN: menu | hub | contracts ; SHOT_OUT: ruta PNG. Usa godot/tools/game-shot.sh
func _ready() -> void:
	var scr := OS.get_environment("SHOT_SCREEN"); if scr == "": scr = "hub"
	var out := OS.get_environment("SHOT_OUT"); if out == "": out = "/tmp/game_%s.png" % scr
	var shell: AppShell = load("res://scenes/menu.tscn").instantiate()
	shell.set_meta("no_autostart", true)
	add_child(shell)
	await get_tree().process_frame
	Rng.seed_with(7)
	if scr == "menu":
		shell.show_menu()
	else:
		GameFlow.new_campaign("bal", "Los Lobos Grises", null, "3025")
		Company.add_days(20)
		shell.show_hub("contracts" if scr == "contracts" else "company")
	await get_tree().create_timer(1.5).timeout
	get_viewport().get_texture().get_image().save_png(out)
	print("guardado ", out)
	get_tree().quit()
