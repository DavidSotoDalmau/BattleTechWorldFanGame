class_name UIBoot
extends RefCounted
## Registra las pestañas y secciones integradas del hub en TabRegistry (idempotente).
static var _done := false

static func ensure_defaults() -> void:
	if _done: return
	_done = true
	TabRegistry.register_tab("company", ["Compañía", "Company", "Kompanie"], "co", 10, Callable())
	TabRegistry.register_tab("map", ["Mapa", "Map", "Karte"], "mp", 20, func(ctx): return MapPage.build(ctx))
	TabRegistry.register_tab("contracts", ["Contratos", "Contracts", "Verträge"], "ct", 30, Callable())
	TabRegistry.register_tab("people", ["Personal", "Personnel", "Personal"], "pe", 40, Callable())
	TabRegistry.register_tab("unit", ["Mi unidad", "My unit", "Meine Einheit"], "un", 50, Callable())
	TabRegistry.register_tab("market", ["Mercado", "Market", "Markt"], "ma", 60, Callable())
	TabRegistry.register_tab("more", ["Más", "More", "Mehr"], "mas", 90, Callable())
	TabRegistry.register_tab("diary", ["Diario", "Journal", "Tagebuch"], "book", 91, Callable(), {"in_nav": false, "parent": "more", "desc": ["Historial de la compañía.", "Company history.", "Chronik der Kompanie."]})
	TabRegistry.register_tab("chronicle", ["Crónica", "Chronicle", "Chronik"], "scroll", 92, Callable(), {"in_nav": false, "parent": "more", "desc": ["Historia de la época y noticias.", "History of the era and news.", "Geschichte der Epoche und Nachrichten."]})
	TabRegistry.register_tab("mrb", ["La Junta", "The Board", "Das Gremium"], "scale", 93, Callable(), {"in_nav": false, "parent": "contracts", "desc": ["Calificación, fianzas y revisión.", "Rating, bonds and review.", "Bewertung, Kautionen und Prüfung."]})
	# secciones integradas (orden 10, 20, 30...: otros módulos intercalan con valores intermedios)
	TabRegistry.add_section("company", "bridge", func(ctx): return CompanyTab.bridge(ctx), 10)
	TabRegistry.add_section("company", "unit_summary", func(ctx): return CompanyTab.unit_summary(ctx), 20)
	TabRegistry.add_section("company", "warehouse", func(ctx): return CompanyTab.warehouse(ctx), 30)
	TabRegistry.add_section("contracts", "board", func(ctx): return ContractsTab.board_card(ctx), 10)
	TabRegistry.add_section("contracts", "list", func(ctx): return ContractsTab.contracts(ctx), 20)
	TabRegistry.add_section("people", "crew", func(ctx): return PeopleTab.crew(ctx), 10)
	TabRegistry.add_section("people", "techs", func(ctx): return PeopleTab.techs(ctx), 20)
	TabRegistry.add_section("people", "recruits", func(ctx): return PeopleTab.recruits(ctx), 30)
	TabRegistry.add_section("unit", "head", func(ctx): return UnitTab.head(ctx), 10)
	TabRegistry.add_section("unit", "mechs", func(ctx): return UnitTab.mech_bay(ctx), 20)
	TabRegistry.add_section("unit", "support", func(ctx): return UnitTab.support(ctx), 30)
	TabRegistry.add_section("unit", "aero", func(ctx): return UnitTab.aero(ctx), 40)
	TabRegistry.add_section("unit", "ships", func(ctx): return UnitTab.ships(ctx), 50)
	TabRegistry.add_section("market", "mechs", func(ctx): return MarketTab.mechs(ctx), 10)
	TabRegistry.add_section("market", "intro", func(ctx): return MarketTab.funds(ctx), 5)
	TabRegistry.add_section("more", "menu", func(ctx): return MoreTab.menu(ctx), 10)
	TabRegistry.add_section("diary", "log", func(ctx): return MoreTab.diary(ctx), 10)
	TabRegistry.add_section("chronicle", "tl", func(ctx): return MoreTab.chronicle(ctx), 10)
	TabRegistry.add_section("mrb", "page", func(ctx): return ContractsTab.mrb_page(ctx), 10)

static func reset_for_tests() -> void:
	_done = false
	TabRegistry.reset()
	ensure_defaults()
