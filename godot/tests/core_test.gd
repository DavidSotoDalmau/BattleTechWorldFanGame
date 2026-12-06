extends Node
var fails := 0
func ok(c: bool, l: String) -> void:
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1
func _ready() -> void:
	print("núcleo")
	Rng.seed_with(7); var a := Rng.d6(); Rng.seed_with(7)
	ok(a == Rng.d6() and a >= 1 and a <= 6, "Rng con semilla reproducible")
	ok(U.fmt(1234567) == "1.234.567" and U.fmt(-50) == "-50", "formato de números")
	ok(is_equal_approx(U.p2(7), 21.0 / 36.0) and U.p2(13) == 0.0, "probabilidad 2d6")
	var n := [0]; Hooks.on("t", func(v): return v + 1); Hooks.on("t", func(v): return v * 2)
	ok(Hooks.filter("t", 3) == 8, "Hooks.filter encadena")
	GameState.new_empty(); GameState.s["day"] = 395
	ok(GameState.dkey() == 302602, "dkey(día 395)=%d" % GameState.dkey())
	GameState.s["cb"] = 5; var j := GameState.to_json(); GameState.new_empty()
	ok(GameState.load_json(j) and int(GameState.s["cb"]) == 5, "guardar/cargar JSON")
	I18n.set_lang("en"); ok(I18n.tx("hola", "hello") == "hello", "I18n.tx"); I18n.set_lang("es")
	print("%d fallos" % fails if fails else "TODO OK")
	get_tree().quit(1 if fails else 0)
