extends Node
var fails = 0
var total = 0
func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func _ready() -> void:
	GameBoot.boot()
	Rng.seed_with(3)
	var S := GameFlow.new_campaign("bal", "Prueba", null, "3025")
	var t0 := Time.get_ticks_msec()
	var r := GameBot.run(360)
	print(r, " ", GameBot.stats, " ms ", Time.get_ticks_msec() - t0)
	print(GameBot.errors)
	print("cb ", S.cb, " dia ", S.day, " mechs ", S.mechs.size(), " warriors ", S.warriors.size(), " news ", S.news.size())
	get_tree().quit(1 if fails else 0)
