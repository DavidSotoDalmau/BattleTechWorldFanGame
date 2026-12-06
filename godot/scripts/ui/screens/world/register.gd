class_name WorldScreens
extends RefCounted
## Registro de las pantallas del módulo world en el hub: `WorldScreens.install()` (lo invoca godot/scripts/game/boot.gd). Idempotente.
## Sustituye las secciones `contracts/list` y `chronicle/tl`; añade las páginas Política y Liga (menú Más), lanzas/campaña planetaria
## (pestaña Mi unidad) y la ficha política del sistema (pestaña Mapa). Hooks: `ui:open_planetary`. Emite `ui:planetary_battle [choque]`.
static var _cbs: Dictionary = {}

static func _hook(evt: String, f: Callable) -> void:
	if not _cbs.has(evt): _cbs[evt] = f
	if not (_cbs[evt] in Hooks._h.get(evt, [])): Hooks.on(evt, _cbs[evt])

static func install(_force := false) -> void:
	_hook("ui:open_planetary", func(): return PlanetaryScreen.open() != null)
	register_tabs()

static func register_tabs() -> void:
	TabRegistry.add_section("contracts", "list", func(ctx): return ContractScreens.section(ctx), 20)
	TabRegistry.add_section("chronicle", "tl", func(ctx): return ChronicleScreen.section(ctx), 10)
	TabRegistry.add_section("unit", "lances", func(ctx): return PlanetaryScreen.section(ctx), 25)
	TabRegistry.add_section("map", "sysinfo", func(ctx): return ChronicleScreen.map_section(ctx), 90)
	TabRegistry.register_tab("politics", ["Política", "Politics", "Politik"], "flag", 95, func(ctx): return PoliticsScreen.politics(ctx),
		{"in_nav": false, "parent": "more", "desc": ["Reputación con las Casas, honores y conquista.", "Reputation with the Houses, honours and conquest.", "Ruf bei den Häusern, Ehren und Eroberung."]})
	TabRegistry.register_tab("league", ["Liga Estelar", "Star League", "Sternenliga"], "star", 96, func(ctx): return PoliticsScreen.league(ctx),
		{"in_nav": false, "parent": "more", "desc": ["Consejo, tributo y secesión.", "Council, tribute and secession.", "Rat, Tribut und Sezession."]})
