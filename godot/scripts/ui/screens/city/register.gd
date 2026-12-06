class_name CityScreens
extends RefCounted
## Registro de las pantallas del módulo city en el hub: `CityScreens.install()` (lo invoca godot/scripts/game/boot.gd).
## Engancha: Hooks `ui:open_city` (ciudad), `ui:new_campaign` / `ui:new_career` (creación de personaje, la usa el menú), `ui:story_after`
## (siguiente nodo de una historia tras cobrar su misión) y las secciones/pestañas de TabRegistry (carrera, fichas, reclutas, trabajos locales,
## Solaris, historias). También deja enlazada la lógica: CityDeps.wire_default() y CityHooks.install().
static var _cbs: Dictionary = {}

static func _hook(evt: String, f: Callable) -> void:
	if not _cbs.has(evt): _cbs[evt] = f
	var l: Array = Hooks._h.get(evt, [])
	if not (_cbs[evt] in l): Hooks.on(evt, _cbs[evt])

## Idempotente; si Hooks.clear_all() borró los ganchos, vuelve a engancharlos.
static func install(_force := false) -> void:
	CityDeps.wire_default()
	CityHooks.install()
	_hook("ui:open_city", func(): return CityScreen.enter())
	_hook("ui:new_campaign", func(pack, cname, custom, era):
		var cu: Variant = custom if (custom is Dictionary and not (custom as Dictionary).is_empty()) else null
		CharCreator.open(pack if str(pack) != "" else null, str(cname), cu, str(era), str(pack) == "career"); return true)
	_hook("ui:new_career", func(cname, era):
		CharCreator.open(null, str(cname), null, str(era), true); return true)
	_hook("ui:story_after", func(): return StoryDialog.after_battle())
	register_tabs()

static func register_tabs() -> void:
	TabRegistry.add_section("company", "career", func(ctx): return CareerCard.section(ctx), 15)
	TabRegistry.add_section("company", "story_after", func(ctx): return _story_probe(), 90)
	TabRegistry.add_section("people", "mw", func(ctx): return SheetDialog.people_section(ctx), 5)
	TabRegistry.add_section("people", "recruits", func(ctx): return SheetDialog.recruits_section(ctx), 30)
	TabRegistry.add_section("contracts", "local_jobs", func(ctx): return JobsScreen.section(ctx), 40)
	TabRegistry.add_section("contracts", "solaris", func(ctx): return SolarisScreen.section(ctx), 45)
	TabRegistry.register_tab("stories", ["Historias", "Stories", "Geschichten"], "scroll", 94, func(ctx): return StoryDialog.section(ctx),
		{"in_nav": false, "parent": "more", "desc": ["Hilos argumentales que surgen de los rumores de la ciudad.", "Story threads that grow from city rumours.", "Handlungsstränge aus den Gerüchten der Stadt."]})

## Si una misión de historia acaba de cerrarse, abre el siguiente nodo (sin efectos si no procede)
static func _story_probe() -> Control:
	if Stories.st_g()["cur"] != null and Stories.st_g()["cur"].get("wait") != null and Stories.st_g().get("last") != null:
		Callable(StoryDialog.after_battle).call_deferred()
	return null
