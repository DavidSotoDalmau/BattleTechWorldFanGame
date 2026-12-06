extends Node
## Datos de reglas exportados del juego web (godot/tools/export-data.js).
var mechs: Dictionary = {}
var weapons: Dictionary = {}
var vehicles: Dictionary = {}
var infantry: Dictionary = {}
var dropships: Dictionary = {}
var biomes: Dictionary = {}
var buildings: Dictionary = {}

func _ready() -> void:
	mechs = _load("mechs"); weapons = _load("weapons"); vehicles = _load("vehicles")
	infantry = _load("infantry"); dropships = _load("dropships"); biomes = _load("biomes"); buildings = _load("buildings")

func _load(n: String) -> Dictionary:
	var f := FileAccess.open("res://data/%s.json" % n, FileAccess.READ)
	if f == null:
		push_error("No se encuentra data/%s.json" % n)
		return {}
	var v: Variant = JSON.parse_string(f.get_as_text())
	return v if v is Dictionary else {}
