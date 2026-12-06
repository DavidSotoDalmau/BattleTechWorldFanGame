class_name GameMigrate
extends RefCounted
## Migración de partidas (equivale a migrate() de ui/26 + fcMig de ui/30 + las migraciones perezosas de los demás módulos).
## Sirve para partidas de Godot antiguas y para partidas exportadas de la web (JSON.stringify(S)).

## Convierte los float con valor entero en int (JSON.parse de Godot lo devuelve todo float; el resto del código asume int en ids, contadores...).
static func intify(v: Variant) -> Variant:
	match typeof(v):
		TYPE_FLOAT:
			if v == floorf(v) and absf(v) < 1e15: return int(v)
			return v
		TYPE_ARRAY:
			for i in v.size(): v[i] = intify(v[i])
			return v
		TYPE_DICTIONARY:
			for k in v.keys(): v[k] = intify(v[k])
			return v
	return v

## ¿Parece una partida válida (web o Godot)?
static func looks_valid(v: Variant) -> bool:
	return v is Dictionary and v.has("mechs") and v.has("cb") and v.has("day") and v["mechs"] is Array

## Acepta el texto JSON de una partida (S directo, o {"S": ...}). Devuelve {ok, msg}. Deja el estado migrado en GameState.s.
static func load_text(text: String) -> Dictionary:
	var v: Variant = JSON.parse_string(text.strip_edges())
	if v is Dictionary and v.has("S") and v["S"] is Dictionary and not v.has("mechs"): v = v["S"]
	if not looks_valid(v): return {"ok": false, "msg": "El JSON no parece una partida de BattleTech."}
	GameBoot.boot()
	GameState.s = v
	GameState.battle = null
	migrate()
	return {"ok": true, "msg": ""}

## migrate(): deja GameState.s en la forma que esperan todos los módulos. Idempotente.
static func migrate() -> void:
	GameBoot.boot()
	var S: Dictionary = GameState.s
	intify(S)
	for k in ["warriors", "contracts", "news", "log", "specials", "recruits", "market", "mechs"]:
		if not (S.get(k) is Array): S[k] = []
	if not S.has("name") or S["name"] == null: S["name"] = "Los Lobos Grises"
	if not S.has("rep") or S["rep"] == null: S["rep"] = 40
	if not S.has("techs") or S["techs"] == null: S["techs"] = 0
	if not S.has("nid") or S["nid"] == null: S["nid"] = 1000
	if not S.has("mday") or S["mday"] == null: S["mday"] = S.get("day", 0)
	if not S.has("active"): S["active"] = null
	if not S.has("customs") or not (S["customs"] is Array): S["customs"] = []
	# la web guarda la época como texto
	S["era"] = "3050" if str(S.get("era", "3025")) == "3050" else "3025"
	# ids por encima de los usados (la web los saca de S.nid; si faltaba, evita colisiones)
	var mx := int(S["nid"])
	for arr in [S["mechs"], S["warriors"], S["contracts"], S["recruits"]]:
		for x in arr:
			if x is Dictionary and (x.get("id") is int): mx = maxi(mx, x["id"])
	S["nid"] = mx
	# diseños propios registrados en GameData (Workshop)
	Workshop.reg_customs()
	# universo (ubicación, nave, flota, Junta, contratos, noticias...)
	Universe.migrate()
	# guerreros: ficha RPG completa
	for w in S["warriors"] + S["recruits"]:
		if not (w is Dictionary): continue
		if not w.has("at") or w["at"] == null:
			var c: Dictionary = Company.rpg_gen(true)
			w["at"] = c["at"]; w["sk"] = c["sk"]; w["tr"] = c["tr"]; w["life"] = c["life"]
		if not w.has("edge") or w["edge"] == null: w["edge"] = Company.edge_max(w)
	if not S.has("roles") or S["roles"] == null: S["roles"] = {}
	if not S.has("cityDay") or S["cityDay"] == null: S["cityDay"] = -1
	Company.ensure_pc()
	Company.auto_roles(false)
	Universe.mrb_sync()
	LocalJobs.fc_mig()
	Warehouse.wh()
	if not (S.get("sup") is Array): S["sup"] = []
	if not (S.get("aero") is Array): S["aero"] = []
