extends Node
var fails := 0
func ok(c: bool, l: String) -> void:
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1
func _ready() -> void:
	print("ui: carga")
	await get_tree().process_frame
	var shell: AppShell = load("res://scenes/menu.tscn").instantiate()
	add_child(shell)
	await get_tree().process_frame
	ok(shell.screen_name == "menu", "menú principal")
	print(fails)
	get_tree().quit(fails)
