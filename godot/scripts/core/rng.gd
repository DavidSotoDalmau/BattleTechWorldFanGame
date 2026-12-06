extends Node
## Azar con semilla (equivale a rnd/pick/d6/r2 de src/js/core/01-utils.js). Autoload "Rng".
var r := RandomNumberGenerator.new()
var last_dice := [0, 0]

func _ready() -> void:
	r.randomize()

func seed_with(v: int) -> void:
	r.seed = v

func rnd(n: int) -> int:
	return r.randi() % maxi(1, n)

func chance(p: float) -> bool:
	return r.randf() < p

func pick(a: Array) -> Variant:
	return a[rnd(a.size())] if not a.is_empty() else null

func d6() -> int:
	return 1 + rnd(6)

func r2() -> int:
	var a := d6(); var b := d6()
	last_dice = [a, b]
	return a + b

func shuffle(a: Array) -> Array:
	var b := a.duplicate()
	for i in range(b.size() - 1, 0, -1):
		var j := rnd(i + 1); var t = b[i]; b[i] = b[j]; b[j] = t
	return b
