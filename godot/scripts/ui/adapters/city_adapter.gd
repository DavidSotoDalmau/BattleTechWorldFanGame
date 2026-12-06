class_name CityAdapter
extends RefCounted
## ADAPTADOR del módulo `city` (ciudad, trabajos locales, fichas MW, carrera, historias, Solaris). STUB: solo exponemos lo que el hub necesita.
## Los módulos de lógica de la ciudad se enlazan aquí; la escena de la ciudad la hará quien la porte y escuchará Hooks "ui:open_city".

static func can_go_out(s: Dictionary = {}) -> bool:
	if s.is_empty(): s = GameState.s
	return int(s.get("cityDay", -1)) != int(s.get("day", 0))

static func go_out() -> bool:
	return bool(Hooks.first("ui:open_city", []))

## Atributos y habilidades de un piloto para la ficha: [[nombre, nivel], ...] ordenadas por nivel
static func skill_chips(w: Dictionary, n := 4) -> Array:
	var a: Array = []
	for k in w.get("sk", {}): a.append([k, int(w["sk"][k])])
	a.sort_custom(func(x, y): return x[1] > y[1])
	return a.slice(0, n)

## Trabajos locales disponibles hoy (stub: vacío hasta enlazar city)
static func local_jobs(_s: Dictionary = {}) -> Array:
	return []
