class_name CityScreen
extends Control
## Pantalla de la ciudad: plano del distrito con las tres franjas (mañana/tarde/noche), paseo del peón, visita de lugares, lugares singulares
## de las capitales, encuentros callejeros y accesos a fichas, historias, trabajos locales y arenas. (36-ciudad.js, 44-ciudad-mapa.js)
## Se abre con CityScreen.enter() (hook `ui:open_city`): consume el día de la salida y sustituye al hub hasta volver a la nave.
var map_view: CityMapView
var side: VBoxContainer
var head_box: HBoxContainer
var msg_label: Label
var busy := false

static func enter() -> bool:
	if AppShell.instance == null: return false
	var r := CityLogic.city_start()
	if not r.get("ok", false):
		var m := str(r.get("msg", ""))
		AppShell.toast(UITr.t(m) if m != "" else SWC.T("No puedes salir ahora.", "You can't go out now.", "Du kannst jetzt nicht hinaus."), "warn")
		return false
	var s := CityScreen.new()
	AppShell.instance._set_screen(s, "city")
	return true

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var root := VBoxContainer.new(); root.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_theme_constant_override("separation", 0); add_child(root)
	var bar := PanelContainer.new(); bar.theme_type_variation = "Bar"; root.add_child(bar)
	head_box = UIK.hbox(18); bar.add_child(head_box)
	var body := HBoxContainer.new(); body.size_flags_vertical = Control.SIZE_EXPAND_FILL; body.add_theme_constant_override("separation", 0); root.add_child(body)
	var mp := MarginContainer.new(); mp.size_flags_horizontal = Control.SIZE_EXPAND_FILL; mp.size_flags_vertical = Control.SIZE_EXPAND_FILL
	for sd in ["left", "right", "top", "bottom"]: mp.add_theme_constant_override("margin_" + sd, 18)
	body.add_child(mp)
	var pv := PanelContainer.new(); pv.theme_type_variation = "CardHi"; pv.size_flags_horizontal = Control.SIZE_EXPAND_FILL; pv.size_flags_vertical = Control.SIZE_EXPAND_FILL; mp.add_child(pv)
	map_view = CityMapView.new(); map_view.size_flags_horizontal = Control.SIZE_EXPAND_FILL; map_view.size_flags_vertical = Control.SIZE_EXPAND_FILL
	map_view.custom_minimum_size = Vector2(700, 480); map_view.tapped.connect(_on_tap); pv.add_child(map_view)
	var rail := PanelContainer.new(); rail.theme_type_variation = "Bar"; rail.custom_minimum_size = Vector2(440, 0)
	var rs := rail.get_theme_stylebox("panel").duplicate() as StyleBoxFlat; rs.border_width_bottom = 0; rs.border_width_left = 1; rs.border_color = UITheme.LINE
	rail.add_theme_stylebox_override("panel", rs); body.add_child(rail)
	var sc := ScrollContainer.new(); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; rail.add_child(sc)
	side = UIK.vbox(10); sc.add_child(UIK.margin(side, 8, 0, 14, 8)); side.custom_minimum_size.x = 400
	rebuild()

func rebuild() -> void:
	var o: Dictionary = GameState.s.get("out", {})
	var m := CityLogic.walk_map()
	map_view.setup(m, int(o.get("node", m["start"])), int(o.get("slot", 0)), o.get("vis", []))
	_build_head(); _build_side()

func _slot() -> int:
	return int(GameState.s.get("out", {}).get("slot", 0))

func _build_head() -> void:
	UIK.clear(head_box)
	var s := GameState.s
	var t := UIK.vbox(0)
	t.add_child(UIK.label(SWC.T("DISTRITO", "DISTRICT", "BEZIRK"), "Sub"))
	t.add_child(UIK.label(WorldAdapter.sys_name(str(s["loc"])), "H2"))
	head_box.add_child(t)
	head_box.add_child(UIK.spacer())
	var sl := _slot()
	var names: Array = CityLogic.slot_names()
	for i in 3:
		var state := SWC.T("pasada", "past", "vorbei") if i < sl else (SWC.T("ahora", "now", "jetzt") if i == sl else SWC.T("libre", "free", "frei"))
		var chip := UIK.chip("%s · %s" % [SWC.T(str(names[i]), ["Morning", "Afternoon", "Night"][i], ["Morgen", "Nachmittag", "Nacht"][i]), state], UITheme.BRASS if i == sl else (UITheme.LINE if i < sl else UITheme.OK))
		chip.name = "Slot%d" % i
		head_box.add_child(chip)
	head_box.add_child(UIK.spacer())
	var meta := UIK.hbox(16)
	meta.add_child(UIK.chip("%s C" % SWC.fmt(s.get("cb", 0)), UITheme.BRASS))
	meta.add_child(UIK.chip("%s %d" % [SWC.T("Rep.", "Rep.", "Ruf"), CityLogic.eff_rep()], UITheme.FRIEND))
	head_box.add_child(meta)
	var back := UIK.btn(SWC.T("Volver a la nave", "Back to the ship", "Zurück zum Schiff"), func(): leave(), "sm", "ship"); back.name = "LeaveBtn"
	head_box.add_child(back)

func _build_side() -> void:
	UIK.clear(side)
	var s := GameState.s
	side.add_child(UIK.margin(UIK.label(SWC.T("Lugares", "Places", "Orte"), "H3"), 4, 6, 0, 0))
	var sl := _slot()
	var hint := UIK.label(SWC.T("Toca una manzana del plano o pulsa Ir. Cada visita gasta una franja del día.", "Tap a block on the map or press Go. Each visit uses one time slot.", "Tippe auf einen Block der Karte oder drücke Gehen. Jeder Besuch verbraucht einen Zeitabschnitt."), "Sub", true)
	side.add_child(hint)
	msg_label = UIK.label("", "Warn", true); msg_label.name = "Msg"; side.add_child(msg_label)
	var m := CityLogic.walk_map()
	for p in CityLogic.pois_here():
		var open := CityLogic.poi_open(p, sl)
		var card := UIK.card(false, 4); var cb := UIK.cbox(card)
		var h := UIK.hbox(10)
		var dot := ColorRect.new(); dot.color = Color(str(p["col"])); dot.custom_minimum_size = Vector2(8, 38); h.add_child(dot)
		var v := UIK.vbox(0); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(UITr.t(str(p["n"])), "Brass" if open else "Sub"))
		var ss: Array = []
		for k in p["s"]: ss.append(["M", "T", "N"][k])
		v.add_child(UIK.label("%s · %s" % [" ".join(ss), SWC.T("abierto", "open", "geöffnet") if open else SWC.T("cerrado ahora", "closed now", "jetzt geschlossen")], "Sub"))
		h.add_child(v)
		var pid: String = p["id"]
		var go := UIK.btn(SWC.T("Ir", "Go", "Gehen"), func(): visit_poi(pid), "smpri" if open else "sm"); go.name = "Go_" + pid; go.disabled = not open
		h.add_child(go)
		cb.add_child(h)
		if pid in GameState.s["out"].get("vis", []): v.add_child(UIK.label(SWC.T("visitado hoy", "visited today", "heute besucht"), "Ok"))
		side.add_child(card)
	if m.get("cap") != null:
		side.add_child(UIK.margin(UIK.label(SWC.T("Lugares singulares", "Landmarks", "Wahrzeichen"), "H3"), 4, 10, 0, 0))
		for c in m["cells"]:
			if str(c["t"]) != "lm": continue
			var lm: Dictionary = c["lm"]
			var ok := CityLogic.eff_rep() >= int(lm["rep"])
			var card2 := UIK.card(false, 4); var cb2 := UIK.cbox(card2)
			var h2 := UIK.hbox(10)
			var dot2 := ColorRect.new(); dot2.color = Color(str(lm["col"])); dot2.custom_minimum_size = Vector2(8, 38); h2.add_child(dot2)
			var v2 := UIK.vbox(0); v2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			v2.add_child(UIK.label(Scenes.lt(lm["n"]), "Brass" if ok else "Sub"))
			v2.add_child(UIK.label(SWC.T("Reputación %d", "Reputation %d", "Ruf %d") % int(lm["rep"]) if not ok else SWC.T("accesible", "accessible", "zugänglich"), "Bad" if not ok else "Ok"))
			h2.add_child(v2)
			var cc: Dictionary = c
			var go2 := UIK.btn(SWC.T("Ir", "Go", "Gehen"), func(): visit_lm(cc), "smpri" if ok else "sm"); go2.name = "GoLm_" + str(lm["id"])
			h2.add_child(go2); cb2.add_child(h2); side.add_child(card2)
	# accesos
	side.add_child(UIK.margin(UIK.label(SWC.T("Gestiones", "Errands", "Erledigungen"), "H3"), 4, 10, 0, 0))
	var fl := UIK.flow(8)
	fl.add_child(UIK.btn(SWC.T("Fichas MechWarrior", "MechWarrior sheets", "MechWarrior-Akten"), func(): SheetDialog.open_list(), "sm", "pe"))
	fl.add_child(UIK.btn(SWC.T("Trabajos locales", "Local jobs", "Lokale Jobs"), func(): JobsScreen.open(), "sm", "ct"))
	if s["loc"] == "solaris": fl.add_child(UIK.btn(SWC.T("Arenas de Solaris", "Solaris arenas", "Solaris-Arenen"), func(): SolarisScreen.open(), "sm", "target"))
	if Stories.st_g()["cur"] != null: fl.add_child(UIK.btn(SWC.T("Historia en curso", "Story in progress", "Laufende Geschichte"), func(): StoryDialog.open(), "smpri", "scroll"))
	side.add_child(fl)

func _msg(t: String) -> void:
	if msg_label: msg_label.text = t

func leave() -> void:
	CityLogic.city_exit()
	SWC.save()
	AppShell.instance.show_hub("company")

# ---------- acciones ----------
func _on_tap(x: float, y: float) -> void:
	if busy or not CityLogic.out_live(): return
	var r := CityLogic.tap(x, y)
	match str(r["kind"]):
		"info": _msg(str(r["msg"]))
		"goto": _goto(int(r["node"]), Callable())
		"poi": visit_poi(str(r["block"]["id"]))
		"lm": visit_lm(r["block"])

func _goto(node: int, after: Callable) -> void:
	var w := CityLogic.walk_to(node)
	if w.is_empty(): return
	if w.get("stay", false):
		if after.is_valid(): after.call()
		return
	busy = true
	var path: Array = w["path"]; var length: float = w["length"]
	map_view.walk(path, func():
		busy = false
		var a := CityLogic.walk_arrive(node, length, false)
		if a.get("enc", false):
			SceneDialog.open("", _slot(), func(): _after_scene(after))
		elif after.is_valid(): after.call())

func visit_poi(id: String) -> void:
	if busy or not CityLogic.out_live(): return
	var p: Variant = CityLogic.poi_by_id(id)
	if p == null: return
	if not CityLogic.poi_open(p, _slot()):
		_msg(SWC.T("Ese lugar está cerrado a esta hora.", "That place is closed at this hour.", "Dieser Ort ist zu dieser Zeit geschlossen.")); return
	var door := -1
	for c in CityLogic.walk_map()["cells"]:
		if c.get("id") == id and str(c["t"]) == "poi": door = int(c["door"])
	var enter := func():
		var slot_before := _slot()
		var r := CityLogic.poi_visit(id)
		if not r.get("ok", false):
			_msg(UITr.t(str(r.get("msg", ""))))
		else:
			SceneDialog.open(id, slot_before, func(): _after_scene(Callable()))
	if door >= 0: _goto(door, enter)
	else: enter.call()

func visit_lm(cell: Dictionary) -> void:
	if busy or not CityLogic.out_live(): return
	var enter := func():
		var slot_before := _slot()
		var r := CityLogic.lm_enter(cell)
		match str(r["state"]):
			"locked": _locked_dialog(cell, r)
			"scene": SceneDialog.open(str(cell["id"]), slot_before, func(): _after_scene(Callable()))
			_: _msg(SWC.T("Ya no queda tiempo hoy.", "There is no time left today.", "Heute bleibt keine Zeit mehr."))
	_goto(int(cell["door"]), enter)

func _locked_dialog(cell: Dictionary, r: Dictionary) -> void:
	var lm: Dictionary = r["lm"]
	var box := UIK.vbox(10)
	box.add_child(UIK.rich(Scenes.lt(lm["tx"])))
	box.add_child(UIK.label(SWC.T("Los guardias no te dejan pasar: hace falta reputación %d y tienes %d.", "The guards won't let you in: reputation %d is needed and you have %d.", "Die Wachen lassen dich nicht durch: Ruf %d nötig, du hast %d.") % [int(r["need"]), int(r["have"])], "Warn", true))
	var w := SWC.win(Scenes.lt(lm["n"]), func(win):
		win.box.add_child(box)
		var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
		var sneak := UIK.btn(SWC.T("Intentar colarse (Calle +2)", "Try to sneak in (Street +2)", "Sich hineinschleichen (Straße +2)"), func():
			var sr := CityLogic.lm_sneak(str(cell["id"]))
			win.close()
			if sr.get("ok", false):
				var fr := CityLogic.lm_force(str(cell["id"]))
				if fr.get("back", false): _msg(SWC.T("Ya no queda tiempo hoy.", "There is no time left today.", "Heute bleibt keine Zeit mehr."))
				else: SceneDialog.open(str(cell["id"]), _slot() - 1, func(): _after_scene(Callable()))
			else:
				AppShell.toast(SWC.T("Te pillan: pierdes 1 de reputación.", "You are caught: -1 reputation.", "Du wirst erwischt: -1 Ruf."), "bad")
				rebuild(), "pri"); sneak.name = "SneakBtn"
		row.add_child(sneak)
		row.add_child(UIK.btn(SWC.T("Volver", "Back", "Zurück"), func(): win.close(), ""))
		win.box.add_child(row), {"width": 760, "lock": true})
	w.data["cell"] = cell

func _after_scene(after: Callable) -> void:
	if not CityLogic.city_back():
		AppShell.toast(SWC.T("La jornada termina: vuelves a la nave.", "The day ends: you return to the ship.", "Der Tag endet: du kehrst zum Schiff zurück."), "info")
		SWC.save()
		AppShell.instance.show_hub("company")
		return
	rebuild()
	if after.is_valid(): after.call()
