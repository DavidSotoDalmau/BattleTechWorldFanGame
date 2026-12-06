class_name EcoData
extends RefCounted
## Tablas de datos del módulo economy (godot/data/economy_*.json, exportadas con godot/tools/export-economy.js).
## EcoData.tab("AFT") devuelve la tabla con el mismo nombre que la constante del juego web (AFT, SPACE, WSH, SKL, PATHS, CRITC...).
static var _t: Dictionary = {}
static var _loaded := false
const FILES := ["rpg", "parts", "aero", "space", "world", "raid"]

static func _ensure() -> void:
	if _loaded: return
	_loaded = true
	for n in FILES:
		var f := FileAccess.open("res://data/economy_%s.json" % n, FileAccess.READ)
		if f == null:
			push_error("No se encuentra data/economy_%s.json" % n); continue
		var v: Variant = JSON.parse_string(f.get_as_text())
		if v is Dictionary:
			for k in v: _t[k] = v[k]

static func tab(name: String) -> Variant:
	_ensure()
	return _t.get(name)

static func has_tab(name: String) -> bool:
	_ensure()
	return _t.has(name)
