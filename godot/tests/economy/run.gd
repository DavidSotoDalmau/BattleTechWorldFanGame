extends Node
var fails := 0
var total := 0
func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func new_game() -> void:
	Hooks.clear_all()
	Eco.init_reset()
	Rng.seed_with(12345)
	Company.start_campaign("bal", "Los Lobos Grises", null, "3025")
	Eco.init()

func _ready() -> void:
	print("economía: arranque")
	new_game()
	var S := GameState.s
	ok(S.cb > 0 and S.mechs.size() == 4, "campaña nueva")
	print("%d fallos de %d" % [fails, total] if fails else "TODO OK (%d pruebas)" % total)
	get_tree().quit(1 if fails else 0)
