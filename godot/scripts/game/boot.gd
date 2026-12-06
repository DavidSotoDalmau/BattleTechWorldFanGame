class_name GameBoot
extends RefCounted
## Punto de arranque del juego completo: conecta todos los módulos (Hooks, adaptadores, datos). Idempotente.
##   GameBoot.boot()      una vez al arrancar (AppShell._ready, pruebas, herramientas)
##   GameBoot.reboot()    olvida todos los ganchos (Hooks.clear_all) y vuelve a conectar (pruebas que reinician el estado)
## Mapa de ganchos: godot/docs/integration.md.

const REGISTERS := [
	"res://scripts/battle/register.gd",
	"res://scripts/ui/screens/economy/register.gd",
	"res://scripts/ui/screens/world/register.gd",
	"res://scripts/ui/screens/city/register.gd",
]

static var booted := false
## true: boot() no hace nada (las pruebas del módulo ui prueban la interfaz aislada con adaptadores stub)
static var disabled := false
## register.gd cargados: ruta -> "ok" | "sin install()" | "no existe"
static var registers: Dictionary = {}

static func boot() -> void:
	if booted or disabled: return
	booted = true
	_wire_data()
	_wire_adapters()
	_wire_hooks()
	_install_registers()

static func reboot() -> void:
	Hooks.clear_all()
	Eco.init_reset()
	CityHooks.installed = false
	GameHooks.snap = {}; GameHooks.lance_plan = {}; GameHooks.plan_auto = null
	booted = false
	boot()

static func _wire_data() -> void:
	WorldData.ensure()
	RulesData.ensure()

## Adaptadores de cada módulo apuntando a las implementaciones reales de los demás.
static func _wire_adapters() -> void:
	EcoWorld.use_universe = true                       # propietarios/población/centro con equilibrio y conquistas (world)
	WorldDeps.set_fn("rating", func(k): return RulesData.rating(k))
	WorldDeps.set_fn("fresh_state", func(k): return RulesData.fresh_state(k))
	WorldDeps.set_fn("mech_force", func(t, clan, cl, ef): return RulesMaps.mech_force(t, clan, cl, ef))
	WorldDeps.set_fn("bio_force", func(t, bio, clan, cl, ef): return RulesMaps.bio_force(t, bio, clan, cl, ef))
	WorldDeps.set_fn("urban_force", func(t, ef): return RulesMaps.urban_force(t, ef))
	WorldDeps.set_fn("nav_factor", func(): return Company.nav_factor())
	WorldDeps.set_fn("add_days", func(n): Company.add_days(int(n)))   # addDays completo de economy (nómina, mercado, curación...)
	WorldDeps.set_fn("mk_veh", func(id, side, key, crew): return BattleCore.mk_veh(int(id), side, key, crew))
	WorldDeps.set_fn("mk_inf", func(id, side, key, crew): return BattleCore.mk_inf(int(id), side, key, crew))
	WorldDeps.set_fn("mk_unit", func(id, side, mech, pilot, key, st): return BattleCore.mk_unit(int(id), side, mech, pilot, key, st))
	WorldDeps.set_fn("u_rating", func(u): return RulesData.u_rating(u))
	WorldDeps.set_fn("is_alive", func(u): return BattleCore.is_alive(u))
	WorldDeps.set_fn("blog", func(t): if GameState.battle != null: GameState.battle.blog(t))
	WorldDeps.set_fn("hit_at", func(t, loc, dmg, quiet): if GameState.battle != null: GameState.battle.hit_at(t, loc, int(dmg), quiet))
	CityDeps.wire_default()

static func _wire_hooks() -> void:
	CityHooks.install()
	Eco.init()                  # Raids (days, battle:result, fc:finish) y Warships (sb:*)
	Universe.init_hooks()       # days -> Politics.tick + League.tick
	# --- calendario y mundo
	Hooks.on("tl:tick", Callable(GameHooks, "tl_tick"))
	Hooks.on("company:gen_contracts", Callable(GameHooks, "gen_contracts"))
	Hooks.on("world:traveling", Callable(GameHooks, "traveling"))
	Hooks.on("toast", Callable(GameHooks, "toast"))
	Hooks.on("save", Callable(GameHooks, "save"))
	# --- rules <-> economy / world / city
	Hooks.on("rules:mk_veh", Callable(GameHooks, "mk_veh"))
	Hooks.on("rules:mk_inf", Callable(GameHooks, "mk_inf"))
	Hooks.on("battle:sup_units", Callable(GameHooks, "sup_units"))
	Hooks.on("battle:sup_after", Callable(GameHooks, "sup_after"))
	Hooks.on("battle:salvage", Callable(GameHooks, "salvage"))
	Hooks.on("battle:wh_add", Callable(GameHooks, "wh_add"))
	Hooks.on("battle:wh_trim", Callable(GameHooks, "wh_trim"))
	Hooks.on("battle:parts_text", Callable(GameHooks, "parts_text"))
	Hooks.on("battle:skill_test", Callable(GameHooks, "skill_test"))
	Hooks.on("battle:init_bonus", Callable(GameHooks, "init_bonus"))
	Hooks.on("battle:mrb_sync", Callable(GameHooks, "mrb_sync"))
	Hooks.on("rules:add_days", Callable(GameHooks, "add_days_5"))
	Hooks.on("battle:base_check", Callable(GameHooks, "base_check"))
	Hooks.on("battle:end_move", Callable(GameHooks, "end_move"))
	Hooks.on("battle:clan_name", Callable(GameHooks, "clan_name"))
	Hooks.on("battle:started", Callable(GameHooks, "on_battle_started"))
	Hooks.on("battle:result_done", Callable(GameHooks, "on_result_done"))
	# battle:result: el nuestro va ANTES que el de Raids (se registró en Eco.init): se coloca el primero de la lista
	Hooks.on("battle:result", Callable(GameHooks, "on_battle_result"))
	var lst: Array = Hooks._h["battle:result"]
	lst.push_front(lst.pop_back())

## Módulos de pantallas / combate de la fase 2: register.gd con `static func install()` (si existen).
static func _install_registers() -> void:
	for p in REGISTERS:
		if not ResourceLoader.exists(p):
			registers[p] = "no existe"
			continue
		var sc: Variant = load(p)
		if sc == null or not (sc is Script):
			registers[p] = "no carga"
			continue
		if not sc.has_method("install"):
			registers[p] = "sin install()"
			continue
		sc.call("install")
		registers[p] = "ok"
