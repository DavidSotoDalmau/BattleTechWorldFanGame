class_name TabRegistry
extends RefCounted
## Registro de pestañas y secciones del hub. Equivale a `HOOK.filter('view:market', html)` de la web: en lugar de concatenar HTML,
## cada módulo añade SECCIONES (Controls) a una pestaña, o registra pestañas nuevas.
##
##   TabRegistry.add_section("market", "mi_seccion", func(ctx): return UIK.label("hola"), 60)
##   TabRegistry.register_tab("workshop", ["Taller", "Workshop", "Werkstatt"], "wrench", 80, builder, {"in_nav": false, "parent": "more"})
##
## Ids de pestaña integrados: company, map, contracts, people, unit, market, more, diary, chronicle, mrb.
## Los builders de sección reciben `ctx` (Dictionary: {"state": GameState.s, "tab": id, "shell": AppShell}) y devuelven un Control o null.
## Orden: números bajos primero (las secciones integradas usan 10, 20, 30...). Una sección con el mismo id sustituye a la anterior.
static var tabs: Dictionary = {}       # id -> {id, title:[es,en,de], icon, order, builder:Callable, in_nav, parent}
static var sections: Dictionary = {}   # tab id -> Array de {id, order, builder}

static func register_tab(id: String, title: Array, icon: String, order: int, builder: Callable, opts: Dictionary = {}) -> void:
	tabs[id] = {"id": id, "title": title, "icon": icon, "order": order, "builder": builder,
		"in_nav": opts.get("in_nav", true), "parent": opts.get("parent", ""), "desc": opts.get("desc", [])}

static func add_section(tab_id: String, sec_id: String, builder: Callable, order := 50) -> void:
	var a: Array = sections.get(tab_id, [])
	for i in range(a.size() - 1, -1, -1):
		if a[i]["id"] == sec_id: a.remove_at(i)
	a.append({"id": sec_id, "order": order, "builder": builder})
	a.sort_custom(func(x, y): return x["order"] < y["order"])
	sections[tab_id] = a

static func remove_section(tab_id: String, sec_id: String) -> void:
	var a: Array = sections.get(tab_id, [])
	for i in range(a.size() - 1, -1, -1):
		if a[i]["id"] == sec_id: a.remove_at(i)

static func section_ids(tab_id: String) -> Array:
	return sections.get(tab_id, []).map(func(x): return x["id"])

static func nav_tabs() -> Array:
	var a: Array = []
	for k in tabs: if tabs[k]["in_nav"]: a.append(tabs[k])
	a.sort_custom(func(x, y): return x["order"] < y["order"])
	return a

static func title_of(id: String) -> String:
	var t: Dictionary = tabs.get(id, {})
	if t.is_empty(): return id
	var a: Array = t["title"]
	return I18n.tx(a[0], a[1] if a.size() > 1 else "", a[2] if a.size() > 2 else "")

static func desc_of(id: String) -> String:
	var a: Array = tabs.get(id, {}).get("desc", [])
	if a.is_empty(): return ""
	return I18n.tx(a[0], a[1] if a.size() > 1 else "", a[2] if a.size() > 2 else "")

static func children_of(parent: String) -> Array:
	var a: Array = []
	for k in tabs: if tabs[k]["parent"] == parent: a.append(tabs[k])
	a.sort_custom(func(x, y): return x["order"] < y["order"])
	return a

## Construye el contenido de una pestaña: sus secciones en orden dentro de un VBox. Emite Hooks "ui:tab_built" [id, vbox].
static func build_tab(id: String, ctx: Dictionary) -> Control:
	var box := UIK.vbox(14)
	ctx["tab"] = id
	var t: Dictionary = tabs.get(id, {})
	if not t.is_empty() and t["builder"].is_valid():
		var c: Control = t["builder"].call(ctx)
		if c: box.add_child(c)
	for s in sections.get(id, []):
		var c2: Control = s["builder"].call(ctx)
		if c2: box.add_child(c2)
	Hooks.emit("ui:tab_built", [id, box])
	return box

static func reset() -> void:
	tabs.clear(); sections.clear()
