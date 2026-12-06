extends Node
var fails := 0
var total := 0
func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1
func _ready() -> void:
	print("city: carga")
	for n in ["city_deps", "fichas", "scenes", "local_jobs", "city_logic", "stories", "career", "solaris"]:
		var s = load("res://scripts/city/%s.gd" % n)
		ok(s != null and s.can_instantiate(), "compila %s" % n)
	print("%d fallos" % fails if fails else "TODO OK")
	get_tree().quit(1 if fails else 0)
