class_name GameHooks
extends RefCounted
## Manejadores de los ganchos (Hooks) que unen los módulos entre sí. Los registra GameBoot.boot(); ver godot/docs/integration.md.
## Cada función equivale a un `HOOK.on(...)` o a una llamada directa de la web (src/js).

## Estado transitorio de la misión en curso (equivale a las variables locales de los envoltorios de showResult de la web).
static var snap: Dictionary = {}        ## Politics.mission_snapshot (49-politica.js / 54-equilibrio.js)
static var last_lines: Array = []       ## informe de la última misión (también si lo consumió un gancho: arena, choque planetario)
static var last_kind := ""              ## "", "arena", "plc", "raid", "std"
static var lance_plan: Dictionary = {}  ## Career.lance_plan en curso (40-carrera.js)
static var plan_auto: Variant = null    ## ids de mechs de lanzas automáticas del choque planetario que se está montando (null = no es un choque)

# ---------------------------------------------------------------- mundo / calendario
static func tl_tick() -> void:
	Universe.tl_tick()

static func gen_contracts() -> bool:
	Contracts.gen_contracts()
	return true

static func traveling() -> bool:
	return Universe.trv != null

# ---------------------------------------------------------------- IU (solo actúan si hay interfaz)
static func toast(msg = "") -> void:
	if AppShell.instance != null: AppShell.toast(str(msg), "warn")

static func save() -> void:
	if AppShell.instance != null and not GameState.s.is_empty(): SaveManager.autosave()

# ---------------------------------------------------------------- rules <-> economy / world / city
static func sup_units(list: Array) -> Array:
	var out: Array = list.duplicate()
	out.append_array(Support.units())
	return out

static func sup_after(u, lines) -> void:
	Support.after(u, lines)

static func salvage(kind, u, pct, lines) -> Variant:
	match str(kind):
		"veh": return Warehouse.salvage_veh(u, float(pct), lines)
		"inf": return Warehouse.salvage_inf(u, float(pct))
		_: return Warehouse.salvage_enemy(u, float(pct), lines)

static func wh_add(tot) -> int:
	return Warehouse.wh_add(tot)

static func wh_trim() -> void:
	Warehouse.wh_trim()

static func parts_text(_txt, tot) -> String:
	return Warehouse.parts_text(tot)

static func skill_test(sk, diff) -> Variant:
	var t: Variant = Company.skill_test(str(sk), int(diff))
	return t if t != null else false

static func init_bonus(v, _battle = null) -> int:
	## initBonus() sin el prepInit (lo suma rules): liderazgo >= 3 y táctica >= 4 del comandante
	var w: Variant = Company.role_w("cmd")
	var t := 0
	if w != null: t = (1 if Company.skill_level(w, "ldr") >= 3 else 0) + (1 if Company.skill_level(w, "tac") >= 4 else 0)
	return int(v) + t

static func mrb_sync() -> void:
	Universe.mrb_sync()

static func add_days_5(n = 5) -> void:
	Universe.add_days(int(n))

static func base_check(b) -> Variant:
	var r: Variant = Bases.check(b)
	return r if r != null else false

static func end_move(b) -> void:
	## wrapper de endMove de 46-misiones-rutina.js: patCheck + checkEnd
	if b == null or not b.mission.has("wps"): return
	Routine.pat_check(b)
	var r: String = b.check_end()
	if r != "" and b.phase != "over": b.end_battle(r)

static func clan_name(txt, code) -> String:
	WorldData.ensure()
	var f: Variant = WorldData.FAC.get(str(code))
	return str(f["n"]) if f is Dictionary and f.has("n") else str(txt)

static func mk_veh(id, side, key, crew) -> Variant:
	return BattleCore.mk_veh(int(id), str(side), str(key), crew)

static func mk_inf(id, side, key, crew) -> Variant:
	return BattleCore.mk_inf(int(id), str(side), str(key), crew)

# ---------------------------------------------------------------- resultado de batalla
## Primer oyente de battle:result (antes que Raids): captura política/equilibrio, anota historias y resuelve arena y choques planetarios.
static func on_battle_result(res) -> Variant:
	var b = GameState.battle
	snap = {}
	last_kind = "std"
	if b == null: return false
	var S: Dictionary = GameState.s
	var c: Variant = Universe.find_by_id(S.get("contracts", []), b.mission.get("contract"))
	if c != null: snap = Politics.mission_snapshot(c)
	if c != null: Stories.on_battle_result(str(res), c["id"])
	if c != null and Universe.truthy(c.get("arena")):
		last_kind = "arena"
		var pu: Variant = null
		for u in b.units:
			if u.side == "p": pu = u
		last_lines = Solaris.arena_result(str(res), c, pu) if pu != null else []
		return true
	if Universe.truthy(b.mission.get("plc")) and S.get("plan") is Dictionary:
		last_kind = "plc"
		var r: Variant = Planetary.on_battle_result(str(res))
		last_lines = (r["lines"] as Array) if r is Dictionary and r.has("lines") else []
		return true
	if Universe.truthy(b.mission.get("raid")): last_kind = "raid"
	return false

## battle:result_done: política y equilibrio tras el contrato (showResult envuelto), historias, limpieza de la lanza de carrera.
static func on_result_done(_b, res, lines) -> void:
	last_lines = lines
	if not snap.is_empty():
		lines.append_array(Politics.mission_finish(snap, str(res)))
	snap = {}
	if not lance_plan.is_empty():
		Career.lance_cleanup()
		lance_plan = {}

## battle:started (tras Battle.start): bases, patrulla/guarnición, lanza de carrera.
static func on_battle_started(b) -> void:
	if b == null: return
	if Universe.truthy(b.mission.get("obj") == "base"): Bases.setup(b)
	Routine.on_battle_started(b)
	if not lance_plan.is_empty():
		var line: String = Career.lance_apply_to_battle(b.units, lance_plan)
		if line != "": b.blog(line)
	if plan_auto != null:
		Planetary.mark_battle(b, plan_auto)
		plan_auto = null
