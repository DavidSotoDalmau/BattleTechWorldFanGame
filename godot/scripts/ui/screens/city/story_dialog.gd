class_name StoryDialog
extends RefCounted
## Ventana de las historias (41/42): texto trilingüe, opciones con coste o tirada de habilidad, misión de historia y final.
## `open(on_close)` muestra la historia en curso (Stories.view). `offer_list()` ofrece las historias disponibles.
static var current: SWC.Win = null

static func open(on_close: Callable = Callable()) -> SWC.Win:
	if Stories.st_g()["cur"] == null: return null
	var w := SWC.win("", func(win): _build(win), {"width": 880, "lock": true})
	w.data = {"on_close": on_close}
	w.refresh()
	current = w
	return w

static func _build(win: SWC.Win) -> void:
	var v := Stories.view()
	if v.is_empty(): _close(win); return
	var box := win.box
	win.set_title(UITr.t(str(v["title"])))
	var lines: Array = v.get("lines", [])
	if not lines.is_empty():
		var lc := UIK.card(); UIK.cbox(lc).add_child(SWC.lines_box(lines)); lc.name = "StoryLines"; box.add_child(lc)
	var tx := UIK.rich(str(v["text"])); tx.name = "StoryText"; box.add_child(tx)
	match str(v["state"]):
		"opts":
			var opts := UIK.vbox(8); opts.name = "Options"
			for o in v["options"]:
				var oi: Dictionary = o
				var b := Button.new(); b.name = "Opt%d" % int(oi["i"]); b.custom_minimum_size = Vector2(0, 54); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				b.alignment = HORIZONTAL_ALIGNMENT_LEFT
				var t := str(oi["t"])
				if oi.has("sk"): t += "   [%s %d+ · %d %%]" % [UITr.t(str(oi["skill"])), int(oi["need"]), roundi(float(oi["p"]) * 100.0)]
				elif int(oi.get("cost", 0)) > 0: t += "   [%s C]" % SWC.fmt(oi["cost"])
				b.text = t; b.disabled = bool(oi.get("disabled", false))
				if oi.has("actor"): b.tooltip_text = "%s: %s" % [SWC.T("Actúa", "Acts", "Handelt"), oi["actor"]]
				b.pressed.connect(func(): Stories.opt(int(oi["i"])); win.refresh())
				opts.add_child(b)
			box.add_child(opts)
		"pend":
			var pd: Dictionary = v["pend"]
			var after := UIK.vbox(8); after.visible = false
			box.add_child(SWC.dice_box(pd["ev"], func(): after.visible = true))
			box.add_child(after)
			if str(pd["text"]) != "": after.add_child(UIK.rich(str(pd["text"])))
			var cb := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): Stories.next(); win.refresh(), "pri"); cb.name = "NextBtn"
			after.add_child(cb)
		"ms":
			var mc := UIK.card(true); var mb := UIK.cbox(mc)
			mb.add_child(UIK.label(SWC.T("Misión de historia", "Story mission", "Story-Mission"), "H3"))
			mb.add_child(UIK.label("%s · %s" % [UITr.t(str(v["mission"]["types"])), UITr.t(str(v["mission"]["diff"]))], "Sub", true))
			mb.add_child(UIK.label(SWC.T("El contrato está en Contratos. Despliega para continuar la historia.", "The contract is under Contracts. Deploy to continue the story.", "Der Vertrag liegt unter Verträge. Starte den Einsatz, um die Geschichte fortzusetzen."), "", true))
			box.add_child(mc)
			var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
			var gb := UIK.btn(SWC.T("Ir a Contratos", "Go to Contracts", "Zu Verträge"), func():
				_close(win)
				var hub: Variant = AppShell.instance.current if AppShell.instance else null
				if hub is HubScreen: hub.go_tab("contracts"), "pri", "ct")
			gb.name = "GoContracts"; row.add_child(gb)
			box.add_child(row)
		"end":
			var row2 := UIK.hbox(10); row2.alignment = BoxContainer.ALIGNMENT_END
			var eb := UIK.btn(SWC.T("Fin de la historia", "End of the story", "Ende der Geschichte"), func(): Stories.end_story(); _close(win), "pri", "check"); eb.name = "EndBtn"; row2.add_child(eb)
			box.add_child(row2)
	if str(v["state"]) != "end":
		var cr := UIK.hbox(10); cr.alignment = BoxContainer.ALIGNMENT_END
		var xb := UIK.btn(SWC.T("Dejarlo por ahora", "Leave it for now", "Vorerst beiseitelegen"), func(): _close(win), "ghost"); xb.name = "LeaveBtn"; cr.add_child(xb)
		box.add_child(cr)

static func _close(win: SWC.Win) -> void:
	var cb: Callable = win.data.get("on_close", Callable())
	win.close()
	if current == win: current = null
	SWC.save()
	AppShell.refresh()
	if cb.is_valid(): cb.call()

## Tras cobrar/cerrar el contrato de una historia: avanza y muestra el siguiente nodo
static func after_battle() -> bool:
	var id := Stories.st_after()
	if id == "": return false
	Stories.st_go(id)
	open()
	return true

## Sección «Historias»: la historia en curso y las disponibles (para la pestaña Personal o el menú Más)
static func section(ctx: Dictionary) -> Control:
	var box := UIK.vbox(10)
	box.add_child(UIK.label(SWC.T("Historias", "Stories", "Geschichten"), "H3"))
	var g := Stories.st_g()
	if g["cur"] != null:
		var cu: Dictionary = g["cur"]
		var m: Dictionary = Stories.STORY()[cu["mod"]]
		var c := UIK.card(true); var cb := UIK.cbox(c)
		cb.add_child(UIK.label(Stories.lt(m["n"]), "H3"))
		cb.add_child(UIK.label(SWC.T("Historia en curso", "Story in progress", "Laufende Geschichte"), "Sub"))
		var b := UIK.btn(SWC.T("Continuar", "Continue", "Fortsetzen"), func():
			var r := Stories.cont()
			if r.has("msg"): AppShell.toast(str(r["msg"]), "info")
			open(), "pri"); b.name = "ContinueStory"
		cb.add_child(b); box.add_child(c)
	else:
		var av := Stories.available()
		if av.is_empty():
			var c2 := UIK.card(); UIK.cbox(c2).add_child(UIK.label(SWC.T("No hay historias disponibles. Pasea por la ciudad y escucha los rumores.", "No stories available. Walk the city and listen for rumours.", "Keine Geschichten verfügbar. Streife durch die Stadt und hör dich um."), "Sub", true)); box.add_child(c2)
		for m in av:
			var c3 := UIK.card(); var cb3 := UIK.cbox(c3)
			cb3.add_child(UIK.label(Stories.lt(m["n"]), "H3"))
			if m.has("d"): cb3.add_child(UIK.label(Stories.lt(m["d"]), "Sub", true))
			var mid: String = m["id"]
			var bb := UIK.btn(SWC.T("Empezar", "Begin", "Beginnen"), func(): if Stories.begin(mid): open(), "smpri"); bb.name = "Begin_" + mid
			cb3.add_child(bb); box.add_child(c3)
	return box
