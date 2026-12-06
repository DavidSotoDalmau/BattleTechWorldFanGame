class_name SceneDialog
extends RefCounted
## Escena de ciudad con opciones y tirada de habilidad (equivale a sceneModal de 36-ciudad.js): ilustración del lugar, elección de piloto,
## probabilidades, dados animados, gasto de Suerte y resultado con los efectos aplicados.
## Uso: SceneDialog.open(art_id, slot, on_close) tras CityLogic.poi_visit / lm_enter / walk_arrive (que dejan la escena en Scenes.sc).
static var current: SWC.Win = null

static func open(art_id := "", slot := 0, on_close: Callable = Callable()) -> SWC.Win:
	if Scenes.sc == null: return null
	var w := SWC.win("", func(win): _build(win), {"width": 880, "lock": true})
	w.data = {"art": art_id, "slot": slot, "on_close": on_close, "stage": "opts", "lines": [], "story": ""}
	w.refresh()
	current = w
	return w

static func _build(win: SWC.Win) -> void:
	var d: Dictionary = win.data
	if d.is_empty(): return
	var box := win.box
	var stage: String = d["stage"]
	if stage == "result":
		_build_result(win); return
	var v := Scenes.view()
	if v.is_empty(): _close(win); return
	win.set_title(UITr.t(str(v["title"])))
	var art: String = str(v.get("art", ""))
	if art == "": art = str(d["art"])
	var col := PlaceArt.color_of(art) if art != "" else Color("5a6b7a")
	var pa := PlaceArt.make(art if art != "" else str(v.get("id", "x")), int(d["slot"]), col, 170); pa.name = "Art"
	box.add_child(pa)
	box.add_child(UIK.rich(UITr.t(str(v["text"]))))
	# actor
	var ar := UIK.hbox(10)
	ar.add_child(UIK.label(SWC.T("Actúa", "Acts", "Handelt"), "Sub"))
	var pick := SWC.warrior_picker(v["actor"], func(id): Scenes.set_actor(id); win.refresh())
	pick.name = "ActorPick"; pick.disabled = v.has("pend")
	ar.add_child(pick)
	var a := Scenes.actor()
	var edge: int = int(a["edge"]) if a.get("edge") != null else Fichas.edge_max(a)
	ar.add_child(UIK.spacer())
	ar.add_child(UIK.label("%s %d/%d" % [SWC.T("Suerte", "Edge", "Glück"), edge, Fichas.edge_max(a)], "Brass"))
	box.add_child(ar)
	if v.has("pend"):
		var pd: Dictionary = v["pend"]
		var res := UIK.vbox(8); res.name = "Pend"
		var after := UIK.vbox(8); after.visible = false
		box.add_child(res)
		res.add_child(SWC.dice_box(pd["ev"], func(): after.visible = true))
		res.add_child(after)
		if str(pd["text"]) != "": after.add_child(UIK.rich(UITr.t(str(pd["text"]))))
		var row := UIK.hbox(10)
		if pd["can_edge"]:
			var eb := UIK.btn(SWC.T("Gastar Suerte y repetir (%d)", "Spend Edge and reroll (%d)", "Glück einsetzen und neu würfeln (%d)") % int(pd["edge"]), func(): Scenes.spend_edge(); win.refresh(), "", "star")
			eb.name = "EdgeBtn"; row.add_child(eb)
		var cb := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): _finish(win), "pri", "check"); cb.name = "ContinueBtn"; row.add_child(cb)
		after.add_child(row)
	else:
		var opts := UIK.vbox(8); opts.name = "Options"
		for o in v["options"]:
			var oi: Dictionary = o
			var b := Button.new(); b.name = "Opt%d" % int(oi["i"]); b.custom_minimum_size = Vector2(0, 54); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			b.alignment = HORIZONTAL_ALIGNMENT_LEFT
			if oi.get("none", false): b.text = UITr.t(str(oi["t"]))
			else:
				b.text = "%s   [%s %d+ · %d %%]" % [UITr.t(str(oi["t"])), UITr.t(str(oi["skill"])), int(oi["need"]), roundi(float(oi["p"]) * 100.0)]
				b.tooltip_text = UITr.t(str(oi["parts"]))
			b.pressed.connect(func(): _choose(win, int(oi["i"])))
			opts.add_child(b)
		box.add_child(opts)

static func _choose(win: SWC.Win, i: int) -> void:
	var r := Scenes.choose(i)
	if r.get("done", false):
		_close(win); return
	win.refresh()

static func _finish(win: SWC.Win) -> void:
	var lines := Scenes.finish()
	win.data["lines"] = lines
	win.data["stage"] = "result"
	var st := Scenes.take_pending_story()
	win.data["story"] = st
	win.refresh()

static func _build_result(win: SWC.Win) -> void:
	var d: Dictionary = win.data
	win.set_title(SWC.T("Resultado", "Result", "Ergebnis"))
	var lines: Array = d["lines"]
	if lines.is_empty(): win.box.add_child(UIK.label(SWC.T("No ocurre nada más.", "Nothing else happens.", "Nichts weiter geschieht."), "Sub"))
	win.box.add_child(SWC.lines_box(lines))
	var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
	var cb := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): _close(win), "pri"); cb.name = "CloseBtn"; row.add_child(cb)
	win.box.add_child(row)

static func _close(win: SWC.Win) -> void:
	var d: Dictionary = win.data
	var story: String = str(d.get("story", ""))
	var cb: Callable = d.get("on_close", Callable())
	Scenes.clear()
	win.close()
	if current == win: current = null
	SWC.save()
	if story != "" and Stories.begin(story):
		StoryDialog.open(cb)
		return
	if cb.is_valid(): cb.call()
