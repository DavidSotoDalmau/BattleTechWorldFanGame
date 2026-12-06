class_name MapPage
extends HBoxContainer
## Pestaña Mapa: mapa estelar + panel lateral (búsqueda, atajos, capas, leyenda de casas, información del sistema y ruta, viaje).
static var _cam := {}
var state: Dictionary
var hub: HubScreen
var map: StarMapView
var info_box: VBoxContainer
var res_box: HFlowContainer
var wp_mode := false
var via: Array = []

static func build(ctx: Dictionary) -> Control:
	var p := MapPage.new()
	p.state = ctx["state"]; p.hub = ctx["hub"]
	return p

func _ready() -> void:
	add_theme_constant_override("separation", 16)
	WorldAdapter.load_data()
	var s := state
	map = StarMapView.new(); map.size_flags_horizontal = Control.SIZE_EXPAND_FILL; map.custom_minimum_size = Vector2(700, 820)
	map.set_state(s)
	if _cam.has("cx"):
		map.cx = _cam["cx"]; map.cy = _cam["cy"]; map.zoom = _cam["zoom"]
		for k in _cam.get("layers", {}): map.layers[k] = _cam["layers"][k]
	else:
		map.zoom = 1.3; map.cx = WorldAdapter.SYS[s["loc"]]["x"]; map.cy = WorldAdapter.SYS[s["loc"]]["y"]
	add_child(map)
	map.system_selected.connect(_on_selected)
	map.system_activated.connect(func(k): _on_selected(k, true))
	# controles de zoom superpuestos
	var zc := UIK.vbox(6); zc.set_anchors_preset(Control.PRESET_TOP_RIGHT); zc.position = Vector2(-52, 10); zc.size = Vector2(44, 100)
	zc.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT); zc.offset_left = -56; zc.offset_top = 10; zc.offset_right = -10
	for z in [["plus", "+", func(): map.zoom_at(1.35, map.size / 2)], ["minus", "-", func(): map.zoom_at(0.74, map.size / 2)], ["locate", "", func(): map.center_on(s["loc"], maxf(map.zoom, 1.3))], ["fit", "", func(): map.fit_all()]]:
		var b := UIK.btn("", z[2], "sm", z[0]); b.custom_minimum_size = Vector2(44, 44); zc.add_child(b)
	map.add_child(zc)
	# panel lateral
	var side_sc := ScrollContainer.new(); side_sc.custom_minimum_size = Vector2(540, 0); side_sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var side := UIK.vbox(12); side.size_flags_horizontal = Control.SIZE_EXPAND_FILL; side_sc.add_child(side)
	add_child(side_sc)
	side.add_child(UIK.label(UIK.T("%s sistemas de la Esfera Interior y la Periferia (%s). Arrastra y usa la rueda para moverte. Pulsa un sistema para trazar la ruta; púlsalo otra vez para saltar.", "%s systems of the Inner Sphere and the Periphery (%s). Drag and use the wheel to move. Click a system to plot the route; click it again to jump.", "%s Systeme der Inneren Sphäre und der Peripherie (%s). Ziehen und Mausrad zum Bewegen. Klicke ein System für die Route; klicke erneut zum Springen.") % [U.fmt(WorldAdapter.SYSK.size()), WorldAdapter.date_str(s)], "Sub", true))
	var sr := UIK.hbox(8); sr.add_child(UIK.icon("search", 22, UITheme.INK2))
	var search := LineEdit.new(); search.placeholder_text = UIK.T("Buscar sistema", "Search system", "System suchen"); search.size_flags_horizontal = Control.SIZE_EXPAND_FILL; search.name = "Search"
	search.text_changed.connect(_on_search); sr.add_child(search); side.add_child(sr)
	res_box = UIK.flow(6); side.add_child(res_box)
	var quick := UIK.flow(6)
	quick.add_child(UIK.btn(UIK.T("Mi posición", "My position", "Meine Position"), func(): _pick(s["loc"]), "sm", "locate"))
	quick.add_child(UIK.btn(WorldAdapter.sys_name(WorldAdapter.hub(s)), func(): _pick(WorldAdapter.hub(s)), "sm", "star"))
	if WorldAdapter.SYS.has("terra"): quick.add_child(UIK.btn("Terra", func(): _pick("terra"), "sm"))
	for c in s.get("contracts", []):
		if c.get("id") == s.get("active"): quick.add_child(UIK.btn(UIK.T("Contrato", "Contract", "Vertrag"), func(): _pick(c["sys"]), "sm", "flag"))
	side.add_child(quick)
	var lay := UIK.flow(6); lay.add_child(UIK.label(UIK.T("Capas:", "Layers:", "Ebenen:"), "Sub"))
	for L in [["houses", UIK.T("Casas", "Houses", "Häuser")], ["war", UIK.T("Frentes", "Fronts", "Fronten")], ["reach", UIK.T("Alcance", "Range", "Reichweite")], ["grid", UIK.T("Anillos", "Rings", "Ringe")]]:
		var key: String = L[0]
		var b := UIK.btn(L[1], Callable(), "on" if map.layers[key] else "sm"); b.name = "Layer_" + key
		b.pressed.connect(func(): map.set_layer(key, not map.layers[key]); b.theme_type_variation = "BtnOn" if map.layers[key] else "BtnSm")
		lay.add_child(b)
	side.add_child(lay)
	side.add_child(_legend())
	info_box = UIK.vbox(10); side.add_child(info_box)
	_refresh_info()

func _exit_tree() -> void:
	if map: _cam = {"cx": map.cx, "cy": map.cy, "zoom": map.zoom, "layers": map.layers.duplicate()}

func _legend() -> Control:
	var f := UIK.flow(6)
	var items: Array = []
	for k in map.faction_counts(): if map.faction_counts()[k] >= 12: items.append([k, map.faction_counts()[k]])
	items.sort_custom(func(a, b): return a[1] > b[1])
	for it in items:
		var code: String = it[0]
		var b := Button.new(); b.theme_type_variation = "BtnGhost"; b.text = WorldAdapter.fac_name(code); b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_size_override("font_size", 14); b.tooltip_text = "%d %s" % [it[1], UIK.T("sistemas", "systems", "Systeme")]
		b.icon = _dot(WorldAdapter.fac_color(code)); b.add_theme_constant_override("icon_max_width", 12)
		b.pressed.connect(func(): map.highlight = "" if map.highlight == code else code; map.queue_redraw())
		f.add_child(b)
	return f

func _dot(c: Color) -> Texture2D:
	var img := Image.create(16, 16, false, Image.FORMAT_RGBA8); img.fill(Color(0, 0, 0, 0))
	for x in 16:
		for y in 16:
			if Vector2(x - 7.5, y - 7.5).length() <= 7: img.set_pixel(x, y, c)
	return ImageTexture.create_from_image(img)

func _on_search(t: String) -> void:
	UIK.clear(res_box)
	var q := _norm(t.strip_edges())
	if q.length() < 2: return
	var m: Array = []
	for k in WorldAdapter.SYSK:
		if _norm(WorldAdapter.SYS[k]["n"]).contains(q): m.append(k)
	m.sort_custom(func(a, b): return float(WorldAdapter.pop(b, state)) < float(WorldAdapter.pop(a, state)) if false else WorldAdapter.pop(a, state) > WorldAdapter.pop(b, state))
	for k in m.slice(0, 8): res_box.add_child(UIK.btn(WorldAdapter.sys_name(k), func(): _pick(k), "sm"))
	if m.is_empty(): res_box.add_child(UIK.label(UIK.T("Sin resultados.", "No results.", "Keine Ergebnisse."), "Sub"))

func _norm(s: String) -> String:
	return s.to_lower().replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ü", "u").replace("ñ", "n")

func _pick(k: String) -> void:
	via = []; wp_mode = false
	state["sel"] = k; map.sel = k; map.via = []
	map.center_on(k, maxf(map.zoom, 1.1))
	_update_route(); _refresh_info()

func _on_selected(k: String, activate := false) -> void:
	if wp_mode:
		if state["sel"] == state["loc"] or not state.has("sel"): state["sel"] = k; via = []
		elif k == state["loc"] or k == state["sel"]: AppShell.toast(UIK.T("Elige un sistema distinto del origen y del destino.", "Pick a system other than origin and destination.", "Wähle ein anderes System als Start und Ziel."), "warn")
		else:
			if k in via: via.erase(k)
			else:
				via.append(k)
				if WorldAdapter.plan_trip(state["loc"], state["sel"], via, state).is_empty(): via.pop_back(); AppShell.toast(UIK.T("Esa parada no tiene ruta de salto.", "That stop has no jump route.", "Dieser Halt hat keine Sprungroute."), "warn")
		_update_route(); _refresh_info(); return
	if activate and k == state["sel"] and k != state["loc"]:
		TravelDialog.open(hub, k, via); return
	state["sel"] = k; via = []; map.sel = k
	_update_route(); _refresh_info()

func _update_route() -> void:
	map.via = via
	var k: String = state["sel"]
	if k == state["loc"] and via.is_empty(): map.route = []
	else:
		var P := WorldAdapter.plan_trip(state["loc"], k, via, state)
		map.route = P.get("hops", [])
	map.queue_redraw()

func _refresh_info() -> void:
	UIK.clear(info_box)
	var s := state; var id: String = s.get("sel", s["loc"])
	if not WorldAdapter.SYS.has(id): return
	var q: Dictionary = WorldAdapter.SYS[id]; var o := WorldAdapter.own(id, s); var ih := WorldAdapter.inhab(id, s)
	var card := UIK.card(true); var cb := UIK.cbox(card)
	var head := UIK.hbox(10); var nm := UIK.label(q["n"], "H2"); nm.size_flags_horizontal = Control.SIZE_EXPAND_FILL; head.add_child(nm)
	head.add_child(UIK.chip(WorldAdapter.fac_name(o) if ih else UIK.T("Sin población", "Uninhabited", "Unbewohnt"), WorldAdapter.fac_color(o) if ih else Color(0, 0, 0, 0)))
	cb.add_child(head)
	var stt: String = [UIK.T("ninguna", "none", "keine"), UIK.T("cénit", "zenith", "Zenit"), UIK.T("nadir", "nadir", "Nadir"), UIK.T("cénit y nadir", "zenith and nadir", "Zenit und Nadir")][WorldAdapter.st_bits(id, s)]
	cb.add_child(UIK.label(UIK.T("Población %s · estrella %s · recarga %d h · estaciones: %s", "Population %s · star %s · recharge %d h · stations: %s", "Bevölkerung %s · Stern %s · Aufladung %d h · Stationen: %s") % [WorldAdapter.pop_fmt(WorldAdapter.pop(id, s)), q["sp"], WorldAdapter.rc_of(id), stt], "Sub", true))
	var ds: Dictionary = GameData.dropships.get(s["ds"], {"n": "?", "g": 1.0})
	cb.add_child(UIK.label(UIK.T("Del punto de salto al planeta: %.1f días con tu %s%s", "From jump point to planet: %.1f days with your %s%s", "Vom Sprungpunkt zum Planeten: %.1f Tage mit deiner %s%s") % [WorldAdapter.tr_of(id) / sqrt(float(ds["g"])), ds["n"], "" if ih else UIK.T(" (estimado)", " (estimated)", " (geschätzt)")], "Sub", true))
	if id == WorldAdapter.hub(s): cb.add_child(UIK.label(UIK.T("Centro mercenario: sede de la %s.", "Mercenary hub: seat of the %s.", "Söldnerzentrum: Sitz der %s.") % WorldAdapter.mrb_name(s), "Ok", true))
	var K := WorldAdapter.dkey(s); var w := WorldAdapter.war_of(id, K)
	if not w.is_empty(): cb.add_child(UIK.label(UIK.T("Frente de guerra: %s → %s (%d/%02d).", "War front: %s → %s (%d/%02d).", "Kriegsfront: %s → %s (%d/%02d).") % [WorldAdapter.fac_name(w["prev"]), WorldAdapter.fac_name(w["nw"]), int(w["ym"]) / 100, int(w["ym"]) % 100], "Warn", true))
	for line in WorldAdapter.sys_ctx(id): cb.add_child(UIK.rich(UITr.t(str(line))))
	var nc := 0
	for c in s.get("contracts", []): if c["sys"] == id: nc += 1
	if nc > 0: cb.add_child(UIK.label(UIK.T("Contratos aquí: %d", "Contracts here: %d", "Verträge hier: %d") % nc, "Sub"))
	if id == s["loc"]:
		cb.add_child(UIK.label(UIK.T("Tu compañía está aquí.", "Your company is here.", "Deine Kompanie ist hier."), "Ok"))
	else:
		var P := WorldAdapter.plan_trip(s["loc"], id, via, s)
		if P.is_empty(): cb.add_child(UIK.label(UIK.T("Sin ruta: no hay una cadena de saltos de 30 ly o menos hasta este sistema.", "No route: there is no chain of jumps of 30 ly or less to this system.", "Keine Route: Es gibt keine Kette von Sprüngen bis 30 LJ zu diesem System."), "Bad", true))
		else: cb.add_child(_route_table(P)); cb.add_child(_trip_buttons(P, id))
		cb.add_child(_wp_row())
	info_box.add_child(card)

func _route_table(P: Dictionary) -> Control:
	var v := UIK.vbox(4)
	v.add_child(UIK.label(UIK.T("Ruta de salto (%d salto(s), cada uno de 30 ly o menos)", "Jump route (%d jump(s), each 30 ly or less)", "Sprungroute (%d Sprung/Sprünge, je 30 LJ oder weniger)") % P["jumps"], "Brass", true))
	var sc := ScrollContainer.new(); sc.custom_minimum_size = Vector2(0, mini(180, 28 * P["jumps"] + 6)); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var lv := UIK.vbox(2)
	var hops: Array = P["hops"]
	for i in range(1, hops.size()):
		var a: String = hops[i - 1]; var k: String = hops[i]
		var last := i == hops.size() - 1
		var h := UIK.hbox(8)
		h.add_child(UIK.label(str(i), "Sub")); var t := UIK.label("%s → %s%s" % [WorldAdapter.sys_name(a), WorldAdapter.sys_name(k), (" [" + UIK.T("parada", "stop", "Halt") + "]") if k in via else ""]); t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; t.clip_text = true; h.add_child(t)
		h.add_child(UIK.label("%d ly" % roundi(WorldAdapter.hyp(a, k)), "Sub")); h.add_child(UIK.label("—" if last else "%.1f d" % P["stops"][i - 1], "Sub"))
		lv.add_child(h)
	sc.add_child(lv); v.add_child(sc)
	var adv := WorldAdapter.tr_adv(state["sel"], P, state)
	v.add_child(UIK.kv(UIK.T("Longitud de la ruta", "Route length", "Routenlänge"), "%d ly (%s: %d)" % [roundi(P["D"]), UIK.T("recta", "straight", "gerade"), roundi(P["straight"])]))
	v.add_child(UIK.kv(UIK.T("Tiempo estimado", "Estimated time", "Geschätzte Zeit"), UIK.T("%d días", "%d days", "%d Tage") % P["days"]))
	v.add_child(UIK.kv(UIK.T("Pasaje", "Passage", "Passage"), (U.fmt(P["fee"]) + " C") if P["fee"] > 0 else UIK.T("incluido (JumpShip propio)", "included (own JumpShip)", "inklusive (eigenes JumpShip)")))
	v.add_child(UIK.kv(UIK.T("Combustible", "Fuel", "Treibstoff"), U.fmt(P["fuel"]) + " C"))
	v.add_child(UIK.kv(UIK.T("Total", "Total", "Gesamt"), U.fmt(P["cost"]) + " C", UITheme.BRASS))
	if adv > 0: v.add_child(UIK.kv(UIK.T("Lo paga el contratante", "Paid by the client", "Zahlt der Auftraggeber"), "−%s C" % U.fmt(adv), UITheme.OK))
	return v

func _trip_buttons(P: Dictionary, id: String) -> Control:
	var h := UIK.flow(8)
	var go := UIK.btn(UIK.T("Saltar hasta %s", "Jump to %s", "Springe nach %s") % WorldAdapter.sys_name(id) + ((" (%d)" % P["jumps"]) if P["jumps"] > 1 else ""), func(): TravelDialog.open(hub, id, via), "pri", "ship"); go.name = "TravelBtn"
	h.add_child(go)
	if P["jumps"] > 1: h.add_child(UIK.btn(UIK.T("Solo el 1.er salto → %s", "First jump only → %s", "Nur der 1. Sprung → %s") % WorldAdapter.sys_name(P["hops"][1]), func(): TravelDialog.open(hub, P["hops"][1], []), "sm"))
	return h

func _wp_row() -> Control:
	var h := UIK.flow(8)
	h.add_child(UIK.btn(UIK.T("Tocando paradas: pulsa para terminar", "Picking stops: press to finish", "Halte wählen: zum Beenden drücken") if wp_mode else UIK.T("+ Añadir parada intermedia", "+ Add intermediate stop", "+ Zwischenhalt hinzufügen"), func(): wp_mode = not wp_mode; _refresh_info(), "on" if wp_mode else "sm"))
	if not via.is_empty(): h.add_child(UIK.btn(UIK.T("Quitar paradas", "Clear stops", "Halte entfernen"), func(): via = []; _update_route(); _refresh_info(), "sm"))
	return h
