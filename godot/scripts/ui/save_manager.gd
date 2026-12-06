class_name SaveManager
extends RefCounted
## Guardado/carga en huecos (user://save_<hueco>.json) sobre GameState, e importación/exportación de partidas de la versión web.
## El JSON del juego web es JSON.stringify(S): se importa tal cual porque GameState.s usa los mismos campos.
const SLOTS := ["auto", "slot1", "slot2", "slot3"]

static func path(slot: String) -> String:
	return "user://save_%s.json" % slot

static func exists(slot: String) -> bool:
	return FileAccess.file_exists(path(slot))

static func save(slot := "auto") -> bool:
	if GameState.s.is_empty(): return false
	GameState.save_to_disk(slot)
	return exists(slot)

static func autosave() -> void:
	save("auto")

static func load_slot(slot := "auto") -> bool:
	if not exists(slot): return false
	var ok := GameState.load_from_disk(slot)
	if ok: normalize(GameState.s); GameMigrate.migrate()
	return ok

static func delete_slot(slot: String) -> void:
	if exists(slot): DirAccess.remove_absolute(ProjectSettings.globalize_path(path(slot)))

## Resumen de un hueco para el menú: {} si no existe
static func info(slot: String) -> Dictionary:
	if not exists(slot): return {}
	var f := FileAccess.open(path(slot), FileAccess.READ)
	if f == null: return {}
	var v: Variant = JSON.parse_string(f.get_as_text())
	if not (v is Dictionary): return {}
	var s: Dictionary = v
	var day := int(s.get("day", 0))
	return {"slot": slot, "name": str(s.get("name", "—")), "cb": int(s.get("cb", 0)), "mechs": s.get("mechs", []).size(), "date": "%d/%d/%d" % [1 + day % 30, 1 + (day / 30) % 12, int(s.get("era", 3025)) + day / 360], "mtime": FileAccess.get_modified_time(path(slot))}

static func list_slots() -> Array:
	var a: Array = []
	for sl in SLOTS:
		var i := info(sl)
		if not i.is_empty(): a.append(i)
	return a

## ¿Parece una partida válida del juego (web o Godot)?
static func looks_valid(v: Variant) -> bool:
	return v is Dictionary and v.has("mechs") and v.has("cb") and v.has("day") and v["mechs"] is Array

## Rellena los campos que `migrate()` del juego web garantiza, sin pisar los existentes.
static func normalize(s: Dictionary) -> void:
	WorldAdapter.load_data()
	if not s.has("era"): s["era"] = 3025
	s["era"] = str(int(s["era"]))      # la web guarda la época como texto
	for k in ["warriors", "contracts", "news", "log", "sup", "aero", "fleet", "recruits", "market", "specials"]:
		if not (s.get(k) is Array): s[k] = []
	if not s.has("name"): s["name"] = "Los Lobos Grises"
	if not s.has("rep"): s["rep"] = 40
	if not s.has("techs"): s["techs"] = 0
	if not s.has("nid"): s["nid"] = 1000
	if not s.has("ds") or not GameData.dropships.has(s["ds"]): s["ds"] = "LEO" if s["mechs"].size() <= 4 else "UNI"
	if not s.has("js"): s["js"] = null
	if not s.has("wh") or not (s["wh"] is Dictionary): s["wh"] = EconomyAdapter.new_warehouse()
	for k in EconomyAdapter.new_warehouse():
		if not s["wh"].has(k): s["wh"][k] = EconomyAdapter.new_warehouse()[k]
	var loc := WorldAdapter.sys_key(s.get("loc", ""))
	s["loc"] = loc if loc != "" else WorldAdapter.hub(s)
	var sel := WorldAdapter.sys_key(s.get("sel", ""))
	s["sel"] = sel if sel != "" else s["loc"]
	for m in s["mechs"]:
		var ms := WorldAdapter.sys_key(m.get("sys", ""))
		m["sys"] = ms if ms != "" else s["loc"]
	if not s.has("mrb"):
		s["rep"] = maxi(int(s["rep"]), 40)
		s["mrb"] = {"rel": s["rep"], "exp": WorldAdapter.exp_level(s), "rev": s["day"], "ok": 0, "bad": 0}
	if not s.has("cityDay"): s["cityDay"] = -1
	if not s.has("active"): s["active"] = null

## Importa una partida web desde JSON. Devuelve {"ok", "msg"}.
static func import_json(text: String) -> Dictionary:
	var t := text.strip_edges()
	if t == "": return {"ok": false, "msg": UIK.T("No hay texto que importar.", "Nothing to import.", "Kein Text zum Importieren.")}
	var jp := JSON.new()
	var v: Variant = jp.data if jp.parse(t) == OK else null
	if v is Dictionary and v.has("S") and v["S"] is Dictionary: v = v["S"]      # por si viene envuelta
	if not looks_valid(v):
		return {"ok": false, "msg": UIK.T("El JSON no parece una partida de BattleTech (faltan mechs, cb o day).", "The JSON doesn't look like a BattleTech save (missing mechs, cb or day).", "Das JSON sieht nicht wie ein BattleTech-Spielstand aus (mechs, cb oder day fehlen).")}
	var s: Dictionary = v
	normalize(s)
	GameState.s = s; GameState.battle = null
	GameMigrate.migrate()
	return {"ok": true, "msg": UIK.T("Partida importada: %s." % s["name"], "Save imported: %s." % s["name"], "Spielstand importiert: %s." % s["name"])}

static func import_file(file_path: String) -> Dictionary:
	var f := FileAccess.open(file_path, FileAccess.READ)
	if f == null: return {"ok": false, "msg": UIK.T("No se puede abrir el archivo.", "Cannot open the file.", "Datei kann nicht geöffnet werden.")}
	return import_json(f.get_as_text())

static func export_json() -> String:
	return GameState.to_json()
