class_name EcoScreens
extends RefCounted
## Registro de las pantallas del módulo economy: `EcoScreens.install()` (lo invoca godot/scripts/game/boot.gd).
## Sustituye (mismo id de sección) Mi unidad, Mercado y el almacén de Compañía, y añade: repuestos, apoyo, cazas, taller, astillero,
## y las tarjetas de misiones aéreas, navales e incursiones. Los combates (AeroBattle, SpaceBattle, RaidScreen) se abren desde ellas.
static var _alert_cb := Callable()

static func install(_force := false) -> void:
	UIBoot.ensure_defaults()
	Eco.init()
	var T := TabRegistry
	# Mi unidad
	T.add_section("unit", "head", func(ctx): return EUnit.head(ctx), 10)
	T.add_section("unit", "mechs", func(ctx): return EUnit.mech_bay(ctx), 20)
	T.add_section("unit", "support", func(ctx): return EUnit.support(ctx), 30)
	T.add_section("unit", "aero", func(ctx): return EUnit.aero(ctx), 40)
	T.add_section("unit", "ships", func(ctx): return EUnit.ships(ctx), 50)
	# Mercado
	T.add_section("market", "intro", func(ctx): return EMarket.funds(ctx), 5)
	T.add_section("market", "mechs", func(ctx): return EMarket.mechs(ctx), 10)
	T.add_section("market", "parts", func(ctx): return EMarket.parts(ctx), 20)
	T.add_section("market", "support", func(ctx): return EMarket.support_shop(ctx), 30)
	T.add_section("market", "aero", func(ctx): return EMarket.aero_shop(ctx), 40)
	T.add_section("market", "links", func(ctx): return EMarket.links(ctx), 50)
	# Compañía y Contratos
	T.add_section("company", "warehouse", func(ctx): return EUnit.warehouse_card(), 30)
	T.add_section("company", "raid", func(ctx): return ERaids.card(ctx), 5)
	T.add_section("contracts", "raid", func(ctx): return ERaids.card(ctx), 5)
	T.add_section("contracts", "aero", func(ctx): return EAero.card(ctx), 25)
	T.add_section("contracts", "warships", func(ctx): return SpaceScreens.card(ctx), 26)
	# páginas
	T.register_tab("workshop", ["Taller", "Workshop", "Werkstatt"], "wrench", 95, func(ctx): return EWorkshop.page(ctx), {"in_nav": false, "parent": "more", "desc": ["Diseña y fabrica tus propios mechs.", "Design and build your own mechs.", "Konstruiere und baue eigene Mechs."]})
	T.register_tab("shipyard", ["Astillero", "Shipyard", "Werft"], "ship", 96, func(ctx): return EShipyard.page(ctx), {"in_nav": false, "parent": "more", "desc": ["DropShips, JumpShips y WarShips.", "DropShips, JumpShips and WarShips.", "DropShips, JumpShips und WarShips."]})
	# alarma de incursión al abrir Compañía
	if not _alert_cb.is_valid():
		_alert_cb = func(id, _box):
			if str(id) == "company": ERaids.alert()
	var l: Array = Hooks._h.get("ui:tab_built", [])
	if not (_alert_cb in l): Hooks.on("ui:tab_built", _alert_cb)
