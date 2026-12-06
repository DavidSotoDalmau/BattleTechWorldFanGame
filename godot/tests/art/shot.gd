extends Node
## Captura: SHOT_MODE=mech|grid|terrain|vfx|vehicles  SHOT_KEY=AS7D,LCT1V  SHOT_OUT=/tmp/x.png  SHOT_PAL=steiner  SHOT_CAM=front|side|close
func _ready() -> void:
	await get_tree().process_frame
	var mode := OS.get_environment("SHOT_MODE"); if mode == "": mode = "mech"
	var scn: Node = load("res://scenes/art_gallery.tscn").instantiate()
	scn.set("mode", mode); scn.set("keys", OS.get_environment("SHOT_KEY")); scn.set("pal", OS.get_environment("SHOT_PAL"))
	scn.set("cam_mode", OS.get_environment("SHOT_CAM")); scn.set("biome", OS.get_environment("SHOT_BIOME"))
	add_child(scn)
	var nf := int(OS.get_environment("SHOT_FRAMES")) if OS.get_environment("SHOT_FRAMES") != "" else 6
	for i in nf: await get_tree().process_frame
	await get_tree().create_timer(float(OS.get_environment("SHOT_WAIT") if OS.get_environment("SHOT_WAIT") != "" else "0.8")).timeout
	var path := OS.get_environment("SHOT_OUT") if OS.get_environment("SHOT_OUT") != "" else "/tmp/art.png"
	get_viewport().get_texture().get_image().save_png(path)
	print("guardado ", path)
	get_tree().quit()
