extends Node
## Captura de pantalla de la escena de combate: xvfb-run godot --path godot --rendering-method gl_compatibility res://tests/shot.tscn
func _ready() -> void:
	var main: Node = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	await get_tree().create_timer(1.5).timeout
	var path := OS.get_environment("SHOT_OUT") if OS.get_environment("SHOT_OUT") != "" else "/tmp/shot.png"
	get_viewport().get_texture().get_image().save_png(path)
	print("guardado ", path)
	get_tree().quit()
