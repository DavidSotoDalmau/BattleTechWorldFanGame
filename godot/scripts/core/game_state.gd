extends Node
## Estado de la partida. Autoload "GameState".
## `s` es un Dictionary con los MISMOS nombres de campo que el objeto S del juego web (S.cb, S.day, S.era, S.mechs, S.warriors,
## S.contracts, S.loc, S.wh, S.sup, S.aero, S.fleet, S.pol, S.news ...), de modo que una partida web pueda importarse tal cual.
var s: Dictionary = {}
var battle = null   ## combate en curso (equivale a B); null fuera de combate

func new_empty() -> void:
	s = {"era": 3025, "day": 0, "cb": 0, "mechs": [], "warriors": [], "contracts": [], "news": [], "log": []}
	battle = null

func dkey() -> int:
	## YYYYMM como número (igual que dkey() de la web)
	var day := int(s.get("day", 0))
	return (int(s.get("era", 3025)) + day / 360) * 100 + 1 + (day % 360) / 30

func jlog(text: String) -> void:
	var l: Array = s.get("log", [])
	l.push_front(text)
	if l.size() > 200: l.resize(200)
	s["log"] = l

func to_json() -> String:
	return JSON.stringify(s)

func load_json(text: String) -> bool:
	var v: Variant = JSON.parse_string(text)
	if v is Dictionary:
		s = v; return true
	return false

func save_to_disk(slot := "auto") -> void:
	var f := FileAccess.open("user://save_%s.json" % slot, FileAccess.WRITE)
	if f: f.store_string(to_json())

func load_from_disk(slot := "auto") -> bool:
	var f := FileAccess.open("user://save_%s.json" % slot, FileAccess.READ)
	return f != null and load_json(f.get_as_text())
